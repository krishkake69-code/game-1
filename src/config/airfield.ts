export const stands={
  A1:{parcel:'seabrook',terminal:'A',runway:'eastRunway',push:'eastPush',x:0,z:-3.7,heading:Math.PI,cost:0,overhead:0},
  B2:{parcel:'seabrook',terminal:'A',runway:'westRunway',push:'westPush',x:-14,z:-3.7,heading:0,cost:6600,overhead:0},
  A2:{parcel:'east',terminal:'A',runway:'eastRunway',push:'A2Push',x:40,z:-15,heading:Math.PI/2,cost:7500,overhead:48},
  A3:{parcel:'east',terminal:'A',runway:'eastRunway',push:'A3Push',x:54,z:-15,heading:Math.PI/2,cost:9000,overhead:48},
  B1:{parcel:'harbor',terminal:'B',runway:'eastRunway',push:'B1Push',x:70,z:-15,heading:Math.PI/2,cost:11500,overhead:60},
  B3:{parcel:'harbor',terminal:'B',runway:'eastRunway',push:'B3Push',x:84,z:-15,heading:Math.PI/2,cost:13500,overhead:60}
} as const
export type Gate=keyof typeof stands
export type ExpansionGate=Exclude<Gate,'A1'|'B2'>
export const gateIds=Object.keys(stands) as Gate[]
export const parcelCost=12000
