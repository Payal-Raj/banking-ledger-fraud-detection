import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut } from 'lucide-react';

export default function AdminLayout() {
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
        <div className="side-section">Overview</div>
        <NavLink to="/admin" end className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
          <LayoutDashboard size={19} /> Dashboard
        </NavLink>
        <div className="side-user">
          <div className="avatar">{initials}</div>
          <div><b>{username}</b><small>Administrator</small></div>
          <button className="side-logout" onClick={logout} title="Log out"><LogOut size={19} /></button>
        </div>
      </aside>
      <main className="app-main"><Outlet /></main>
    </div>
  );
}