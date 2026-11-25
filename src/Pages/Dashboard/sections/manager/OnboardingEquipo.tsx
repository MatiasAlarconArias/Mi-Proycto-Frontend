import { useEffect, useState } from 'react';
import { PageHeader, EmptyState } from '../../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface OnboardingTask {
  id:          string;
  title:       string;
  description: string;
  required:    boolean;
  completed:   boolean;
  completed_at?: string;
}

interface EmployeeOnboarding {
  onboarding_id:    string;
  employee_id:      string;
  employee_name:    string;
  employee_cargo:   string;
  checklist_name:   string;
  started_at:       string;
  completed_at?:    string;
  total_tasks:      number;
  completed_tasks:  number;
  tasks:            OnboardingTask[];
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

function progressColor(pct: number): string {
  if (pct >= 100) return '#16a34a';
  if (pct >= 60)  return '#f26322';
  return '#d97706';
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function OnboardingEquipo() {
  const [onboardings, setOnboardings] = useState<EmployeeOnboarding[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [expanded,    setExpanded]    = useState<string | null>(null);
  const [reminded,    setReminded]    = useState<Set<string>>(new Set());
  const [reminding,   setReminding]   = useState<string | null>(null);

  useEffect(() => { loadOnboardings(); }, []);

  async function loadOnboardings() {
    setLoading(true);
    setError('');
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/onboarding/active`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar onboardings.');
      setOnboardings(data.data ?? []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReminder(empId: string) {
    setReminding(empId);
    try {
      await fetch(
        `${import.meta.env.VITE_API_URL}/api/onboarding/employee/${empId}/remind`,
        { method: 'POST', headers: authHeaders() }
      );
      setReminded(prev => new Set(prev).add(empId));
    } catch {
      // Fallo silencioso — el recordatorio es best-effort
    } finally {
      setReminding(null);
    }
  }

  function toggle(id: string) {
    setExpanded(prev => prev === id ? null : id);
  }

  // ── Agrupación ────────────────────────────────────────────────────────────

  const inProgress = onboardings.filter(o => !o.completed_at);
  const completed  = onboardings.filter(o =>  o.completed_at);

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="section-content">
      <PageHeader
        title="Onboarding del equipo"
        subtitle="CU-JEF-04 · Seguimiento de incorporación de nuevos integrantes"
        action={
          <button className="btn-outline" onClick={loadOnboardings}>Actualizar</button>
        }
      />

      {loading ? (
        <p className="loading-state">Cargando onboardings…</p>
      ) : error ? (
        <p className="error-state">{error}</p>
      ) : onboardings.length === 0 ? (
        <EmptyState message="No hay empleados en proceso de onboarding en tu equipo." />
      ) : (
        <>
          {/* Resumen estadístico */}
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
            <StatCard label="En proceso"     value={inProgress.length} color="var(--orange)" />
            <StatCard label="Completados"    value={completed.length}  color="#16a34a"       />
            <StatCard label="Total empleados" value={onboardings.length} color="#4f6ef7"     />
          </div>

          {/* ── En proceso ── */}
          {inProgress.length > 0 && (
            <section style={{ marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--black)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.85rem' }}>
                En proceso · {inProgress.length}
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {inProgress.map(o => {
                  const pct  = o.total_tasks > 0 ? Math.round((o.completed_tasks / o.total_tasks) * 100) : 0;
                  const open = expanded === o.onboarding_id;
                  const pendingRequired = o.tasks.filter(t => !t.completed && t.required);

                  return (
                    <div key={o.onboarding_id} style={{
                      background: '#fff',
                      border: 'none',
                      boxShadow: 'var(--shadow-sm)',
                      borderRadius: '14px',
                      overflow: 'hidden',
                    }}>
                      {/* Cabecera de la card */}
                      <div
                        style={{
                          padding: '1rem 1.1rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '1rem',
                          flexWrap: 'wrap',
                        }}
                        onClick={() => toggle(o.onboarding_id)}
                      >
                        {/* Avatar inicial */}
                        <div style={{
                          width: 38, height: 38, borderRadius: '50%',
                          background: 'var(--orange)', color: '#fff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '1rem', fontWeight: 700, flexShrink: 0,
                        }}>
                          {o.employee_name[0]?.toUpperCase()}
                        </div>

                        {/* Info empleado */}
                        <div style={{ flex: 1, minWidth: 140 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--black)' }}>{o.employee_name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>
                            {o.employee_cargo} · Checklist: {o.checklist_name}
                          </div>
                        </div>

                        {/* Barra de progreso */}
                        <div style={{ flex: 2, minWidth: 180 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                            <span style={{ fontSize: '0.72rem', color: 'var(--gray-500)' }}>
                              {o.completed_tasks} / {o.total_tasks} tareas
                            </span>
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: progressColor(pct) }}>
                              {pct}%
                            </span>
                          </div>
                          <div style={{ height: 8, background: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden' }}>
                            <div style={{
                              width: `${pct}%`, height: '100%',
                              background: progressColor(pct),
                              borderRadius: 4,
                              transition: 'width 0.4s',
                            }} />
                          </div>
                          {pendingRequired.length > 0 && (
                            <div style={{ fontSize: '0.68rem', color: '#d97706', marginTop: '0.25rem' }}>
                              {pendingRequired.length} tarea{pendingRequired.length !== 1 ? 's' : ''} obligatoria{pendingRequired.length !== 1 ? 's' : ''} pendiente{pendingRequired.length !== 1 ? 's' : ''}
                            </div>
                          )}
                        </div>

                        {/* Acciones */}
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexShrink: 0 }}>
                          <button
                            className={reminded.has(o.employee_id) ? 'btn-outline' : 'btn-outline'}
                            style={{
                              fontSize: '0.75rem', padding: '0.3rem 0.65rem',
                              color: reminded.has(o.employee_id) ? '#16a34a' : undefined,
                              borderColor: reminded.has(o.employee_id) ? '#16a34a' : undefined,
                            }}
                            onClick={e => { e.stopPropagation(); handleReminder(o.employee_id); }}
                            disabled={reminding === o.employee_id || reminded.has(o.employee_id)}
                          >
                            {reminding === o.employee_id
                              ? 'Enviando…'
                              : reminded.has(o.employee_id)
                              ? 'Recordatorio enviado'
                              : 'Enviar recordatorio'
                            }
                          </button>
                          <span style={{ fontSize: '0.8rem', color: 'var(--gray-400)', transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}>
                            ›
                          </span>
                        </div>
                      </div>

                      {/* Detalle de tareas */}
                      {open && (
                        <div style={{ borderTop: '1px solid var(--gray-100)', padding: '0.85rem 1.1rem' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)', marginBottom: '0.65rem' }}>
                            Inicio: {fmtDate(o.started_at)}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                            {o.tasks.map(task => (
                              <div key={task.id} style={{
                                display: 'flex', alignItems: 'flex-start', gap: '0.7rem',
                                padding: '0.55rem 0.75rem',
                                background: task.completed ? '#f0fdf4' : '#fafafa',
                                borderRadius: '7px',
                                border: 'none',
                                boxShadow: task.completed ? '0 4px 14px rgba(22, 163, 74, 0.08)' : 'var(--shadow-xs)',
                              }}>
                                <div style={{
                                  width: 18, height: 18, borderRadius: '50%', flexShrink: 0, marginTop: '0.05rem',
                                  background: task.completed ? '#16a34a' : 'var(--gray-100)',
                                  border: `2px solid ${task.completed ? '#16a34a' : 'var(--gray-200)'}`,
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                }}>
                                  {task.completed && (
                                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                      <path d="M2 5l2.5 2.5 3.5-4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                  )}
                                </div>
                                <div style={{ flex: 1 }}>
                                  <div style={{
                                    fontSize: '0.82rem',
                                    fontWeight: 500,
                                    color: task.completed ? '#15803d' : 'var(--black)',
                                    textDecoration: task.completed ? 'line-through' : 'none',
                                    display: 'flex', gap: '0.4rem', alignItems: 'center',
                                  }}>
                                    {task.title}
                                    {task.required && !task.completed && (
                                      <span style={{ fontSize: '0.62rem', background: '#fef3c7', color: '#d97706', borderRadius: '3px', padding: '0.05rem 0.35rem', fontWeight: 700 }}>
                                        Obligatoria
                                      </span>
                                    )}
                                  </div>
                                  {task.description && (
                                    <div style={{ fontSize: '0.72rem', color: 'var(--gray-400)', marginTop: '0.15rem' }}>
                                      {task.description}
                                    </div>
                                  )}
                                  {task.completed && task.completed_at && (
                                    <div style={{ fontSize: '0.68rem', color: '#16a34a', marginTop: '0.15rem' }}>
                                      Completado {fmtDate(task.completed_at)}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ── Completados ── */}
          {completed.length > 0 && (
            <section>
              <h2 style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.85rem' }}>
                Completados · {completed.length}
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {completed.map(o => (
                  <div key={o.onboarding_id} style={{
                    background: '#f0fdf4',
                    border: 'none',
                    boxShadow: '0 8px 22px rgba(22, 163, 74, 0.09)',
                    borderRadius: '12px',
                    padding: '0.85rem 1.1rem',
                    display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap',
                  }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%',
                      background: '#16a34a', color: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.9rem', fontWeight: 700, flexShrink: 0,
                    }}>
                      {o.employee_name[0]?.toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#15803d' }}>{o.employee_name}</div>
                      <div style={{ fontSize: '0.73rem', color: '#16a34a' }}>
                        {o.employee_cargo} · {o.total_tasks} tareas completadas
                      </div>
                    </div>
                    {o.completed_at && (
                      <div style={{ fontSize: '0.73rem', color: '#16a34a' }}>
                        Finalizado {fmtDate(o.completed_at)}
                      </div>
                    )}
                    <div style={{ fontSize: '0.8rem', color: '#16a34a', fontWeight: 700 }}>100% ✓</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

// ── Subcomponente estadístico ──────────────────────────────────────────────────

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{
      background: '#fff',
      border: 'none',
      boxShadow: 'var(--shadow-sm)',
      borderRadius: '14px',
      padding: '0.9rem 1.4rem',
      minWidth: 130,
      flex: '1 1 130px',
    }}>
      <div style={{ fontSize: '1.6rem', fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', marginTop: '0.15rem' }}>{label}</div>
    </div>
  );
}
