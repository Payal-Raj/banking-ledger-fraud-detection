import { useEffect, useState } from 'react';
import { Users, ArrowLeftRight, TriangleAlert, Ban, CheckCircle2, XCircle } from 'lucide-react';
import { api } from './api';

const num = (v) => Number(v).toLocaleString('en-PK');

function Tile({ label, value, note, icon: Icon, tone }) {
  return (
    <div className="st-tile">
      <div className="d-flex justify-content-between align-items-start">
        <small>{label.toUpperCase()}</small>
        <div className={`al-tile-ic ic-${tone}`}><Icon size={17} /></div>
      </div>
      <h4 style={{ fontSize: '2rem' }}>{value}</h4>
      <span className="text-muted" style={{ fontSize: '0.85rem' }}>{note}</span>
    </div>
  );
}

export default function Admin() {
  const [ov, setOv] = useState(null);
  const [rules, setRules] = useState([]);
  const [audit, setAudit] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/overview').then(setOv).catch((e) => setError(e.message));
    api('/admin/rules').then(setRules).catch((e) => setError(e.message));
    api('/admin/audit').then(setAudit).catch((e) => setError(e.message));
  }, []);

  async function toggle(r) {
    try {
      await api(`/admin/rules/${r.rule_id}`, { method: 'PATCH', body: { is_active: !r.is_active } });
      setRules(rules.map((x) => (x.rule_id === r.rule_id ? { ...x, is_active: !r.is_active } : x)));
    } catch (e) {
      setError(e.message);
    }
  }

  if (error && !ov) return <div className="lg-error">{error}</div>;
  if (!ov) return <p className="text-muted">Loading...</p>;

  const k = ov.kpi;
  const max = Math.max(1, ...ov.daily.map((d) => Number(d.n)));
  const allGood = ov.checks.every((c) => c.bad === 0);

  return (
    <>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
        <div>
          <h1 className="page-title">System overview</h1>
          <p className="page-sub">Live health of the ledger and the fraud engine.</p>
        </div>
        <span className={`chip ${allGood ? 'chip-ok' : 'chip-red'} ad-health`}>
          {allGood ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
          {allGood ? 'All checks passed' : 'Integrity problem found'}
        </span>
      </div>

      {error && <div className="lg-error mb-3">{error}</div>}

      <div className="st-tiles">
        <Tile label="Customers" value={num(k.customers)} note={`${num(k.accounts)} accounts`} icon={Users} tone="blue" />
        <Tile label="Transactions today" value={num(k.txn_today)} note={`PKR ${num(k.volume_today)} moved`} icon={ArrowLeftRight} tone="green" />
        <Tile label="Pending alerts" value={num(k.pending_alerts)} note={`${num(k.high_alerts)} high risk`} icon={TriangleAlert} tone="amber" />
        <Tile label="Not active" value={num(k.inactive_accounts)} note="Frozen or closed accounts" icon={Ban} tone="red" />
      </div>

      <div className="ad-grid">
        <div className="panel">
          <h3 className="rv-h3">Transactions per day</h3>
          <div className="ad-bars">
            {ov.daily.map((d, i) => (
              <div key={i} className="ad-col" title={`${d.label}: ${d.n}`}>
                <div className="ad-bar"
                     style={{ height: `${Math.max(3, (Number(d.n) / max) * 100)}%`,
                              background: i === ov.daily.length - 1 ? '#0b2545' : '#00a676' }} />
                <small>{d.label.slice(0, 2)}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3 className="rv-h3">Ledger integrity</h3>
          {ov.checks.map((c) => (
            <div className="ad-check" key={c.name}>
              {c.bad === 0
                ? <CheckCircle2 size={22} color="#007f5a" />
                : <XCircle size={22} color="#c62828" />}
              <div>
                <b>{c.name}</b>
                <small>{c.bad === 0 ? `Checked ${num(c.total)}, no problems` : `${num(c.bad)} problem(s) out of ${num(c.total)}`}</small>
              </div>
            </div>
          ))}
          <small className="text-muted">Runs live on the database each time this page opens.</small>
        </div>
      </div>

      <div className="ad-grid">
        <div className="panel p-0">
          <div className="p-3 pb-2"><h3 className="rv-h3 mb-0">Fraud rules</h3></div>
          <table className="st-table">
            <thead><tr><th>Rule</th><th>What it checks</th><th>Points</th><th className="num">On</th></tr></thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.rule_id}>
                  <td><span className="chip chip-blue">{r.rule_code}</span></td>
                  <td className="text-muted">{r.description}</td>
                  <td><b>{r.points}</b></td>
                  <td className="num">
                    <button className={`ad-switch ${r.is_active ? 'on' : ''}`} onClick={() => toggle(r)}
                            title={r.is_active ? 'Switch off' : 'Switch on'}><i /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel">
          <h3 className="rv-h3">Audit log</h3>
          {audit.length === 0 && <p className="text-muted mb-0">No entries yet.</p>}
          {audit.map((a) => (
            <div className="ad-audit" key={a.audit_id}>
              <span className="chip chip-grey">{a.operation}</span>
              <div>
                <b>{a.table_name}</b>
                <small>{a.changed_by} · {new Date(a.changed_at).toLocaleString()}</small>
                <code>{JSON.stringify(a.row_data).slice(0, 70)}</code>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}