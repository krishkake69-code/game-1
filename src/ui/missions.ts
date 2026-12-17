import {setHidden,setText} from './dom'
import {tiers,tierRequirements} from '../simulation/tiers'
import {opportunities,acceptEvent,matchesEvent,eventWindow,type EventKind} from '../simulation/events'
import {achievementIds,achievements} from '../simulation/achievements'
import {missionValue,acceptContract,claimMission,CONTRACTS,MISSIONS,nextMission,type MissionAction} from '../simulation/missions'
import type {Airport} from '../simulation/airport'

const money=(n:number)=>'$'+n.toLocaleString('en-US')

export function setupMissions(
  s:Airport,
  changed:(message:string)=>void,
  onAction:(action:MissionAction|'Runways'|'Gates'|'Terminals')=>void
){
  const $= (id:string)=>document.getElementById(id)!
  const panel=$('missionsPanel') as HTMLDialogElement
  const content=$('missionsContent')
  let last=''

  function refresh(force=false){
    const rec=nextMission(s)
    const hud=$('missionHud')
    if(rec){
      const val=Math.min(rec.target,missionValue(s,rec)),ready=val>=rec.target
      setText(hud,`${rec.title} · ${val.toLocaleString('en-US')}/${rec.target.toLocaleString('en-US')}`)
      const claimBtn=$('missionClaim') as HTMLButtonElement
      setHidden(claimBtn,!ready)
      if(ready&&claimBtn.dataset.id!==rec.id){claimBtn.textContent=`Claim +${money(rec.reward)}`;claimBtn.dataset.id=rec.id}
    }else{
      setText(hud,'All '+MISSIONS.length+' missions complete')
      setHidden($('missionClaim'),true)
    }

    if(!panel.open)return
    const key=[
      s.fleet.map(a=>[a.gate,a.route,a.grounded,a.shop>0].join()).join(),s.suspended.join(),eventWindow(s),s.offer?.kind,s.offer?.window,s.missions.claimed.length,
      s.missions.activeContract?.id??'',
      s.missions.activeContract?.progress??0,
      s.missions.completedContracts.length,
      s.tier,s.infrastructure.runway,s.flights,s.delivered,s.level,s.pier,s.secondGate,s.infrastructure.east,s.cash
    ].join('/')
    if(!force&&last===key)return
    last=key

    const active=s.missions.activeContract
    const contractHtml=`<h3>Flight contracts <small>(Max 1 active)</small></h3><div class="missionList">`+CONTRACTS.map(c=>{
      const done=s.missions.completedContracts.includes(c.id)
      const isCur=active?.id===c.id
      const prog=isCur?active!.progress:done?c.target:0
      const btn=done?'<button disabled>Completed</button>'
        :isCur?`<button disabled>Active · ${prog}/${c.target}</button>`
        :active?'<button disabled>Contract active</button>'
        :`<button data-contract="${c.id}">Accept · +${money(c.reward)}</button>`
      return `<article class="opsRow"><div class="opsHead"><b>CONTRACT</b><span>${c.title}</span><strong class="opsPhase">+${money(c.reward)}</strong></div><div class="opsSub">${c.description} (${prog}/${c.target})</div><div class="opsBtns">${btn}</div></article>`
    }).join('')+'</div>'

    const missionHtml=`<h3>Missions (${s.missions.claimed.length}/${MISSIONS.length})</h3><div class="missionList">`+MISSIONS.map(m=>{
      const claimed=s.missions.claimed.includes(m.id)
      const val=Math.min(m.target,missionValue(s,m)),ready=!claimed&&val>=m.target
      const btn=claimed?'<button disabled>Claimed</button>'
        :ready?`<button data-claim="${m.id}">Claim +${money(m.reward)}</button>`
        :`<button data-go="${m.action}">Go →</button>`
      return `<article class="opsRow"><div class="opsHead"><b>${m.tier.toUpperCase()}</b><span>${m.title}</span><strong class="opsPhase">${val.toLocaleString('en-US')}/${m.target.toLocaleString('en-US')}</strong></div><div class="opsSub">${m.description} · Reward ${money(m.reward)}</div><div class="opsBtns">${btn}</div></article>`
    }).join('')+'</div>'

    const level=s.tier??1,next=tiers[level]
    const rows=tierRequirements(s,level)
    const goal=rows.find(r=>r.value<r.target)
    const advice=goal?'Next · '+goal.label+' '+goal.value+' / '+goal.target:''
    const benefits=['','Premium lounge and domestic routes','Crown expansion and Sound Bank','Overseas routes, duty-free and logistics','Highest permanent service fee']
    $('tierRoadmap').innerHTML='<h3>Tier '+level+' · '+tiers[level-1].name+'</h3><p>Service charges: $'+(6+tiers[level-1].serviceBonus)+' per passenger.</p>'+(next?'<h4>Next · '+next.name+'</h4><p>'+advice+' · '+benefits[level]+'</p>':'<h4>Global certification complete · keep optimizing your airport.</h4>')+
      (!next?'':rows.map(r=>'<div class="tierGoal"><span>'+r.label+'</span><progress aria-label="'+r.label+'" value="'+Math.min(r.value,r.target)+'" max="'+r.target+'"></progress><b>'+Math.min(r.value,r.target)+'/'+r.target+'</b>'+(r.value>=r.target?' ✓':' <button data-tier-action="'+r.action+'">Manage</button>')+'</div>').join('')+'<p>Advancement adds $1 in service charges per passenger.</p>')+
      (level<4?'<p><b>Global Mega Airport · Future goal</b> · Tier 5 requires international service, twelve gates and cargo deliveries.</p>':'')
    $('titles').innerHTML=['Short','Medium','Long'].map((h,i)=>
      `<h3>${h}-term · ${['Establish regional service','Develop the concourse and network','Build an international network'][i]}</h3>`+
      achievementIds.filter(id=>achievements[id].horizon===h).map(id=>{
        const a=achievements[id],earned=s.onboarding.achievements.includes(id)
        return `<p><strong>${a.title}</strong> · ${earned?'Earned':a.value(s).toLocaleString()+'/'+a.target.toLocaleString()}<br>${a.detail}</p>`
      }).join('')).join('')
    const booked=s.offer?.window===eventWindow(s)
    const events=(Object.keys(opportunities) as EventKind[]).map(kind=>{
      const def=opportunities[kind],eligible=s.fleet.some(a=>matchesEvent(s,a,kind))
      return `<article class="opsRow"><strong>${def.name}</strong><p>${def.detail}</p><button data-event="${kind}" ${booked||!eligible?'disabled':''}>${booked?(s.offer?.kind===kind?'Booked':'Another event booked'):eligible?'Accept opportunity':'Requirements unmet'}</button></article>`
    }).join('')
    content.innerHTML=contractHtml+missionHtml+'<h3>Local opportunities</h3><p>Choose one per three minutes of airport operations. Qualifying flights receive the benefit when dispatched during this window.</p>'+events
  }

  $('tierRoadmap').onclick=e=>{
    const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-tier-action]')
    if(b){panel.close();onAction(b.dataset.tierAction as Parameters<typeof onAction>[0])}
  }
  content.onclick=e=>{
    const b=(e.target as HTMLElement).closest('button')
    if(!b||b.disabled)return
    if(b.dataset.event){
      const kind=b.dataset.event as EventKind
      if(acceptEvent(s,kind)){changed(opportunities[kind].name+' booked');refresh(true)}
    }else if(b.dataset.claim){
      const id=b.dataset.claim,def=MISSIONS.find(m=>m.id===id)
      if(claimMission(s,id)){changed(`Mission complete · +${money(def!.reward)}`);refresh(true)}
    }else if(b.dataset.contract){
      const id=b.dataset.contract,def=CONTRACTS.find(c=>c.id===id)
      if(acceptContract(s,id)){changed(`Contract accepted · ${def!.title}`);refresh(true)}
    }else if(b.dataset.go){
      panel.close()
      onAction(b.dataset.go as MissionAction)
    }
  }

  $('missionClaim').onclick=()=>{
    const id=$('missionClaim').dataset.id
    if(id&&claimMission(s,id)){
      const def=MISSIONS.find(m=>m.id===id)
      changed(`Mission complete · +${money(def!.reward)}`)
      refresh(true)
    }
  }
  $('missionsOpen').onclick=()=>{panel.showModal();refresh(true)}
  $('missionsClose').onclick=()=>panel.close()
  return {refresh}
}
