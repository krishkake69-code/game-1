const defaults={international:true,terminal:'C',tier:4,flights:100} as const
export const overseas={
  azure:{...defaults,name:'Azure Islands',km:2800,demand:140,fare:279,price:25000,fee:1050,rep:65,runway:2,gate:2},
  meridianCity:{...defaults,name:'Meridian City',km:3900,demand:190,fare:351,price:40000,fee:1500,rep:68,runway:2,gate:2},
  sapphire:{...defaults,name:'Sapphire Bay',km:5200,demand:220,fare:418,price:56000,fee:2100,rep:72,runway:2,gate:2},
  horizonBay:{...defaults,name:'East Horizon',km:7500,demand:280,fare:535,price:78000,fee:3100,rep:76,runway:3,gate:3},
  pacific:{...defaults,name:'Pacific Crown',km:10500,demand:320,fare:668,price:110000,fee:4200,rep:80,runway:3,gate:3}
} as const
