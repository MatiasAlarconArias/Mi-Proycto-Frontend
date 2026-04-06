import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import FormLogin from "./Pages/Login/FormLogin";
import Dashboard from "./Pages/Dashboard/Dashboard";

function getToken() {
  return localStorage.getItem("token") || sessionStorage.getItem("token");
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return getToken() ? <>{children}</> : <Navigate to="/" replace />;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<FormLogin />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;