import { useEffect, useState } from 'preact/hooks';
import { app, useApp } from '../state';
import { Page, Notice, fmtDateTime, Seg } from "../components/common";
import { Icon } from "../components/Icon";
import { MODELS } from '../../integrations/claude';
import type { Prefs as PrefsT } from "../../core/progress";

export default function Settings({ tab = "preferencias" }: { tab?: "preferencias" | "datos" | "ia" }) {
  if (tab === "datos")
    return (
      <Page title="Datos y respaldo" lead="Tu progreso vive solo en este navegador. Exportalo cada tanto para no perderlo." crumbs={[{ href: "#/ajustes", label: "Ajustes" }]}>
        <DataSection />
      </Page>
    );
  if (tab === "ia")
    return (
      <Page title="Funciones con IA" lead="Opcionales. El resto de la suite funciona sin conexión y sin clave." crumbs={[{ href: "#/ajustes", label: "Ajustes" }]}>
        <AISection />
      </Page>
    );
  return <Prefs />;
}

function Prefs() {
  const data = useApp();
  const p = data.prefs;
  const set = (x: Partial<PrefsT>) => app.setPrefs(x);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => setVoices(speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("es")));
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  return (
    <Page title="Preferencias" art="can" lead="Apariencia, lectura y voz. Los cambios se aplican y se guardan al instante.">
      <section class="settings-group" aria-labelledby="h-look">
        <header>
          <h2 id="h-look">Apariencia</h2>
          <p>Tema y tamaño de letra.</p>
        </header>
        <div class="form">
          <div class="field">
            <span class="field-label" id="lbl-theme">Tema</span>
            <Seg<PrefsT["theme"]> name="theme" label="Tema" value={p.theme} onChange={(v) => set({ theme: v })} items={[{ id: "system", label: "Según el sistema" }, { id: "light", label: "Claro" }, { id: "dark", label: "Oscuro" }]} />
          </div>
          <label class="field">
            <span>Tamaño de letra: {Math.round(p.fontScale * 100)} %</span>
            <input type="range" min={0.875} max={1.5} step={0.125} value={p.fontScale} onInput={(e) => set({ fontScale: Number((e.target as HTMLInputElement).value) })} />
          </label>
        </div>
      </section>

      <section class="settings-group" aria-labelledby="h-study">
        <header>
          <h2 id="h-study">Estudio y lectura</h2>
          <p>Cómo se presentan las explicaciones.</p>
        </header>
        <div class="form">
          <div class="field">
            <span class="field-label">Nivel de detalle inicial de las explicaciones</span>
            <Seg<1 | 2 | 3> name="depth" label="Nivel de detalle inicial" value={p.depth} onChange={(v) => set({ depth: v })} items={[{ id: 1, label: "Repaso · 1 min" }, { id: 2, label: "Comprensión · 5 min" }, { id: 3, label: "Profundo" }]} />
          </div>
          <label class="check">
            <input type="checkbox" checked={p.showProvenance} onChange={(e) => set({ showProvenance: (e.target as HTMLInputElement).checked })} /> Mostrar la procedencia de cada bloque (fuente, elaboración, complementaria, verificar)
          </label>
          <div class="field">
            <span class="field-label">Animaciones de la interfaz</span>
            <Seg<PrefsT["reducedMotion"]> name="motion" label="Animaciones de la interfaz" value={p.reducedMotion} onChange={(v) => set({ reducedMotion: v })} items={[{ id: "system", label: "Según el sistema" }, { id: "reduce", label: "Reducidas" }, { id: "no-preference", label: "Normales" }]} />
          </div>
        </div>
      </section>

      <section class="settings-group" aria-labelledby="h-voice">
        <header>
          <h2 id="h-voice">Voz</h2>
          <p>Lectura en voz alta con las voces de tu sistema.</p>
        </header>
        {"speechSynthesis" in window ? (
          <div class="form">
            <label class="field">
              <span>Voz</span>
              <select value={p.voiceURI ?? ""} onChange={(e) => set({ voiceURI: (e.target as HTMLSelectElement).value || null })}>
                <option value="">Automática (español)</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang}){v.localService ? "" : " · en línea"}
                  </option>
                ))}
              </select>
            </label>
            <label class="field">
              <span>Velocidad: {p.speechRate.toFixed(2)}×</span>
              <input type="range" min={0.6} max={1.6} step={0.05} value={p.speechRate} onInput={(e) => set({ speechRate: Number((e.target as HTMLInputElement).value) })} />
            </label>
            {voices.length === 0 && <Notice kind="warn">No se encontraron voces en español en este sistema.</Notice>}
          </div>
        ) : (
          <Notice kind="warn">Este navegador no ofrece síntesis de voz.</Notice>
        )}
      </section>

      <section class="settings-group" aria-labelledby="h-more">
        <header>
          <h2 id="h-more">Más ajustes</h2>
        </header>
        <ul class="rows no-icon">
          <li>
            <a class="row-link" href="#/ajustes/datos">
              <span class="row-main">
                <span class="row-title">Datos y respaldo</span>
                <span class="row-desc">Exportar, importar o borrar tu progreso.</span>
              </span>
              <Icon name="chevronRight" />
            </a>
          </li>
          <li>
            <a class="row-link" href="#/ajustes/ia">
              <span class="row-main">
                <span class="row-title">Funciones con IA</span>
                <span class="row-desc">Clave de API para el tutor socrático y la evaluación Feynman con IA. {data.apiKey ? "Configurada." : "Sin configurar."}</span>
              </span>
              <Icon name="chevronRight" />
            </a>
          </li>
          <li>
            <a class="row-link" href="#/fuentes">
              <span class="row-main">
                <span class="row-title">Fuentes y rigor académico</span>
                <span class="row-desc">Documentos, procedencia, contradicciones, brechas y cobertura.</span>
              </span>
              <Icon name="chevronRight" />
            </a>
          </li>
        </ul>
      </section>
    </Page>
  );
}

function DataSection() {
  const data = useApp();
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad' | 'warn'; text: string; undo?: () => Promise<void> } | null>(null);
  const [confirmReset, setConfirmReset] = useState('');
  const answers = data.events.filter((e) => e.kind === 'answer').length;

  const doExport = async () => {
    const file = await app.exportData();
    const blob = new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `progreso-botanica-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg({ kind: 'ok', text: 'Respaldo descargado. No incluye la clave de API.' });
  };
  const doImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      if (f.size > 20 * 1024 * 1024) throw new Error('El archivo supera 20 MB.');
      const raw = JSON.parse(await f.text());
      const { warnings, undo } = await app.importData(raw);
      setMsg({ kind: warnings.length ? 'warn' : 'ok', text: `Progreso importado.${warnings.length ? ' Avisos: ' + warnings.join(' ') : ''}`, undo });
    } catch (e) {
      setMsg({ kind: 'bad', text: `No se importó nada: ${e instanceof Error ? e.message : String(e)}` });
    }
  };

  return (
    <>
      <section class="settings-group" aria-labelledby="h-backup">
        <header>
          <h2 id="h-backup">Respaldo</h2>
          <p>Sin cuentas ni servidores: todo queda en este navegador.</p>
        </header>
        <div class="form">
          <dl class="facts is-compact">
            <div>
              <dt>respuestas</dt>
              <dd>{answers}</dd>
            </div>
            <div>
              <dt>tarjetas en estudio</dt>
              <dd>{data.cards.size}</dd>
            </div>
            <div>
              <dt>simulacros</dt>
              <dd>{data.exams.length}</dd>
            </div>
          </dl>
          <p class="small muted" style={{ margin: 0 }}>
            Almacenamiento: {data.persistent ? "IndexedDB, persistente" : "memoria temporal (se perderá al cerrar)"}.
            {data.exams.length > 0 && <> Último simulacro: {fmtDateTime(Math.max(...data.exams.map((e) => e.at)))}.</>}
          </p>
          {data.storageError && <Notice kind="warn">{data.storageError}</Notice>}
          <p class="btn-row" style={{ margin: 0 }}>
            <button type="button" class="btn btn-primary" onClick={doExport}>
              Exportar respaldo
            </button>
            <label class="btn">
              Importar respaldo…
              <input type="file" accept="application/json,.json" class="sr-only" onChange={(e) => doImport((e.target as HTMLInputElement).files?.[0])} />
            </label>
          </p>
          <p class="field-hint" style={{ margin: 0 }}>El respaldo es un archivo JSON y no incluye la clave de API. Antes de reemplazar tus datos, la importación valida el formato, la versión y los identificadores, y permite deshacer.</p>
          {msg && (
            <Notice kind={msg.kind}>
              {msg.text}{" "}
              {msg.undo && (
                <button type="button" class="btn btn-sm" onClick={async () => { await msg.undo!(); setMsg({ kind: "ok", text: "Importación deshecha: se restauró el estado anterior." }); }}>
                  Deshacer
                </button>
              )}
            </Notice>
          )}
        </div>
      </section>

      <section class="settings-group" aria-labelledby="h-danger">
        <header>
          <h2 id="h-danger">Zona de riesgo</h2>
          <p>Operaciones que no se pueden deshacer.</p>
        </header>
        <div class="danger-zone">
          <h3 class="h4">Borrar todo el progreso</h3>
          <p class="small" style={{ margin: 0 }}>Elimina respuestas, tarjetas, simulacros, notas y plan de este navegador. Exportá un respaldo antes.</p>
          <label class="field">
            <span>Escribí BORRAR para confirmar</span>
            <input type="text" value={confirmReset} autoComplete="off" onInput={(e) => setConfirmReset((e.target as HTMLInputElement).value)} />
          </label>
          <p style={{ margin: 0 }}>
            <button type="button" class="btn btn-danger" disabled={confirmReset !== "BORRAR"} onClick={async () => { await app.resetAll(); setConfirmReset(""); setMsg({ kind: "ok", text: "Progreso borrado." }); }}>
              Borrar todo
            </button>
          </p>
        </div>
      </section>
    </>
  );
}

function AISection() {
  const data = useApp();
  const [key, setKey] = useState("");
  const [remember, setRemember] = useState(false);
  return (
    <div id="ia" class="form">
      <p style={{ margin: 0 }}>
        El <a href="#/tutor">tutor socrático</a> y la evaluación con IA del <a href="#/feynman">método Feynman</a> usan la API de Claude (Anthropic), un servicio externo de pago por uso. Necesitás tu propia clave y crédito en la Consola de Anthropic.
      </p>
      {data.apiKey ? (
        <Notice kind="ok">
          Clave configurada ({data.apiKeyRemembered ? "guardada en este navegador" : "solo en memoria: se borra al cerrar la pestaña"}).{" "}
          <button type="button" class="btn btn-sm" onClick={() => app.setApiKey(null, false)}>
            Quitar clave
          </button>
        </Notice>
      ) : (
        <form class="form" style={{ gap: "var(--sp-3)" }} onSubmit={(e) => { e.preventDefault(); if (key.trim()) app.setApiKey(key.trim(), remember); setKey(""); }}>
          <label class="field">
            <span>Clave de API de Anthropic</span>
            <input type="password" autoComplete="off" spellcheck={false} value={key} onInput={(e) => setKey((e.target as HTMLInputElement).value)} placeholder="sk-ant-…" />
          </label>
          <label class="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember((e.target as HTMLInputElement).checked)} /> Recordar en este navegador (se guarda sin cifrar; no lo actives en equipos compartidos)
          </label>
          <p style={{ margin: 0 }}>
            <button type="submit" class="btn btn-primary" disabled={!key.trim()}>
              Guardar clave
            </button>
          </p>
        </form>
      )}
      <label class="field">
        <span>Modelo</span>
        <select value={data.prefs.aiModel} onChange={(e) => app.setPrefs({ aiModel: (e.target as HTMLSelectElement).value })}>
          {MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      <details class="disclosure">
        <summary>Costos estimados</summary>
        <table class="table small">
          <thead>
            <tr>
              <th scope="col">Modelo</th>
              <th scope="col">USD por millón de tokens (entrada / salida)</th>
            </tr>
          </thead>
          <tbody>
            {MODELS.map((m) => (
              <tr key={m.id}>
                <th scope="row">{m.label}</th>
                <td>
                  {m.inPerM} / {m.outPerM}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p class="small muted">
          Precios de lista a noviembre de 2026; pueden cambiar. Estimación orientativa: un turno del tutor envía ≈1.500–3.000 tokens y recibe ≈200–600 (más el razonamiento interno, que también se cobra como salida). Con Opus 5.5 eso es ≈USD 0,01–0,03 por turno; con Haiku 5.5, una fracción de centavo. La app muestra el costo estimado de cada uso.
        </p>
      </details>
      <details class="disclosure">
        <summary>Seguridad y privacidad</summary>
        <ul class="small">
          <li>La clave nunca se incluye en los respaldos exportados ni se envía a otro sitio que no sea la API de Anthropic.</li>
          <li>Se envían a la API tu mensaje o explicación y el material del concepto elegido; nada de tu historial de progreso.</li>
          <li>Como la app no tiene servidor, la llamada sale directamente del navegador. Por eso nunca distribuyas la app con una clave incluida: usá siempre la tuya.</li>
          <li>Podés crear una clave con límite de gasto en la Consola de Anthropic y revocarla cuando quieras.</li>
        </ul>
      </details>
    </div>
  );
}
