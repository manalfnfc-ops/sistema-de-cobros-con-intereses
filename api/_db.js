import { timingSafeEqual } from 'node:crypto';

const URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CLAVE = process.env.CLAVE_ACCESO || '';

export function autorizado(req) {
  const dada = String(req.headers['x-clave'] || '');
  if (!CLAVE || CLAVE.length < 16 || dada.length !== CLAVE.length) return false;
  return timingSafeEqual(Buffer.from(dada), Buffer.from(CLAVE));
}

export async function db(ruta, { method = 'GET', body, prefer } = {}) {
  if (!URL || !KEY) throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  const r = await fetch(`${URL}/rest/v1/${ruta}`, {
    method,
    headers: {
      apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(`Base de datos ${r.status}: ${txt}`);
  return txt ? JSON.parse(txt) : null;
}

export function enviar(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export async function leerCuerpo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const t = Buffer.concat(chunks).toString('utf8');
  return t ? JSON.parse(t) : {};
}
