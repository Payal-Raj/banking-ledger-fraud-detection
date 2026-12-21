import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Landing from './Landing.jsx';
import Login from './Login.jsx';
import Accounts from './Accounts.jsx';

function Protected({ children }) {
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  return children;
}

function Welcome() {
  return (
    <div className="container mt-5">
      <h4>Welcome, {localStorage.getItem('username')}</h4>
      <p>Your screen for the <b>{localStorage.getItem('role')}</b> role is coming next.</p>
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const showOldNavbar = pathname !== '/' && pathname !== '/login';
  return (
    <>
      {showOldNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/accounts" element={<Protected><Accounts /></Protected>} />
        <Route path="/welcome" element={<Protected><Welcome /></Protected>} />
      </Routes>
    </>
  );
}