import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import FormLogin    from './Pages/Login/FormLogin';
import Dashboard    from './Pages/Dashboard/Dashboard';

// Admin RRHH sections
import Empleados    from './Pages/Dashboard/sections/Empleados';
import Organigrama  from './Pages/Dashboard/sections/Organigrama';
import Feriados     from './Pages/Dashboard/sections/Feriados';
import Aprobaciones from './Pages/Dashboard/sections/Aprobaciones';
import Plantillas   from './Pages/Dashboard/sections/Plantillas';
import AuditTrail   from './Pages/Dashboard/sections/AuditTrail';
import Onboarding   from './Pages/Dashboard/sections/Onboarding';

// Manager sections
import AusenciasEquipo  from './Pages/Dashboard/sections/manager/AusenciasEquipo';
import OnboardingEquipo from './Pages/Dashboard/sections/manager/OnboardingEquipo';

// Employee self-service sections
import MiPerfil         from './Pages/Dashboard/sections/employee/MiPerfil';
import MisVacaciones    from './Pages/Dashboard/sections/employee/MisVacaciones';
import MisPermisos      from './Pages/Dashboard/sections/employee/MisPermisos';
import MisCertificados  from './Pages/Dashboard/sections/employee/MisCertificados';
import MisDatos         from './Pages/Dashboard/sections/employee/MisDatos';
import MiOnboarding     from './Pages/Dashboard/sections/employee/MiOnboarding';
import CalendarioEquipo from './Pages/Dashboard/sections/employee/CalendarioEquipo';

function getToken() {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
}

function getRole() {
  try {
    const raw = localStorage.getItem('user') ?? sessionStorage.getItem('user');
    return raw ? JSON.parse(raw).role : null;
  } catch { return null; }
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return getToken() ? <>{children}</> : <Navigate to="/" replace />;
}

function DashboardIndex() {
  const role = getRole();
  if (role === 'employee') return <Navigate to="mi-perfil" replace />;
  if (role === 'manager')  return <Navigate to="aprobaciones" replace />;
  return <Navigate to="empleados" replace />;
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
          <Route index element={<DashboardIndex />} />

          {/* Admin RRHH / Manager / Superadmin */}
          <Route path="empleados"    element={<Empleados />}    />
          <Route path="organigrama"  element={<Organigrama />}  />
          <Route path="feriados"     element={<Feriados />}     />
          <Route path="aprobaciones"      element={<Aprobaciones />}     />
          <Route path="ausencias-equipo"  element={<AusenciasEquipo />}  />
          <Route path="onboarding-equipo" element={<OnboardingEquipo />} />
          <Route path="plantillas"        element={<Plantillas />}       />
          <Route path="audittrail"   element={<AuditTrail />}   />
          <Route path="onboarding"   element={<Onboarding />}   />

          {/* Employee self-service */}
          <Route path="mi-perfil"         element={<MiPerfil />}         />
          <Route path="mis-vacaciones"    element={<MisVacaciones />}    />
          <Route path="mis-permisos"      element={<MisPermisos />}      />
          <Route path="mis-certificados"  element={<MisCertificados />}  />
          <Route path="mis-datos"         element={<MisDatos />}         />
          <Route path="mi-onboarding"     element={<MiOnboarding />}     />
          <Route path="calendario-equipo" element={<CalendarioEquipo />} />
        </Route>
      </Routes>
    </Router>
  );
}
