import { autorizado, db, enviar, leerCuerpo } from './_db.js';

const texto = (v, max = 200) => (v == null ? null : String(v).trim().slice(0, max) || null);
const entero = v => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : NaN; };
const fechaOk = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(Date.parse(v));
const idOk = v => /^[0-9a-f-]{36}$/i.test(String(v || ''));
const R = 'return=representation';

function prestamoDe(b, clienteId) {
  const capital = entero(b.capital);
  if (!(capital > 0)) throw new Error('El valor prestado debe ser mayor a 0');
  if (!fechaOk(b.fecha)) throw new Error('Fecha no válida');
  const motivo = texto(b.motivo, 300);
  if (!motivo) throw new Error('Escribe el motivo del préstamo');
  return { cliente_id: clienteId, capital, fecha: b.fecha, tasa: b.con_interes === false ? 0 : 0.10, motivo };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return enviar(res, 405, { error: 'Método no permitido' });
  if (!autorizado(req)) return enviar(res, 401, { error: 'Enlace no válido' });
  try {
    const b = await leerCuerpo(req);
    let out;
    switch (b.accion) {
      case 'crear_cliente': {
        const nombre = texto(b.nombre, 120);
        if (!nombre) throw new Error('Escribe el nombre');
        const pres = b.prestamo ? prestamoDe(b.prestamo, null) : null;
        const [c] = await db('cobro_clientes', { method: 'POST', prefer: R,
          body: { nombre, telefono: texto(b.telefono, 30), nota: texto(b.nota, 300) } });
        if (pres) { pres.cliente_id = c.id; await db('cobro_prestamos', { method: 'POST', prefer: R, body: pres }); }
        out = c; break;
      }
      case 'editar_cliente': {
        if (!idOk(b.id)) throw new Error('Cliente no válido');
        const nombre = texto(b.nombre, 120);
        if (!nombre) throw new Error('Escribe el nombre');
        out = await db(`cobro_clientes?id=eq.${b.id}`, { method: 'PATCH', prefer: R,
          body: { nombre, telefono: texto(b.telefono, 30), nota: texto(b.nota, 300) } });
        break;
      }
      case 'crear_prestamo': {
        if (!idOk(b.cliente_id)) throw new Error('Elige un cliente');
        out = await db('cobro_prestamos', { method: 'POST', prefer: R, body: prestamoDe(b, b.cliente_id) });
        break;
      }
      case 'editar_prestamo': {
        if (!idOk(b.id)) throw new Error('Préstamo no válido');
        const p = prestamoDe(b, null); delete p.cliente_id;
        out = await db(`cobro_prestamos?id=eq.${b.id}`, { method: 'PATCH', prefer: R, body: p });
        break;
      }
      case 'crear_pago': {
        if (!idOk(b.prestamo_id)) throw new Error('Elige un préstamo');
        const valor = entero(b.valor), ai = entero(b.a_interes), ac = entero(b.a_capital);
        if (!(valor > 0)) throw new Error('El valor debe ser mayor a 0');
        if (!(ai >= 0) || !(ac >= 0) || ai + ac !== valor) throw new Error('Interés + capital debe ser igual al valor');
        if (!fechaOk(b.fecha)) throw new Error('Fecha no válida');
        out = await db('cobro_pagos', { method: 'POST', prefer: R,
          body: { prestamo_id: b.prestamo_id, fecha: b.fecha, valor, a_interes: ai, a_capital: ac, nota: texto(b.nota, 300) } });
        break;
      }
      case 'borrar_pago': {
        if (!idOk(b.id)) throw new Error('Pago no válido');
        out = await db(`cobro_pagos?id=eq.${b.id}`, { method: 'DELETE', prefer: R });
        break;
      }
      default: throw new Error('Acción desconocida');
    }
    enviar(res, 200, { ok: true, data: out });
  } catch (e) {
    enviar(res, 400, { error: e.message });
  }
}
