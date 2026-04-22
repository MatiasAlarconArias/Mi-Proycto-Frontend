import { useEffect, useState } from 'react';
import { PageHeader, Badge, EmptyState } from '../../../../Components/UI';

interface Employee { id: string; nombre: string; apellido: string; }

interface Template {
  id: string;
  type: 'antiguedad' | 'renta' | 'vacaciones_disponibles';
  name: string;
  is_active: boolean;
}

interface Certificate {
  id: string;
  type: 'antiguedad' | 'renta' | 'vacaciones_disponibles';
  status: 'pending' | 'generated' | 'error';
  r2_url?: string;
  generated_at?: string;
  created_at: string;
  error_message?: string;
}

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}
function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` };
}
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
}

const TYPE_LABEL: Record<string, string> = {
  antiguedad:             'Certificado de Antigüedad',
  renta:                  'Certificado de Renta',
  vacaciones_disponibles: 'Certificado de Vacaciones',
};

const TYPE_DESC: Record<string, string> = {
  antiguedad:             'Acredita tu fecha de inicio y tiempo en la empresa.',
  renta:                  'Indica tu remuneración mensual actual.',
  vacaciones_disponibles: 'Muestra el saldo de días de vacaciones disponibles.',
};

const STATUS_BADGE: Record<Certificate['status'], { label: string; variant: 'success' | 'warning' | 'default' }> = {
  pending:   { label: 'Generando…', variant: 'warning' },
  generated: { label: 'Listo',      variant: 'success' },
  error:     { label: 'Error',      variant: 'default' },
};

export default function MisCertificados() {
  const [emp,       setEmp]       = useState<Employee | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [certs,     setCerts]     = useState<Certificate[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [generating, setGenerating] = useState<string | null>(null);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true); setError('');
    try {
      const [empRes, tplRes, certRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, { headers: { Authorization: `Bearer ${getToken()}` } }),
        fetch(`${import.meta.env.VITE_API_URL}/api/certificates/templates`, { headers: { Authorization: `Bearer ${getToken()}` } }),
        fetch(`${import.meta.env.VITE_API_URL}/api/certificates`, { headers: { Authorization: `Bearer ${getToken()}` } }),
      ]);
      const [empData, tplData, certData] = await Promise.all([empRes.json(), tplRes.json(), certRes.json()]);
      if (!empData.ok) throw new Error(empData.error ?? 'Error cargando perfil.');
      setEmp(empData.data);
      setTemplates((tplData.data ?? []).filter((t: Template) => t.is_active));
      setCerts(certData.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally { setLoading(false); }
  }

  async function handleGenerate(type: string, templateId?: string) {
    if (!emp) return;
    setGenerating(type);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/certificates`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ employeeId: emp.id, type, templateId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al generar certificado.');
      await loadData();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al generar certificado.');
    } finally { setGenerating(null); }
  }

  if (loading) return <div className="section-content"><p className="loading-state">Cargando…</p></div>;
  if (error)   return <div className="section-content"><p className="error-state">{error}</p></div>;

  // Agrupar los últimos certificados generados por tipo
  const latestByType: Record<string, Certificate> = {};
  for (const c of certs) {
    if (!latestByType[c.type] || new Date(c.created_at) > new Date(latestByType[c.type].created_at)) {
      latestByType[c.type] = c;
    }
  }

  const certTypes = ['antiguedad', 'renta', 'vacaciones_disponibles'];

  return (
    <div className="section-content">
      <PageHeader
        title="Mis Certificados"
        subtitle="CU-EMP-04 · Genera y descarga tus certificados laborales"
      />

      {/* Tarjetas de tipos de certificado */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {certTypes.map(type => {
          const tpl = templates.find(t => t.type === type);
          const last = latestByType[type];
          const isGen = generating === type;

          return (
            <div key={type} style={{
              background: 'var(--gray-50)', border: '1px solid var(--gray-100)',
              borderRadius: '12px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem',
            }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--black)', marginBottom: '0.3rem' }}>
                  {TYPE_LABEL[type]}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                  {TYPE_DESC[type]}
                </div>
              </div>

              {last && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <Badge variant={STATUS_BADGE[last.status].variant}>{STATUS_BADGE[last.status].label}</Badge>
                  {last.generated_at && (
                    <span style={{ fontSize: '0.72rem', color: 'var(--gray-400)' }}>{fmtDate(last.generated_at)}</span>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto' }}>
                {last?.status === 'generated' && last.r2_url && (
                  <a href={last.r2_url} target="_blank" rel="noreferrer" className="btn-success" style={{ textAlign: 'center', textDecoration: 'none', fontSize: '0.82rem' }}>
                    Descargar PDF
                  </a>
                )}
                {tpl ? (
                  <button
                    className="btn-outline"
                    onClick={() => handleGenerate(type, tpl.id)}
                    disabled={isGen}
                    style={{ fontSize: '0.82rem' }}
                  >
                    {isGen ? 'Generando…' : last ? 'Generar nuevo' : 'Generar certificado'}
                  </button>
                ) : (
                  <span style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>No disponible — sin plantilla activa</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Historial completo */}
      <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--black)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
        Historial de certificados
      </h3>

      {certs.length === 0 ? (
        <EmptyState message="Aún no has generado ningún certificado." />
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Tipo</th>
              <th>Estado</th>
              <th>Generado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {certs.map(c => {
              const sb = STATUS_BADGE[c.status];
              return (
                <tr key={c.id}>
                  <td>{TYPE_LABEL[c.type] ?? c.type}</td>
                  <td><Badge variant={sb.variant}>{sb.label}</Badge></td>
                  <td>{c.generated_at ? fmtDate(c.generated_at) : fmtDate(c.created_at)}</td>
                  <td>
                    {c.status === 'generated' && c.r2_url
                      ? <a href={c.r2_url} target="_blank" rel="noreferrer" style={{ color: 'var(--orange)', fontWeight: 600, fontSize: '0.82rem', textDecoration: 'none' }}>Descargar</a>
                      : c.error_message
                        ? <span style={{ fontSize: '0.78rem', color: '#e53e3e' }}>{c.error_message}</span>
                        : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
