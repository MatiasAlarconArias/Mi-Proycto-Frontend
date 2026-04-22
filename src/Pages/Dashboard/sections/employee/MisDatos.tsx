import { useEffect, useState } from 'react';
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
  banco?: string;
  tipo_cuenta?: string;
  numero_cuenta?: string;
  afp?: string;
  isapre?: string;
  pending_changes?: {
    banco?: string;
    tipoCuenta?: string;
    numeroCuenta?: string;
    afp?: string;
    isapre?: string;
  } | null;
}

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}
function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` };
}

const BANCOS      = ['Banco de Chile', 'BancoEstado', 'Santander', 'BCI', 'Falabella', 'Itaú', 'BICE', 'Scotiabank', 'Security', 'Otro'];
const TIPO_CUENTA = ['Cuenta corriente', 'Cuenta vista', 'Cuenta RUT', 'Cuenta de ahorro'];
const AFPS        = ['Capital', 'Cuprum', 'Habitat', 'Modelo', 'PlanVital', 'ProVida', 'Uno'];
const ISAPRES     = ['Banmédica', 'Colmena', 'Cruz Blanca', 'Consalud', 'Fonasa', 'MásVida', 'Vida Tres'];

export default function MisDatos() {
  const [emp,     setEmp]     = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  // Datos de contacto
  const [telefono,   setTelefono]   = useState('');
  const [saveBasic,  setSaveBasic]  = useState(false);
  const [basicError, setBasicError] = useState('');
  const [basicOk,    setBasicOk]    = useState('');

  // Datos sensibles — van al workflow de aprobación
  const [banco,          setBanco]          = useState('');
  const [tipoCuenta,     setTipoCuenta]     = useState('');
  const [numeroCuenta,   setNumeroCuenta]   = useState('');
  const [afp,            setAfp]            = useState('');
  const [isapre,         setIsapre]         = useState('');
  const [saveSensitive,  setSaveSensitive]  = useState(false);
  const [sensitiveError, setSensitiveError] = useState('');
  const [sensitiveOk,    setSensitiveOk]    = useState('');

  useEffect(() => { loadProfile(); }, []);

  async function loadProfile() {
    setLoading(true); setError('');
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error ?? 'Error cargando perfil.');
      const e: Employee = data.data;
      setEmp(e);
      setTelefono(e.telefono ?? '');
      // Si hay cambio pendiente, mostrar los valores pendientes en el formulario
      const p = e.pending_changes;
      setBanco(p?.banco           ?? e.banco         ?? '');
      setTipoCuenta(p?.tipoCuenta ?? e.tipo_cuenta   ?? '');
      setNumeroCuenta(p?.numeroCuenta ?? e.numero_cuenta ?? '');
      setAfp(p?.afp               ?? e.afp           ?? '');
      setIsapre(p?.isapre         ?? e.isapre        ?? '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally { setLoading(false); }
  }

  async function handleSaveBasic() {
    setSaveBasic(true); setBasicError(''); setBasicOk('');
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, {
        method: 'PATCH', headers: authHeaders(),
        body:   JSON.stringify({ telefono }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al guardar.');
      setEmp(prev => prev ? { ...prev, telefono } : prev);
      setBasicOk('Teléfono actualizado correctamente.');
    } catch (e) {
      setBasicError(e instanceof Error ? e.message : 'Error al guardar datos.');
    } finally { setSaveBasic(false); }
  }

  async function handleSendDataChangeRequest() {
    setSaveSensitive(true); setSensitiveError(''); setSensitiveOk('');
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/me/data-change-request`, {
        method: 'POST', headers: authHeaders(),
        body:   JSON.stringify({ banco, tipoCuenta, numeroCuenta, afp, isapre }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al enviar solicitud.');
      setEmp(prev => prev ? { ...prev, pending_changes: { banco, tipoCuenta, numeroCuenta, afp, isapre } } : prev);
      setSensitiveOk('Solicitud enviada. RRHH revisará y aprobará los cambios.');
    } catch (e) {
      setSensitiveError(e instanceof Error ? e.message : 'Error al enviar solicitud.');
    } finally { setSaveSensitive(false); }
  }

  if (loading) return <div className="section-content"><p className="loading-state">Cargando…</p></div>;
  if (error)   return <div className="section-content"><p className="error-state">{error}</p></div>;
  if (!emp)    return null;

  const hasPending = !!emp.pending_changes;

  return (
    <div className="section-content">
      <PageHeader
        title="Mis Datos Personales"
        subtitle="CU-EMP-05 · Actualiza tu información de contacto y datos bancarios"
      />

      {/* Datos de solo lectura */}
      <SectionCard title="Datos laborales (solo lectura)">
        <div className="info-grid">
          <InfoField label="Nombre completo"    value={`${emp.nombre} ${emp.apellido}`} />
          <InfoField label="Correo electrónico" value={emp.email || '—'} />
          <InfoField label="Cargo"              value={emp.cargo || '—'} />
          <InfoField label="Departamento"       value={emp.departamento || '—'} />
          <InfoField label="Fecha de contrato"  value={new Date(emp.fecha_contrato).toLocaleDateString('es-CL')} />
          <InfoField label="Saldo vacaciones"   value={`${emp.vacation_balance ?? 0} días`} />
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--gray-400)', margin: 0 }}>
          Para cambiar estos datos, contacta a RRHH directamente.
        </p>
      </SectionCard>

      {/* Teléfono — modificable directamente */}
      <SectionCard title="Datos de contacto">
        <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
          <div className="form-field">
            <label>Teléfono</label>
            <input
              type="tel"
              value={telefono}
              onChange={e => setTelefono(e.target.value)}
              placeholder="+56 9 1234 5678"
            />
          </div>
        </div>
        {basicError && <p className="form-error">{basicError}</p>}
        {basicOk    && <p style={{ fontSize: '0.82rem', color: '#22c55e', margin: '0.5rem 0' }}>{basicOk}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
          <button className="btn-primary" onClick={handleSaveBasic} disabled={saveBasic}>
            {saveBasic ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </SectionCard>

      {/* Datos sensibles — requieren aprobación RRHH */}
      <SectionCard title="Datos bancarios y previsión">

        {/* Banner de estado */}
        {hasPending ? (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.6rem',
            background: '#fffbeb', border: '1px solid #fde68a',
            borderRadius: '8px', padding: '0.75rem 1rem', marginBottom: '1rem',
            fontSize: '0.78rem', color: '#92400e',
          }}>
            <span style={{ fontSize: '1rem' }}>⏳</span>
            <span>
              Tienes una solicitud de cambio <strong>pendiente de aprobación</strong>.
              Los valores mostrados son los que solicitaste. RRHH revisará tu solicitud pronto.
            </span>
          </div>
        ) : (
          <div style={{
            background: '#f0f9ff', border: '1px solid #bae6fd',
            borderRadius: '8px', padding: '0.75rem 1rem', marginBottom: '1rem',
            fontSize: '0.78rem', color: '#0369a1',
          }}>
            Los cambios en datos bancarios, AFP e Isapre requieren aprobación de RRHH antes de aplicarse.
          </div>
        )}

        <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="form-field">
            <label>Banco</label>
            <select value={banco} onChange={e => setBanco(e.target.value)} disabled={hasPending}>
              <option value="">— Seleccionar —</option>
              {BANCOS.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label>Tipo de cuenta</label>
            <select value={tipoCuenta} onChange={e => setTipoCuenta(e.target.value)} disabled={hasPending}>
              <option value="">— Seleccionar —</option>
              {TIPO_CUENTA.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label>Número de cuenta</label>
            <input
              type="text"
              value={numeroCuenta}
              onChange={e => setNumeroCuenta(e.target.value)}
              placeholder="12345678"
              disabled={hasPending}
            />
          </div>
          <div className="form-field">
            <label>AFP</label>
            <select value={afp} onChange={e => setAfp(e.target.value)} disabled={hasPending}>
              <option value="">— Seleccionar —</option>
              {AFPS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label>Isapre / Fonasa</label>
            <select value={isapre} onChange={e => setIsapre(e.target.value)} disabled={hasPending}>
              <option value="">— Seleccionar —</option>
              {ISAPRES.map(i => <option key={i} value={i}>{i}</option>)}
            </select>
          </div>
        </div>

        {sensitiveError && <p className="form-error">{sensitiveError}</p>}
        {sensitiveOk    && <p style={{ fontSize: '0.82rem', color: '#22c55e', margin: '0.5rem 0' }}>{sensitiveOk}</p>}

        {!hasPending && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
            <button className="btn-primary" onClick={handleSendDataChangeRequest} disabled={saveSensitive}>
              {saveSensitive ? 'Enviando…' : 'Solicitar cambio a RRHH'}
            </button>
          </div>
        )}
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
