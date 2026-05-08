import Link from 'next/link'
import { MecanikoLockup } from '@/components/landing/Brand'

export function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer className="v2-footer">
      <div className="v2-container">
        <div className="v2-footer__top">
          <div>
            <MecanikoLockup iconSize={28} wordSize={18} color="#1C1F23" />
            <p className="v2-footer__brand-blurb">
              Sistema de gestão para oficinas mecânicas brasileiras. Feito em
              Porto Alegre, no Brasil.
            </p>
          </div>
          <div>
            <div className="v2-footer__col-title">Navegar</div>
            <div className="v2-footer__col">
              <a href="#produto">Como funciona</a>
              <a href="#features">Recursos</a>
              <a href="#numeros">Resultados</a>
              <a href="#planos">Planos</a>
              <a href="#faq">Perguntas frequentes</a>
            </div>
          </div>
          <div>
            <div className="v2-footer__col-title">Acesso</div>
            <div className="v2-footer__col">
              <Link href="/login">Entrar</Link>
              <Link href="/cadastro">Criar conta</Link>
              <a href="#waitlist">Agendar demonstração</a>
            </div>
          </div>
        </div>
        <div className="v2-footer__bottom">
          <span>© {year} Mecaniko · Porto Alegre · RS</span>
          <span>Feito com ❤ para o chão da oficina</span>
        </div>
      </div>
    </footer>
  )
}
