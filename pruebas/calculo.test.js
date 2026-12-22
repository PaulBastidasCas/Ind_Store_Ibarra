import test from 'node:test'
import assert from 'node:assert/strict'
import { calcular, etapasDe, siguienteEtapa, cobraSaldoAlPasarA, nivelDe } from '../src/lib/calculo.js'

const hoodie = { precio: 20, cantidad: 1, personalizado: true }
const conjunto = { precio: 25, cantidad: 1, personalizado: false }

test('un hoodie: abono del 50 %, saldo y envío', () => {
  const r = calcular({ lineas: [hoodie] })
  assert.deepEqual([r.hoyProductos, r.saldo, r.envio, r.hoy, r.total], [10, 10, 5, 15, 25])
})
test('lo de entrega inmediata se paga completo', () => {
  const r = calcular({ lineas: [hoodie, conjunto], entrega: 'retiro' })
  assert.deepEqual([r.hoy, r.saldo, r.total], [35, 10, 45])
})
test('envío gratis desde $60, después del descuento', () => {
  assert.equal(calcular({ lineas: [{ ...hoodie, cantidad: 3 }] }).envio, 0)
  assert.equal(calcular({ lineas: [{ ...hoodie, cantidad: 3 }], cupon: { tipo: 'monto', valor: 5 } }).envio, 5)
})
test('hoy + saldo siempre suma el total', () => {
  for (const cupon of [null, { tipo: 'monto', valor: 5 }, { tipo: 'monto', valor: 20 }, { tipo: 'envio' }])
    for (let n = 1; n < 6; n++)
      for (const precio of [20, 12.35, 28.99]) {
        const r = calcular({ lineas: [{ precio, cantidad: n, personalizado: true }, conjunto], cupon })
        assert.equal(Math.round((r.hoy + r.saldo) * 100), Math.round(r.total * 100))
        assert.equal(r.puntosHoy + r.puntosSaldo, r.puntosTotal)
      }
})
test('un cupón nunca deja el pedido en negativo', () => {
  const r = calcular({ lineas: [{ precio: 12, cantidad: 1, personalizado: true }], cupon: { tipo: 'monto', valor: 20 }, entrega: 'retiro' })
  assert.deepEqual([r.neto, r.hoy, r.saldo], [0, 0, 0])
})
test('etapas y cobro del saldo', () => {
  const p = { etapa: 'revision', personalizado: true, montos: { saldo: 10 }, entrega: { tipo: 'envio' } }
  assert.equal(siguienteEtapa(p), 'produccion')
  assert.equal(siguienteEtapa({ ...p, etapa: 'ajuste' }), 'produccion')
  assert.equal(siguienteEtapa({ ...p, etapa: 'entregado' }), null)
  assert.ok(cobraSaldoAlPasarA(p, 'listo'))
  assert.ok(cobraSaldoAlPasarA({ ...p, entrega: { tipo: 'retiro' } }, 'entregado'))
  assert.equal(etapasDe({ ...p, personalizado: false }).length, 4)
})
test('niveles del club', () => {
  assert.equal(nivelDe(0).id, 'hilo'); assert.equal(nivelDe(200).id, 'puntada'); assert.equal(nivelDe(900).id, 'bordado')
})
