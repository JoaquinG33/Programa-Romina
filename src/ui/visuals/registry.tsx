import type { ComponentType } from 'preact';
import { useState } from 'preact/hooks';
import { reg } from '../state';
import { ProvBadge, Refs } from '../components/Prov';
import { CycleDiagram } from './CycleDiagram';
import * as F from './figures';
import { CladogramaAngiospermas } from './Cladograma';

/** Visuales que son diagramas de ciclo: se muestran con CycleDiagram y su página es la animación. */
export const CYCLE_VISUALS: Record<string, string> = { 'v-ciclo-helecho': 'anim-helecho' };

export const FIGURES: Record<string, ComponentType<{ preview?: boolean }>> = {
  'v-tabla-filos-algas': F.TablaFilosAlgas,
  'v-endosimbiosis': F.Endosimbiosis,
  'v-organizacion-talo': F.OrganizacionTalo,
  'v-tipos-ciclos': F.TiposCiclos,
  'v-zonacion': F.Zonacion,
  'v-liquen-tipos': F.LiquenTipos,
  'v-hifas': F.Hifas,
  'v-clasificacion-hongos': F.ClasificacionHongos,
  'v-ciclo-haplodicariotico': F.CicloHaplodicariotico,
  'v-seta-partes': F.SetaPartes,
  'v-dominancia-generaciones': F.DominanciaGeneraciones,
  'v-musgo-partes': F.MusgoPartes,
  'v-microfilo-macrofilo': F.MicrofiloMegafilo,
  'v-homo-heterosporia': F.HomoHeterosporia,
  'v-ovulo': F.Ovulo,
  'v-flor-partes': F.FlorPartes,
  'v-posicion-ovario': F.PosicionOvario,
  'v-placentacion': F.Placentacion,
  'v-doble-fecundacion': F.DobleFecundacion,
  'v-gimno-angio': F.GimnoVsAngio,
  'v-cladograma-angiospermas': CladogramaAngiospermas,
};

/** Solo el gráfico (para preguntas de interpretación de diagramas). */
export function VisualGraphic({ id, preview }: { id: string; preview?: boolean }) {
  const cyc = CYCLE_VISUALS[id] ? reg.cycleById.get(CYCLE_VISUALS[id]) : reg.cycleById.get(id);
  if (cyc) return <CycleDiagram cycle={cyc} idPrefix={`g-${id}`} />;
  const C = FIGURES[id];
  return C ? <C preview={preview} /> : <p class="muted small">Recurso visual «{id}» no disponible.</p>;
}

/** Figuras que no son esquemas rotulados (tablas e interactivos con controles propios). */
const NO_LABEL_TOGGLE = new Set(['v-tabla-filos-algas', 'v-clasificacion-hongos', 'v-gimno-angio', 'v-cladograma-angiospermas']);

/** Figura completa con título, descripción, simplificaciones, procedencia y referencias. */
export function VisualFigure({ id, compact }: { id: string; compact?: boolean }) {
  const v = reg.visualById.get(id);
  const cyc = CYCLE_VISUALS[id] ? reg.cycleById.get(CYCLE_VISUALS[id]) : undefined;
  const title = v?.title ?? cyc?.title ?? id;
  const refs = v?.refs ?? cyc?.refs;
  const simp = v?.simplifications ?? cyc?.simplifications;
  const canHide = !NO_LABEL_TOGGLE.has(id);
  const [hide, setHide] = useState(false);
  return (
    <figure class="figure">
      {canHide && !compact && (
        <div class="figure-tools">
          <label class="check small">
            <input type="checkbox" checked={hide} onChange={() => setHide(!hide)} /> Ocultar rótulos para repasar
          </label>
        </div>
      )}
      <div class={`figure-body${hide ? ' quiz-visual' : ''}`}>
        <VisualGraphic id={id} />
      </div>
      <figcaption>
        <span class="figure-title">{title}</span>
        {!compact && (v?.description ?? cyc?.summary) && <span class="figure-desc">{v?.description ?? cyc?.summary}</span>}
        {!compact && simp && (
          <span class="figure-note">
            <strong>Simplificación:</strong> {simp}
          </span>
        )}
        <span class="figure-meta">
          <ProvBadge prov={v?.prov ?? cyc?.prov ?? 'elaboracion'} /> <Refs refs={refs} /> <span class="muted small">Esquema propio, no reproduce la figura original.</span>
        </span>
      </figcaption>
    </figure>
  );
}
