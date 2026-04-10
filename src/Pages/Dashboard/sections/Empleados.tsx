import { useState, useEffect } from 'react';
import { PageHeader, Badge, EmptyState } from '../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Employee {
  id:            string;
  rut:           string;
  nombre:        string;
  apellido:      string;
  email:         string;
  telefono?:     string;
  cargo:         string;
  departamento?: string;
  fecha_contrato: string;
  vacation_balance: number;
  status:        'active' | 'inactive' | 'on_leave';
}

interface FormData {
  rut:             string;
  nombre:          string;
  apellido:        string;
  email:           string;
  telefono:        string;
  fechaNacimiento: string;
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
}

const EMPTY_FORM: FormData = {
  rut:             '',
  nombre:          '',
  apellido:        '',
  email:           '',
  telefono:        '',
  fechaNacimiento: '',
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
};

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

// ── Component ─────────────────────────────────────────────────────────────────

export default function Empleados() {
  const [employees,   setEmployees]   = useState<Employee[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [fetchError,  setFetchError]  = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [dpto,   setDpto]   = useState('');
  const [status, setStatus] = useState('');

  // Modal
  const [showModal,   setShowModal]   = useState(false);
  const [form,        setForm]        = useState<FormData>(EMPTY_FORM);
  const [formError,   setFormError]   = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // Per-row deactivate
  const [deactivating, setDeactivating] = useState<string | null>(null);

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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);
    try {
      const body: Record<string, unknown> = {
        rut:             form.rut.trim(),
        nombre:          form.nombre.trim(),
        apellido:        form.apellido.trim(),
        email:           form.email.trim(),
        cargo:           form.cargo.trim(),
        fechaContrato:   form.fechaContrato,
        status:          form.status,
        vacationBalance: parseFloat(form.vacationBalance) || 0,
        createUser:      form.createUser,
      };
      if (form.telefono.trim())     body.telefono     = form.telefono.trim();
      if (form.departamento.trim()) body.departamento = form.departamento.trim();
      if (form.managerId.trim())    body.managerId    = form.managerId.trim();
      if (form.banco.trim())        body.banco        = form.banco.trim();
      if (form.tipoCuenta.trim())   body.tipoCuenta   = form.tipoCuenta.trim();
      if (form.numeroCuenta.trim()) body.numeroCuenta = form.numeroCuenta.trim();
      if (form.afp.trim())          body.afp          = form.afp.trim();
      if (form.isapre.trim())       body.isapre       = form.isapre.trim();
      if (form.createUser && form.password) body.password = form.password;

      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees`, {
        method:  'POST',
        headers: authHeaders(),
        body:    JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al crear empleado.');

      setEmployees(prev => [data.data, ...prev]);
      setShowModal(false);
      setForm(EMPTY_FORM);
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Error al crear empleado.');
    } finally {
      setFormLoading(false);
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
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error al dar de baja.');
    } finally {
      setDeactivating(null);
    }
  }

  function openModal() {
    setForm(EMPTY_FORM);
    setFormError('');
    setShowModal(true);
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

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="section-content">
      <PageHeader
        title="Empleados"
        subtitle="CU-RRHH-01 · Gestión de empleados y bajas"
        action={<button className="btn-primary" onClick={openModal}>+ Nuevo empleado</button>}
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
                    <Badge variant={
                      emp.status === 'active'   ? 'success'  :
                      emp.status === 'on_leave' ? 'warning'  : 'default'
                    }>
                      {emp.status === 'active'   ? 'Activo'      :
                       emp.status === 'on_leave' ? 'Con permiso' : 'Inactivo'}
                    </Badge>
                  </td>
                  <td>
                    <div className="row-actions">
                      {emp.status === 'active' && (
                        <button
                          className="btn-ghost btn-ghost-danger"
                          disabled={deactivating === emp.id}
                          onClick={() => handleDeactivate(emp.id)}
                        >
                          {deactivating === emp.id ? 'Procesando…' : 'Dar de baja'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Modal: nuevo empleado ── */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>

            <div className="modal-header">
              <h3 className="modal-title">Nuevo empleado</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <form className="modal-body" onSubmit={handleCreate} noValidate>

              <p className="form-section-label">Datos personales</p>
              <div className="form-grid">
                <div className="form-field">
                  <label>RUT <span className="req">*</span></label>
                  <input
                    placeholder="12.345.678-9"
                    value={form.rut}
                    onChange={e => setForm(f => ({ ...f, rut: e.target.value }))}
                    required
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
                  <label>ID del jefe directo</label>
                  <input
                    placeholder="UUID del manager (opcional)"
                    value={form.managerId}
                    onChange={e => setForm(f => ({ ...f, managerId: e.target.value }))}
                  />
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

              <div className="form-divider" />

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

              {formError && <p className="form-error">{formError}</p>}

              <div className="modal-footer">
                <button type="button" className="btn-outline" onClick={() => setShowModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={formLoading}>
                  {formLoading ? 'Guardando…' : 'Crear empleado'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
