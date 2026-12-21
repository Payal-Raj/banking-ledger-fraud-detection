import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';

const fmt = (n) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2 });

export default function Dashboard() {
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/accounts').then(setAccounts).catch((e) => setError(e.message));
  }, []);

  const total = accounts.reduce((s, a) => s + Number(a.balance), 0);

  return (
    <>
      <h1 className="page-title">Good day, {localStorage.getItem('username')}</h1>
      <p className="page-sub">Here is a summary of your accounts.</p>
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="dash-grid">
        <div className="balance-card">
          <small>Total balance</small>
          <h2>PKR {fmt(total)}</h2>
          <small>Across {accounts.length} accounts</small>
        </div>
        <div className="panel">
          <b>Quick actions</b>
          <div className="quick">
            <Link to="/accounts/transfer">Transfer</Link>
            <Link to="/accounts/statement">Statement</Link>
          </div>
        </div>
      </div>

      <div className="row g-3 mt-2">
        {accounts.map((a) => (
          <div className="col-md-6" key={a.account_id}>
            <div className="acct-card">
              <div className="d-flex justify-content-between">
                <div>
                  <b className="text-capitalize">{a.account_type}</b>
                  <div className="text-muted small">{a.account_number}</div>
                </div>
                <span className={`badge-soft ${a.status === 'active' ? 'badge-active' : 'badge-frozen'}`}>
                  {a.status}
                </span>
              </div>
              <h3>PKR {fmt(a.balance)}</h3>
              <small className="text-muted">Available balance</small>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}