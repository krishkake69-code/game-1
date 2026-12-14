import './style.css'
import {createWorld} from './rendering/world'
import {load,save} from './platform/save'
import {TICK,PAYOUT,UPGRADE,phases,progress,tick,upgrade,passengers,type Phase} from './simulation/airport'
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
let displayedOutbound:boolean | undefined
function update() {
  el('cash').textContent=money(s.cash);el('flights').textContent=String(s.flights);el('passengers').textContent=String(passengers(s))
  el('level').textContent='LV. '+s.level
  el('phase').textContent=labels[s.phase];el('bar').style.width=100*(phases.indexOf(s.phase)+progress(s))/phases.length+'%'
  const outbound=phases.indexOf(s.phase)>=phases.indexOf('BOARDING')
  if(outbound!==displayedOutbound){
    document.querySelector('.route')!.innerHTML=(outbound?'Seabrook':'Greenfield')+' <i>'+icon('plane')+'</i> '+(outbound?'Greenfield':'Seabrook')
    displayedOutbound=outbound
  }
  el('offer').textContent=s.level===1?'Add a second processing lane to board and unload each flight in half the time.':'Both processing lanes are open. Your expanded hall handles four passengers per second.'
  el('capacity').textContent=s.level===1?'2 → 4 pax/sec':'4 pax/sec'
  button('buy').disabled=s.level===2||s.cash<UPGRADE
  el('buy').textContent=s.level===2?'Terminal fully upgraded':'Expand terminal · '+money(UPGRADE)
}
function openPanel(){update();if(!panel.open)panel.showModal()}
button('details').onclick=openPanel;button('close').onclick=()=>panel.close()
button('buy').onclick=()=>{if(upgrade(s)){persist();update();panel.close();notify('Passenger hall expanded · Capacity doubled')}}
function start(){
  const world=createWorld(el('world') as HTMLCanvasElement,openPanel)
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
      const before=s.flights;tick(s);acc-=TICK;frames++;changed=true
      if(s.flights!==before){persist();notify('Flight complete · +'+money(PAYOUT))}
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
