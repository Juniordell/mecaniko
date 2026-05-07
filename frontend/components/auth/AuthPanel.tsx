export function AuthPanel() {
  return (
    <div className="auth__panel">
      <div style={{ position: 'relative', zIndex: 1 }}>
        <span className="text-xl font-bold tracking-tight" style={{ color: '#F4F3F0' }}>
          <span style={{ color: '#F2C94C' }}>⬡</span> Mecaniko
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
