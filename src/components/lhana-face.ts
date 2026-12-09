// Use the original illustration as a texture. Only the soft tissue around the
// eyes, brows and mouth is resampled; the hair, nose and face outline stay crisp.
import avatarUrl from "@/assets/lhana-avatar.png";

type Face = {
  blink: number;
  lookX: number;
  lookY: number;
  ponder: number;
  smile: number;
  turn: number;
  sway: number;
};
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const unit = 0.8;
const px = 103,
  py = 75,
  pw = 118,
  ph = 106;

function compress(
  y: number,
  center: number,
  upper: number,
  lower: number,
  extent: number,
  amount: number,
) {
  const offset = y - center,
    size = offset < 0 ? upper : lower;
  const distance = Math.abs(offset);
  if (distance >= extent) return 0;
  const inner = size * (1 - amount);
  const source =
    distance < inner
      ? (distance * size) / inner
      : size + ((distance - inner) * (extent - size)) / (extent - inner);
  return Math.sign(offset) * (source - distance);
}

function stylePortrait(ctx: CanvasRenderingContext2D) {
  const fill = (curve: string, color: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(curve));
  };
  ctx.save();
  // Keep the original smile and eye highlights visible through the lip tint and liner.
  fill(
    "M173 194 Q186 197 197 195 Q201 193 205 195 Q216 195 231 192 Q220 199 204 199 Q187 201 173 194Z",
    "#89354d",
  );
  fill("M180 200 Q201 211 225 197 Q216 211 202 211 Q188 211 180 200Z", "#ab5063");
  fill("M194 207 Q200 209 209 206 Q205 210 194 208Z", "#ef9c9d");
  fill("M143 142 Q155 128 170 131 Q154 129 144 146 L132 135Z", "#301e2c");
  fill("M227 134 Q245 123 254 135 L268 124 L259 138 Q255 140 253 138 Q244 129 227 134Z", "#301e2c");
  const metal = ctx.createLinearGradient(263, 179, 282, 201);
  metal.addColorStop(0, "#ae753b");
  metal.addColorStop(0.4, "#ffe5a3");
  metal.addColorStop(0.73, "#ce9242");
  metal.addColorStop(1, "#ffe2a0");
  for (const [x, y, rx, ry] of [
    [129, 186, 4.7, 9.5],
    [272, 189, 6.1, 10.2],
  ]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.12, 0, 2 * Math.PI);
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = "#694529";
    ctx.stroke();
    ctx.lineWidth = 2.35;
    ctx.strokeStyle = metal;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 1, y - ry, 2.15, 0, 2 * Math.PI);
    ctx.fillStyle = "#ffe4a2";
    ctx.fill();
  }
  ctx.restore();
}

export async function makeHead() {
  const headOutline = new Path2D(
    "M 54 0 H 341 V 305 Q 318 294 301 289 Q 269 240 240 237 L 237 225 Q 215 249 201 246 Q 179 243 164 226 L 158 255 Q 169 342 99 350 Q 122 327 107 302 L 70 308 L 53 268 Z",
  );
  const img = new Image();
  img.src = avatarUrl;
  await img.decode();
  const base = document.createElement("canvas");
  base.width = 320;
  base.height = 282;
  const ctx = base.getContext("2d", { willReadFrequently: true })!;
  ctx.scale(unit, unit);
  ctx.clip(headOutline);
  ctx.drawImage(img, 0, 0, 400, 400);
  stylePortrait(ctx);
  const original = ctx.getImageData(0, 0, 320, 282).data;
  const retouched = ctx.createImageData(pw, ph);
  const weights = Array.from({ length: pw * ph }, (_, i) => {
    const x = (px + (i % pw)) / unit,
      y = (py + Math.floor(i / pw)) / unit;
    const left = x < 200,
      eyeX = left ? 163 : 240,
      eyeY = left ? 147 : 145;
    const dx = x - eyeX,
      dy = y - eyeY;
    const eye = clamp(1 - (Math.max(0, Math.abs(dx) - 13) / 12) ** 2);
    const gaze = clamp(1 - (dx / 19) ** 2) * clamp(1 - (dy / 14) ** 2);
    const brow = clamp(1 - (dx / 26) ** 2) * clamp(1 - ((y - (left ? 117 : 115)) / 11) ** 2);
    const lip = clamp(1 - ((x - 202) / 32) ** 2);
    return { x, y, eyeY, eye, gaze, brow, lip, side: left ? -1 : 1 };
  });
  const styled = document.createElement("canvas");
  styled.width = 344;
  styled.height = 282;
  const layer = styled.getContext("2d")!;
  return (out: CanvasRenderingContext2D, f: Face) => {
    for (let i = 0; i < weights.length; i++) {
      const { x, y, eyeY, eye, gaze, brow, lip, side } = weights[i];
      const eyeWarp = compress(y, eyeY, 16, 15, 26, 0.968 * f.blink * eye);
      const mouthWarp = compress(y, 201, 7, 10, 17, 0.75 * f.ponder * lip);
      const sx = (x - f.lookX * gaze) * unit;
      const sy =
        (y +
          eyeWarp +
          mouthWarp -
          f.lookY * gaze * (1 - f.blink) +
          brow * (side * 4 * f.ponder + f.smile * 1.8)) *
        unit;
      const ix = Math.floor(sx),
        iy = Math.floor(sy),
        fx = sx - ix,
        fy = sy - iy;
      const j = (iy * 320 + ix) * 4;
      for (let c = 0; c < 4; c++) {
        const top = original[j + c] + fx * (original[j + c + 4] - original[j + c]);
        const bottom =
          original[j + c + 1280] + fx * (original[j + c + 1284] - original[j + c + 1280]);
        retouched.data[i * 4 + c] = top + fy * (bottom - top);
      }
    }
    ctx.putImageData(retouched, px, py);
    // Offset the facial centerline toward the direction of travel. The hair
    // below the jaw follows a fraction of a beat behind the head.
    layer.clearRect(0, 0, 344, 282);
    for (let row = 0; row < 282; row += 4) {
      const h = Math.min(4, 282 - row);
      const behind = clamp((row - 147) / 125);
      const sweep = Math.round(f.sway * behind * behind);
      const mid = 162 + Math.round(29 * f.turn * Math.sin(Math.PI * clamp(row / 248)));
      layer.drawImage(base, 0, row, 162, h, 12 + sweep, row, mid, h);
      layer.drawImage(base, 162, row, 158, h, 12 + sweep + mid, row, 320 - mid, h);
    }
    out.drawImage(styled, -215, -238, 430, 352.5);
  };
}
export type HeadPainter = Awaited<ReturnType<typeof makeHead>>;
