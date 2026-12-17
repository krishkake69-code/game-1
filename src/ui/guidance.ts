import {nextMission,missionValue,CONTRACTS} from '../simulation/missions'
import {UPGRADE,type Airport} from '../simulation/airport'
import {GATE_COST,catalog} from '../simulation/concourse'
import {OP_ACTIONS,type OpKind} from '../simulation/operations'

const money=(n:number)=>'$'+n.toLocaleString('en-US')
export function shortfall(cash:number,price:number){
  return cash<price?'Need '+money(price-cash)+' more':''
}

// The guide points at the same controls as the HUD. It never pays or buys directly.
export function guideStep(s:Airport,op:OpKind|null){
  const step=s.onboarding.step
  if(step<=1&&op)return {target:'boost',text:OP_ACTIONS[op].label+' → Speed up your first departure'}
  if(step<=2){
    if(!s.rooms.some(Boolean))return {target:'buildMenu',text:'Departure pays automatically. Compare bays in Build concourse.'}
    return {target:'details',text:'Departure pays automatically. Check Manage terminal.'}
  }
  if(step===3)return {target:'buildMenu',text:'Build concourse → Café for sales or faster check-in for '+money(catalog.kiosk.cost)}
  if(step===4)return {target:'details',text:'Manage terminal → +2 passengers/s each way · '+(shortfall(s.cash,UPGRADE)||money(UPGRADE))}
  if(step===5)return {target:'buildMenu',text:'Build concourse → B2 with aircraft · '+(shortfall(s.cash,GATE_COST)||money(GATE_COST))}
  return {target:'guideClaim',text:'Claim your guide bonus below.'}
}

export function returnGoal(s:Airport){
  if(!s.fleet.some(a=>a.gate&&!a.grounded&&!a.shop&&!s.suspended.includes(a.route)))
    return 'Flight office → Check grounded aircraft and suspended routes.'
  const m=nextMission(s)
  if(m&&missionValue(s,m)>=m.target)return 'Missions → Claim '+money(m.reward)+' for '+m.title+'.'
  const active=s.missions.activeContract,contract=CONTRACTS.find(c=>c.id===active?.id)
  if(contract&&active)return 'Missions → '+contract.title+' · '+active.progress+'/'+contract.target+'.'
  return m?'Next · '+m.description+' · '+missionValue(s,m)+'/'+m.target+'.':'Missions → Compare local opportunities for your fleet.'
}
