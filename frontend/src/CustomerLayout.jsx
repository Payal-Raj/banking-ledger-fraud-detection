import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Home, Wallet, ArrowLeftRight, FileText, LogOut } from 'lucide-react';

const links = [
  { to: '/accounts', label: 'Dashboard', icon: Home, end: true },
  { to: '/accounts/list', label: 'My Accounts', icon: Wallet },
  { to: '/accounts/transfer', label: 'Transfer', icon: ArrowLeftRight },
  { to: '/accounts/statement', label: 'Statement', icon: FileText },
];

export default function CustomerLayout() {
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
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}
                   className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
            <l.icon size={19} /> {l.label}
          </NavLink>
        ))}
        <div className="side-user">
          <div className="avatar">{initials}</div>
          <div><b>{username}</b><small>Customer</small></div>
          <button className="side-logout" onClick={logout} title="Log out"><LogOut size={19} /></button>
        </div>
      </aside>
      <main className="app-main"><Outlet /></main>
    </div>
  );
}