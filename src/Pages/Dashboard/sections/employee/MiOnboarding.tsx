import { useEffect, useState } from 'react';
import { PageHeader, Badge, EmptyState } from '../../../../Components/UI';

interface Employee { id: string; nombre: string; }

interface OnboardingTask {
  id: string;          // employee_onboarding_tasks.id
  task_id: string;     // onboarding_tasks.id — este es el que va en la URL
  title: string;
  description?: string;
  requires_document: boolean;
  order_index: number;
  status: 'pending' | 'completed' | 'blocked';
  completed_at?: string;
  depends_on_task_id?: string;
}

interface Onboarding {
  id: string;
  status: 'pending' | 'in_progress' | 'completed';
  checklist_name: string;
  cargo: string;
  started_at?: string;
  completed_at?: string;
  tasks: OnboardingTask[];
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

const TASK_STATUS_BADGE: Record<OnboardingTask['status'], { label: string; variant: 'success' | 'warning' | 'default' }> = {
  pending:   { label: 'Pendiente',  variant: 'warning' },
  completed: { label: 'Completada', variant: 'success' },
  blocked:   { label: 'Bloqueada',  variant: 'default' },
};

export default function MiOnboarding() {
  const [emp,        setEmp]        = useState<Employee | null>(null);
  const [onboarding, setOnboarding] = useState<Onboarding | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [completing, setCompleting] = useState<string | null>(null);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true); setError('');
    try {
      const empRes  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/me`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const empData = await empRes.json();
      if (!empData.ok) throw new Error(empData.error ?? 'Error cargando perfil.');
      const empObj: Employee = empData.data;
      setEmp(empObj);

      const obRes  = await fetch(`${import.meta.env.VITE_API_URL}/api/onboarding/employee/${empObj.id}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const obData = await obRes.json();
      setOnboarding(obData.data ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally { setLoading(false); }
  }

  async function handleComplete(taskId: string) {
    if (!onboarding || !emp) return;
    setCompleting(taskId);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/onboarding/${onboarding.id}/tasks/${taskId}/complete`,
        {
          method: 'PATCH',
          headers: authHeaders(),
          body: JSON.stringify({}),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al completar tarea.');
      await loadData();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al completar tarea.');
    } finally { setCompleting(null); }
  }

  if (loading) return <div className="section-content"><p className="loading-state">Cargando…</p></div>;
  if (error)   return <div className="section-content"><p className="error-state">{error}</p></div>;

  if (!onboarding) {
    return (
      <div className="section-content">
        <PageHeader title="Mi Onboarding" subtitle="CU-EMP-06 · Proceso de incorporación" />
        <EmptyState message="No tienes un proceso de onboarding activo. Contacta a RRHH." />
      </div>
    );
  }

  const tasks     = onboarding.tasks ?? [];
  const completed = tasks.filter(t => t.status === 'completed').length;
  const total     = tasks.length;
  const pct       = total > 0 ? Math.round((completed / total) * 100) : 0;

  const OB_STATUS_BADGE: Record<Onboarding['status'], { label: string; variant: 'success' | 'warning' | 'default' }> = {
    pending:     { label: 'Pendiente',   variant: 'warning' },
    in_progress: { label: 'En progreso', variant: 'warning' },
    completed:   { label: 'Completado',  variant: 'success' },
  };
  const obSb = OB_STATUS_BADGE[onboarding.status];

  return (
    <div className="section-content">
      <PageHeader
        title="Mi Onboarding"
        subtitle="CU-EMP-06 · Completa cada tarea de tu proceso de incorporación"
      />

      {/* Resumen */}
      <div style={{
        background: '#fff', border: 'none', boxShadow: 'var(--shadow-sm)',
        borderRadius: '14px', padding: '1.25rem', marginBottom: '1.25rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--black)' }}>{onboarding.checklist_name}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--gray-500)', marginTop: '0.2rem' }}>Cargo: {onboarding.cargo}</div>
          </div>
          <Badge variant={obSb.variant}>{obSb.label}</Badge>
        </div>

        {/* Barra de progreso */}
        <div style={{ marginBottom: '0.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--gray-500)' }}>Progreso</span>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--black)' }}>{completed}/{total} tareas ({pct}%)</span>
          </div>
          <div style={{ background: 'var(--gray-200)', borderRadius: '99px', height: '8px', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? '#22c55e' : 'var(--orange)', borderRadius: '99px', transition: 'width 0.3s' }} />
          </div>
        </div>

        {onboarding.started_at && (
          <div style={{ fontSize: '0.73rem', color: 'var(--gray-400)' }}>
            Iniciado: {fmtDate(onboarding.started_at)}
            {onboarding.completed_at && ` · Completado: ${fmtDate(onboarding.completed_at)}`}
          </div>
        )}
      </div>

      {/* Lista de tareas */}
      {tasks.length === 0 ? (
        <EmptyState message="Este checklist no tiene tareas configuradas aún." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {tasks.sort((a, b) => a.order_index - b.order_index).map((task, idx) => {
            const sb          = TASK_STATUS_BADGE[task.status];
            const isCompleted = task.status === 'completed';
            const isBlocked   = task.status === 'blocked';
            const isLoading   = completing === task.task_id;

            return (
              <div key={task.id} style={{
                background: isCompleted ? '#f0fdf4' : '#fff',
                border: 'none',
                boxShadow: isCompleted ? '0 6px 18px rgba(22, 163, 74, 0.08)' : 'var(--shadow-xs)',
                borderRadius: '12px', padding: '1rem 1.25rem',
                opacity: isBlocked ? 0.6 : 1,
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                  {/* Número / check */}
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                    background: isCompleted ? '#22c55e' : 'var(--gray-200)',
                    color: isCompleted ? '#fff' : 'var(--gray-500)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem', fontWeight: 700,
                  }}>
                    {isCompleted ? '✓' : idx + 1}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--black)' }}>{task.title}</span>
                      <Badge variant={sb.variant}>{sb.label}</Badge>
                      {task.requires_document && (
                        <span style={{ fontSize: '0.7rem', background: '#dbeafe', color: '#1e40af', borderRadius: '4px', padding: '0.1rem 0.4rem', fontWeight: 500 }}>
                          Requiere documento
                        </span>
                      )}
                    </div>
                    {task.description && (
                      <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--gray-500)' }}>{task.description}</p>
                    )}
                    {task.completed_at && (
                      <p style={{ margin: '0.35rem 0 0', fontSize: '0.72rem', color: 'var(--gray-400)' }}>
                        Completada el {fmtDate(task.completed_at)}
                      </p>
                    )}
                    {isBlocked && (
                      <p style={{ margin: '0.35rem 0 0', fontSize: '0.72rem', color: 'var(--gray-400)' }}>
                        Completa la tarea anterior primero.
                      </p>
                    )}
                  </div>

                  {!isCompleted && !isBlocked && (
                    <button
                      className="btn-success"
                      style={{ fontSize: '0.78rem', padding: '0.35rem 0.85rem', flexShrink: 0 }}
                      onClick={() => handleComplete(task.task_id)}
                      disabled={isLoading}
                    >
                      {isLoading ? '…' : 'Marcar lista'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
