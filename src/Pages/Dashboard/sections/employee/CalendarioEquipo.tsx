import { useCallback, useEffect, useState } from 'react';
import { PageHeader } from '../../../../Components/UI';

interface Absence {
  employee_id: string;
  employee_name: string;
  type: string;
  start_date: string;
  end_date: string;
  status: string;
}

interface MyRequest {
  id: string;
  type: string;
  start_date: string;
  end_date: string;
  status: string;
}

interface Holiday {
  id: string;
  date: string;
  name: string;
  type: 'national' | 'company';
}

interface Employee {
  id: string;
  manager_id?: string;
}

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}

const ABSENCE_COLOR: Record<string, string> = {
  vacation: '#3b82f6',
  medical:  '#f59e0b',
  personal: '#8b5cf6',
  other:    '#6b7280',
};

const ABSENCE_LABEL: Record<string, string> = {
  vacation: 'Vacaciones',
  medical:  'Licencia médica',
  personal: 'Permiso personal',
  other:    'Otro',
};

const MY_REQUEST_COLOR: Record<string, string> = {
  vacation: '#1d4ed8',
  medical:  '#b45309',
  personal: '#7c3aed',
  other:    '#374151',
};

const STATUS_LABEL: Record<string, string> = {
  approved:  'Aprobada',
  pending:   'Pendiente',
  rejected:  'Rechazada',
  cancelled: 'Cancelada',
};

const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DOW    = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

function toLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('T')[0].split('-').map(Number);
  return new Date(y, m - 1, d);
}

export default function CalendarioEquipo() {
  const [emp,        setEmp]        = useState<Employee | null>(null);
  const [absences,   setAbsences]   = useState<Absence[]>([]);
  const [myRequests, setMyRequests] = useState<MyRequest[]>([]);
  const [holidays,   setHolidays]   = useState<Holiday[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');

  const today = new Date();
  const [year,  setYear]  = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const loadEmployee = useCallback(async () => {
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error ?? 'Error cargando perfil.');
      setEmp(data.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadEmployee(); }, [loadEmployee]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    const firstDay = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const lastDate = new Date(year, month + 1, 0);
    const lastDay  = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDate.getDate()).padStart(2, '0')}`;

    try {
      const [holidaysRes, myReqRes, teamRes] = await Promise.allSettled([
        fetch(`${import.meta.env.VITE_API_URL}/api/holidays?year=${year}`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        }),
        fetch(`${import.meta.env.VITE_API_URL}/api/leave-requests?fromDate=${firstDay}&toDate=${lastDay}`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        }),
        emp?.manager_id
          ? fetch(
              `${import.meta.env.VITE_API_URL}/api/leave-requests/team-absences?managerId=${emp.manager_id}&fromDate=${firstDay}&toDate=${lastDay}`,
              { headers: { Authorization: `Bearer ${getToken()}` } }
            )
          : Promise.resolve(null),
      ]);

      if (holidaysRes.status === 'fulfilled' && holidaysRes.value) {
        const d = await holidaysRes.value.json();
        setHolidays(d.data ?? []);
      }

      if (myReqRes.status === 'fulfilled' && myReqRes.value) {
        const d = await myReqRes.value.json();
        setMyRequests(d.data ?? []);
      }

      if (teamRes.status === 'fulfilled' && teamRes.value) {
        const d = await (teamRes.value as Response).json();
        setAbsences(d.data ?? []);
      } else if (!emp?.manager_id) {
        setAbsences([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }, [emp?.manager_id, month, year]);

  useEffect(() => {
    if (emp !== null) {
      void loadAll();
    }
  }, [emp, loadAll]);

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  const firstOfMonth = new Date(year, month, 1);
  const startDow     = firstOfMonth.getDay();
  const daysInMonth  = new Date(year, month + 1, 0).getDate();

  function holidaysOnDay(day: number): Holiday[] {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return holidays.filter(h => h.date.startsWith(dateStr));
  }

  function myRequestsOnDay(day: number): MyRequest[] {
    const date = new Date(year, month, day);
    return myRequests.filter(r => {
      if (r.status === 'rejected' || r.status === 'cancelled') return false;
      const start = toLocalDate(r.start_date);
      const end   = toLocalDate(r.end_date);
      return date >= start && date <= end;
    });
  }

  function teamAbsencesOnDay(day: number): Absence[] {
    const date = new Date(year, month, day);
    return absences.filter(a => {
      if (a.status !== 'approved') return false;
      const start = toLocalDate(a.start_date);
      const end   = toLocalDate(a.end_date);
      return date >= start && date <= end;
    });
  }

  if (loading && !emp) return <div className="section-content"><p className="loading-state">Cargando…</p></div>;

  return (
    <div className="section-content">
      <PageHeader
        title="Mi Calendario"
        subtitle="Feriados, mis vacaciones / permisos y ausencias del equipo"
      />

      {error && <p className="error-state">{error}</p>}

      {/* Navegación de mes */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
        <button className="btn-outline" onClick={prevMonth} style={{ padding: '0.35rem 0.75rem' }}>‹</button>
        <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--black)', minWidth: 160, textAlign: 'center' }}>
          {MONTHS[month]} {year}
        </span>
        <button className="btn-outline" onClick={nextMonth} style={{ padding: '0.35rem 0.75rem' }}>›</button>
        <button
          className="btn-ghost"
          onClick={() => { setYear(today.getFullYear()); setMonth(today.getMonth()); }}
          style={{ marginLeft: 'auto', fontSize: '0.8rem' }}
        >
          Hoy
        </button>
      </div>

      {loading && <p className="loading-state" style={{ marginBottom: '0.75rem' }}>Actualizando…</p>}

      {/* Grid del calendario */}
      <div style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: '14px', overflow: 'hidden', background: '#fff' }}>
        {/* Encabezados días */}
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
            <div key={`empty-${i}`} style={{ minHeight: 90, borderRight: '1px solid var(--gray-100)', borderBottom: '1px solid var(--gray-100)', background: 'var(--gray-50)' }} />
          ))}

          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
            const dayHolidays  = holidaysOnDay(day);
            const dayMine      = myRequestsOnDay(day);
            const dayTeam      = teamAbsencesOnDay(day);
            const isToday      = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
            const isHoliday    = dayHolidays.length > 0;

            return (
              <div
                key={day}
                style={{
                  minHeight: 90,
                  padding: '0.4rem',
                  borderRight: '1px solid var(--gray-100)',
                  borderBottom: '1px solid var(--gray-100)',
                  background: isHoliday ? '#fff1f2' : isToday ? '#fff7ed' : '#fff',
                  position: 'relative',
                }}
              >
                {/* Número del día */}
                <div style={{
                  fontSize: '0.78rem',
                  fontWeight: isToday ? 700 : 400,
                  color: isHoliday ? '#e11d48' : isToday ? 'var(--orange)' : 'var(--gray-600)',
                  marginBottom: '0.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}>
                  {day}
                  {isHoliday && (
                    <span title={dayHolidays.map(h => h.name).join(', ')} style={{ fontSize: '0.6rem', background: '#e11d48', color: '#fff', borderRadius: '3px', padding: '0 0.25rem', lineHeight: '1.4' }}>
                      Feriado
                    </span>
                  )}
                </div>

                {/* Mis solicitudes */}
                {dayMine.map((r, i) => (
                  <div
                    key={`mine-${i}`}
                    title={`Yo · ${ABSENCE_LABEL[r.type] ?? r.type} · ${STATUS_LABEL[r.status] ?? r.status}`}
                    style={{
                      background: MY_REQUEST_COLOR[r.type] ?? '#374151',
                      color: '#fff',
                      fontSize: '0.62rem',
                      borderRadius: '3px',
                      padding: '0.1rem 0.3rem',
                      marginBottom: '0.15rem',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                      opacity: r.status === 'pending' ? 0.65 : 1,
                      border: r.status === 'pending' ? '1px dashed rgba(255,255,255,0.6)' : 'none',
                    }}
                  >
                    Yo · {ABSENCE_LABEL[r.type] ?? r.type}
                  </div>
                ))}

                {/* Ausencias del equipo */}
                {dayTeam.slice(0, 3 - dayMine.length).map((a, i) => (
                  <div
                    key={`team-${i}`}
                    title={`${a.employee_name} · ${ABSENCE_LABEL[a.type] ?? a.type}`}
                    style={{
                      background: ABSENCE_COLOR[a.type] ?? '#6b7280',
                      color: '#fff',
                      fontSize: '0.62rem',
                      borderRadius: '3px',
                      padding: '0.1rem 0.3rem',
                      marginBottom: '0.15rem',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {a.employee_name.split(' ')[0]}
                  </div>
                ))}

                {(dayTeam.length + dayMine.length) > 3 && (
                  <div style={{ fontSize: '0.6rem', color: 'var(--gray-400)' }}>
                    +{dayTeam.length + dayMine.length - 3} más
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Leyenda */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '1rem', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--gray-500)' }}>
          <div style={{ width: 10, height: 10, borderRadius: '2px', background: '#fda4af' }} />
          Feriado
        </div>
        {Object.entries(ABSENCE_LABEL).map(([type, label]) => (
          <div key={type} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--gray-500)' }}>
            <div style={{ width: 10, height: 10, borderRadius: '2px', background: MY_REQUEST_COLOR[type] }} />
            {label} (mío)
          </div>
        ))}
        {emp?.manager_id && Object.entries(ABSENCE_LABEL).map(([type, label]) => (
          <div key={`team-${type}`} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--gray-500)' }}>
            <div style={{ width: 10, height: 10, borderRadius: '2px', background: ABSENCE_COLOR[type] }} />
            {label} (equipo)
          </div>
        ))}
        <div style={{ fontSize: '0.72rem', color: 'var(--gray-400)', fontStyle: 'italic' }}>
          Mis solicitudes pendientes aparecen con borde punteado
        </div>
      </div>

      {/* Feriados del mes */}
      {holidays.filter(h => {
        const d = toLocalDate(h.date);
        return d.getFullYear() === year && d.getMonth() === month;
      }).length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--black)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
            Feriados de {MONTHS[month]}
          </h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Nombre</th>
                <th>Tipo</th>
              </tr>
            </thead>
            <tbody>
              {holidays
                .filter(h => { const d = toLocalDate(h.date); return d.getFullYear() === year && d.getMonth() === month; })
                .map((h, i) => (
                  <tr key={i}>
                    <td>{toLocalDate(h.date).toLocaleDateString('es-CL')}</td>
                    <td>{h.name}</td>
                    <td>
                      <span style={{
                        background: h.type === 'national' ? '#e11d48' : '#7c3aed',
                        color: '#fff', borderRadius: '4px', padding: '0.1rem 0.5rem', fontSize: '0.75rem',
                      }}>
                        {h.type === 'national' ? 'Nacional' : 'Empresa'}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Mis solicitudes del mes */}
      {myRequests.filter(r => r.status !== 'cancelled').length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--black)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
            Mis solicitudes en {MONTHS[month]}
          </h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Inicio</th>
                <th>Fin</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {myRequests
                .filter(r => r.status !== 'cancelled')
                .map((r, i) => (
                  <tr key={i}>
                    <td>
                      <span style={{ background: MY_REQUEST_COLOR[r.type] ?? '#374151', color: '#fff', borderRadius: '4px', padding: '0.1rem 0.5rem', fontSize: '0.75rem' }}>
                        {ABSENCE_LABEL[r.type] ?? r.type}
                      </span>
                    </td>
                    <td>{toLocalDate(r.start_date).toLocaleDateString('es-CL')}</td>
                    <td>{toLocalDate(r.end_date).toLocaleDateString('es-CL')}</td>
                    <td>
                      <span style={{
                        background: r.status === 'approved' ? '#16a34a' : r.status === 'pending' ? '#d97706' : '#dc2626',
                        color: '#fff', borderRadius: '4px', padding: '0.1rem 0.5rem', fontSize: '0.75rem',
                      }}>
                        {STATUS_LABEL[r.status] ?? r.status}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Ausencias del equipo */}
      {emp?.manager_id && absences.filter(a => a.status === 'approved').length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--black)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
            Ausencias del equipo en {MONTHS[month]}
          </h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Tipo</th>
                <th>Inicio</th>
                <th>Fin</th>
              </tr>
            </thead>
            <tbody>
              {absences.filter(a => a.status === 'approved').map((a, i) => (
                <tr key={i}>
                  <td>{a.employee_name}</td>
                  <td>
                    <span style={{ background: ABSENCE_COLOR[a.type] ?? '#6b7280', color: '#fff', borderRadius: '4px', padding: '0.1rem 0.5rem', fontSize: '0.75rem' }}>
                      {ABSENCE_LABEL[a.type] ?? a.type}
                    </span>
                  </td>
                  <td>{toLocalDate(a.start_date).toLocaleDateString('es-CL')}</td>
                  <td>{toLocalDate(a.end_date).toLocaleDateString('es-CL')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
