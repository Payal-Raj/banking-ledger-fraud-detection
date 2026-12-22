import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { TriangleAlert, ShieldCheck, LogOut } from 'lucide-react';

const links = [
  { to: '/analyst', label: 'Alert queue', icon: TriangleAlert, end: true },
  { to: '/analyst/reviewed', label: 'Reviewed', icon: ShieldCheck },
];

export default function AnalystLayout() {
  const navigate = useNavigate();
  const username = localStorage.getItem('username') || '';
  const initials = username.slice(0, 2).toUpperCase();

  function logout() {
    localStorage.clear();
    navigate('/');
  }

  return (
    <div className="app-shell">
      <aside className="app-side">
        <img src="/logo-horizontal-dark.svg" alt="SafeLedger" height="36" />
        <div className="side-section">Fraud desk</div>
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}
                   className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
            <l.icon size={19} /> {l.label}
          </NavLink>
        ))}
        <div className="side-user">
          <div className="avatar">{initials}</div>
          <div><b>{username}</b><small>Fraud analyst</small></div>
          <button className="side-logout" onClick={logout} title="Log out"><LogOut size={19} /></button>
        </div>
      </aside>
      <main className="app-main"><Outlet /></main>
    </div>
  );
}