/* Auth screens — Entrar / Criar conta */

const AuthPanel = () => (
  <div className="auth__panel">
    <div style={{ position: 'relative', zIndex: 1 }}>
      <MecanikoLockup iconSize={32} wordSize={20} color="#F4F3F0" accent="#F2C94C" />
    </div>
    <div className="auth__quote">
      <div className="auth__quote-text">
        "Eu trabalhava 12 horas por dia e ainda ficava 2 horas no telefone.
        Hoje, esse tempo virou OS aprovada."
      </div>
      <div className="auth__quote-meta">
        Cláudio · Oficina Sarandi · 6 boxes
      </div>
    </div>
    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', position: 'relative', zIndex: 1 }}>
      © 2026 Mecaniko · Porto Alegre, RS
    </div>
  </div>
);

const Login = ({ goSignup, goApp }) => (
  <div className="auth">
    <AuthPanel />
    <div className="auth__form-wrap">
      <div className="auth__card">
        <h1 className="auth__title">Entrar</h1>
        <p className="auth__sub">Bem-vindo de volta. Acesse sua oficina.</p>

        <div className="field">
          <label className="field__label">Email</label>
          <input className="input" type="email" placeholder="zé@oficina.com.br" />
        </div>
        <div className="field">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label className="field__label">Senha</label>
            <a href="#" style={{ fontSize: 11, color: 'var(--mute)' }}>Esqueci a senha</a>
          </div>
          <input className="input" type="password" placeholder="••••••••" />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--body)', marginBottom: 18 }}>
          <input type="checkbox" defaultChecked /> Manter conectado por 30 dias
        </label>

        <button className="btn btn--primary btn--lg btn--block" onClick={goApp}>Entrar</button>
        <div style={{ position: 'relative', textAlign: 'center', margin: '20px 0', fontSize: 11, color: 'var(--faint)' }}>
          <hr style={{ position: 'absolute', top: '50%', left: 0, right: 0, border: 0, borderTop: '1px solid var(--line)' }} />
          <span style={{ position: 'relative', background: 'var(--bg)', padding: '0 10px' }}>OU</span>
        </div>
        <button className="btn btn--ghost btn--block" style={{ height: 40 }}>
          <svg width="14" height="14" viewBox="0 0 14 14"><path d="M13 7.16c0-.5-.04-.97-.13-1.43H7v2.7h3.37c-.15.78-.6 1.45-1.27 1.9v1.57h2.05c1.2-1.1 1.85-2.74 1.85-4.74z" fill="#4285F4"/><path d="M7 13.3c1.7 0 3.13-.57 4.16-1.55l-2.05-1.57c-.57.38-1.3.6-2.11.6-1.62 0-3-1.1-3.48-2.57H1.4v1.6A6.3 6.3 0 007 13.3z" fill="#34A853"/><path d="M3.52 8.2A3.78 3.78 0 013.32 7c0-.42.07-.83.2-1.21V4.2H1.4A6.27 6.27 0 00.7 7c0 1.02.25 2 .7 2.8l2.12-1.6z" fill="#FBBC04"/><path d="M7 2.78c.92 0 1.74.32 2.39.94l1.79-1.79A6.3 6.3 0 001.4 4.2l2.12 1.6C4 4.3 5.38 2.78 7 2.78z" fill="#EA4335"/></svg>
          Continuar com Google
        </button>

        <p style={{ fontSize: 13, color: 'var(--mute)', marginTop: 24, textAlign: 'center' }}>
          Não tem conta? <a href="#" onClick={(e) => { e.preventDefault(); goSignup(); }} style={{ color: 'var(--gunmetal)', fontWeight: 600 }}>Criar conta</a>
        </p>
      </div>
    </div>
  </div>
);

const Signup = ({ goLogin, goApp }) => (
  <div className="auth">
    <AuthPanel />
    <div className="auth__form-wrap">
      <div className="auth__card">
        <h1 className="auth__title">Criar conta</h1>
        <p className="auth__sub">30 dias grátis. Sem cartão de crédito.</p>

        <div className="field">
          <label className="field__label">Seu nome</label>
          <input className="input" placeholder="José da Silva" />
        </div>
        <div className="field">
          <label className="field__label">Nome da oficina</label>
          <input className="input" placeholder="Oficina do Zé" />
        </div>
        <div className="field">
          <label className="field__label">Email de trabalho</label>
          <input className="input" type="email" placeholder="zé@oficina.com.br" />
        </div>
        <div className="field">
          <label className="field__label">Senha</label>
          <input className="input" type="password" placeholder="Mínimo 8 caracteres" />
          <span className="field__hint">Use letras, números e ao menos um símbolo.</span>
        </div>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--body)', marginBottom: 18, lineHeight: 1.5 }}>
          <input type="checkbox" defaultChecked style={{ marginTop: 2 }} /> Concordo com os <a href="#" style={{ color: 'var(--gunmetal)', fontWeight: 600 }}>termos</a> e <a href="#" style={{ color: 'var(--gunmetal)', fontWeight: 600 }}>política de privacidade</a>.
        </label>

        <button className="btn btn--primary btn--lg btn--block" onClick={goApp}>Criar conta gratuita</button>

        <p style={{ fontSize: 13, color: 'var(--mute)', marginTop: 24, textAlign: 'center' }}>
          Já tem conta? <a href="#" onClick={(e) => { e.preventDefault(); goLogin(); }} style={{ color: 'var(--gunmetal)', fontWeight: 600 }}>Entrar</a>
        </p>
      </div>
    </div>
  </div>
);

window.Login = Login;
window.Signup = Signup;
