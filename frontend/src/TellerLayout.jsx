import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Search, Wallet, LogOut } from 'lucide-react';

export default function TellerLayout() {
  const navigate = useNavigate();
  const username = localStorage.getItem('username') || '';

  function logout() {
    localStorage.clear();
    navigate('/');
  }

  return (
    <>
      <nav className="tl-nav">
        <img src="/logo-horizontal-dark.svg" alt="SafeLedger" height="34" />
        <NavLink to="/teller" end className={({ isActive }) => `tl-link ${isActive ? 'active' : ''}`}>
          <Search size={18} /> Customer lookup
        </NavLink>
        <NavLink to="/teller/counter" className={({ isActive }) => `tl-link ${isActive ? 'active' : ''}`}>
          <Wallet size={18} /> Cash counter
        </NavLink>
        <div className="tl-user">
          <div><b>{username}</b><small>Teller</small></div>
          <button className="side-logout" onClick={logout} title="Log out"><LogOut size={19} /></button>
        </div>
      </nav>
      <main className="tl-main"><Outlet /></main>
    </>
  );
}