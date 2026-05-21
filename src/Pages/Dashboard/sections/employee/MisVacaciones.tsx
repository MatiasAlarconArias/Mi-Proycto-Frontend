import { useEffect, useState } from 'react';
import { PageHeader, Badge, EmptyState } from '../../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Employee {
  id: string;
  nombre: string;
  apellido: string;
  vacation_balance: number;
}

interface LeaveRequest {
  id: string;
  type: 'vacation' | 'medical' | 'personal' | 'other';
  start_date: string;
  end_date: string;
  days_count: number;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  employee_notes?: string;
  rejection_reason?: string;
  created_at: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}
function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` };
}
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtVacationDays(days: number) {
  return new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }).format(days);
}

const STATUS_BADGE: Record<LeaveRequest['status'], { label: string; variant: 'success' | 'warning' | 'default' }> = {
  pending:   { label: 'Pendiente',  variant: 'warning' },
  approved:  { label: 'Aprobada',   variant: 'success' },
  rejected:  { label: 'Rechazada',  variant: 'default' },
  cancelled: { label: 'Cancelada',  variant: 'default' },
};

// ── Component ─────────────────────────────────────────────────────────────────

export default function MisVacaciones() {
  const [emp,       setEmp]       = useState<Employee | null>(null);
  const [requests,  setRequests]  = useState<LeaveRequest[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  // Modal nueva solicitud
  const [showModal,    setShowModal]    = useState(false);
  const [startDate,    setStartDate]    = useState('');
  const [endDate,      setEndDate]      = useState('');
  const [notes,        setNotes]        = useState('');
  const [submitting,   setSubmitting]   = useState(false);
  const [submitError,  setSubmitError]  = useState('');

  // Cancelar
  const [cancelling, setCancelling] = useState<string | null>(null);

  // Filtro de estado
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const empRes  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const empData = await empRes.json();
      if (!empData.ok) throw new Error(empData.error ?? 'Error cargando perfil.');
      const employee: Employee = empData.data;
      setEmp(employee);

      // Filtramos por employeeId para que managers vean solo sus propias solicitudes
      const reqRes  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/leave-requests?type=vacation&employeeId=${employee.id}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const reqData = await reqRes.json();
      setRequests(reqData.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    if (!emp) return;
    if (!startDate || !endDate) { setSubmitError('Debes seleccionar fechas de inicio y fin.'); return; }
    if (new Date(endDate) < new Date(startDate)) { setSubmitError('La fecha de fin debe ser igual o posterior al inicio.'); return; }
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/leave-requests`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ employeeId: emp.id, type: 'vacation', startDate, endDate, employeeNotes: notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al enviar solicitud.');
      closeModal();
      loadData();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Error al enviar solicitud.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id: string) {
    if (!emp) return;
    setCancelling(id);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/leave-requests/${id}/cancel`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ employeeId: emp.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cancelar.');
      setRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'cancelled' } : r));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al cancelar solicitud.');
    } finally {
      setCancelling(null);
    }
  }

  function openModal() {
    setStartDate(''); setEndDate(''); setNotes(''); setSubmitError('');
    setShowModal(true);
  }
  function closeModal() { setShowModal(false); }

  const filtered = filterStatus === 'all' ? requests : requests.filter(r => r.status === filterStatus);

  if (loading) return <div className="section-content"><p className="loading-state">Cargando…</p></div>;
  if (error)   return <div className="section-content"><p className="error-state">{error}</p></div>;

  return (
    <div className="section-content">
      <PageHeader
        title="Mis Vacaciones"
        subtitle="CU-EMP-01/02 · Solicita y consulta tu historial de vacaciones"
        action={<button className="btn-primary" onClick={openModal}>+ Solicitar vacaciones</button>}
      />

      {/* Saldo */}
      <div style={{
        background: 'var(--gray-50)', border: '1px solid var(--gray-100)',
        borderRadius: '10px', padding: '1rem 1.25rem', marginBottom: '1.25rem',
        display: 'flex', alignItems: 'center', gap: '1rem',
      }}>
        <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--orange)', lineHeight: 1 }}>
          {fmtVacationDays(emp?.vacation_balance ?? 0)}
        </div>
        <div>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--black)' }}>días disponibles</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Saldo actual de vacaciones</div>
        </div>
      </div>

      {/* Filtros */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        {(['all', 'pending', 'approved', 'rejected', 'cancelled'] as const).map(s => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={filterStatus === s ? 'btn-primary' : 'btn-outline'}
            style={{ fontSize: '0.78rem', padding: '0.35rem 0.85rem' }}
          >
            {s === 'all' ? 'Todas' : STATUS_BADGE[s].label}
          </button>
        ))}
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <EmptyState message="No hay solicitudes de vacaciones." />
      ) : (
        <div className="approval-list">
          {filtered.map(r => {
            const sb = STATUS_BADGE[r.status];
            return (
              <div key={r.id} className="approval-card">
                <div className="approval-header">
                  <span className="approval-employee">
                    {fmtDate(r.start_date)} → {fmtDate(r.end_date)}
                  </span>
                  <Badge variant={sb.variant}>{sb.label}</Badge>
                  <span className="approval-date">{fmtDate(r.created_at)}</span>
                </div>

                <div className="approval-diff">
                  <div className="diff-row">
                    <span className="diff-label">Días hábiles</span>
                    <span className="diff-value diff-new">{r.days_count} día{r.days_count !== 1 ? 's' : ''}</span>
                  </div>
                  {r.employee_notes && (
                    <div className="diff-row">
                      <span className="diff-label">Nota</span>
                      <span className="diff-value" style={{ fontStyle: 'italic', color: 'var(--gray-600)' }}>{r.employee_notes}</span>
                    </div>
                  )}
                  {r.rejection_reason && (
                    <div className="diff-row">
                      <span className="diff-label">Motivo rechazo</span>
                      <span className="diff-value" style={{ color: '#e53e3e' }}>{r.rejection_reason}</span>
                    </div>
                  )}
                </div>

                {r.status === 'pending' && (
                  <div className="approval-actions">
                    <button
                      className="btn-outline-danger"
                      onClick={() => handleCancel(r.id)}
                      disabled={cancelling === r.id}
                    >
                      {cancelling === r.id ? 'Cancelando…' : 'Cancelar solicitud'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal nueva solicitud */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div>
                <div className="modal-title">Solicitar vacaciones</div>
                <div className="modal-subtitle">Saldo disponible: {fmtVacationDays(emp?.vacation_balance ?? 0)} días</div>
              </div>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>

            <div className="modal-body">
              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className="form-field">
                  <label>Fecha de inicio *</label>
                  <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                </div>
                <div className="form-field">
                  <label>Fecha de fin *</label>
                  <input type="date" value={endDate} min={startDate} onChange={e => setEndDate(e.target.value)} />
                </div>
                <div className="form-field" style={{ gridColumn: '1 / -1' }}>
                  <label>Notas (opcional)</label>
                  <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Comentario opcional para tu jefe…" />
                </div>
              </div>

              {submitError && <p className="form-error" style={{ marginTop: 0 }}>{submitError}</p>}

              <div className="modal-footer" style={{ paddingLeft: 0, paddingRight: 0 }}>
                <button className="btn-outline" onClick={closeModal} disabled={submitting}>Cancelar</button>
                <button className="btn-primary" onClick={handleSubmit} disabled={submitting}>
                  {submitting ? 'Enviando…' : 'Enviar solicitud'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
