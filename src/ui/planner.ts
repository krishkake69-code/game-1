import {beginBuild,jobAt,buildSeconds,conflictsWithBuild} from '../simulation/building'
import {present} from './dom'
import {shortfall} from './guidance'
import {setHidden,setText} from './dom'
import {international} from '../simulation/international'
import {hall,terminalId,type Selection} from '../simulation/terminals'
import {built,clock,stands,gateIds} from '../simulation/infrastructure'
import {manifest} from '../simulation/fleet'
import {aircraftFor} from '../simulation/airport'
import {refund,overhead,capacity,upgradePrice,availableBays,catalog,claim,GATE_COST,goals,moveRoom,PIER_COST,remove,roomCount,type Facility} from '../simulation/concourse'
import {progress,settlement,type Airport} from '../simulation/airport'
import {icon} from './icons'
const money=(v:number)=>'$'+v.toLocaleString('en-US')
const get=(id:string)=>document.getElementById(id)!
const btn=(id:string)=>get(id) as HTMLButtonElement
const palette:Record<Facility,string>={kiosk:'#489d9e',baggage:'#6e899a',cafe:'#d88456',lounge:'#8ea365',security:'#547e97',restroom:'#80adb5',restaurant:'#bf7653',premium:'#9b83ac',immigration:'#247656',duty:'#c68a27'}
function benefit(k:Facility){
  if(k==='duty')return 'Overseas sales · Terminal C, level 4 airport'
  if(k==='premium')return 'Premium seats · Level 2 airport'
  return catalog[k].effect
}
const kinds=Object.keys(catalog) as Facility[]
function furnishings(ctx:CanvasRenderingContext2D,kind:Facility){
  function rect(color:string,x:number,y:number,w:number,h:number){
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h)
  }
  function disc(color:string,x:number,y:number,r:number){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  if(overhead(kind)){rect(palette[kind],-29,-17,58,34);ctx.fillStyle='#fff';ctx.font='bold 19px sans-serif';ctx.textAlign='center';ctx.fillText(catalog[kind].mark,0,7)}else if(kind==='kiosk'){
    for(const x of [-24,0,24]){
      rect('#407e7e',x-8,-13,16,23);rect('#f6f1d7',x-8,-15,16,18);rect('#254851',x-5,-12,10,6);rect('#88d2c3',x-4,-11,7,3)
      rect('#e4bd68',x-6,16,12,2)
    }
  }else if(kind==='baggage'){
    ctx.fillStyle='#4d6470';ctx.beginPath();ctx.roundRect(-33,-14,66,29,13);ctx.fill()
    rect('#a1afae',-20,-7,40,14)
    for(let i=-24;i<=24;i+=6){rect('#81959b',i,-13,2,5);rect('#81959b',i,9,2,5)}
    rect('#cb794e',-15,5,10,9);rect('#ddbd76',9,-14,9,7)
  }else if(kind==='cafe'){
    rect('#a76345',-32,-14,64,19)
    for(let i=0;i<8;i++)rect(i%2?'#fff3d4':'#d97850',-32+i*8,-17,8,14)
    for(const x of [-21,7,26]){disc('#96634b',x,17,7);disc('#e7b780',x,15,7);disc('#fff1d2',x-1,14,2)}
  }else{
    for(const x of [-19,17])for(const y of [-13,8]){rect('#425f56',x-10,y,19,11);rect('#99b280',x-10,y-2,19,8)}
    disc('#f0e4c0',0,2,6);disc('#719674',0,1,4)
  }
}
function roomArt(kind:Facility,turn:number){
  const canvas=document.createElement('canvas');canvas.width=148;canvas.height=88
  const ctx=canvas.getContext('2d')!;ctx.translate(74,44);ctx.scale(turn%2?1.18:1.65,turn%2?1.18:1.65)
  ctx.rotate(turn*Math.PI/2);furnishings(ctx,kind);return canvas
}
export function setupPlanner(s:Airport,changed:(message:string)=>void,focus:(harbor:Selection)=>void){
  const panel=get('planner') as HTMLDialogElement,board=get('bays'),options=get('catalog')
  let harbor:Selection=false
  const layout=()=>hall(s,harbor)!
  let slot=0,kind:Facility='kiosk',turn=0,demolish=false,moving=false,previous=''
  const bayId=(i:number)=>'bay-'+terminalId(harbor)+'-'+i
  const pierId=()=>'pier-'+terminalId(harbor)
  const cells:HTMLButtonElement[]=[]
  for(let i=0;i<8;i++){
    const cell=document.createElement('button');cell.className='bay';cell.style.gridRow=i%2?'3':'1';cell.style.gridColumn=String(1+Math.floor(i/2))
    cell.onclick=()=>{
      if(moving){
        if(jobAt(s,bayId(i))||jobAt(s,bayId(slot))||!moveRoom(layout(),slot,i)){get('buildResult').textContent='Choose an empty unlocked bay.';return}
        moving=false;slot=i;finish(true,'Facility moved');return
      }
      slot=i;turn=0;demolish=false;refresh(true)
    }
    board.append(cell);cells.push(cell)
  }
  const cards=kinds.map(k=>{
    const b=document.createElement('button');b.className='planCard';b.style.setProperty('--swatch',palette[k]);b.append(roomArt(k,0))
    const label=document.createElement('span');label.innerHTML='<b>'+catalog[k].name+'</b><small>'+benefit(k)+'</small><strong>'+money(catalog[k].cost)+'</strong>';b.append(label)
    b.onclick=()=>{kind=k;demolish=false;refresh(true);get('construct').scrollIntoView({block:'center'})};options.append(b);return b
  })
  function refresh(force=false){
    const goal=goals[s.grants],goalCount=goal?Math.min(goal.target,goal.value(s)):0
    setText(get('objective'),goal?(s.grants===0?'Build your first facility':goal.title)+' · '+goalCount+'/'+goal.target:'Seabrook expansion complete')
    setHidden(btn('bonus'),!goal||goalCount<goal.target)
    if(goal)setText(btn('bonus'),'Claim '+money(goal.reward))
    if(!panel.open)return
    setText(get('planCash'),money(s.cash))
    setHidden(get('gate').parentElement!,!!harbor)
    setText(get('planner').querySelector('h2')!,harbor==='C'?'Crown concourse · C':harbor?'Harbor concourse · B':'Concourse works · A')
    const key=JSON.stringify([s.construction?.length,harbor,layout().rooms,s.cash,s.flights,layout().pier,s.secondGate,slot,kind,turn,demolish])
    if(force||previous!==key){
      previous=key
      const room=layout().rooms[slot],free=availableBays(layout())
      cells.forEach((b,i)=>{
        const current=layout().rooms[i],locked=i>=free||!!jobAt(s,bayId(i)),bayName='Bay '+String(i+1).padStart(2,'0')
        b.disabled=locked;b.classList.toggle('selected',i===slot);b.classList.toggle('leased',!!current)
        b.replaceChildren()
        const cap=document.createElement('small');cap.textContent=bayName.toUpperCase();b.append(cap)
        const art=current?roomArt(current.kind,current.turn):(!locked&&i===slot?roomArt(kind,turn):undefined)
        if(art){if(!current)art.className='ghost';b.append(art)}
        const title=document.createElement('span');title.textContent=jobAt(s,bayId(i))?'Building':locked?'Future pier':current?catalog[current.kind].name:i===slot?'Preview':'＋';b.append(title)
        b.setAttribute('aria-label',bayName+' '+(current?catalog[current.kind].name:locked?'locked':'available'))
        b.setAttribute('aria-pressed',String(i===slot))
      })
      cards.forEach((b,i)=>{b.disabled=!!room;b.setAttribute('aria-pressed',String(kinds[i]===kind&&!room))})
      get('bayTitle').textContent='Bay '+String(slot+1).padStart(2,'0')+' · '+(room?catalog[room.kind].name:catalog[kind].name)
      const shown=room?.kind??kind
      const nextRooms=layout().rooms.slice()
      nextRooms[slot]={kind:shown,turn,level:room?Math.min(3,(room.level??1)+1):1}
      const unit=shown==='immigration'?1:shown==='duty'?5:shown==='restaurant'?4:shown==='premium'?6:1
      const unitLabel=shown==='immigration'?' passport checks/s':shown==='duty'?' dollars per overseas passenger':shown==='restaurant'||shown==='premium'?' dollars per passenger':shown==='security'?' screening units/tick':' comfort units'
      get('bayEffect').textContent=shown==='restroom'?'Restrooms · first unit adds 2 arrivals/s · $24 per flight':catalog[shown].effect+(overhead(shown)?' · '+capacity(layout(),shown)*unit+' → '+capacity({rooms:nextRooms},shown)*unit+unitLabel+' · $'+overhead(shown)+' overhead per level/flight':'')
      if(!room&&(shown==='cafe'||shown==='lounge'))get('bayEffect').textContent+=' · ~'+(shown==='cafe'?8:7)+' full 24-seat flights to pay back on its own'
      const up=btn('roomUpgrade');up.hidden=!room||!overhead(shown)||shown==='restroom'||(room.level??1)>=3
      if(room&&!up.hidden){up.textContent='Level '+((room.level??1)+1)+' · '+money(upgradePrice(room));up.disabled=s.cash<upgradePrice(room)}
      if(jobAt(s,bayId(slot)))up.disabled=true
      btn('moveBay').hidden=!room||!!jobAt(s,bayId(slot))
      btn('moveBay').textContent=moving?'Cancel move':'Move'
      btn('turn').disabled=moving||!!jobAt(s,bayId(slot))
      setText(get('bayBenefit'),benefit(shown)+(room?' · Level '+(room.level??1):''))
      if(!room||!up.hidden)get('bayBenefit').textContent+=' · '+buildSeconds('room-')+'s'
      const lock=(shown==='immigration'||shown==='duty')&&harbor!=='C'?'Build at Terminal C':shown==='duty'&&(s.tier??1)<4?'Reach airport level 4':shown==='premium'&&(s.tier??1)<2?'Reach airport level 2':''
      const protect=room?.kind==='immigration'&&roomCount(layout(),'immigration')===1&&s.fleet.some(a=>a.gate&&international(a.route))
      setText(get('bayNeed'),protect?'Move overseas flights before removing the last desk.':room?(up.hidden?'':shortfall(s.cash,upgradePrice(room))):[lock,shortfall(s.cash,catalog[kind].cost)].filter(Boolean).join(' · '))
      get('catalog').hidden=!!room
      panel.querySelector<HTMLElement>('.planHint')!.hidden=!!room
      const unlock=btn('bayUnlock')
      unlock.hidden=!lock||!!room
      if(!unlock.hidden){
        const crown=lock==='Build at Terminal C'
        setText(unlock,crown?'See Terminal C':'See airport levels')
        unlock.onclick=()=>{
          if(crown){
            if(s.infrastructure.terminalC)selectBay(0,'C')
            else {btn('hallWorks').click();get('works-crown')?.scrollIntoView({block:'start'})}
          }else{
            btn('missionsOpen').click()
            const map=get('roadmap') as HTMLDetailsElement
            map.open=true;map.scrollIntoView({block:'start'})
          }
        }
      }
      const build=btn('construct');build.disabled=!!jobAt(s,bayId(slot))||protect||(!room&&(s.cash<catalog[kind].cost||!!lock))
      build.textContent=room?(demolish?'Confirm removal':'Remove · +'+money(refund(room))):'Build · '+money(catalog[kind].cost)
      const gate=btn('gate');gate.disabled=!!jobAt(s,'build-B2')||s.secondGate||s.flights<1||s.cash<GATE_COST
      gate.textContent=s.secondGate?'B2 operational':'Open B2 · '+money(GATE_COST)+' · '+buildSeconds('build-B2')+'s'+(s.flights<1?' · Finish one flight':' '+shortfall(s.cash,GATE_COST))
      const wait=conflictsWithBuild(s,pierId())
      const pier=btn('pier');pier.disabled=wait||!!jobAt(s,pierId())||layout().pier||roomCount(layout())<2||s.cash<PIER_COST
      pier.textContent=layout().pier?'Pier open':wait?'Finish gate work first':'Extend · '+money(PIER_COST)+' · '+buildSeconds(pierId())+'s'+(roomCount(layout())<2?' · Build two facilities':' '+shortfall(s.cash,PIER_COST))
    }
    const current=jobAt(s,bayId(slot))
    if(current)setText(btn('construct'),'Building · '+Math.ceil(current.left/10)+'s')
    for(const [button,id] of [['gate','build-B2'],['pier',pierId()]]){
      const j=jobAt(s,id)
      if(j)setText(btn(button),'Building · '+Math.ceil(j.left/10)+'s')
    }
    setText(get('flightValue'),harbor==='C'?'Terminal C · $220 overhead per flight':harbor?'Terminal B · $160 overhead per flight':money(settlement(s))+' / flight')
    const serving=gateIds.find(g=>built(s,g)&&stands[g].terminal===terminalId(harbor)&&['BOARDING','DISEMBARKING'].includes(clock(s,g).phase))
    const f=serving?clock(s,serving):s
    const boarding=!!serving&&f.phase==='BOARDING',arriving=!!serving&&f.phase==='DISEMBARKING'
    const p=serving?progress(s,0,f):0
    const waiting=boarding||arriving?Math.ceil(manifest(aircraftFor(s,f)!)*(1-p)):0
    setText(get('queueLabel'),boarding||arriving?(boarding?'Boarding':'Baggage claim')+' · '+waiting+' waiting':'Walkway open')
    const people=get('walkers').children
    for(let i=0;i<people.length;i++){
      const person=people[i] as HTMLElement;setHidden(person,i>=Math.ceil(waiting/2))
      if(person.hidden)continue
      person.style.left=(boarding?78-i*3-p*6:20+i*3+p*6)+'%'
    }
  }
  function finish(ok:boolean,message:string){
    if(ok){
      get('buildResult').textContent=message;changed(message)
      if(!btn('guideUpgrade').hidden)btn('guideUpgrade').scrollIntoView({block:'nearest'})
    }
    refresh(true)
  }
  btn('moveBay').onclick=()=>{moving=!moving;demolish=false;get('buildResult').textContent=moving?'Select an empty bay to move here.':'';refresh(true)}
  btn('turn').onclick=()=>{
    const room=layout().rooms[slot]
    if(room){room.turn=(room.turn+1)%4;finish(true,'Facility rotated')}
    else{turn=(turn+1)%4;refresh(true)}
  }
  function order(id:string,cost:number){
    finish(beginBuild(s,id,cost),'Building · '+buildSeconds(id)+'s')
  }
  btn('roomUpgrade').onclick=()=>{
    const room=layout().rooms[slot]
    if(room)order('upgrade-'+terminalId(harbor)+'-'+slot,upgradePrice(room))
  }
  btn('construct').onclick=()=>{
    moving=false
    if(jobAt(s,bayId(slot)))return
    if(layout().rooms[slot]){
      if(!demolish){demolish=true;refresh(true);return}
      demolish=false;finish(remove(s,slot,harbor),'Bay cleared · 50% refunded')
    }else order(['room',terminalId(harbor),slot,kind,turn].join('-'),catalog[kind].cost)
  }
  btn('gate').onclick=()=>order('build-B2',GATE_COST)
  btn('pier').onclick=()=>order(pierId(),PIER_COST)
  btn('bonus').onclick=()=>{const reward=goals[s.grants]?.reward;if(claim(s)){changed('Development grant · +'+money(reward));refresh(true)}}
  btn('buildMenu').onclick=()=>{harbor=false;slot=Math.max(0,s.rooms.findIndex((v,i)=>!v&&i<availableBays(s)));moving=false;demolish=false;present(panel);get('buildResult').textContent='';refresh(true)}
  btn('inspect').onclick=()=>{panel.close();focus(harbor)}
  btn('closePlanner').onclick=()=>panel.close()
  get('walkers').innerHTML=Array.from({length:12},(_,i)=>'<i hidden style="--coat:'+['#bd7458','#638984','#bd964d'][i%3]+'"></i>').join('')
  btn('closePlanner').innerHTML=icon('close')
  function selectBay(i:number,b:Selection=false){harbor=b;slot=i;turn=0;moving=false;demolish=false;present(panel);get('buildResult').textContent='';refresh(true)}
  function firstDesk(){
    kind='kiosk';selectBay(0)
    btn('construct').scrollIntoView({block:'center'})
  }
  return {refresh,selectBay,firstDesk}
}
