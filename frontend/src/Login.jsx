import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './api';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await api('/login', { method: 'POST', body: { username, password } });
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.role);
      localStorage.setItem('username', data.username);
      navigate(data.role === 'customer' ? '/accounts' : '/welcome');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 420, marginTop: 80 }}>
      <div className="card feature-card p-4">
        <h4 className="mb-1">Welcome back</h4>
        <p className="text-muted">Log in to SafeLedger</p>
        {error && <div className="alert alert-danger">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input className="form-control mb-2" placeholder="Username"
                 value={username} onChange={(e) => setUsername(e.target.value)} />
          <input className="form-control mb-3" type="password" placeholder="Password"
                 value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn btn-accent w-100">Login</button>
        </form>
      </div>
    </div>
  );
}