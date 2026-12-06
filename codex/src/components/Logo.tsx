export function LogoMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`brand-lockup${compact ? " brand-lockup--compact" : ""}`}>
      <svg className="brand-mark" viewBox="0 0 48 48" role="img" aria-label="Chess Clau">
        <path d="M9 38h30v4H9z" fill="currentColor" />
        <path d="M14 34c1.6-4.8 1.8-8.2 1.2-12.1l-2.7-3.4 3-8.1 7.2 4.2 8.5-.2 5.3 4.8-4.1 4.3c-.2 3.6.8 7.1 2.9 10.5z" fill="currentColor" />
        <path d="m14.7 15.8 3.4-5 3.8 3.5-2.2 4.8-4.4.9z" fill="var(--brand-accent)" />
        <circle cx="28.8" cy="17.7" r="1.1" fill="var(--brand-paper)" />
        <path d="M17 28h17M21 34l-3 4m12-4 3 4" fill="none" stroke="var(--brand-paper)" strokeLinecap="round" strokeWidth="1.6" />
      </svg>
      {!compact && <span className="brand-wordmark">Chess <b>Clau</b></span>}
    </span>
  );
}