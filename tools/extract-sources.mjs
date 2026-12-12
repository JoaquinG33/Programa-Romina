// Construye el índice local de documentos originales (texto por página) para el buscador global.
// Uso: node tools/extract-sources.mjs <carpeta-con-PDFs> [carpeta-ocr]
// Requiere `pdftotext` (Poppler; viene con Git for Windows). Lee los documentos declarados en
// src/subjects/<asignatura>/sources.json y escribe public/sources/<id>.json.
// El texto queda SOLO en la máquina del estudiante (no se publica): sirve para buscar y verificar páginas.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [pdfDir, ocrDir] = process.argv.slice(2);
if (!pdfDir) { console.error('Uso: node tools/extract-sources.mjs <carpeta-PDFs> [carpeta-OCR]'); process.exit(1); }
const subject = process.env.SUBJECT ?? 'botanica';
const manifest = JSON.parse(fs.readFileSync(`src/subjects/${subject}/sources.json`, 'utf8'));
const outDir = 'public/sources';
fs.mkdirSync(outDir, { recursive: true });

/** Corrige diacríticos separados que produce el PDF de Izco (p. ej. "Introduccio´ n" → "Introducción"). */
// Palabras que, tras un acento separado y un espacio, son palabras independientes (no final de la palabra anterior).
const STANDALONE = new Set(['a', 'y', 'e', 'o', 'u', 'el', 'la', 'lo', 'los', 'las', 'de', 'del', 'en', 'un', 'una', 'que', 'por', 'con', 'se', 'su', 'sus', 'al', 'es', 'no', 'para', 'como', 'pero', 'entre', 'sin', 'son']);
export function fixDiacritics(t) {
  const acute = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú', ı: 'í' };
  return t
    .replace(/´\s?ı/g, 'í')
    .replace(/([aeiouAEIOUı]) ?´( ?)([A-Za-záéíóúñ]*)/g, (_, v, sp, w) => (acute[v] ?? v) + (sp && STANDALONE.has(w.toLowerCase()) ? ' ' : '') + w)
    .replace(/([nN]) ?˜ ?/g, (_, n) => (n === 'n' ? 'ñ' : 'Ñ'))
    .replace(/([uU])¨ ?/g, (_, u) => (u === 'u' ? 'ü' : 'Ü'))
    .replace(/ı/g, 'i')
    // Izco: «´I» mayúscula y «í» perdida entre consonantes («Cap´tulo» → «Capítulo»)
    .replace(/´ ?I/g, 'Í')
    .replace(/([b-df-hj-np-tv-zB-DF-HJ-NP-TV-Z])´(?=[a-z])/g, '$1í');
}

function clean(t) {
  return fixDiacritics(t.replace(/\r/g, '')).replace(/[ \t]+/g, ' ').replace(/-\n(?=[a-záéíóúñ])/g, '').replace(/\n{2,}/g, '\n').trim();
}

const index = [];
for (const doc of manifest.documents) {
  let pages = [];
  if (doc.scanned) {
    const ocrFile = ocrDir && path.join(ocrDir, `${path.basename(doc.file, '.pdf')}.ocr.json`);
    if (ocrFile && fs.existsSync(ocrFile)) {
      pages = JSON.parse(fs.readFileSync(ocrFile, 'utf8')).pages.map((p) => ({ page: p.page, text: clean(p.text), ocr: true, confidence: p.confidence }));
    } else {
      console.warn(`(sin OCR) ${doc.file}`);
    }
  } else {
    const pdf = path.join(pdfDir, doc.file);
    if (!fs.existsSync(pdf)) { console.warn(`No encontrado: ${pdf}`); continue; }
    const txt = execFileSync(process.env.PDFTOTEXT ?? 'pdftotext', ['-enc', 'UTF-8', pdf, '-'], { maxBuffer: 1 << 28 }).toString('utf8');
    pages = txt.split('\f').map((t, i) => ({ page: i + 1, text: clean(t) })).filter((p) => p.text.length > 0);
  }
  fs.writeFileSync(path.join(outDir, `${doc.id}.json`), JSON.stringify({ doc: doc.id, pages }));
  // total de páginas del PDF (las páginas en blanco se omiten del texto, pero cuentan para validar citas)
  index.push({ id: doc.id, pages: pages.reduce((m, p) => Math.max(m, p.page), 0) });
  console.log(`${doc.id}: ${pages.length} páginas`);
}
fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify({ generated: new Date().toISOString(), documents: index }, null, 1));
