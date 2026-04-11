import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import FormLogin    from './Pages/Login/FormLogin';
import Dashboard    from './Pages/Dashboard/Dashboard';
import Empleados    from './Pages/Dashboard/sections/Empleados';
import Organigrama  from './Pages/Dashboard/sections/Organigrama';
import Feriados     from './Pages/Dashboard/sections/Feriados';
import Aprobaciones from './Pages/Dashboard/sections/Aprobaciones';
import Plantillas   from './Pages/Dashboard/sections/Plantillas';
import AuditTrail   from './Pages/Dashboard/sections/AuditTrail';
import Onboarding   from './Pages/Dashboard/sections/Onboarding';

function getToken() {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return getToken() ? <>{children}</> : <Navigate to="/" replace />;
}

export default function App() {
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
        >
          {/* Redirect /dashboard → /dashboard/empleados */}
          <Route index element={<Navigate to="empleados" replace />} />

          <Route path="empleados"    element={<Empleados />}    />
          <Route path="organigrama"  element={<Organigrama />}  />
          <Route path="feriados"     element={<Feriados />}     />
          <Route path="aprobaciones" element={<Aprobaciones />} />
          <Route path="plantillas"   element={<Plantillas />}   />
          <Route path="audittrail"   element={<AuditTrail />}   />
          <Route path="onboarding"   element={<Onboarding />}   />
        </Route>
      </Routes>
    </Router>
  );
}
