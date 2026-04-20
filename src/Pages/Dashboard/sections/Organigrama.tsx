import { useState, useEffect } from 'react';
import { PageHeader } from '../../../Components/UI';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Employee {
  id:           string;
  nombre:       string;
  apellido:     string;
  cargo:        string;
  departamento?: string;
  manager_id?:  string;
  status:       'active' | 'inactive' | 'on_leave';
}

interface OrgNode extends Employee {
  children: OrgNode[];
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

function buildTree(employees: Employee[]): OrgNode[] {
  const map = new Map<string, OrgNode>();
  for (const emp of employees) {
    map.set(emp.id, { ...emp, children: [] });
  }

  const roots: OrgNode[] = [];
  for (const node of map.values()) {
    if (node.manager_id && map.has(node.manager_id)) {
      map.get(node.manager_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

// ── OrgNodeCard ───────────────────────────────────────────────────────────────

interface OrgNodeCardProps {
  node:         OrgNode;
  allEmployees: Employee[];
  isRoot?:      boolean;
  onReassign:   (empId: string, newManagerId: string | null) => Promise<void>;
}

function OrgNodeCard({ node, allEmployees, isRoot, onReassign }: OrgNodeCardProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [selectedManager, setSelectedManager] = useState(node.manager_id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const possibleManagers = allEmployees.filter(e => e.id !== node.id);

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      await onReassign(node.id, selectedManager || null);
      setShowPicker(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al reasignar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="org-col">
      {!isRoot && <div className="org-connector-h" />}
      <div className={`org-node${isRoot ? ' org-node-root' : node.children.length === 0 ? ' org-node-leaf' : ''}`}>
        <span className="org-name">{node.nombre} {node.apellido}</span>
        <span className="org-role">{node.cargo}</span>
      </div>

      {!isRoot && (
        <div className="org-row-actions">
          <button className="btn-ghost btn-xs" onClick={() => { setShowPicker(s => !s); setError(''); }}>
            Reasignar
          </button>
        </div>
      )}

      {showPicker && (
        <div className="org-picker">
          <select
            value={selectedManager}
            onChange={e => setSelectedManager(e.target.value)}
          >
            <option value="">— Sin manager (raíz) —</option>
            {possibleManagers.map(m => (
              <option key={m.id} value={m.id}>
                {m.nombre} {m.apellido} · {m.cargo}
              </option>
            ))}
          </select>
          {error && <p className="org-picker-error">{error}</p>}
          <div className="org-picker-actions">
            <button className="btn-outline btn-xs" onClick={() => setShowPicker(false)}>
              Cancelar
            </button>
            <button className="btn-primary btn-xs" disabled={saving} onClick={handleSave}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </div>
      )}

      {node.children.length > 0 && (
        <>
          <div className="org-connector-v" />
          <div className="org-row">
            {node.children.map(child => (
              <OrgNodeCard
                key={child.id}
                node={child}
                allEmployees={allEmployees}
                onReassign={onReassign}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Organigrama() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  useEffect(() => { fetchEmployees(); }, []);

  async function fetchEmployees() {
    setLoading(true);
    setError('');
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/api/employees`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al cargar empleados.');
      setEmployees((data.data ?? []).filter((e: Employee) => e.status !== 'inactive'));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReassign(empId: string, newManagerId: string | null) {
    const res  = await fetch(
      `${import.meta.env.VITE_API_URL}/api/employees/${empId}/manager`,
      {
        method:  'PATCH',
        headers: authHeaders(),
        body:    JSON.stringify({ managerId: newManagerId }),
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'Error al reasignar manager.');

    setEmployees(prev =>
      prev.map(e => e.id === empId ? { ...e, manager_id: newManagerId ?? undefined } : e)
    );
  }

  const roots = buildTree(employees);

  return (
    <div className="section-content">
      <PageHeader
        title="Organigrama"
        subtitle="CU-RRHH-02 · Estructura jerárquica y reasignación de managers"
        action={<button className="btn-outline" onClick={fetchEmployees}>Actualizar</button>}
      />

      <div className="table-wrap org-wrap">
        {loading ? (
          <p className="loading-state">Cargando organigrama…</p>
        ) : error ? (
          <p className="error-state">{error}</p>
        ) : roots.length === 0 ? (
          <p className="loading-state">No hay empleados activos.</p>
        ) : (
          <div className="org-tree">
            {roots.map(root => (
              <OrgNodeCard
                key={root.id}
                node={root}
                allEmployees={employees}
                isRoot={roots.length === 1}
                onReassign={handleReassign}
              />
            ))}
          </div>
        )}
        <p className="org-hint">
          Usa "Reasignar" para cambiar el manager directo. El sistema detecta ciclos automáticamente.
        </p>
      </div>
    </div>
  );
}
