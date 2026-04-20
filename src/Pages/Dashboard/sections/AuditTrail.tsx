import { useState, useEffect, useMemo } from 'react';
import { PageHeader } from '../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface AuditLog {
  id:          string;
  entity_type: string;
  entity_id:   string;
  action:      string;
  actor_name:  string | null;
  actor_role:  string | null;
  notes:       string | null;
  created_at:  string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const ACTION_COLORS: Record<string, string> = {
  created:        '#16a34a',
  approved:       '#16a34a',
  rejected:       '#dc2626',
  cancelled:      '#dc2626',
  task_completed: '#2563eb',
  updated:        '#7c3aed',
};

const ENTITY_LABELS: Record<string, string> = {
  leave_request: 'Permiso/Licencia',
  onboarding:    'Onboarding',
  employee:      'Empleado',
  certificate:   'Certificado',
};

const ENTITY_TYPES = Object.keys(ENTITY_LABELS);

// ── Helpers ───────────────────────────────────────────────────────────────────

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}

function fmtDateTime(d: string) {
  return new Date(d).toLocaleString('es-CL', {
    day:    '2-digit',
    month:  '2-digit',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit',
  });
}

function exportCSV(logs: AuditLog[]) {
  const header = 'Fecha y hora,Actor,Tipo,Acción,Detalle';
  const rows = logs.map(l =>
    [
      `"${fmtDateTime(l.created_at)}"`,
      `"${l.actor_name ?? l.actor_role ?? '—'}"`,
      `"${ENTITY_LABELS[l.entity_type] ?? l.entity_type}"`,
      `"${l.action}"`,
      `"${l.notes ?? l.entity_id}"`,
    ].join(',')
  );
  const csv  = [header, ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `audit_trail_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function AuditTrail() {
  const [logs,       setLogs]       = useState<AuditLog[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Filtros
  const [search,      setSearch]      = useState('');
  const [filterType,  setFilterType]  = useState('');
  const [filterDate,  setFilterDate]  = useState('');

  useEffect(() => { fetchLogs(); }, []);

  async function fetchLogs() {
    setLoading(true);
    setFetchError('');
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/audit-log`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar registros.');
      setLogs(data.data ?? []);
    } catch (e: unknown) {
      setFetchError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  // ── Filtrado en cliente ────────────────────────────────────────────────────

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return logs.filter(l => {
      if (q) {
        const actor  = (l.actor_name ?? l.actor_role ?? '').toLowerCase();
        const action = l.action.toLowerCase();
        const notes  = (l.notes ?? '').toLowerCase();
        if (!actor.includes(q) && !action.includes(q) && !notes.includes(q))
          return false;
      }
      if (filterType && l.entity_type !== filterType)
        return false;
      if (filterDate && !l.created_at.startsWith(filterDate))
        return false;
      return true;
    });
  }, [logs, search, filterType, filterDate]);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="section-content">
      <PageHeader
        title="Audit Trail"
        subtitle="CU-RRHH-06 · Registro inmutable de acciones del sistema"
      />

      <div className="filter-bar">
        <input
          className="search-input"
          placeholder="Buscar por actor o acción…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filterType}
          onChange={e => setFilterType(e.target.value)}
        >
          <option value="">Todos los tipos</option>
          {ENTITY_TYPES.map(t => (
            <option key={t} value={t}>{ENTITY_LABELS[t]}</option>
          ))}
        </select>
        <input
          className="filter-date"
          type="date"
          value={filterDate}
          onChange={e => setFilterDate(e.target.value)}
        />
        <button
          className="btn-outline"
          disabled={filtered.length === 0}
          onClick={() => exportCSV(filtered)}
        >
          Exportar CSV
        </button>
      </div>

      {loading ? (
        <p className="loading-state">Cargando registros…</p>
      ) : fetchError ? (
        <p className="error-state">{fetchError}</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha y hora</th>
                <th>Actor</th>
                <th>Tipo</th>
                <th>Acción</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(log => (
                <tr key={log.id}>
                  <td className="mono muted">{fmtDateTime(log.created_at)}</td>
                  <td>{log.actor_name ?? log.actor_role ?? '—'}</td>
                  <td className="muted">{ENTITY_LABELS[log.entity_type] ?? log.entity_type}</td>
                  <td>
                    <code
                      className="action-code"
                      style={{ color: ACTION_COLORS[log.action] ?? 'inherit' }}
                    >
                      {log.action}
                    </code>
                  </td>
                  <td className="muted">{log.notes ?? log.entity_id}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--gray-400)', fontSize: '0.83rem' }}>
                    No hay registros que coincidan con los filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
