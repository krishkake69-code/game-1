import type {Airport} from './airport'

type Horizon='Short'|'Medium'|'Long'
function goal(horizon:Horizon,title:string,detail:string,target:number,value:(s:Airport)=>number){
  return {horizon,title,detail,target,value}
}
export const achievements={
  first_departure:goal('Short','First Departure','Complete a flight',1,s=>s.flights),
  local_regular:goal('Short','Local Regular','Complete five departures',5,s=>s.flights),
  welcome:goal('Short','Welcome Committee','Serve 120 passengers',120,s=>s.delivered),
  staffed:goal('Short','Shift Supervisor','Employ two specialists',2,s=>Object.values(s.staff).reduce((a,b)=>a+b,0)),
  outfitter:goal('Short','Outfitter','Fit out three bays',3,s=>s.rooms.filter(Boolean).length),
  host:goal('Short','Harbor Host','Open a café and a lounge',2,s=>['cafe','lounge'].filter(k=>s.rooms.some(r=>r?.kind===k)).length),
  hall:goal('Short','Hall Director','Expand the passenger hall',2,s=>s.level),
  grant:goal('Short','Grant Writer','Collect two development grants',2,s=>s.grants),
  contract:goal('Medium','Charter Partner','Finish a flight contract',1,s=>s.missions.completedContracts.length),
  missions:goal('Medium','Project Manager','Claim seven missions',7,s=>s.missions.claimed.length),
  pier:goal('Medium','Pier Operator','Open the east pier',1,s=>Number(s.pier)),
  network:goal('Medium','Network Planner','Unlock four destinations',4,s=>s.unlocked.length),
  flights:goal('Medium','Timetable Keeper','Complete 50 flights',50,s=>s.flights),
  district:goal('Medium','Land Developer','Reclaim the east apron',1,s=>Number(s.infrastructure.east)),
  types:goal('Medium','Fleet Curator','Own three aircraft types',3,s=>new Set(s.fleet.map(a=>a.model)).size),
  gates:goal('Long','Apron Chief','Assign aircraft to four gates',4,s=>s.fleet.filter(a=>a.gate).length),
  pax:goal('Long','Coastal Gateway','Serve 10,000 passengers',10000,s=>s.delivered),
  atlas:goal('Long','Heavy Fleet Captain','Own an Atlas 400',1,s=>Number(s.fleet.some(a=>a.model==='atlas'))),
  grants:goal('Long','Master Builder','Collect all development grants',5,s=>s.grants),
  contracts:goal('Long','Contract Specialist','Complete all four contracts',4,s=>s.missions.completedContracts.length),
  profit:goal('Long','Seabrook Magnate','Earn $1 million operating profit',1000000,s=>Math.max(0,s.book.revenue-s.book.expenses))
}
export type AchievementId=keyof typeof achievements
export const achievementIds=Object.keys(achievements) as AchievementId[]
export function recordAchievements(s:Airport){
  for(const id of achievementIds){
    const a=achievements[id]
    if(!s.onboarding.achievements.includes(id)&&a.value(s)>=a.target)s.onboarding.achievements.push(id)
  }
}
