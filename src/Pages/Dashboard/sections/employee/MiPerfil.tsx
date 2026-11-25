import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../../../../Components/UI';

interface Employee {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  cargo: string;
  departamento: string;
  fecha_contrato: string;
  vacation_balance: number;
  status: 'active' | 'inactive' | 'on_leave';
}

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-CL', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
}

function fmtVacationDays(days: number) {
  return new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }).format(days);
}

function antiguedad(fechaContrato: string) {
  const inicio = new Date(fechaContrato);
  const hoy = new Date();
  let years = hoy.getFullYear() - inicio.getFullYear();
  let months = hoy.getMonth() - inicio.getMonth();
  if (months < 0) { years--; months += 12; }
  if (years === 0) return `${months} mes${months !== 1 ? 'es' : ''}`;
  return `${years} año${years !== 1 ? 's' : ''} ${months > 0 ? `y ${months} mes${months !== 1 ? 'es' : ''}` : ''}`;
}

export default function MiPerfil() {
  const [emp, setEmp]       = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then(r => r.json())
      .then(data => {
        if (!data.ok) throw new Error(data.error ?? 'Error al cargar perfil.');
        setEmp(data.data);
      })
      .catch(e => setError(e instanceof Error ? e.message : 'Error de conexión.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="section-content"><p className="loading-state">Cargando perfil…</p></div>;
  if (error)   return <div className="section-content"><p className="error-state">{error}</p></div>;
  if (!emp)    return null;

  const initial = (emp.nombre[0] ?? '') + (emp.apellido[0] ?? '');

  return (
    <div className="section-content">
      {/* Header de perfil */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '1.5rem',
        background: '#fff', border: 'none', boxShadow: 'var(--shadow-sm)',
        borderRadius: '14px', padding: '1.5rem', marginBottom: '1.5rem',
      }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          background: 'var(--orange)', color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.5rem', fontWeight: 700, flexShrink: 0,
        }}>
          {initial.toUpperCase()}
        </div>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: 'var(--black)' }}>
            {emp.nombre} {emp.apellido}
          </h2>
          <p style={{ margin: '0.2rem 0 0.5rem', fontSize: '0.85rem', color: 'var(--gray-500)' }}>
            {emp.cargo}{emp.departamento ? ` · ${emp.departamento}` : ''}
          </p>
          <Badge variant={emp.status === 'active' ? 'success' : emp.status === 'on_leave' ? 'warning' : 'default'}>
            {emp.status === 'active' ? 'Activo' : emp.status === 'on_leave' ? 'Con permiso' : 'Inactivo'}
          </Badge>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
            Antigüedad
          </div>
          <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--black)' }}>
            {antiguedad(emp.fecha_contrato)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)', marginTop: '0.2rem' }}>
            desde {fmtDate(emp.fecha_contrato)}
          </div>
        </div>
      </div>

      {/* Cards de métricas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <MetricCard
          label="Días de vacaciones"
          value={fmtVacationDays(emp.vacation_balance ?? 0)}
          unit="días disponibles"
          accent="var(--orange)"
          onClick={() => navigate('/dashboard/mis-vacaciones')}
        />
        <MetricCard
          label="Mis solicitudes"
          value="Ver historial"
          unit="vacaciones y permisos"
          accent="#4f6ef7"
          onClick={() => navigate('/dashboard/mis-vacaciones')}
        />
        <MetricCard
          label="Certificados"
          value="Solicitar"
          unit="certificado laboral"
          accent="#22c55e"
          onClick={() => navigate('/dashboard/mis-certificados')}
        />
      </div>

      {/* Datos de contacto */}
      <SectionCard title="Datos de contacto">
        <div className="info-grid">
          <InfoField label="Correo electrónico" value={emp.email || '—'} />
          <InfoField label="Teléfono" value={emp.telefono || '—'} />
          <InfoField label="Cargo" value={emp.cargo || '—'} />
          <InfoField label="Departamento" value={emp.departamento || '—'} />
          <InfoField label="Fecha de contrato" value={fmtDate(emp.fecha_contrato)} />
        </div>
        <button className="btn-outline" style={{ marginTop: '0.5rem' }} onClick={() => navigate('/dashboard/mis-datos')}>
          Actualizar mis datos
        </button>
      </SectionCard>

      <SectionCard title="Seguridad">
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          <button
            className="btn-outline"
            style={{ justifySelf: 'start' }}
            onClick={() => navigate('/cambiar-contrasenha/codigo')}
          >
            Cambiar contrasena
          </button>
        </div>
      </SectionCard>

      {/* Accesos rápidos */}
      <SectionCard title="Accesos rápidos">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
          <QuickLink label="Solicitar vacaciones" onClick={() => navigate('/dashboard/mis-vacaciones')} />
          <QuickLink label="Solicitar permiso especial" onClick={() => navigate('/dashboard/mis-permisos')} />
          <QuickLink label="Descargar certificado" onClick={() => navigate('/dashboard/mis-certificados')} />
          <QuickLink label="Ver calendario del equipo" onClick={() => navigate('/dashboard/calendario-equipo')} />
          <QuickLink label="Actualizar mis datos" onClick={() => navigate('/dashboard/mis-datos')} />
        </div>
      </SectionCard>
    </div>
  );
}

function MetricCard({ label, value, unit, accent, onClick }: {
  label: string; value: string; unit: string; accent: string; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        background: '#fff', border: 'none', boxShadow: 'var(--shadow-sm)',
        borderRadius: '14px', padding: '1.25rem', textAlign: 'left',
        cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s',
        width: '100%',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 12px 28px ${accent}18`; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
    >
      <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
        {label}
      </div>
      <div style={{ fontSize: '1.6rem', fontWeight: 700, color: accent, lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', marginTop: '0.35rem' }}>
        {unit}
      </div>
    </button>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      background: '#fff', border: 'none', boxShadow: 'var(--shadow-sm)',
      borderRadius: '14px', padding: '1.25rem', marginBottom: '1rem',
    }}>
      <h3 style={{ margin: '0 0 1rem', fontSize: '0.85rem', fontWeight: 600, color: 'var(--black)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {title}
      </h3>
      {children}
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div className="info-field">
      <span className="info-label">{label}</span>
      <span className="info-value">{value}</span>
    </div>
  );
}

function QuickLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: '#fff', border: 'none', boxShadow: 'var(--shadow-xs)',
        borderRadius: '10px', padding: '0.75rem 1rem',
        textAlign: 'left', cursor: 'pointer', fontSize: '0.83rem',
        color: 'var(--black)', fontWeight: 500, transition: 'box-shadow 0.15s, color 0.15s',
      }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; e.currentTarget.style.color = 'var(--orange)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'var(--shadow-xs)'; e.currentTarget.style.color = 'var(--black)'; }}
    >
      {label}
    </button>
  );
}
