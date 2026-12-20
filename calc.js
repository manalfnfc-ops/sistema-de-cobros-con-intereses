// Reglas de cobro. Se usa en la página y en las pruebas.
export const TZ = 'America/Bogota';

export function hoyBogota(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

// Fecha de la cuota n (n=1 es un mes después del desembolso). Si el mes no tiene ese día, usa el último día.
export function fechaCuota(fecha, n) {
  const [y, m, d] = fecha.split('-').map(Number);
  const total = (m - 1) + n;
  const yy = y + Math.floor(total / 12);
  const mm = ((total % 12) + 12) % 12;
  const ultimo = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
  const dd = Math.min(d, ultimo);
  return `${yy}-${String(mm + 1).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}

export function cuotasVencidas(fecha, hoy) {
  let n = 0;
  while (fechaCuota(fecha, n + 1) <= hoy) n++;
  return n;
}

export function diasEntre(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

// Estado de un préstamo con sus pagos a una fecha.
export function estadoPrestamo(p, pagos, hoy) {
  const capital = Number(p.capital);
  const tasa = Number(p.tasa);
  const capPagado = pagos.reduce((s, x) => s + Number(x.a_capital), 0);
  const intPagado = pagos.reduce((s, x) => s + Number(x.a_interes), 0);
  const saldoCapital = Math.max(0, capital - capPagado);
  const cuota = Math.round(capital * tasa); // siempre sobre el valor original
  const r = { saldoCapital, cuota, intPagado, capPagado, interesPendiente: 0, cuotasAtrasadas: 0,
              estado: 'aldia', fechaAtraso: null, proximo: null, deuda: saldoCapital };
  if (saldoCapital <= 0) { r.estado = 'pagado'; r.deuda = 0; return r; }
  if (cuota > 0) {
    const venc = cuotasVencidas(p.fecha, hoy);
    const pagadas = Math.floor(intPagado / cuota);
    r.interesPendiente = Math.max(0, venc * cuota - intPagado);
    r.deuda = saldoCapital + r.interesPendiente;
    if (r.interesPendiente > 0) {
      r.fechaAtraso = fechaCuota(p.fecha, pagadas + 1);
      r.cuotasAtrasadas = venc - pagadas;
      r.estado = r.fechaAtraso === hoy ? 'hoy' : 'atrasado';
      r.proximo = r.fechaAtraso;
    } else {
      r.proximo = fechaCuota(p.fecha, Math.max(venc, pagadas) + 1);
    }
  } else {
    // Sin interés: recordatorio el mismo día de cada mes.
    let n = 1;
    while (fechaCuota(p.fecha, n) < hoy) n++;
    // Si ya abonó en este ciclo (después de la fecha anterior), queda cumplido hasta el próximo mes.
    const anterior = fechaCuota(p.fecha, n - 1);
    if (fechaCuota(p.fecha, n) === hoy && pagos.some(x => !x.inicial && x.fecha > anterior && x.fecha <= hoy)) n++;
    r.proximo = fechaCuota(p.fecha, n);
    r.estado = r.proximo === hoy ? 'hoy' : 'sininteres';
  }
  return r;
}

// Reparte un pago: primero interés (lo pendiente, o la cuota del próximo mes si va al día), luego capital.
export function repartirPago(valor, est) {
  valor = Math.max(0, Math.round(Number(valor) || 0));
  const objetivo = est.interesPendiente > 0 ? est.interesPendiente : est.cuota;
  const aInteres = Math.min(valor, objetivo);
  return { aInteres, aCapital: valor - aInteres };
}

// Ley 2300 de 2023: L-V 7am-7pm, sábados 8am-3pm, no domingos.
export function horarioPermitido(d = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', hour: 'numeric', hourCycle: 'h23' })
    .formatToParts(d).map(x => [x.type, x.value]));
  const h = Number(parts.hour), w = parts.weekday;
  if (w === 'Sun') return false;
  if (w === 'Sat') return h >= 8 && h < 15;
  return h >= 7 && h < 19;
}

export function telefonoWa(t) {
  if (!t) return null;
  const digitos = String(t).replace(/\D/g, '');
  if (String(t).trim().startsWith('+')) return digitos;
  if (digitos.length === 10) return '57' + digitos;
  return digitos || null;
}

const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
export function fechaLarga(f, conAnio = false) {
  const [y, m, d] = f.split('-').map(Number);
  return `${d} de ${MESES[m - 1]}${conAnio ? ' de ' + y : ''}`;
}

export function mensajeWa(nombre, est, hoy) {
  const primer = String(nombre).trim().split(/\s+/)[0];
  if (est.estado === 'atrasado' && est.fechaAtraso) {
    return `Hola ${primer} 👋 Te recuerdo que tu fecha fue el ${fechaLarga(est.fechaAtraso)}. ¡Quedo atenta!\nAtentamente, Nuri`;
  }
  return `Hola ${primer} 👋 Te recuerdo que hoy se cumple tu fecha. ¡Feliz día!\nAtentamente, Nuri`;
}

// Estado de cada mes de interés: los pagos de interés cubren los meses en orden, del más antiguo al más nuevo.
export function mesesInteres(p, pagos, hoy) {
  const cuota = Math.round(Number(p.capital) * Number(p.tasa));
  if (!cuota) return [];
  const venc = cuotasVencidas(p.fecha, hoy);
  let resto = pagos.reduce((s, x) => s + Number(x.a_interes), 0);
  const out = [];
  for (let n = 1; n <= venc + 1; n++) {
    const fecha = fechaCuota(p.fecha, n);
    const cubre = Math.min(cuota, Math.max(0, resto)); resto -= cubre;
    let estado = cubre >= cuota ? 'pagado' : cubre > 0 ? 'parcial' : n <= venc ? 'debe' : 'proximo';
    if (n === venc + 1 && estado !== 'pagado') estado = cubre > 0 ? 'parcial' : 'proximo';
    out.push({ n, fecha, estado, pagado: cubre, cuota });
  }
  return out;
}
