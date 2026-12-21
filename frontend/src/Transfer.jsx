import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, ShieldCheck } from 'lucide-react';
import { api } from './api';

const fmt = (n) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2 });
const quick = [1000, 5000, 10000, 25000];

export default function Transfer() {
  const [accounts, setAccounts] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState(1); // 1 details, 2 review, 3 done
  const [error, setError] = useState('');
  const [txnId, setTxnId] = useState(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    const data = await api('/accounts');
    setAccounts(data);
    if (data.length) setFrom((f) => f || String(data[0].account_id));
  }
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  const fromAcc = accounts.find((a) => String(a.account_id) === String(from));
  const toAcc = accounts.find((a) => String(a.account_id) === String(to));
  const amt = Number(amount) || 0;
  const after = fromAcc ? Number(fromAcc.balance) - amt : 0;

  function review(e) {
    e.preventDefault();
    setError('');
    if (!to) return setError('Enter the destination account ID');
    if (String(to) === String(from)) return setError('Choose a different destination account');
    if (amt <= 0) return setError('Enter an amount greater than zero');
    setStep(2);
  }

  async function confirm() {
    setError('');
    setLoading(true);
    try {
      const r = await api('/transfer', {
        method: 'POST',
        body: { fromAccount: Number(from), toAccount: Number(to), amount: amt },
      });
      setTxnId(r.txnId);
      setStep(3);
      load();
    } catch (err) {
      setError(err.message.includes('chk_balance_non_negative') ? 'Insufficient funds' : err.message);
      setStep(1);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setTo(''); setAmount(''); setStep(1); setError(''); setTxnId(null);
  }

  if (step === 3) {
    return (
      <div className="panel tf-success" style={{ maxWidth: 520 }}>
        <div className="tick"><Check size={34} /></div>
        <h3 className="fw-bold">Transfer complete</h3>
        <p className="text-muted">
          PKR {fmt(amt)} sent to account {to}. Transaction #{txnId} is recorded in the ledger.
        </p>
        <div className="d-flex gap-2 justify-content-center">
          <button className="sl-btn sl-btn-primary" onClick={reset}>New transfer</button>
          <Link to="/accounts" className="sl-btn sl-btn-outline">Dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <h1 className="page-title">Transfer money</h1>
      <p className="page-sub">
        Step {step} of 3 · {step === 1 ? 'Enter details' : 'Review and confirm'}
      </p>

      <div className="tf-grid">
        <div className="panel">
          {error && <div className="lg-error mb-3">{error}</div>}

          {step === 1 ? (
            <form onSubmit={review}>
              <label className="tf-label" style={{ marginTop: 0 }}>From account</label>
              <select className="tf-select" value={from} onChange={(e) => setFrom(e.target.value)}>
                {accounts.map((a) => (
                  <option key={a.account_id} value={a.account_id}>
                    {a.account_number} · {a.account_type} · PKR {fmt(a.balance)}
                  </option>
                ))}
              </select>

              <label className="tf-label">To account ID</label>
              <input className="tf-input" type="number" value={to}
                     onChange={(e) => setTo(e.target.value)} placeholder="e.g. 3" />

              <label className="tf-label">Amount (PKR)</label>
              <input className="tf-input tf-amount" type="number" step="0.01" value={amount}
                     onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
              <div className="tf-chips">
                {quick.map((q) => (
                  <button type="button" key={q} className="tf-chip" onClick={() => setAmount(String(q))}>
                    {q.toLocaleString()}
                  </button>
                ))}
              </div>

              <div className="tf-actions">
                <Link to="/accounts" className="sl-btn sl-btn-outline">Cancel</Link>
                <button className="sl-btn sl-btn-primary">Review transfer <ChevronRight size={18} /></button>
              </div>
            </form>
          ) : (
            <>
              <h5 className="fw-bold">Please confirm</h5>
              <p className="text-muted mb-1">From <b>{fromAcc?.account_number}</b></p>
              <p className="text-muted mb-1">To account ID <b>{to}</b>{toAcc ? ` (${toAcc.account_number})` : ''}</p>
              <h2 className="fw-bold my-3">PKR {fmt(amt)}</h2>
              <div className="tf-actions">
                <button className="sl-btn sl-btn-outline" onClick={() => setStep(1)} disabled={loading}>Back</button>
                <button className="sl-btn sl-btn-primary" onClick={confirm} disabled={loading}>
                  {loading ? 'Sending...' : 'Confirm and send'}
                </button>
              </div>
            </>
          )}
        </div>

        <div>
          <div className="tf-summary">
            <div className="d-flex justify-content-between">
              <b>Transfer summary</b><small>Draft</small>
            </div>
            <div className="row-line"><span>You send</span><b>PKR {fmt(amt)}</b></div>
            <div className="row-line"><span>Fee</span><b>PKR 0.00</b></div>
            <div className="row-line">
              <span>Balance after</span><b className="after">PKR {fmt(after)}</b>
            </div>
          </div>

          <div className="panel mt-3">
            <div className="d-flex justify-content-between align-items-center">
              <b>Ledger preview</b>
              <span className="badge-soft" style={{ background: '#e6eefb', color: '#1f4fa3' }}>Double-entry</span>
            </div>
            <p className="text-muted small mt-2 mb-0">
              This is what the database will record. The two lines cancel out to zero.
            </p>
            <table className="ledger-table">
              <thead>
                <tr><th align="left">ACCOUNT</th><th className="num">DEBIT</th><th className="num">CREDIT</th></tr>
              </thead>
              <tbody>
                <tr><td>{fromAcc?.account_number || '-'}</td><td className="num">{amt ? fmt(amt) : '-'}</td><td className="num">-</td></tr>
                <tr><td>{toAcc?.account_number || (to ? `Account ${to}` : '-')}</td><td className="num">-</td><td className="num credit">{amt ? fmt(amt) : '-'}</td></tr>
              </tbody>
              <tfoot>
                <tr><td>Net</td><td className="num">{fmt(amt)}</td><td className="num">{fmt(amt)}</td></tr>
              </tfoot>
            </table>
          </div>

          <div className="panel mt-3 d-flex gap-3 align-items-center">
            <ShieldCheck size={26} color="#007f5a" />
            <div>
              <b>Fraud-checked automatically</b>
              <div className="text-muted small">Unusual transfers are held for review, not lost.</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}