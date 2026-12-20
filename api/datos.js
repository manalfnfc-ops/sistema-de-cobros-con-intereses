import { autorizado, db, enviar } from './_db.js';

export default async function handler(req, res) {
  if (!autorizado(req)) return enviar(res, 401, { error: 'Enlace no válido' });
  try {
    const [clientes, prestamos, pagos] = await Promise.all([
      db('cobro_clientes?select=*&order=nombre.asc'),
      db('cobro_prestamos?select=*&order=fecha.asc'),
      db('cobro_pagos?select=*&order=fecha.desc,creado.desc')
    ]);
    enviar(res, 200, { clientes, prestamos, pagos });
  } catch (e) {
    enviar(res, 500, { error: e.message });
  }
}
