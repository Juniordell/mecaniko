import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://mecaniko.com.br'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Mecaniko — Sistema de gestão para oficinas mecânicas',
    template: '%s · Mecaniko',
  },
  description:
    'Software para oficinas mecânicas independentes no Brasil: OS digital pelo celular, aprovação por WhatsApp, cobrança Pix, NF-e, estoque e financeiro.',
  applicationName: 'Mecaniko',
  keywords: [
    'sistema para oficina mecânica',
    'software para oficina mecânica',
    'gestão de oficina mecânica',
    'OS digital oficina',
    'ordem de serviço oficina',
    'aprovação por WhatsApp oficina',
    'NF-e oficina mecânica',
    'sistema oficina Pix',
    'ERP oficina mecânica',
  ],
  authors: [{ name: 'Nelson Dell', url: `${SITE_URL}/sobre` }],
  creator: 'Mecaniko',
  publisher: 'Mecaniko',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: SITE_URL,
    siteName: 'Mecaniko',
    title: 'Mecaniko — Sistema de gestão para oficinas mecânicas',
    description:
      'OS digital, aprovação por WhatsApp e Pix para oficinas independentes.',
    images: [
      { url: '/og.png', width: 1200, height: 630, alt: 'Mecaniko' },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mecaniko — Sistema de gestão para oficinas mecânicas',
    description:
      'OS digital, aprovação por WhatsApp e Pix para oficinas independentes.',
    images: ['/og.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  category: 'business',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1C1F23',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
