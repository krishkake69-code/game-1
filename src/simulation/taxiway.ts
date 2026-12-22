import {ground,stands,type ExpansionGate} from '../config/airfield'
type Position=[number,number]
export type TaxiPoint=[number,number,number]
interface Link{to:string;distance:number;resource:string}
const {east,west,spineZ,mainZ,soundZ,sound}=ground
const base:Record<string,Position>={
  eastRunway:[16,mainZ],eastTurn:[east,mainZ],eastCorner:[east,spineZ],
  eastPush:[3,spineZ],A1:[stands.A1.x,stands.A1.z],
  westRunway:[-22,mainZ],westTurn:[west,mainZ],westCorner:[west,spineZ],westPush:[-17,spineZ],B2:[stands.B2.x,stands.B2.z]
}
export function taxiGraph(extensions:readonly ExpansionGate[]){
  const nodes={...base},lanes=[
    ['eastRunway','eastTurn','eastCorner','eastPush','A1'],
    ['westRunway','westTurn','westCorner','westPush','B2']
  ]
  if(extensions.length){
    const trunk=['eastCorner']
    const outer:string[]=[]
    for(const id of [...extensions].sort((a,b)=>stands[a].x-stands[b].x)){
      const {x,z,push}=stands[id],junction=id+'Junction'
      nodes[id]=[x,z];nodes[junction]=[x,spineZ];nodes[push]=[x,z+5]
      lanes.push([junction,push,id]);(x>98?outer:trunk).push(junction)
    }
    nodes.soundEntry=[98,soundZ];nodes.soundTurn=[sound,soundZ];nodes.soundJunction=[sound,spineZ]
    trunk.push('soundJunction',...outer)
    lanes.push(trunk,['soundEntry','soundTurn','soundJunction'])
  }
  const links=new Map<string,Link[]>()
  for(const lane of lanes)for(let i=1;i<lane.length;i++){
    const from=lane[i-1],to=lane[i],a=nodes[from],b=nodes[to]
    const distance=Math.hypot(a[0]-b[0],a[1]-b[1]),resource=[from,to].sort().join('/')
    for(const [src,dst] of [[from,to],[to,from]]){
      if(!links.has(src))links.set(src,[])
      links.get(src)!.push({to:dst,distance,resource})
    }
  }
  return {nodes,links}
}
const cache=new Map<string,TaxiPoint[]>()
export function taxiRoute(from:string,to:string,extensions:readonly ExpansionGate[]=[]):TaxiPoint[]{
  const key=[from,to,...extensions].join('/')
  const cached=cache.get(key);if(cached)return cached
  const {nodes,links}=taxiGraph(extensions)
  if(!Object.hasOwn(nodes,from)||!Object.hasOwn(nodes,to))return []
  const costs=new Map([[from,0]]),parent=new Map<string,string>(),pending=new Set([from])
  while(pending.size){
    let at='',best=Infinity
    for(const id of pending){const cost=costs.get(id)!;if(cost<best){at=id;best=cost}}
    pending.delete(at)
    if(at===to){
      const path:TaxiPoint[]=[]
      for(let step:string|undefined=to;step!==undefined;step=parent.get(step))path.push([nodes[step][0],.16,nodes[step][1]])
      path.reverse();cache.set(key,path);return path
    }
    for(const edge of links.get(at)??[]){
      const cost=best+edge.distance
      if(cost>=(costs.get(edge.to)??Infinity))continue
      costs.set(edge.to,cost);parent.set(edge.to,at);pending.add(edge.to)
    }
  }
  return []
}
