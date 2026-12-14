// Each waypoint has a fixed world position. Rounded corners are added by the renderer.
type Waypoint = [number,number]
const points:Record<string,Waypoint>={
  eastRunway:[16,5],eastTurn:[17,4.5],eastBend:[17.1,3.5],eastExit:[16,2],
  eastCorner:[16,-2.3],eastApron:[15.5,-3.3],eastLead:[14.5,-3.7],eastPush:[3,-3.7],A1:[0,-3.7],
  westRunway:[-22,5],westTurn:[-23,4.4],westCorner:[-23,-2.3],westLead:[-22,-3.7],westPush:[-17,-3.7],B2:[-14,-3.7]
}
const lanes=[
  ['eastRunway','eastTurn','eastBend','eastExit','eastCorner','eastApron','eastLead','eastPush','A1'],
  ['westRunway','westTurn','westCorner','westLead','westPush','B2']
]
export function taxiRoute(from:string,to:string):[number,number,number][]{
  if(!Object.hasOwn(points,from)||!Object.hasOwn(points,to))return []
  const queue=[from],parent=new Map<string,string|null>([[from,null]])
  for(let i=0;i<queue.length;i++){
    const at=queue[i]
    if(at===to){
      const route:[number,number,number][]=[]
      for(let step:string|null=to;step!==null;step=parent.get(step)!)route.push([points[step][0],.16,points[step][1]])
      return route.reverse()
    }
    for(const lane of lanes){
      const index=lane.indexOf(at);if(index<0)continue
      for(const next of [lane[index-1],lane[index+1]]){
        if(!next||parent.has(next))continue
        parent.set(next,at);queue.push(next)
      }
    }
  }
  return []
}
