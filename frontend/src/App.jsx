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
import AnalystLayout from "./AnalystLayout.jsx";
import Alerts from "./Alerts.jsx";
import AlertReview from "./AlertReview.jsx";
import AdminLayout from "./AdminLayout.jsx";
import Admin from "./Admin.jsx";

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

export default function App() {
  const { pathname } = useLocation();
  const plain =
    pathname === "/" ||
    pathname === "/login" ||
    pathname.startsWith("/accounts") ||
    pathname.startsWith("/analyst") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/teller") ||
    pathname.startsWith("/analyst");
    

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
          path="/analyst"
          element={
            <Protected>
              <AnalystLayout />
            </Protected>
          }
        >
          <Route index element={<Alerts />} />
          <Route path="alerts/:id" element={<AlertReview />} />
          <Route path="reviewed" element={<Alerts reviewed />} />
        </Route>

        <Route
          path="/admin"
          element={
            <Protected>
              <AdminLayout />
            </Protected>
          }
        >
          <Route index element={<Admin />} />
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