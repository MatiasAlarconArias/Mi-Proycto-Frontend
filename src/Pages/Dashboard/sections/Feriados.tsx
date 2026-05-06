import { useCallback, useEffect, useState } from 'react';
import { PageHeader, Badge, EmptyState } from '../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Holiday {
  id:         string;
  date:       string;
  name:       string;
  type:       'national' | 'company';
  company_id: string | null;
}

interface FormData {
  date: string;
  name: string;
}

const EMPTY_FORM: FormData = { date: '', name: '' };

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

const API = `${import.meta.env.VITE_API_URL}/api/holidays`;

// ── Component ─────────────────────────────────────────────────────────────────

export default function Feriados() {
  const currentYear = new Date().getFullYear();

  const [holidays, setHolidays]     = useState<Holiday[]>([]);
  const [year, setYear]             = useState(currentYear);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');

  // Modal state
  const [showModal, setShowModal]   = useState(false);
  const [editingId, setEditingId]   = useState<string | null>(null);
  const [form, setForm]             = useState<FormData>(EMPTY_FORM);
  const [formError, setFormError]   = useState('');
  const [saving, setSaving]         = useState(false);

  // Delete confirm state
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleting, setDeleting]     = useState(false);

  // ── Data fetching ──────────────────────────────────────────────────────────

  const fetchHolidays = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}?year=${year}`, { headers: authHeaders() });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Error al cargar feriados.');
      setHolidays(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { void fetchHolidays(); }, [fetchHolidays]);

  // ── Modal helpers ──────────────────────────────────────────────────────────

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (h: Holiday) => {
    setEditingId(h.id);
    setForm({ date: h.date.slice(0, 10), name: h.name });
    setFormError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
  };

  // ── Submit (create / edit) ─────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.date || !form.name.trim()) {
      setFormError('Fecha y nombre son obligatorios.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const url    = editingId ? `${API}/${editingId}` : API;
      const method = editingId ? 'PUT' : 'POST';
      const res    = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify({ date: form.date, name: form.name.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Error al guardar feriado.');
      closeModal();
      await fetchHolidays();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ─────────────────────────────────────────────────────────────────

  const handleDelete = async () => {
    if (!deletingId) return;
    setDeleting(true);
    try {
      const res  = await fetch(`${API}/${deletingId}`, { method: 'DELETE', headers: authHeaders() });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Error al eliminar feriado.');
      setDeletingId(null);
      await fetchHolidays();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
      setDeletingId(null);
    } finally {
      setDeleting(false);
    }
  };

  // ── Year options ───────────────────────────────────────────────────────────

  const yearOptions = [currentYear - 1, currentYear, currentYear + 1];

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="section-content">
      <PageHeader
        title="Feriados y Calendario Laboral"
        subtitle="CU-RRHH-03 · Feriados nacionales y propios de la empresa"
        action={
          <button className="btn-primary" onClick={openCreate}>
            + Agregar feriado
          </button>
        }
      />

      {/* Year filter */}
      <div className="filter-bar">
        <select
          className="filter-select"
          value={year}
          onChange={e => setYear(Number(e.target.value))}
        >
          {yearOptions.map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* States */}
      {loading && <p className="loading-state">Cargando feriados...</p>}
      {error   && <p className="error-state">{error}</p>}

      {/* Table */}
      {!loading && !error && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {holidays.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <EmptyState message="No hay feriados registrados para este año." />
                  </td>
                </tr>
              ) : (
                holidays.map(h => (
                  <tr key={h.id}>
                    <td className="mono">{h.date.slice(0, 10)}</td>
                    <td className="bold">{h.name}</td>
                    <td>
                      <Badge variant={h.type === 'national' ? 'default' : 'warning'}>
                        {h.type === 'national' ? 'Nacional' : 'Empresa'}
                      </Badge>
                    </td>
                    <td>
                      <div className="row-actions">
                        {h.type === 'company' ? (
                          <>
                            <button
                              className="btn-ghost"
                              onClick={() => openEdit(h)}
                            >
                              Editar
                            </button>
                            <button
                              className="btn-ghost btn-ghost-danger"
                              onClick={() => setDeletingId(h.id)}
                            >
                              Eliminar
                            </button>
                          </>
                        ) : (
                          <span className="table-hint">Pre-cargado</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Modal crear / editar ── */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">
                {editingId ? 'Editar feriado' : 'Agregar feriado'}
              </span>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div className="form-field">
                    <label>Fecha <span className="req">*</span></label>
                    <input
                      type="date"
                      value={form.date}
                      onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label>Nombre <span className="req">*</span></label>
                    <input
                      type="text"
                      placeholder="Ej: Aniversario empresa"
                      value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                {formError && <p className="form-error">{formError}</p>}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-outline" onClick={closeModal}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Agregar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal confirmar eliminar ── */}
      {deletingId && (
        <div className="modal-overlay" onClick={() => setDeletingId(null)}>
          <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Confirmar eliminación</span>
              <button className="modal-close" onClick={() => setDeletingId(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '0.85rem', color: 'var(--gray-600)' }}>
                ¿Estás seguro de que deseas eliminar este feriado? Esta acción no se puede deshacer.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn-outline" onClick={() => setDeletingId(null)}>
                Cancelar
              </button>
              <button className="btn-outline-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
