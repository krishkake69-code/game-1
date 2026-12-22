# Fleet and airport balance · v0.3

## F4C4 · Tycoon League · 0.4.0

Seabrook Air starts at $18,000 ($10,000 cash and the $8,000 Sparrow). Airline value adds cash and the catalog value of the fleet, unlocked routes, land, constructed gates, buildings, piers, facilities, depots and purchased upgrades. Paid runway orders count once, including while queued. The B2 package contributes its plane and route without counting the bundle again. Inherited land, automatic grades, staff and upkeep have no separate asset value. No changes to prices, earnings or rewards.

Rival value in dollars = base + floor(min(elapsed ticks, 216000) × rate / 600). Rates are dollars per simulated minute. Growth stops after 360 minutes and follows game speed. Paused or offline time adds no ticks. Collecting offline cash increases value once. A tie stays with the rival until Seabrook leads by at least $1.

| Simulated airline | Base | Rate | Final cap |
|---|---:|---:|---:|
| SkySwift | $25,000 | $55 | $44,800 |
| CloudJet | $50,000 | $120 | $93,200 |
| AeroNova | $100,000 | $220 | $179,200 |
| Horizon Air | $250,000 | $630 | $476,800 |
| Atlas Airways | $500,000 | $1,700 | $1,112,000 |
| Titan Global | $1,000,000 | $4,500 | $2,620,000 |

First passes in simulated minutes, measured in six self-funded 480-minute runs of tests/empire.test.ts. Each reached airport level 5 and rank #1 without offline claims or extra cash. Player timing will vary.

| Investment preference | SkySwift | CloudJet | AeroNova | Horizon | Atlas | Titan |
|---|---:|---:|---:|---:|---:|---:|
| Staff | 4.78 | 20.46 | 53.44 | 127.65 | 214.15 | 296.34 |
| Commercial | 4.66 | 12.78 | 27.47 | 76.16 | 149.46 | 215.64 |
| Fleet | 3.79 | 16.59 | 42.07 | 82.95 | 137.10 | 196.07 |
| Infrastructure | 3.79 | 16.41 | 42.55 | 107.26 | 182.70 | 258.72 |
| International | 3.79 | 16.41 | 42.55 | 107.26 | 182.70 | 226.97 |
| Cargo | 3.79 | 16.41 | 42.55 | 107.26 | 203.37 | 320.31 |

| Aircraft | Price | Seats | Range km | Fuel units/100 km | Base upkeep/flight |
|---|---:|---:|---:|---:|---:|
| Regional Sparrow | $8,000 | 24 | 800 | 8 | $80 |
| Coastal Falcon | $19,000 | 48 | 1,600 | 11 | $140 |
| Skyline 100 | $65,000 | 96 | 3,600 | 20 | $340 |
| Horizon 200 | $180,000 | 180 | 7,200 | 36 | $580 |
| Atlas 400 | $500,000 | 320 | 12,000 | 58 | $940 |

Each flight carries up to route demand. Range must cover the sector and seats must be at most twice route demand. A1 accepts regional aircraft initially. Level 2 admits jets. The Atlas needs level 2, B2 and the east pier.

Tickets are fare times passengers. Airport service adds $6 and the base commercial concession $4 per passenger. Each café adds $320 and each lounge $440 per 24 passengers, scaled to the actual manifest and rounded down. Fuel costs $10 per unit. Expenses also include wear-based upkeep, $96 base payroll, $35 per additional rostered worker, airport overhead and route fees. The first full-condition Greenfield Sparrow earns $1,800 gross, spends $540 and nets $1,260.

Recruitment costs $250 per specialist. Each department supports three extra staff. Check-in and baggage staff add two passengers/s to their respective stage. Ground staff speed servicing. Engineers reduce wear and shorten shop jobs. Scheduled shop work costs base upkeep plus a condition-dependent repair charge. Its cost appears in operating expenses and individual aircraft profit. Resale returns 55% of purchase price. The founding aircraft stays with the airport.

The terminal extension costs $3,500, B2 with an aircraft costs $6,600, and four extra pier bays cost $4,800. Four facility types cost $1,600–$3,000. Five development grants pay $600, $1,400, $1,800, $2,000 and $3,200.

## Deterministic pacing experiment

Starting at $10,000, the test builds a café, claims its grant, upgrades the terminal, opens B2, adds a kiosk and pursues successive route and aircraft upgrades. It expands the pier after deploying the Falcon. Times below are simulation time at 1×.

| Event | Elapsed |
|---|---:|
| First payout | 55.9 s |
| B2 in service | 1:55 |
| Falcon on Silver Coast | 9:48 |
| East pier | 11:28 |
| Skyline on Metro City | 26:43 |
| Horizon on Aurora Island | 47:43 |
| Atlas on Grand Meridian | 83:58 |

The Falcon cost $22,000 in the first run of the same strategy and entered service at 11:07. Reducing its price to $19,000 moved the first fleet replacement into the ten-minute target. All 15 compatible routes/model pairs remained profitable with zero condition, maximum staff and no retail facilities. The lowest net was $760 per departure. This is a deterministic accessibility check. Human pacing and optimal long-run return on investment still need playtesting.

## 3C P0 · Expansion investment

| Purchase | Price | Requirement / effect |
|---|---:|---|
| East apron | $12,000 | Level 2 terminal and B2; opens two buildable plots |
| A2 | $7,500 | Purchased apron; one empty standard stand |
| A3 | $9,000 | Purchased apron; one empty standard stand |

The $28,500 total buys land and stands. Aircraft purchases are separate. Each east-stand departure adds $48 to the existing operating-expenses line. Legacy stands retain their prior overhead. Current prerequisites bridge the development build to the future tier system. Four-stand stress results use a funded fixture; they do not establish the time an unaided player takes to fund expansion.

## Retention R0–R1 · Bonuses, Missions & Contracts

- Claimable one-time guide rewards total **$850** across four milestones (`+$150` first service action, `+$250` First Departure achievement, `+$200` first facility built, `+$250` terminal expanded).
- Active gate operations (`Prepare gate`, `Expedite baggage`, `Coordinate crew`, `Prioritize boarding`) are capped at once per flight cycle per gate.
- 15 tiered missions pay `$350–$6,000` once each; 4 optional contracts pay `$550–$1,100` (max 1 active).
- 20-minute 4-strategy simulation (`12,000` ticks): Staff `$24,234` (22 flights), Commercial `$32,038` (16 flights), Fleet `$34,692` (25 flights), Route/Falcon `$29,603` (15 flights).

## 3C P1
Commercial/heavy runway extensions cost $14,000/$48,000 and add seven world units per end each. Stand retrofits cost $5,200/$15,000. Harbor land costs $16,000 after the east apron, its terminal $22,000, and B1/B3 $11,500/$13,500. Terminal B contributes $160 overhead per flight versus $80 at A, plus the shared $24 airfield charge and applicable stand charge. A self-funded strategy using only the first two shuttles opened B at 24m30s and B1 at 29m44s simulated time.

Eight-hour starter comparison from one simulated operating hour ($59,207 net): previous 50% returned $236,828; 50% first hour then 10% returned $71,048; flat 5% returned $23,682. Selected an eligible-fleet ceiling: $1,500/$6,000/$20,000 per hour for 1/2/3 active proven tails, existing sustainable rate for four or more. Starter eight-hour payout $12,000. Splitting a break does not raise its hourly rate. The new rule applies to future accruals; existing pending cash remains collectible in full.

## P2A reputation

Weights 40/25/20/15 for satisfaction/reliability/service/efficiency. Scores at 10/40/100/250 departures: starter 40/61/61/61, maintained regional 40/92/94/94, neglected regional 40/61/61/61, developed six-gate 40/77/77/77. All four strategies earned positive operating profit. Unmaintained starter aircraft eventually reach the same worn condition as the neglected fleet. Improving the neglected airport raised its score. Demand ranges from 97% to 112%, neutral at 20, capped by seats.

## P2B certifications

Reliability now weights measured runway clearance performance 65% and the operating aircraft’s pre-wear condition 35%. The four original reputation weights and demand bounds are preserved. In the same 250-departure strategies, old → new scores: starter 61 → 52, neglected 61 → 46, maintained regional 94 → 91, six gates 77 → 76. Both unmanaged fleets eventually reach zero condition; extra clearance waits distinguish the congested airport. All strategies remained profitable. Maintenance alone improved measured reliability in a same-aircraft trial.

The proposed 10/40 departure requirements reached Domestic/National in 8.2/33.4 simulated minutes on the tested self-funded strategy. Using 30/85 departures yielded 21.3/57.3 minutes with the same prices and purchases. Both certifications require commercial runway or better; reputation thresholds are 25/45. National requires four built gates and both terminals. Base service charges rise from $6 to $7 to $8 per passenger. The starter eight-hour offline limit remains $12,000.

## Remaining P2 · two-hour strategy trials

Actual simulation results. Condition is fleet mean; payroll is cumulative dispatched wages. Facility purchases equal fitted bays in these no-demolition trials. Route figures are cumulative flight net before separate shop charges.

**staff**

| Min | Cash | Op. profit | Flights | Passengers | Rep | Condition | Facilities | Tier | Terminals | Payroll | Route net |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 5 | 9836 | 7436 | 6 | 144 | 32 | 94 | 0 | 1 | 1 | 1276 | greenfield=4609/lakeside=2827 |
| 10 | 1310 | 16410 | 13 | 312 | 46 | 87 | 0 | 1 | 1 | 2928 | greenfield=7946/lakeside=8464 |
| 20 | 1860 | 36460 | 29 | 696 | 69 | 71 | 0 | 1 | 1 | 6704 | greenfield=16785/lakeside=19675 |
| 30 | 3328 | 54928 | 44 | 1056 | 60 | 70 | 0 | 2 | 1 | 10244 | greenfield=26764/lakeside=28164 |
| 60 | 40 | 109140 | 90 | 2160 | 59 | 83 | 0 | 3 | 2 | 20855 | greenfield=64431/lakeside=45232 |
| 120 | 78595 | 217195 | 181 | 4344 | 51 | 68 | 0 | 3 | 2 | 38236 | greenfield=149050/lakeside=68928 |

**commercial**

| Min | Cash | Op. profit | Flights | Passengers | Rep | Condition | Facilities | Tier | Terminals | Payroll | Route net |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 5 | 5831 | 7731 | 4 | 96 | 28 | 88 | 3 | 1 | 1 | 384 | greenfield=7731 |
| 10 | 12703 | 21203 | 10 | 240 | 40 | 85 | 3 | 1 | 1 | 960 | greenfield=16305/lakeside=4898 |
| 20 | 1138 | 55638 | 25 | 600 | 70 | 63 | 3 | 1 | 1 | 2400 | greenfield=31228/lakeside=24410 |
| 30 | 7079 | 89579 | 40 | 960 | 74 | 84 | 4 | 2 | 1 | 3840 | greenfield=53236/lakeside=36606 |
| 60 | 32661 | 194161 | 85 | 2040 | 65 | 77 | 4 | 3 | 2 | 8160 | greenfield=130240/lakeside=64447 |
| 120 | 225422 | 386922 | 178 | 4272 | 66 | 78 | 4 | 3 | 2 | 17088 | greenfield=282288/lakeside=106475 |

**fleet**

| Min | Cash | Op. profit | Flights | Passengers | Rep | Condition | Facilities | Tier | Terminals | Payroll | Route net |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 5 | 9180 | 6880 | 5 | 120 | 30 | 93 | 0 | 1 | 1 | 480 | greenfield=3774/lakeside=3106 |
| 10 | 2866 | 18066 | 13 | 312 | 46 | 81 | 0 | 1 | 1 | 1248 | greenfield=8774/lakeside=9292 |
| 20 | 2779 | 37479 | 27 | 648 | 66 | 60 | 0 | 1 | 1 | 2592 | greenfield=17443/lakeside=20036 |
| 30 | 7727 | 59427 | 43 | 1032 | 57 | 95 | 0 | 2 | 1 | 4128 | greenfield=24925/lakeside=29275/pine=5753 |
| 60 | 6233 | 123433 | 88 | 2112 | 54 | 70 | 0 | 3 | 2 | 8448 | greenfield=38917/lakeside=46527/pine=38515 |
| 120 | 112395 | 251095 | 179 | 4296 | 51 | 68 | 0 | 3 | 2 | 17184 | greenfield=59545/lakeside=71852/pine=121276 |

**infrastructure**

| Min | Cash | Op. profit | Flights | Passengers | Rep | Condition | Facilities | Tier | Terminals | Payroll | Route net |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 5 | 10280 | 6880 | 5 | 120 | 30 | 93 | 0 | 1 | 1 | 480 | greenfield=3774/lakeside=3106 |
| 10 | 3966 | 18066 | 13 | 312 | 46 | 81 | 0 | 1 | 1 | 1248 | greenfield=8774/lakeside=9292 |
| 20 | 3879 | 37479 | 27 | 648 | 66 | 60 | 0 | 1 | 1 | 2592 | greenfield=17443/lakeside=20036 |
| 30 | 806 | 59406 | 43 | 1032 | 69 | 93 | 0 | 2 | 1 | 4128 | greenfield=27495/lakeside=32437 |
| 60 | 3113 | 119213 | 87 | 2088 | 54 | 93 | 0 | 3 | 2 | 8352 | greenfield=61332/lakeside=58933 |
| 120 | 100170 | 237770 | 180 | 4320 | 49 | 67 | 0 | 3 | 2 | 17280 | greenfield=155037/lakeside=84311 |

At 24 passengers, first café/lounge/restaurant/premium installations added $320/$440/$296/$436 net per flight; payback took 8/7/22/28 departures. Dining and lounge upgrades split customer groups with existing outlets. Suggested facility prices retained. All 30 compatible model/route pairs remained profitable at maximum wear and staffing in the regression sweep.

Previously the measured National eight-hour credit was $475,262. Preserve the 50% sustainable-profit calculation and eight-hour duration, limiting new hourly accrual above two proven active aircraft to $6,000 plus $3,000 per additional tail. Measured Regional/Domestic/National sample credits after the change: $48000, $48000, $96000. Those first two airports already operated two aircraft. The single-tail starter remains capped at $12,000 for eight hours. Existing pending balances are untouched.

## P3A · Sound Bank
Matched six-Sparrow trials over 120 simulated minutes without repairs or claims completed 182 departures on 09/27 ($229,812 operating profit) and 336 on both ($400,990). Parallel use lasted 59,800 of 72,000 ticks. The $35,000 bank and $155,000 strip cost about 133 minutes of incremental profit at that utilization. The departure runway costs $24 or $72, never both. Heavy extension costs $48,000.
P3B · Releasing boarding lanes during parallel pushback holds improved the six-gate 120-minute result to 360 departures and $436,594 profit. Crown costs $32k land, $56k terminal and $18k hall. Logistics land costs $38k.
P3C · Crown immigration costs $25,000. Duty-free costs $35,000 and pays $20 per eligible passenger at level one. Both carry dispatch overhead. Tier 4 adds $1/passenger.
P3D · Warehouse reserves 60/90/120 t and incurs $350/level per cargo rotation. Hangar adds 25% repair speed per grade. Cargo contributes no offline potential, passenger receipts or reputation points.

## P3E · 480 simulated minutes from $10,000

[P3_BALANCE.csv](P3_BALANCE.csv) records eight snapshots per strategy from tests/empire.test.ts. All six runs self-funded construction, repairs and roster changes without grants, mission claims or offline income. They share a basic progression path. Staff hires early, commercial fills bays first, fleet buys a Falcon for Silver Coast, infrastructure builds the strips and plots directly, international adds a Meridian City Horizon and cargo prioritizes a Titan. Investment excludes fleet, hiring and route purchases. Maintenance includes workshop bills and per-flight upkeep. Gate utilization samples assignments every two simulated seconds. Movement utilization counts the full reserved corridor since parallel operations opened, or since tracking began on single-runway saves.

| Strategy | Domestic min | National min | International min | Global min | 8h credit samples, T1–5 |
|---|---:|---:|---:|---:|---|
| Staff | 20.46 | 56.05 | 180.33 | 250.55 | 48000/48000/48000/96000/120000 |
| Commercial | 23.24 | 59.51 | 129.03 | 192.39 | 12000/48000/96000/96000/120000 |
| Fleet | 21.51 | 57.44 | 122.93 | 177.71 | 48000/48000/96000/96000/120000 |
| Infrastructure | 21.33 | 57.6 | 156.5 | 222.62 | 48000/48000/96000/96000/120000 |
| International | 21.33 | 57.6 | 156.5 | 217.59 | 48000/48000/96000/96000/144000 |
| Cargo | 21.33 | 57.6 | 156.5 | 269.9 | 48000/48000/96000/96000/120000 |

The first run left all six at Tier 4 after 480 minutes with ratings 83–85. Lowering Global eligibility from 90 to 83 preserved the existing reputation model and made every strategy viable. Global can arrive earlier than the provisional 240-minute target. No added waiting or inflated prices. The mixed strategy using an extra international aircraft generated the most operating profit. The 43-pair full-staff maximum-wear quote sweep bottomed at $760. These are deterministic scenarios, not player retention measurements.

Offline snapshots use a cloned airport at five minutes and each promotion. The single-aircraft cap stays $12,000. Two eligible aircraft can earn $48,000. Cargo earns no offline credit of its own and no contract progresses. The largest measured Tier 5 sample ($144,000) was below the Titan purchase price.

## F2C · decisions at 3, 10, 30 and 60 minutes

[F2_BALANCE.csv](F2_BALANCE.csv) records 24 deterministic snapshots from `tests/empire.test.ts`. All matched F2A before and after when no optional offers were taken. Facilities use catalog marks. Route IDs are affordable unlocks, which may still need a different aircraft. Satisfaction uses the existing airport summary. Purchases and repairs run every two simulated seconds when eligible. No bonuses or offline cash are spent.

At 10m staff led comfort (85), commercial led profit ($21,947), infrastructure already had the expanded hall and commercial runway, and fleet had opened Silver Coast. At 60m commercial led operating profit ($210,193), staff led departures (91), fleet reached Global earliest (177.71m). International and cargo branch after hour one. No price, wear, pay rate or cap changes justified. One opening charter versus food fair on the same café/lounge airport yielded $16,672 vs $16,476 net over ten minutes, eight flights each. Food fairs apply across more destinations. New bookings last 1,800 simulation ticks, never stack or pay on acceptance. Historical windows and the $12,000 starter offline cap remain intact.
