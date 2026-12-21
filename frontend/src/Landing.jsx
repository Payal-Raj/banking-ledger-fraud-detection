import { Link } from 'react-router-dom';
import {
  ArrowLeftRight, BookOpen, TriangleAlert, Lock, Users, FileText,
  ShieldCheck, TrendingUp, Check, ChevronRight, User, Wallet, Settings,
} from 'lucide-react';

const features = [
  { icon: ArrowLeftRight, tone: 'ic-green', title: 'Instant transfers',
    text: 'Move money between accounts in one atomic step. It either fully happens or not at all.' },
  { icon: BookOpen, tone: 'ic-navy', title: 'Double-entry ledger',
    text: 'Every transaction posts a debit and a matching credit. The books always balance.' },
  { icon: TriangleAlert, tone: 'ic-amber', title: 'Fraud detection',
    text: 'Rules score every transfer. Risky ones are flagged for a human to review.' },
  { icon: Lock, tone: 'ic-blue', title: 'Tamper-proof history',
    text: 'Ledger rows can never be edited or deleted. Mistakes are fixed with reversals.' },
  { icon: Users, tone: 'ic-grey', title: 'Role-based access',
    text: 'Customers, tellers and analysts each see only what they should.' },
  { icon: FileText, tone: 'ic-green', title: 'Clear statements',
    text: 'Every line shows a running balance, built from the ledger itself.' },
];

const steps = [
  { title: 'Sign in', text: 'Pick your role. The database decides what you can see.' },
  { title: 'Send money', text: 'Choose accounts and amount. Row locks keep it safe.' },
  { title: 'Fraud check', text: 'Rules score the transfer in milliseconds, inside the database.' },
  { title: 'Reviewed & recorded', text: 'Analysts review alerts. The ledger keeps the proof.' },
];

const roles = [
  { icon: User, title: 'Customer', text: 'View accounts, transfer money, read statements.' },
  { icon: Wallet, title: 'Teller', text: 'Look up customers, post deposits and withdrawals.' },
  { icon: TriangleAlert, title: 'Analyst', text: 'Work the fraud queue. Confirm or clear every alert.' },
  { icon: Settings, title: 'Admin', text: 'Monitor integrity, tune rules, read the audit log.' },
];

export default function Landing() {
  return (
    <>
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <Link to="/"><img src="/logo-horizontal.svg" alt="SafeLedger" height="34" /></Link>
          <nav className="lp-nav-links">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#roles">Roles</a>
          </nav>
          <Link to="/login" className="sl-btn sl-btn-primary sl-btn-sm">Log in</Link>
        </div>
      </header>

      <section className="lp-hero">
        <div className="lp-wrap lp-hero-grid">
          <div>
            <span className="lp-pill"><ShieldCheck size={16} /> Built on PostgreSQL · ACID guaranteed</span>
            <h1 className="lp-title">Bank. Transfer. <span>Trust.</span></h1>
            <p className="lp-lead">
              A banking ledger where the database does the heavy lifting: balanced books,
              safe concurrent transfers, and fraud flagged before it hurts.
            </p>
            <div className="lp-cta">
              <Link to="/login" className="sl-btn sl-btn-primary">
                Log in to SafeLedger <ChevronRight size={18} />
              </Link>
              <a href="#how" className="sl-btn sl-btn-outline">See how it works</a>
            </div>
            <div className="lp-stats">
              <div className="lp-stat"><b>0</b><span>unbalanced entries</span></div>
              <div className="lp-stat"><b>5</b><span>live fraud rules</span></div>
              <div className="lp-stat"><b>4</b><span>access roles</span></div>
            </div>
          </div>

          <div className="lp-visual">
            <div className="lp-balance">
              <small>Total balance</small>
              <h2>PKR 300,800.00</h2>
              <div className="lp-sub">
                <div><small>PK-0001 · Savings</small><b>248,500.00</b></div>
                <div><small>PK-0002 · Current</small><b>52,300.00</b></div>
              </div>
            </div>
            <div className="lp-float lp-float-1">
              <div className="d-flex gap-2 align-items-center mb-2">
                <TriangleAlert size={20} color="#a86400" />
                <div>
                  <b>Large transfer held</b>
                  <div className="text-muted small">PKR 600,000 · Risk score 40</div>
                </div>
              </div>
              <span className="lp-tag lp-tag-warn">LARGE_AMOUNT</span>{' '}
              <span className="lp-tag lp-tag-grey">Pending review</span>
            </div>
            <div className="lp-float lp-float-2">
              <div className="d-flex justify-content-between">
                <div className="d-flex gap-2 align-items-center">
                  <Check size={20} color="#007f5a" />
                  <div>
                    <b>Transfer complete</b>
                    <div className="text-muted small">To PK-0002</div>
                  </div>
                </div>
                <b>-5,000</b>
              </div>
              <hr className="my-2" />
              <div className="d-flex justify-content-between text-muted small">
                <span>Ledger entries</span><span>Debit 5,000 · Credit 5,000</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="lp-section">
        <div className="lp-wrap text-center">
          <div className="lp-eyebrow">Features</div>
          <h2 className="lp-h2">Everything a ledger needs, nothing it doesn't</h2>
          <div className="lp-features text-start">
            {features.map((f) => (
              <div className="lp-card" key={f.title}>
                <div className={`lp-icon ${f.tone}`}><f.icon size={22} /></div>
                <h5>{f.title}</h5>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="lp-wrap">
        <div className="lp-dark">
          <div className="lp-eyebrow">How it works</div>
          <h2 className="lp-h2">From tap to proof in four steps</h2>
          <div className="lp-steps">
            {steps.map((s, i) => (
              <div key={s.title}>
                <div className={`lp-step-num ${i === 3 ? 'last' : ''}`}>0{i + 1}</div>
                <h5>{s.title}</h5>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="roles" className="lp-section">
        <div className="lp-wrap lp-roles-grid">
          <div>
            <div className="lp-eyebrow">Roles</div>
            <h2 className="lp-h2">One system. Four views.</h2>
            <p className="text-muted">
              Access isn't a front-end trick. Each role maps to a PostgreSQL role with
              its own grants, so the database itself says no.
            </p>
          </div>
          <div className="lp-roles">
            {roles.map((r) => (
              <div className="lp-card lp-role" key={r.title}>
                <div className="lp-icon ic-navy flex-shrink-0"><r.icon size={20} /></div>
                <div>
                  <b>{r.title}</b>
                  <p className="small">{r.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-inner">
          <img src="/logo-horizontal-dark.svg" alt="SafeLedger" height="30" />
          <span>Advanced Database · Semester Project · SZABIST</span>
        </div>
      </footer>
    </>
  );
}