export function AuthPanel() {
  return (
    <div
      className="hidden md:flex flex-col justify-between p-12 relative overflow-hidden"
      style={{ background: '#1C1F23' }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 80% 20%, rgba(242,201,76,0.10), transparent 50%), radial-gradient(circle at 20% 80%, rgba(242,201,76,0.06), transparent 50%)',
        }}
      />

      <div className="relative z-10">
        <span className="text-xl font-bold tracking-tight" style={{ color: '#F4F3F0' }}>
          <span style={{ color: '#F2C94C' }}>⬡</span> Mecaniko
        </span>
      </div>

      <div className="relative z-10">
        <p className="text-[18px] font-medium leading-[1.45] mb-4" style={{ color: '#F4F3F0', letterSpacing: '-0.01em' }}>
          &ldquo;Eu trabalhava 12 horas por dia e ainda ficava 2 horas no telefone.
          Hoje, esse tempo virou OS aprovada.&rdquo;
        </p>
        <p className="text-[13px]" style={{ color: 'rgba(255,255,255,0.6)' }}>
          Cláudio · Oficina Sarandi · 6 boxes
        </p>
      </div>

      <div className="relative z-10 text-[12px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
        © 2026 Mecaniko · Porto Alegre, RS
      </div>
    </div>
  )
}
