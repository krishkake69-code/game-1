// Throwaway states following tests/{presentation,world-play,airside}.spec.ts.
import { initial, tick, decode, upgrade, type Airport } from '../src/simulation/airport'
import { openGate } from '../src/simulation/concourse'
import { beginBuild } from '../src/simulation/building'
import { buildHarbor } from '../src/simulation/infrastructure'
import { bookVisit } from '../src/simulation/visits'
import { repairCost } from '../src/simulation/fleet'
import { hub } from '../tests/hub'
import { maximum } from '../tests/maximum'

function advance(s: Airport, count: number) {
  for (let i = 0; i < count; i++) tick(s)
}

export function frames() {
  const shots: { name: string, data: string, width: number, height: number }[] = []
  function add(name: string, s: Airport, width = 1920, height = 1080) {
    const copy = structuredClone(s)
    Object.assign(copy.onboarding, { done: true, step: 6, pending: [] })
    const data = JSON.stringify(copy)
    if (!decode(JSON.parse(data))) throw Error(name)
    shots.push({ name, data, width, height })
  }
  const flight = initial()
  function at(name: string, phase: Airport['phase'], elapsed: number) {
    for (let i = 0; i < 1600; i++) {
      if (flight.phase === phase && flight.ticks === elapsed) return add(name, flight)
      tick(flight)
    }
    throw Error(name)
  }
  at('05a-landing', 'LANDING', 4)
  at('05b-taxi', 'TAXI_TO_GATE', 28)
  at('01-starter', 'PARKED', 1)
  at('04-takeoff', 'TAKEOFF', 42)
  const developed = hub(), full = maximum()
  advance(developed, 1200)
  advance(full, 1200)
  add('02-developed', developed, 800, 1200)
  add('03-maximum', full)
  const service = initial()
  service.fleet[0].condition = 40
  service.phase = 'DEPARTED'
  if (!bookVisit(service, 1, repairCost(service.fleet[0]))) throw Error('booking')
  advance(service, 116)
  add('06-hangar', service, 800, 800)
  const works = initial()
  works.cash = 125000
  works.flights = 1
  upgrade(works)
  openGate(works)
  advance(works, 2200)
  if (!beginBuild(works, 'build-east', 12000)) throw Error('east')
  advance(works, 210)
  add('08-expansion', works)
  advance(works, 250)
  if (!buildHarbor(works, 'land') || !beginBuild(works, 'harbor-terminal', 22000)) throw Error('terminal')
  advance(works, 345)
  add('07-construction', works)
  add('09-league', initial(), 800, 1200)
  add('10-overview', developed, 800, 800)
  return shots.sort((a,b) => a.name.localeCompare(b.name))
}
