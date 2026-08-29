import { useEffect, useState } from 'react';
import { EmptyState, PageHeader } from '../../../../Components/UI';

interface Employee {
  id: string;
  nombre: string;
  apellido: string;
}

interface Template {
  id: string;
  type: 'antiguedad' | 'renta' | 'vacaciones_disponibles';
  name: string;
  is_active: boolean;
}

type CertificateType = Template['type'];

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getToken()}`,
  };
}

const TYPE_LABEL: Record<CertificateType, string> = {
  antiguedad: 'Certificado de Antigüedad',
  renta: 'Certificado de Renta',
  vacaciones_disponibles: 'Certificado de Vacaciones',
};

const TYPE_DESC: Record<CertificateType, string> = {
  antiguedad: 'Acredita tu fecha de inicio y tiempo en la empresa.',
  renta: 'Indica tu remuneración mensual actual.',
  vacaciones_disponibles: 'Muestra el saldo de días de vacaciones disponibles.',
};

const CERTIFICATE_TYPES: CertificateType[] = [
  'antiguedad',
  'renta',
  'vacaciones_disponibles',
];

async function getErrorMessage(res: Response) {
  const contentType = res.headers.get('content-type') ?? '';
  const responseBody = await res.text();

  if (contentType.includes('application/json')) {
    try {
      const data = JSON.parse(responseBody) as { error?: string; message?: string };
      return data.error ?? data.message ?? 'Error al generar certificado.';
    } catch {
      return 'El servidor devolvió una respuesta de error inválida.';
    }
  }

  return responseBody || 'Error al generar certificado.';
}

export default function MisCertificados() {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState<CertificateType | null>(null);

  useEffect(() => {
    void loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError('');

    try {
      const headers = { Authorization: `Bearer ${getToken()}` };
      const [employeeResponse, templatesResponse] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, { headers }),
        fetch(`${import.meta.env.VITE_API_URL}/api/certificates/templates`, { headers }),
      ]);
      const [employeeData, templatesData] = await Promise.all([
        employeeResponse.json(),
        templatesResponse.json(),
      ]);

      if (!employeeResponse.ok || !employeeData.ok) {
        throw new Error(employeeData.error ?? 'Error cargando perfil.');
      }
      if (!templatesResponse.ok || !templatesData.ok) {
        throw new Error(templatesData.error ?? 'Error cargando plantillas.');
      }

      setEmployee(employeeData.data);
      setTemplates((templatesData.data ?? []).filter((template: Template) => template.is_active));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDownload(type: CertificateType) {
    if (!employee) return;
    setGenerating(type);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/certificates`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ employeeId: employee.id, type }),
      });

      if (!response.ok) throw new Error(await getErrorMessage(response));

      const pdfBlob = await response.blob();
      const downloadUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `certificado-${type}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (caughtError) {
      alert(caughtError instanceof Error ? caughtError.message : 'Error al generar certificado.');
    } finally {
      setGenerating(null);
    }
  }

  if (loading) {
    return <div className="section-content"><p className="loading-state">Cargando…</p></div>;
  }
  if (error) {
    return <div className="section-content"><p className="error-state">{error}</p></div>;
  }

  const availableTypes = CERTIFICATE_TYPES.filter(type =>
    templates.some(template => template.type === type)
  );

  return (
    <div className="section-content">
      <PageHeader
        title="Mis Certificados"
        subtitle="CU-EMP-04 · Genera y descarga tus certificados laborales"
      />

      {availableTypes.length === 0 ? (
        <EmptyState message="No hay tipos de certificado disponibles." />
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
        }}>
          {availableTypes.map(type => {
            const isGenerating = generating === type;

            return (
              <div key={type} style={{
                background: 'var(--gray-50)',
                border: '1px solid var(--gray-100)',
                borderRadius: '12px',
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}>
                <div>
                  <div style={{
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    color: 'var(--black)',
                    marginBottom: '0.3rem',
                  }}>
                    {TYPE_LABEL[type]}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                    {TYPE_DESC[type]}
                  </div>
                </div>

                <button
                  className="btn-outline"
                  onClick={() => void handleDownload(type)}
                  disabled={isGenerating}
                  style={{ fontSize: '0.82rem', marginTop: 'auto' }}
                >
                  {isGenerating ? 'Generando...' : 'Descargar PDF'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
