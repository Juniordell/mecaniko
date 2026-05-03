import Link from 'next/link'

const WA_LINK = 'https://wa.me/5551999999999?text=Quero+testar+o+Mecaniko'

const dores = [
  { title: 'Papelada sem fim', desc: 'Ordens de serviço em papel se perdem e tomam tempo.' },
  { title: 'Orçamento perdido por WhatsApp', desc: 'Cliente some depois que você envia o orçamento.' },
  { title: 'Sem controle do que foi pago', desc: 'Difícil saber quem pagou e quem está em débito.' },
]

const modulos = [
  { title: 'OS Digital', desc: 'Crie e gerencie ordens de serviço direto do celular.' },
  { title: 'Clientes', desc: 'Histórico completo de cada cliente e veículo.' },
  { title: 'Aprovação WhatsApp', desc: 'Cliente aprova o orçamento pelo WhatsApp em segundos.' },
  { title: 'Pagamento Pix', desc: 'Gere QR Code Pix na hora e confirme o pagamento.' },
  { title: 'NFS-e automática', desc: 'Nota fiscal emitida automaticamente ao pagar.' },
  { title: 'Dashboard', desc: 'Faturamento, ticket médio e pipeline em tempo real.' },
]

export default function HomePage() {
  return (
    <main className="bg-gunmetal text-offwhite font-sans">
      {/* Hero */}
      <section className="min-h-screen flex flex-col items-center justify-center text-center px-6 py-20">
        <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
          Gerencie sua oficina do celular
        </h1>
        <p className="text-lg text-offwhite/70 mb-8 max-w-md">
          OS digitais, aprovação por WhatsApp e pagamento Pix — tudo em um lugar.
        </p>
        <a
          href={WA_LINK}
          className="bg-yellow text-gunmetal font-bold px-8 py-4 rounded-full text-lg hover:opacity-90 transition"
        >
          Começar grátis 14 dias
        </a>
      </section>

      {/* Dores */}
      <section className="px-6 py-16 max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold text-center mb-10">Você reconhece isso?</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {dores.map((d) => (
            <div key={d.title} className="bg-white/5 rounded-xl p-6 space-y-2">
              <h3 className="font-semibold text-yellow">{d.title}</h3>
              <p className="text-sm text-offwhite/70">{d.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Módulos */}
      <section className="px-6 py-16 max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold text-center mb-10">Tudo que sua oficina precisa</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {modulos.map((m) => (
            <div key={m.title} className="bg-white/5 rounded-xl p-6 space-y-2">
              <h3 className="font-semibold text-offwhite">{m.title}</h3>
              <p className="text-sm text-offwhite/60">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Preço */}
      <section className="px-6 py-16 max-w-sm mx-auto text-center">
        <h2 className="text-2xl font-bold mb-6">Um preço só</h2>
        <div className="bg-white/5 rounded-2xl p-8 space-y-4">
          <p className="text-5xl font-bold text-yellow">R$ 97<span className="text-2xl font-normal text-offwhite/50">/mês</span></p>
          <ul className="text-sm text-offwhite/70 space-y-2 text-left">
            <li>✓ OS ilimitadas</li>
            <li>✓ Aprovação por WhatsApp</li>
            <li>✓ Pagamento Pix integrado</li>
            <li>✓ Dashboard completo</li>
            <li>✓ Suporte via WhatsApp</li>
          </ul>
          <a
            href={WA_LINK}
            className="block bg-yellow text-gunmetal font-bold px-6 py-3 rounded-full hover:opacity-90 transition"
          >
            Começar grátis 14 dias
          </a>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-16 text-center">
        <h2 className="text-2xl font-bold mb-4">Pronto para digitalizar sua oficina?</h2>
        <p className="text-offwhite/60 mb-6">Sem cartão de crédito. Cancele quando quiser.</p>
        <a
          href={WA_LINK}
          className="bg-yellow text-gunmetal font-bold px-8 py-4 rounded-full text-lg hover:opacity-90 transition"
        >
          Começar grátis 14 dias
        </a>
      </section>

      {/* Footer */}
      <footer className="px-6 py-8 text-center text-offwhite/40 text-sm border-t border-white/10">
        <div className="flex justify-center gap-4 mb-4">
          <Link href="/login" className="text-offwhite/60 hover:text-offwhite transition">
            Entrar
          </Link>
          <Link href="/cadastro" className="text-offwhite/60 hover:text-offwhite transition">
            Criar conta
          </Link>
        </div>
        © Mecaniko 2026
      </footer>
    </main>
  )
}
