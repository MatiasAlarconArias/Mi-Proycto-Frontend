import { useState, useEffect } from 'react';
import { PageHeader, Badge } from '../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Checklist {
  id:         string;
  cargo:      string;
  name:       string;
  is_active:  boolean;
  created_at: string;
  updated_at: string;
}

interface Employee {
  id:       string;
  nombre:   string;
  apellido: string;
  cargo:    string;
  rut:      string;
}

interface Task {
  id:                 string;
  checklist_id:       string;
  order_index:        number;
  title:              string;
  description:        string | null;
  requires_document:  boolean;
  depends_on_task_id: string | null;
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

const API = `${import.meta.env.VITE_API_URL}/api/onboarding`;

// ── Component ─────────────────────────────────────────────────────────────────

export default function Onboarding() {
  const [checklists,   setChecklists]   = useState<Checklist[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [fetchError,   setFetchError]   = useState('');
  const [toggling,     setToggling]     = useState<string | null>(null);

  // Modal: crear checklist
  const [showCreate,   setShowCreate]   = useState(false);
  const [createCargo,  setCreateCargo]  = useState('');
  const [createName,   setCreateName]   = useState('');
  const [createError,  setCreateError]  = useState('');
  const [createSaving, setCreateSaving] = useState(false);

  // Panel: editar tareas
  const [editingCl,    setEditingCl]    = useState<Checklist | null>(null);
  const [tasks,        setTasks]        = useState<Task[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError,   setTasksError]   = useState('');

  // Formulario nueva tarea
  const [taskTitle,    setTaskTitle]    = useState('');
  const [taskDesc,     setTaskDesc]     = useState('');
  const [taskReqDoc,   setTaskReqDoc]   = useState(false);
  const [taskDepends,  setTaskDepends]  = useState('');
  const [taskSaving,   setTaskSaving]   = useState(false);
  const [taskError,    setTaskError]    = useState('');

  // Confirmar eliminar tarea
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [deletingTask,   setDeletingTask]   = useState(false);

  // Modal: asignar checklist a empleado
  const [assignCl,       setAssignCl]       = useState<Checklist | null>(null);
  const [employees,      setEmployees]      = useState<Employee[]>([]);
  const [empLoading,     setEmpLoading]     = useState(false);
  const [assignEmpId,    setAssignEmpId]    = useState('');
  const [assigning,      setAssigning]      = useState(false);
  const [assignError,    setAssignError]    = useState('');
  const [assignOk,       setAssignOk]       = useState('');

  useEffect(() => { fetchChecklists(); }, []);

  // ── API: checklists ────────────────────────────────────────────────────────

  async function fetchChecklists() {
    setLoading(true);
    setFetchError('');
    try {
      const res  = await fetch(`${API}/checklists`, { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar checklists.');
      setChecklists(data.data ?? []);
    } catch (e: unknown) {
      setFetchError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!createCargo.trim() || !createName.trim()) {
      setCreateError('Cargo y nombre son obligatorios.');
      return;
    }
    setCreateSaving(true);
    setCreateError('');
    try {
      const res  = await fetch(`${API}/checklists`, {
        method:  'POST',
        headers: authHeaders(),
        body:    JSON.stringify({ cargo: createCargo.trim(), name: createName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al crear checklist.');
      setChecklists(prev => [...prev, data.data]);
      closeCreate();
    } catch (e: unknown) {
      setCreateError(e instanceof Error ? e.message : 'Error al crear checklist.');
    } finally {
      setCreateSaving(false);
    }
  }

  async function handleToggle(cl: Checklist) {
    setToggling(cl.id);
    try {
      const res  = await fetch(`${API}/checklists/${cl.id}`, {
        method:  'PATCH',
        headers: authHeaders(),
        body:    JSON.stringify({ isActive: !cl.is_active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al actualizar estado.');
      setChecklists(prev => prev.map(c => c.id === cl.id ? data.data : c));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error al actualizar estado.');
    } finally {
      setToggling(null);
    }
  }

  // ── Modal crear: helpers ───────────────────────────────────────────────────

  function openCreate() {
    setCreateCargo('');
    setCreateName('');
    setCreateError('');
    setShowCreate(true);
  }

  function closeCreate() {
    setShowCreate(false);
    setCreateCargo('');
    setCreateName('');
    setCreateError('');
  }

  // ── Panel tareas: API ──────────────────────────────────────────────────────

  async function openTaskPanel(cl: Checklist) {
    setEditingCl(cl);
    setTasks([]);
    setTasksError('');
    setTasksLoading(true);
    resetTaskForm();
    try {
      const res  = await fetch(`${API}/checklists/${cl.id}/tasks`, { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar tareas.');
      setTasks(data.data ?? []);
    } catch (e: unknown) {
      setTasksError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setTasksLoading(false);
    }
  }

  function closeTaskPanel() {
    setEditingCl(null);
    setTasks([]);
    setTasksError('');
    resetTaskForm();
    setDeletingTaskId(null);
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) {
      setTaskError('El título es obligatorio.');
      return;
    }
    setTaskSaving(true);
    setTaskError('');
    try {
      const body: Record<string, unknown> = {
        title:           taskTitle.trim(),
        description:     taskDesc.trim() || null,
        requiresDocument: taskReqDoc,
        orderIndex:      tasks.length,
      };
      if (taskDepends) body.dependsOnTaskId = taskDepends;

      const res  = await fetch(`${API}/checklists/${editingCl!.id}/tasks`, {
        method:  'POST',
        headers: authHeaders(),
        body:    JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al agregar tarea.');
      setTasks(prev => [...prev, data.data]);
      // update task count in checklist list
      setChecklists(prev => prev.map(c =>
        c.id === editingCl!.id ? { ...c } : c
      ));
      resetTaskForm();
    } catch (e: unknown) {
      setTaskError(e instanceof Error ? e.message : 'Error al agregar tarea.');
    } finally {
      setTaskSaving(false);
    }
  }

  async function handleDeleteTask() {
    if (!deletingTaskId || !editingCl) return;
    setDeletingTask(true);
    try {
      const res  = await fetch(
        `${API}/checklists/${editingCl.id}/tasks/${deletingTaskId}`,
        { method: 'DELETE', headers: authHeaders() }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al eliminar tarea.');
      setTasks(prev => prev.filter(t => t.id !== deletingTaskId));
      setDeletingTaskId(null);
    } catch (e: unknown) {
      setTaskError(e instanceof Error ? e.message : 'Error al eliminar tarea.');
      setDeletingTaskId(null);
    } finally {
      setDeletingTask(false);
    }
  }

  function resetTaskForm() {
    setTaskTitle('');
    setTaskDesc('');
    setTaskReqDoc(false);
    setTaskDepends('');
    setTaskError('');
  }

  // ── Asignar checklist a empleado ──────────────────────────────────────────

  async function openAssign(cl: Checklist) {
    setAssignCl(cl);
    setAssignEmpId('');
    setAssignError('');
    setAssignOk('');
    setEmpLoading(true);
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees?status=active`, { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar empleados.');
      setEmployees(data.data ?? []);
    } catch (e: unknown) {
      setAssignError(e instanceof Error ? e.message : 'Error al cargar empleados.');
    } finally {
      setEmpLoading(false);
    }
  }

  function closeAssign() {
    setAssignCl(null);
    setEmployees([]);
    setAssignEmpId('');
    setAssignError('');
    setAssignOk('');
  }

  async function handleAssign() {
    if (!assignCl || !assignEmpId) { setAssignError('Debes seleccionar un empleado.'); return; }
    setAssigning(true);
    setAssignError('');
    setAssignOk('');
    try {
      const res  = await fetch(`${API}/start`, {
        method:  'POST',
        headers: authHeaders(),
        body:    JSON.stringify({ employeeId: assignEmpId, checklistId: assignCl.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al asignar onboarding.');
      const emp = employees.find(e => e.id === assignEmpId);
      setAssignOk(`Onboarding asignado correctamente a ${emp?.nombre ?? ''} ${emp?.apellido ?? ''}.`);
      setAssignEmpId('');
    } catch (e: unknown) {
      setAssignError(e instanceof Error ? e.message : 'Error al asignar.');
    } finally {
      setAssigning(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="section-content">
      <PageHeader
        title="Checklist de Onboarding"
        subtitle="CU-RRHH-07 · Configurar tareas de onboarding por cargo"
        action={<button className="btn-primary" onClick={openCreate}>+ Nuevo checklist</button>}
      />

      {loading ? (
        <p className="loading-state">Cargando checklists…</p>
      ) : fetchError ? (
        <p className="error-state">{fetchError}</p>
      ) : (
        <div className="card-list">
          {checklists.length === 0 && (
            <p style={{ fontSize: '0.83rem', color: 'var(--gray-400)', padding: '2rem 0' }}>
              No hay checklists configurados. Crea el primero con "+ Nuevo checklist".
            </p>
          )}

          {checklists.map(cl => (
            <div key={cl.id} className="checklist-card">
              <div className="checklist-left">
                <span className="checklist-cargo">{cl.cargo}</span>
                <span className="checklist-meta">{cl.name}</span>
              </div>
              <div className="checklist-right">
                <Badge variant={cl.is_active ? 'success' : 'default'}>
                  {cl.is_active ? 'Activo' : 'Inactivo'}
                </Badge>
                <button className="btn-ghost" onClick={() => openTaskPanel(cl)}>
                  Editar tareas
                </button>
                <button className="btn-outline" style={{ fontSize: '0.78rem' }} onClick={() => openAssign(cl)}>
                  Asignar a empleado
                </button>
                <button
                  className="btn-ghost"
                  disabled={toggling === cl.id}
                  onClick={() => handleToggle(cl)}
                >
                  {toggling === cl.id ? '…' : cl.is_active ? 'Desactivar' : 'Activar'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Modal: asignar a empleado ── */}
      {assignCl && (
        <div className="modal-overlay" onClick={closeAssign}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <div>
                <div className="modal-title">Asignar onboarding</div>
                <div className="modal-subtitle">{assignCl.cargo} — {assignCl.name}</div>
              </div>
              <button className="modal-close" onClick={closeAssign}>✕</button>
            </div>

            <div className="modal-body">
              {empLoading ? (
                <p className="loading-state" style={{ padding: '0.5rem 0' }}>Cargando empleados…</p>
              ) : (
                <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                  <div className="form-field">
                    <label>Empleado *</label>
                    <select value={assignEmpId} onChange={e => setAssignEmpId(e.target.value)}>
                      <option value="">— Seleccionar empleado —</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.nombre} {emp.apellido} · {emp.cargo} ({emp.rut})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {assignError && <p className="form-error" style={{ marginTop: 0 }}>{assignError}</p>}
              {assignOk    && <p style={{ fontSize: '0.82rem', color: '#16a34a', background: '#f0fdf4', border: 'none', boxShadow: '0 4px 14px rgba(22, 163, 74, 0.08)', borderRadius: '8px', padding: '0.55rem 0.85rem', marginTop: 0 }}>{assignOk}</p>}

              <div className="modal-footer" style={{ paddingLeft: 0, paddingRight: 0 }}>
                <button className="btn-outline" onClick={closeAssign}>Cerrar</button>
                <button className="btn-primary" onClick={handleAssign} disabled={assigning || empLoading}>
                  {assigning ? 'Asignando…' : 'Asignar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: crear checklist ── */}
      {showCreate && (
        <div className="modal-overlay" onClick={closeCreate}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Nuevo checklist</h3>
              <button className="modal-close" onClick={closeCreate}>✕</button>
            </div>

            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div className="form-field">
                    <label>Cargo <span className="req">*</span></label>
                    <input
                      placeholder="Ej: Desarrollador/a"
                      value={createCargo}
                      onChange={e => setCreateCargo(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label>Nombre del checklist <span className="req">*</span></label>
                    <input
                      placeholder="Ej: Onboarding Tech 2025"
                      value={createName}
                      onChange={e => setCreateName(e.target.value)}
                      required
                    />
                  </div>
                </div>
                {createError && <p className="form-error">{createError}</p>}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-outline" onClick={closeCreate}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={createSaving}>
                  {createSaving ? 'Creando…' : 'Crear checklist'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: editar tareas ── */}
      {editingCl && (
        <div className="modal-overlay" onClick={closeTaskPanel}>
          <div
            className="modal"
            style={{ maxWidth: '680px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Tareas — {editingCl.cargo}</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--gray-400)', marginTop: '2px' }}>
                  {editingCl.name}
                </p>
              </div>
              <button className="modal-close" onClick={closeTaskPanel}>✕</button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

              {/* Lista de tareas existentes */}
              {tasksLoading ? (
                <p className="loading-state" style={{ padding: '0.5rem 0' }}>Cargando tareas…</p>
              ) : tasksError ? (
                <p className="error-state">{tasksError}</p>
              ) : tasks.length === 0 ? (
                <p style={{ fontSize: '0.82rem', color: 'var(--gray-400)' }}>
                  Sin tareas configuradas. Agrega la primera abajo.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {tasks.map((t, i) => {
                    const depTask = tasks.find(x => x.id === t.depends_on_task_id);
                    return (
                      <div
                        key={t.id}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.75rem',
                          padding: '0.65rem 0.85rem',
                          background: 'var(--gray-50)',
                          borderRadius: '8px',
                          border: 'none',
                          boxShadow: 'var(--shadow-xs)',
                        }}
                      >
                        <span style={{
                          minWidth: '1.4rem',
                          height: '1.4rem',
                          borderRadius: '50%',
                          background: 'var(--gray-200)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          color: 'var(--gray-600)',
                          flexShrink: 0,
                          marginTop: '1px',
                        }}>
                          {i + 1}
                        </span>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontSize: '0.84rem', fontWeight: 600, margin: 0, color: 'var(--black)' }}>
                            {t.title}
                          </p>
                          {t.description && (
                            <p style={{ fontSize: '0.76rem', color: 'var(--gray-500)', margin: '2px 0 0' }}>
                              {t.description}
                            </p>
                          )}
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '4px' }}>
                            {t.requires_document && (
                              <Badge variant="warning">Requiere documento</Badge>
                            )}
                            {depTask && (
                              <Badge variant="default">
                                Depende de: {depTask.title}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <button
                          className="btn-ghost btn-ghost-danger"
                          style={{ flexShrink: 0, fontSize: '0.76rem' }}
                          onClick={() => setDeletingTaskId(t.id)}
                        >
                          Eliminar
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Confirmar eliminar tarea */}
              {deletingTaskId && (
                <div style={{
                  padding: '0.85rem 1rem',
                  background: '#fff5f5',
                  border: 'none',
                  boxShadow: '0 4px 14px rgba(185, 28, 28, 0.08)',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                }}>
                  <p style={{ fontSize: '0.82rem', color: 'var(--gray-700)', margin: 0 }}>
                    ¿Eliminar esta tarea? Los empleados que la tenían asignada perderán el registro.
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    <button className="btn-outline" style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }} onClick={() => setDeletingTaskId(null)}>
                      Cancelar
                    </button>
                    <button className="btn-outline-danger" style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }} onClick={handleDeleteTask} disabled={deletingTask}>
                      {deletingTask ? '…' : 'Eliminar'}
                    </button>
                  </div>
                </div>
              )}

              {/* Separador */}
              <hr style={{ border: 'none', borderTop: '1px solid var(--gray-150)', margin: 0 }} />

              {/* Formulario nueva tarea */}
              <form onSubmit={handleAddTask} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--gray-700)', margin: 0 }}>
                  Agregar tarea
                </p>

                <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div className="form-field">
                    <label>Título <span className="req">*</span></label>
                    <input
                      placeholder="Ej: Firmar contrato"
                      value={taskTitle}
                      onChange={e => setTaskTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label>Descripción</label>
                    <input
                      placeholder="Opcional"
                      value={taskDesc}
                      onChange={e => setTaskDesc(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div className="form-field">
                    <label>Depende de</label>
                    <select value={taskDepends} onChange={e => setTaskDepends(e.target.value)}>
                      <option value="">— Ninguna —</option>
                      {tasks.map(t => (
                        <option key={t.id} value={t.id}>{t.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-field" style={{ justifyContent: 'flex-end' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', marginTop: 'auto', paddingBottom: '0.4rem' }}>
                      <input
                        type="checkbox"
                        checked={taskReqDoc}
                        onChange={e => setTaskReqDoc(e.target.checked)}
                        style={{ width: '14px', height: '14px', cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: '0.82rem' }}>Requiere documento adjunto</span>
                    </label>
                  </div>
                </div>

                {taskError && <p className="form-error">{taskError}</p>}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn-primary" disabled={taskSaving}>
                    {taskSaving ? 'Agregando…' : '+ Agregar tarea'}
                  </button>
                </div>
              </form>
            </div>

            <div className="modal-footer">
              <button className="btn-outline" onClick={closeTaskPanel}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
