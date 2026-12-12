/** Decorative mark displayed alongside the MyClario name. */
export function ClarioMark({ className }: { className: string }) {
  return <img src="/clario-icon.svg" alt="" width={40} height={40} className={className} />;
}
