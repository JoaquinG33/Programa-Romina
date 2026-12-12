// OCR de PDFs escaneados (solo imagen), p. ej. los capítulos de Raven.
// Uso: node tools/ocr-scanned.mjs <carpeta-salida> <pdf1> [pdf2 ...]
// 1) Extrae la imagen de cada página (objetos /Image FlateDecode RGB/Gray 8 bits).
// 2) Guarda PNG por página (útil para revisar figuras) y una versión ampliada con ImageMagick si existe.
// 3) Ejecuta Tesseract (tesseract.js, idioma "spa") y guarda texto por página en JSON.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';
import { createWorker } from 'tesseract.js';

const [outDir, ...pdfs] = process.argv.slice(2);
if (!outDir || pdfs.length === 0) {
  console.error('Uso: node tools/ocr-scanned.mjs <salida> <pdf...>');
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

function hasMagick() {
  try { execFileSync('magick', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; }
}
const MAGICK = hasMagick();
const COLUMNS = Number(process.env.OCR_COLUMNS ?? 2);

function extractImages(buf) {
  const s = buf.toString('latin1');
  const re = /<<([^>]*?\/Subtype\s*\/Image[\s\S]*?)>>\s*stream\r?\n/g;
  const out = [];
  let m;
  while ((m = re.exec(s))) {
    const dict = m[1];
    const w = +(/\/Width\s+(\d+)/.exec(dict)?.[1] ?? 0);
    const h = +(/\/Height\s+(\d+)/.exec(dict)?.[1] ?? 0);
    const len = +(/\/Length\s+(\d+)/.exec(dict)?.[1] ?? 0);
    const cs = /\/ColorSpace\s*\/(\w+)/.exec(dict)?.[1] ?? 'DeviceRGB';
    const filter = /\/Filter\s*\/(\w+)/.exec(dict)?.[1] ?? '';
    const start = m.index + m[0].length;
    const data = buf.subarray(start, start + len);
    if (w < 200 || h < 200) continue; // ignora máscaras/íconos
    out.push({ w, h, cs, filter, data });
  }
  return out;
}

function toPng(img) {
  if (img.filter === 'DCTDecode') return { buf: img.data, ext: 'jpg' };
  const raw = zlib.inflateSync(img.data);
  const ch = img.cs === 'DeviceGray' ? 1 : 3;
  const png = new PNG({ width: img.w, height: img.h });
  for (let i = 0, p = 0; i < img.w * img.h; i++, p += ch) {
    const r = raw[p], g = ch === 3 ? raw[p + 1] : r, b = ch === 3 ? raw[p + 2] : r;
    png.data[i * 4] = r; png.data[i * 4 + 1] = g; png.data[i * 4 + 2] = b; png.data[i * 4 + 3] = 255;
  }
  return { buf: PNG.sync.write(png), ext: 'png' };
}

const worker = await createWorker('spa');
await worker.setParameters({ preserve_interword_spaces: '1' });

for (const pdf of pdfs) {
  const name = path.basename(pdf, '.pdf');
  const dir = path.join(outDir, name);
  fs.mkdirSync(dir, { recursive: true });
  const imgs = extractImages(fs.readFileSync(pdf));
  const pages = [];
  for (let i = 0; i < imgs.length; i++) {
    const { buf, ext } = toPng(imgs[i]);
    const file = path.join(dir, `p${String(i + 1).padStart(3, '0')}.${ext}`);
    fs.writeFileSync(file, buf);
    let inputs = [file];
    if (MAGICK) {
      const big = path.join(dir, `p${String(i + 1).padStart(3, '0')}_x3.png`);
      execFileSync('magick', [file, '-colorspace', 'Gray', '-resize', '300%', '-unsharp', '0x1', big]);
      inputs = [big];
      if (COLUMNS === 2) {
        // Los libros escaneados tienen dos columnas: se reconocen por separado para no mezclar líneas.
        const left = big.replace('_x3', '_L'), right = big.replace('_x3', '_R');
        execFileSync('magick', [big, '-gravity', 'West', '-crop', '51%x100%+0+0', '+repage', left]);
        execFileSync('magick', [big, '-gravity', 'East', '-crop', '51%x100%+0+0', '+repage', right]);
        inputs = [left, right];
      }
    }
    let text = '', conf = 0;
    for (const input of inputs) {
      const { data } = await worker.recognize(input);
      text += data.text + '\n';
      conf += data.confidence / inputs.length;
    }
    pages.push({ page: i + 1, text, confidence: Math.round(conf) });
    console.log(`${name} p${i + 1}/${imgs.length} conf=${Math.round(conf)}`);
  }
  fs.writeFileSync(path.join(outDir, `${name}.ocr.json`), JSON.stringify({ source: path.basename(pdf), method: 'tesseract.js spa', pages }, null, 1));
}
await worker.terminate();
console.log('OCR terminado');
