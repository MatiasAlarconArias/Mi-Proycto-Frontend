import { PageHeader, Badge } from '../../../Components/UI';

export default function Onboarding() {
  const checklists = [
    { cargo: 'Desarrollador/a', tareas: 5, activo: true  },
    { cargo: 'Contador/a',      tareas: 4, activo: true  },
    { cargo: 'Diseñador/a',     tareas: 3, activo: false },
  ];

  return (
    <div className="section-content">
      <PageHeader
        title="Checklist de Onboarding"
        subtitle="CU-RRHH-07 · Configurar tareas de onboarding por cargo"
        action={<button className="btn-primary">+ Nuevo checklist</button>}
      />

      <div className="card-list">
        {checklists.map(c => (
          <div key={c.cargo} className="checklist-card">
            <div className="checklist-left">
              <span className="checklist-cargo">{c.cargo}</span>
              <span className="checklist-meta">{c.tareas} tareas configuradas</span>
            </div>
            <div className="checklist-right">
              <Badge variant={c.activo ? 'success' : 'default'}>
                {c.activo ? 'Activo' : 'Inactivo'}
              </Badge>
              <button className="btn-ghost">Editar tareas</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
