import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../../Components/UI';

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
}

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}

function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` };
}

function fmtVacationDays(days: number) {
  return new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }).format(days);
}

export default function MisDatos() {
  const [emp, setEmp] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Datos de contacto
  const [telefono, setTelefono] = useState('');
  const [saveBasic, setSaveBasic] = useState(false);
  const [basicError, setBasicError] = useState('');
  const [basicOk, setBasicOk] = useState('');

  useEffect(() => { loadProfile(); }, []);

  async function loadProfile() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error ?? 'Error cargando perfil.');
      const e: Employee = data.data;
      setEmp(e);
      setTelefono(e.telefono ?? '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexion.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveBasic() {
    setSaveBasic(true);
    setBasicError('');
    setBasicOk('');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ telefono }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al guardar.');
      setEmp(prev => prev ? { ...prev, telefono } : prev);
      setBasicOk('Telefono actualizado correctamente.');
    } catch (e) {
      setBasicError(e instanceof Error ? e.message : 'Error al guardar datos.');
    } finally {
      setSaveBasic(false);
    }
  }

  if (loading) return <div className="section-content"><p className="loading-state">Cargando...</p></div>;
  if (error) return <div className="section-content"><p className="error-state">{error}</p></div>;
  if (!emp) return null;

  return (
    <div className="section-content">
      <PageHeader
        title="Mis Datos Personales"
        subtitle="CU-EMP-05 - Actualiza tu informacion de contacto"
        action={
          <button
            type="button"
            className="btn-outline"
            onClick={() => navigate('/cambiar-contrasenha/codigo')}
          >
            Cambiar contrasena
          </button>
        }
      />

      {/* Datos de solo lectura */}
      <SectionCard title="Datos laborales (solo lectura)">
        <div className="info-grid">
          <InfoField label="Nombre completo" value={`${emp.nombre} ${emp.apellido}`} />
          <InfoField label="Correo electronico" value={emp.email || '-'} />
          <InfoField label="Cargo" value={emp.cargo || '-'} />
          <InfoField label="Departamento" value={emp.departamento || '-'} />
          <InfoField label="Fecha de contrato" value={new Date(emp.fecha_contrato).toLocaleDateString('es-CL')} />
          <InfoField label="Saldo vacaciones" value={`${fmtVacationDays(emp.vacation_balance ?? 0)} dias`} />
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--gray-400)', margin: 0 }}>
          Para cambiar estos datos, contacta a RRHH directamente.
        </p>
      </SectionCard>

      {/* Telefono modificable directamente */}
      <SectionCard title="Datos de contacto">
        <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
          <div className="form-field">
            <label>Telefono</label>
            <input
              type="tel"
              value={telefono}
              onChange={e => setTelefono(e.target.value)}
              placeholder="+56 9 1234 5678"
            />
          </div>
        </div>
        {basicError && <p className="form-error">{basicError}</p>}
        {basicOk && <p style={{ fontSize: '0.82rem', color: '#22c55e', margin: '0.5rem 0' }}>{basicOk}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
          <button className="btn-primary" onClick={handleSaveBasic} disabled={saveBasic}>
            {saveBasic ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </SectionCard>
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      background: 'var(--gray-50)', border: '1px solid var(--gray-100)',
      borderRadius: '10px', padding: '1.25rem', marginBottom: '1rem',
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
