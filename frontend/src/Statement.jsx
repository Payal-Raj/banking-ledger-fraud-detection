import { useEffect, useState } from 'react';
import { api } from './api';

const fmt = (n) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2 });

export default function Statement() {
  const [accounts, setAccounts] = useState([]);
  const [acc, setAcc] = useState('');
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/accounts').then((d) => {
      setAccounts(d);
      if (d.length) setAcc(String(d[0].account_id));
    }).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!acc) return;
    api(`/statement/${acc}`).then(setRows).catch((e) => setError(e.message));
  }, [acc]);

  const shown = rows.filter((r) =>
    filter === 'all' ? true : filter === 'in' ? r.direction === 'credit' : r.direction === 'debit');

  const totalIn = rows.filter((r) => r.direction === 'credit').reduce((s, r) => s + Number(r.amount), 0);
  const totalOut = rows.filter((r) => r.direction === 'debit').reduce((s, r) => s + Number(r.amount), 0);
  const closing = rows.length ? Number(rows[0].running_balance) : 0;
  const opening = closing - totalIn + totalOut;
  const current = accounts.find((a) => String(a.account_id) === acc);

  return (
    <>
      <h1 className="page-title">Statement</h1>
      <p className="page-sub">{current ? `${current.account_number} · ${current.account_type}` : ''}</p>
      {error && <div className="lg-error mb-3">{error}</div>}

      <div className="st-filters">
        <select className="tf-select" style={{ width: 260 }} value={acc} onChange={(e) => setAcc(e.target.value)}>
          {accounts.map((a) => (
            <option key={a.account_id} value={a.account_id}>{a.account_number} · {a.account_type}</option>
          ))}
        </select>
        <div className="st-tabs">
          {[['all', 'All'], ['in', 'Money in'], ['out', 'Money out']].map(([k, label]) => (
            <button key={k} className={`st-tab ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="st-tiles">
        <div className="st-tile"><small>OPENING BALANCE</small><h4>{fmt(opening)}</h4></div>
        <div className="st-tile"><small>TOTAL IN</small><h4 style={{ color: '#007f5a' }}>+ {fmt(totalIn)}</h4></div>
        <div className="st-tile"><small>TOTAL OUT</small><h4>- {fmt(totalOut)}</h4></div>
        <div className="st-tile"><small>CLOSING BALANCE</small><h4>{fmt(closing)}</h4></div>
      </div>

      <div className="panel p-0" style={{ overflow: 'hidden' }}>
        <table className="st-table">
          <thead>
            <tr>
              <th>DATE</th><th>TYPE</th>
              <th className="num">DEBIT</th><th className="num">CREDIT</th><th className="num">BALANCE</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i}>
                <td>{new Date(r.created_at).toLocaleString()}</td>
                <td className="text-capitalize">{r.txn_type}</td>
                <td className="num dr">{r.direction === 'debit' ? fmt(r.amount) : '-'}</td>
                <td className="num cr">{r.direction === 'credit' ? fmt(r.amount) : '-'}</td>
                <td className="num">{fmt(r.running_balance)}</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan="5" className="text-center text-muted py-4">No entries yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}