import {standing} from '../simulation/league'
import {icon} from './icons'
import {present,setText} from './dom'
import {tiers,tierRequirements} from '../simulation/tiers'
import {opportunities,acceptEvent,eventPreview,eventRemaining,type EventKind} from '../simulation/events'
import {achievementIds,achievements} from '../simulation/achievements'
import {missionValue,withdrawContract,acceptContract,claimMission,CONTRACTS,MISSIONS,nextMission,type MissionAction} from '../simulation/missions'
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
  let last='',rankTime=-1,rankCash=-1

  function refresh(force=false){
    const rec=nextMission(s)
    const readyToClaim=!!rec&&missionValue(s,rec)>=rec.target
    $('missionsOpen').classList.toggle('rewardReady',!!s.offline?.pending||readyToClaim||!$('bonus').hidden)
    if(!panel.open)return
    if(force||rankCash!==s.cash||s.elapsed-rankTime>=10){
      setText($('leagueRank'),'World #'+standing(s).rank)
      rankTime=s.elapsed;rankCash=s.cash
    }
    const remaining=eventRemaining(s),booked=remaining>0
    const countdown=Math.ceil(remaining/10)+'s left'
    const timer=$('offerTime')
    if(timer)setText(timer,countdown)
    const key=[
      s.fleet.map(a=>[a.gate,a.route,a.grounded,a.shop>0].join()).join(),s.suspended.join(),booked,s.offer?.kind,s.offer?.window,s.missions.claimed.length,
      s.missions.activeContract?.id??'',
      s.missions.activeContract?.progress??0,
      s.missions.completedContracts.length,
      s.tier,s.infrastructure.runway,s.flights,s.delivered,s.level,s.pier,s.secondGate,s.infrastructure.east,s.cash
    ].join('/')
    if(!force&&last===key)return
    last=key

    const active=s.missions.activeContract
    const contractHtml=`<h3><small>Choose one at a time</small></h3><div class="missionList">`+CONTRACTS.map(c=>{
      const done=s.missions.completedContracts.includes(c.id)
      const isCur=active?.id===c.id
      const prog=isCur?active!.progress:done?c.target:0
      const btn=done?'<button disabled>Completed</button>'
        :isCur?`<button disabled>Active · ${prog}/${c.target}</button>`
        :active?'<button disabled>Contract active</button>'
        :`<button data-contract="${c.id}">Accept contract</button>`
      const scheduled=s.fleet.some(a=>a.model!=='titan'&&a.gate&&!a.shop&&!a.grounded&&!s.suspended.includes(a.route)&&c.matches(a)>0)
      const needsService=!done&&!scheduled
      const action=c.id==='efficient_op'?'fleet':'routes'
      const help=needsService?`<button data-go="${action}">${action==='fleet'?'Check condition':'Choose a route'}</button>`:''
      const release=isCur?`<details class="release"><summary>Release slot</summary><button data-release="${c.id}">End contract · discard ${prog}/${c.target} progress</button></details>`:''
      return `<article class="opsRow"><div class="opsHead"><b>CONTRACT</b><span>${c.title}</span><strong class="opsPhase">+${money(c.reward)}</strong></div><div class="opsSub">${c.description} (${prog}/${c.target})${needsService?" · Schedule a matching flight":""}</div><div class="opsBtns">${btn}${help}</div>${release}</article>`
    }).join('')+'</div>'

    const missionCards=MISSIONS.map(m=>{
      const claimed=s.missions.claimed.includes(m.id)
      const val=Math.min(m.target,missionValue(s,m)),ready=!claimed&&val>=m.target
      const label=m.description.replace('Complete 3 departures','Complete 3 flights').replace('Reclaim the East apron','Expand the east island').replace(/stands?/gi,w=>w.endsWith('s')?'gates':'gate').replace(/certification/gi,'airport level')
      const btn=claimed?'<button disabled>Claimed</button>'
        :ready?`<button data-claim="${m.id}">Claim +${money(m.reward)}</button>`
        :`<button data-go="${m.action}">${m.action==='operations'?'See flights':m.action==='concourse'?'Build facilities':m.action==='dealership'?'Shop planes':'Go →'}</button>`
      return `<article class="opsRow goalCard"><small>${m===rec?'Current goal':m.tier}</small>
        <h3>${icon('trophy')}${label}</h3>
        <div class="goalMeter"><progress aria-label="${label}" value="${val}" max="${m.target}"></progress><b>${val.toLocaleString()} / ${m.target.toLocaleString()}</b></div>
        <div class="opsBtns">${!ready&&!claimed?'<strong>+'+money(m.reward)+'</strong>':''}${btn}</div></article>`
    })
    const recommended=rec?missionCards.splice(MISSIONS.indexOf(rec),1)[0]:''
    const missionHtml='<details class="moreGoals"><summary>More goals · '+s.missions.claimed.length+' of '+MISSIONS.length+' claimed</summary><div class="missionList">'+missionCards.join('')+'</div></details>'

    const level=s.tier??1,next=tiers[level]
    const rows=tierRequirements(s,level)
    const pending=rows.filter(r=>r.value<r.target)
    const goal=pending.find(r=>r.action!=='operations'&&r.action!=='fleet')??pending[0]
    setText($('roadmap').querySelector('summary')!,next?'Roadmap · '+next.name+' · '+(rows.length-pending.length)+'/'+rows.length:'Global Mega Airport · Achievements')
    const advice=goal?'Next · '+goal.label+' '+goal.value+' / '+goal.target:''
    const benefits=['','Premium lounge and domestic routes','Crown expansion and Sound Bank','Overseas routes, duty-free and logistics','Highest permanent service fee']
    $('tierRoadmap').innerHTML='<h3>Airport level '+level+' · '+tiers[level-1].name+'</h3><p>Service charges: $'+(6+tiers[level-1].serviceBonus)+' per passenger.</p>'+(next?'<h4>Next · '+next.name+'</h4><p>'+advice+' · '+benefits[level]+'</p>':'<h4>Top level reached · keep optimizing your airport.</h4>')+
      (!next?'':rows.map(r=>'<div class="tierGoal"><span>'+r.label+'</span><progress aria-label="'+r.label+'" value="'+Math.min(r.value,r.target)+'" max="'+r.target+'"></progress><b>'+Math.min(r.value,r.target)+'/'+r.target+'</b>'+(r.value>=r.target?' ✓':' <button data-tier-action="'+r.action+'">Manage</button>')+'</div>').join('')+'<p>Advancement adds $1 in service charges per passenger.</p>')+
      (level<4?'<p><b>Global Mega Airport · Future goal</b> · Level 5 needs international service, twelve gates and cargo deliveries.</p>':'')
    $('titles').innerHTML=['Short','Medium','Long'].map((h,i)=>
      `<h3>${h}-term · ${['Establish regional service','Develop the concourse and network','Build an international network'][i]}</h3>`+
      achievementIds.filter(id=>achievements[id].horizon===h).map(id=>{
        const a=achievements[id],earned=s.onboarding.achievements.includes(id)
        return `<p><strong>${a.title}</strong> · ${earned?'Earned':a.value(s).toLocaleString()+'/'+a.target.toLocaleString()}<br>${a.detail}</p>`
      }).join('')).join('')
    const events=(Object.keys(opportunities) as EventKind[]).map(kind=>{
      const def=opportunities[kind],preview=eventPreview(s,kind)
      const example=preview?`<small>Estimate at ${preview.gate} · ${preview.extra?'+'+preview.extra+' passengers · ':''}+${money(preview.net)} net per qualifying flight</small>`:''
      return `<article class="opsRow"><strong>${def.name}</strong><p>${def.detail}</p>${example}<div class="opsBtns"><button data-event="${kind}" ${booked||!preview?'disabled':''}>${booked?(s.offer?.kind===kind?'Booked':'Another event booked'):preview?'Accept opportunity':'Requirements unmet'}</button></div></article>`
    }).join('')
    const status=booked?opportunities[s.offer!.kind].name+' · <span id="offerTime">'+countdown+'</span>':'Choose one for three simulation minutes.'
    const expanded=content.querySelector<HTMLDetailsElement>('.moreGoals')?.open
    const releasing=content.querySelector<HTMLDetailsElement>('.release')?.open
    const offers=content.querySelector<HTMLDetailsElement>('#events')?.open
    const contracts=content.querySelector<HTMLDetailsElement>('#contracts')?.open
    content.innerHTML=recommended+missionHtml+
      '<details id="events" '+(offers?'open':'')+'><summary>Events'+(booked?' · Active':'')+'</summary><div>'+status+' Applies to matching new flights.</div>'+events+'</details>'+
      '<details id="contracts" '+(contracts?'open':'')+'><summary>Flight contracts'+(active?' · Active':'')+'</summary>'+contractHtml+'</details>'
    if(expanded)content.querySelector<HTMLDetailsElement>('.moreGoals')!.open=true
    const release=content.querySelector<HTMLDetailsElement>('.release')
    if(releasing&&release)release.open=true
  }

  $('tierRoadmap').onclick=e=>{
    const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-tier-action]')
    if(b){panel.close();onAction(b.dataset.tierAction as Parameters<typeof onAction>[0])}
  }
  content.onclick=e=>{
    const b=(e.target as HTMLElement).closest('button')
    if(!b||b.disabled)return
    if(b.dataset.release){
      if(withdrawContract(s,b.dataset.release)){changed('Contract released · Slot available');refresh(true)}
    }else if(b.dataset.event){
      const kind=b.dataset.event as EventKind
      if(acceptEvent(s,kind)){changed(opportunities[kind].name+' booked');refresh(true)}
    }else if(b.dataset.claim){
      const id=b.dataset.claim,def=MISSIONS.find(m=>m.id===id)
      if(claimMission(s,id)){changed(`Goal complete · +${money(def!.reward)}`);refresh(true)}
    }else if(b.dataset.contract){
      const id=b.dataset.contract,def=CONTRACTS.find(c=>c.id===id)
      if(acceptContract(s,id)){changed(`Contract accepted · ${def!.title}`);refresh(true)}
    }else if(b.dataset.go){
      panel.close()
      onAction(b.dataset.go as MissionAction)
    }
  }

  $('missionsOpen').onclick=()=>{present(panel);refresh(true)}
  $('missionsClose').onclick=()=>panel.close()
  return {refresh}
}
