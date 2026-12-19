import {expect,it} from 'vitest'
import {initial,upgrade} from '../src/simulation/airport'
import {openGate,GATE_COST} from '../src/simulation/concourse'
import {construct,parcelCost,orderRunway} from '../src/simulation/infrastructure'
import {runways} from '../src/config/runway'
import {improveStand} from '../src/simulation/stands'
import {preview,priceLabel} from '../src/ui/projects'
import {projectCard} from '../src/ui/cards'

it('quotes real project prices and benefits without charging for a preview',()=>{
  const s=initial()
  expect(preview(s,'build-B2')).toMatchObject({price:GATE_COST,next:'live'})
  const p=preview(s,'improve-A1')
  expect(p.benefit).toBe('48 → 180 seats')
  expect(priceLabel(p)).toBe('Upgrade · $5,200')
  expect(s.cash).toBe(10000)
  expect(improveStand(s,'A1',2)).toBe(true)
  expect(s.cash).toBe(10000-p.price)
  expect(preview(s,'improve-A1').reason).toContain('$10,200')
  const runway=preview(s,'runway')
  expect(runway.price).toBe(runways[2].price)
  s.cash=runway.price
  expect(orderRunway(s,2)).toBe(true)
  expect(preview(s,'runway').reason).toContain('Paid')
})
it('lists the next missing island requirement as the player builds',()=>{
  const s=initial()
  s.cash=100000;s.flights=1
  expect(preview(s,'build-east').next).toBe('hall')
  upgrade(s)
  expect(preview(s,'build-east').next).toBe('build-B2')
  openGate(s)
  expect(preview(s,'build-east')).toMatchObject({reason:'',price:parcelCost})
  expect(construct(s,'east')).toBe(true)
  expect(preview(s,'build-east').complete).toBe(true)
  expect(preview(s,'build-A2').reason).toBe('')
})
it('leaves purchase action above collapsed operational data',()=>{
  const card=projectCard('gate','Gate B2','Ready','Lakeside','<button>Buy</button>','Gate fees')
  expect(card).toContain('Gate fees')
  expect(card).not.toMatch(/<details[^>]* open/)
  expect(card.indexOf('Buy')).toBeLessThan(card.indexOf('Advanced details'))
})
