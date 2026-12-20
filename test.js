import assert from 'node:assert/strict';
import { estadoPrestamo, fechaCuota, repartirPago, telefonoWa, horarioPermitido, mensajeWa } from './calc.js';
const HOY = '2026-12-20';
const P = (capital, fecha, tasa, pi = 0, pc = 0) => [{ capital, fecha, tasa }, pi + pc ? [{ a_interes: pi, a_capital: pc }] : []];
const casos = {
  Liliana: [P(200000, '2026-09-20', .1, 40000), 'hoy', 20000],
  Weimar: [P(300000, '2023-04-16', .1, 1290000), 'atrasado', 30000],
  Milena: [P(450000, '2023-06-09', .1, 1845000, 5000), 'atrasado', 45000],
  Fernando: [P(700000, '2025-12-19', .1, 770000), 'atrasado', 70000],
  Fanny: [P(700000, '2025-08-15', .1, 1120000), 'aldia', 0],
  Consuelo: [P(400000, '2025-03-07', .1, 840000), 'aldia', 0],
  LuzMari: [P(200000, '2026-09-10', .1, 60000), 'aldia', 0],
  Carmen: [P(300000, '2023-01-02', .1, 1410000), 'aldia', 0],
  David: [P(1000000, '2026-03-07', .1), 'atrasado', 900000],
  Ana: [P(100000, '2026-09-23', .1, 20000), 'aldia', 0],
  Alfredo: [P(250000, '2026-05-16', .1), 'atrasado', 175000],
  Victor: [P(2287000, '2026-05-20', 0, 0, 1335000), 'hoy', 0],
  Hugo: [P(280000, '2026-04-19', 0), 'sininteres', 0],
};
let capCalle = 0, atr = 0, mes = 0;
for (const [n, [[p, pagos], est, pend]] of Object.entries(casos)) {
  const e = estadoPrestamo(p, pagos, HOY);
  assert.equal(e.estado, est, n + ' estado'); assert.equal(e.interesPendiente, pend, n + ' pendiente');
  capCalle += e.saldoCapital; atr += e.interesPendiente; mes += e.cuota;
  console.log(n.padEnd(9), e.estado.padEnd(10), String(e.interesPendiente).padStart(8), 'cap', e.saldoCapital, 'prox', e.proximo);
}
console.log({ capCalle, atr, mes });
assert.equal(atr, 1240000);
assert.equal(fechaCuota('2026-01-31', 1), '2026-02-28');
assert.equal(fechaCuota('2026-01-31', 2), '2026-03-31');
// Milena paga 50.000 por adelantado estando al día: 45.000 interés, 5.000 capital
assert.deepEqual(repartirPago(50000, { interesPendiente: 0, cuota: 45000, saldoCapital: 445000 }), { aInteres: 45000, aCapital: 5000 });
assert.deepEqual(repartirPago(20000, { interesPendiente: 90000, cuota: 45000, saldoCapital: 445000 }), { aInteres: 20000, aCapital: 0 });
assert.equal(telefonoWa('3168271777'), '573168271777');
assert.equal(telefonoWa('+56 935813135'), '56935813135');
assert.equal(horarioPermitido(new Date('2026-12-20T15:00:00-05:00')), false); // domingo
assert.equal(horarioPermitido(new Date('2026-12-21T08:00:00-05:00')), true);
assert.equal(horarioPermitido(new Date('2026-12-26T15:30:00-05:00')), false); // sábado tarde
console.log(mensajeWa('Fernando Bustos', estadoPrestamo(...casos.Fernando[0], HOY), HOY));
console.log('OK');
import { mesesInteres } from './calc.js';
const ml = mesesInteres({ capital: 200000, fecha: '2026-09-20', tasa: .1 }, [{ a_interes: 40000 }], '2026-12-20');
assert.deepEqual(ml.map(m => m.estado), ['pagado', 'pagado', 'debe', 'proximo']);
const mp = mesesInteres({ capital: 200000, fecha: '2026-09-20', tasa: .1 }, [{ a_interes: 50000 }], '2026-12-20');
assert.deepEqual(mp.map(m => m.estado), ['pagado', 'pagado', 'parcial', 'proximo']);
console.log('meses OK');
const v = estadoPrestamo({ capital: 2287000, fecha: '2026-05-20', tasa: 0 }, [{ a_interes: 0, a_capital: 335000, inicial: true, fecha: '2026-12-20' }, { a_interes: 0, a_capital: 1000000, fecha: '2026-12-17' }], '2026-12-20');
assert.equal(v.estado, 'sininteres'); assert.equal(v.proximo, '2027-01-20'); assert.equal(v.saldoCapital, 952000);
const pag = estadoPrestamo({ capital: 100000, fecha: '2026-09-23', tasa: .1 }, [{ a_interes: 20000, a_capital: 100000 }], '2026-12-20');
assert.equal(pag.estado, 'pagado');
console.log('pagados OK');
