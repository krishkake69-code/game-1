import {present} from './dom'
import {shortfall} from './guidance'
import {setText} from './dom'
import {jobs,cargoStand,cargoLock,depots,depotLock,fitDepot,inventory,reserved,storage,type Depot,type Job} from '../simulation/logistics'
import {newTail} from '../simulation/fleet'
import {international,overseas} from '../simulation/international'
import {site} from '../simulation/terminals'
import {crownWorks,crownRequirement,buildCrown,plotRequirement,type CrownProject} from '../simulation/infrastructure'
import {strips,holder,eligible,fundSound,soundWorks,requirement,type Project,type Strip} from '../simulation/traffic'
import {demandPercent} from '../simulation/reputation'
import {gateWorks,improveStand} from '../simulation/stands'
import {runways,type RunwayLevel} from '../config/runway'
import {clock,built,construct,buildHarbor,harborProjects,orderRunway,runwayLevel,gateIds,stands,parcelCost,type ExpansionGate} from '../simulation/infrastructure'
import {routeRequirement,allocate,terminalCrew,suspendRoute,changeStaff,repair,repairCost,recruitment,roles,type Role,active,atGate,dispatch,gateGrade,models,routes,compatible,purchase,quote,sell,unlock,manifest,type Gate,type Model,type Route,type Tail} from '../simulation/fleet'
import {availableBays,GATE_COST,PIER_COST,arrivalLanes,roomCount} from '../simulation/concourse'
import {estimatedRotation,UPGRADE,type Airport} from '../simulation/airport'
import {syncOnboarding} from '../simulation/onboarding'

const cash=(n:number)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))

const grades=['','regional stand','commercial gate','heavy aircraft gate']
const tabs=['Live','Fleet','Dealership','Routes','Finance','Staff','Expansion','Cargo'] as const
const categories=['Runways','Terminals','Gates','Land','Facilities'] as const
export type Category=typeof categories[number]
type Tab=typeof tabs[number]
const line=(label:string,value:string)=>'<div class="officeLine"><span>'+label+'</span><b>'+value+'</b></div>'
const act=(id:string,label:string,reason='')=>'<button data-act="'+id+'" '+(reason?'disabled aria-description="'+esc(reason)+'" title="'+esc(reason)+'"':'')+'>'+label+'</button>'
const sum=(a:Tail)=>'SB '+String(a.id).padStart(3,'0')
export function office(s:Airport,changed:(msg:string)=>void,portrait:(m:Model)=>string,focusEast:()=>void,focusGate:(gate:Gate)=>void,focusHarbor:()=>void,harborBays:()=>void,focusSound:()=>void,focusCrown:()=>void,crownBays:()=>void){
  const $=(id:string)=>document.getElementById(id)!
  const panel=$('office') as HTMLDialogElement,content=$('officeContent'),confirm=$('officeConfirm')
  let tab:Tab='Fleet',id=1,last='',commit:(()=>void)|null=null
  let freightGate:Gate='C4'
  let category:Category='Land',selectedStand:Gate='A1'
  const nav=$('officeNav')
  nav.innerHTML=tabs.map(t=>'<button data-tab="'+t+'">'+t+'</button>').join('')
  function switchTab(t:Tab){
    tab=t;cancel()
    $('live').hidden=tab!=='Live'
    $('buildMenu').hidden=tab!=='Expansion'
    content.hidden=tab==='Live'
    nav.hidden=tab==='Expansion'&&panel.dataset.source==='site'
    setText($('officeTitle'),tab==='Expansion'?'Build':'Flights')
    refresh(true);panel.scrollTop=0
    $('officeFeedback').textContent=''
  }
  nav.onclick=e=>{const b=(e.target as Element).closest<HTMLButtonElement>('button');if(b)switchTab(b.dataset.tab as Tab)}
  let reviewCost=0,origin=''
  function cancel(){
    confirm.hidden=true;commit=null;content.inert=nav.inert=$('buildMenu').inert=false
    if(panel.open&&origin)content.querySelector<HTMLElement>('[data-act="'+origin+'"]')?.focus({preventScroll:true})
    origin=''
  }
  panel.addEventListener('cancel',e=>{if(commit){e.preventDefault();cancel()}})
  function review(){
    return 'Cash '+cash(s.cash)+' → '+cash(s.cash-reviewCost)
  }
  function ask(cost:number,message:string,action:()=>void){
    reviewCost=cost
    origin=(document.activeElement as HTMLElement)?.dataset.act??''
    commit=action;content.inert=nav.inert=$('buildMenu').inert=true;confirm.hidden=false
    confirm.innerHTML='<b id="reviewTitle">'+esc(message)+'<small id="reviewBalance">'+review()+'</small></b>'+act('cancel','Cancel')+act('yes','Confirm')
    confirm.querySelector('button')?.focus()
  }
  confirm.onclick=e=>{const choice=(e.target as HTMLElement).closest('button')?.dataset.act;if(!choice)return
    const fn=commit;cancel();if(choice==='yes')fn?.()}
  function result(ok:boolean,message:string){
    $('officeFeedback').textContent=ok?message:'Operation unavailable. Check your gate, flight status and cash.'
    if(ok){
      changed(message)
      if(!document.documentElement.classList.contains('reducedMotion')&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        $('officeCash').animate([{transform:'scale(1.08)',color:'#fff5bc'},{transform:'scale(1)'}],{duration:260})
      }
    }
    refresh(true)
  }
  const selected=()=>s.fleet.find(a=>a.id===id)??s.fleet[0]
  function reason(m:Model){
    const p=models[m]
    if(m==='titan'&&(!s.cargo?.warehouse||!gateIds.some(g=>cargoStand(g)&&gateGrade(s,g)===3)))return 'Build a cargo warehouse and heavy C4 or C5'
    if(Math.max(...gateIds.map(g=>gateGrade(s,g)))<p.grade)return 'Requires '+grades[p.grade]
    if(!s.unlocked.some(r=>compatible(m,r)))return 'Unlock a compatible route'
    if(s.cash<p.price)return 'Needs '+cash(p.price-s.cash)+' more'
    if(s.fleet.length>=(s.secondGate?16:15))return 'Hangar full'
    return ''
  }
  function status(label:string,ready:boolean){
    return '<span class="serviceState '+(ready?'ready':'pending')+'">'+label+'</span>'
  }
  function dealer(){const base=models[selected().model];return '<div class="officeCards">'+(Object.keys(models) as Model[]).map(m=>{
    const p=models[m],lock=reason(m),bestRoute=s.unlocked.filter(r=>compatible(m,r)).map(r=>quote(s,{...selected(),model:m,route:r,crew:terminalCrew(s,site(selected().gate))}).net).sort((a,b)=>b-a)[0]
    return '<article><img src="'+portrait(m)+'" alt="'+p.shape+'"><section><small>'+p.shape+'</small><h3>'+p.name+'</h3>'+status(lock?(s.cash<p.price?'Save up':'Requirements'):'Available',!lock)+
      (m==='titan'?line('Payload / range','60 t / 8,500 km'):line('Seats / range',(p.seats===base.seats?String(p.seats):base.seats+' → '+p.seats)+' / '+p.range.toLocaleString()+' km'))+
      line('Est. best net',bestRoute!==undefined?cash(bestRoute)+' / flight':'Unlock compatible route')+
      line('Base maintenance',cash(p.upkeep)+' / flight')+line('Stand',grades[p.grade])+
      act('buy-'+m,'Buy · '+cash(p.price),lock)+(lock?'<p>'+lock+'</p>':'')+'</section></article>'
  }).join('')+'</div>'}
  function fleet(){
    const a=selected(),busy=active(s,a),locked=busy||a.shop>0
    const status=a.shop?(busy?'Service on return':'In maintenance'):s.suspended.includes(a.route)&&!busy?'Route suspended':a.grounded?(busy?'Ground after landing cycle':'Grounded'):busy?'In service':'Between flights'
    return '<div class="tailList">'+s.fleet.map(v=>act('tail-'+v.id,sum(v)+' · '+models[v.model].name,v.id===a.id?'Selected':'')).join('')+'</div>'+
      '<div class="tailHero"><img src="'+portrait(a.model)+'" alt="'+models[a.model].shape+'"><div><small>'+sum(a)+' · '+status+'</small><h3>'+models[a.model].name+'</h3><p>'+(a.model==='titan'?'60 t capacity':models[a.model].seats+' seats')+' · '+a.condition+'% condition</p></div></div>'+
      line('Projected departure net',cash(quote(s,a).net))+line('Lifetime operating profit',cash(a.profit))+line('Completed flights',String(a.flights))+(a.shop?line('Maintenance',busy?'Booked after departure':'<span id="shopSeconds">'+Math.ceil(a.shop/10)+'</span> simulation seconds remaining'):'')+(a.condition<35?'<p>Low condition raises upkeep and extends ground service.</p>':'')+line('Assigned service',(a.gate??'Hangar')+' · '+routes[a.route].name)+
      (a.model==='titan'?act('cargoTab','Manage freight contract'):(runwayLevel(s)<models[a.model].grade?'<p>Dispatch requires '+runways[models[a.model].grade].name+'.</p>':'')+'<fieldset '+(locked?'disabled':'')+'><legend>Flight schedule</legend><label>Gate<select id="assignGate">'+
      ['Hangar',...gateIds.filter(g=>built(s,g))].map(g=>'<option '+((a.gate??'Hangar')===g?'selected ':'')+(g!=='Hangar'&&(runwayLevel(s)<models[a.model].grade||gateGrade(s,g as Gate)<models[a.model].grade||!!atGate(s,g as Gate)&&atGate(s,g as Gate)!==a)?'disabled':'')+'>'+g+'</option>').join('')+'</select></label>'+
      '<label>Route<select id="assignRoute">'+s.unlocked.filter(r=>compatible(a.model,r)).map(r=>'<option value="'+r+'" '+(a.route===r?'selected':'')+'>'+routes[r].name+'</option>').join('')+'</select></label>'+
      '<label>Frequency<select id="interval"><option value="1">Normal</option><option value="2" '+(a.interval===2?'selected':'')+'>Extended layover</option></select></label>'+act('assign','Apply schedule')+'</fieldset>')+(a.model!=='titan'&&s.unlocked.some(international)?'<p>International dispatch requires a Crown gate and immigration desks.</p>':'')+
      (a.id===1?'<p>The founding Sparrow stays with Seabrook. It can always return to service.</p>':'')+(busy?'<p>Ground this aircraft to hold it after its current flight. Move the previous occupant to the hangar to free a gate.</p>':'')+
      '<div class="officeButtons">'+act('ground',a.grounded?'Resume flying':'Ground aircraft',!a.gate?'Assign a gate first':a.shop?(busy?'Service on return':'In maintenance'):'')+
      act('repair','Service · '+cash(repairCost(a)),a.condition===100?'Aircraft at full condition':a.shop?'Service already booked':s.cash<repairCost(a)?'Insufficient funds':'')+act('sell','Sell · '+cash(Math.floor(models[a.model].price*.55)),a.id===1?'Founding aircraft':!a.grounded||locked?'Ground and finish the current flight':'')+'</div>'
  }
  function cargoPanel(){
    const c=s.cargo,tails=s.fleet.filter(a=>a.model==='titan'),a=tails.find(t=>t.id===id)??tails[0]
    const dep=(key:Depot)=>{
      const level=c?.[key]??0,d=depots[key],lock=depotLock(s,key)
      return '<article class="routeRow" id="depot-'+key+'"><div><h3>'+d.name+' · '+level+'/3</h3><p>'+
        (key==='warehouse'?'60 / 90 / 120 t reserved capacity. Faster loading each level. $350 per level per load.':'Adds 25% repair speed per level, with normal maintenance costs.')+
        '</p></div><div>'+(level<3?act('depot-'+key,(level?'Upgrade':'Build')+' · '+cash(d.prices[level]),lock):'')+esc(lock)+'</div></article>'
    }
    const summary='<h3>Seabrook freight · C4 / C5</h3>'+act('intlWorks','Crown land')+act('freightStand','Upgrade '+freightGate)+act('viewCrown','View site')+
      line('In storage','<span id="stored">'+inventory(s)+'</span> t · '+reserved(s)+' / '+storage(s)+' t reserved')+
      line('Delivered',(c?.deliveries??0)+(c?.deliveries===1?' contract · ':' contracts · ')+(c?.tonnes??0)+' t')+line('Clearance under 40s',String(c?.onTime??0))+
      line('Operating net',cash(c?.net??0))+dep('warehouse')+dep('hangar')+
      '<p>Assign a recurring load to a heavy stand. Each takeoff pays once. Ground the Titan in Fleet to switch or release its slot.</p>'+
      act('freightGate-C4','C4',freightGate==='C4'?'Selected':'')+act('freightGate-C5','C5',freightGate==='C5'?'Selected':'')+
      act('freighter','Dealership')+act('viewFleet','Fleet')+act('freightRoutes','Routes')+
      '<div class="tailList">'+tails.map(t=>act('tail-'+t.id,sum(t)+' · '+(t.gate?t.gate+' / '+routes[t.route].name:'Hangar'),t===a?'Selected':'')).join('')+'</div>'
    const sample=a??newTail(0,'titan',null,'greenfield')
    return summary+(a?.gate?act('release-'+a.id,'Release stand',active(s,a)||a.shop?'Finish current rotation and service':''):'')+
      (Object.keys(jobs) as Job[]).map(r=>{
        const j=jobs[r],lock=a?cargoLock(s,a,freightGate,r):'Purchase a Titan'
        const tail={...sample,gate:freightGate,route:r,crew:terminalCrew(s,'C')}
        const q=quote(s,tail),seconds=estimatedRotation(s,tail)
        return '<article class="routeRow"><div><h3>'+j.name+' · '+j.tonnes+' t</h3><p>'+routes[r].name+' · Warehouse '+j.level+'<br>'+cash(q.revenue)+' − '+cash(q.expenses)+' costs · '+cash(q.net)+' est. net<br>~'+seconds+'s · '+cash(Math.round(60*q.net/seconds))+' / min before traffic holds</p></div><div>'+
          act('job-'+r,'Assign '+freightGate,lock)+' '+esc(lock)+'</div></article>'
      }).join('')
  }
  function network(){
    const a=selected().model==='titan'?s.fleet.find(t=>t.model!=='titan')!:selected()
    return '<p>Estimates for '+sum(a)+' · '+models[a.model].name+'. Change routes in Fleet.</p>'+
      (Object.keys(routes) as Route[]).map(r=>{
        const v=routes[r],owned=s.unlocked.includes(r),can=compatible(a.model,r),lock=routeRequirement(s,r)
        const tail={...a,gate:international(r)?gateIds.find(g=>stands[g].terminal==='C'&&gateGrade(s,g)>=models[a.model].grade)??'C1':a.gate,event:undefined,route:r,crew:terminalCrew(s,international(r)?'C':site(a.gate)),demandPct:demandPercent(s.reputation.score)}
        const q=quote(s,tail),recent=s.book.recent.find(e=>e.receipt?.route===r&&!e.receipt.tonnes)
        const terms='tier' in v?'Tier '+v.tier+' · reputation '+v.rep+' · runway '+v.runway+' · '+v.flights+' departures':'Requires '+v.flights+' departures'
        const aircraft=(Object.keys(models) as Model[]).filter(m=>m!=='titan'&&compatible(m,r)).map(m=>models[m].name).join(', ')

        return '<article class="routeRow"><div><h3>'+v.name+'</h3>'+status(owned?s.suspended.includes(r)?'Suspended':'Open':lock?'Locked':'Available',owned?!s.suspended.includes(r):!lock)+'<small>'+(international(r)?'International · Crown immigration · Gate '+overseas[r].gate+' · ':'Domestic · ')+v.km.toLocaleString()+' km · '+v.demand+' travelers · '+cash(v.fare)+' fare</small><p>'+
          (can?q.pax+' pax · '+cash(q.revenue)+' gross − '+cash(q.expenses)+' expenses = '+cash(q.net)+' estimated net · ~'+estimatedRotation(s,tail)+'s before traffic holds':'Outside this aircraft’s range or capacity class')+'</p><details><summary>Requirements &amp; results</summary><small>'+terms+'<br>'+aircraft+' · Latest net '+(recent?cash(recent.amount):'No recent flight')+'</small></details></div><div>'+
          (international(r)?act('intlWorks','Crown requirements'):'')+(owned?act('viewFleet','Manage assignment')+act('hold-'+r,s.suspended.includes(r)?'Resume route':'Suspend route'):act('route-'+r,'Unlock · '+cash(v.price),lock))+(owned?'':esc(lock))+'</div></article>'
      }).join('')
  }
  function finance(){
    const b=s.book,profit=b.revenue-b.expenses,flights=b.trend
    const max=Math.max(1,...flights.map(r=>Math.abs(r.net))),best=Object.entries(b.byRoute).sort((a,c)=>c[1]-a[1])[0]
    return '<div class="officeStats">'+line('Revenue',cash(b.revenue))+line('Operating expenses',cash(b.expenses))+line('Operating profit',cash(profit))+line('Per simulation minute','<span id="perMinute">'+cash(s.elapsed?Math.round(profit*600/s.elapsed):0)+'</span>')+'</div>'+
      line('Top route by flight profit',best?routes[best[0] as Route].name+' · '+cash(best[1]):'Awaiting a departure')+
      '<h3>Recent flight profits</h3><div class="profitChart">'+(flights.length?flights.map(r=>'<i title="'+routes[r.route].name+' · '+cash(r.net)+'" style="height:'+Math.max(3,Math.abs(r.net)*95/max)+'%"></i>').join(''):'First receipt on departure')+'</div>'+
      '<h3>Profit by aircraft</h3>'+s.fleet.map(a=>line(sum(a)+' · '+models[a.model].name,cash(a.profit))).join('')+
      '<h3>Cash journal</h3><small>Operating totals start with the first recorded receipt. Asset purchases and grants appear in cash flow.</small>'+
      b.recent.map(e=>{
        const r=e.receipt,title=esc(e.label)+' <b>'+cash(e.amount)+'</b>'
        return r?'<details><summary>'+title+'</summary>'+(r.tonnes?line('Contract · '+r.tonnes+' t',cash(r.freight!)):line('Tickets · '+r.pax+' passengers',cash(r.tickets)))+line('Airport service',cash(r.service))+line('Commercial concessions',cash(r.commercial))+line('Café / lounge',cash(r.cafe)+' / '+cash(r.lounge))+(r.dining||r.premium?line('Dining / premium access',cash(r.dining??0)+' / '+cash(r.premium??0)):'')+(r.duty?line('Duty-free',cash(r.duty)):'')+line('Fuel / maintenance',cash(r.fuel)+' / '+cash(r.maintenance))+line('Staff / airport overhead',cash(r.wages)+' / '+cash(r.operations))+line('Route costs',cash(r.fees))+'</details>':line(esc(e.label),cash(e.amount))
      }).join('')
  }
  function staffing(){
    const crew=terminalCrew(s,false),harbor=terminalCrew(s,true),crown=terminalCrew(s,'C')
    const boarding=s.level+roomCount(s,'kiosk')+crew.checkin,arrivals=arrivalLanes(s,crew.baggage)
    const effects:Record<Role,string>={
      checkin:`Boarding: ${2*boarding} → ${2*(boarding+(s.staff.checkin<3?1:0))} pax/s`,
      baggage:`Arrivals: ${2*arrivals} → ${2*(arrivals+(s.staff.baggage<3?1:0))} pax/s`,
      engineer:`Wear: ${Math.max(1,3-s.staff.engineer)} → ${Math.max(1,2-s.staff.engineer)} pts/flight · Shop ×${1+s.staff.engineer}`,
      ground:`Service: ${(3.5/(1+crew.ground)).toFixed(1)}s → ${(3.5/(1+Math.min(3,crew.ground+1))).toFixed(1)}s`
    }
    return '<p>The base crew operates every service. Additional staff cost $250 to recruit and $35 each per dispatched flight. Rosters are fixed at dispatch.</p>'+
      line('Passenger bottleneck',boarding===arrivals?'Balanced lanes':boarding<arrivals?'Boarding':'Baggage claim')+
      line('Next flight payroll',cash(96+35*Object.values(crew).reduce((total,n)=>total+n,0)))+
      (s.infrastructure.terminalB?line('Harbor payroll / dispatch',cash(96+35*Object.values(harbor).reduce((a,b)=>a+b,0))):'')+
      (s.infrastructure.terminalC?line('Crown payroll / dispatch',cash(96+35*Object.values(crown).reduce((a,b)=>a+b,0))):'')+
      (Object.keys(roles) as Role[]).map(r=>'<article class="routeRow"><div><h3>'+roles[r]+' · '+s.staff[r]+'/3</h3><p>'+effects[r]+'</p></div><div>'+
        (r==='engineer'?'<small>Airport-wide engineering</small>':line('A / B / C / unassigned',crew[r]+' / '+harbor[r]+' / '+crown[r]+' / 0')+
        (s.infrastructure.terminalC?act('toC-'+r,'A → C',crew[r]?'':'None in A')+act('fromC-'+r,'C → A',crown[r]?'':'None in C'):'')+
        (s.infrastructure.terminalB?act('toB-'+r,'Move to B',crew[r]?'':'None in A')+act('toA-'+r,'B → A',harbor[r]?'':'None in B'):''))+
        act('hire-'+r,'Hire · $250',s.staff[r]>=3?'Roster full':s.cash<recruitment?'Insufficient funds':'')+
        act('dismiss-'+r,'Dismiss',s.staff[r]===0?'Base crew retained':'')+'</div></article>').join('')
  }
  function land(){
    const owned=s.infrastructure.east
    const landLock=owned?'Reclaimed':!s.secondGate||s.level!==2?'Open B2 and upgrade the original terminal':s.cash<parcelCost?'Insufficient capital':''
    const plots=(['A2','A3'] as const).map(g=>{
      const price=stands[g].cost,open=built(s,g),lock=open?'Operational':!owned?'Requires east apron':s.cash<price?'Insufficient capital':''
      return '<article class="routeRow"><div><h3>Stand '+g+'</h3><small>Standard stand · Terminal A</small><p>Accepts aircraft up to Horizon 200. Adds $48 overhead per departure.</p></div><div>'+act('build-'+g,'Build '+g+' · '+cash(price),lock)+esc(lock)+'</div></article>'
    }).join('')
    return '<div class="apronMap" aria-label="East apron site plan"><span>Terminal A</span><i></i>'+(['A2','A3'] as const).map(g=>'<b class="'+(built(s,g)?'ready':owned&&s.cash>=stands[g].cost?'available':'locked')+'">'+g+'</b>').join('')+'</div>'+
      '<article class="routeRow"><div><h3>East apron</h3><small>Coastal reclamation · Two stand plots</small><p>Connect the east runway exit to the new apron. Buy and assign aircraft separately.</p></div><div>'+act('build-east','Reclaim · '+cash(parcelCost),landLock)+esc(landLock)+'</div></article>'+plots+act('inspectEast','View site in 3D')
  }
  function crownPanel(){
    const h=s.infrastructure.terminalC
    const works=(p:CrownProject)=>{
      const project=crownWorks[p],lock=crownRequirement(s,p)
      return lock==='Complete'?line(project.label,'Complete'):'<div>'+act('crown-'+p,project.label+' · '+cash(project.cost),lock)+' '+esc(lock)+'</div>'
    }
    return '<h3 id="works-crown">Crown · Terminal C</h3><p>Separate arrival, security and boarding lanes. Four bays, expandable to eight. $220 per departure.</p>'+
      act('viewCrown','View Crown site')+works('crown')+works('terminal')+
      (h?line('Arrivals / boarding per second',2*arrivalLanes(h,terminalCrew(s,'C').baggage)+' / '+2*(h.level+roomCount(h,'kiosk')+terminalCrew(s,'C').checkin))+
        works('hall')+act('crownBays','Manage Crown bays')+works('logistics'):'')+
      '<p>Crown apron · B4 and C1–3. Logistics district · C4–5. Purchase stands separately.</p>'+act('freightGates','Inspect stands')
  }
  function traffic(id:Strip){
    const g=holder(s,id),stats=s.infrastructure.traffic,level=id==='main'?runwayLevel(s):s.infrastructure.sound
    if(!level)return ''
    const queue=s.fleet.filter(a=>a.gate&&clock(s,a.gate).queued!==undefined&&eligible(s,a.gate,a,id)&&
      (active(s,a)||(!a.grounded&&!a.shop&&!s.suspended.includes(a.route)))).map(a=>a.gate)
    const fit=Object.values(models).filter(m=>m.grade<=level).map(m=>m.name)
    return line('In use',g?sum(atGate(s,g)!)+' · '+g:'Clear')+line('Eligible queue',queue.join(', ')||'Empty')+
      line('Movement utilization',stats?.age?Math.round(100*stats[id]/stats.age)+(s.infrastructure.sound?'% since parallel opening':'% since tracking'):'Measuring')+
      line('Airfield fee per departure',cash(strips[id].fee))+'<p>'+fit.join(' · ')+'</p>'
  }
  function soundPanel(){
    const i=s.infrastructure
    const project:Project=!i.bank?'bank':!i.sound?'pave':'heavy'
    const name={bank:'Reclaim Sound Bank',pave:'Build parallel runway',heavy:'Extend to heavy'}[project]
    const lock=requirement(s,project)
    return '<h3 id="works-sound">Sound Bank · '+strips.sound.name+'</h3>'+line('East–west · parallel',i.sound?runways[i.sound].name:i.bank?'Land ready':'Planned')+
      '<div class="stripPreview" aria-label="East–west runway beside Harbor"></div><p>Up to two movements at once on separate paths. Connects the east apron and Harbor. Heavy grade adds Atlas 400.</p>'+
      traffic('sound')+act('viewSound','View site')+
      (i.sound===3?'':i.soundOrder?' Awaiting clearance':act('sound-'+project,name+' · '+cash(soundWorks[project]),lock)+
      '<p>'+((s.tier??1)>=3?'✓':'○')+' National hub · '+(i.terminalB?'✓':'○')+' Terminal B · '+(i.bank?'✓':'○')+' Land · '+esc(lock)+'</p>')
  }
  function expansion(){
    const menu='<nav class="infraCategories" aria-label="Infrastructure categories">'+categories.map(c=>
      '<button data-act="category-'+c+'" aria-pressed="'+(category===c)+'">'+c+'</button>').join('')+'</nav>'
    let body=''
    if(category==='Land')body=land()+soundPanel()
    if(category==='Runways')body='<h3>Runway 09 / 27</h3>'+line('Movement capacity','One aircraft at a time')+line('Connected stands',String(gateIds.filter(g=>built(s,g)).length))
    if(category==='Runways'){
      const level=runwayLevel(s),next=level<3?(level+1) as RunwayLevel:null
      body+=line('Level '+level,runways[level].name)+traffic('main')
      if(next){
        const plan=runways[next],lock=s.infrastructure.runwayOrder?'Paid · opens after '+(holder(s,'main')??'traffic')+' clears':shortfall(s.cash,plan.price)
        body+=line('Runway length',(62+2*runways[level].extension)+' → '+(62+2*plan.extension))+line('New aircraft',plan.service)+
          '<div class="stripPreview" aria-label="Both thresholds extend by seven units"></div>'+act('runway-'+next,'Extend · '+cash(plan.price),lock)+' '+esc(lock)
      }
      body+=soundPanel()
    }
    if(category==='Terminals')body='<h3>Terminal A · Level '+s.level+'</h3>'+line('Permanent lanes per service',s.level===1?'1 → 2':'2')+line('Terminal share of existing overhead','$80 per departure')+line('Extension',s.level===1?cash(UPGRADE):'Complete')+act('hall','Inspect passenger hall')
    if(category==='Facilities')body='<h3>Terminal A concourse</h3>'+line('Occupied bays',roomCount(s)+' / '+availableBays(s))+line('East pier',s.pier?'Open':'4 → 8 bays · '+cash(PIER_COST))+(!s.pier?'<p>Build two facilities to expand.</p>':'')+act('bays','Plan facility placement')
    if(category==='Gates'){
      const g=selectedStand,tail=atGate(s,g)
      body='<div class="infraCategories">'+gateIds.map(id=>'<button data-act="stand-'+id+'" aria-pressed="'+(id===g)+'" class="'+(built(s,id)?'builtStand':'futureStand')+'">'+id+'</button>').join('')+'</div><h3>Stand '+g+'</h3>'+status(built(s,g)?'Operational':'Planned',built(s,g))
      if(built(s,g))body+=line('Current grade',String(gateGrade(s,g)))+line('Assigned aircraft',tail?sum(tail):'Available')+line('Stand overhead',cash(stands[g].overhead)+' / flight')+act('inspectStand','View stand in 3D')
      if(built(s,g)){
        const grade=gateGrade(s,g),next=gateWorks[grade+1]
        body+=line(gateWorks[grade].name,'Up to '+gateWorks[grade].capacity+' seats')
        if(next)body+=line(next.name,gateWorks[grade].capacity+' → '+next.capacity+' seats')+
          line('Base service speed',(s.infrastructure.grades?.[g]??1)+'× → '+(grade+1)+'×')+
          act('improve-'+g,'Upgrade · '+cash(next.cost),shortfall(s.cash,next.cost))+' '+shortfall(s.cash,next.cost)
      }
      else if(g==='B2')body+=line('Shuttle package',cash(GATE_COST))+line('Requirement','One completed flight')+act('bays','Plan west gate')
      else if(stands[g].x>98){
        const lock=plotRequirement(s,g)||(s.cash<stands[g].cost?'Insufficient capital':'')
        body+=line('Terminal',stands[g].terminal)+line('Stand overhead',cash(stands[g].overhead)+' / departure')+act('viewCrown','Preview Crown district')+
          act('build-'+g,'Build '+g+' · '+cash(stands[g].cost),lock)+' '+esc(lock)
      }
      else body+=line('New capacity','One additional aircraft')+line('Construction',cash(stands[g].cost))+(stands[g].terminal==='B'?act('inspectHarbor','Preview harbor site'):act('category-Land','Preview apron construction'))
    }
    const h=s.infrastructure.terminalB
    const project=(p:keyof typeof harborProjects,label:string,needs='')=>{
      const lock=needs||(s.cash<harborProjects[p]?'Insufficient capital':'')
      return act('harbor-'+p,label+' · '+cash(harborProjects[p]),lock)+' '+esc(lock)
    }
    if(category==='Land')body+='<h3 id="works-harbor">Harbor district</h3>'+line('Reclamation','Two gate plots and a terminal site')+
      (s.infrastructure.harbor?'Connected':project('land','Reclaim harbor',s.infrastructure.east?'':'Requires east apron'))+act('inspectHarbor','Preview harbor site')
    if(category==='Terminals'){
      body+='<h3 id="works-harbor">Harbor · Terminal B</h3>'
      if(h)body+=line('Terminal level',String(h.level))+line('Arrivals / boarding per second',2*(arrivalLanes(h,terminalCrew(s,true).baggage))+' / '+2*(h.level+roomCount(h,'kiosk')+terminalCrew(s,true).checkin))+line('Terminal overhead','$160 per departure')+
        (h.level===1?line('Extension','+2 passengers/s in each direction')+project('hall','Expand B'):'Hall expanded')+act('harborBays','Manage harbor bays')
      else body+=line('New capacity','Four bays and two independent passenger services')+project('terminal','Build Terminal B',s.infrastructure.harbor?'':'Reclaim harbor district first')+act('inspectHarbor','Preview harbor site')
    }
    if(category==='Facilities'&&h)body+=act('harborBays','Manage harbor bays')
    if(category==='Land'||category==='Terminals')body+=crownPanel()
    if(category==='Facilities'&&s.infrastructure.terminalC)body+=act('crownBays','Manage Crown bays')+act('cargoTab','Warehouse & hangar')
    if(category==='Gates'&&selectedStand!=='B4'&&stands[selectedStand].terminal==='B'&&!built(s,selectedStand)){
      const price=stands[selectedStand].cost,lock=!h?'Requires Terminal B':s.cash<price?'Insufficient capital':''
      body+=act('build-'+selectedStand,'Build '+selectedStand+' · '+cash(price),lock)+' '+esc(lock)
    }
    const plan='<details class="sitePlan"><summary>Construction site plan</summary><div class="planRunway">09 ━ ━ ━ ━ 27</div><div class="planStands">'+
      gateIds.map(g=>'<button data-act="plot-'+g+'" class="'+(built(s,g)?'operating':'planned')+'" aria-label="Inspect '+g+'">'+g+'</button>').join('')+
      '</div><div class="planHalls"><span>Terminal A</span><span class="'+(h?'operating':'planned')+'">Harbor B</span><span class="'+(s.infrastructure.terminalC?'operating':'planned')+'">Crown C</span></div><small>Dashed outlines show unbuilt plots.</small></details>'
    return menu+plan+body
  }
  let lastStats=-1
  function refresh(force=false){
    if(!panel.open)return
    setText($('officeCash'),cash(s.cash))
    if(commit)setText($('reviewBalance'),review())
    const a=selected(),top=s.book.recent[0],key=[tab,s.infrastructure.sound,s.infrastructure.soundOrder,category==='Runways'&&tab==='Expansion'?Math.floor(s.elapsed/20):0,runwayLevel(s),s.infrastructure.runwayOrder,id,s.cash,s.flights,s.level,s.pier,s.secondGate,s.nextId,s.unlocked.length,s.fleet.length,a.grounded,a.shop>0,active(s,a),a.gate,a.route,a.interval,s.book.recent.length,top?.at??-1,top?.label??''].join('/')
    if(tab==='Cargo'&&$('stored'))setText($('stored'),String(inventory(s)))
    const shopTime=$('shopSeconds')
    if(shopTime)setText(shopTime,String(Math.ceil(a.shop/10)))
    const minute=$('perMinute')
    if(minute&&s.elapsed>=lastStats+5){
      lastStats=s.elapsed
      setText(minute,cash(s.elapsed?Math.round((s.book.revenue-s.book.expenses)*600/s.elapsed):0))
    }
    if(!force&&last===key)return
    const keepSchedule=!force&&tab==='Fleet'&&content.querySelector('fieldset:not(:disabled)')
    const focused=content.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.act:undefined
    const draft=keepSchedule?Array.from(content.querySelectorAll('select'),select=>[select.id,select.value]):[]
    last=key
    nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)))
    if(tab==='Live')return
    content.innerHTML=tab==='Cargo'?cargoPanel():tab==='Fleet'?fleet():tab==='Dealership'?dealer():tab==='Routes'?network():tab==='Staff'?staffing():tab==='Expansion'?expansion():finance()
    if(focused){
      const next=content.querySelector<HTMLButtonElement>('[data-act="'+focused+'"]')
      if(next&&!next.disabled)next.focus({preventScroll:true})
      else nav.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({preventScroll:true})
    }
    for(const [name,value] of draft){
      const select=$(name) as HTMLSelectElement|null
      if(select&&Array.from(select.options).some(option=>option.value===value&&!option.disabled))select.value=value
    }
  }
  content.onclick=e=>{
    const b=(e.target as HTMLElement).closest('button');if(!b||b.disabled||commit)return
    const [cmd,arg]=b.dataset.act!.split('-'),a=selected()
    if(cmd==='freightGates'){category='Gates';refresh(true)}
    if(cmd==='cargoTab')switchTab('Cargo')
    if(cmd==='freighter')switchTab('Dealership')
    if(cmd==='freightRoutes')switchTab('Routes')
    if(cmd==='freightStand'){selectedStand=freightGate;category='Gates';switchTab('Expansion')}
    if(cmd==='freightGate'){freightGate=arg as Gate;refresh(true)}
    if(cmd==='release')result(dispatch(s,+arg,null,'greenfield'),'Freight slot released')
    if(cmd==='depot'){
      const key=arg as Depot,expected=s.cargo?.[key]??0,d=depots[key]
      ask(d.prices[expected],d.name+' · Level '+(expected+1)+' for '+cash(d.prices[expected])+'?',()=>result(fitDepot(s,key,expected),d.name+' operational'))
    }
    if(cmd==='job'){
      const t=a.model==='titan'?a:s.fleet.find(t=>t.model==='titan')
      if(t){id=t.id;result(dispatch(s,id,freightGate,arg as Route),'Contract assigned · '+routes[arg as Job].name)}
    }
    if(cmd==='improve'){const g=arg as Gate,n=gateGrade(s,g)+1;ask(gateWorks[n].cost,'Upgrade '+g+' for '+cash(gateWorks[n].cost)+'?',()=>result(improveStand(s,g,n),g+' · '+gateWorks[n].name+' · '+gateWorks[n].capacity+' seats'))}
    if(cmd==='crown'){
      const p=arg as CrownProject,plan=crownWorks[p]
      ask(plan.cost,plan.label+' for '+cash(plan.cost)+'?',()=>result(buildCrown(s,p),plan.label+' · complete'))
    }
    if(cmd==='viewCrown'){panel.close();focusCrown()}
    if(cmd==='crownBays'){panel.close();crownBays()}
    if(cmd==='toC'||cmd==='fromC'){
      const r=arg as 'checkin'|'baggage'|'ground',n=s.crownStaff?.[r]??0
      result(allocate(s,r,n+(cmd==='toC'?1:-1),n,'C'),'Crown roster updated for future dispatches')
    }
    if(cmd==='intlWorks'){category='Terminals';switchTab('Expansion')}
    if(cmd==='viewSound'){panel.close();focusSound()}
    if(cmd==='sound'){
      const p=arg as Project
      ask(soundWorks[p],'Fund Sound Bank · '+p+' for '+cash(soundWorks[p])+'?',()=>result(fundSound(s,p),p==='heavy'?'Extension queued':p==='pave'?'Runway 09R / 27L open':'Sound Bank reclaimed'))
    }
    if(cmd==='runway'){const n=Number(arg) as RunwayLevel;ask(runways[n].price,'Extend to '+runways[n].name+' for '+cash(runways[n].price)+' after movement clears?',()=>result(orderRunway(s,n),'Paid · '+runways[n].name+' opens when traffic clears'))}
    if(cmd==='harbor'){const p=arg as keyof typeof harborProjects;ask(harborProjects[p],'Fund harbor '+p+' for '+cash(harborProjects[p])+'?',()=>result(buildHarbor(s,p),'Harbor '+p+' complete'))}
    if(cmd==='harborBays'){panel.close();harborBays()}
    if(cmd==='inspectHarbor'){panel.close();focusHarbor()}
    if(cmd==='category'){category=arg as Category;refresh(true);panel.scrollTop=0}
    if(cmd==='plot'){selectedStand=arg as Gate;category='Gates';refresh(true)}
    if(cmd==='stand'){selectedStand=arg as Gate;refresh(true)}
    if(cmd==='inspectStand'){panel.close();focusGate(selectedStand)}
    if(cmd==='hall'||cmd==='bays'){panel.close();$(cmd==='hall'?'details':'buildMenu').click()}
    if(cmd==='tail'){id=Number(arg);refresh(true)}
    if(cmd==='inspectEast'){panel.close();focusEast()}
    if(cmd==='build'){
      const plot=arg as ExpansionGate|'east',land=plot==='east'
      ask(land?parcelCost:stands[plot].cost,(land?'Reclaim the east apron':'Open stand '+plot)+' for '+cash(land?parcelCost:stands[plot].cost)+'?',()=>result(construct(s,plot),land?'East apron connected':'Stand '+plot+' ready for assignment'))
    }
    if(cmd==='viewFleet')switchTab('Fleet')
    if(cmd==='buy'){const m=arg as Model,expected=s.nextId;ask(models[m].price,'Buy '+models[m].name+' for '+cash(models[m].price)+'?',()=>{const ok=purchase(s,m,expected);if(ok)id=expected;result(ok,'Aircraft delivered to the hangar')})}
    if(cmd==='route'){const r=arg as Route;ask(routes[r].price,'Unlock '+routes[r].name+' for '+cash(routes[r].price)+'?',()=>result(unlock(s,r),'Route unlocked · '+routes[r].name))}
    if(cmd==='hold'){const r=arg as Route,hold=!s.suspended.includes(r);result(suspendRoute(s,r,hold),routes[r].name+(hold?' suspended after active flights':' resumed'))}
    if(cmd==='ground'&&a.gate&&!a.shop){a.grounded=!a.grounded;result(true,a.grounded?'Ground order recorded':'Schedule resumed')}
    if(cmd==='assign'){
      const val=(k:string)=>($(k) as HTMLSelectElement).value,g=val('assignGate')
      result(dispatch(s,a.id,g==='Hangar'?null:g as Gate,val('assignRoute') as Route,Number(val('interval')) as 1|2),'Flight schedule saved')
    }
    if(cmd==='repair'){const cost=repairCost(a);ask(cost,'Book maintenance for '+sum(a)+' at '+cash(repairCost(a))+'? The aircraft stays grounded after service.',()=>{
      result(repair(s,a.id,cost),'Maintenance booked · '+sum(a))
    })}
    if(cmd==='toB'||cmd==='toA'){const role=arg as 'checkin'|'baggage'|'ground',n=s.harborStaff?.[role]??0;result(allocate(s,role,n+(cmd==='toB'?1:-1),n),'Roster updated for future dispatches')}
    if(cmd==='hire'||cmd==='dismiss'){
      const role=arg as Role,expected=s.staff[role],hire=cmd==='hire'
      const action=()=>result(changeStaff(s,role,hire?1:-1,expected),(hire?'Hired · ':'Dismissed · ')+roles[role])
      if(hire)ask(recruitment,'Hire '+roles[role]+' for '+cash(recruitment)+' and $35 per future departure?',action)
      else action()
    }
    if(cmd==='sell')ask(-Math.floor(models[a.model].price*.55),'Sell '+sum(a)+' for '+cash(Math.floor(models[a.model].price*.55))+'?',()=>result(sell(s,a.id),'Aircraft sold'))
  }
  function open(t?:Tab,site=false){
    panel.dataset.source=site?'site':'flights'
    syncOnboarding(s,'office');present(panel);switchTab(t??tab)
  }
  $('officeOpen').onclick=()=>open('Live')
  function inspect(c:Category,g?:Gate,section?:'harbor'|'crown'|'sound'){
    category=c
    if(g)selectedStand=g
    open('Expansion',true)
    if(section)$('works-'+section)?.scrollIntoView({block:'start'})
  }
  $('expandOpen').onclick=()=>inspect('Land')
  $('officeClose').onclick=()=>panel.close();panel.onclose=cancel
  function manage(g:Gate){
    const tail=atGate(s,g)
    if(tail)id=tail.id
    open('Fleet')
  }
  function depot(key:Depot){
    open('Cargo')
    $('depot-'+key).scrollIntoView({block:'start'})
  }
  return {refresh,open,inspect,manage,depot}
}
