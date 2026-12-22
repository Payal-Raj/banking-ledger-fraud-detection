import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, TriangleAlert, Flame, CheckCircle2, ListChecks } from 'lucide-react';
import { api } from './api';

// triggered_rules can arrive as an array or as a string like "{A,B}"
function rulesOf(a) {
  const r = a.triggered_rules;
  if (Array.isArray(r)) return r;
  if (typeof r === 'string') return r.replace(/[{}"]/g, '').split(',').filter(Boolean);
  return [];
}

function ago(iso) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} d ago`;
}

const ruleClass = (r) =>
  r === 'LARGE_AMOUNT' ? 'chip-red'
  : r === 'VELOCITY' || r === 'SPIKE' ? 'chip-amber'
  : 'chip-blue';

const riskColor = (s) => (s >= 70 ? '#c62828' : s >= 40 ? '#b26b00' : '#5f6f81');

const statusClass = (s) =>
  s === 'pending' ? 'badge-pending' : s === 'confirmed_fraud' ? 'badge-frozen' : 'badge-active';

// reviewed = true shows only alerts that already have a decision
export default function Alerts({ reviewed = false }) {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [tab, setTab] = useState(reviewed ? 'all' : 'pending');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setTab(reviewed ? 'all' : 'pending');
    api(reviewed ? '/alerts?reviewed=1' : '/alerts')
      .then(setAlerts)
      .catch((e) => setError(e.message));
  }, [reviewed]);

  const counts = useMemo(() => {
    const c = {};
    alerts.forEach((a) => { c[a.status] = (c[a.status] || 0) + 1; });
    return c;
  }, [alerts]);

  const pending = alerts.filter((a) => a.status === 'pending');
  const highRisk = pending.filter((a) => a.risk_score >= 70).length;
  const decided = alerts.length - pending.length;

  const shown = alerts
    .filter((a) => tab === 'all' || a.status === tab)
    .filter((a) => {
      const t = q.trim().toLowerCase();
      if (!t) return true;
      return [a.full_name, a.account_number, `txn-${a.txn_id}`].join(' ').toLowerCase().includes(t);
    });

  const tabs = reviewed
    ? ['all', ...Object.keys(counts)]
    : ['pending', ...Object.keys(counts).filter((s) => s !== 'pending'), 'all'];

  return (
    <>
      <h1 className="page-title">{reviewed ? 'Reviewed alerts' : 'Fraud alerts'}</h1>
      <p className="page-sub">
        {reviewed ? 'Decisions already made by analysts.' : 'Highest risk first. Every alert needs a decision.'}
      </p>

      {error && <div className="lg-error">{error}</div>}

      {!reviewed && (
        <div className="st-tiles">
          <Tile label="Pending" value={pending.length} note={`${highRisk} high risk`} icon={TriangleAlert} tone="amber" />
          <Tile label="Reviewed" value={decided} note="Decided by analysts" icon={CheckCircle2} tone="green" />
          <Tile label="High risk" value={highRisk} note="Score 70 or more, pending" icon={Flame} tone="red" />
          <Tile label="All alerts" value={alerts.length} note="Ever raised" icon={ListChecks} tone="navy" />
        </div>
      )}

      <div className="panel p-0">
        <div className="al-bar">
          <div className="al-tabs">
            {tabs.map((t) => (
              <button key={t} className={`al-pill ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>
                {t === 'all' ? 'All' : t.replace('_', ' ')}
                {t !== 'all' && <span> {counts[t] || 0}</span>}
              </button>
            ))}
          </div>
          <div className="al-search">
            <Search size={16} />
            <input placeholder="Search name, account or txn" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        <table className="st-table">
          <thead>
            <tr>
              <th>Customer</th><th>Rules triggered</th><th>Risk</th>
              <th>Raised</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((a) => (
              <tr key={a.alert_id}>
                <td>
                  <div className="al-cust">
                    <div className="al-av">{(a.full_name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
                    <div>
                      <b>{a.full_name}</b>
                      <small>{a.account_number} · TXN-{a.txn_id}</small>
                    </div>
                  </div>
                </td>
                <td>
                  <div className="al-chips">
                    {rulesOf(a).map((r) => <span key={r} className={`chip ${ruleClass(r)}`}>{r}</span>)}
                  </div>
                </td>
                <td>
                  <div className="al-risk">
                    <div className="al-track"><div style={{ width: `${a.risk_score}%`, background: riskColor(a.risk_score) }} /></div>
                    <b style={{ color: riskColor(a.risk_score) }}>{a.risk_score}</b>
                  </div>
                </td>
                <td className="text-muted">{ago(a.created_at)}</td>
                <td><span className={`badge-soft ${statusClass(a.status)}`}>{a.status.replace('_', ' ')}</span></td>
                <td className="num">
                  <button className="sl-btn sl-btn-sm sl-btn-primary al-review"
                          onClick={() => navigate(`/analyst/alerts/${a.alert_id}`)}>
                    {reviewed ? 'View' : 'Review'}
                  </button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan="6" className="text-center text-muted py-5">No alerts here.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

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