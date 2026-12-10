type PaymentIdentity = { account: string | null; reference: string | null };

function meaningful(value: string | null | undefined) {
  const clean = value?.trim();
  return clean && !/^(?:n\/?a|none|null|unknown|not available|not provided|[-–—]+)$/i.test(clean)
    ? clean
    : null;
}

export function sourceParts(source?: PaymentIdentity | null) {
  return {
    account:
      meaningful(source?.account)?.normalize("NFC").toLowerCase().replace(/\s+/g, " ") ?? null,
    reference: meaningful(source?.reference),
  };
}

export function sourceIdentity(source?: PaymentIdentity | null) {
  const { account, reference } = sourceParts(source);
  return account && reference ? JSON.stringify([account, reference]) : null;
}

// Look up saved references without sending the statement's account labels or references during review.
export async function identityDigest(identity: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
