/* App shell — sidebar nav + topbar */

const Icon = {
  os: (s = 16) => <svg width={s} height={s} viewBox="0 0 16 16" fill="none"><rect x="2.5" y="2" width="11" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.4"/><line x1="5" y1="6" x2="11" y2="6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/><line x1="5" y1="9" x2="11" y2="9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/><line x1="5" y1="12" x2="9" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  dash: (s = 16) => <svg width={s} height={s} viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="5" height="6" rx="1" stroke="currentColor" strokeWidth="1.4"/><rect x="9" y="2" width="5" height="9" rx="1" stroke="currentColor" strokeWidth="1.4"/><rect x="2" y="10" width="5" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/><rect x="9" y="13" width="5" height="1" rx="0.5" stroke="currentColor" strokeWidth="1.4"/></svg>,
  cli: (s = 16) => <svg width={s} height={s} viewBox="0 0 16 16" fill="none"><circle cx="8" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.4"/><path d="M3 14c0-2.5 2.2-4.5 5-4.5s5 2 5 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  cfg: (s = 16) => <svg width={s} height={s} viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.4"/><path d="M8 1.5v2M8 12.5v2M14.5 8h-2M3.5 8h-2M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4M12.6 12.6l-1.4-1.4M4.8 4.8L3.4 3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  search: (s = 14) => <svg width={s} height={s} viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.4"/><line x1="9.2" y1="9.2" x2="12" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  bell: (s = 16) => <svg width={s} height={s} viewBox="0 0 16 16" fill="none"><path d="M4 11V7a4 4 0 018 0v4l1 1.5H3L4 11z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/><path d="M6.5 13.5a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.4"/></svg>,
  plus: (s = 16) => <svg width={s} height={s} viewBox="0 0 16 16" fill="none"><line x1="8" y1="3" x2="8" y2="13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/><line x1="3" y1="8" x2="13" y2="8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>,
  back: (s = 14) => <svg width={s} height={s} viewBox="0 0 14 14" fill="none"><path d="M9 3l-4 4 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
};

const NavItem = ({ icon, label, active, onClick, badge }) => (
  <button className={'nav-item ' + (active ? 'nav-item--active' : '')} onClick={onClick}>
    {icon}
    <span style={{ flex: 1 }}>{label}</span>
    {badge != null && (
      <span style={{
        fontSize: 11,
        fontWeight: 600,
        padding: '1px 6px',
        background: active ? 'rgba(255,255,255,0.15)' : 'var(--surface-2)',
        color: active ? '#fff' : 'var(--mute)',
        borderRadius: 10,
      }}>{badge}</span>
    )}
  </button>
);

const Sidebar = ({ active, setActive }) => (
  <aside className="sidebar">
    <div className="sidebar__brand">
      <MecanikoLockup iconSize={28} wordSize={17} color="#1C1F23" accent="#E5B935" />
    </div>
    <div className="sidebar__shop">Oficina do Zé</div>
    <nav className="sidebar__nav">
      <NavItem icon={Icon.os(16)} label="Ordens de Serviço" badge="2" active={active === 'os'} onClick={() => setActive('os')} />
      <NavItem icon={Icon.dash(16)} label="Dashboard" active={active === 'dash'} onClick={() => setActive('dash')} />
      <NavItem icon={Icon.cli(16)} label="Clientes" badge="2" active={active === 'cli'} onClick={() => setActive('cli')} />
      <NavItem icon={Icon.cfg(16)} label="Configurações" active={active === 'cfg'} onClick={() => setActive('cfg')} />
    </nav>
    <div className="sidebar__user">
      <div className="avatar">JZ</div>
      <div className="user-meta">
        <div className="user-meta__name">José da Silva</div>
        <div className="user-meta__role">Proprietário</div>
      </div>
    </div>
  </aside>
);

const Topbar = ({ title }) => (
  <div className="topbar">
    <div className="search-input">
      {Icon.search(14)}
      <span>Buscar OS, cliente, placa…</span>
      <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--faint)', border: '1px solid var(--line)', padding: '1px 5px', borderRadius: 3 }}>⌘K</span>
    </div>
    <div className="topbar__actions">
      <button className="icon-btn">{Icon.bell(16)}</button>
      <button className="btn btn--primary"><span style={{ fontSize: 14 }}>+</span> Nova OS</button>
    </div>
  </div>
);

window.Sidebar = Sidebar;
window.Topbar = Topbar;
window.Icon = Icon;
