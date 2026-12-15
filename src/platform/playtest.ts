import type {Airport} from '../simulation/airport'

// One local record per visit. Store counts only, with at most 24 recent sessions.
export function playtest(s:Airport){
  const key='seabrook.playtest.v1'
  let history:unknown[]=[]
  try{const raw=localStorage.getItem(key);if(raw&&raw.length<16384){const rows=JSON.parse(raw);if(Array.isArray(rows))history=rows.slice(-23)}}catch{/* Optional local storage. */}
  const row={activeSeconds:0,purchases:0,objectives:0,milestones:0}
  let entry=s.book.recent[0],objectives=s.grants+s.missions.claimed.length+s.missions.completedContracts.length,titles=s.onboarding.achievements.length
  let last=performance.now(),wasVisible=!document.hidden
  return ()=>{
    const now=performance.now()
    if(wasVisible)row.activeSeconds+=Math.max(0,(now-last)/1000)
    last=now;wasVisible=!document.hidden
    for(const e of s.book.recent){if(e===entry)break;if(e.amount<0&&!e.receipt)row.purchases++}
    entry=s.book.recent[0]
    const total=s.grants+s.missions.claimed.length+s.missions.completedContracts.length
    row.objectives+=Math.max(0,total-objectives);objectives=total
    row.milestones+=Math.max(0,s.onboarding.achievements.length-titles);titles=s.onboarding.achievements.length
    try{localStorage.setItem(key,JSON.stringify([...history,{...row,activeSeconds:Math.floor(row.activeSeconds)}]))}catch{/* Optional analytics. */}
  }
}
