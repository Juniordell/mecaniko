export function AuthPanel() {
  return (
    <div className="auth__panel">
      <div
        className="flex items-center gap-2.5"
        style={{ position: 'relative', zIndex: 1 }}
      >
        <div className="w-control h-control rounded-mk-md bg-accent flex items-center justify-center text-ink-12 shrink-0 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_2px_6px_-1px_rgba(232,183,53,0.35)]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
            <rect x="9" y="5" width="6" height="6" rx="1.5" fill="currentColor" />
            <rect x="11" y="11" width="2" height="7" fill="currentColor" />
            <rect x="13" y="14" width="2" height="1.5" fill="currentColor" />
          </svg>
        </div>
        <span className="text-h3 font-bold text-white">
          Mecaniko
        </span>
      </div>

      <div className="auth__quote">
        <p className="auth__quote-text">
          &ldquo;Eu trabalhava 12 horas por dia e ainda ficava 2 horas no telefone.
          Hoje, esse tempo virou OS aprovada.&rdquo;
        </p>
        <p className="auth__quote-meta">
          Cláudio · Oficina Sarandi · 6 boxes
        </p>
      </div>

      <div className="auth__copyright">
        © 2026 Mecaniko · Porto Alegre, RS
      </div>
    </div>
  )
}
