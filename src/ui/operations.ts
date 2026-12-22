import {present} from './dom'
import {freightStatus} from '../simulation/logistics'
import {terminalCrew} from '../simulation/fleet'
import {demandPercent,factorKeys} from '../simulation/reputation'
import {built,clock,gateIds,type Gate} from '../simulation/infrastructure'
import {atGate,models,quote,routes} from '../simulation/fleet'
import {arrivalLanes,roomCount} from '../simulation/concourse'
import {onMovementArea,performOp,phases,progress,type Airport,type Phase} from '../simulation/airport'
import {eligibleOp,OP_ACTIONS} from '../simulation/operations'
import {satisfaction} from '../simulation/satisfaction'

const money=(n:number)=>'$'+n.toLocaleString('en-US')

export function setupOperations(
  s:Airport,
  labels:Record<Phase,string>,
  changed:(message:string)=>void,
  focusGate:(g:Gate)=>void
){
  const $= (id:string)=>document.getElementById(id)!
  const panel=$('opsPanel') as HTMLDialogElement
  const content=$('opsContent')
  let last='',lastSettlement=-1

  function bottleneck(){
    const arrivals=2*(arrivalLanes(s,terminalCrew(s,false).baggage))
    const boarding=2*(s.level+roomCount(s,'kiosk')+terminalCrew(s,false).checkin)
    const open=gateIds.filter(g=>built(s,g))
    const waitingMove=open.filter(g=>{
      const f=clock(s,g)
      return (f.phase==='BOARDING'||f.phase==='DEPARTED')&&open.some(o=>o!==g&&onMovementArea(clock(s,o)))
    }).length
    const lowCond=open.map(g=>atGate(s,g)).find(a=>a&&a.condition<50)
    if(arrivals<boarding)return `Bottleneck: Baggage claim (${arrivals} vs ${boarding} people/s boarding).`
    if(boarding<arrivals)return `Bottleneck: Boarding (${boarding} vs ${arrivals} people/s arrivals).`
    if(waitingMove>0)return 'Runway busy. Waiting aircraft move automatically.'
    if(lowCond)return `SB ${String(lowCond.id).padStart(3,'0')} is at ${lowCond.condition}% condition — consider maintenance.`
    return `Terminal A lanes balanced (${arrivals} people/s arrivals & boarding).`
  }

  function refresh(force=false){
    const r=s.reputation
    if(lastSettlement!==r.last||force){
      lastSettlement=r.last
      $('repBadge').textContent='Rep '+r.score+'/100'
      const status=r.score>=90?'Distinguished':r.score>=70?'Established':r.score>=45?'Trusted':r.score>=25?'Developing':'Emerging'
      const labels={satisfaction:'Passenger satisfaction',reliability:'Departure reliability',service:'Service quality',efficiency:'Processing efficiency'}
      const f=r.history.at(-1)
      let summary='<strong>'+r.score+'/100 · '+status+' airport</strong><p>Last change '+(r.delta>0?'+':'')+r.delta+' · Future route demand '+demandPercent(r.score)+'%</p>'
      if(f){
        summary+='<dl>'+factorKeys.map(k=>'<div><dt>'+labels[k]+'</dt><dd>'+Math.round(r.history.reduce((n,v)=>n+v[k],0)/r.history.length)+'/100</dd></div>').join('')+'</dl>'+
          '<p>Average of '+r.history.length+' departures. Latest at '+f.gate+': '+f.pax+' passengers, '+(f.processing/10).toFixed(1)+'s processing, '+(f.hold/10).toFixed(1)+'s clearance wait, '+(f.condition===undefined?'':f.condition+'% aircraft condition, ')+f.serviceTypes+' service types.</p>'
        summary+='<p>'+(f.condition!==undefined&&f.condition<65?'Schedule maintenance for this aircraft. ':'')+(f.hold>100?'Space departures using extended layovers. ': '')+
          (f.efficiency<75?'Add check-in or baggage lanes at this terminal. ': '')+
          (f.serviceTypes<4?'Fit an unused facility type to improve service variety. ':f.satisfaction<80?'Check fleet condition and balance terminal lanes. ':'Maintain service coverage and aircraft condition.')+'</p>'
      }else summary+='<p>'+ (r.last?'Starting assessment based on '+r.last+' prior departures. ':'')+'Factor measurements begin with the first full rotation under this rating system.</p>'
      $('repReport').innerHTML=summary
    }
    if(!panel.open)return
    const open=gateIds.filter(g=>built(s,g))
    const key=open.map(g=>{
      const f=clock(s,g),a=atGate(s,g),op=eligibleOp(s,g)
      return [g,a?.id??0,a?.condition??0,f.phase,op??'-'].join(':')
    }).join('|')+'/'+s.infrastructure.terminalB?.level+'/'+s.infrastructure.terminalB?.rooms.map(r=>r?.kind).join()+'/'+s.level+'/'+s.rooms.filter(Boolean).length+'/'+s.staff.checkin+'/'+s.staff.baggage+'/'+s.harborStaff?.checkin+'/'+s.harborStaff?.baggage

    if(force||last!==key){
      last=key
      const sat=satisfaction(s)
      const c=s.infrastructure.terminalC
      const crown=c?'<small>Crown C · '+2*arrivalLanes(c,terminalCrew(s,'C').baggage)+' arrivals/s · '+2*(c.level+roomCount(c,'kiosk')+terminalCrew(s,'C').checkin)+' boarding/s</small>':''
      const harbor=s.infrastructure.terminalB
      const local=harbor?'<small>Harbor B · '+2*(arrivalLanes(harbor,terminalCrew(s,true).baggage))+' arrivals/s · '+2*(harbor.level+roomCount(harbor,'kiosk')+terminalCrew(s,true).checkin)+' boarding/s · local staff</small>':''
      const expanded=content.querySelector('details')?.open
      content.innerHTML=`<div class="opsBanner">Passenger happiness · ${sat.score}%<details class="extra" ${expanded?'open':''}><summary>Advanced details</summary><div>${bottleneck()}</div><small>${sat.summary}</small>${local}${crown}</details></div>`+open.map(g=>{
        const f=clock(s,g),a=atGate(s,g),op=eligibleOp(s,g)
        const pct=Math.round(100*(phases.indexOf(f.phase)+progress(s,0,f))/phases.length)
        const net=a?quote(s,a).net:0
        const title=a?`SB ${String(a.id).padStart(3,'0')} · ${models[a.model].name}`:'Gate available'
        const route=a?`${routes[a.route].name} · +${money(net)} est.`:'Assign in Flights'
        const opBtn=op
          ?`<button data-op="${g}:${op}">${OP_ACTIONS[op].label} <small>${OP_ACTIONS[op].benefit}</small></button>`
          :(a?`<button disabled>${f.phase==='DEPARTED'?'Between flights':'Action used'}</button>`:'')
        return `<article class="opsRow" data-gate="${g}">
          <div class="opsHead"><b>GATE ${g}</b><span>${title}</span><strong class="opsPhase">${a?(a.model==='titan'?freightStatus(f.phase)??labels[f.phase]:labels[f.phase]):'Idle'}</strong></div>
          <div class="opsSub">${route}<span data-screen="${g}"></span></div>
          <div class="opsTrack"><i style="width:${pct}%"></i></div>
          <div class="opsBtns"><button data-focus="${g}">Find gate</button>${opBtn}</div>
        </article>`
      }).join('')
    }
    {
      for(const g of open){
        const f=clock(s,g),bar=content.querySelector<HTMLElement>(`.opsRow[data-gate="${g}"] .opsTrack i`)
        const display=content.querySelector<HTMLElement>('[data-screen="'+g+'"]'),cleared=Math.floor((atGate(s,g)?.screening??0)/10)
        const border=atGate(s,g)?.clearance
        if(display)display.textContent=border?' · Check-in '+Math.floor(border.checked/10)+' · Security '+Math.floor(border.screened/10)+' · Immigration '+Math.floor(border.admitted/10):cleared?' · '+cleared+' pre-screened':''
        if(bar)bar.style.width=Math.round(100*(phases.indexOf(f.phase)+progress(s,0,f))/phases.length)+'%'
      }
    }
  }

  content.onclick=e=>{
    const b=(e.target as HTMLElement).closest('button')
    if(!b||b.disabled)return
    if(b.dataset.focus){
      panel.close()
      focusGate(b.dataset.focus as Gate)
      return
    }
    if(b.dataset.op){
      const [g,kind]=b.dataset.op.split(':') as [Gate,keyof typeof OP_ACTIONS]
      if(performOp(s,g,kind)){
        changed(`${OP_ACTIONS[kind].label} · Gate ${g}`)
        refresh(true)
      }
    }
  }

  $('opsOpen').onclick=()=>{present(panel);refresh(true)}
  $('opsClose').onclick=()=>panel.close()
  return {refresh}
}
