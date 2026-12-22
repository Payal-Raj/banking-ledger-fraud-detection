import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, TriangleAlert, Snowflake, Check, ArrowRight } from 'lucide-react';
import { api } from './api';

const RULE_INFO = {
  LARGE_AMOUNT: ['Large amount', 'The transfer is much bigger than the usual limit.'],
  VELOCITY: ['Too many, too fast', 'Many transfers were sent in a very short time.'],
  SPIKE: ['Sudden spike', "Far larger than this account's normal transfer size."],
  ODD_HOURS: ['Odd hours', 'Made at night, when activity is rare.'],
  NEW_BENEFICIARY: ['New receiver', 'First payment to this account.'],
};
const ruleClass = (r) =>
  r === 'LARGE_AMOUNT' ? 'chip-red' : r === 'VELOCITY' || r === 'SPIKE' ? 'chip-amber' : 'chip-blue';
const riskColor = (s) => (s >= 70 ? '#c62828' : s >= 40 ? '#b26b00' : '#5f6f81');
const money = (v) => Number(v).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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

function Gauge({ value }) {
  const color = riskColor(value);
  return (
    <svg width="200" height="124" viewBox="0 0 180 112">
      <path d="M20 92 A70 70 0 0 1 160 92" fill="none" stroke="#eef2f6" strokeWidth="14" strokeLinecap="round" />
      <path d="M20 92 A70 70 0 0 1 160 92" fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
            pathLength="100" strokeDasharray="100" strokeDashoffset={100 - Math.min(100, value)} />
      <text x="90" y="84" textAnchor="middle" fontWeight="700" fontSize="38" fill="#0b2545">{value}</text>
      <text x="90" y="104" textAnchor="middle" fontWeight="600" fontSize="10.5" fill="#8493a4" letterSpacing=".8">RISK SCORE</text>
    </svg>
  );
}

export default function AlertReview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [a, setA] = useState(null);
  const [queue, setQueue] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setA(null);
    setError('');
    api(`/alerts/${id}`).then(setA).catch((e) => setError(e.message));
    api('/alerts').then(setQueue).catch(() => {});
  }, [id]);

  async function decide(decision) {
    if (decision === 'confirmed_fraud' &&
        !window.confirm('Confirm this transaction as fraud? This cannot be changed later.')) return;
    setBusy(true);
    setError('');
    try {
      await api(`/alerts/${id}/review`, { method: 'POST', body: { decision } });
      navigate('/analyst');
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  if (error && !a) return <div className="lg-error">{error}</div>;
  if (!a) return <p className="text-muted">Loading alert...</p>;

  const pending = a.status === 'pending';
  const amounts = a.history.map((h) => Number(h.amount));
  const avg = amounts.length ? amounts.reduce((s, x) => s + x, 0) / amounts.length : 0;
  const times = avg > 0 ? Math.round(Number(a.amount) / avg) : null;
  const bars = [...amounts, Number(a.amount)];
  const max = Math.max(...bars);
  const rules = rulesOf(a);
  const pendingQueue = queue.filter((q) => q.status === 'pending').slice(0, 6);

  return (
    <>
      <div className="rv-crumb">
        <Link to="/analyst">Fraud alerts</Link> <ChevronRight size={14} /> <b>Alert #{a.alert_id}</b>
      </div>

      <div className="rv-grid">
        {/* queue */}
        <div className="rv-queue">
          <small className="rv-label">QUEUE · {queue.filter((q) => q.status === 'pending').length} PENDING</small>
          {pendingQueue.map((q) => (
            <div key={q.alert_id}
                 className={`rv-q ${String(q.alert_id) === String(id) ? 'on' : ''}`}
                 onClick={() => navigate(`/analyst/alerts/${q.alert_id}`)}>
              <div className="rv-q-score" style={{ color: String(q.alert_id) === String(id) ? '#fff' : riskColor(q.risk_score) }}>
                {q.risk_score}
              </div>
              <div>
                <b>{q.full_name}</b>
                <small>{ago(q.created_at)}</small>
              </div>
            </div>
          ))}
        </div>

        {/* middle */}
        <div className="rv-mid">
          <div className="panel">
            <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
              <div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <h2 className="rv-title">PKR {money(a.amount)} {a.txn_type}</h2>
                  <span className={`badge-soft ${pending ? 'badge-pending' : 'badge-active'}`}>{a.status}</span>
                </div>
                <div className="text-muted">TXN-{a.txn_id} · {new Date(a.txn_time).toLocaleString()}</div>
              </div>
              {a.risk_score >= 70 && <span className="chip chip-red rv-high"><TriangleAlert size={14} /> High risk</span>}
            </div>
            <hr />
            <div className="rv-parties">
              <div className="rv-party"><small className="rv-label">FROM</small><b>{a.from_name || 'Bank cash'}</b><span>{a.from_number}</span></div>
              <div className="rv-arrow"><ArrowRight size={18} /></div>
              <div className="rv-party"><small className="rv-label">TO</small><b>{a.to_name || 'Bank cash'}</b><span>{a.to_number}</span></div>
            </div>
          </div>

          <div className="panel">
            <h3 className="rv-h3">Why it was flagged</h3>
            {rules.length === 0 && <p className="text-muted mb-0">No rule details recorded.</p>}
            {rules.map((r) => (
              <div className="rv-rule" key={r}>
                <span className={`chip ${ruleClass(r)}`}>{r}</span>
                <div>
                  <b>{RULE_INFO[r]?.[0] || r}</b>
                  <small>{RULE_INFO[r]?.[1] || 'Triggered by a fraud rule.'}</small>
                </div>
              </div>
            ))}
          </div>

          <div className="panel">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <h3 className="rv-h3 mb-0">Account behaviour</h3>
              {avg > 0 && <span className="chip chip-grey">Typical transfer: PKR {money(avg)}</span>}
            </div>
            <div className="rv-bars">
              {bars.map((v, i) => (
                <div key={i} className="rv-bar"
                     style={{ height: `${Math.max(3, (v / max) * 100)}%`,
                              background: i === bars.length - 1 ? '#c62828' : '#c9d5e3' }}
                     title={`PKR ${money(v)}`} />
              ))}
            </div>
            <p className="text-muted mb-0" style={{ fontSize: '0.88rem' }}>
              {bars.length === 1
                ? 'No earlier transfers from this account.'
                : times && times > 1
                  ? `This transfer is about ${times} times this account's average.`
                  : 'This transfer is close to the account average.'}
            </p>
          </div>
        </div>

        {/* right */}
        <div className="rv-right">
          <div className="panel text-center">
            <Gauge value={a.risk_score} />
            <div className="text-muted" style={{ fontSize: '0.88rem' }}>
              Combined from {rules.length} rule{rules.length === 1 ? '' : 's'}
            </div>
          </div>

          <div className="panel">
            <h3 className="rv-h3">Your decision</h3>
            {pending ? (
              <>
                <p className="text-muted" style={{ fontSize: '0.9rem' }}>
                  Your decision is saved in the database and cannot be changed later.
                </p>
                {error && <div className="lg-error mb-3">{error}</div>}
                <button className="sl-btn rv-btn rv-red" disabled={busy} onClick={() => decide('confirmed_fraud')}>
                  <Snowflake size={17} /> Confirm fraud
                </button>
                <button className="sl-btn sl-btn-primary rv-btn" disabled={busy} onClick={() => decide('false_alarm')}>
                  <Check size={17} /> False alarm
                </button>
              </>
            ) : (
              <p className="mb-0">
                Already reviewed{a.reviewed_by ? ` by ${a.reviewed_by}` : ''}. Status: <b>{a.status}</b>.
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}