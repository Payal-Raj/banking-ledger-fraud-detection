import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Delete } from 'lucide-react';
import { api } from './api';

const fmt = (n) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2 });
const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '<'];

export default function TellerCounter() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') || 'deposit');
  const [account, setAccount] = useState(null);
  const [accountId, setAccountId] = useState(params.get('account') || '');
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  async function loadAccount(id) {
    if (!id) return;
    const r = await api(`/lookup?q=`);
    setAccount(r.find((a) => String(a.account_id) === String(id)) || null);
  }
  useEffect(() => { loadAccount(accountId).catch((e) => setMsg({ ok: false, text: e.message })); }, [accountId]);

  function press(k) {
    if (k === '<') return setAmount((a) => a.slice(0, -1));
    if (k === '.' && amount.includes('.')) return;
    setAmount((a) => a + k);
  }

  const amt = Number(amount) || 0;
  const before = account ? Number(account.balance) : 0;
  const afterBal = mode === 'deposit' ? before + amt : before - amt;

  async function post() {
    setMsg(null);
    if (!account) return setMsg({ ok: false, text: 'Pick a customer first (Customer lookup)' });
    if (amt <= 0) return setMsg({ ok: false, text: 'Enter an amount' });
    setLoading(true);
    try {
      const r = await api(`/${mode}`, { method: 'POST', body: { account: account.account_id, amount: amt } });
      setMsg({ ok: true, text: `${mode === 'deposit' ? 'Deposit' : 'Withdrawal'} posted. Transaction #${r.txnId}` });
      setAmount('');
      loadAccount(accountId);
    } catch (e) {
      setMsg({ ok: false, text: e.message.includes('chk_balance_non_negative') ? 'Insufficient funds' : e.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="d-flex justify-content-between align-items-start">
        <div>
          <h1 className="page-title">Cash counter</h1>
          <p className="page-sub">
            {account ? <>Customer: <b>{account.full_name}</b> · {account.account_number}</> : 'No customer selected. Use Customer lookup first.'}
          </p>
        </div>
        <div className="mode-tabs">
          {['deposit', 'withdraw'].map((m) => (
            <button key={m} className={`st-tab text-capitalize ${mode === m ? 'on' : ''}`} onClick={() => setMode(m)}>{m}</button>
          ))}
        </div>
      </div>

      {msg && (
        <div className={msg.ok ? 'alert alert-success' : 'lg-error mb-3'}>{msg.text}</div>
      )}

      <div className="row g-3">
        <div className="col-lg-5">
          <div className="panel">
            <small className="text-muted fw-bold">AMOUNT (PKR)</small>
            <div className="big-amount">{amount ? Number(amount).toLocaleString() + (amount.endsWith('.') ? '.' : '') : '0'}</div>
            <div className="tf-chips">
              {[1000, 5000, 10000, 50000].map((q) => (
                <button key={q} type="button" className="tf-chip" onClick={() => setAmount(String(q))}>{q.toLocaleString()}</button>
              ))}
            </div>
            <div className="pad">
              {keys.map((k) => (
                <button key={k} onClick={() => press(k)}>{k === '<' ? <Delete size={22} /> : k}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="panel">
            <div className="d-flex justify-content-between">
              <b>Posting preview</b>
              <span className="badge-soft badge-pending">Not posted yet</span>
            </div>
            <table className="ledger-table">
              <thead><tr><th align="left">ACCOUNT</th><th className="num">DEBIT</th><th className="num">CREDIT</th></tr></thead>
              <tbody>
                <tr>
                  <td>{mode === 'deposit' ? 'CASH-0001 (bank vault)' : account?.account_number || '-'}</td>
                  <td className="num">{amt ? fmt(amt) : '-'}</td><td className="num">-</td>
                </tr>
                <tr>
                  <td>{mode === 'deposit' ? account?.account_number || '-' : 'CASH-0001 (bank vault)'}</td>
                  <td className="num">-</td><td className="num credit">{amt ? fmt(amt) : '-'}</td>
                </tr>
              </tbody>
              <tfoot><tr><td>Net</td><td className="num">{fmt(amt)}</td><td className="num">{fmt(amt)}</td></tr></tfoot>
            </table>
            <div className="d-flex justify-content-between mt-3 text-muted"><span>Balance before</span><b className="text-dark">{fmt(before)}</b></div>
            <div className="d-flex justify-content-between mt-2"><span className="text-muted">Balance after</span><b style={{ color: '#007f5a', fontSize: '1.4rem' }}>{fmt(afterBal)}</b></div>
          </div>
          <button className="sl-btn sl-btn-primary w-100 justify-content-center mt-3" style={{ height: 54 }}
                  onClick={post} disabled={loading}>
            <Check size={18} /> {loading ? 'Posting...' : `Post ${mode}`}
          </button>
          <button className="sl-btn sl-btn-outline w-100 justify-content-center mt-2" onClick={() => setAmount('')}>Clear</button>
        </div>
      </div>
    </>
  );
}