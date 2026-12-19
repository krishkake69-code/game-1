import {shortfall} from './cards'
import {expansionPath} from './projects'
import {nextMission,missionValue,CONTRACTS} from '../simulation/missions'
import {UPGRADE,type Airport} from '../simulation/airport'
import {GATE_COST,catalog} from '../simulation/concourse'
import {OP_ACTIONS,type OpKind} from '../simulation/operations'

const money=(n:number)=>'$'+n.toLocaleString('en-US')
export {shortfall}

// The guide points at the same controls as the HUD. It never pays or buys directly.
export function guideStep(s:Airport,op:OpKind|null){
  const step=s.onboarding.step
  if(step<=1&&op)return {target:'boost',text:'Tap the plane → '+OP_ACTIONS[op].label}
  if(step<=2)return {target:'officeOpen',text:'Earn money automatically. Watch your flight.'}
  if(step===3){
    const first=s.flights===1?s.book.recent.find(e=>e.receipt):undefined
    const earnings=first?'Flight profit '+money(first.amount)+'. ':''
    return {target:'buildMenu',text:earnings+'Build a facility from '+money(catalog.kiosk.cost)}
  }
  if(step===4)return {target:'details',text:'Upgrade Terminal A · '+(shortfall(s.cash,UPGRADE)||money(UPGRADE))}
  if(step===5)return {target:'gate',text:'Open gate B2 with plane · '+(shortfall(s.cash,GATE_COST)||money(GATE_COST))}
  return {target:'guideClaim',text:'Collect your guide bonus.'}
}

export function returnGoal(s:Airport){
  if(!s.fleet.some(a=>a.gate&&!a.grounded&&!a.shop&&!s.suspended.includes(a.route)))
    return 'Flights → Check grounded aircraft and paused routes.'
  const m=nextMission(s)
  if(m&&missionValue(s,m)>=m.target)return 'Goals → Claim '+money(m.reward)+' for '+m.title+'.'
  const active=s.missions.activeContract,contract=CONTRACTS.find(c=>c.id===active?.id)
  if(contract&&active)return 'Goals → '+contract.title+' · '+active.progress+'/'+contract.target+'.'
  return m?'Next · '+m.description.replace('departures','flights')+' · '+missionValue(s,m)+'/'+m.target+'.':'Goals → Compare local opportunities for your fleet.'
}

// Reuse pending missions and the construction preview. This never changes the save.
export function recommendation(s:Airport){
  if(!s.fleet.some(a=>a.gate&&!a.grounded&&!a.shop&&!s.suspended.includes(a.route)))return 'fleet'
  const m=nextMission(s)
  if(m&&missionValue(s,m)>=m.target)return 'goals'
  const path=expansionPath(s)
  const step=path.find(p=>!p.done&&p.available)
  if(step)return step.id
  if(path.some(p=>!p.done)&&s.tier!==5)return 'levels'
  return m?'goals':''
}
