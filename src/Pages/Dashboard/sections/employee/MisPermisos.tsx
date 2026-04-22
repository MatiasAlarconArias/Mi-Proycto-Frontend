import { useEffect, useState } from 'react';
import { PageHeader, Badge, EmptyState } from '../../../../Components/UI';

interface Employee { id: string; nombre: string; apellido: string; }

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

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}
function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` };
}
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
}

const TYPE_LABELS = {
  medical:  'Licencia médica',
  personal: 'Permiso personal',
  other:    'Otro permiso',
};

const STATUS_BADGE: Record<LeaveRequest['status'], { label: string; variant: 'success' | 'warning' | 'default' }> = {
  pending:   { label: 'Pendiente', variant: 'warning' },
  approved:  { label: 'Aprobada',  variant: 'success' },
  rejected:  { label: 'Rechazada', variant: 'default' },
  cancelled: { label: 'Cancelada', variant: 'default' },
};

type PermType = 'medical' | 'personal' | 'other';

export default function MisPermisos() {
  const [emp,      setEmp]      = useState<Employee | null>(null);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  const [showModal,   setShowModal]   = useState(false);
  const [permType,    setPermType]    = useState<PermType>('personal');
  const [startDate,   setStartDate]   = useState('');
  const [endDate,     setEndDate]     = useState('');
  const [notes,       setNotes]       = useState('');
  const [submitting,  setSubmitting]  = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [cancelling,  setCancelling]  = useState<string | null>(null);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true); setError('');
    try {
      const empRes  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const empData = await empRes.json();
      if (!empData.ok) throw new Error(empData.error ?? 'Error cargando perfil.');
      const employee: Employee = empData.data;
      setEmp(employee);

      // Filtramos por employeeId para que managers vean solo sus propios permisos
      const reqRes  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/leave-requests?employeeId=${employee.id}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const reqData = await reqRes.json();
      setRequests((reqData.data ?? []).filter((r: LeaveRequest) => r.type !== 'vacation'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally { setLoading(false); }
  }

  async function handleSubmit() {
    if (!emp) return;
    if (!startDate || !endDate) { setSubmitError('Debes indicar fechas de inicio y fin.'); return; }
    if (new Date(endDate) < new Date(startDate)) { setSubmitError('La fecha de fin debe ser posterior al inicio.'); return; }
    setSubmitting(true); setSubmitError('');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/leave-requests`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ employeeId: emp.id, type: permType, startDate, endDate, employeeNotes: notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al enviar.');
      closeModal(); loadData();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Error al enviar solicitud.');
    } finally { setSubmitting(false); }
  }

  async function handleCancel(id: string) {
    if (!emp) return;
    setCancelling(id);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/leave-requests/${id}/cancel`, {
        method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ employeeId: emp.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cancelar.');
      setRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'cancelled' } : r));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al cancelar.');
    } finally { setCancelling(null); }
  }

  function openModal() { setPermType('personal'); setStartDate(''); setEndDate(''); setNotes(''); setSubmitError(''); setShowModal(true); }
  function closeModal() { setShowModal(false); }

  if (loading) return <div className="section-content"><p className="loading-state">Cargando…</p></div>;
  if (error)   return <div className="section-content"><p className="error-state">{error}</p></div>;

  return (
    <div className="section-content">
      <PageHeader
        title="Mis Permisos"
        subtitle="CU-EMP-03 · Solicita permisos médicos, personales u otros"
        action={<button className="btn-primary" onClick={openModal}>+ Solicitar permiso</button>}
      />

      {requests.length === 0 ? (
        <EmptyState message="No tienes permisos registrados." />
      ) : (
        <div className="approval-list">
          {requests.map(r => {
            const sb = STATUS_BADGE[r.status];
            const typeLabel = TYPE_LABELS[r.type as PermType] ?? r.type;
            return (
              <div key={r.id} className="approval-card">
                <div className="approval-header">
                  <span className="approval-employee">{typeLabel}</span>
                  <Badge variant={sb.variant}>{sb.label}</Badge>
                  <span className="approval-date">{fmtDate(r.created_at)}</span>
                </div>
                <div className="approval-diff">
                  <div className="diff-row">
                    <span className="diff-label">Inicio</span>
                    <span className="diff-value">{fmtDate(r.start_date)}</span>
                  </div>
                  <div className="diff-row">
                    <span className="diff-label">Fin</span>
                    <span className="diff-value">{fmtDate(r.end_date)}</span>
                  </div>
                  <div className="diff-row">
                    <span className="diff-label">Días</span>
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
                    <button className="btn-outline-danger" onClick={() => handleCancel(r.id)} disabled={cancelling === r.id}>
                      {cancelling === r.id ? 'Cancelando…' : 'Cancelar solicitud'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div className="modal-title">Solicitar permiso especial</div>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>

            <div className="modal-body">
              <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="form-field">
                  <label>Tipo de permiso *</label>
                  <select value={permType} onChange={e => setPermType(e.target.value as PermType)}>
                    <option value="medical">Licencia médica</option>
                    <option value="personal">Permiso personal</option>
                    <option value="other">Otro permiso</option>
                  </select>
                </div>
              </div>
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
                  <label>Justificación / descripción</label>
                  <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Describe el motivo del permiso…" />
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
