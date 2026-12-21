import { Link, useLocation, useNavigate } from 'react-router-dom';

export default function Navbar() {
  useLocation(); // re-render on every page change so login state stays fresh
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');
  const username = localStorage.getItem('username');
  const home = role === 'customer' ? '/accounts' : '/welcome';

  function logout() {
    localStorage.clear();
    navigate('/');
  }

  return (
    <nav className="navbar navbar-dark navbar-sl px-3">
      <Link to="/" className="navbar-brand fw-bold">🛡️ SafeLedger</Link>
      <div className="d-flex align-items-center gap-3">
        {token ? (
          <>
            <Link to={home} className="text-white text-decoration-none">Dashboard</Link>
            <span className="text-white-50">
              {username} <span className="badge bg-secondary">{role}</span>
            </span>
            <button className="btn btn-outline-light btn-sm" onClick={logout}>Logout</button>
          </>
        ) : (
          <Link to="/login" className="btn btn-accent btn-sm">Login</Link>
        )}
      </div>
    </nav>
  );
}