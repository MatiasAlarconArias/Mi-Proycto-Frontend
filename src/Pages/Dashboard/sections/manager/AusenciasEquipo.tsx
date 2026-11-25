import { useCallback, useEffect, useState } from 'react';
import { PageHeader, Badge, EmptyState } from '../../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface TeamAbsence {
  id:            string;
  employee_id:   string;
  employee_name: string;
  type:          'vacation' | 'medical' | 'personal' | 'other';
  start_date:    string;
  end_date:      string;
  days_count:    number;
  status:        'pending' | 'approved' | 'rejected' | 'cancelled';
  employee_notes?: string;
  rejection_reason?: string;
}

interface Holiday {
  id:   string;
  date: string;
  name: string;
  type: 'national' | 'company';
}

type ViewMode   = 'calendar' | 'list';
type StatusFilter = '' | 'pending' | 'approved' | 'rejected';

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_LABEL: Record<string, string> = {
  vacation: 'Vacaciones',
  medical:  'Licencia médica',
  personal: 'Permiso personal',
  other:    'Otro permiso',
};

const TYPE_COLOR: Record<string, string> = {
  vacation: '#3b82f6',
  medical:  '#f59e0b',
  personal: '#8b5cf6',
  other:    '#6b7280',
};

const STATUS_LABEL: Record<string, string> = {
  approved:  'Aprobada',
  pending:   'Pendiente',
  rejected:  'Rechazada',
  cancelled: 'Cancelada',
};

const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DOW    = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

// ── Helpers ───────────────────────────────────────────────────────────────────

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}

function toLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('T')[0].split('-').map(Number);
  return new Date(y, m - 1, d);
}

function fmtDate(d: string) {
  return toLocalDate(d).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function AusenciasEquipo() {
  const [myId,      setMyId]      = useState<string | null>(null);
  const [absences,  setAbsences]  = useState<TeamAbsence[]>([]);
  const [holidays,  setHolidays]  = useState<Holiday[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  const today  = new Date();
  const [year,  setYear]  = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const [viewMode,     setViewMode]     = useState<ViewMode>('calendar');
  const [typeFilter,   setTypeFilter]   = useState('');
  const [empFilter,    setEmpFilter]    = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('');

  const loadMyProfile = useCallback(async () => {
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error ?? 'Error cargando perfil.');
      setMyId(data.data.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
      setLoading(false);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const firstDay = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const lastDate = new Date(year, month + 1, 0);
    const lastDay  = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDate.getDate()).padStart(2, '0')}`;

    try {
      const [holRes, absRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/api/holidays?year=${year}`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        }),
        fetch(
          `${import.meta.env.VITE_API_URL}/api/leave-requests/team-absences?managerId=${myId}&fromDate=${firstDay}&toDate=${lastDay}`,
          { headers: { Authorization: `Bearer ${getToken()}` } }
        ),
      ]);

      const holData = await holRes.json();
      setHolidays(holData.data ?? []);

      const absData = await absRes.json();
      setAbsences(absData.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }, [month, myId, year]);

  useEffect(() => { void loadMyProfile(); }, [loadMyProfile]);
  useEffect(() => { if (myId) void loadData(); }, [loadData, myId]);

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  // ── Filter logic ──────────────────────────────────────────────────────────

  const uniqueEmployees = Array.from(new Set(absences.map(a => a.employee_name))).sort();

  const filtered = absences.filter(a => {
    if (typeFilter   && a.type          !== typeFilter)   return false;
    if (empFilter    && a.employee_name !== empFilter)    return false;
    if (statusFilter && a.status        !== statusFilter) return false;
    return true;
  });

  // ── Calendar helpers ──────────────────────────────────────────────────────

  const startDow    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  function holidaysOnDay(day: number) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return holidays.filter(h => h.date.startsWith(dateStr));
  }

  function absencesOnDay(day: number) {
    const date = new Date(year, month, day);
    return filtered.filter(a => {
      if (a.status === 'cancelled' || a.status === 'rejected') return false;
      return date >= toLocalDate(a.start_date) && date <= toLocalDate(a.end_date);
    });
  }

  // ── Styles ────────────────────────────────────────────────────────────────

  const viewBtnStyle = (v: ViewMode): React.CSSProperties => ({
    padding: '0.35rem 0.85rem',
    fontSize: '0.78rem', fontWeight: 500, fontFamily: 'inherit',
    border: 'none',
    background: viewMode === v ? 'var(--orange)' : '#fff',
    color:      viewMode === v ? '#fff'          : 'var(--gray-600)',
    cursor: 'pointer', borderRadius: v === 'calendar' ? '8px 0 0 8px' : '0 8px 8px 0',
    boxShadow: viewMode === v ? '0 5px 14px rgba(242, 99, 34, 0.16)' : 'var(--shadow-xs)',
    transition: 'all 0.15s',
  });

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="section-content">
      <PageHeader
        title="Ausencias del equipo"
        subtitle="CU-JEF-03 · Calendario de ausencias de tus reportes directos"
        action={
          <button className="btn-outline" onClick={loadData}>Actualizar</button>
        }
      />

      {error && <p className="error-state">{error}</p>}

      {/* Controles superiores */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem', alignItems: 'center' }}>
        {/* Navegación de mes */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button className="btn-outline" onClick={prevMonth} style={{ padding: '0.3rem 0.65rem' }}>‹</button>
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--black)', minWidth: 140, textAlign: 'center' }}>
            {MONTHS[month]} {year}
          </span>
          <button className="btn-outline" onClick={nextMonth} style={{ padding: '0.3rem 0.65rem' }}>›</button>
          <button
            className="btn-ghost"
            onClick={() => { setYear(today.getFullYear()); setMonth(today.getMonth()); }}
            style={{ fontSize: '0.78rem' }}
          >
            Hoy
          </button>
        </div>

        {/* Filtros */}
        <select className="filter-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">Todos los tipos</option>
          <option value="vacation">Vacaciones</option>
          <option value="medical">Licencia médica</option>
          <option value="personal">Permiso personal</option>
          <option value="other">Otro permiso</option>
        </select>

        <select className="filter-select" value={empFilter} onChange={e => setEmpFilter(e.target.value)}>
          <option value="">Todos los empleados</option>
          {uniqueEmployees.map(name => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>

        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value as StatusFilter)}>
          <option value="">Todos los estados</option>
          <option value="pending">Pendientes</option>
          <option value="approved">Aprobadas</option>
          <option value="rejected">Rechazadas</option>
        </select>

        {/* Toggle vista */}
        <div style={{ marginLeft: 'auto', display: 'flex' }}>
          <button style={viewBtnStyle('calendar')} onClick={() => setViewMode('calendar')}>Calendario</button>
          <button style={viewBtnStyle('list')}     onClick={() => setViewMode('list')}>Lista</button>
        </div>
      </div>

      {loading && <p className="loading-state">Cargando…</p>}

      {/* ── Vista: Calendario ── */}
      {!loading && viewMode === 'calendar' && (
        <>
          <div style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: '14px', overflow: 'hidden', background: '#fff' }}>
            {/* Encabezados */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', background: 'var(--gray-50)', borderBottom: '1px solid var(--gray-100)' }}>
              {DOW.map(d => (
                <div key={d} style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.72rem', fontWeight: 600, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {d}
                </div>
              ))}
            </div>

            {/* Celdas */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
              {Array.from({ length: startDow }).map((_, i) => (
                <div key={`e-${i}`} style={{ minHeight: 90, borderRight: '1px solid var(--gray-100)', borderBottom: '1px solid var(--gray-100)', background: 'var(--gray-50)' }} />
              ))}

              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                const dayHols     = holidaysOnDay(day);
                const dayAbs      = absencesOnDay(day);
                const isToday     = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
                const isHoliday   = dayHols.length > 0;

                return (
                  <div
                    key={day}
                    style={{
                      minHeight: 90,
                      padding: '0.4rem',
                      borderRight: '1px solid var(--gray-100)',
                      borderBottom: '1px solid var(--gray-100)',
                      background: isHoliday ? '#fff1f2' : isToday ? '#fff7ed' : '#fff',
                    }}
                  >
                    <div style={{
                      fontSize: '0.78rem',
                      fontWeight: isToday ? 700 : 400,
                      color: isHoliday ? '#e11d48' : isToday ? 'var(--orange)' : 'var(--gray-600)',
                      marginBottom: '0.25rem',
                      display: 'flex', alignItems: 'center', gap: '0.25rem',
                    }}>
                      {day}
                      {isHoliday && (
                        <span title={dayHols.map(h => h.name).join(', ')} style={{ fontSize: '0.58rem', background: '#e11d48', color: '#fff', borderRadius: '3px', padding: '0 0.2rem', lineHeight: '1.4' }}>
                          Feriado
                        </span>
                      )}
                    </div>

                    {dayAbs.slice(0, 3).map((a, i) => (
                      <div
                        key={i}
                        title={`${a.employee_name} · ${TYPE_LABEL[a.type] ?? a.type} · ${STATUS_LABEL[a.status]}`}
                        style={{
                          background: a.status === 'pending' ? TYPE_COLOR[a.type] + '80' : TYPE_COLOR[a.type],
                          color: '#fff',
                          fontSize: '0.6rem',
                          borderRadius: '3px',
                          padding: '0.1rem 0.3rem',
                          marginBottom: '0.15rem',
                          overflow: 'hidden',
                          whiteSpace: 'nowrap',
                          textOverflow: 'ellipsis',
                          border: a.status === 'pending' ? '1px dashed rgba(255,255,255,0.7)' : 'none',
                        }}
                      >
                        {a.employee_name.split(' ')[0]}
                      </div>
                    ))}

                    {dayAbs.length > 3 && (
                      <div style={{ fontSize: '0.58rem', color: 'var(--gray-400)' }}>+{dayAbs.length - 3} más</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Leyenda */}
          <div style={{ display: 'flex', gap: '0.9rem', flexWrap: 'wrap', marginTop: '0.85rem', alignItems: 'center' }}>
            {Object.entries(TYPE_LABEL).map(([type, label]) => (
              <div key={type} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.72rem', color: 'var(--gray-500)' }}>
                <div style={{ width: 10, height: 10, borderRadius: '2px', background: TYPE_COLOR[type] }} />
                {label}
              </div>
            ))}
            <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)', fontStyle: 'italic' }}>
              Solicitudes pendientes aparecen con transparencia
            </div>
          </div>
        </>
      )}

      {/* ── Vista: Lista ── */}
      {!loading && viewMode === 'list' && (
        filtered.length === 0 ? (
          <EmptyState message="No hay ausencias registradas para el período seleccionado." />
        ) : (
          <>
            <p style={{ fontSize: '0.78rem', color: 'var(--gray-400)', marginBottom: '0.75rem' }}>
              {filtered.length} solicitud{filtered.length !== 1 ? 'es' : ''} en {MONTHS[month]} {year}
            </p>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Empleado</th>
                  <th>Tipo</th>
                  <th>Inicio</th>
                  <th>Fin</th>
                  <th>Días</th>
                  <th>Estado</th>
                  <th>Nota</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(a => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 500 }}>{a.employee_name}</td>
                    <td>
                      <span style={{ background: TYPE_COLOR[a.type] + '20', color: TYPE_COLOR[a.type], fontSize: '0.72rem', fontWeight: 600, borderRadius: '4px', padding: '0.15rem 0.5rem' }}>
                        {TYPE_LABEL[a.type] ?? a.type}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.82rem' }}>{fmtDate(a.start_date)}</td>
                    <td style={{ fontSize: '0.82rem' }}>{fmtDate(a.end_date)}</td>
                    <td style={{ textAlign: 'center', fontWeight: 600 }}>{a.days_count}</td>
                    <td>
                      <Badge
                        variant={
                          a.status === 'approved'  ? 'success' :
                          a.status === 'pending'   ? 'warning' :
                          a.status === 'rejected'  ? 'danger'  : 'default'
                        }
                      >
                        {STATUS_LABEL[a.status] ?? a.status}
                      </Badge>
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--gray-500)', fontStyle: 'italic', maxWidth: 180 }}>
                      {a.rejection_reason
                        ? <span style={{ color: '#b91c1c' }}>{a.rejection_reason}</span>
                        : a.employee_notes ?? '—'
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )
      )}

      {/* Resumen de empleados ausentes este mes */}
      {!loading && absences.filter(a => a.status === 'approved').length > 0 && (
        <div style={{ marginTop: '1.75rem' }}>
          <h3 style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--black)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
            Resumen de ausencias aprobadas · {MONTHS[month]}
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            {uniqueEmployees.map(name => {
              const empAbs = absences.filter(a => a.employee_name === name && a.status === 'approved');
              if (!empAbs.length) return null;
              const totalDays = empAbs.reduce((s, a) => s + (a.days_count ?? 0), 0);
              return (
                <div key={name} style={{
                  background: '#fff',
                  border: 'none',
                  boxShadow: 'var(--shadow-xs)',
                  borderRadius: '10px',
                  padding: '0.65rem 1rem',
                  minWidth: 160,
                }}>
                  <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--black)', marginBottom: '0.25rem' }}>
                    {name.split(' ')[0]} {name.split(' ')[1] ?? ''}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                    {totalDays} día{totalDays !== 1 ? 's' : ''} ausente{totalDays !== 1 ? 's' : ''}
                  </div>
                  <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                    {empAbs.map((a, i) => (
                      <span key={i} style={{
                        background: TYPE_COLOR[a.type] + '20',
                        color: TYPE_COLOR[a.type],
                        fontSize: '0.65rem', fontWeight: 600,
                        borderRadius: '3px', padding: '0.05rem 0.35rem',
                      }}>
                        {TYPE_LABEL[a.type]?.split(' ')[0]}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Feriados del mes */}
      {!loading && holidays.filter(h => {
        const d = toLocalDate(h.date);
        return d.getFullYear() === year && d.getMonth() === month;
      }).length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--black)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
            Feriados de {MONTHS[month]}
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {holidays
              .filter(h => { const d = toLocalDate(h.date); return d.getFullYear() === year && d.getMonth() === month; })
              .map(h => (
                <div key={h.id} style={{
                  background: '#fff1f2', border: 'none', boxShadow: '0 4px 14px rgba(225, 29, 72, 0.08)',
                  borderRadius: '6px', padding: '0.45rem 0.8rem',
                  fontSize: '0.78rem',
                }}>
                  <span style={{ color: '#e11d48', fontWeight: 600 }}>
                    {toLocalDate(h.date).toLocaleDateString('es-CL', { day: '2-digit', month: 'short' })}
                  </span>
                  <span style={{ color: 'var(--gray-600)', marginLeft: '0.4rem' }}>{h.name}</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
