import { PageHeader } from '../../../Components/UI';

export default function Organigrama() {
  return (
    <div className="section-content">
      <PageHeader
        title="Organigrama"
        subtitle="CU-RRHH-02 · Estructura jerárquica y reasignación de managers"
      />

      <div className="table-wrap org-wrap">
        <div className="org-tree">

          <div className="org-col">
            <div className="org-node org-node-root">
              <span className="org-name">Dirección General</span>
              <span className="org-role">Gerencia</span>
            </div>
          </div>

          <div className="org-connector-v" />

          <div className="org-row">
            <div className="org-col">
              <div className="org-connector-h" />
              <div className="org-node">
                <span className="org-name">Carlos Pérez</span>
                <span className="org-role">Jefe Finanzas</span>
              </div>
              <div className="org-row-actions">
                <button className="btn-ghost btn-xs">Reasignar</button>
              </div>
            </div>

            <div className="org-col">
              <div className="org-connector-h" />
              <div className="org-node">
                <span className="org-name">Ana García</span>
                <span className="org-role">Jefa TI</span>
              </div>
              <div className="org-row-actions">
                <button className="btn-ghost btn-xs">Reasignar</button>
              </div>
              <div className="org-connector-v" />
              <div className="org-row">
                <div className="org-col">
                  <div className="org-connector-h" />
                  <div className="org-node org-node-leaf">
                    <span className="org-name">Laura Silva</span>
                    <span className="org-role">Diseñadora</span>
                  </div>
                  <div className="org-row-actions">
                    <button className="btn-ghost btn-xs">Reasignar</button>
                  </div>
                </div>
                <div className="org-col">
                  <div className="org-connector-h" />
                  <div className="org-node org-node-leaf">
                    <span className="org-name">Pedro Rojas</span>
                    <span className="org-role">Analista</span>
                  </div>
                  <div className="org-row-actions">
                    <button className="btn-ghost btn-xs">Reasignar</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
        <p className="org-hint">
          Usa "Reasignar" para cambiar el manager directo. El sistema detecta ciclos automáticamente.
        </p>
      </div>
    </div>
  );
}
