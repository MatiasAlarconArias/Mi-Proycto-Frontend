import { useState, useEffect } from 'react';
import { PageHeader, Badge, EmptyState } from '../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Employee {
  id:               string;
  rut:              string;
  nombre:           string;
  apellido:         string;
  email:            string;
  telefono?:        string;
  cargo:            string;
  departamento?:    string;
  fecha_contrato:   string;
  manager_id?:      string;
  vacation_balance: number;
  status:           'active' | 'inactive' | 'on_leave';
  banco?:           string;
  tipo_cuenta?:     string;
  numero_cuenta?:   string;
  afp?:             string;
  isapre?:          string;
  created_at?:      string;
  updated_at?:      string;
}

interface FormData {
  rut:             string;
  nombre:          string;
  apellido:        string;
  email:           string;
  telefono:        string;
  cargo:           string;
  departamento:    string;
  fechaContrato:   string;
  managerId:       string;
  vacationBalance: string;
  status:          'active' | 'inactive' | 'on_leave';
  banco:           string;
  tipoCuenta:      string;
  numeroCuenta:    string;
  afp:             string;
  isapre:          string;
  createUser:      boolean;
  password:        string;
  role:            'employee' | 'manager';
}

const EMPTY_FORM: FormData = {
  rut:             '',
  nombre:          '',
  apellido:        '',
  email:           '',
  telefono:        '',
  cargo:           '',
  departamento:    '',
  fechaContrato:   '',
  managerId:       '',
  vacationBalance: '0',
  status:          'active',
  banco:           '',
  tipoCuenta:      '',
  numeroCuenta:    '',
  afp:             '',
  isapre:          '',
  createUser:      true,
  password:        '',
  role:            'employee',
};

function empToForm(emp: Employee): FormData {
  return {
    rut:             emp.rut,
    nombre:          emp.nombre,
    apellido:        emp.apellido,
    email:           emp.email,
    telefono:        emp.telefono        ?? '',
    cargo:           emp.cargo,
    departamento:    emp.departamento    ?? '',
    fechaContrato:   emp.fecha_contrato  ? emp.fecha_contrato.slice(0, 10) : '',
    managerId:       emp.manager_id      ?? '',
    vacationBalance: String(emp.vacation_balance ?? 0),
    status:          emp.status,
    banco:           emp.banco           ?? '',
    tipoCuenta:      emp.tipo_cuenta     ?? '',
    numeroCuenta:    emp.numero_cuenta   ?? '',
    afp:             emp.afp             ?? '',
    isapre:          emp.isapre          ?? '',
    createUser:      false,
    password:        '',
    role:            'employee',
  };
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

function statusLabel(s: Employee['status']) {
  return s === 'active' ? 'Activo' : s === 'on_leave' ? 'Con permiso' : 'Inactivo';
}

function statusVariant(s: Employee['status']): 'success' | 'warning' | 'default' {
  return s === 'active' ? 'success' : s === 'on_leave' ? 'warning' : 'default';
}

function fmtDate(d?: string) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
}

function tipoCuentaLabel(t?: string) {
  const map: Record<string, string> = {
    cuenta_corriente:    'Cuenta corriente',
    cuenta_vista:        'Cuenta vista',
    cuenta_ahorro:       'Cuenta de ahorro',
    chequera_electronica: 'Chequera electrónica',
  };
  return t ? (map[t] ?? t) : '—';
}

// ── Sub-component: info field ─────────────────────────────────────────────────

function InfoField({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="info-field">
      <span className="info-label">{label}</span>
      <span className="info-value">{value ?? '—'}</span>
    </div>
  );
}

// ── Sub-component: form fields ────────────────────────────────────────────────

interface FormFieldsProps {
  form:      FormData;
  setForm:   React.Dispatch<React.SetStateAction<FormData>>;
  isEdit:    boolean;
  employees: Employee[];
  editingId: string;
}

function FormFields({ form, setForm, isEdit, employees, editingId }: FormFieldsProps) {
  const managerOptions = employees.filter(e => e.status === 'active' && e.id !== editingId);
  return (
    <>
      <p className="form-section-label">Datos personales</p>
      <div className="form-grid">
        <div className="form-field">
          <label>RUT <span className="req">*</span></label>
          <input
            placeholder="12.345.678-9"
            value={form.rut}
            onChange={e => setForm(f => ({ ...f, rut: e.target.value }))}
            required
            disabled={isEdit}
          />
        </div>
        <div className="form-field">
          <label>Nombre <span className="req">*</span></label>
          <input
            placeholder="Ana"
            value={form.nombre}
            onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
            required
          />
        </div>
        <div className="form-field">
          <label>Apellido <span className="req">*</span></label>
          <input
            placeholder="García"
            value={form.apellido}
            onChange={e => setForm(f => ({ ...f, apellido: e.target.value }))}
            required
          />
        </div>
        <div className="form-field">
          <label>Email <span className="req">*</span></label>
          <input
            type="email"
            placeholder="ana@empresa.cl"
            value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            required
          />
        </div>
        <div className="form-field">
          <label>Teléfono</label>
          <input
            placeholder="+56 9 1234 5678"
            value={form.telefono}
            onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))}
          />
        </div>
      </div>

      <p className="form-section-label">Datos laborales</p>
      <div className="form-grid">
        <div className="form-field">
          <label>Cargo <span className="req">*</span></label>
          <input
            placeholder="Desarrolladora"
            value={form.cargo}
            onChange={e => setForm(f => ({ ...f, cargo: e.target.value }))}
            required
          />
        </div>
        <div className="form-field">
          <label>Departamento</label>
          <input
            placeholder="TI"
            value={form.departamento}
            onChange={e => setForm(f => ({ ...f, departamento: e.target.value }))}
          />
        </div>
        <div className="form-field">
          <label>Fecha de contrato <span className="req">*</span></label>
          <input
            type="date"
            value={form.fechaContrato}
            onChange={e => setForm(f => ({ ...f, fechaContrato: e.target.value }))}
            required
          />
        </div>
        <div className="form-field">
          <label>Jefe directo</label>
          <select
            value={form.managerId}
            onChange={e => setForm(f => ({ ...f, managerId: e.target.value }))}
          >
            <option value="">— Sin jefe directo —</option>
            {managerOptions.map(e => (
              <option key={e.id} value={e.id}>
                {e.nombre} {e.apellido} · {e.cargo}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label>Días de vacaciones</label>
          <input
            type="number"
            min="0"
            step="0.5"
            placeholder="0"
            value={form.vacationBalance}
            onChange={e => setForm(f => ({ ...f, vacationBalance: e.target.value }))}
          />
        </div>
        <div className="form-field">
          <label>Estado <span className="req">*</span></label>
          <select
            value={form.status}
            onChange={e => setForm(f => ({ ...f, status: e.target.value as FormData['status'] }))}
          >
            <option value="active">Activo</option>
            <option value="inactive">Inactivo</option>
            <option value="on_leave">Con permiso</option>
          </select>
        </div>
      </div>

      <p className="form-section-label">Datos bancarios y previsión</p>
      <div className="form-grid">
        <div className="form-field">
          <label>Banco</label>
          <input
            placeholder="Banco Estado"
            value={form.banco}
            onChange={e => setForm(f => ({ ...f, banco: e.target.value }))}
          />
        </div>
        <div className="form-field">
          <label>Tipo de cuenta</label>
          <select
            value={form.tipoCuenta}
            onChange={e => setForm(f => ({ ...f, tipoCuenta: e.target.value }))}
          >
            <option value="">Seleccionar…</option>
            <option value="cuenta_corriente">Cuenta corriente</option>
            <option value="cuenta_vista">Cuenta vista</option>
            <option value="cuenta_ahorro">Cuenta de ahorro</option>
            <option value="chequera_electronica">Chequera electrónica</option>
          </select>
        </div>
        <div className="form-field">
          <label>Número de cuenta</label>
          <input
            placeholder="00000000"
            value={form.numeroCuenta}
            onChange={e => setForm(f => ({ ...f, numeroCuenta: e.target.value }))}
          />
        </div>
        <div className="form-field">
          <label>AFP</label>
          <input
            placeholder="Capital"
            value={form.afp}
            onChange={e => setForm(f => ({ ...f, afp: e.target.value }))}
          />
        </div>
        <div className="form-field">
          <label>Isapre / Fonasa</label>
          <input
            placeholder="Fonasa"
            value={form.isapre}
            onChange={e => setForm(f => ({ ...f, isapre: e.target.value }))}
          />
        </div>
      </div>
    </>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Empleados() {
  const [employees,   setEmployees]   = useState<Employee[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [fetchError,  setFetchError]  = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [dpto,   setDpto]   = useState('');
  const [status, setStatus] = useState('');

  // Create / Edit modal
  const [modalMode,   setModalMode]   = useState<'create' | 'edit' | null>(null);
  const [editingId,   setEditingId]   = useState<string>('');
  const [form,        setForm]        = useState<FormData>(EMPTY_FORM);
  const [formError,   setFormError]   = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // View modal
  const [viewEmp, setViewEmp] = useState<Employee | null>(null);

  // Per-row deactivate / delete
  const [deactivating, setDeactivating] = useState<string | null>(null);
  const [deleting,     setDeleting]     = useState<string | null>(null);

  useEffect(() => { fetchEmployees(); }, []);

  // ── API calls ───────────────────────────────────────────────────────────────

  async function fetchEmployees() {
    setLoading(true);
    setFetchError('');
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/employees`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar empleados.');
      setEmployees(data.data ?? []);
    } catch (e: unknown) {
      setFetchError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  function buildBody() {
    const body: Record<string, unknown> = {
      rut:             form.rut.trim(),
      nombre:          form.nombre.trim(),
      apellido:        form.apellido.trim(),
      email:           form.email.trim(),
      cargo:           form.cargo.trim(),
      fechaContrato:   form.fechaContrato,
      status:          form.status,
      vacationBalance: parseFloat(form.vacationBalance) || 0,
    };
    if (form.telefono.trim())     body.telefono     = form.telefono.trim();
    if (form.departamento.trim()) body.departamento = form.departamento.trim();
    if (form.managerId.trim())    body.managerId    = form.managerId.trim();
    if (form.banco.trim())        body.banco        = form.banco.trim();
    if (form.tipoCuenta.trim())   body.tipoCuenta   = form.tipoCuenta.trim();
    if (form.numeroCuenta.trim()) body.numeroCuenta = form.numeroCuenta.trim();
    if (form.afp.trim())          body.afp          = form.afp.trim();
    if (form.isapre.trim())       body.isapre       = form.isapre.trim();
    return body;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);
    try {
      const body: Record<string, unknown> = { ...buildBody(), createUser: form.createUser, role: form.role };
      if (form.createUser && form.password) body.password = form.password;

      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees`, {
        method:  'POST',
        headers: authHeaders(),
        body:    JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al crear empleado.');

      setEmployees(prev => [data.data, ...prev]);
      setModalMode(null);
      setForm(EMPTY_FORM);
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Error al crear empleado.');
    } finally {
      setFormLoading(false);
    }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/${editingId}`, {
        method:  'PATCH',
        headers: authHeaders(),
        body:    JSON.stringify(buildBody()),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al actualizar empleado.');

      const updated: Employee = data.data;
      setEmployees(prev => prev.map(emp => emp.id === editingId ? updated : emp));
      if (viewEmp?.id === editingId) setViewEmp(updated);
      setModalMode(null);
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Error al actualizar empleado.');
    } finally {
      setFormLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('¿Eliminar este empleado de forma permanente? Esta acción no puede deshacerse.')) return;
    setDeleting(id);
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees/${id}`, {
        method:  'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) {
        const text = await res.text();
        let msg = 'Error al eliminar empleado.';
        try { msg = JSON.parse(text).error ?? msg; } catch { /* respuesta no es JSON */ }
        throw new Error(msg);
      }
      setEmployees(prev => prev.filter(emp => emp.id !== id));
      if (viewEmp?.id === id) setViewEmp(null);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error al eliminar empleado.');
    } finally {
      setDeleting(null);
    }
  }

  async function handleDeactivate(id: string) {
    if (!window.confirm('¿Confirmas la baja de este empleado? Esta acción no puede deshacerse.')) return;
    setDeactivating(id);
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/employees/${id}/deactivate`,
        { method: 'PATCH', headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al dar de baja.');
      setEmployees(prev => prev.map(emp => emp.id === id ? { ...emp, status: 'inactive' } : emp));
      if (viewEmp?.id === id) setViewEmp(v => v ? { ...v, status: 'inactive' } : v);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error al dar de baja.');
    } finally {
      setDeactivating(null);
    }
  }

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError('');
    setEditingId('');
    setModalMode('create');
  }

  function openEdit(emp: Employee) {
    setForm(empToForm(emp));
    setFormError('');
    setEditingId(emp.id);
    setModalMode('edit');
  }

  function closeModal() {
    setModalMode(null);
    setFormError('');
  }

  // ── Client-side filters ─────────────────────────────────────────────────────

  const filtered = employees.filter(emp => {
    const q = search.toLowerCase();
    return (
      (!search || `${emp.nombre} ${emp.apellido}`.toLowerCase().includes(q) || emp.rut.includes(q)) &&
      (!dpto   || emp.departamento === dpto) &&
      (!status || emp.status === status)
    );
  });

  const dptos = [...new Set(employees.map(e => e.departamento).filter(Boolean))] as string[];

  const isEdit = modalMode === 'edit';

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="section-content">
      <PageHeader
        title="Empleados"
        subtitle="CU-RRHH-01 · Gestión de empleados y bajas"
        action={<button className="btn-primary" onClick={openCreate}>+ Nuevo empleado</button>}
      />

      <div className="filter-bar">
        <input
          className="search-input"
          placeholder="Buscar por nombre, apellido o RUT…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="filter-select" value={dpto} onChange={e => setDpto(e.target.value)}>
          <option value="">Todos los departamentos</option>
          {dptos.map(d => <option key={d}>{d}</option>)}
        </select>
        <select className="filter-select" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">Todos los estados</option>
          <option value="active">Activo</option>
          <option value="inactive">Inactivo</option>
          <option value="on_leave">Con permiso</option>
        </select>
        <button className="btn-outline" onClick={fetchEmployees}>Actualizar</button>
      </div>

      {loading ? (
        <p className="loading-state">Cargando empleados…</p>
      ) : fetchError ? (
        <p className="error-state">{fetchError}</p>
      ) : filtered.length === 0 ? (
        <EmptyState message={
          employees.length === 0
            ? 'No hay empleados registrados aún.'
            : 'No se encontraron empleados con ese criterio.'
        } />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>RUT</th>
                <th>Nombre</th>
                <th>Cargo</th>
                <th>Departamento</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(emp => (
                <tr key={emp.id}>
                  <td className="mono">{emp.rut}</td>
                  <td className="bold">{emp.nombre} {emp.apellido}</td>
                  <td>{emp.cargo}</td>
                  <td>{emp.departamento ?? '—'}</td>
                  <td>
                    <Badge variant={statusVariant(emp.status)}>
                      {statusLabel(emp.status)}
                    </Badge>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="btn-ghost"
                        onClick={() => setViewEmp(emp)}
                      >
                        Ver
                      </button>
                      <button
                        className="btn-ghost"
                        onClick={() => openEdit(emp)}
                      >
                        Editar
                      </button>
                      {emp.status === 'active' && (
                        <button
                          className="btn-ghost btn-ghost-danger"
                          disabled={deactivating === emp.id}
                          onClick={() => handleDeactivate(emp.id)}
                        >
                          {deactivating === emp.id ? 'Procesando…' : 'Dar de baja'}
                        </button>
                      )}
                      <button
                        className="btn-ghost btn-ghost-danger"
                        disabled={deleting === emp.id}
                        onClick={() => handleDelete(emp.id)}
                      >
                        {deleting === emp.id ? 'Eliminando…' : 'Eliminar'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Modal: ver empleado ── */}
      {viewEmp && (
        <div className="modal-overlay" onClick={() => setViewEmp(null)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>

            <div className="modal-header">
              <div>
                <h3 className="modal-title">{viewEmp.nombre} {viewEmp.apellido}</h3>
                <p className="modal-subtitle">{viewEmp.cargo}{viewEmp.departamento ? ` · ${viewEmp.departamento}` : ''}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Badge variant={statusVariant(viewEmp.status)}>{statusLabel(viewEmp.status)}</Badge>
                <button className="modal-close" onClick={() => setViewEmp(null)}>✕</button>
              </div>
            </div>

            <div className="modal-body">
              <p className="form-section-label">Datos personales</p>
              <div className="info-grid">
                <InfoField label="RUT"      value={viewEmp.rut} />
                <InfoField label="Email"    value={viewEmp.email} />
                <InfoField label="Teléfono" value={viewEmp.telefono} />
              </div>

              <p className="form-section-label">Datos laborales</p>
              <div className="info-grid">
                <InfoField label="Cargo"           value={viewEmp.cargo} />
                <InfoField label="Departamento"    value={viewEmp.departamento} />
                <InfoField label="Fecha contrato"  value={fmtDate(viewEmp.fecha_contrato)} />
                <InfoField label="Jefe directo"    value={viewEmp.manager_id} />
                <InfoField label="Días vacaciones" value={viewEmp.vacation_balance} />
              </div>

              <p className="form-section-label">Datos bancarios y previsión</p>
              <div className="info-grid">
                <InfoField label="Banco"           value={viewEmp.banco} />
                <InfoField label="Tipo de cuenta"  value={tipoCuentaLabel(viewEmp.tipo_cuenta)} />
                <InfoField label="N° de cuenta"    value={viewEmp.numero_cuenta} />
                <InfoField label="AFP"             value={viewEmp.afp} />
                <InfoField label="Isapre / Fonasa" value={viewEmp.isapre} />
              </div>

              {(viewEmp.created_at || viewEmp.updated_at) && (
                <div className="info-timestamps">
                  {viewEmp.created_at && <span>Creado: {fmtDate(viewEmp.created_at)}</span>}
                  {viewEmp.updated_at && <span>Actualizado: {fmtDate(viewEmp.updated_at)}</span>}
                </div>
              )}

              <div className="modal-footer">
                <button className="btn-outline" onClick={() => setViewEmp(null)}>Cerrar</button>
                <button className="btn-primary" onClick={() => { openEdit(viewEmp); setViewEmp(null); }}>
                  Editar
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ── Modal: crear / editar empleado ── */}
      {modalMode !== null && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>

            <div className="modal-header">
              <h3 className="modal-title">{isEdit ? 'Editar empleado' : 'Nuevo empleado'}</h3>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>

            <form className="modal-body" onSubmit={isEdit ? handleEdit : handleCreate} noValidate>

              <FormFields form={form} setForm={setForm} isEdit={isEdit} employees={employees} editingId={editingId} />

              {!isEdit && (
                <>
                  <div className="form-divider" />
                  <div className="form-field" style={{ marginBottom: '0.75rem' }}>
                    <label>Rol en el portal</label>
                    <select
                      value={form.role}
                      onChange={e => setForm(f => ({ ...f, role: e.target.value as FormData['role'] }))}
                    >
                      <option value="employee">Empleado</option>
                      <option value="manager">Manager (jefe de equipo)</option>
                    </select>
                  </div>
                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={form.createUser}
                      onChange={e => setForm(f => ({ ...f, createUser: e.target.checked }))}
                    />
                    <span className="custom-check-sm" />
                    <span className="toggle-label">Crear acceso al portal para este empleado</span>
                  </label>
                  {form.createUser && (
                    <div className="form-field" style={{ marginTop: '0.75rem' }}>
                      <label>Contraseña inicial</label>
                      <input
                        type="password"
                        placeholder="Mínimo 8 caracteres"
                        value={form.password}
                        onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      />
                    </div>
                  )}
                </>
              )}

              {formError && <p className="form-error">{formError}</p>}

              <div className="modal-footer">
                <button type="button" className="btn-outline" onClick={closeModal}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={formLoading}>
                  {formLoading ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear empleado'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}