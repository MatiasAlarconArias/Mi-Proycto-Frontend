import { useState, useEffect } from 'react';
import { PageHeader, Badge, EmptyState } from '../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface LeaveRequest {
  id:                string;
  employee_name:     string;
  employee_cargo:    string;
  type:              'vacation' | 'medical' | 'personal' | 'other';
  start_date:        string;
  end_date:          string;
  days_count:        number;
  status:            'pending' | 'approved' | 'rejected' | 'cancelled';
  employee_notes?:   string;
  rejection_reason?: string;
  created_at:        string;
}

interface DataChangeRequest {
  id:              string;
  nombre:          string;
  apellido:        string;
  cargo:           string;
  departamento?:   string;
  pending_changes: {
    banco?:        string;
    tipoCuenta?:   string;
    numeroCuenta?: string;
    afp?:          string;
    isapre?:       string;
  };
}

type MainTab    = 'leave' | 'data-changes';
type LeaveTab   = 'pending' | 'approved' | 'rejected';

function getRole() {
  try {
    const raw = localStorage.getItem('user') ?? sessionStorage.getItem('user');
    return raw ? JSON.parse(raw).role : null;
  } catch { return null; }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getToken() {
  return localStorage.getItem('token') ?? sessionStorage.getItem('token') ?? '';
}
function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` };
}

const TYPE_LABELS: Record<LeaveRequest['type'], string> = {
  vacation: 'Vacaciones',
  medical:  'Licencia médica',
  personal: 'Permiso personal',
  other:    'Otro permiso',
};
const TYPE_COLORS: Record<LeaveRequest['type'], string> = {
  vacation: '#f26322',
  medical:  '#4f6ef7',
  personal: '#8b5cf6',
  other:    '#64748b',
};

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Aprobaciones() {
  const isManager = getRole() === 'manager';
  const [mainTab,    setMainTab]    = useState<MainTab>('leave');
  const [leaveTab,   setLeaveTab]   = useState<LeaveTab>('pending');
  const [typeFilter, setTypeFilter] = useState('');

  // Leave requests
  const [requests,   setRequests]   = useState<LeaveRequest[]>([]);
  const [leavLoad,   setLeavLoad]   = useState(true);
  const [leavError,  setLeavError]  = useState('');
  const [approving,  setApproving]  = useState<string | null>(null);
  const [rejecting,  setRejecting]  = useState<string | null>(null);
  const [rejectId,     setRejectId]     = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError,  setRejectError]  = useState('');

  // Data change requests
  const [dataChanges,   setDataChanges]   = useState<DataChangeRequest[]>([]);
  const [dcLoad,        setDcLoad]        = useState(false);
  const [dcError,       setDcError]       = useState('');
  const [dcApproving,   setDcApproving]   = useState<string | null>(null);
  const [dcRejecting,   setDcRejecting]   = useState<string | null>(null);

  useEffect(() => { fetchLeave(leaveTab); }, [leaveTab]);
  useEffect(() => { if (mainTab === 'data-changes') fetchDataChanges(); }, [mainTab]);

  // ── Leave API ────────────────────────────────────────────────────────────────

  async function fetchLeave(status: LeaveTab) {
    setLeavLoad(true); setLeavError(''); setRequests([]);
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/leave-requests?status=${status}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar solicitudes.');
      setRequests(data.data ?? []);
    } catch (e: unknown) {
      setLeavError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally { setLeavLoad(false); }
  }

  async function handleApprove(id: string) {
    setApproving(id);
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/leave-requests/${id}/approve`,
        { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({}) }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al aprobar.');
      setRequests(prev => prev.filter(r => r.id !== id));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error al aprobar solicitud.');
    } finally { setApproving(null); }
  }

  async function handleReject() {
    if (!rejectId) return;
    if (!rejectReason.trim()) { setRejectError('Debes indicar un motivo de rechazo.'); return; }
    setRejecting(rejectId); setRejectError('');
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/leave-requests/${rejectId}/reject`,
        { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ rejectionReason: rejectReason.trim() }) }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al rechazar.');
      setRequests(prev => prev.filter(r => r.id !== rejectId));
      closeReject();
    } catch (e: unknown) {
      setRejectError(e instanceof Error ? e.message : 'Error al rechazar solicitud.');
    } finally { setRejecting(null); }
  }

  function openReject(id: string) { setRejectId(id); setRejectReason(''); setRejectError(''); }
  function closeReject()          { setRejectId(null); setRejectReason(''); setRejectError(''); }

  // ── Data-change API ──────────────────────────────────────────────────────────

  async function fetchDataChanges() {
    setDcLoad(true); setDcError(''); setDataChanges([]);
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/employees/pending-data-changes`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar solicitudes.');
      setDataChanges(data.data ?? []);
    } catch (e: unknown) {
      setDcError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally { setDcLoad(false); }
  }

  async function handleApproveDataChange(empId: string) {
    setDcApproving(empId);
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/employees/${empId}/approve-data-change`,
        { method: 'PATCH', headers: authHeaders() }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al aprobar.');
      setDataChanges(prev => prev.filter(r => r.id !== empId));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error al aprobar cambio.');
    } finally { setDcApproving(null); }
  }

  async function handleRejectDataChange(empId: string) {
    setDcRejecting(empId);
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/employees/${empId}/reject-data-change`,
        { method: 'PATCH', headers: authHeaders() }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al rechazar.');
      setDataChanges(prev => prev.filter(r => r.id !== empId));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error al rechazar cambio.');
    } finally { setDcRejecting(null); }
  }

  // ── Styles ───────────────────────────────────────────────────────────────────

  const mainTabStyle = (t: MainTab): React.CSSProperties => ({
    padding: '0.5rem 1.1rem',
    fontSize: '0.82rem', fontWeight: 600, fontFamily: 'inherit',
    border: 'none', cursor: 'pointer', transition: 'all 0.15s',
    borderRadius: '7px 7px 0 0',
    background: mainTab === t ? '#fff' : 'transparent',
    color: mainTab === t ? 'var(--black)' : 'var(--gray-500)',
    borderBottom: mainTab === t ? '2px solid var(--orange)' : '2px solid transparent',
  });

  const subTabStyle = (t: LeaveTab): React.CSSProperties => ({
    padding: '0.4rem 0.9rem',
    fontSize: '0.78rem', fontWeight: 500, fontFamily: 'inherit',
    border: 'none', cursor: 'pointer', transition: 'color 0.15s, border-color 0.15s',
    background: 'transparent',
    color: leaveTab === t ? 'var(--orange)' : 'var(--gray-500)',
    borderBottom: `2px solid ${leaveTab === t ? 'var(--orange)' : 'transparent'}`,
  });

  const filtered = typeFilter ? requests.filter(r => r.type === typeFilter) : requests;

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="section-content">
      <PageHeader
        title="Aprobaciones"
        subtitle="CU-RRHH-04 · Solicitudes de permisos y cambios de datos personales"
        action={
          <button className="btn-outline" onClick={() => mainTab === 'leave' ? fetchLeave(leaveTab) : fetchDataChanges()}>
            Actualizar
          </button>
        }
      />

      {/* Pestañas principales */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--gray-200)', marginBottom: '1.25rem' }}>
        <button style={mainTabStyle('leave')}        onClick={() => setMainTab('leave')}>
          Vacaciones y permisos
        </button>
        {!isManager && (
          <button style={mainTabStyle('data-changes')} onClick={() => setMainTab('data-changes')}>
            Cambios de datos
            {dataChanges.length > 0 && (
              <span style={{
                marginLeft: '0.4rem', background: '#f26322', color: '#fff',
                borderRadius: '10px', padding: '0.05rem 0.45rem',
                fontSize: '0.65rem', fontWeight: 700,
              }}>
                {dataChanges.length}
              </span>
            )}
          </button>
        )}
      </div>

      {/* ── Tab: Vacaciones y permisos ── */}
      {mainTab === 'leave' && (
        <>
          {/* Sub-tabs: pendientes / aprobadas / rechazadas */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--gray-100)', marginBottom: '1rem' }}>
            <button style={subTabStyle('pending')}  onClick={() => { setLeaveTab('pending');  setTypeFilter(''); closeReject(); }}>Pendientes</button>
            <button style={subTabStyle('approved')} onClick={() => { setLeaveTab('approved'); setTypeFilter(''); closeReject(); }}>Aprobadas</button>
            <button style={subTabStyle('rejected')} onClick={() => { setLeaveTab('rejected'); setTypeFilter(''); closeReject(); }}>Rechazadas</button>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', marginBottom: '1rem', alignItems: 'center' }}>
            <select className="filter-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
              <option value="">Todos los tipos</option>
              <option value="vacation">Vacaciones</option>
              <option value="medical">Licencia médica</option>
              <option value="personal">Permiso personal</option>
              <option value="other">Otro permiso</option>
            </select>
            {filtered.length > 0 && (
              <span style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>
                {filtered.length} solicitud{filtered.length !== 1 ? 'es' : ''}
              </span>
            )}
          </div>

          {leavLoad ? (
            <p className="loading-state">Cargando solicitudes…</p>
          ) : leavError ? (
            <p className="error-state">{leavError}</p>
          ) : filtered.length === 0 ? (
            <EmptyState message={
              leaveTab === 'pending' ? 'Sin solicitudes pendientes.'
              : leaveTab === 'approved' ? 'No hay solicitudes aprobadas.'
              : 'No hay solicitudes rechazadas.'
            } />
          ) : (
            <div className="approval-list">
              {filtered.map(r => (
                <div key={r.id} className="approval-card">
                  <div className="approval-header">
                    <span className="approval-employee">{r.employee_name}</span>
                    <span style={{
                      fontSize: '0.7rem', fontWeight: 600, padding: '0.2rem 0.6rem',
                      borderRadius: '4px', background: TYPE_COLORS[r.type] + '18',
                      color: TYPE_COLORS[r.type],
                    }}>
                      {TYPE_LABELS[r.type]}
                    </span>
                    {leaveTab === 'approved' && <Badge variant="success">Aprobada</Badge>}
                    {leaveTab === 'rejected' && <Badge variant="default">Rechazada</Badge>}
                    {leaveTab === 'pending'  && <Badge variant="warning">Pendiente</Badge>}
                    <span className="approval-date">{fmtDate(r.created_at)}</span>
                  </div>

                  <p className="approval-type">{r.employee_cargo}</p>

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
                        <span className="diff-label">Rechazo</span>
                        <span className="diff-value" style={{ color: '#b91c1c' }}>{r.rejection_reason}</span>
                      </div>
                    )}
                  </div>

                  {leaveTab === 'pending' && (
                    rejectId === r.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                        <textarea
                          rows={2}
                          placeholder="Motivo de rechazo…"
                          value={rejectReason}
                          onChange={e => setRejectReason(e.target.value)}
                          style={{
                            width: '100%', padding: '0.55rem 0.8rem',
                            border: '1px solid var(--gray-200)', borderRadius: '7px',
                            fontFamily: 'inherit', fontSize: '0.82rem',
                            resize: 'vertical', outline: 'none',
                          }}
                        />
                        {rejectError && <p className="form-error" style={{ marginTop: 0 }}>{rejectError}</p>}
                        <div className="approval-actions">
                          <button className="btn-outline-danger" onClick={handleReject} disabled={rejecting === r.id}>
                            {rejecting === r.id ? 'Rechazando…' : 'Confirmar rechazo'}
                          </button>
                          <button className="btn-outline" onClick={closeReject}>Cancelar</button>
                        </div>
                      </div>
                    ) : (
                      <div className="approval-actions">
                        <button className="btn-success" onClick={() => handleApprove(r.id)} disabled={approving === r.id}>
                          {approving === r.id ? 'Aprobando…' : 'Aprobar'}
                        </button>
                        <button className="btn-outline-danger" onClick={() => openReject(r.id)} disabled={!!approving}>
                          Rechazar
                        </button>
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── Tab: Cambios de datos personales ── */}
      {mainTab === 'data-changes' && (
        dcLoad ? (
          <p className="loading-state">Cargando solicitudes…</p>
        ) : dcError ? (
          <p className="error-state">{dcError}</p>
        ) : dataChanges.length === 0 ? (
          <EmptyState message="No hay solicitudes de cambio de datos pendientes." />
        ) : (
          <div className="approval-list">
            {dataChanges.map(emp => {
              const p = emp.pending_changes;
              return (
                <div key={emp.id} className="approval-card">
                  <div className="approval-header">
                    <span className="approval-employee">{emp.nombre} {emp.apellido}</span>
                    <Badge variant="warning">Pendiente</Badge>
                  </div>
                  <p className="approval-type">{emp.cargo}{emp.departamento ? ` · ${emp.departamento}` : ''}</p>

                  <div className="approval-diff">
                    {p.banco        && <div className="diff-row"><span className="diff-label">Banco</span>         <span className="diff-value diff-new">{p.banco}</span></div>}
                    {p.tipoCuenta   && <div className="diff-row"><span className="diff-label">Tipo cta.</span>    <span className="diff-value diff-new">{p.tipoCuenta}</span></div>}
                    {p.numeroCuenta && <div className="diff-row"><span className="diff-label">N° cuenta</span>    <span className="diff-value diff-new">{p.numeroCuenta}</span></div>}
                    {p.afp          && <div className="diff-row"><span className="diff-label">AFP</span>          <span className="diff-value diff-new">{p.afp}</span></div>}
                    {p.isapre       && <div className="diff-row"><span className="diff-label">Isapre</span>       <span className="diff-value diff-new">{p.isapre}</span></div>}
                  </div>

                  <div className="approval-actions">
                    <button
                      className="btn-success"
                      onClick={() => handleApproveDataChange(emp.id)}
                      disabled={dcApproving === emp.id || dcRejecting === emp.id}
                    >
                      {dcApproving === emp.id ? 'Aprobando…' : 'Aprobar cambio'}
                    </button>
                    <button
                      className="btn-outline-danger"
                      onClick={() => handleRejectDataChange(emp.id)}
                      disabled={dcApproving === emp.id || dcRejecting === emp.id}
                    >
                      {dcRejecting === emp.id ? 'Rechazando…' : 'Rechazar cambio'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
