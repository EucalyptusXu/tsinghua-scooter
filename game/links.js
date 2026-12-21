// Only empty cells inside the painted lot can carry a line. Explore each
// direction separately: the approach direction affects the next turn cost.
function parking(cols,rows,owner,dining=false,ring=false,layoutSeed,gate='南门',drawRandom=rand,building=''){
 // Transform the tested south-to-north deal, including solver tie breaks.
 // A seven-row courtyard leaves five/six ranks of parking above and below.
 const layered=building==='layers'
 const upright=ring&&((cols===12&&rows===18)||(cols===14&&rows===20))
 const six=ring&&(layered?cols===8:upright||cols*rows===224||cols*rows===288&&building!=='twin')
 const sideways=six&&(gate==='东门'||gate==='西门')
 const width=sideways?rows:cols,height=sideways?cols:rows
 function orient(i){
   const x=i%width,y=Math.floor(i/width)
   if(sideways)return x*cols+(gate==='东门'?y:cols-1-y)
   return six&&gate==='北门'?(rows-1-y)*cols+x:i
 }
 const order=Array.from({length:cols*rows},(_,i)=>orient(i))
 // Pre-tested seeds keep long route searches off the mobile startup path.
 const pool=routeSeeds[(layered?'L':'')+width+'x'+height]
 let state=layoutSeed??pool[drawRandom(pool.length)]
 const seed=state
 function roll(n){
   state=(Math.imul(state,1664525)+1013904223)>>>0
   return Math.floor(n*state/4294967296)
 }
 const size=cols*rows, cells=Array(size).fill(null)
 // Three sides of the hall. Trim the two outer corners of the forecourt.
 const twin=ring&&!six
 const dense=twin&&(layered||cols===18&&rows===21)
 const hard=twin?rows===18:six?size===288||size===280:dining?size>130:size===72
 const north=hard||dense&&!layered?4:3
 const hallRows=layered?(six?6:4):upright?7:8
 const northEdge=Math.floor((rows-hallRows)/2)+Number(upright&&gate==='北门')
 const sourceDepth=sideways?height/2+(layered?2:4):Math.floor((height+hallRows)/2)
 const depth=twin&&layered?north+hallRows:twin?north+(dense?12:9):ring?northEdge+hallRows:dining?(cols===14?3:4):0
 const wing=layered?2:twin?2:ring?cols/2-4:cols===14?3:2
 const bays=cells.map((_,i)=>{
   const x=Math.min(i%cols,cols-1-i%cols),y=Math.floor(i/cols)
   if(twin)return x<wing||x===cols/2-1||y<north||y>=depth
   if(ring)return x<wing||y<northEdge||y>=depth
   if(layered)return !dining||y>=depth||x<wing
   return !dining||((y>=depth||x<wing)&&
     (y<rows-2||x>=(cols===14?1:2)+(y===rows-1?(cols===12?2:1):0)))
 })
 // The first two coordinates are the inner start and the outer exit.
 // Start at a wing and cross the site to the opposite plaza.
 const profile=dense?state%4:null // west, middle, east, balanced
 const routes=hard?[[212,11,0,-1],[59,276,0,1],[135,159,-1,0],[136,128,1,0]]:[[196,11,0,-1],[43,244,0,1],[119,143,-1,0],[120,112,1,0]]
 const variant=twin?roll(routes.length):0
 let [entry,goal,dx,dy]=routes[variant]
 if(twin&&layered){
   dy=variant%2?1:-1;dx=0
   const [a,b]=[[2,3],[3,6],[7,6],[2,7]][profile]
   entry=(dy<0?depth:north-1)*cols+(variant>=2?b:a)
   goal=(dy<0?0:rows-1)*cols+(variant>=2?a:b)
 }else if(dense){
   const flip=variant>=2
   const [a,b]=[[4,5],[5,12],[13,12],[3,14]][profile]
   dy=variant%2?1:-1;dx=0
   entry=(dy<0?16:3)*cols+(flip?b:a)
   goal=(dy<0?0:20)*cols+(flip?a:b)
 }
 const sourceStart=layered&&!ring?(dining?depth*cols+(roll(2)?2:5):1+roll(3)):six?sourceDepth*width+width/2-1:twin?entry:dining&&hard?depth*cols+(roll(2)?wing:cols-1-wing):ring||dining ? depth*cols+cols/2-1 : hard?(roll(2)?1:cols-2):cols===10 ? [2,3,6,7][roll(4)] : 2
 const sourceExit=layered&&dining?size-cols+(sourceStart%cols===2?6:1):six?width/2-2+roll(4):twin?goal:dining&&hard?size-cols+(sourceStart%cols===wing?cols-1-(cols===12?4:2):(cols===12?4:2)):dining ? size-cols+(roll(2)?3:cols-4) : size-1-sourceStart
 const start=orient(sourceStart),exit=orient(sourceExit)
 const obstacles=new Map(),closed=new Set()
 if(twin){
   // Scatter ten obstacles across the two plazas and three walkways.
   const bands=[[],[],[],[],[]]
   bays.forEach((valid,i)=>{
     if(!valid||i===start||i===exit)return
     const x=i%cols,y=Math.floor(i/cols)
     bands[y<north?0:y>=depth?1:x<2?2:x>=cols-wing?3:4].push(i)
   })
   // Stagger the centre barriers on alternate rows to leave a walkable slalom.
   const slalom=dense&&!layered&&profile!==1
   if(slalom){
     const parity=roll(2),offset=roll(2)
     for(let k=0;k<4;k++){
       const i=(north+offset+3*k)*cols+8+(k+parity)%2
       bays[i]=false;obstacles.set(i,obstacles.size%5)
     }
   }
   const counts=layered?[3,3,1,2,1]:slalom?[2,2,1,1,0]:[3,3,2,1,1]
   for(const [j,band] of bands.entries()){
     for(let k=0;k<counts[j];k++){
       const i=band.splice(roll(band.length),1)[0]
       bays[i]=false
       obstacles.set(i,obstacles.size%5)
     }
   }
 }
 function zone(i){
   if(twin&&Math.floor(i/cols)>=north&&Math.floor(i/cols)<depth&&Math.abs(i%cols+.5-cols/2)<1)return '楼间'
   if(i%cols<wing)return '西门'
   if(i%cols>=cols-wing)return '东门'
   return i<depth*cols?'北门':'南门'
 }
 function neighbors(i){return adjacency[i]}
 const adjacency=cells.map((_,i)=>{
   return [i>=cols?i-cols:-1,i%cols<cols-1?i+1:-1,i<size-cols?i+cols:-1,i%cols?i-1:-1].map(v=>bays[v]?v:-1)
 })
 function link(a,b){
   if(a===b||cells[a]==null||cells[a]!==cells[b])return null
   // Each expansion casts straight rays. First hit uses the fewest turns.
   let layer=[[a]]
   for(let turns=0;turns<=2;turns++){
     const next=[]
     for(const path of layer){
       const u=path.at(-1),prev=path.at(-2)
       for(let dir=0;dir<4;dir++){
         if(prev!=null&&(prev%cols===u%cols)===(dir%2===0))continue
         for(let v=neighbors(u)[dir];v!==-1;v=neighbors(v)[dir]){
           if(closed.has(v))break
           if(v===b)return [...path,b]
           if(cells[v]!=null)break
           if(turns<2)next.push([...path,v])
         }
       }
     }
     layer=next
   }
   return null
 }
 function reachable(){
   if(cells[start]!=null||cells[exit]!=null)return null
   const queue=[[start]],seen=new Set([start])
   for(const path of queue){
     const u=path.at(-1)
     if(u===exit)return path
     for(const v of neighbors(u))if(v>=0&&!closed.has(v)&&!seen.has(v)&&cells[v]==null){
       seen.add(v);queue.push([...path,v])
     }
   }
   return null
 }
 // All incoming edges to a bay have the same cost. Process empty bays
 // in the current layer, parked bikes in the next layer.
 const edges=cells.map((_,i)=>neighbors(i).filter(v=>v>=0))
 // Front models stay in cells. The last element of each stack is next in line.
 const back=cells.map(()=>[])
 function take(i){cells[i]=back[i].pop()??null}
 function remaining(){return cells.reduce((n,m,i)=>n+(m==null?0:1+back[i].length),0)}
 function remap(models){
   const convert=m=>models[types.indexOf(m)]
   cells.forEach((m,i)=>{if(m!=null)cells[i]=convert(m);back[i]=back[i].map(convert)})
 }
 // All ways into a bay have identical cost, so first discovery in cost order wins.
 function stackCost(lane,a,b){
   const price=i=>cells[i]==null?0:1+back[i].length-Number(i===a||i===b)
   const buckets=[],seen=new Uint8Array(size)
   buckets[price(start)]=[start];seen[start]=1
   for(let d=0;d<buckets.length;d++){
     if(!buckets[d])continue
     for(const u of buckets[d]){
       if(u===exit)return d
       for(const v of edges[u]){
         if(seen[v]||closed.has(v))continue
         if(lane!=null&&v>=north*cols&&v<depth*cols&&zone(v)!==lane)continue
         seen[v]=1
         ;(buckets[d+price(v)]??=[]).push(v)
       }
     }
   }
 }
 function blockers(lane){
   if(layered)return stackCost(lane)
   let layer=[start],cost=Number(cells[start]!=null)
   const seen=new Uint8Array(size)
   seen[start]=1
   while(layer.length){
     const next=[]
     for(const u of layer){
       if(u===exit)return cost
       for(const v of edges[u])if(!closed.has(v)&&!seen[v]){
         // Price each option independently by restricting the crossing between plazas.
         if(lane!=null&&v>=north*cols&&v<depth*cols&&zone(v)!==lane)continue
         seen[v]=1
         if(cells[v]==null)layer.push(v)
         else next.push(v)
       }
     }
     layer=next;cost++
   }
 }
 function afterPair(a,b){
   if(layered)return stackCost(null,a,b)
   const model=cells[a]
   cells[a]=cells[b]=null
   const left=blockers()
   cells[a]=cells[b]=model
   return left
 }
 // Simulate legal links against the current board, including after a shuffle.
 function pair(quick=false){
   let best=null,rank=-Infinity
   const open=!!reachable()
   for(let u=0;u<size;u++){
     const a=order[u]
     const model=cells[a]
     if(model==null)continue
     for(let v=u+1;v<size;v++){
       const b=order[v]
       if(cells[b]!==model)continue
       const path=link(a,b)
       if(!path)continue
       if(quick)return [a,b]
       let value=path.length
       if(!open){
         const left=afterPair(a,b)
         if(!left)return [a,b]
         const end=a===start||b===start||a===exit||b===exit
         const row=Math.floor(u/width)
         const center=(ring?Math.min(row,Math.abs((six?sourceDepth:depth)-row)):0)
           +Math.abs(u%width-sourceStart%width)+Math.abs(v%width-sourceExit%width)
         value=-100*left+30*Number(end)-center+path.length
       }
       if(value>rank){best=[a,b];rank=value}
     }
   }
   return best
 }
 function hint(){
   const move=pair()
   if(!move)return null
   const [a,b]=move,model=cells[a],before=blockers()
   if(!before)return {move,text:'这对能拿 '+[100,120,150][link(a,b).length-2]+' 分起'}
   const after=afterPair(a,b)
   const text=!after?'消掉这对就能出发！':after<before?
     '这对正好挡路！':'先消这对，腾点地方'
   const stacked=back[a].length||back[b].length
   return {move,text:stacked?'先消前排，后面还有车！':text}
 }
 // Emergency only. If all mates are buried, roll rear bikes into empty
 // spaces before shuffling. The server repeats the same deterministic step.
 function spread(){
   if(!layered||pair(true))return
   const front=cells.filter(m=>m!=null)
   const route=new Set(reachable()||[])
   const free=order.filter(i=>bays[i]&&cells[i]==null&&!closed.has(i)&&!route.has(i))
   if(new Set(front).size===front.length){
     for(const stack of back)while(stack.length&&free.length)cells[free.shift()]=stack.pop()
   }
   // A very sparse endgame can isolate every occupied bay geometrically.
   // Expose a neighboring pair before the random permutation in that case.
   const ids=order.filter(i=>cells[i]!=null)
   for(const a of ids)for(const b of ids){
     if(a===b)continue
     const old=cells[b]
     cells[b]=cells[a]
     const found=link(a,b)
     cells[b]=old
     if(found)return
   }
   if(ids.length<2)return
   for(const a of ids){
     const target=edges[a].find(i=>free.includes(i))
     if(target==null)continue
     const b=ids.find(i=>i!==a)
     cells[target]=cells[b];take(b);return
   }
 }
 function shuffle(){
   spread()
   const ids=cells.map((m,i)=>m==null?-1:i).filter(i=>i>=0)
   for(let k=ids.length-1;k>0;k--){
     const a=ids[k],b=ids[drawRandom(k+1)]
     ;[cells[a],cells[b]]=[cells[b],cells[a]]
   }
   if(!ids.length||pair(true))return
   if(layered){
     // Move any two matching fronts into any linkable pair of spaces.
     // The matching models need not start in those spaces.
     const first=ids.find(i=>ids.some(j=>i!==j&&cells[i]===cells[j]))
     if(first==null)return
     const model=cells[first]
     for(const a of ids)for(const b of ids){
       if(a===b)continue
       const old=cells[b]
       cells[b]=cells[a]
       const ok=link(a,b)
       cells[b]=old
       if(!ok)continue
       for(const i of [a,b]){
         if(cells[i]===model)continue
         const src=ids.find(j=>j!==a&&j!==b&&cells[j]===model)
         ;[cells[src],cells[i]]=[cells[i],cells[src]]
       }
       return
     }
   }
   // Try every source: fixed obstacles can isolate the first occupied bay.
   for(const a of ids){
     const b=ids.find(i=>{
       const old=cells[i]
       cells[i]=cells[a]
       const visible=link(a,i)
       cells[i]=old
       return visible
     })
     if(b==null)continue
     const match=ids.find(i=>i!==a&&cells[i]===cells[a])
     if(match==null)continue
     ;[cells[b],cells[match]]=[cells[match],cells[b]]
     return
   }
   // No two remaining positions have a legal geometric link. Rescue one
   // stranded pair in nearby free bays without occupying an open road.
   const route=new Set(reachable()||[])
   for(const a of ids){
     const b=ids.find(i=>i!==a&&cells[i]===cells[a])
     if(b==null)continue
     const free=edges[a].find(i=>!closed.has(i)&&!route.has(i)&&cells[i]==null)
     if(free!=null){cells[free]=cells[b];take(b);return}
   }
   for(const a of order)if(bays[a]&&!route.has(a)&&!closed.has(a)&&cells[a]==null){
     const b=edges[a].find(i=>!closed.has(i)&&!route.has(i)&&cells[i]==null)
     if(b==null)continue
     const m=cells[ids.find(i=>ids.some(j=>i!==j&&cells[i]===cells[j]))]
     if(m==null)return
     for(const i of ids.filter(i=>cells[i]===m).slice(0,2))take(i)
     cells[a]=cells[b]=m
     return
   }
 }
 const frogPool=[0,9,10,11,12,13,14,15,16].filter(m=>m!==owner)
 const types=[1,2,3,4,6,8].filter(m=>m!==owner)
 types.push(frogPool[drawRandom(frogPool.length)])
 if(types.length<7)types.push(5)
 if(twin){
   for(const m of [5,7,...frogPool])if(m!==owner&&!types.includes(m)&&types.length<9)types.push(m)
 }
 // A palette permutation preserves all tested links while varying the models.
 for(let i=types.length-1;i>0;i--){
   const j=drawRandom(i+1)
   ;[types[i],types[j]]=[types[j],types[i]]
 }
 function deal(){
   const deck=Array.from({length:bays.filter(Boolean).length/2},(_,i)=>types[i%types.length])
   const draw=()=>deck.splice(roll(deck.length),1)[0]
   cells.fill(null)
   if(!ring&&!dining)cells[start]=cells[start+(roll(2)?1:-1)]=draw()
   if(twin&&!dense){
     for(const row of [4,10]){
       const i=row*cols+cols/2-1
       if(bays[i]&&bays[i+1])cells[i]=cells[i+1]=draw()
     }
   }else if(six&&!layered){
     // Pairs straddle the seams, including one on the way to the exit.
     for(const base of [width,(height-2)*width]){
       for(const edge of [width/2-4,width/2+(sideways&&upright?3:4)])cells[orient(base+edge-1)]=cells[orient(base+edge)]=draw()
     }
   }
   if(dining&&!layered){
     for(const i of [0,cols-1,2*cols,3*cols-1])cells[i]=cells[i+cols]=draw()
   }
   const rest=deck.flatMap(m=>[m,m])
   for(const i of order)if(bays[i]&&cells[i]==null)cells[i]=rest.splice(roll(rest.length),1)[0]
 }
 function stackDeal(){
   const [doubles,triples]=twin?[38,8]:six?[24,4]:dining?[16,0]:[6,0]
   // Bias the quieter route for each twin-building variant without closing any lane.
   const lane=['西门','楼间','东门'][profile]
   const ids=order.filter(i=>bays[i]).map(i=>{
     const crossing=twin&&i>=north*cols&&i<depth*cols
     const weight=crossing&&lane?(zone(i)===lane?0.45:1.55):1
     return [i,roll(100000)*weight]
   }).sort((a,b)=>b[1]-a[1])
   const deck=Array.from({length:doubles/2+triples},(_,k)=>types[roll(types.length)]).flatMap(m=>[m,m])
   for(let k=0;k<doubles+triples;k++){
     const [i]=ids[k]
     for(let j=0;j<(k<triples?2:1);j++){
       const choices=deck.flatMap((m,n)=>m!==cells[i]&&!back[i].includes(m)?[n]:[])
       back[i].push(deck.splice(choices[roll(choices.length)]??0,1)[0])
     }
   }
 }
 deal()
 if(layered)stackDeal()
 return {layered,back,take,remaining,spread,remap,seed,gate,profile,dense,hard,obstacles,closed,variant,dx,dy,twin,ring,zone,cols,rows,hallRows,northEdge,bays,depth,wing,types,dining,cells,start,exit,link,pair,shuffle,reachable,blockers,hint}
}
function multiplier(combo){
 return combo>=10?3:combo>=8?2.5:combo>=5?2:combo>=3?1.5:combo>=2?1.2:1
}

// Layouts replayed with pair() until the first reachable route.
// Dorm 12–16, dining 17–22, ring 24–32, twin 38–48. Recheck after solver changes.
const routeSeeds={
 "L5x8":[1013904226,3041712678,4055616904,774553834,1457683801,831056492,1844960718,2619514552,3633418778,4020695695,3394068386,1753536851,2767441077,3781345303,887559150,260931841,2915367602,1422762592,556784891,3598497569,317434499,3359147177,2732519868,1091988333,465361024,1479265250,4133701011,1866542167,1239914858,3655000227,2014468692,373937157,1387841383,4042277144,3802926752,2162395217,2936949051,3472152493,2218897875,1592270566,1979547483,4007355935,2754101317,3141378234,1261496307,634868998,156168214,3824508201,2183976666,1374501623,2296981982,1726857331,1100230022,4141942700,3515315391,4289869225,1008806155,3571818049,1600512255,2614416481,3628320707,347257637,3388970315,2522992614],
 "L8x9":[3541994911,4281627536,2458248267,4211785118,64744347,1487506939,3832749890,995466395,4150184389,390420535,3819410130,3192782821,2587736961,3806070370,968786875,785939141,2482973334,1216378956,1294463063,1977593030,1350965721,872264937,245637628,563072127,584653576,3852376886,4239653803,149115690,1367449099,2585782508,2185165831,1945815439,305283904,2776871931,2854956038,1214424503,2785113620,2602265886,356688491,3750756877,3089208359,491275256,3680914459,2780015549,4028172096,437916216,1177548841,1234051499,3614215659,3487870583,2573631913,3974813056,2334281521,2003507262,510902252,271551860,1145771250,814996991,2033330400,2146335716,2442188766,3604019517,83606055,1062589072],
 "L8x12":[3041712678,3428989595,2175734977,3964193037,443779575,831056492,2619514552,113005316,2767441077,3781345303,2140813768,1901463376,2288740293,2676017210,3689921436,2436666818,2197316426,317434499,3359147177,78084107,3267723310,4281627536,3176299443,2697598659,1057067124,430439815,2458248267,2845525184,2218897875,2993451709,2127474008,486942473,3289304759,1648773224,156168214,1170072440,3824508201,3197880892,3972434726,691371656,2719180108,4120361251,121247005,4176863909,2536332374,895800839,1909705065,1670354673,3071535816,1431004281,804376972,3846089650,952303497,3994016175,3128038474,2888688082,3036614607,1156732680,530105371,3184541132,2557913823,1931286514,290754979,678031896],
 "L12x8":[2654435761,2802362286,591706100,3006791469,2140813768,1274836067,1662112984,2436666818,169507974,2197316426,704711416,1718615642,2732519868,1627191775,1387841383,761214074,3415649835,3802926752,4190203669,430439815,1444344041,3472152493,2606174792,634868998,2423327058,156168214,3585157809,2149055457,1909705065,269173530,2923609291,2592835032,3994016175,3367388866,1726857331,2114134248,1487506939,4141942700,860879630,1248156547,3902592308,3275964999,2409987298,530105371,2557913823,3719744574,347257637,3149619923,3297546448,1657014913,403760295,2192218355,551686820,312336428,3980676415,1234816787,2635997930,2009370621,4037179073,3797828681,2157297146,3171201372,904042528,4093681731],
 "L10x11":[3668339987,1070406884,1274836067,1035485675,4133701011,1775118300,3176299443,2458248267,191089423,2218897875,3402310075,121247005,3162959683,3811168441,825958421,3480394182,3388970315,3149619923,2670919139,1952867963,2100794488,460262953,1474167179,3967336655,2143957386,3157861612,67887965,420243673,3609882876,89469414,2913413149,2639141548,1590316113,4083485589,971930493,2042337377,2190263902,993511942,3373676102,2894975318,388466082,1163019916,3247331026,1867731332,2015657857,1741386256,3677770841,3312075373,1488696104,3446662138,517954776,1962298817,3237134884,3145711017,2519083708,295087762,112240028,2435901530,3562811072,3915166780,973119658,2960908830,441059834,540725390],

 "12x18":[7,13,38,44,56,76,78,83,89,91,97,115,130,146,150,157,161,172,174,184,208,219,220,233,234,253,259,263,268,290,292,294,299,300,305,307,340,350,354,360,366,382,425,426,445,466,472,480,485,495,516,530,531,536,537,553,554,565,571,579,596,597,605,609],
 "18x12":[13,73,91,98,105,108,111,118,145,163,166,171,216,223,251,253,259,268,272,274,288,307,348,352,353,369,386,389,390,418,429,448,451,461,472,481,485,502,541,544,549,555,561,565,580,604,605,620,621,652,654,663,667,713,730,776,797,831,859,892,905,907,916,952],
 "18x21":[1192443908,773918837,1851861494,2130289399,2891831700,1817151405,3289540610,1984257955,582911880,112888209,803694150,3837343255,3727163240,1196799785,173017734,1048944179,244107052,1494041573,755857058,1451102979,762556624,3069063473,241953026,4250381019,2037546076,2501905961,3638399742,2389596651,987966900,1615194565,1424705498,4273563963,4256373032,3326840149,702722322,3651939075,1064944308,4007332841,2438316138,1328373223,934396740,1380495273,3447275678,1166435663,1239080288,545942205,2446793678,1436668067,1374160212,282538021,2582968754,704736147,2026667112,2849505009,2703851254,3215566619,2284054552,1016330381,1639896538,2988236531,3336859812,172099061,3913731854,3658285683],
 "16x16":[831056492, 260931841, 3929271828, 465361024, 3119796785, 874219390, 656450447, 2135715697, 1509088388, 3741326023, 3375630555, 481844402, 1939528203, 320578117, 2165538835, 1116713400, 613287549, 4281627536, 2641096001, 1000564466, 3655000227, 2458248267, 817716732, 3859429410, 3493733942, 621529238, 825958421, 1269737996, 2044291830, 3114698714, 38064827, 3340709346, 2175734977, 2584593343, 578366340, 339015948, 2627756241, 4028937384, 747874314, 2205558115, 565026580, 4233366567, 4276529465, 2840427113, 1608753944, 1425906210, 2439810436, 1243058476, 3337565728, 1514186459, 4168622220, 1296417516, 2366824400, 486942473, 2571253583, 2170636906, 1544009597, 1382743312, 960545186, 3636562396, 1369403552, 2827087353, 2813747593, 990368324],

 "10x5":[3689921436, 2049389901, 1422762592, 2436666818, 2345242951, 4133701011, 3415649835, 1923044825, 2070971350, 3084875576, 2275400533, 395518606, 2423327058, 1944626274, 3972434726, 839298181, 2684258899, 1339580414, 3332467657, 1065308813, 4163524149, 3206122581, 938963737, 699613345, 368839086, 129488694, 1826522887, 3375630555, 2749003246, 925623977, 1700177811, 890702768, 285656908, 3235945719, 3623222636, 3771149161, 2004272550, 2391549467, 4236510185, 476746331, 2413130916, 1843006265, 2526136232, 1272881614, 3927317375, 1033531222, 3835893508, 1477310797, 1625237322, 2639141548, 371982704, 1442389588, 3618124565, 2660722997, 2421372605, 3435276831, 4209830665, 3731129881, 119292552, 415145602, 4287914772, 4105067038, 2612462028, 3056241603],
 "5x10":[2563011894, 56502658, 443779575, 3006791469, 4168622220, 3450571044, 3837847961, 944061808, 78084107, 1866542167, 2253819084, 2014468692, 1775118300, 3802926752, 2845525184, 3232802101, 4007355935, 2754101317, 3915932068, 4063858593, 2958530500, 2331903191, 2092552799, 3493733942, 3015033158, 747874314, 2536332374, 656450447, 177749663, 1487506939, 234252321, 2649337690, 2318563431, 734534554, 3388970315, 4163524149, 403760295, 2818845664, 938963737, 1234816787, 1382743312, 3410551764, 4185105598, 425341744, 3614980947, 1735099020, 2509652854, 3284206688, 2418228987, 777697452, 3432133213, 1939528203, 834200110, 1848104336, 2862008562, 594849718, 1756680469, 1038629293, 1425906210, 2348386569, 3122940403, 3658143845, 2017612310, 3806070370],
 "14x9":[500282233, 1665256602, 2020755928, 288800526, 2542619610, 1915992301, 501471398, 2607363957, 770644928, 1152823774, 2131806791, 3127273186, 1543244309, 968021587, 4039557403, 1611132274, 1906985324, 1084170521, 3085299453, 3502399508, 2418652864, 1181881624, 3505543126, 2029421494, 918995330, 3729599305, 3272479970, 2183635255, 2057290179, 2100453077, 4193005876, 694173863, 363399604, 1307461412, 3069239952, 288459115, 2106740313, 762061828, 2763190760, 3511065074, 103656928, 3519306763, 3239937091, 1916840055, 1733992321, 3818303431, 2756138236, 2568192431, 1075587421, 3724925111, 704793882, 1718698108, 199413578, 2356710724, 3905818392, 3561704373, 4174991922, 2233509266, 2481101347, 3516587022, 2658851010, 1061482373, 90741045, 20898627],
 "10x13":[591706100, 3084875576, 1487506939, 2466489956, 4254948016, 3227704030, 3523557080, 3284206688, 3953996895, 2504554783, 406903913, 2787068073, 3230847648, 302140286, 2534377921, 1816326745, 3421937071, 140874001, 3295591995, 958590733, 501471398, 853827106, 3804115917, 1319188130, 87514961, 109096410, 2497502259, 3567909143, 3315218991, 2801596998, 2239714036, 825193133, 1360396575, 1177548841, 354734038, 319812829, 1150869321, 728671195, 1172450770, 2630134571, 1046105694, 4109399821, 4257326346, 3117077044, 1680974692, 1054347383, 3856709669, 2498691424, 3146900182, 1205417526, 2967196066, 1713941448, 764781569, 2792590021, 1299985011, 1560916852, 1491074434, 1033955099, 2878915817, 2900497266, 3731553758, 2612885905, 1424375634, 3212833694],
 "16x14":[2654435761, 1401181143, 4055616904, 1161830751, 3964193037, 2084311110, 887559150, 3302644519, 1662112984, 2197316426, 3211220652, 944061808, 909140599, 2458248267, 1352920174, 2366824400, 2571253583, 1317998965, 1613852015, 3402310075, 4176863909, 2684258899, 2832185424, 2205558115, 1966207723, 3367388866, 3754665783, 3036614607, 2557913823, 3093117265, 3867671099, 3388970315, 1121811471, 2522992614, 2910269531, 1030387604, 2431568747, 2340144880, 1086890262, 1622093704, 2396647538, 129488694, 3797828681, 4093681731, 185991352, 1495748628, 3671483605, 1939528203, 446923193, 2474731645, 3636562396, 2531234303, 2918511220, 3305788137, 2679160828, 1425906210, 799278901, 3840991579, 1573832735, 947205426, 81227725, 4136844629, 229154250, 3897494237],
 "14x16":[387276917, 3189639203, 922480359, 3006791469, 1366259934, 500282233, 1514186459, 1570689117, 78084107, 465361024, 2253819084, 1387841383, 761214074, 1296417516, 1592270566, 2606174792, 2902027842, 1022145915, 395518606, 2479829716, 747874314, 508523922, 656450447, 1043727364, 1191653889, 3515315391, 3036614607, 3423891524, 917382288, 51404587, 3093117265, 1452585730, 3388970315, 2522992614, 2910269531, 3297546448, 1657014913, 551686820, 812618661, 2840427113, 2988353638, 3284206688, 925623977, 3967336655, 446923193, 2862008562, 355499326, 2383307778, 651352376, 3693065054, 799278901, 3453714662, 3840991579, 559928509, 947205426, 3510217320, 2404889227, 3418793453, 1778261918, 137730383, 3566719978, 3714646503, 2461391885, 4249849945],
}
if(typeof module!=='undefined')module.exports={parking,routeSeeds,multiplier}
