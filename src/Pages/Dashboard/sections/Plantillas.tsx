import { useState, useEffect } from 'react';
import { PageHeader, Badge } from '../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Template {
  id:           string;
  company_id:   string | null;
  type:         string;
  name:         string;
  html_content: string;
  is_active:    boolean;
  updated_at:   string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<string, string> = {
  antiguedad:              'Certificado de Antigüedad',
  renta:                   'Certificado de Renta',
  vacaciones_disponibles:  'Certificado de Vacaciones Disponibles',
};

// Datos de muestra para la vista previa
const PREVIEW_SAMPLE: Record<string, string> = {
  rut:              '12.345.678-9',
  nombre:           'Ana',
  apellido:         'García',
  cargo:            'Desarrolladora Senior',
  fecha_contrato:   '01/03/2022',
  vacation_balance: '15',
  razon_social:     'Empresa Ejemplo S.A.',
  fecha_emision:    new Date().toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' }),
};

const PLACEHOLDER_HINT = `Variables disponibles:
{{nombre}}  {{apellido}}  {{rut}}  {{cargo}}
{{fecha_contrato}}  {{vacation_balance}}
{{razon_social}}  {{fecha_emision}}`;

const DEFAULT_HTML = `<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: Arial, sans-serif; padding: 40px; color: #111; }
    h1   { font-size: 22px; margin-bottom: 4px; }
    p    { font-size: 14px; line-height: 1.6; }
    .company { color: #555; font-size: 13px; margin-bottom: 32px; }
    .firma   { margin-top: 60px; border-top: 1px solid #ccc; padding-top: 12px; font-size: 12px; color: #777; }
  </style>
</head>
<body>
  <h1>{{razon_social}}</h1>
  <p class="company">Área de Recursos Humanos</p>

  <p>Por medio del presente documento, se certifica que <strong>{{nombre}} {{apellido}}</strong>,
  RUT <strong>{{rut}}</strong>, desempeña el cargo de <strong>{{cargo}}</strong>
  desde el <strong>{{fecha_contrato}}</strong>.</p>

  <p>Se extiende el presente certificado a solicitud del interesado, en Santiago de Chile,
  a {{fecha_emision}}.</p>

  <div class="firma">Recursos Humanos · {{razon_social}}</div>
</body>
</html>`;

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

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
}

function renderPreview(html: string) {
  return html.replace(/\{\{(\w+)\}\}/g, (_, key) => PREVIEW_SAMPLE[key] ?? `{{${key}}}`);
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Plantillas() {
  const [templates,   setTemplates]   = useState<Template[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [fetchError,  setFetchError]  = useState('');

  // Modal crear/editar
  const [modalMode,   setModalMode]   = useState<'create' | 'edit' | null>(null);
  const [editingTpl,  setEditingTpl]  = useState<Template | null>(null);
  const [formName,    setFormName]    = useState('');
  const [formType,    setFormType]    = useState('antiguedad');
  const [formHtml,    setFormHtml]    = useState(DEFAULT_HTML);
  const [formError,   setFormError]   = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // Modal vista previa
  const [previewTpl, setPreviewTpl] = useState<Template | null>(null);

  // Toggle activo/inactivo
  const [toggling, setToggling] = useState<string | null>(null);

  useEffect(() => { fetchTemplates(); }, []);

  // ── API ────────────────────────────────────────────────────────────────────

  async function fetchTemplates() {
    setLoading(true);
    setFetchError('');
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/certificates/templates`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar plantillas.');
      setTemplates(data.data ?? []);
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
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/certificates/templates`, {
        method:  'POST',
        headers: authHeaders(),
        body:    JSON.stringify({ type: formType, name: formName.trim(), htmlContent: formHtml }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al crear plantilla.');
      setTemplates(prev => [...prev, data.data]);
      closeModal();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Error al crear plantilla.');
    } finally {
      setFormLoading(false);
    }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTpl) return;
    setFormError('');
    setFormLoading(true);
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/certificates/templates/${editingTpl.id}`,
        {
          method:  'PATCH',
          headers: authHeaders(),
          body:    JSON.stringify({ name: formName.trim(), htmlContent: formHtml }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al guardar cambios.');
      setTemplates(prev => prev.map(t => t.id === editingTpl.id ? data.data : t));
      closeModal();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Error al guardar cambios.');
    } finally {
      setFormLoading(false);
    }
  }

  async function handleToggleActive(tpl: Template) {
    setToggling(tpl.id);
    try {
      const res  = await fetch(
        `${import.meta.env.VITE_API_URL}/api/certificates/templates/${tpl.id}`,
        {
          method:  'PATCH',
          headers: authHeaders(),
          body:    JSON.stringify({ isActive: !tpl.is_active }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al actualizar estado.');
      setTemplates(prev => prev.map(t => t.id === tpl.id ? data.data : t));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error al actualizar estado.');
    } finally {
      setToggling(null);
    }
  }

  // ── Helpers modales ────────────────────────────────────────────────────────

  function openCreate() {
    setFormName('');
    setFormType('antiguedad');
    setFormHtml(DEFAULT_HTML);
    setFormError('');
    setEditingTpl(null);
    setModalMode('create');
  }

  function openEdit(tpl: Template) {
    setFormName(tpl.name);
    setFormType(tpl.type);
    setFormHtml(tpl.html_content);
    setFormError('');
    setEditingTpl(tpl);
    setModalMode('edit');
  }

  function closeModal() {
    setModalMode(null);
    setEditingTpl(null);
    setFormError('');
  }

  const isSystemTemplate = (tpl: Template) => tpl.company_id === null;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="section-content">
      <PageHeader
        title="Plantillas de Certificados"
        subtitle="CU-RRHH-05 · Administrar plantillas HTML para generación de PDF"
        action={<button className="btn-primary" onClick={openCreate}>+ Nueva plantilla</button>}
      />

      {loading ? (
        <p className="loading-state">Cargando plantillas…</p>
      ) : fetchError ? (
        <p className="error-state">{fetchError}</p>
      ) : (
        <div className="card-list">
          {templates.map(tpl => (
            <div key={tpl.id} className="template-card">
              <div className="template-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>

              <div className="template-info">
                <span className="template-name">{tpl.name}</span>
                <span className="template-meta">
                  {TYPE_LABELS[tpl.type] ?? tpl.type}
                  {isSystemTemplate(tpl) && ' · Plantilla del sistema'}
                  {' · Editada el '}{fmtDate(tpl.updated_at)}
                </span>
              </div>

              <Badge variant={tpl.is_active ? 'success' : 'default'}>
                {tpl.is_active ? 'Activa' : 'Inactiva'}
              </Badge>

              <div className="row-actions">
                {!isSystemTemplate(tpl) && (
                  <>
                    <button
                      className="btn-ghost"
                      onClick={() => openEdit(tpl)}
                    >
                      Editar
                    </button>
                    <button
                      className="btn-ghost"
                      disabled={toggling === tpl.id}
                      onClick={() => handleToggleActive(tpl)}
                    >
                      {toggling === tpl.id
                        ? '…'
                        : tpl.is_active ? 'Desactivar' : 'Activar'}
                    </button>
                  </>
                )}
                <button
                  className="btn-ghost"
                  onClick={() => setPreviewTpl(tpl)}
                >
                  Vista previa
                </button>
              </div>
            </div>
          ))}

          {templates.length === 0 && (
            <p style={{ fontSize: '0.83rem', color: 'var(--gray-400)', padding: '2rem 0' }}>
              No hay plantillas disponibles.
            </p>
          )}
        </div>
      )}

      {/* ── Modal: crear / editar ── */}
      {modalMode !== null && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="modal"
            style={{ maxWidth: '720px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title">
                {modalMode === 'create' ? 'Nueva plantilla' : `Editar — ${editingTpl?.name}`}
              </h3>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>

            <form
              className="modal-body"
              onSubmit={modalMode === 'create' ? handleCreate : handleEdit}
              noValidate
            >
              <div className="form-grid">
                <div className="form-field">
                  <label>Nombre <span className="req">*</span></label>
                  <input
                    placeholder="Certificado de Antigüedad"
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Tipo <span className="req">*</span></label>
                  <select
                    value={formType}
                    onChange={e => setFormType(e.target.value)}
                    disabled={modalMode === 'edit'}
                  >
                    <option value="antiguedad">Certificado de Antigüedad</option>
                    <option value="renta">Certificado de Renta</option>
                    <option value="vacaciones_disponibles">Certificado de Vacaciones Disponibles</option>
                  </select>
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: '0.75rem' }}>
                <label>
                  Contenido HTML <span className="req">*</span>
                  <span style={{ fontWeight: 400, color: 'var(--gray-400)', marginLeft: '0.5rem' }}>
                    — usa variables como <code style={{ fontSize: '0.72rem', background: 'var(--gray-100)', padding: '1px 4px', borderRadius: 3 }}>{'{{nombre}}'}</code>
                  </span>
                </label>
                <textarea
                  rows={14}
                  value={formHtml}
                  onChange={e => setFormHtml(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    border: '1px solid transparent',
                    borderRadius: '9px',
                    boxShadow: 'var(--shadow-xs)',
                    fontFamily: '"Geist Mono", "Courier New", monospace',
                    fontSize: '0.76rem',
                    lineHeight: 1.5,
                    resize: 'vertical',
                    outline: 'none',
                    background: 'var(--gray-50)',
                    color: 'var(--black)',
                  }}
                />
                <pre style={{
                  fontSize: '0.68rem',
                  color: 'var(--gray-400)',
                  marginTop: '0.4rem',
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.5,
                }}>
                  {PLACEHOLDER_HINT}
                </pre>
              </div>

              {formError && <p className="form-error">{formError}</p>}

              <div className="modal-footer">
                <button type="button" className="btn-outline" onClick={closeModal}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setPreviewTpl({ id: '', company_id: null, type: formType, name: formName || 'Vista previa', html_content: formHtml, is_active: true, updated_at: new Date().toISOString() })}
                >
                  Vista previa
                </button>
                <button type="submit" className="btn-primary" disabled={formLoading}>
                  {formLoading ? 'Guardando…' : modalMode === 'create' ? 'Crear plantilla' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: vista previa ── */}
      {previewTpl !== null && (
        <div className="modal-overlay" onClick={() => setPreviewTpl(null)}>
          <div
            className="modal"
            style={{ maxWidth: '800px', height: '85vh' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 className="modal-title">{previewTpl.name}</h3>
                <p className="modal-subtitle" style={{ fontSize: '0.74rem', color: 'var(--gray-400)', marginTop: '2px' }}>
                  Vista previa con datos de ejemplo
                </p>
              </div>
              <button className="modal-close" onClick={() => setPreviewTpl(null)}>✕</button>
            </div>

            <div style={{ flex: 1, overflow: 'hidden' }}>
              <iframe
                srcDoc={renderPreview(previewTpl.html_content)}
                style={{ width: '100%', height: '100%', border: 'none' }}
                title="Vista previa de plantilla"
                sandbox="allow-same-origin"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
