import { PageHeader, Badge } from '../../../Components/UI';

export default function Feriados() {
  const feriados = [
    { fecha: '2026-01-01', nombre: 'Año Nuevo',                   tipo: 'nacional' },
    { fecha: '2026-04-03', nombre: 'Viernes Santo',               tipo: 'nacional' },
    { fecha: '2026-04-04', nombre: 'Sábado Santo',                tipo: 'nacional' },
    { fecha: '2026-05-01', nombre: 'Día del Trabajo',             tipo: 'nacional' },
    { fecha: '2026-05-21', nombre: 'Día de las Glorias Navales',  tipo: 'nacional' },
    { fecha: '2026-12-24', nombre: 'Cierre empresa',              tipo: 'empresa'  },
  ];

  return (
    <div className="section-content">
      <PageHeader
        title="Feriados y Calendario Laboral"
        subtitle="CU-RRHH-03 · Feriados nacionales y propios de la empresa"
        action={<button className="btn-primary">+ Agregar feriado</button>}
      />

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Nombre</th>
              <th>Tipo</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {feriados.map(f => (
              <tr key={f.fecha}>
                <td className="mono">{f.fecha}</td>
                <td className="bold">{f.nombre}</td>
                <td>
                  <Badge variant={f.tipo === 'nacional' ? 'default' : 'warning'}>
                    {f.tipo === 'nacional' ? 'Nacional' : 'Empresa'}
                  </Badge>
                </td>
                <td>
                  <div className="row-actions">
                    {f.tipo === 'empresa'
                      ? <button className="btn-ghost btn-ghost-danger">Eliminar</button>
                      : <span className="table-hint">Pre-cargado</span>
                    }
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
