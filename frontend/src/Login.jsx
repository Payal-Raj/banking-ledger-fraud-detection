import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Lock, Eye, EyeOff, ChevronRight, BookOpen, TriangleAlert } from 'lucide-react';
import { api } from './api';

const points = [
  { icon: BookOpen, title: 'Balanced books', text: 'Every debit has a matching credit.' },
  { icon: Lock, title: 'Immutable history', text: 'Ledger rows can never be changed.' },
  { icon: TriangleAlert, title: 'Fraud watch', text: 'Risky transfers are held for review.' },
];

const demos = [
  { label: 'ali · customer', user: 'ali' },
  { label: 'teller', user: 'teller' },
  { label: 'analyst', user: 'analyst' },
];

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/login', { method: 'POST', body: { username, password } });
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.role);
      localStorage.setItem('username', data.username);
      navigate(data.role === 'customer' ? '/accounts' : data.role === 'teller' ? '/teller' : data.role === 'analyst' ? '/analyst' : data.role === 'admin' ? '/admin' : '/welcome');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lg-page">
      <div className="lg-brand">
        <Link to="/"><img src="/logo-horizontal-dark.svg" alt="SafeLedger" height="40" /></Link>
        <div>
          <h1>Welcome back to<br />a safer ledger.</h1>
          <p className="lg-sub">Sign in to manage your accounts, review fraud alerts or run the counter.</p>
          <div className="lg-points">
            {points.map((p) => (
              <div className="lg-point" key={p.title}>
                <div className="lg-point-icon"><p.icon size={20} /></div>
                <div><b>{p.title}</b><span>{p.text}</span></div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg-foot">Bank • Transfer • Trust</div>
      </div>

      <div className="lg-form-side">
        <div className="lg-top">New here? <a href="/">Contact your branch</a></div>
        <div className="lg-form-wrap">
          <h2>Log in</h2>
          <p className="text-muted">Use the credentials issued by your branch.</p>

          <form onSubmit={handleSubmit}>
            <label className="lg-label">Username</label>
            <div className="lg-input">
              <User size={18} />
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
            </div>

            <label className="lg-label">Password</label>
            <div className="lg-input">
              <Lock size={18} />
              <input type={show ? 'text' : 'password'} value={password}
                     onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="lg-eye" onClick={() => setShow(!show)}>
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && <div className="lg-error">{error}</div>}

            <button className="sl-btn sl-btn-primary lg-submit" disabled={loading}>
              {loading ? 'Signing in...' : <>Log in <ChevronRight size={18} /></>}
            </button>
          </form>

          <div className="lg-demo">
            <small>DEMO ACCOUNTS</small>
            <div className="lg-chips">
              {demos.map((d) => (
                <button type="button" key={d.user} className="lg-chip"
                        onClick={() => { setUsername(d.user); setPassword('pass123'); }}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg-secure"><Lock size={16} /> Protected by role-based database permissions</div>
        </div>
      </div>
    </div>
  );
}