import { PageHeader, Badge } from '../../../Components/UI';

export default function Plantillas() {
  const plantillas = [
    { nombre: 'Certificado de Antigüedad',             activa: true,  editada: '2026-03-15' },
    { nombre: 'Certificado de Renta',                  activa: true,  editada: '2026-03-15' },
    { nombre: 'Certificado de Vacaciones Disponibles', activa: false, editada: '2026-02-01' },
  ];

  return (
    <div className="section-content">
      <PageHeader
        title="Plantillas de Certificados"
        subtitle="CU-RRHH-05 · Administrar plantillas HTML para generación de PDF"
        action={<button className="btn-primary">+ Nueva plantilla</button>}
      />

      <div className="card-list">
        {plantillas.map(p => (
          <div key={p.nombre} className="template-card">
            <div className="template-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
            </div>
            <div className="template-info">
              <span className="template-name">{p.nombre}</span>
              <span className="template-meta">Editada el {p.editada}</span>
            </div>
            <Badge variant={p.activa ? 'success' : 'default'}>
              {p.activa ? 'Activa' : 'Inactiva'}
            </Badge>
            <div className="row-actions">
              <button className="btn-ghost">Editar</button>
              <button className="btn-ghost">Vista previa</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
