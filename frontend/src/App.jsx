import { Routes, Route } from 'react-router-dom';
import Login from './Login.jsx';  

function Home() {
  return (
    <div className="container mt-5">
      <h3>Logged in as {localStorage.getItem('username')}</h3>
      <p>Role: <b>{localStorage.getItem('role')}</b></p>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/home" element={<Home />} />
    </Routes>
  );
}