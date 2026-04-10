import { PageHeader } from '../../../Components/UI';

export default function AuditTrail() {
  const logs = [
    { fecha: '2026-04-09 10:32', actor: 'admin@empresa.cl',  accion: 'EMPLOYEE_CREATED',        detalle: 'RUT 18.123.456-7'   },
    { fecha: '2026-04-09 09:15', actor: 'admin@empresa.cl',  accion: 'EMPLOYEE_DEACTIVATED',     detalle: 'RUT 12.345.678-9'   },
    { fecha: '2026-04-08 16:50', actor: 'jefe@empresa.cl',   accion: 'LEAVE_APPROVED',           detalle: 'Solicitud #142'     },
    { fecha: '2026-04-08 14:22', actor: 'emp@empresa.cl',    accion: 'SENSITIVE_DATA_REQUESTED', detalle: 'Cambio AFP'         },
    { fecha: '2026-04-07 11:00', actor: 'admin@empresa.cl',  accion: 'TEMPLATE_UPDATED',         detalle: 'Certificado Renta'  },
    { fecha: '2026-04-07 09:03', actor: 'jefe@empresa.cl',   accion: 'LEAVE_REJECTED',           detalle: 'Solicitud #139'     },
  ];

  return (
    <div className="section-content">
      <PageHeader
        title="Audit Trail"
        subtitle="CU-RRHH-06 · Registro inmutable de acciones del sistema"
      />

      <div className="filter-bar">
        <input className="search-input" placeholder="Buscar por actor o acción…" />
        <select className="filter-select">
          <option value="">Todos los tipos</option>
          <option>EMPLOYEE</option>
          <option>LEAVE</option>
          <option>TEMPLATE</option>
          <option>SENSITIVE_DATA</option>
        </select>
        <input className="filter-date" type="date" />
        <button className="btn-outline">Exportar CSV</button>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Fecha y hora</th>
              <th>Actor</th>
              <th>Acción</th>
              <th>Detalle</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log, i) => (
              <tr key={i}>
                <td className="mono muted">{log.fecha}</td>
                <td>{log.actor}</td>
                <td><code className="action-code">{log.accion}</code></td>
                <td className="muted">{log.detalle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
