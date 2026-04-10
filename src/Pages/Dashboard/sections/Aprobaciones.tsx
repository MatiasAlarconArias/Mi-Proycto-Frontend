import { PageHeader, Badge, EmptyState } from '../../../Components/UI';

export default function Aprobaciones() {
  const pendientes = [
    {
      id: 1,
      empleado: 'Ana García',
      tipo: 'Datos bancarios',
      anterior: 'Banco Estado · Cta. Vista · 123456',
      nuevo: 'Banco Santander · Cta. Corriente · 789012',
      fecha: '2026-04-08',
    },
    {
      id: 2,
      empleado: 'Carlos Pérez',
      tipo: 'AFP',
      anterior: 'Habitat',
      nuevo: 'Provida',
      fecha: '2026-04-07',
    },
    {
      id: 3,
      empleado: 'Luis Torres',
      tipo: 'Cargas familiares',
      anterior: '0 cargas',
      nuevo: '1 carga (cónyuge)',
      fecha: '2026-04-06',
    },
  ];

  return (
    <div className="section-content">
      <PageHeader
        title="Aprobaciones Pendientes"
        subtitle="CU-RRHH-04 · Cambios de datos sensibles solicitados por empleados"
      />

      {pendientes.length === 0 ? (
        <EmptyState message="Sin aprobaciones pendientes." />
      ) : (
        <div className="approval-list">
          {pendientes.map(p => (
            <div key={p.id} className="approval-card">
              <div className="approval-header">
                <span className="approval-employee">{p.empleado}</span>
                <Badge variant="warning">Pendiente</Badge>
                <span className="approval-date">{p.fecha}</span>
              </div>
              <p className="approval-type">Cambio de {p.tipo}</p>
              <div className="approval-diff">
                <div className="diff-row">
                  <span className="diff-label">Anterior</span>
                  <span className="diff-value diff-old">{p.anterior}</span>
                </div>
                <div className="diff-row">
                  <span className="diff-label">Nuevo</span>
                  <span className="diff-value diff-new">{p.nuevo}</span>
                </div>
              </div>
              <div className="approval-actions">
                <button className="btn-success">Aprobar</button>
                <button className="btn-outline-danger">Rechazar</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
