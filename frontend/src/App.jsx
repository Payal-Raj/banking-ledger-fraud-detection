import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import Landing from "./Landing.jsx";
import Login from "./Login.jsx";
import Transfer from "./Transfer.jsx";
import Accounts from "./Accounts.jsx";
import CustomerLayout from "./CustomerLayout.jsx";
import Dashboard from "./Dashboard.jsx";
import Statement from "./Statement.jsx";
import TellerLayout from "./TellerLayout.jsx";
import TellerLookup from "./TellerLookup.jsx";
import TellerCounter from "./TellerCounter.jsx";

function Protected({ children }) {
  if (!localStorage.getItem("token")) return <Navigate to="/login" replace />;
  return children;
}

function Welcome() {
  return (
    <div className="container mt-5">
      <h4>Welcome, {localStorage.getItem("username")}</h4>
      <p>
        Your screen for the <b>{localStorage.getItem("role")}</b> role is coming
        next.
      </p>
    </div>
  );
}

function Soon({ name }) {
  return <h3 className="page-title">{name} (coming next)</h3>;
}

export default function App() {
  const { pathname } = useLocation();
  const plain =
    pathname === "/" ||
    pathname === "/login" ||
    pathname.startsWith("/accounts") ||
    pathname.startsWith("/teller");
    return (
    <>
      {!plain && <Navbar />}
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />

        <Route
          path="/accounts"
          element={
            <Protected>
              <CustomerLayout />
            </Protected>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="list" element={<Accounts />} />
          <Route path="transfer" element={<Transfer />} />
          <Route path="statement" element={<Statement />} />
        </Route>

        <Route
          path="/teller"
          element={
            <Protected>
              <TellerLayout />
            </Protected>
          }
        >
          <Route index element={<TellerLookup />} />
          <Route path="counter" element={<TellerCounter />} />
        </Route>

        <Route
          path="/welcome"
          element={
            <Protected>
              <Welcome />
            </Protected>
          }
        />
      </Routes>
    </>
  );
}
