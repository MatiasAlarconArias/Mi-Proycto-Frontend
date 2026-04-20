import { useState, useEffect } from 'react';
import { PageHeader, Badge, EmptyState } from '../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface LeaveRequest {
  id:               string;
  employee_id:      string;
  employee_name:    string;
  employee_cargo:   string;
  type:             'vacation' | 'medical' | 'personal' | 'other';
  start_date:       string;
  end_date:         string;
  days_count:       number;
  status:           'pending' | 'approved' | 'rejected' | 'cancelled';
  employee_notes?:  string;
  rejection_reason?: string;
  created_at:       string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getToken()}`,
  };
}

const TYPE_LABELS: Record<LeaveRequest['type'], string> = {
  vacation: 'Vacaciones',
  medical:  'Licencia médica',
  personal: 'Permiso personal',
  other:    'Otro permiso',
};

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-CL', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Aprobaciones() {
  const [requests,   setRequests]   = useState<LeaveRequest[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Per-card action state
  const [approving,  setApproving]  = useState<string | null>(null);
  const [rejecting,  setRejecting]  = useState<string | null>(null);

  // Rejection flow
  const [rejectId,     setRejectId]     = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError,  setRejectError]  = useState('');

  useEffect(() => { fetchPending(); }, []);

  // ── API calls ───────────────────────────────────────────────────────────────

  async function fetchPending() {
    setLoading(true);
    setFetchError('');
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/leave-requests?status=pending`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar solicitudes.');
      setRequests(data.data ?? []);
    } catch (e: unknown) {
      setFetchError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(id: string) {
    setApproving(id);
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/leave-requests/${id}/approve`,
        {
          method:  'PATCH',
          headers: authHeaders(),
          body:    JSON.stringify({ resolverEmployeeId: null }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al aprobar.');
      setRequests(prev => prev.filter(r => r.id !== id));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error al aprobar solicitud.');
    } finally {
      setApproving(null);
    }
  }

  async function handleReject() {
    if (!rejectId) return;
    if (!rejectReason.trim()) {
      setRejectError('Debes indicar un motivo de rechazo.');
      return;
    }
    setRejecting(rejectId);
    setRejectError('');
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/leave-requests/${rejectId}/reject`,
        {
          method:  'PATCH',
          headers: authHeaders(),
          body:    JSON.stringify({
            resolverEmployeeId: null,
            rejectionReason:    rejectReason.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al rechazar.');
      setRequests(prev => prev.filter(r => r.id !== rejectId));
      closeReject();
    } catch (e: unknown) {
      setRejectError(e instanceof Error ? e.message : 'Error al rechazar solicitud.');
    } finally {
      setRejecting(null);
    }
  }

  function openReject(id: string) {
    setRejectId(id);
    setRejectReason('');
    setRejectError('');
  }

  function closeReject() {
    setRejectId(null);
    setRejectReason('');
    setRejectError('');
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="section-content">
      <PageHeader
        title="Aprobaciones Pendientes"
        subtitle="CU-RRHH-04 · Solicitudes de vacaciones y permisos pendientes de resolución"
        action={<button className="btn-outline" onClick={fetchPending}>Actualizar</button>}
      />

      {loading ? (
        <p className="loading-state">Cargando solicitudes…</p>
      ) : fetchError ? (
        <p className="error-state">{fetchError}</p>
      ) : requests.length === 0 ? (
        <EmptyState message="Sin aprobaciones pendientes." />
      ) : (
        <div className="approval-list">
          {requests.map(r => (
            <div key={r.id} className="approval-card">
              <div className="approval-header">
                <span className="approval-employee">{r.employee_name}</span>
                <Badge variant="warning">Pendiente</Badge>
                <span className="approval-date">{fmtDate(r.created_at)}</span>
              </div>

              <p className="approval-type">
                {TYPE_LABELS[r.type]} · {r.employee_cargo}
              </p>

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
                    <span className="diff-value" style={{ fontStyle: 'italic', color: 'var(--gray-600)' }}>
                      {r.employee_notes}
                    </span>
                  </div>
                )}
              </div>

              {rejectId === r.id ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <textarea
                    rows={2}
                    placeholder="Motivo de rechazo…"
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.8rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '7px',
                      fontFamily: 'inherit',
                      fontSize: '0.82rem',
                      resize: 'vertical',
                      outline: 'none',
                    }}
                  />
                  {rejectError && <p className="form-error" style={{ marginTop: 0 }}>{rejectError}</p>}
                  <div className="approval-actions">
                    <button
                      className="btn-outline-danger"
                      onClick={handleReject}
                      disabled={rejecting === r.id}
                    >
                      {rejecting === r.id ? 'Rechazando…' : 'Confirmar rechazo'}
                    </button>
                    <button className="btn-outline" onClick={closeReject}>
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="approval-actions">
                  <button
                    className="btn-success"
                    onClick={() => handleApprove(r.id)}
                    disabled={approving === r.id}
                  >
                    {approving === r.id ? 'Aprobando…' : 'Aprobar'}
                  </button>
                  <button
                    className="btn-outline-danger"
                    onClick={() => openReject(r.id)}
                  >
                    Rechazar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
