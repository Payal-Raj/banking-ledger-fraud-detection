import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from './api';

const fmt = (n) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2 });
const initials = (name) => name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

export default function TellerLookup() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [sel, setSel] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/lookup?q=${encodeURIComponent(q)}`).then((r) => {
        setResults(r);
        setSel(r[0] || null);
      }).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  function go(mode) {
    navigate(`/teller/counter?account=${sel.account_id}&mode=${mode}`);
  }

  return (
    <>
      <div className="text-center">
        <h1 className="page-title">Find a customer</h1>
        <p className="page-sub mb-0">Search by account number or customer name.</p>
      </div>
      <div className="tl-search">
        <Search size={20} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. ali or PK-0001" autoFocus />
      </div>
      {error && <div className="lg-error mb-3">{error}</div>}

      <div className="tl-grid">
        <div className="panel">
          <small className="text-muted fw-bold">{results.length} RESULTS</small>
          <div className="mt-2">
            {results.map((r) => (
              <div key={r.account_id} className={`tl-result ${sel?.account_id === r.account_id ? 'on' : ''}`}
                   onClick={() => setSel(r)}>
                <div className="avatar">{initials(r.full_name)}</div>
                <div className="grow">
                  <b>{r.full_name}</b>
                  <div className="text-muted small">{r.account_number} · {r.account_type}</div>
                </div>
                <b>{fmt(r.balance)}</b>
              </div>
            ))}
            {results.length === 0 && <p className="text-muted mt-3">No matching accounts.</p>}
          </div>
        </div>

        {sel && (
          <div className="panel">
            <div className="d-flex justify-content-between align-items-center">
              <div className="d-flex gap-3 align-items-center">
                <div className="avatar" style={{ width: 56, height: 56 }}>{initials(sel.full_name)}</div>
                <h3 className="fw-bold mb-0">{sel.full_name}</h3>
              </div>
              <span className={`badge-soft ${sel.status === 'active' ? 'badge-active' : 'badge-frozen'}`}>{sel.status}</span>
            </div>
            <hr />
            <div className="row">
              <div className="col-4"><small className="text-muted fw-bold">ACCOUNT</small><h4 className="fw-bold">{sel.account_number}</h4><span className="text-muted text-capitalize">{sel.account_type}</span></div>
              <div className="col-8"><small className="text-muted fw-bold">BALANCE</small><h4 className="fw-bold">{fmt(sel.balance)}</h4><span className="text-muted">PKR</span></div>
            </div>
            <div className="tl-actions">
              <button className="sl-btn sl-btn-primary" disabled={sel.status !== 'active'} onClick={() => go('deposit')}>Deposit</button>
              <button className="sl-btn" style={{ background: 'var(--sl-navy)', color: '#fff' }}
                      disabled={sel.status !== 'active'} onClick={() => go('withdraw')}>Withdraw</button>
            </div>
            {sel.status !== 'active' && <p className="text-danger small mt-3 mb-0">This account is frozen. No deposits or withdrawals.</p>}
          </div>
        )}
      </div>
    </>
  );
}