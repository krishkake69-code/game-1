import {built,clock,gateIds,type Gate} from './simulation/infrastructure'
import {atGate,models,routes,manifest} from './simulation/fleet'
import './style.css'
import {office} from './ui/office'
import {roomCount} from './simulation/concourse'
import {setupPlanner} from './ui/planner'
import {createWorld} from './rendering/world'
import {load,save} from './platform/save'
import {TICK,UPGRADE,phases,progress,tick,upgrade,passengers,type Phase} from './simulation/airport'
import {icon} from './ui/icons'

const el=(id:string)=>document.getElementById(id)!
const button=(id:string)=>el(id) as HTMLButtonElement
const money=(n:number)=>'$'+n.toLocaleString('en-US')
const labels:Record<Phase,string>={APPROACH:'Final approach',LANDING:'Landing roll',TAXI_TO_GATE:'Taxiing to gate',PARKED:'At gate',DISEMBARKING:'Arrivals processing',SERVICING:'Ground service',BOARDING:'Boarding',PUSHBACK:'Pushback',TAXI_TO_RUNWAY:'Taxiing to runway',TAKEOFF:'Taking off',DEPARTED:'Flight complete'}
for(const node of document.querySelectorAll<HTMLElement>('[data-icon]'))node.innerHTML=icon(node.dataset.icon!)
const s=load(),panel=el('panel') as HTMLDialogElement
let noticeTimer=0
function notify(message:string){el('notice').textContent=message;clearTimeout(noticeTimer);noticeTimer=window.setTimeout(()=>el('notice').textContent='',3500)}
function persist(){if(!save(s))notify('Storage unavailable. Progress is held in this tab.')}
let focusConcourse=()=>{}
const planner=setupPlanner(s,message=>{persist();update();notify(message)},()=>focusConcourse())
let refreshOffice=()=>{}
let selectedGate:Gate='A1',displayedLeg=''
button('switchFlight').onclick=()=>{const open=gateIds.filter(g=>built(s,g));selectedGate=open[(open.indexOf(selectedGate)+1)%open.length];update()}
function update() {
  el('cash').textContent=money(s.cash);el('flights').textContent=String(s.flights);el('passengers').textContent=String(passengers(s))
  el('level').textContent='LV. '+s.level
  const current=clock(s,selectedGate)
  const tail=atGate(s,selectedGate)
  document.querySelector('.planeinfo')!.textContent=tail?models[tail.model].name+' · '+manifest(tail)+' passengers':'Assign an aircraft in Flight office'
  el('phase').textContent=!tail?'Stand available':current.phase==='DEPARTED'&&tail.shop?'Under maintenance':current.phase==='DEPARTED'&&tail.grounded?'Grounded':current.phase==='DEPARTED'&&s.suspended.includes(tail.route)?'Route suspended':labels[current.phase];el('bar').style.width=100*(phases.indexOf(current.phase)+progress(s,0,current))/phases.length+'%'
  const outbound=phases.indexOf(current.phase)>=phases.indexOf('BOARDING'),destination=tail?routes[tail.route].name:'Unassigned'
  const leg=destination+outbound+tail?.id
  if(leg!==displayedLeg){
    document.querySelector('.route')!.innerHTML=(outbound?'Seabrook':destination)+' <i>'+icon('plane')+'</i> '+(outbound?destination:'Seabrook')
    document.querySelector('.code')!.textContent=tail?'SB '+String(tail.id).padStart(3,'0'):'—';displayedLeg=leg
  }
  button('switchFlight').disabled=!s.secondGate;button('switchFlight').textContent=('GATE '+selectedGate)+(s.secondGate?' ⇄':'')
  planner.refresh();refreshOffice()
  el('offer').textContent=s.level===1?'Extend the passenger hall to add one permanent lane for arrivals and one for boarding.':'Both permanent lanes are open. Fit out concourse bays to add specialist capacity.'
  const arrivals=2*(s.level+roomCount(s,'baggage')+s.staff.baggage),boarding=2*(s.level+roomCount(s,'kiosk')+s.staff.checkin)
  el('capacity').textContent=arrivals+' arriving / '+boarding+' boarding per sec'
  button('buy').disabled=s.level===2||s.cash<UPGRADE
  el('buy').textContent=s.level===2?'Terminal fully upgraded':'Expand terminal · '+money(UPGRADE)
}
function openPanel(){update();if(!panel.open)panel.showModal()}
button('details').onclick=openPanel;button('close').onclick=()=>panel.close()
button('buy').onclick=()=>{if(upgrade(s)){persist();update();panel.close();notify('Passenger hall expanded · Capacity doubled')}}
function start(){
  const world=createWorld(el('world') as HTMLCanvasElement,openPanel,planner.selectBay)
  focusConcourse=world.focusConcourse
  refreshOffice=office(s,message=>{persist();update();notify(message)},world.portrait,world.focusEast)
  let paused=false,speed=1,last=performance.now(),acc=0,frames=0,raf=0
  button('pause').onclick=()=>{
    paused=!paused;const btn=button('pause')
    btn.innerHTML=icon(paused?'play':'pause');btn.ariaLabel=btn.title=paused?'Resume simulation':'Pause simulation'
    last=performance.now()
  }
  button('speed').onclick=()=>{speed=speed===1?2:1;el('speed').textContent=speed+'×'}
  button('plus').onclick=()=>world.zoom(1.2);button('minus').onclick=()=>world.zoom(1/1.2)
  button('rotate').onclick=()=>world.rotate(1);button('reset').onclick=world.reset
  function frame(now:number){
    const delta=Math.max(0,Math.min(.5,(now-last)/1000));last=now
    if(!paused)acc+=delta*speed
    let changed=false
    while(acc>=TICK){
      const before=s.flights,previousEntry=s.book.recent[0],previousCash=s.cash;tick(s);acc-=TICK;frames++;changed=true
      if(s.flights!==before){
        persist();notify('Flight complete · +'+money(s.cash-previousCash))
        const marker=document.createElement('span');marker.className='incomeMarker';marker.textContent='+'+money(s.cash-previousCash)
        el('game').append(marker);window.setTimeout(()=>marker.remove(),1800)
      }else if(s.book.recent[0]!==previousEntry&&s.book.recent[0]?.label.startsWith('Service complete')){
        persist();notify(s.book.recent[0].label+' · Ready to resume')
      }
      else if(frames%50===0)persist()
    }
    if(changed)update()
    world.draw(s,acc/TICK);raf=requestAnimationFrame(frame)
  }
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(raf);if(document.hidden)persist();else{last=performance.now();raf=requestAnimationFrame(frame)}
  })
  window.addEventListener('pagehide',persist)
  update();raf=requestAnimationFrame(frame)
}
try{start()}catch(error){
  console.error(error);el('fatal').hidden=false;el('fatal').textContent='Seabrook needs WebGL 2 to render. Enable hardware acceleration and reload the game.'
}
