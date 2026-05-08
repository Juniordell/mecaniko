const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://mecaniko.com.br'

const FAQ_ITEMS: { q: string; a: string }[] = [
  {
    q: 'Funciona no celular?',
    a: 'Funciona inteiro pelo celular. O mecânico abre OS, fotografa, dita por voz. O dono vê o dashboard. Computador é opcional.',
  },
  {
    q: 'Quanto tempo leva pra implantar?',
    a: 'Onboarding por vídeo de 8 minutos. No primeiro dia você abre OS de verdade. Em 30 dias o dashboard tem dado suficiente.',
  },
  {
    q: 'Vou perder os dados que tenho hoje?',
    a: 'Não. Importamos planilha, caderno digitalizado ou base de outro sistema. Cliente, veículo e histórico de OS entram na primeira semana.',
  },
  {
    q: 'Meus mecânicos não gostam de tecnologia. Vão usar?',
    a: 'A interface é desenhada para mecânico, não para TI. Foto, voz e três toques. Adoção média de 92% no segundo dia em piloto.',
  },
  {
    q: 'E se eu cancelar? Levo os dados?',
    a: 'Sem contrato mínimo. Cancela quando quiser. Seus dados saem em CSV ou JSON, a qualquer hora.',
  },
  {
    q: 'Quem está por trás?',
    a: 'Time pequeno em Porto Alegre. Fundador veio de produto, CTO de fintech. Sem capital de risco apressando — receita primeiro.',
  },
]

export function StructuredData() {
  // Use a single @context with @graph (Google's recommended pattern for
  // multi-entity JSON-LD). The previous array-of-objects shape caused
  // some validators / browser extensions to walk nested objects and
  // crash on `r["@context"].toLowerCase` because nested entities (offers,
  // areaServed, mainEntity[*]) inherit context and don't carry their own.
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_URL}/#software`,
        name: 'Mecaniko',
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Auto Repair Shop Management',
        operatingSystem: 'Web, iOS, Android',
        url: SITE_URL,
        description:
          'Sistema de gestão para oficinas mecânicas independentes no Brasil. OS digital, aprovação por WhatsApp, Pix, NF-e, estoque e financeiro.',
        inLanguage: 'pt-BR',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'BRL',
          availability: 'https://schema.org/PreOrder',
        },
        featureList: [
          'OS digital pelo celular',
          'Aprovação de orçamento por WhatsApp',
          'Cobrança Pix nativa',
          'Emissão de NF-e e NFS-e',
          'Controle de estoque com baixa automática',
          'Financeiro com DRE e fluxo de caixa',
          'Workflow Kanban da OS',
          'Cotação centralizada com fornecedores',
          'Lembretes automáticos de revisão',
          'Multi-usuário com papéis',
        ],
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#org`,
        name: 'Mecaniko',
        url: SITE_URL,
        logo: `${SITE_URL}/logo.png`,
        description:
          'SaaS vertical para oficinas mecânicas independentes no Brasil. Sede em Porto Alegre/RS.',
        areaServed: { '@type': 'Country', name: 'Brazil' },
        founder: {
          '@type': 'Person',
          name: 'Nelson Dell',
          jobTitle: 'CTO & Co-founder',
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        mainEntity: FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  )
}
