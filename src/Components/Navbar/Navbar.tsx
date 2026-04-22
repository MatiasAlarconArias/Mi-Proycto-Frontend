import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import './Navbar.css';

// ── Types ─────────────────────────────────────────────────────────────────────

interface NavItem {
  to:      string;
  label:   string;
  badge?:  number;
}

interface NavSection {
  heading?: string;
  items:    NavItem[];
}

// ── Navigation definitions ────────────────────────────────────────────────────

const RRHH_SECTIONS: NavSection[] = [
  {
    items: [
      { to: '/dashboard/empleados',    label: 'Empleados'    },
      { to: '/dashboard/organigrama',  label: 'Organigrama'  },
      { to: '/dashboard/feriados',     label: 'Feriados'     },
      { to: '/dashboard/aprobaciones', label: 'Aprobaciones' },
      { to: '/dashboard/plantillas',   label: 'Certificados' },
      { to: '/dashboard/audittrail',   label: 'Audit Trail'  },
      { to: '/dashboard/onboarding',   label: 'Onboarding'   },
    ],
  },
];

const EMPLOYEE_SECTIONS: NavSection[] = [
  {
    items: [
      { to: '/dashboard/mi-perfil',          label: 'Mi Perfil'      },
      { to: '/dashboard/mis-vacaciones',     label: 'Mis Vacaciones' },
      { to: '/dashboard/mis-permisos',       label: 'Mis Permisos'   },
      { to: '/dashboard/mis-certificados',   label: 'Certificados'   },
      { to: '/dashboard/mis-datos',          label: 'Mis Datos'      },
      { to: '/dashboard/mi-onboarding',      label: 'Mi Onboarding'  },
      { to: '/dashboard/calendario-equipo',  label: 'Calendario'     },
    ],
  },
];

const MANAGER_SECTIONS: NavSection[] = [
  {
    heading: 'Mi equipo',
    items: [
      { to: '/dashboard/aprobaciones',      label: 'Aprobaciones'  },
      { to: '/dashboard/ausencias-equipo',  label: 'Ausencias'     },
      { to: '/dashboard/onboarding-equipo', label: 'Onboarding'    },
    ],
  },
  {
    heading: 'Mi perfil',
    items: [
      { to: '/dashboard/mi-perfil',         label: 'Mi Perfil'      },
      { to: '/dashboard/mis-vacaciones',    label: 'Mis Vacaciones' },
      { to: '/dashboard/mis-permisos',      label: 'Mis Permisos'   },
      { to: '/dashboard/mis-certificados',  label: 'Certificados'   },
      { to: '/dashboard/mis-datos',         label: 'Mis Datos'      },
      { to: '/dashboard/mi-onboarding',     label: 'Mi Onboarding'  },
      { to: '/dashboard/calendario-equipo', label: 'Calendario'     },
    ],
  },
];

const SECTIONS_BY_ROLE: Record<string, NavSection[]> = {
  admin_rrhh: RRHH_SECTIONS,
  superadmin: RRHH_SECTIONS,
  manager:    MANAGER_SECTIONS,
  employee:   EMPLOYEE_SECTIONS,
};

const ROLE_LABEL: Record<string, string> = {
  admin_rrhh: 'Admin RRHH',
  manager:    'Manager',
  employee:   'Empleado',
  superadmin: 'Superadmin',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Navbar() {
  const navigate = useNavigate();
  const [userEmail,    setUserEmail]    = useState('');
  const [userRole,     setUserRole]     = useState('');
  const [sections,     setSections]     = useState<NavSection[]>([]);
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('user') ?? sessionStorage.getItem('user');
    if (!raw) return;
    try {
      const u = JSON.parse(raw);
      setUserEmail(u.email ?? '');
      setUserRole(u.role ?? '');
      setSections(SECTIONS_BY_ROLE[u.role] ?? []);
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
      .catch(() => { /* silencioso */ });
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
          {sections.map((section, si) => (
            <div key={si}>
              {section.heading && (
                <div style={{
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'rgba(255,255,255,0.35)',
                  padding: '0.75rem 0.85rem 0.3rem',
                  marginTop: si > 0 ? '0.5rem' : 0,
                }}>
                  {section.heading}
                </div>
              )}
              {section.items.map(item => (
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
            </div>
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
