import { useEffect, useState } from 'react';
import { api } from './api';

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState(null);

  async function load() {
    try {
      const data = await api('/accounts');
      setAccounts(data);
      if (data.length) setFrom((f) => f || data[0].account_id);
    } catch (e) {
      setMsg({ type: 'danger', text: e.message });
    }
  }

  useEffect(() => { load(); }, []);

  async function handleTransfer(e) {
    e.preventDefault();
    setMsg(null);
    try {
      const r = await api('/transfer', {
        method: 'POST',
        body: { fromAccount: Number(from), toAccount: Number(to), amount: Number(amount) },
      });
      setMsg({ type: 'success', text: `Transfer successful (transaction #${r.txnId})` });
      setAmount('');
      load();
    } catch (err) {
      setMsg({ type: 'danger', text: err.message });
    }
  }

  return (
    <div className="container mt-4">
      <h4>My Accounts</h4>
      <table className="table table-bordered mt-3">
        <thead className="table-light">
          <tr><th>ID</th><th>Account No</th><th>Type</th><th>Balance</th><th>Status</th></tr>
        </thead>
        <tbody>
          {accounts.map((a) => (
            <tr key={a.account_id}>
              <td>{a.account_id}</td>
              <td>{a.account_number}</td>
              <td>{a.account_type}</td>
              <td>{Number(a.balance).toLocaleString()}</td>
              <td>{a.status}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="card mt-4" style={{ maxWidth: 450 }}>
        <div className="card-body">
          <h5 className="card-title">Transfer money</h5>
          {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
          <form onSubmit={handleTransfer}>
            <label className="form-label">From</label>
            <select className="form-select mb-2" value={from} onChange={(e) => setFrom(e.target.value)}>
              {accounts.map((a) => (
                <option key={a.account_id} value={a.account_id}>
                  {a.account_number} (balance {Number(a.balance).toLocaleString()})
                </option>
              ))}
            </select>
            <label className="form-label">To account ID</label>
            <input className="form-control mb-2" type="number" value={to}
                   onChange={(e) => setTo(e.target.value)} />
            <label className="form-label">Amount</label>
            <input className="form-control mb-3" type="number" step="0.01" value={amount}
                   onChange={(e) => setAmount(e.target.value)} />
            <button className="btn btn-primary w-100">Send</button>
          </form>
        </div>
      </div>
    </div>
  );
}