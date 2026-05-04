/* Main app — view router with screen switcher chip at top
   so all 7 screens are reviewable in one HTML.
*/

const App = () => {
  const [view, setView] = React.useState('app');         // 'login' | 'signup' | 'app'
  const [screen, setScreen] = React.useState('os');       // 'os' | 'novaos' | 'dash' | 'cli' | 'cfg'

  if (view === 'login') {
    return (
      <>
        <ViewSwitcher view={view} setView={setView} />
        <Login goSignup={() => setView('signup')} goApp={() => setView('app')} />
      </>
    );
  }
  if (view === 'signup') {
    return (
      <>
        <ViewSwitcher view={view} setView={setView} />
        <Signup goLogin={() => setView('login')} goApp={() => setView('app')} />
      </>
    );
  }

  return (
    <>
      <ViewSwitcher view={view} setView={setView} />
      <div className="app">
        <Sidebar active={screen === 'novaos' ? 'os' : screen} setActive={setScreen} />
        <div className="main">
          <Topbar />
          {screen === 'os' && <OSList goNova={() => setScreen('novaos')} />}
          {screen === 'novaos' && <NovaOS back={() => setScreen('os')} />}
          {screen === 'dash' && <Dashboard />}
          {screen === 'cli' && <Clientes />}
          {screen === 'cfg' && <Configuracoes />}
        </div>
      </div>
    </>
  );
};

const ViewSwitcher = ({ view, setView }) => (
  <div style={{
    position: 'fixed', top: 12, left: '50%', transform: 'translateX(-50%)',
    zIndex: 100,
    display: 'flex', gap: 4,
    padding: 4,
    background: 'rgba(28,31,35,0.92)',
    backdropFilter: 'blur(8px)',
    borderRadius: 999,
    boxShadow: '0 4px 20px -4px rgba(0,0,0,0.3)',
  }}>
    {[
      ['app', 'App'],
      ['login', 'Entrar'],
      ['signup', 'Criar conta'],
    ].map(([k, l]) => (
      <button key={k} onClick={() => setView(k)} style={{
        background: view === k ? '#fff' : 'transparent',
        color: view === k ? '#1C1F23' : 'rgba(255,255,255,0.7)',
        border: 0,
        padding: '6px 14px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
      }}>{l}</button>
    ))}
  </div>
);

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
