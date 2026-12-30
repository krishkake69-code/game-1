import {createCrazyGames} from './platform/crazygames'
import {createGameDistribution} from './platform/gamedistribution'
import {accelerateBuild,beginBuild,BUILD_ACCEL_TICKS,buildSeconds,canAccelerateBuild,jobAt,conflictsWithBuild} from './simulation/building'
import {visitStatus} from './simulation/visits'
import {configure} from './ui/choice'
import {leagueAction} from './ui/league'
import type {Action} from './ui/worldActions'
import {passMessage,recordLeague} from './simulation/league'
import {setupFullscreen} from './ui/fullscreen'
import {serviceAtGate} from './ui/worldActions'
import {compactMap,setupSuggestion} from './ui/suggestion'
import {picture} from './ui/cards'
import {present,panelHistory} from './ui/dom'
import {projectPoint} from './ui/projects'
import {runways} from './config/runway'
import {guideStep,shortfall,returnGoal} from './ui/guidance'
import {Resolution} from './rendering/resolution'
import {setText,setHidden,setDisabled} from './ui/dom'
import {freightStatus} from './simulation/logistics'
import {recordProjects} from './simulation/missions'
import {routeRequirement,terminalCrew} from './simulation/fleet'
import {tiers,tierRequirements} from './simulation/tiers'
import {thresholds} from './simulation/reputation'
import {playtest} from './platform/playtest'
import {collectAway,markTime,returnFromBreak} from './simulation/offline'
import {recordAchievements} from './simulation/achievements'
import {readPreferences,storePreferences,presets,type Quality} from './platform/preferences'
import {soundscape} from './platform/sound'
import {built,clock,gateIds,parcelCost,stands,type Gate} from './simulation/infrastructure'
import {atGate,compatible,repairCost,gateGrade,manifest,models,routes} from './simulation/fleet'
import './style.css'
import './play.css'
import {office} from './ui/office'
import {arrivalLanes,roomCount} from './simulation/concourse'
import {setupPlanner} from './ui/planner'
import {createWorld} from './rendering/world'
import {load,save} from './platform/save'
import {boostGate,performOp,TICK,UPGRADE,phases,progress,tick,passengers,type Phase} from './simulation/airport'
import {claimOnboarding,ONBOARDING_REWARDS,replayOnboarding,skipOnboarding,syncOnboarding} from './simulation/onboarding'
import {eligibleOp,OP_ACTIONS} from './simulation/operations'
import {setupOperations} from './ui/operations'
import {setupMissions} from './ui/missions'
import {icon} from './ui/icons'

const el=(id:string)=>document.getElementById(id)!
const button=(id:string)=>el(id) as HTMLButtonElement
const money=(n:number)=>'$'+n.toLocaleString('en-US')
const compactCash=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1})
const labels:Record<Phase,string>={APPROACH:'Final approach',LANDING:'Landing roll',TAXI_TO_GATE:'Taxiing to gate',PARKED:'At gate',DISEMBARKING:'Arrivals processing',SERVICING:'Ground service',BOARDING:'Boarding',PUSHBACK:'Pushback',TAXI_TO_RUNWAY:'Taxiing to runway',TAKEOFF:'Taking off',DEPARTED:'Flight complete'}
for(const node of document.querySelectorAll<HTMLElement>('[data-icon]'))node.innerHTML=icon(node.dataset.icon!)
el('terminalArt').innerHTML=picture('terminal')
const s=load(),panel=el('panel') as HTMLDialogElement
const prefs=readPreferences(matchMedia('(prefers-reduced-motion: reduce)').matches)
const audio=soundscape(prefs)
const platform=import.meta.env.MODE==='crazygames'?createCrazyGames():undefined
const gd=import.meta.env.MODE==='gamedistribution'?createGameDistribution():undefined
let paused=false,hostMuted=false,adPaused=false,startPaused=false
const effectivePaused=()=>paused||adPaused||startPaused
let resetFrameClock=()=>{}
function syncAudio(){audio.active(!hostMuted&&!effectivePaused()&&!document.hidden)}
const input=(id:string)=>el(id) as HTMLInputElement
const quality=button('quality')
configure(quality,()=>Object.keys(presets).map(value=>({value})),prefs.quality,'camera')
const preferences=el('preferences') as HTMLDetailsElement
const fps=el('fps')
let sampleStart=0,rendered=0
function resetFps(){
  rendered=sampleStart=0
  fps.hidden=!prefs.showFps
  if(prefs.showFps)setText(fps,'– FPS')
}
input('showFps').checked=prefs.showFps
resetFps()
let settingsOnly=false,wasExpanded=false
function settingsView(direct:boolean){
  settingsOnly=direct
  panel.classList.toggle('settingsOnly',direct)
  el('settingsTitle').hidden=!direct
  panel.setAttribute('aria-label',direct?'Settings':'Terminal management')
  // Keep the original positive audio switch in Terminal management.
  setText(el('audioLabel'),direct?'Mute audio':'Airport audio')
  input('audioEnabled').checked=direct?prefs.muted:!prefs.muted
  preferences.open=direct||wasExpanded
}
button('settingsOpen').onclick=()=>{
  wasExpanded=preferences.open
  settingsView(true)
  present(panel);panel.scrollTop=0
}
panel.addEventListener('close',()=>{if(settingsOnly)settingsView(false)})
setupFullscreen(el('game'),panel,button('fullscreen'),el('displayStatus'))
input('volume').value=String(prefs.volume);input('audioEnabled').checked=!prefs.muted
input('reduceMotion').checked=prefs.reducedMotion;input('dayCycle').checked=prefs.dayCycle
document.documentElement.classList.toggle('reducedMotion',prefs.reducedMotion)
preferences.addEventListener('input',()=>{
  if(prefs.showFps!==input('showFps').checked){prefs.showFps=input('showFps').checked;resetFps()}
  prefs.quality=quality.value as Quality;prefs.volume=input('volume').valueAsNumber;prefs.muted=settingsOnly?input('audioEnabled').checked:!input('audioEnabled').checked
  prefs.reducedMotion=input('reduceMotion').checked;prefs.dayCycle=input('dayCycle').checked
  document.documentElement.classList.toggle('reducedMotion',prefs.reducedMotion)
  audio.unlock();audio.mix();storePreferences(prefs)
})
document.addEventListener('pointerdown',()=>{if(!el('game').inert)audio.unlock()},true);document.addEventListener('keydown',()=>{if(!el('game').inert)audio.unlock()})
const recordSession=playtest(s)
let lastTransaction=s.book.recent[0]
function transactionSound(){
  const entry=s.book.recent[0]
  if(entry&&entry!==lastTransaction){
    lastTransaction=entry
    if(entry.label.startsWith('Complete ·'))audio.cue('reward')
    else if(entry.amount!==0)audio.cue(entry.amount>0?'reward':'build')
  }
}
let noticeTimer=0,incomeTimer=0
const marker=el('income')
function floatIncome(net:number,point?:{x:number;y:number}){
  if(prefs.reducedMotion)return
  const local=point&&Math.abs(point.x)<.60&&Math.abs(point.y)<.42
  marker.style.left=local?(point.x+1)*50+'%':'50%'
  marker.style.top=local?(1-point.y)*50+'%':'48%'
  marker.hidden=false
  marker.getAnimations().forEach(animation=>animation.currentTime=0)
  marker.textContent=(net>=0?'+':'')+money(net)
  clearTimeout(incomeTimer)
  incomeTimer=window.setTimeout(()=>marker.hidden=true,1800)
}
// Loading a developed airport is not an in-session overtake.
recordLeague(s)
let celebratedTier=s.tier??1,celebratedRank=s.leagueBest??7
let pendingMidroll=false,claimedGoals=s.missions.claimed.length+s.grants
const boostedJobs=new Set<string>()
const jobBoostKey=(job:{id:string;cost:number})=>job.id+'@'+job.cost
function pruneBoostedJobs(){
  if(!boostedJobs.size)return
  const active=new Set((s.construction??[]).map(jobBoostKey))
  for(const key of boostedJobs)if(!active.has(key))boostedJobs.delete(key)
}
// Let the receipt or modal finish first. A single toast covers a multi-rank jump.
function celebrateLeague(){
  const best=s.leagueBest??7
  if(best>=celebratedRank||el('notice').textContent||document.querySelector('dialog[open]'))return
  const text=passMessage(best,celebratedRank)
  celebratedRank=best
  if(gd&&s.onboarding.done)pendingMidroll=true
  audio.cue('reward')
  notify(text,true)
}
function maybeShowMidRoll(){
  if(!gd||!pendingMidroll||!s.onboarding.done||adPaused||startPaused)return
  if(document.querySelector('dialog[open]'))return
  if(!gd.canShowMidRoll())return
  pendingMidroll=false
  void gd.showMidRoll()
}
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',celebrateLeague))
function notify(message:string,league=false){
  const level=s.tier??1
  if(level>celebratedTier){
    celebratedTier=level
    if(gd&&s.onboarding.done)pendingMidroll=true
    const goal=tierRequirements(s,level).find(r=>r.value<r.target)
    message='Airport level '+level+' · '+tiers[level-1].name+'! '+(level===5?'Top level!':level===4?'Overseas flights open.':goal?goal.label+' '+goal.value+'/'+goal.target:'')
    audio.cue('reward')
    if(!prefs.reducedMotion)el('missionsOpen').animate([{transform:'scale(1.06)'},{transform:'scale(1)'}],{duration:400})
  }
  const active=document.querySelector<HTMLDialogElement>('dialog[open]')
  const notice=el('notice')
  if(active&&(active.id!=='office'||!el('live').hidden)&&active.id!=='planner')active.append(notice)
  else if(notice.parentElement!==el('game'))el('game').append(notice)
  notice.classList.toggle('leagueWin',league)
  notice.classList.toggle('champion',league&&celebratedRank===1)
  notice.classList.toggle('celebration',league||message.startsWith('Airport level')||message.startsWith('Achievement')||message.includes('complete')||message.includes('reward'))
  notice.textContent=message
  clearTimeout(noticeTimer)
  noticeTimer=window.setTimeout(()=>{
    notice.textContent=''
    notice.classList.remove('leagueWin','champion')
    celebrateLeague()
  },league?4200:3500)
}
function persist(){
  pruneBoostedJobs()
  recordLeague(s);recordProjects(s);recordAchievements(s);recordSession()
  const goalsNow=s.missions.claimed.length+s.grants
  if(goalsNow>claimedGoals){claimedGoals=goalsNow;if(gd&&s.onboarding.done)pendingMidroll=true}
  markTime(s,Date.now());transactionSound()
  if(!save(s))notify('Save unavailable or changed in another tab. Reload to resume saved progress.')
}
const awayPanel=el('awayPanel') as HTMLDialogElement
function syncAwayAdUI(){
  const pending=s.offline?.pending??0
  const doubleBtn=button('awayDouble'),note=el('awayAdNote')
  const canDouble=!!gd?.isReady()&&!gd.isAdActive()&&pending>0&&Number.isSafeInteger(s.cash+pending*2)
  setHidden(doubleBtn,!canDouble)
  setHidden(note,!canDouble)
  if(canDouble){
    doubleBtn.disabled=false
    doubleBtn.innerHTML=icon('play')+'<span>Watch ad · Collect 2× (+'+money(pending*2)+')</span>'
    setText(note,'Optional ad · Watch to the end to double this payout once.')
  }
}
function showAway(){
  if(!s.offline?.pending)return
  const {seconds,pending}=s.offline
  const length=(n:number)=>Math.floor(n/3600)+'h '+Math.floor(n%3600/60)+'m'
  el('awaySummary').textContent=length(s.offline.away??seconds)+' away · '+length(seconds)+' credited (8h max). Up to 50% of sustainable profit, capped by active passenger aircraft.'
  setText(el('awayGoal'),returnGoal(s))
  button('awayClaim').disabled=false
  setText(el('awayClaim'),'Collect earnings · +'+money(pending))
  syncAwayAdUI()
  if(!awayPanel.open)present(awayPanel)
}
function accrueAway(){
  returnFromBreak(s,Date.now());persist()
}
function presentAway(){
  button('awayOpen').hidden=!s.offline?.pending
  const pending=s.offline?.pending
  button('awayGoalOpen').hidden=!pending
  if(pending){
    setText(button('awayGoalOpen'),'Offline earnings · +'+money(pending))
    if(!compactMap(el('game').clientWidth,el('game').clientHeight))showAway()
    else el('missionsOpen').classList.add('rewardReady')
  }
}
function resumeAirport(){accrueAway();presentAway()}
button('awayGoalOpen').onclick=button('awayOpen').onclick=showAway
button('awayClaim').onclick=()=>{
  const previous={...s.offline!},cash=s.cash,best=s.leagueBest,recent=s.book.recent.slice()
  const amount=collectAway(s)
  if(!amount)return
  recordLeague(s)
  if(!save(s)){s.leagueBest=best;s.cash=cash;s.offline=previous;s.book.recent=recent;el('awaySummary').textContent='Could not save collection. Reload before retrying.';return}
  transactionSound();awayPanel.close();button('awayGoalOpen').hidden=button('awayOpen').hidden=true;update();notify('Offline earnings collected · '+money(amount))
  if(gd&&s.onboarding.done&&gd.canShowMidRoll())void gd.showMidRoll()
}
let rewardedBusy=false
button('awayDouble').onclick=async()=>{
  if(!gd||rewardedBusy||!gd.isReady()||gd.isAdActive()||!s.offline?.pending)return
  rewardedBusy=true
  button('awayClaim').disabled=button('awayDouble').disabled=true
  let awarded=0,saveFailed=false
  try{
    await gd.showRewarded(()=>{
      const prev=s.offline?{...s.offline}:undefined,cash=s.cash,best=s.leagueBest,recent=s.book.recent.slice()
      const amount=collectAway(s,2)
      if(!amount)return
      recordLeague(s)
      if(!save(s)){s.leagueBest=best;s.cash=cash;s.offline=prev;s.book.recent=recent;saveFailed=true;return}
      awarded=amount
    })
  }finally{rewardedBusy=false}
  if(awarded>0){
    transactionSound();awayPanel.close();button('awayGoalOpen').hidden=button('awayOpen').hidden=true;update();notify('Offline earnings doubled · +'+money(awarded))
    return
  }
  button('awayClaim').disabled=false
  if(saveFailed){
    el('awaySummary').textContent='Could not save collection. Reload before retrying.'
    syncAwayAdUI()
  }else{
    syncAwayAdUI()
    const note=el('awayAdNote')
    note.hidden=false
    setText(note,'Ad not completed — your normal offline earnings are still ready to collect.')
  }
}
const buildAd=gd?{
  eligible(id:string){
    pruneBoostedJobs()
    const job=jobAt(s,id)
    return !!job&&gd.isReady()&&!gd.isAdActive()&&!rewardedBusy&&canAccelerateBuild(s,id)&&!boostedJobs.has(jobBoostKey(job))
  },
  label(id:string){
    const job=jobAt(s,id)
    const cut=job?Math.min(Math.ceil((job.left-1)/10),BUILD_ACCEL_TICKS/10):BUILD_ACCEL_TICKS/10
    return job&&job.left<=BUILD_ACCEL_TICKS+1?'Watch ad · Finish now (−'+cut+'s)':'Watch ad · Speed up −'+cut+'s'
  },
  note(){return 'Optional ad · Cuts up to 25s from this build once after watching.'},
  boost(id:string){
    const job=jobAt(s,id)
    if(!job||rewardedBusy||!this.eligible(id))return
    const key=jobBoostKey(job)
    rewardedBusy=true
    let savedTicks=0
    void gd.showRewarded(()=>{
      const live=jobAt(s,id)
      if(!live||jobBoostKey(live)!==key||boostedJobs.has(key))return
      savedTicks=accelerateBuild(s,id,BUILD_ACCEL_TICKS)
      if(savedTicks>0){boostedJobs.add(key);persist()}
    }).finally(()=>{
      rewardedBusy=false
      if(savedTicks>0){
        audio.cue('reward');update();notify('Construction accelerated · −'+Math.ceil(savedTicks/10)+'s')
      }else{
        update();notify('Ad not completed · Construction continues at normal speed')
      }
    })
  }
}:undefined
button('hallBoostAd').onclick=()=>buildAd?.boost('hall')
let focusConcourse: (harbor:import('./simulation/terminals').Selection)=>void=()=>{}
const planner=setupPlanner(s,message=>{persist();update();notify(message)},harbor=>focusConcourse(harbor))
let refreshSuggestion=(_force:boolean)=>{},refreshOffice=()=>{},refreshOps=()=>{},refreshMissions=()=>{}
let selectedGate:Gate='A1',displayedLeg=''
button('switchFlight').onclick=()=>{const open=gateIds.filter(g=>built(s,g));selectedGate=open[(open.indexOf(selectedGate)+1)%open.length];update()}
let highlighted:HTMLElement|undefined
function officeAffordable(){
  const maxGrade=Math.max(...gateIds.map(g=>gateGrade(s,g)))
  const canPlane=(Object.keys(models) as (keyof typeof models)[]).some(m=>m!=='sparrow'&&models[m].grade<=maxGrade&&s.cash>=models[m].price&&s.unlocked.some(r=>compatible(m,r)))
  const canRoute=(Object.keys(routes) as (keyof typeof routes)[]).some(r=>!s.unlocked.includes(r)&&!routeRequirement(s,r))
  return canPlane||canRoute
}
function expandAffordable(){
  if(!s.infrastructure.east)return s.level===2&&s.secondGate&&s.cash>=parcelCost
  return (['A2','A3'] as const).some(g=>!built(s,g)&&s.cash>=stands[g].cost)
}
let barProgress=-1,panelCash=-1,revision=0,badgeCash=-1,badgeFlights=-1,badgeRunway=0
const planeInfo=document.querySelector('.planeinfo')!
function update(fromTick=false) {
  if(!fromTick)revision++
  const tier=s.tier??1
  setText(el('tierHud'),'T'+tier);setText(el('airportClass'),tiers[tier-1].name)

  if(badgeCash!==s.cash){
    const full=money(s.cash)
    setText(el('cash'),s.cash>=1000000?compactCash.format(s.cash):full)
    el('cash').title=full
    setText(el('fullCash'),full)
  }
  setText(el('flights'),String(s.flights));setText(el('passengers'),String(passengers(s)))
  setText(el('level'),'LV. '+s.level)
  const current=clock(s,selectedGate)
  const tail=atGate(s,selectedGate)
  setText(planeInfo,tail?models[tail.model].name+' · '+(tail.model==='titan'?'Freight':manifest(tail)+' passengers'):'Choose a plane in My planes')
  setText(el('phase'),!tail?'Gate available':tail.visit&&current.phase==='DEPARTED'?visitStatus(tail):current.phase==='DEPARTED'&&tail.shop?'Under maintenance':current.phase==='DEPARTED'&&tail.grounded?'Grounded':current.phase==='DEPARTED'&&s.suspended.includes(tail.route)?'Route suspended':tail.model==='titan'?freightStatus(current.phase)??labels[current.phase]:labels[current.phase])
  const completion=100*(phases.indexOf(current.phase)+progress(s,0,current))/phases.length
  if(Math.round(barProgress)!==Math.round(completion))el('bar').parentElement!.setAttribute('aria-valuenow',String(Math.round(completion)))
  if(barProgress!==completion){barProgress=completion;el('bar').style.width=completion+'%'}
  const outbound=phases.indexOf(current.phase)>=phases.indexOf('BOARDING'),destination=tail?routes[tail.route].name:'Unassigned'
  const leg=destination+outbound+tail?.id
  if(leg!==displayedLeg){
    document.querySelector('.route')!.innerHTML=(outbound?'Seabrook':destination)+' <i>'+icon('plane')+'</i> '+(outbound?destination:'Seabrook')
    document.querySelector('.code')!.textContent=tail?'SB '+String(tail.id).padStart(3,'0'):'—';displayedLeg=leg
  }
  const condition=el('liveCondition')
  if(!el('live').hidden&&el('office').hasAttribute('open')){
    const service=button('liveRepair')
    setHidden(service,!tail||!serviceAtGate(s,tail))
    if(!service.hidden&&tail){
      const price=repairCost(tail)
      setDisabled(service,s.cash<price)
      setText(service,shortfall(s.cash,price)||'Service plane · '+money(price))
    }
    setText(condition,tail?tail.condition+'% condition · '+(tail.visit?visitStatus(tail):tail.shop?'Service booked':tail.condition<50?'Maintenance recommended':models[tail.model].seats?models[tail.model].seats+' seats':'60 t capacity'):'No aircraft assigned')
    setText(el('liveGate'),'Gate '+selectedGate+' upgrades')
  }
  const op=eligibleOp(s,selectedGate)
  setHidden(button('boost'),!op);setHidden(el('serviceBenefit'),!op)
  if(op){
    const boost=button('boost'),action=OP_ACTIONS[op]
    setText(boost,action.label)
    if(boost.title!==action.benefit)boost.title=action.benefit
    setText(el('serviceBenefit'),action.benefit)
  }
  setDisabled(button('switchFlight'),!s.secondGate);setText(button('switchFlight'),('Gate '+selectedGate)+(s.secondGate?' · Next →':''))
  const runway=s.infrastructure.runway??1
  refreshSuggestion(!fromTick||s.cash!==badgeCash||s.flights!==badgeFlights||runway!==badgeRunway)
  if(!fromTick||s.cash!==badgeCash||s.flights!==badgeFlights||runway!==badgeRunway){

    badgeCash=s.cash;badgeFlights=s.flights;badgeRunway=runway
    const office=String(officeAffordable()),expand=String(expandAffordable())
    if(el('officeOpen').dataset.badge!==office)el('officeOpen').dataset.badge=office
    if(el('expandOpen').dataset.badge!==expand)el('expandOpen').dataset.badge=expand
  }
  const ob=s.onboarding,pendingTotal=ob.pending.reduce((sum,step)=>sum+(ONBOARDING_REWARDS[step]?.amount??0),0)
  setHidden(el('guide'),ob.done&&!pendingTotal)
  const hint=el('guide').hidden?undefined:guideStep(s,op)
  const hintId=hint?.target==='details'?'guideUpgrade':hint?.target
  if(hintId!==highlighted?.id){
    highlighted?.classList.remove('guideTarget')
    button('officeOpen').classList.toggle('guideTarget',hint?.target==='boost')
    button('expandOpen').classList.toggle('guideTarget',hint?.target==='buildMenu'||hint?.target==='gate'||hint?.target==='details')
    button('construct').classList.toggle('guideTarget',hint?.target==='buildMenu')
    button('buy').classList.toggle('guideTarget',hint?.target==='details')
    highlighted=hintId?el(hintId):undefined
    highlighted?.classList.add('guideTarget')
  }
  if(hint){
    setText(el('guideText'),hint.text)
    setHidden(button('guideSkip'),ob.done)
    setHidden(button('guideClaim'),!pendingTotal)
    if(pendingTotal)setText(button('guideClaim'),'Claim +'+money(pendingTotal))
  }
  setHidden(button('guideUpgrade'),ob.step!==4||ob.done)
  setHidden(button('liveNext'),!hint||ob.step<3||ob.done)
  if(hint&&ob.step>=3&&!ob.done)setText(el('liveNext'),hint.text)
  planner.refresh();refreshOffice();refreshOps();refreshMissions()
  if(settingsOnly||!panel.open)return
  if(fromTick&&panelCash===s.cash&&s.elapsed%10!==0)return
  panelCash=s.cash
  const gap=shortfall(s.cash,UPGRADE)
  el('offer').textContent=s.level===1?'Faster arrivals and boarding. '+(gap||'Cash after upgrade · '+money(s.cash-UPGRADE)):'Both lanes open. Add facilities to serve more people.'
  const arrivals=2*(arrivalLanes(s,terminalCrew(s,false).baggage)),boarding=2*(s.level+roomCount(s,'kiosk')+terminalCrew(s,false).checkin)
  el('capacity').textContent=s.level===1?`${arrivals} → ${arrivals+2} arriving / ${boarding} → ${boarding+2} boarding per sec`:arrivals+' arriving / '+boarding+' boarding per sec'
  const hallJob=jobAt(s,'hall')
  const wait=conflictsWithBuild(s,'hall')
  button('buy').disabled=wait||!!hallJob||s.level===2||s.cash<UPGRADE
  el('buy').textContent=hallJob?'Building · '+Math.ceil(hallJob.left/10)+'s':s.level===2?'Terminal fully upgraded':wait?'Finish gate work first':'Expand terminal · '+money(UPGRADE)+' · '+buildSeconds('hall')+'s'
  const hallAd=button('hallBoostAd'),hallNote=el('hallBoostNote')
  const canHallBoost=!!buildAd?.eligible('hall')
  setHidden(hallAd,!canHallBoost);setHidden(hallNote,!canHallBoost)
  if(canHallBoost){
    hallAd.disabled=false
    hallAd.innerHTML=icon('play')+'<span>'+buildAd!.label('hall')+'</span>'
    setText(hallNote,buildAd!.note())
  }
}
function openPanel(){syncOnboarding(s,'inspect');if(!panel.open)present(panel);update()}
button('guideUpgrade').onclick=openPanel
button('close').onclick=()=>panel.close()
button('boost').onclick=()=>{const op=eligibleOp(s,selectedGate);if(op&&performOp(s,selectedGate,op)){persist();update();notify(`${OP_ACTIONS[op].label} · ${OP_ACTIONS[op].benefit}`)}}
button('guideSkip').onclick=()=>{skipOnboarding(s);persist();update()}
button('guideReplay').onclick=()=>{panel.close();replayOnboarding(s);persist();update();notify('Airport guide restarted')}
button('guideClaim').onclick=()=>{const total=claimOnboarding(s);if(total){persist();update();notify('Guide reward · +'+money(total))}}
button('buy').onclick=()=>{if(beginBuild(s,'hall',UPGRADE)){persist();update();panel.close();notify('Expanding Terminal A')}}
function start(){
  const world=createWorld(el('world') as HTMLCanvasElement,openPanel,planner.selectBay,(category,g,section)=>officeCtrl.inspect(category,g,section),presets[prefs.quality].ratio,{
    flight(gate){selectedGate=gate;officeCtrl.open('Live',true);update()},
    depot(key){officeCtrl.depot(key)}
  })
  panelHistory()
  const officePanel=el('office') as HTMLDialogElement
  const frameDialog=new MutationObserver(()=>{
    const key=officePanel.open?officePanel.dataset.project:panel.open&&!settingsOnly?'hall':''
    world.frameSite(key?projectPoint(key):undefined)
  })
  for(const dialog of [panel,officePanel])frameDialog.observe(dialog,{attributes:true,attributeFilter:['open','data-project']})
  focusConcourse=world.focusConcourse
  const officeCtrl=office(s,message=>{persist();update();notify(message)},world.portrait,world.focusEast,world.focusGate,world.focusHarbor,()=>planner.selectBay(0,true),world.focusSound,world.focusCrown,()=>planner.selectBay(0,'C'),buildAd)
  function openAction(a:Action){
    if(a.key.startsWith('building-')){
      const id=a.key.slice(9),[kind,site,slot]=id.split('-')
      if(!jobAt(s,id))return
      if(kind==='depot')officeCtrl.depot(site as 'warehouse'|'hangar')
      else if(['room','upgrade','pier'].includes(kind))planner.selectBay(Number(slot??0),site==='C'?'C':site==='B')
      else officeCtrl.quick(id)
      return
    }
    if(a.key==='firstRoom')planner.firstDesk()
    else if(a.key==='return'&&a.tail)officeCtrl.returnToGate(a.tail)
    else if((a.key==='resume'||a.key==='visit')&&a.gate)officeCtrl.manage(a.gate)
    else if(a.key==='falcon')officeCtrl.buyAt(a.gate,'falcon')
    else if(a.room)planner.selectBay(a.room.slot,a.room.terminal==='A'?false:a.room.terminal)
    else if(a.key==='shop')officeCtrl.buyAt(a.gate)
    else if(a.key==='assign'&&a.tail)officeCtrl.assignReady(a.tail,a.gate)
    else if(a.key==='repair'&&a.gate)officeCtrl.serviceHere(a.gate)
    else officeCtrl.quick(a.key)
  }
  const suggestion=setupSuggestion(s,openAction,world)
  el('officeContent').addEventListener('click',event=>{
    const b=(event.target as Element).closest<HTMLButtonElement>('[data-act=race]')
    if(!b)return
    const action=leagueAction(s)
    if(b.dataset.offer!==action.key){officeCtrl.refresh(true);return}
    openAction(action)
  })
  refreshSuggestion=suggestion.sample
  refreshOffice=officeCtrl.refresh
  button('liveRepair').onclick=()=>officeCtrl.serviceHere(selectedGate)
  button('liveOps').onclick=()=>button('opsOpen').click()
  button('liveFleet').onclick=()=>officeCtrl.manage(selectedGate)
  button('liveGate').onclick=()=>officeCtrl.inspect('Gates',selectedGate)
  button('liveFocus').onclick=()=>{(el('office') as HTMLDialogElement).close();world.focusGate(selectedGate)}
  el('office').addEventListener('click',()=>{if(!el('live').hidden)update(true)})
  button('officeOpen').addEventListener('click',()=>update(true))
  button('stripWorks').onclick=()=>officeCtrl.inspect('Runways')
  button('gateWorks').onclick=()=>officeCtrl.inspect('Gates',selectedGate)
  button('hallWorks').onclick=()=>officeCtrl.inspect('Terminals')
  button('roomWorks').onclick=()=>button('buildMenu').click()
  const cameraToggle=button('cameraToggle'),menu=el('cameraMenu')
  function cameraMenu(open:boolean){
    menu.hidden=!open
    cameraToggle.setAttribute('aria-expanded',String(open))
  }
  cameraToggle.onclick=()=>cameraMenu(menu.hidden)
  document.addEventListener('pointerdown',e=>{
    if(!menu.hidden&&!el('cameraTools').contains(e.target as Node))cameraMenu(false)
  },true)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!menu.hidden){cameraMenu(false);cameraToggle.focus()}
  })
  button('backBuild').onclick=()=>officeCtrl.inspect('Facilities')
  button('liveNext').onclick=()=>button('guideText').click()
  button('guideText').onclick=()=>{
    if(highlighted===button('boost')||highlighted===button('officeOpen')){
      selectedGate='A1'
      button('officeOpen').click()
    }else if(highlighted===button('gate')){
      officeCtrl.jump('build-B2')
    }
    else if(highlighted===button('buildMenu'))planner.firstDesk()
    else highlighted?.click()
  }
  refreshOps=setupOperations(s,labels,message=>{persist();update();notify(message)},world.focusGate).refresh
  refreshMissions=setupMissions(s,message=>{persist();update();notify(message)},action=>{
    if(action==='Crown'&&s.infrastructure.terminalC)planner.selectBay(0,'C')
    else if(action==='Crown')officeCtrl.inspect('Terminals')
    else if(action==='Runways'||action==='Gates'||action==='Terminals')officeCtrl.inspect(action,action==='Gates'&&!s.secondGate?'B2':undefined)
    else if(action==='concourse')button('buildMenu').click()
    else if(action==='terminal')openPanel()
    else if(action==='operations')button('opsOpen').click()
    else officeCtrl.open(action==='cargo'?'Cargo':action==='dealership'?'Dealership':action==='routes'?'Routes':action==='staff'?'Staff':action==='expansion'?'Expansion':'Fleet')
  }).refresh
  // Building and managing flights are gameplay. Only blocking non-play screens
  // and explicit pause are breaks. CrazyGames handles tab focus itself.
  function syncBreak(){platform?.setBreak(paused||awayPanel.open||(settingsOnly&&panel.open))}
  if(platform){
    const screens=new MutationObserver(syncBreak)
    for(const screen of [panel,awayPanel])screens.observe(screen,{attributes:true,attributeFilter:['open']})
  }
  if(gd){
    el('missionsPanel').addEventListener('close',maybeShowMidRoll)
    officePanel.addEventListener('close',()=>{if(officePanel.hasAttribute('data-league'))maybeShowMidRoll()})
  }
  let speed=1,last=performance.now(),acc=0,frames=0,raf=0
  resetFrameClock=()=>{last=performance.now()}
  button('pause').onclick=()=>{
    paused=!paused;const btn=button('pause')
    btn.innerHTML=icon(paused?'play':'pause');btn.ariaLabel=btn.title=paused?'Resume simulation':'Pause simulation'
    syncAudio();syncBreak();last=performance.now()
  }
  button('speed').onclick=()=>{speed=speed===1?2:1;el('speedValue').textContent=speed+'×'}
  button('plus').onclick=()=>world.zoom(1.2);button('minus').onclick=()=>world.zoom(1/1.2)
  button('rotateLeft').onclick=()=>world.rotate(-1)
  button('rotate').onclick=()=>world.rotate(1);button('reset').onclick=world.reset
  const resolution=new Resolution(),profile=world.profile
  const graphics={...presets[prefs.quality],reducedMotion:false,dayPhase:0,revision,paused:effectivePaused()}
  let firstDraw=true
  function frame(now:number){
    const delta=Math.max(0,Math.min(.5,(now-last)/1000));last=now
    const isPaused=effectivePaused()
    profile?.frame(now,prefs.quality,isPaused)
    if(!isPaused)acc+=delta*speed
    let changed=false
    while(acc>=TICK){
      const peak=s.reputation.peak,soundOrder=s.infrastructure.soundOrder,runwayOrder=s.infrastructure.runwayOrder,before=s.flights,hadFirst=s.onboarding.achievements.includes('first_departure'),previousEntry=s.book.recent[0],contracts=s.missions.completedContracts.length
      const tickStart=profile?performance.now():0
      tick(s)
      if(profile)profile.tick(performance.now()-tickStart)
      acc-=TICK;frames++;changed=true
      if(s.flights!==before){
        const receipts=s.book.recent.filter(e=>e.at===s.elapsed&&e.receipt)
        const settlement=receipts.reduce((total,e)=>total+e.amount,0)
        const contract=s.missions.completedContracts.length>contracts?s.book.recent.find(e=>e.label.startsWith('Contract ·')):undefined
        const milestone=thresholds.find(n=>peak<n&&s.reputation.peak>=n)
        persist();notify((!hadFirst&&s.onboarding.achievements.includes('first_departure')?'First flight complete · ':receipts.length>1?'Flights complete · ':receipts[0]?.receipt?.tonnes?'Freight delivered · ':'Flight complete · ')+(settlement>=0?'+':'')+money(settlement)+(contract?' · '+contract.label+' +'+money(contract.amount):'')+(milestone?' · Airport reputation reached '+milestone:''))
        const gate=receipts.length===1?s.fleet.find(a=>a.id===receipts[0].receipt?.tail)?.gate:null
        floatIncome(settlement,gate?world.project(stands[gate].x,stands[gate].z):undefined)
      }else if(s.book.recent[0]!==previousEntry&&s.book.recent[0]?.label.startsWith('Complete ·')){
        persist();notify('Construction complete · '+s.book.recent[0].label.slice(11))
      }else if(s.book.recent[0]!==previousEntry&&s.book.recent[0]?.label.startsWith('Service complete')){
        persist();notify(s.book.recent[0].label+' · My planes')
      }
      else if(soundOrder&&!s.infrastructure.soundOrder){persist();notify('Sound Bank · heavy runway operational')}
      else if(runwayOrder&&!s.infrastructure.runwayOrder){persist();notify('Runway 09 / 27 open · '+runways[runwayOrder].service)}
      else if(frames%50===0)persist()
    }
    if(changed){
      const uiStart=profile?performance.now():0
      update(true)
      if(profile)profile.hud(performance.now()-uiStart)
      audio.thrust(gateIds.some(g=>built(s,g)&&['TAKEOFF','APPROACH'].includes(clock(s,g).phase)))
    }

    const preset=presets[prefs.quality]
    graphics.ratio=resolution.sample(prefs.quality,devicePixelRatio,delta,isPaused)
    graphics.maxPeople=preset.maxPeople;graphics.shadows=preset.shadows;graphics.shadowHz=preset.shadowHz
    graphics.revision=revision;graphics.paused=isPaused
    graphics.reducedMotion=prefs.reducedMotion
    graphics.dayPhase=prefs.dayCycle&&!prefs.reducedMotion?(s.elapsed%6000)/6000:0
    const drawStart=profile?performance.now():0
    const drew=world.draw(s,acc/TICK,graphics)
    if(drew)suggestion.place()
    if(platform&&drew&&firstDraw){
      firstDraw=false
      syncBreak()
      platform.ready()
    }
    if(prefs.showFps){
      if(!sampleStart)sampleStart=now
      else if(drew)rendered++
      if(now-sampleStart>=500){
        setText(fps,Math.round(rendered*1000/(now-sampleStart))+' FPS')
        sampleStart=now;rendered=0
      }
    }
    if(profile)profile.render(performance.now()-drawStart)
    raf=requestAnimationFrame(frame)
  }
  document.addEventListener('visibilitychange',()=>{
    resolution.resetWindow();profile?.reset();resetFps()
    syncAudio();cancelAnimationFrame(raf)
    if(document.hidden){if(!startPaused)persist()}
    else{
      if(!adPaused&&!startPaused)resumeAirport()
      else if(adPaused)markTime(s,Date.now())
      last=performance.now();raf=requestAnimationFrame(frame)
    }
  })
  window.addEventListener('pagehide',()=>{if(!document.hidden)persist()})
  update();raf=requestAnimationFrame(frame)
}
function launch(deferResume=false){
  try{start();if(!deferResume)resumeAirport()}catch(error){
    console.error(error);el('fatal').hidden=false;el('fatal').textContent='Seabrook needs WebGL 2 to render. Enable hardware acceleration and reload the game.'
  }
}
if(platform){
  const root=el('game'),status=el('fatal')
  root.inert=true
  status.textContent='Preparing Seabrook…';status.hidden=false
  void platform.initialize(muted=>{hostMuted=muted;syncAudio()}).then(()=>{
    root.inert=false;status.hidden=true
    launch()
  })
}else if(gd){
  const root=el('game'),gdStart=el('gdStart') as HTMLDialogElement,playBtn=button('gdPlayBtn')
  const returning=s.flights>0||s.elapsed>0
  setText(playBtn,returning?'Continue':'Play')
  setText(el('gdStartSummary'),returning?'Level '+(s.tier??1)+' · '+money(s.cash)+' · '+s.flights+(s.flights===1?' flight':' flights'):'Grow a coastal runway into a global airport.')
  gdStart.addEventListener('cancel',e=>e.preventDefault())
  startPaused=true
  syncAudio()
  const initReady=gd.initialize({
    onPause(){
      adPaused=true
      if(!startPaused)persist()
      root.inert=true
      root.classList.add('adActive')
      syncAudio()
    },
    onResume(){
      adPaused=false
      markTime(s,Date.now())
      save(s)
      root.inert=false
      root.classList.remove('adActive')
      resetFrameClock()
      syncAudio()
      update()
    },
    onReadyChange(){
      if(awayPanel.open)syncAwayAdUI()
      update()
    }
  })
  launch(true)
  present(gdStart)
  playBtn.onclick=async()=>{
    playBtn.disabled=true
    setText(playBtn,'Starting…')
    accrueAway()
    await Promise.race([initReady,new Promise(resolve=>setTimeout(resolve,1500))])
    gdStart.close()
    await gd.showPreRoll()
    startPaused=false
    resetFrameClock()
    syncAudio()
    audio.unlock()
    presentAway()
    update()
  }
}else launch()
