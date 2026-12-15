export const runways={
  1:{name:'Regional runway',extension:0,price:0,service:'Regional Sparrow and Coastal Falcon'},
  2:{name:'Commercial runway',extension:7,price:14000,service:'Adds Skyline 100 and Horizon 200'},
  3:{name:'Heavy aircraft runway',extension:14,price:48000,service:'Adds Atlas 400'}
} as const
export type RunwayLevel=keyof typeof runways
