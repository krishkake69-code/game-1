export const stands={
  A1:{parcel:'seabrook',terminal:'A',runway:'eastRunway',push:'eastPush',x:0,z:-3.7,heading:Math.PI,cost:0,overhead:0},
  B2:{parcel:'seabrook',terminal:'A',runway:'westRunway',push:'westPush',x:-14,z:-3.7,heading:0,cost:6600,overhead:0},
  A2:{parcel:'east',terminal:'A',runway:'eastRunway',push:'A2Push',x:40,z:-15,heading:Math.PI/2,cost:7500,overhead:48},
  A3:{parcel:'east',terminal:'A',runway:'eastRunway',push:'A3Push',x:54,z:-15,heading:Math.PI/2,cost:9000,overhead:48},
  B1:{parcel:'harbor',terminal:'B',runway:'eastRunway',push:'B1Push',x:70,z:-15,heading:Math.PI/2,cost:11500,overhead:60},
  B3:{parcel:'harbor',terminal:'B',runway:'eastRunway',push:'B3Push',x:84,z:-15,heading:Math.PI/2,cost:13500,overhead:60},
  B4:{parcel:'crown',terminal:'B',runway:'eastRunway',push:'B4Push',x:112,z:-15,heading:Math.PI/2,cost:18000,overhead:80},
  C1:{parcel:'crown',terminal:'C',runway:'eastRunway',push:'C1Push',x:126,z:-15,heading:Math.PI/2,cost:20000,overhead:80},
  C2:{parcel:'crown',terminal:'C',runway:'eastRunway',push:'C2Push',x:140,z:-15,heading:Math.PI/2,cost:22000,overhead:80},
  C3:{parcel:'crown',terminal:'C',runway:'eastRunway',push:'C3Push',x:154,z:-15,heading:Math.PI/2,cost:24000,overhead:80},
  C4:{parcel:'logistics',terminal:'C',runway:'eastRunway',push:'C4Push',x:168,z:-15,heading:Math.PI/2,cost:26000,overhead:80},
  C5:{parcel:'logistics',terminal:'C',runway:'eastRunway',push:'C5Push',x:182,z:-15,heading:Math.PI/2,cost:28000,overhead:80}
} as const
export type Gate=keyof typeof stands
export type ExpansionGate=Exclude<Gate,'A1'|'B2'>
export const gateIds=Object.keys(stands) as Gate[]
export const parcelCost=12000

// Plan coordinates are shared by the graph, pavement, work sites and picking.
// The original A1/B2 stand centres and both strip entry points stay fixed.
export const ground={
  spineZ:stands.A1.z,halfLane:3.3,mainZ:5,soundZ:22,
  east:18,west:-24,sound:96,apronBack:-8.3,apronFront:.9,
  split:(stands.A1.x+stands.B2.x)/2,outerBack:-20.3,roadZ:-21.25,
  concourseShift:-5,accessZ:-43.65
} as const
export const districts={
  east:[30,60,-25,0],harbor:[60,96,-45,0],bank:[61,159,16,28],
  crown:[96,161,-45,2],logistics:[161,192,-45,2]
} as const
export const spine={
  base:[7,26.1],east:[26.1,60],harbor:[60,91],bank:[91,99.3],
  crown:[99.3,161],logistics:[161,192]
} as const
