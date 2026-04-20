import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import './Navbar.css';

interface NavItem {
  to: string;
  label: string;
  badge?: number;
}

const BASE_RRHH_NAV: NavItem[] = [
  { to: '/dashboard/empleados',    label: 'Empleados'    },
  { to: '/dashboard/organigrama',  label: 'Organigrama'  },
  { to: '/dashboard/feriados',     label: 'Feriados'     },
  { to: '/dashboard/aprobaciones', label: 'Aprobaciones' },
  { to: '/dashboard/plantillas',   label: 'Certificados' },
  { to: '/dashboard/audittrail',   label: 'Audit Trail'  },
  { to: '/dashboard/onboarding',   label: 'Onboarding'   },
];

const NAV_BY_ROLE: Record<string, NavItem[]> = {
  admin_rrhh: BASE_RRHH_NAV,
  // manager:   MANAGER_NAV,
  // employee:  EMPLOYEE_NAV,
  // superadmin: SUPERADMIN_NAV,
};

const ROLE_LABEL: Record<string, string> = {
  admin_rrhh: 'Admin RRHH',
  manager:    'Manager',
  employee:   'Empleado',
  superadmin: 'Superadmin',
};

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}

export default function Navbar() {
  const navigate = useNavigate();
  const [userEmail,      setUserEmail]      = useState('');
  const [userRole,       setUserRole]       = useState('');
  const [nav,            setNav]            = useState<NavItem[]>([]);
  const [pendingCount,   setPendingCount]   = useState<number | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('user') ?? sessionStorage.getItem('user');
    if (!raw) return;
    try {
      const u = JSON.parse(raw);
      setUserEmail(u.email ?? '');
      setUserRole(u.role ?? '');
      setNav(NAV_BY_ROLE[u.role] ?? []);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!userRole) return;
    if (!['admin_rrhh', 'manager', 'superadmin'].includes(userRole)) return;

    fetch(`${import.meta.env.VITE_API_URL}/api/leave-requests?status=pending`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then(r => r.json())
      .then(data => {
        const count = (data.data ?? []).length;
        setPendingCount(count > 0 ? count : null);
      })
      .catch(() => { /* silencioso — el badge simplemente no aparece */ });
  }, [userRole]);

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    navigate('/');
  }

  return (
    <aside className="sidebar">

      <div className="sidebar-top">
        <div className="sidebar-logo">
          <span className="sidebar-logo-dot" />
          <span className="sidebar-logo-text">Portal RRHH</span>
        </div>

        <nav className="sidebar-nav">
          {nav.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar-nav-item${isActive ? ' active' : ''}`}
            >
              <span className="sidebar-nav-label">{item.label}</span>
              {item.to === '/dashboard/aprobaciones' && pendingCount != null
                ? <span className="sidebar-nav-badge">{pendingCount}</span>
                : item.badge != null && <span className="sidebar-nav-badge">{item.badge}</span>
              }
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {userEmail ? userEmail[0].toUpperCase() : 'A'}
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-email" title={userEmail}>
              {userEmail || '—'}
            </span>
            <span className="sidebar-user-role">
              {ROLE_LABEL[userRole] ?? userRole}
            </span>
          </div>
        </div>

        <button className="sidebar-logout" onClick={handleLogout}>
          Cerrar sesión
        </button>
      </div>

    </aside>
  );
}
