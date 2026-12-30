import {beginBuild,buildSeconds,jobAt,blocked} from '../simulation/building'
import {bookVisit,permissionTicks,release,visitStatus} from '../simulation/visits'
import {choiceField,choiceIsOpen,configure,field} from './choice'
import {financeSummary,leagueBoard,refreshLeague} from './league'
import {choices,confirmPlan,planeStatus,type FlightPlan} from './planes'
import {serviceAtGate} from './worldActions'
import {preview,priceLabel,jumpLabel,expansionPath} from './projects'
import {projectCard,advanced} from './cards'
import {present} from './dom'
import {shortfall} from './guidance'
import {setText} from './dom'
import {jobs,cargoStand,cargoLock,depots,depotLock,inventory,reserved,storage,type Depot,type Job} from '../simulation/logistics'
import {newTail} from '../simulation/fleet'
import {borderGate,international,overseas} from '../simulation/international'
import {site} from '../simulation/terminals'
import {crownWorks,type CrownProject} from '../simulation/infrastructure'
import {strips,holder,eligible,soundWorks,type Project,type Strip} from '../simulation/traffic'
import {demandPercent} from '../simulation/reputation'
import {gateWorks,improveStand} from '../simulation/stands'
import {runways,type RunwayLevel} from '../config/runway'
import {clock,built,harborProjects,runwayLevel,gateIds,stands,parcelCost,type ExpansionGate} from '../simulation/infrastructure'
import {routeRequirement,allocate,terminalCrew,suspendRoute,changeStaff,repairCost,repairTicks,recruitment,roles,type Role,active,atGate,dispatch,gateGrade,models,routes,compatible,quote,sell,unlock,manifest,type Gate,type Model,type Route,type Tail} from '../simulation/fleet'
import {availableBays,PIER_COST,arrivalLanes,roomCount} from '../simulation/concourse'
import {estimatedRotation,UPGRADE,type Airport} from '../simulation/airport'
import {syncOnboarding} from '../simulation/onboarding'

const cash=(n:number)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))

const grades=['','regional gate','commercial gate','heavy aircraft gate']
const tabs=['Live','Fleet','Dealership','Routes','Finance','Staff','Expansion','Cargo'] as const
const categories=['Runways','Terminals','Gates','Land','Facilities'] as const
export type Category=typeof categories[number]
type Tab=typeof tabs[number]
const line=(label:string,value:string)=>'<div class="officeLine"><span>'+label+'</span><b>'+value+'</b></div>'
const act=(id:string,label:string,reason='')=>'<button data-act="'+id+'" '+(reason?'disabled aria-description="'+esc(reason)+'" title="'+esc(reason)+'"':'')+'>'+label+'</button>'
const sum=(a:Tail)=>'SB '+String(a.id).padStart(3,'0')
export interface BuildAdControl {
  eligible:(id:string)=>boolean
  label:(id:string)=>string
  note:(id:string)=>string
  boost:(id:string)=>void
}
export function office(s:Airport,changed:(msg:string)=>void,portrait:(m:Model)=>string,focusEast:()=>void,focusGate:(gate:Gate)=>void,focusHarbor:()=>void,harborBays:()=>void,focusSound:()=>void,focusCrown:()=>void,crownBays:()=>void,buildAd?:BuildAdControl){
  const $=(id:string)=>document.getElementById(id)!
  const panel=$('office') as HTMLDialogElement,content=$('officeContent'),confirm=$('officeConfirm')
  let tab:Tab='Fleet',id=1,last='',commit:(()=>void)|null=null
  let freightGate:Gate='C4'
  let category:Category='Land',selectedStand:Gate='A1'
  const nav=$('officeNav')
  const tabButton=(t:Tab)=>'<button data-tab="'+t+'">'+(t==='Dealership'?'Buy planes':t==='Fleet'?'My planes':t==='Expansion'?'Expand':t)+'</button>'
  nav.innerHTML=tabs.slice(0,4).map(tabButton).join('')+'<button id="moreFlights" aria-expanded="false" aria-controls="otherTabs">More</button><div id="otherTabs" hidden>'+tabs.slice(4).map(tabButton).join('')+'</div>'
  function more(show:boolean){
    $('moreFlights').setAttribute('aria-expanded',String(show))
    $('otherTabs').hidden=!show
  }
  function framing(key:string){
    if(panel.dataset.project!==key)panel.dataset.project=key
  }
  function switchTab(t:Tab){
    preferred=undefined;tab=t;cancel();delete panel.dataset.quick
    more(tabs.indexOf(t)>=4)
    framing('')
    $('live').hidden=tab!=='Live'
    if(tab==='Live')$('live').querySelector('details')!.open=false
    content.hidden=tab==='Live'
    const league=tab==='Finance'&&panel.dataset.source==='site'
    panel.toggleAttribute('data-league',league)
    panel.toggleAttribute('data-finance',tab==='Finance')
    nav.hidden=league||(tab==='Expansion'||tab==='Live')&&panel.dataset.source==='site'
    setText($('officeTitle'),tab==='Expansion'?'Build':tab==='Live'?'Flight':tab==='Finance'?league?'Tycoon League':'Finance':'Planes')
    refresh(true);panel.scrollTop=0
    $('officeFeedback').textContent=''
  }
  nav.onclick=e=>{const b=(e.target as Element).closest<HTMLButtonElement>('button');if(b?.dataset.tab)switchTab(b.dataset.tab as Tab);else if(b)more($('otherTabs').hidden)}
  let deadline=0,reviewCost=0,origin=''
  function cancel(){
    deadline=0;confirm.hidden=true;commit=null;$('live').inert=content.inert=nav.inert=$('buildMenu').inert=false
    if(panel.open&&origin)content.querySelector<HTMLElement>('[data-act="'+origin+'"]')?.focus({preventScroll:true})
    origin=''
  }
  panel.addEventListener('cancel',e=>{if(commit){e.preventDefault();cancel()}})
  function review(){
    if(deadline)return 'Confirm within '+Math.ceil((deadline-s.elapsed)/10)+'s'
    return 'Cash '+cash(s.cash)+' → '+cash(s.cash-reviewCost)
  }
  function ask(cost:number,message:string,action:()=>void){
    reviewCost=cost
    origin=(document.activeElement as HTMLElement)?.dataset.act??''
    commit=action;$('live').inert=content.inert=nav.inert=$('buildMenu').inert=true;confirm.hidden=false
    confirm.innerHTML='<b id="reviewTitle">'+esc(message)+'<small id="reviewBalance">'+review()+'</small></b>'+act('cancel','Cancel')+act('yes','Confirm')
    confirm.querySelector('button')?.focus()
  }
  confirm.onclick=e=>{const choice=(e.target as HTMLElement).closest('button')?.dataset.act;if(!choice)return
    const fn=commit;cancel();if(choice==='yes')fn?.()}
  function result(ok:boolean,message:string){
    $('officeFeedback').textContent=ok?message:'Operation unavailable. Check your gate, flight status and cash.'
    if(ok){
      if(panel.dataset.quick)panel.close()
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
    const canFly=m!=='titan'&&choices(s,m,preferred).length>0
    const p=models[m],lock=reason(m),bestRoute=s.unlocked.filter(r=>compatible(m,r)).map(r=>quote(s,{...selected(),model:m,route:r,crew:terminalCrew(s,site(selected().gate))}).net).sort((a,b)=>b-a)[0]
    return '<article><img src="'+portrait(m)+'" alt="'+p.shape+'"><section><h3>'+p.name+'</h3>'+status(lock?(s.cash<p.price?'Save up':'Requirements'):m==='titan'?'Cargo':canFly?'Ready to fly':'Hangar only',!lock)+
      '<p>'+(m==='titan'?'60 tonnes':p.seats+' seats'+(!canFly&&!lock?' · No open gate and route':'') )+'</p>'+act('buy-'+m,'Buy · '+cash(p.price),lock)+(lock?'<p>'+lock+'</p>':'')+
      advanced('<small>'+p.shape+'</small>'+(m==='titan'?line('Payload / range','60 t / 8,500 km'):line('Seats / range',(p.seats===base.seats?String(p.seats):base.seats+' → '+p.seats)+' / '+p.range.toLocaleString()+' km'))+
      line('Est. best net',bestRoute!==undefined?cash(bestRoute)+' / flight':'Unlock compatible route')+
      line('Base maintenance',cash(p.upkeep)+' / flight')+line('Gate',grades[p.grade]),m)+'</section></article>'
  }).join('')+'</div>'}
  let preferred:Gate|undefined
  function picker(planes:Tail[],current:Tail){
    return '<div class="planePicker" role="group" aria-label="Choose a plane">'+planes.map(t=>
      '<button aria-pressed="'+(current===t)+'" data-act="tail-'+t.id+'"><img alt="" src="'+portrait(t.model)+'"><b>'+models[t.model].name+
      '</b><small>'+sum(t)+' · '+(t.gate??'Hangar')+'</small><span>'+planeStatus(s,t)+'</span>'+(current===t?'<i aria-hidden="true">✓</i>':'')+'</button>').join('')+'</div>'
  }
  function service(a:Tail,here=false){
    const cost=repairCost(a)
    if(cost>s.cash){$('officeFeedback').textContent=shortfall(s.cash,cost);return}
    const timing=(active(s,a)?'After this flight · ':'')+Math.ceil(repairTicks(s,a)/10)+'s'
    ask(cost,'Service '+sum(a)+' · '+a.condition+'% · '+cash(cost)+' · '+timing+' repair',()=>{
      const ok=(!here||serviceAtGate(s,a))&&bookVisit(s,a.id,cost)
      if(ok&&here)panel.close()
      result(ok,'Service booked · '+sum(a))
      if(!ok&&here)$('officeFeedback').textContent='Plane has left the gate. Book service in My planes.'
    })
    deadline=s.elapsed+permissionTicks
    setText($('reviewBalance'),review())
  }
  function returnToGate(id:number){
    result(release(s,id),'Cleared to return')
  }
  function plan(m:Model,gate?:Gate,owned?:Tail){
    const plans=choices(s,m,gate),expected=owned?.id??s.nextId,price=owned?0:models[m].price
    if(owned&&!plans.length)return
    let chosen=plans[0] as FlightPlan|undefined
    const name=models[m].name
    ask(price,owned?'Fly '+sum(owned)+'?':'Buy '+name+' for '+cash(price)+'?',()=>{
      const ok=confirmPlan(s,m,expected,!owned,chosen)
      if(ok)id=expected
      result(ok,chosen?name+' · '+routes[chosen.route].name+' from '+chosen.gate:name+' delivered to hangar')
    })
    const title=$('reviewTitle')
    if(!chosen){
      title.insertAdjacentHTML('beforeend','<small>'+(m==='titan'?'Hangar only · Choose a contract in Cargo.':'Hangar only · No free gate with a usable route.')+'</small>')
      return
    }
    const options:{value:string,label:string}[]=[...new Set(plans.map(p=>p.route))].map(value=>({value:String(value),label:routes[value].name}))
    if(!owned)options.push({value:'',label:'Hangar only'})
    title.insertAdjacentHTML('afterend','<div class="flightPlan">'+choiceField('planRoute','Destination')+choiceField('planGate','Gate')+'</div>')
    const route=field('planRoute'),gateButton=field('planGate')
    const pick=()=>{chosen=plans.find(p=>p.route===route.value&&p.gate===gateButton.value)}
    const changeRoute=()=>{
      const gates=plans.filter(p=>p.route===route.value).map(p=>({value:p.gate}))
      gateButton.disabled=!route.value
      configure(gateButton,()=>gates,gates[0]?.value??'None','terminal',pick)
      pick()
    }
    configure(route,()=>options,chosen.route,'plane',changeRoute)
    changeRoute()
    route.focus({preventScroll:true})
  }
  function buyAt(g?:Gate,model?:Model){
    open('Dealership');preferred=g
    if(model)content.querySelector<HTMLButtonElement>('[data-act="buy-'+model+'"]')?.focus()
  }
  function assignReady(tail:number,g?:Gate){
    id=tail;open('Fleet')
    if(selected().id===tail)plan(selected().model,g,selected())
  }
  function serviceHere(g:Gate){
    const a=atGate(s,g)
    if(!a)return
    if(tab!=='Live'||!panel.open)manage(g)
    if(serviceAtGate(s,a))service(a,true)
  }
  function fleet(){
    const a=selected(),busy=active(s,a),locked=busy||a.shop>0||!!a.visit
    const ready=!a.gate&&!locked&&a.model!=='titan',serviceDue=a.condition<50&&!a.shop
    const primary=a.visit?line('Service',visitStatus(a))+(a.visit.stage==='cleared'&&s.suspended.includes(a.route)?act('hold-'+a.route,'Resume route'):'')+(a.visit.stage==='ready'?act('return','Return to gate'):''):a.shop?line('Service',busy?'After this flight':'<span id="shopSeconds">'+Math.ceil(a.shop/10)+'</span> seconds left'):
      serviceDue?act('repair',(serviceAtGate(s,a)?'Service plane':'Book service')+' · '+cash(repairCost(a)),shortfall(s.cash,repairCost(a)))+
        (s.cash<repairCost(a)?'<p>'+shortfall(s.cash,repairCost(a))+'</p>':busy&&!serviceAtGate(s,a)?'<p>Repairs start after this flight.</p>':''):''
    return picker(s.fleet,a)+'<section class="planeSummary"><b>'+sum(a)+' · '+(a.gate?'Gate '+a.gate+' → '+routes[a.route].name:'Hangar')+'</b>'+
      '<p>'+(a.model==='titan'?'60 tonnes':models[a.model].seats+' seats')+' · '+a.condition+'% condition</p>'+primary+
      (a.grounded&&a.gate&&!a.visit&&!a.shop?act('ground','Resume flying'):'')+
      (a.model==='titan'?act('cargoTab','Cargo contracts'):ready?(choices(s,a.model).length?act('fly','Start flying'):act('findGate','Find a gate')):'')+'</section>'+
      advanced(line('Est. profit per flight',cash(quote(s,a).net))+line('Lifetime operating profit',cash(a.profit))+line('Completed flights',String(a.flights))+(a.condition<35?'<p>Low condition raises upkeep and extends ground service.</p>':'')+line('Assigned service',(a.gate??'Hangar')+' · '+routes[a.route].name)+
      (a.model==='titan'?'':(runwayLevel(s)<models[a.model].grade?'<p>Dispatch requires '+runways[models[a.model].grade].name+'.</p>':'')+'<fieldset '+(locked?'disabled':'')+'><legend>Flight schedule</legend>'+
        choiceField('assignGate','Gate')+choiceField('assignRoute','Route')+choiceField('interval','Frequency')+act('assign','Apply schedule')+'</fieldset>')+(a.model!=='titan'&&s.unlocked.some(international)?'<p>International dispatch requires a Crown gate and immigration desks.</p>':'')+
      (a.id===1?'<p>The founding Sparrow stays with Seabrook. It can always return to service.</p>':'')+'<div class="holdHint">'+(busy?'<p>Ground this aircraft to hold it after its current flight. Move the previous occupant to the hangar to free a gate.</p>':'')+'</div>'+
      '<div class="officeButtons">'+(a.grounded?'':act('ground','Ground aircraft',!a.gate?'Assign a gate first':a.shop?(busy?'Service on return':'In maintenance'):''))+
      (serviceDue||a.shop||a.condition===100?'':act('repair','Service · '+cash(repairCost(a)),shortfall(s.cash,repairCost(a))))+act('sell','Sell · '+cash(Math.floor(models[a.model].price*.55)),a.id===1?'Founding aircraft':!a.grounded||locked?'Ground and finish the current flight':'')+'</div>','fleet','Advanced management')
  }
  function schedule(a:Tail){
    const route=field('assignRoute')
    if(!route)return
    configure(route,()=>s.unlocked.filter(r=>compatible(a.model,r)).map(value=>({value,label:routes[value].name})),a.route,'plane')
    configure(field('interval'),()=>[{value:'1',label:'Normal'},{value:'2',label:'Extended layover'}],String(a.interval),'landing')
    configure(field('assignGate'),()=>[{value:'Hangar',label:'Hangar'},...gateIds.map(value=>{
      const occupant=atGate(s,value),grade=models[a.model].grade
      const reason=!built(s,value)?'Build this gate first':occupant&&occupant!==a?'Occupied · '+sum(occupant):
        runwayLevel(s)<grade?'Upgrade runway':gateGrade(s,value)<grade?'Upgrade gate':
        !borderGate(s,value,route.value as Route)?'Needs an overseas gate with immigration':''
      return {value,reason}
    })],a.gate??'Hangar','terminal')
  }
  // Preserve the actual form nodes and their pending choices during live updates.
  function updateFleet(){
    const next=document.createElement('template')
    next.innerHTML=fleet()
    const parts='.planePicker span,.planeSummary,details>.officeLine b,fieldset,.officeButtons,.holdHint'
    const now=content.querySelectorAll<HTMLElement>(parts)
    const fresh=next.content.querySelectorAll<HTMLElement>(parts)
    if(now.length!==fresh.length)return false
    const y=panel.scrollTop
    const focused=(document.activeElement as HTMLElement)?.dataset.act
    now.forEach((node,i)=>{
      if(node instanceof HTMLFieldSetElement)node.disabled=(fresh[i] as HTMLFieldSetElement).disabled
      else if(node.innerHTML!==fresh[i].innerHTML)node.replaceChildren(...Array.from(fresh[i].childNodes))
    })
    if(focused&&document.activeElement===document.body)content.querySelector<HTMLButtonElement>('[data-act="'+focused+'"]')?.focus({preventScroll:true})
    panel.scrollTop=y
    return true
  }
  function cargoPanel(){
    const c=s.cargo,tails=s.fleet.filter(a=>a.model==='titan'),a=tails.find(t=>t.id===id)??tails[0]
    const dep=(key:Depot)=>{
      const level=c?.[key]??0,d=depots[key],lock=depotLock(s,key)
      if(jobAt(s,'depot-'+key))return '<section id="depot-'+key+'"><b>'+d.name+'</b> · <strong data-timer="depot-'+key+'"></strong>'+adBoost('depot-'+key)+'</section>'
      const amount=key==='warehouse'?[0,60,90,120]:[0,25,50,75]
      const benefit=amount[level]+(level<3?' → '+amount[level+1]:'')+(key==='warehouse'?' t storage':'% faster repairs')
      const reason=level===3?'':lock.replace('Earn Tier 4 and reclaim the logistics district','Reach airport level 4 and expand the cargo area').replace('Insufficient funds',shortfall(s.cash,d.prices[level]))
      return '<section id="depot-'+key+'">'+projectCard('terminal',d.name,level?'Level '+level:'Cargo district',benefit,
        level<3?act('depot-'+key,(level?'Upgrade':'Build')+' · '+cash(d.prices[level]),reason):'',
        key==='warehouse'?'Faster loading each level. $350 per level per load.':'Normal repair costs still apply.',reason,level<3&&lock&&(!s.infrastructure.logistics||(s.tier??1)<4)?act(s.infrastructure.logistics?'jump-levels':'jump-crown-logistics',s.infrastructure.logistics?'Airport levels':'Cargo district'):'')+'</section>'
    }
    const summary='<h3>Seabrook freight · C4 / C5</h3>'+act('intlWorks','Crown land')+act('freightStand','Upgrade '+freightGate)+act('viewCrown','View site')+
      line('In storage','<span id="stored">'+inventory(s)+'</span> t · '+reserved(s)+' / '+storage(s)+' t reserved')+
      line('Delivered',(c?.deliveries??0)+(c?.deliveries===1?' contract · ':' contracts · ')+(c?.tonnes??0)+' t')+advanced(line('Loads under 40s',String(c?.onTime??0))+line('Operating profit',cash(c?.net??0)),'cargo')+dep('warehouse')+dep('hangar')+
      '<p>Assign a recurring load to a heavy stand. Each takeoff pays once. Ground the Titan in My planes to switch or release its slot.</p>'+
      act('freightGate-C4','C4',freightGate==='C4'?'Selected':'')+act('freightGate-C5','C5',freightGate==='C5'?'Selected':'')+
      act('freighter','Dealership')+act('viewFleet','My planes')+act('freightRoutes','Routes')+
      (a?picker(tails,a):'')
    const sample=a??newTail(0,'titan',null,'greenfield')
    return summary+(a?.gate?act('release-'+a.id,'Release stand',active(s,a)||a.visit||a.shop?'Finish current rotation and service':''):'')+
      (Object.keys(jobs) as Job[]).map(r=>{
        const j=jobs[r],lock=a?cargoLock(s,a,freightGate,r):'Purchase a Titan'
        const tail={...sample,gate:freightGate,route:r,crew:terminalCrew(s,'C')}
        const q=quote(s,tail),seconds=estimatedRotation(s,tail)
        return '<article class="routeRow"><div><h3>'+j.name+' · '+j.tonnes+' t</h3><p>'+routes[r].name+' · Warehouse '+j.level+' · '+cash(q.net)+' est. profit</p>'+advanced(cash(q.revenue)+' − '+cash(q.expenses)+' costs · ~'+seconds+'s · '+cash(Math.round(60*q.net/seconds))+' / min before delays',r)+'</div><div>'+
          act('job-'+r,'Assign '+freightGate,lock)+' '+esc(lock)+'</div></article>'
      }).join('')
  }
  function network(){
    const a=selected().model==='titan'?s.fleet.find(t=>t.model!=='titan')!:selected()
    return '<p>Estimates for '+sum(a)+' · '+models[a.model].name+'. Choose routes in My planes.</p>'+
      (Object.keys(routes) as Route[]).map(r=>{
        const v=routes[r],owned=s.unlocked.includes(r),can=compatible(a.model,r),lock=routeRequirement(s,r)
        const tail={...a,gate:international(r)?gateIds.find(g=>stands[g].terminal==='C'&&gateGrade(s,g)>=models[a.model].grade)??'C1':a.gate,event:undefined,route:r,crew:terminalCrew(s,international(r)?'C':site(a.gate)),demandPct:demandPercent(s.reputation.score)}
        const q=quote(s,tail),recent=s.book.recent.find(e=>e.receipt?.route===r&&!e.receipt.tonnes)
        const terms='tier' in v?'Tier '+v.tier+' · reputation '+v.rep+' · runway '+v.runway+' · '+v.flights+' departures':'Requires '+v.flights+' departures'
        const aircraft=(Object.keys(models) as Model[]).filter(m=>m!=='titan'&&compatible(m,r)).map(m=>models[m].name).join(', ')

        return '<article class="routeRow"><div><h3>'+v.name+'</h3>'+status(owned?s.suspended.includes(r)?'Suspended':'Open':lock?'Locked':'Available',owned?!s.suspended.includes(r):!lock)+'<p>'+(can?q.pax+' passengers · '+cash(q.net)+' est. profit':'Choose another plane')+'</p>'+
          advanced('<small>'+(international(r)?'International · Crown immigration · Gate '+overseas[r].gate+' · ':'Domestic · ')+v.km.toLocaleString()+' km · '+v.demand+' travelers · '+cash(v.fare)+' fare<br>'+
          (can?cash(q.revenue)+' income − '+cash(q.expenses)+' costs · ~'+estimatedRotation(s,tail)+'s before delays':'Outside this plane’s range or size')+'<br>'+terms+'<br>'+aircraft+' · Latest profit '+(recent?cash(recent.amount):'No recent flight')+'</small>',r)+'</div><div>'+
          (international(r)?act('intlWorks','Crown requirements'):'')+(owned?act('viewFleet','Manage assignment')+act('hold-'+r,s.suspended.includes(r)?'Resume route':'Suspend route'):act('route-'+r,'Unlock · '+cash(v.price),lock))+(owned?'':esc(lock))+'</div></article>'
      }).join('')
  }
  function finance(){
    const b=s.book,profit=b.revenue-b.expenses,flights=b.trend
    const max=Math.max(1,...flights.map(r=>Math.abs(r.net))),best=Object.entries(b.byRoute).sort((a,c)=>c[1]-a[1])[0]
    const board=panel.hasAttribute('data-league')?leagueBoard(s):act('league','Tycoon League →')
    return financeSummary(s)+board+advanced('<p>Value = cash + owned planes, routes, land, buildings and upgrades at their listed prices. Gate B2 counts through its plane and route.</p><p>Profit = flight income minus running and repair costs. Rivals grow only while you play, for up to six game hours. Pass them by $1 to move up.</p>'+
      '<div class="officeStats">'+line('Revenue',cash(b.revenue))+line('Operating expenses',cash(b.expenses))+line('Operating profit',cash(profit))+line('Per simulation minute','<span id="perMinute">'+cash(s.elapsed?Math.round(profit*600/s.elapsed):0)+'</span>')+'</div>'+
      line('Top route by flight profit',best?routes[best[0] as Route].name+' · '+cash(best[1]):'Awaiting a departure')+
      '<h3>Recent flight profits</h3><div class="profitChart">'+(flights.length?flights.map(r=>'<i title="'+routes[r.route].name+' · '+cash(r.net)+'" style="height:'+Math.max(3,Math.abs(r.net)*95/max)+'%"></i>').join(''):'First receipt on departure')+'</div>'+
      advanced('<h3>Profit by aircraft</h3>'+s.fleet.map(a=>line(sum(a)+' · '+models[a.model].name,cash(a.profit))).join(''),'profits')+
      '<h3>Cash journal</h3><small>Operating totals start with the first recorded receipt. Asset purchases and grants appear in cash flow.</small>'+
      b.recent.map(e=>{
        const r=e.receipt,title=esc(e.label)+' <b>'+cash(e.amount)+'</b>'
        return r?'<details><summary>'+title+'</summary>'+(r.tonnes?line('Contract · '+r.tonnes+' t',cash(r.freight!)):line('Tickets · '+r.pax+' passengers',cash(r.tickets)))+line('Airport service',cash(r.service))+line('Commercial concessions',cash(r.commercial))+line('Café / lounge',cash(r.cafe)+' / '+cash(r.lounge))+(r.dining||r.premium?line('Dining / premium access',cash(r.dining??0)+' / '+cash(r.premium??0)):'')+(r.duty?line('Duty-free',cash(r.duty)):'')+line('Fuel / maintenance',cash(r.fuel)+' / '+cash(r.maintenance))+line('Staff / airport overhead',cash(r.wages)+' / '+cash(r.operations))+line('Route costs',cash(r.fees))+'</details>':line(esc(e.label),cash(e.amount))
      }).join(''),'finances','Advanced finances')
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
    return '<p>Hire for $250 · $35 per flight. Changes start next flight.</p>'+advanced(
      line('Passenger bottleneck',boarding===arrivals?'Balanced lanes':boarding<arrivals?'Boarding':'Baggage claim')+
      line('Next flight payroll',cash(96+35*Object.values(crew).reduce((total,n)=>total+n,0)))+
      (s.infrastructure.terminalB?line('Harbor payroll / dispatch',cash(96+35*Object.values(harbor).reduce((a,b)=>a+b,0))):'')+
      (s.infrastructure.terminalC?line('Crown payroll / dispatch',cash(96+35*Object.values(crown).reduce((a,b)=>a+b,0))):''),
      'crew')+
      (Object.keys(roles) as Role[]).map(r=>'<article class="routeRow"><div><h3>'+roles[r]+' · '+s.staff[r]+'/3</h3><p>'+effects[r]+'</p></div><div>'+
        (r==='engineer'?'<small>Airport-wide engineering</small>':line('A / B / C / unassigned',crew[r]+' / '+harbor[r]+' / '+crown[r]+' / 0')+
        (s.infrastructure.terminalC?act('toC-'+r,'A → C',crew[r]?'':'None in A')+act('fromC-'+r,'C → A',crown[r]?'':'None in C'):'')+
        (s.infrastructure.terminalB?act('toB-'+r,'Move to B',crew[r]?'':'None in A')+act('toA-'+r,'B → A',harbor[r]?'':'None in B'):''))+
        act('hire-'+r,'Hire · $250',s.staff[r]>=3?'Roster full':s.cash<recruitment?'Not enough money':'')+
        act('dismiss-'+r,'Dismiss',s.staff[r]===0?'Base crew retained':'')+'</div></article>').join('')
  }
  function order(id:string,price:number,name:string){
    if(jobAt(s,id))return
    ask(price,name+' · '+cash(price)+' · '+buildSeconds(id)+'s',()=>{
      const ok=beginBuild(s,id,price)
      result(ok,'Building · '+name)
      if(!ok)$('officeFeedback').textContent='Check cash and finish related work first.'
    })
  }
  function adBoost(id:string){
    if(!buildAd?.eligible(id))return ''
    return '<button class="adRewardBtn" data-act="adboost-'+id+'">'+esc(buildAd.label(id))+'</button><small class="adRewardNote">'+esc(buildAd.note(id))+'</small>'
  }
  function card(id:string,state:string,details='',extra='',title=''){
    const p=preview(s,id)
    if(jobAt(s,id))return '<section id="work-'+id+'">'+projectCard(p.art,p.name,'Building',p.benefit,'<strong data-timer="'+id+'"></strong>'+adBoost(id))+'</section>'
    const cmd=id==='runway'?'runway-'+(runwayLevel(s)+1):id
    const next=p.next||(p.reason.startsWith('Need $')?'live':'')
    const shortcut=next?act('jump-'+next,next==='live'&&s.flights?'Earn from flights →':jumpLabel(s,next)+' →'):extra
    return '<section id="work-'+id+'">'+projectCard(p.art,title||p.name,state+(p.complete?' · Complete':p.reason.startsWith('Paid')?' · Building':p.reason?' · Locked':' · Ready'),
      p.benefit+(p.complete?'':' · '+buildSeconds(id)+'s'),p.complete?'':act(cmd,priceLabel(p),p.reason),details,p.reason,shortcut)+(next?extra:'')+'</section>'
  }
  function land(){
    const east=card('build-east','Island expansion','Connects the runway to two plots. Gates and planes are sold separately. '+act('inspectEast','View in 3D'))
    const district=(['A2','A3'] as const).map(g=>card('build-'+g,'Terminal A','Up to 180 seats · '+cash(stands[g].overhead)+' per departure')).join('')+
      '<div id="works-harbor">'+card('harbor-land','Island expansion',act('inspectHarbor','View in 3D'))+'</div>'
    return east+(s.infrastructure.east?district:advanced(district,'east','Future gates & harbor'))
  }
  function crownPanel(){
    const h=s.infrastructure.terminalC
    const stats=h?line('Arrivals / boarding per second',2*arrivalLanes(h,terminalCrew(s,'C').baggage)+' / '+2*(h.level+roomCount(h,'kiosk')+terminalCrew(s,'C').checkin)):''
    return '<div id="works-crown">'+(category==='Land'?card('crown-crown','Crown apron',act('viewCrown','View Crown site')+act('freightGates','See gates'))+
      card('crown-logistics','Cargo district'):card(h?'crown-hall':'crown-terminal',h?'Level '+h.level:'Crown','Separate arrivals, security and boarding. Expand to eight slots. $220 per departure.'+stats+act('viewCrown','View Crown site'),h?act('crownBays','Manage Crown bays'):''))+'</div>'
  }
  function traffic(id:Strip){
    const g=holder(s,id),stats=s.infrastructure.traffic,level=id==='main'?runwayLevel(s):s.infrastructure.sound
    if(!level)return ''
    const queue=s.fleet.filter(a=>a.gate&&clock(s,a.gate).queued!==undefined&&eligible(s,a.gate,a,id)&&
      (active(s,a)||(!a.grounded&&!a.shop&&!s.suspended.includes(a.route)))).map(a=>a.gate)
    const fit=Object.values(models).filter(m=>m.grade<=level).map(m=>m.name)
    return line('In use',g?sum(atGate(s,g)!)+' · '+g:'Clear')+line('Waiting planes',queue.join(', ')||'None')+
      line('Time in use',stats?.age?Math.round(100*stats[id]/stats.age)+(s.infrastructure.sound?'% since second opening':'% since tracking'):'Measuring')+
      line('Fee per departure',cash(strips[id].fee))+'<p>'+fit.join(' · ')+'</p>'
  }
  function soundPanel(){
    const i=s.infrastructure
    const project:Project=!i.bank?'bank':!i.sound?'pave':'heavy'
    return '<div id="works-sound">'+card('sound-'+project,i.sound?runways[i.sound].name:i.bank?'Sound Bank · Land ready':'Second runway',
      'East–west · Connects the east apron and Harbor.'+traffic('sound')+act('viewSound','View site'))+'</div>'
  }
  function expansion(){
    const menu='<nav class="infraCategories" aria-label="Build categories">'+categories.map(c=>
      '<button data-act="category-'+c+'" aria-pressed="'+(category===c)+'">'+c+'</button>').join('')+'</nav>'
    const h=s.infrastructure.terminalB
    let body=''
    if(category==='Land')body=land()+(h?soundPanel():advanced(soundPanel(),'sound','Second runway'))+(s.infrastructure.sound?crownPanel():advanced(crownPanel(),'crown','Future islands'))
    if(category==='Runways'){
      const level=runwayLevel(s),next=level<3?runways[(level+1) as RunwayLevel]:null
      body=card('runway','Level '+level+' · '+runways[level].name,
        line('Capacity','One plane at a time')+line('Connected gates',String(gateIds.filter(g=>built(s,g)).length))+
        line('Length',String(62+2*runways[level].extension)+(next?' → '+(62+2*next.extension):''))+traffic('main'))+soundPanel()
    }
    if(category==='Terminals'){
      body=card('hall','Level '+s.level,line('Lanes per service',s.level===1?'1 → 2':'2')+line('Included in airport costs','$80 per departure'),s.level===2?act('hall','View terminal'):'')+
        '<div id="works-harbor">'+card(h?'harbor-hall':'harbor-terminal',h?'Level '+h.level:'Harbor',
        (h?line('Arrivals / boarding per second',2*arrivalLanes(h,terminalCrew(s,true).baggage)+' / '+2*(h.level+roomCount(h,'kiosk')+terminalCrew(s,true).checkin)):'')+
        'Expandable to eight slots. $160 per departure.'+act('inspectHarbor','View site'),h?act('harborBays','Manage harbor bays'):'')+'</div>'+crownPanel()
    }
    if(category==='Facilities'){
      body=projectCard('shop','Terminal A',roomCount(s)+' / '+availableBays(s)+' slots used',s.pier?'East pier open':'Build two facilities to add 4 slots for '+cash(PIER_COST),'')
      if(h)body+=projectCard('shop','Terminal B','Harbor',roomCount(h)+' / '+availableBays(h)+' slots used',act('harborBays','Manage harbor bays'))
      const c=s.infrastructure.terminalC
      if(c)body+=projectCard('shop','Terminal C','Crown',roomCount(c)+' / '+availableBays(c)+' slots used',act('crownBays','Manage Crown bays')+act('cargoTab','Warehouse & hangar'))
    }
    if(category==='Gates'){
      const g=selectedStand,tail=atGate(s,g),grade=gateGrade(s,g),st=stands[g]
      const detail=line('Terminal',st.terminal)+line('Gate cost per flight',cash(st.overhead))
      body=built(s,g)?card('improve-'+g,'Level '+grade+' · '+(tail?sum(tail):'Available'),
        detail+line('Gate type',grades[grade])+(grade<3?line('Base service speed',(s.infrastructure.grades?.[g]??1)+'× → '+(grade+1)+'×'):'')+act('inspectStand','View gate in 3D')):
        card('build-'+g,'New gate',detail+(g==='B2'?'Lakeside shuttle with Regional Sparrow':act(st.x>98?'viewCrown':st.terminal==='B'?'inspectHarbor':'inspectEast','View site')))
      body+='<div class="infraCategories gateList">'+gateIds.map(id=>'<button data-act="stand-'+id+'" aria-pressed="'+(id===g)+'" class="'+(built(s,id)?'builtStand':'futureStand')+'">'+id+'</button>').join('')+'</div>'
    }
    const plan='<details class="sitePlan"><summary>Construction site plan</summary><div class="planRunway">09 ━ ━ ━ ━ 27</div><div class="planStands">'+
      gateIds.map(g=>'<button data-act="plot-'+g+'" class="'+(built(s,g)?'operating':'planned')+'" aria-label="Inspect '+g+'">'+g+'</button>').join('')+
      '</div><div class="planHalls"><span>Terminal A</span><span class="'+(h?'operating':'planned')+'">Harbor B</span><span class="'+(s.infrastructure.terminalC?'operating':'planned')+'">Crown C</span></div><small>Dashed outlines show unbuilt plots.</small></details>'
    const path=category==='Land'?expansionPath(s):[]
    const current=path.findIndex(step=>!step.done)
    const road=path.length?'<details class="journey"><summary>Island map · '+path.filter(p=>p.done).length+' / '+path.length+' projects</summary><ol>'+
      path.map((step,n)=>'<li class="'+(step.done?'finished':'')+'">'+act('jump-'+step.id,(step.done?'✓ ':String(n+1)+' · ')+step.label)+(n===current?' Next':'')+'</li>').join('')+
      '</ol><small>Suggested order. Build any ready project.</small></details>':''
    return menu+road+body+plan
  }
  let lastStats=-1,lastLeague=-1
  function refresh(force=false){
    if(!panel.open)return
    setText($('officeCash'),cash(s.cash))
    if(deadline&&s.elapsed>=deadline){
      cancel()
      $('officeFeedback').textContent='No charge · Tap service to try again.'
    }
    if(commit)setText($('reviewBalance'),review())
    const timers=()=>{
      if(s.construction)content.querySelectorAll<HTMLElement>('[data-timer]').forEach(el=>{
        const j=jobAt(s,el.dataset.timer!)
        if(j)setText(el,(blocked(s,j.id)?'Waiting for traffic · ':'Building · ')+Math.ceil(j.left/10)+'s')
      })
    }
    if(s.construction&&s.elapsed%10===0)timers()
    const a=selected(),top=s.book.recent[0],key=[tab,s.construction?.map(j=>j.id+':'+(buildAd?.eligible(j.id)?1:0)).join(),tab==='Fleet'||tab==='Cargo'?s.fleet.map(t=>planeStatus(s,t)).join():0,s.infrastructure.sound,s.infrastructure.soundOrder,category==='Runways'&&tab==='Expansion'?Math.floor(s.elapsed/20):0,runwayLevel(s),s.infrastructure.runwayOrder,id,s.cash,s.flights,s.level,s.pier,s.secondGate,s.nextId,s.unlocked.length,s.fleet.length,a.grounded,a.shop>0,active(s,a),a.gate,a.route,a.interval,s.book.recent.length,top?.at??-1,top?.label??''].join('/')
    if(tab==='Cargo'&&$('stored'))setText($('stored'),String(inventory(s)))
    const shopTime=$('shopSeconds')
    if(shopTime)setText(shopTime,String(Math.ceil(a.shop/10)))
    const minute=$('perMinute')
    if(minute&&s.elapsed>=lastStats+5){
      lastStats=s.elapsed
      setText(minute,cash(s.elapsed?Math.round((s.book.revenue-s.book.expenses)*600/s.elapsed):0))
    }
    if(!force&&last===key){
      if(tab!=='Finance'||s.elapsed-lastLeague<10)return
      lastLeague=s.elapsed
      if(refreshLeague(s,content))return
    }
    if(tab==='Finance')lastLeague=s.elapsed
    // A live rebuild would detach the open selector's options and lose its pending choice.
    if(tab==='Fleet'&&choiceIsOpen())return
    if(!force&&tab==='Fleet'&&updateFleet()){last=key;return}
    const topBefore=panel.scrollTop
    const focused=content.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.act:undefined
    last=key
    nav.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)))
    $('buildMenu').hidden=tab!=='Expansion'||category!=='Facilities'
    if(tab==='Live')return
    const opened=new Set(Array.from(content.querySelectorAll<HTMLDetailsElement>('details[open][data-extra]'),el=>el.dataset.extra))
    const scroll=content.querySelector('.planePicker')?.scrollLeft??0
    content.innerHTML=tab==='Cargo'?cargoPanel():tab==='Fleet'?fleet():tab==='Dealership'?dealer():tab==='Routes'?network():tab==='Staff'?staffing():tab==='Expansion'?expansion():finance()
    timers()
    if(tab==='Fleet')schedule(a)
    const strip=content.querySelector('.planePicker')
    if(strip){
      strip.scrollLeft=scroll
      const chosen=strip.querySelector<HTMLElement>('[aria-pressed=true]')
      if(chosen)strip.scrollLeft+=chosen.getBoundingClientRect().left-strip.getBoundingClientRect().left
    }
    if(opened.size)content.querySelectorAll<HTMLDetailsElement>('details[data-extra]').forEach(d=>{d.open=opened.has(d.dataset.extra)})
    if(panel.dataset.quick){
      const target=$('work-'+panel.dataset.quick)
      if(target)content.replaceChildren(target)
    }
    if(focused){
      const next=content.querySelector<HTMLButtonElement>('[data-act="'+focused+'"]')
      if(next&&!next.disabled)next.focus({preventScroll:true})
      else nav.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({preventScroll:true})
    }
    if(tab==='Fleet')panel.scrollTop=topBefore
  }
  content.onclick=e=>{
    const b=(e.target as HTMLElement).closest('button');if(!b||b.disabled||commit)return
    const [cmd,arg]=b.dataset.act!.split('-'),a=selected()
    if(cmd==='league')open('Finance',true)
    if(cmd==='adboost'){buildAd?.boost(b.dataset.act!.slice(8));return}
    if(cmd==='jump'){jump(b.dataset.act!.slice(5));return}
    if(cmd==='freightGates'){category='Gates';refresh(true)}
    if(cmd==='cargoTab')switchTab('Cargo')
    if(cmd==='freighter')switchTab('Dealership')
    if(cmd==='freightRoutes')switchTab('Routes')
    if(cmd==='freightStand'){selectedStand=freightGate;category='Gates';switchTab('Expansion')}
    if(cmd==='freightGate'){freightGate=arg as Gate;refresh(true)}
    if(cmd==='release')result(dispatch(s,+arg,null,'greenfield'),'Freight slot released')
    if(cmd==='depot'){
      const key=arg as Depot,expected=s.cargo?.[key]??0,d=depots[key]
      order('depot-'+key,d.prices[expected],d.name+' · Level '+(expected+1))
    }
    if(cmd==='job'){
      const t=a.model==='titan'?a:s.fleet.find(t=>t.model==='titan')
      if(t){id=t.id;result(dispatch(s,id,freightGate,arg as Route),'Contract assigned · '+routes[arg as Job].name)}
    }
    if(['improve','crown','sound','runway','harbor','build'].includes(cmd)){
      const id=cmd==='runway'?'runway':b.dataset.act!
      const p=preview(s,id)
      if(!p.complete&&!p.reason)order(id,p.price,p.verb+' · '+p.name)
      return
    }
    if(cmd==='viewCrown'){panel.close();focusCrown()}
    if(cmd==='crownBays'){panel.close();crownBays()}
    if(cmd==='toC'||cmd==='fromC'){
      const r=arg as 'checkin'|'baggage'|'ground',n=s.crownStaff?.[r]??0
      result(allocate(s,r,n+(cmd==='toC'?1:-1),n,'C'),'Staff moved for future flights')
    }
    if(cmd==='intlWorks'){category='Terminals';switchTab('Expansion')}
    if(cmd==='viewSound'){panel.close();focusSound()}
    if(cmd==='harborBays'){panel.close();harborBays()}
    if(cmd==='inspectHarbor'){panel.close();focusHarbor()}
    if(cmd==='category'){framing('');category=arg as Category;if(category==='Gates'&&!s.secondGate)selectedStand='B2';refresh(true);panel.scrollTop=0}
    if(cmd==='plot'){selectedStand=arg as Gate;framing('build-'+selectedStand);category='Gates';refresh(true);panel.scrollTop=0}
    if(cmd==='stand'){selectedStand=arg as Gate;framing('build-'+selectedStand);refresh(true);panel.scrollTop=0}
    if(cmd==='inspectStand'){panel.close();focusGate(selectedStand)}
    if(cmd==='hall'||cmd==='bays'){panel.close();$(cmd==='hall'?'guideUpgrade':'buildMenu').click()}
    if(cmd==='tail'){id=Number(arg);refresh(true)}
    if(cmd==='inspectEast'){panel.close();focusEast()}
    if(cmd==='viewFleet')switchTab('Fleet')
    if(cmd==='buy')plan(arg as Model,preferred)
    if(cmd==='fly')plan(a.model,undefined,a)
    if(cmd==='findGate')inspect('Gates')
    if(cmd==='route'){const r=arg as Route;ask(routes[r].price,'Unlock '+routes[r].name+' for '+cash(routes[r].price)+'?',()=>result(unlock(s,r),'Route unlocked · '+routes[r].name))}
    if(cmd==='hold'){const r=arg as Route,hold=!s.suspended.includes(r);result(suspendRoute(s,r,hold),routes[r].name+(hold?' suspended after active flights':' resumed'))}
    if(cmd==='return')returnToGate(a.id)
    if(cmd==='ground'&&a.gate&&!a.visit&&!a.shop){a.grounded=!a.grounded;result(true,a.grounded?'Ground order recorded':'Schedule resumed')}
    if(cmd==='assign'){
      const val=(k:string)=>field(k).value,g=val('assignGate')
      result(dispatch(s,a.id,g==='Hangar'?null:g as Gate,val('assignRoute') as Route,Number(val('interval')) as 1|2),'Flight schedule saved')
    }
    if(cmd==='repair')service(a)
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
    framing(g?'build-'+g:section==='sound'?'sound-pave':section==='harbor'?'harbor-terminal':section==='crown'?'crown-terminal':c==='Runways'?'runway':'')
    const target=section?$('works-'+section):null
    if(target)target.scrollIntoView({block:'start'})
  }
  $('leagueOpen').onclick=()=>open('Finance',true)
  $('expandOpen').onclick=()=>inspect('Land')
  $('officeClose').onclick=()=>panel.close();panel.onclose=cancel
  function manage(g:Gate){
    const tail=atGate(s,g)
    if(tail)id=tail.id
    open('Fleet')
  }
  function depot(key:Depot){
    open('Cargo')
    framing(key)
    $('depot-'+key).scrollIntoView({block:'start'})
  }
  function jump(key:string){
    if(key.startsWith('route-')){
      open('Routes')
      content.querySelector<HTMLButtonElement>('[data-act="'+key+'"]')?.focus()
      return
    }
    if(key==='live'){open('Live');return}
    if(key==='fleet'){open('Fleet');return}
    if(key==='goals'||key==='levels'){
      $('missionsOpen').click()
      if(key==='levels'){
        const map=$('roadmap') as HTMLDetailsElement
        map.open=true;map.scrollIntoView({block:'start'})
      }
      return
    }
    if(key==='hall'){$('guideUpgrade').click();return}
    const p=preview(s,key)
    if(p.art==='gate'){
      const gate=key.split('-')[1] as Gate
      inspect('Gates',gate)
      key=(built(s,gate)?'improve-':'build-')+gate
    }else{
      inspect(p.art==='terminal'?'Terminals':p.art==='runway'?'Runways':'Land')
      if(key==='harbor-terminal'&&s.infrastructure.terminalB)key='harbor-hall'
      if(key==='crown-terminal'&&s.infrastructure.terminalC)key='crown-hall'
    }
    framing(key)
    const card=$('work-'+key)??(key.startsWith('sound-')?$('works-sound'):null)
    if(card){
      const group=card.closest('details');if(group)group.open=true
      card.tabIndex=-1;card.focus({preventScroll:true})
      card.scrollIntoView({block:'start'})
    }
  }
  function quick(key:string){
    jump(key)
    if(!panel.open||tab!=='Expansion')return
    const target=$('work-'+key)
    if(target){
      panel.dataset.quick=key;content.replaceChildren(target);panel.scrollTop=0
    }
  }
  return {refresh,open,inspect,returnToGate,serviceHere,buyAt,assignReady,manage,depot,jump,quick}
}
