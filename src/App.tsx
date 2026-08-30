import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import FormLogin    from './Pages/Login/FormLogin';
import ResetPasswordCode from './Pages/Login/ResetPasswordCode';
import NewPassword from './Pages/Login/NewPassword';
import Dashboard    from './Pages/Dashboard/Dashboard';

// Admin RRHH sections
import Empleados    from './Pages/Dashboard/sections/Empleados';
import Organigrama  from './Pages/Dashboard/sections/Organigrama';
import Feriados     from './Pages/Dashboard/sections/Feriados';
import Aprobaciones from './Pages/Dashboard/sections/Aprobaciones';
import Plantillas   from './Pages/Dashboard/sections/Plantillas';
import AuditTrail   from './Pages/Dashboard/sections/AuditTrail';

// Manager sections
import AusenciasEquipo  from './Pages/Dashboard/sections/manager/AusenciasEquipo';

// Employee self-service sections
import MiPerfil         from './Pages/Dashboard/sections/employee/MiPerfil';
import MisVacaciones    from './Pages/Dashboard/sections/employee/MisVacaciones';
import MisPermisos      from './Pages/Dashboard/sections/employee/MisPermisos';
import MisCertificados  from './Pages/Dashboard/sections/employee/MisCertificados';
import MisDatos         from './Pages/Dashboard/sections/employee/MisDatos';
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

function RoleRoute({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  return roles.includes(getRole() ?? '')
    ? <>{children}</>
    : <Navigate to="/dashboard" replace />;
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
        <Route path="/recuperar-contrasena/codigo" element={<ResetPasswordCode />} />
        <Route path="/recuperar-contrasena/nueva" element={<NewPassword />} />
        <Route path="/cambiar-contrasenha/codigo" element={<ResetPasswordCode />} />
        <Route path="/cambiar-contrasenha" element={<NewPassword />} />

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
          <Route path="empleados" element={<RoleRoute roles={['admin_rrhh', 'superadmin']}><Empleados /></RoleRoute>} />
          <Route path="organigrama" element={<RoleRoute roles={['admin_rrhh', 'superadmin']}><Organigrama /></RoleRoute>} />
          <Route path="feriados" element={<RoleRoute roles={['admin_rrhh', 'superadmin']}><Feriados /></RoleRoute>} />
          <Route path="aprobaciones" element={<RoleRoute roles={['manager', 'admin_rrhh', 'superadmin']}><Aprobaciones /></RoleRoute>} />
          <Route path="ausencias-equipo" element={<RoleRoute roles={['manager', 'admin_rrhh', 'superadmin']}><AusenciasEquipo /></RoleRoute>} />
          <Route path="plantillas" element={<RoleRoute roles={['admin_rrhh', 'superadmin']}><Plantillas /></RoleRoute>} />
          <Route path="audittrail" element={<RoleRoute roles={['admin_rrhh', 'superadmin']}><AuditTrail /></RoleRoute>} />

          {/* Employee self-service */}
          <Route path="mi-perfil" element={<RoleRoute roles={['employee', 'manager']}><MiPerfil /></RoleRoute>} />
          <Route path="mis-vacaciones" element={<RoleRoute roles={['employee', 'manager']}><MisVacaciones /></RoleRoute>} />
          <Route path="mis-permisos" element={<RoleRoute roles={['employee', 'manager']}><MisPermisos /></RoleRoute>} />
          <Route path="mis-certificados" element={<RoleRoute roles={['employee', 'manager']}><MisCertificados /></RoleRoute>} />
          <Route path="mis-datos" element={<RoleRoute roles={['employee', 'manager']}><MisDatos /></RoleRoute>} />
          <Route path="calendario-equipo" element={<RoleRoute roles={['employee', 'manager']}><CalendarioEquipo /></RoleRoute>} />
        </Route>
      </Routes>
    </Router>
  );
}
