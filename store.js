// Datos guardados en este celular (localStorage). Sin servidor ni base de datos.
import { hoyBogota } from './calc.js';

const KEY = 'cobros-datos-v1';
const vacio = () => ({ clientes: [], prestamos: [], pagos: [], respaldo: null });

// Deja cada teléfono con su indicativo: +57 para Colombia si no trae otro.
export function normalizarTelefono(t) {
  if (!t) return null;
  const s = String(t).trim(), dig = s.replace(/\D/g, '');
  if (!dig) return null;
  if (s.startsWith('+')) return '+' + dig;
  if (dig.length === 10) return '+57' + dig;
  if (dig.length === 12 && dig.startsWith('57')) return '+' + dig;
  return '+' + dig;
}

export function leer() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.clientes)) {
      let cambio = false;
      for (const c of d.clientes) { const n = normalizarTelefono(c.telefono); if (n !== (c.telefono ?? null)) { c.telefono = n; cambio = true; } }
      // Corrección única: separar el abono de 1.000.000 del 17 dic 2026 que quedó dentro de "pagos antes del sistema".
      if (!d.fix20261217) {
        for (const x of d.pagos) {
          const pr = d.prestamos.find(p => p.id === x.prestamo_id);
          if (x.inicial && Number(x.a_capital) === 1335000 && pr && Number(pr.capital) === 2287000 && Number(pr.tasa) === 0) {
            x.valor = 335000; x.a_capital = 335000;
            d.pagos.unshift({ id: nuevoId(), prestamo_id: x.prestamo_id, fecha: '2026-12-17', valor: 1000000, a_interes: 0, a_capital: 1000000, nota: 'Abono', inicial: false });
          }
        }
        d.fix20261217 = true; cambio = true;
      }
      if (cambio) localStorage.setItem(KEY, JSON.stringify(d));
      return { ...vacio(), ...d };
    }
  } catch {}
  return vacio();
}
function guardar(d) {
  localStorage.setItem(KEY, JSON.stringify(d));
  navigator.storage?.persist?.(); // pide al navegador que no borre los datos
}

const texto = (v, max = 200) => (v == null ? null : String(v).trim().slice(0, max) || null);
const entero = v => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : NaN; };
const fechaOk = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(Date.parse(v));
const nuevoId = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

function prestamoDe(b) {
  const capital = entero(b.capital);
  if (!(capital > 0)) throw new Error('El valor prestado debe ser mayor a 0');
  if (!fechaOk(b.fecha)) throw new Error('Fecha no válida');
  const motivo = texto(b.motivo, 300);
  if (!motivo) throw new Error('Escribe el motivo del préstamo');
  return { capital, fecha: b.fecha, tasa: b.con_interes === false ? 0 : 0.10, motivo };
}

export function accion(b) {
  const d = leer();
  const buscar = (lista, id, msg) => { const x = d[lista].find(r => r.id === id); if (!x) throw new Error(msg); return x; };
  switch (b.accion) {
    case 'crear_cliente': {
      const nombre = texto(b.nombre, 120);
      if (!nombre) throw new Error('Escribe el nombre');
      const pres = b.prestamo ? prestamoDe(b.prestamo) : null;
      const c = { id: nuevoId(), nombre, telefono: normalizarTelefono(texto(b.telefono, 30)), nota: texto(b.nota, 300) };
      d.clientes.push(c);
      if (pres) d.prestamos.push({ id: nuevoId(), cliente_id: c.id, ...pres });
      break;
    }
    case 'editar_cliente': {
      const c = buscar('clientes', b.id, 'Cliente no encontrado');
      const nombre = texto(b.nombre, 120);
      if (!nombre) throw new Error('Escribe el nombre');
      Object.assign(c, { nombre, telefono: normalizarTelefono(texto(b.telefono, 30)), nota: texto(b.nota, 300) });
      break;
    }
    case 'crear_prestamo': {
      buscar('clientes', b.cliente_id, 'Elige un cliente');
      d.prestamos.push({ id: nuevoId(), cliente_id: b.cliente_id, ...prestamoDe(b) });
      break;
    }
    case 'editar_prestamo': {
      Object.assign(buscar('prestamos', b.id, 'Préstamo no encontrado'), prestamoDe(b));
      break;
    }
    case 'crear_pago': {
      buscar('prestamos', b.prestamo_id, 'Elige un préstamo');
      const valor = entero(b.valor), ai = entero(b.a_interes), ac = entero(b.a_capital);
      if (!(valor > 0)) throw new Error('El valor debe ser mayor a 0');
      if (!(ai >= 0) || !(ac >= 0) || ai + ac !== valor) throw new Error('Interés + capital debe ser igual al valor');
      if (!fechaOk(b.fecha)) throw new Error('Fecha no válida');
      d.pagos.unshift({ id: nuevoId(), prestamo_id: b.prestamo_id, fecha: b.fecha, valor, a_interes: ai, a_capital: ac, nota: texto(b.nota, 300), inicial: false });
      break;
    }
    case 'borrar_pago': {
      d.pagos = d.pagos.filter(x => x.id !== b.id);
      break;
    }
    default: throw new Error('Acción desconocida');
  }
  guardar(d);
}

function descargar(nombre, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export function descargarRespaldo() {
  const d = leer(); d.respaldo = hoyBogota(); guardar(d);
  descargar(`cobros-respaldo-${d.respaldo}.json`, new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }));
}

export function restaurar(textoArchivo) {
  let d;
  try { d = JSON.parse(textoArchivo); } catch { throw new Error('El archivo no es una copia de seguridad válida'); }
  if (!d || !Array.isArray(d.clientes) || !Array.isArray(d.prestamos) || !Array.isArray(d.pagos)) throw new Error('El archivo no es una copia de seguridad válida');
  guardar({ ...vacio(), ...d });
}

// ---------- Excel (.xlsx) sin librerías ----------
const xml = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function col(i) { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function hoja(filas) {
  const rows = filas.map((f, r) => `<row r="${r + 1}">${f.map((v, c) => {
    const ref = col(c) + (r + 1), st = r === 0 ? ' s="1"' : '';
    return typeof v === 'number' ? `<c r="${ref}" s="2"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t>${xml(v)}</t></is></c>`;
  }).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`;
}
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(archivos) {
  const enc = new TextEncoder(), partes = [], central = []; let off = 0;
  for (const [nombre, contenido] of archivos) {
    const n = enc.encode(nombre), data = enc.encode(contenido), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, n.length, true);
    partes.push(new Uint8Array(h.buffer), n, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, n.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), n);
    off += 30 + n.length + data.length;
  }
  const tam = central.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, archivos.length, true); e.setUint16(10, archivos.length, true);
  e.setUint32(12, tam, true); e.setUint32(16, off, true);
  return new Blob([...partes, ...central, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
export function crearExcel(hojas) {
  const ws = hojas.map((h, i) => [`xl/worksheets/sheet${i + 1}.xml`, hoja(h.filas)]);
  return zip([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${hojas.map((h, i) => `<sheet name="${xml(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...ws
  ]);
}
export function descargarExcel(hojas) { descargar(`cobros-${hoyBogota()}.xlsx`, crearExcel(hojas)); }
