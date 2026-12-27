// Six quick pieces. Letter skeletons, bends and counters are drawn individually.
// The rolling coat, throws, tags, splatter and runnels share a small toolset.
const pieces=[
  { // SAL
    wall:'#d9bd89',ink:'#21304c',back:'#b052a3',shadow:'#463785',key:'#e8f478',highlight:'#fdffc7',
    fill:['#a7f7dd','#49edee','#36b2c5','#43c2e1'],
    letters:[
      'M-2 97L72 65L58 43L222 60L267 21L226 95L165 129L184 95L106 114L232 131L192 202L32 248L40 209L69 189L56 186L35 196L69 153L101 177L154 155L54 148L69 135L29 132L90 91Z',
      'M158 260L187 196L219 178L202 158L251 153L300 75L242 85L264 58L400 38L366 71L406 225L332 256L355 212L330 164L269 181L239 234L200 229ZM291 141L329 129L315 94Z',
      'M364 85L401 65L383 43L508 49L478 63L511 71L468 87L459 159L538 119L500 105L617 100L576 136L574 164L562 148L468 211L521 192L467 232L390 254L410 138L375 155L412 115L428 79Z'
    ],
    shine:'M63 109L125 84L203 80M92 131L200 145L176 186M51 214L111 192M265 69L367 52M236 165L331 143M312 85L289 123M343 95L377 211M419 59L469 60M448 85L431 178L508 148M549 119L586 111'
  },
  { // BRISA
    wall:'#70575b',ink:'#291831',back:'#802556',shadow:'#572659',key:'#9af8c1',highlight:'#fff6ee',
    fill:['#ffc0d8','#f976c0','#dc3693','#ef6a9e'], round:true,
    letters:[
      'M35 227C21 194 7 106 24 77C51 36 165 31 150 112L139 135C192 132 195 209 142 226Q78 254 35 227ZM87 114Q116 84 76 93ZM92 191Q126 169 87 165Z',
      'M161 210Q147 131 155 68C171 30 309 21 280 122Q276 140 256 148C347 207 265 276 224 193Q213 180 211 195C221 243 178 247 161 210ZM212 121Q247 110 230 92L206 94Z',
      'M264 187Q270 78 307 83Q358 90 331 213Q323 234 287 228Z M277 68C250 55 293 10 324 35Q358 67 310 78Z',
      'M343 137C307 79 458 14 462 75Q464 94 428 111Q379 113 428 127C532 150 416 276 338 220Q308 195 346 171Q400 178 392 162Z',
      'M441 188C444 152 499 33 539 60Q573 43 581 93Q587 151 616 190C640 255 552 259 550 210L511 204C489 264 422 242 441 188ZM517 156L542 155L536 124Q535 102 517 156Z'
    ],
    shine:'M46 159Q21 60 99 73M99 146Q126 130 144 151M183 92Q189 61 239 69M237 162Q259 174 269 195M293 163L301 112M296 53Q303 44 316 51M363 122Q364 88 426 78M414 152Q444 161 422 180M473 165Q514 63 554 88'
  },
  { // OLA
    wall:'#d7cbb5',ink:'#201c20',back:'#907b78',shadow:'#686367',key:'#f7eee2',highlight:'#c6c2ba',
    fill:['#1b2025','#201c23','#302628','#171719'],
    letters:[
      'M17 81L75 27L207 41L214 55L256 52L238 216L178 269L59 257L17 219ZM98 201L146 197L153 110L109 119Z',
      'M220 75L309 39L349 59L313 177L366 164L356 213L265 258L207 235L257 102Z',
      'M328 236L400 127L370 118L381 89L421 83L430 30L562 55L612 224L501 262L487 211L418 219L398 254ZM443 169L477 163L481 110Z'
    ],
    shine:'M20 98L62 92L55 212L78 228M225 79L284 79L232 224M399 157L354 225L380 220M513 141L536 210L561 205'
  },
  { // VUELO
    wall:'#9f7e6d',ink:'#2e1529',back:'#72244d',shadow:'#8c2922',key:'#f4cb82',highlight:'#fff5bd',
    fill:['#ffda23','#faab13','#ed5717','#ffbe20'],
    letters:[
      'M13 62L92 81L84 111L106 169L125 42L175 88L139 236L80 251L53 206L60 194L45 187L26 120L38 93Z',
      'M159 73L211 50L209 99L186 183L207 177L221 102L219 45L277 64L262 221L182 244L127 220Z',
      'M252 79L388 39L371 106L343 96L313 109L307 127L365 117L351 154L302 172L307 187L375 163L357 232L238 246L264 150Z',
      'M380 113L413 67L460 61L427 120L404 181L493 155L478 226L350 239L401 109Z',
      'M463 104L501 38L577 63L605 98L584 203L545 236L482 208L452 169ZM520 171L539 163L551 113L521 119L510 157Z'
    ],
    shine:'M48 93L64 101L96 200M119 169L137 85M177 88L153 203M245 76L227 165M279 86L365 61M281 137L328 136M286 209L351 186M427 82L380 201L440 180M483 117L513 64L554 75M584 107L561 186'
  },
  { // LUZ
    wall:'#a5b6ab',ink:'#1c183b',back:'#bb5b8b',shadow:'#623276',key:'#edecdf',highlight:'#ecffec',
    fill:['#edeafa','#ada6bb','#716c91','#8d8fb8'],
    letters:[
      'M11 95L32 67L162 37L118 112L103 178L200 152L161 245L20 222L53 98Z',
      'M162 96L187 41L273 57L263 84L235 182L277 171L297 91L273 63L375 47L342 200L299 248L176 235L150 204L211 89Z',
      'M334 119L374 28L574 62L573 91L526 152L482 134L536 134L470 179L595 146L615 239L550 196L562 229L337 244L355 172L453 99L391 110L406 122Z'
    ],
    shine:'M44 80L137 57L113 92M87 123L68 196L152 174M202 64L245 70L198 204M321 88L310 168M367 83L392 46L543 71M481 118L373 204M428 210L566 177'
  },
  { // MAR
    wall:'#ae9172',ink:'#192536',back:'#2f97a4',shadow:'#0c575b',key:'#ecf1b6',highlight:'#f0fff2',
    fill:['#d7fbde','#9ef4c0','#61d2aa','#208d93'],round:true,
    letters:[
      'M49 72Q66 15 130 68L160 118Q215 22 257 70L215 246L159 233L178 150L136 200L98 149L81 247L15 233L66 108Z',
      'M216 217L279 122L262 70L308 50Q404 18 413 161L439 214L347 251L346 196L290 201L270 246ZM311 155L348 157L338 112Z',
      'M401 91Q395 64 473 48C608 14 628 115 544 151L623 222L580 239L539 230L477 185L475 232L391 245L438 106ZM483 134Q567 96 504 103Z'
    ],
    shine:'M64 86Q66 41 105 83L139 137M172 135L218 82L207 121M258 188L295 132L288 79Q372 43 386 131M442 75Q559 33 570 92M439 200L465 104M528 166L596 218'
  }
]

const scrawls=[
  'M-3 27Q39 -11 24 10L1 42L30 29L32 19L42 41L24 40L52 19L63 37L72 21L57 33L70 43L83 29L82 9Q86 21 99 19Q89 3 79 20L80 40L107 33M54 18L61 -5L64 14L72 -1L71 14M14 46Q102 29 92 47L21 53M14 54L101 47',
  'M4 15L13 22L7 46L18 11L28 49L42 2L36 33L49 52L52 26L55 42Q65 55 62 28L75 53L68 32L86 22L77 50L86 43L95 49L84 47Q68 52 120 33M43 11L66 16L59 6L62 21M-3 37L31 25',
  'M2 23Q26 -7 40 12L24 38L18 12L5 41L38 30Q46 -2 48 11L34 36L65 16L48 31L58 40L66 26Q78 20 81 32L90 9L89 31L109 23M16 42L94 39L65 50M16 54L103 44M86 7Q127 -11 115 20Q104 39 114 43L109 54',
  'M16 44L18 0L0 8L46 23L23 22L34 37L49 19L50 42L40 34L58 22L55 39L68 22L78 42L85 13L98 44L104 33L94 46L67 55L104 36M22 40L85 41M16 42L4 37L14 50L23 42M70 1L76 7L84 0L90 12L68 14Z',
  'M8 39Q0 19 10 14L9 4L28 11Q81 -4 92 26Q107 62 24 49L12 52ZM29 15L43 29L27 28M46 17L63 29L56 12M36 39L47 34L60 41L68 31L73 45M0 17L15 11M0 7L17 4M11 43L7 59'
]

function spray({r,dot},x,y,size,n,color){
  for(let j=0;j<n;j++){
    const t=r()*Math.PI*2,rad=r()**1.2*size
    dot(x+Math.cos(t)*rad,y+Math.sin(t)*rad,.6+r()**3*size*.1,color)
  }
}

function tags(b,density,shade){
  const {at,r,line}=b
  for(let i=0;i<density;i++){
    const x=r()*730-120,y=r()*300-8,angle=(r()-.72)*.4,s=.36+r()**1.7*1.35
    const d=scrawls[Math.floor(r()*scrawls.length)]
    at(x,y,s,angle,()=>{
      const ink=shade[Math.floor(r()*shade.length)]
      line(d,ink+'33',10)
      line(d,ink+(i%3?'cc':'77'),1.7+r()*3)
      spray(b,18+r()*88,44,24,17,ink+'55')
    })
  }
}

function mortar({r,box},h,w){
  for(let j=0;j*h<=320;j++){
    const y=j*h
    box(0,y,640,3,'#140e124d')
    box(0,y+3,640,3,'#fff3dc44')
    for(let i=(j%2?0:-.5);i*w<640;i++){
      const x=i*w
      box(x,y,2,h,'#28212666')
      box(x+2,y,3,h,'#fff2d433')
      box(x+2,y+5,w-4,h-6,r()>.5?'#816f6622':'#dfd59d0f')
    }
  }
}

// The older retaining wall is built out of irregular blocks. Clip each
// stone at its neighbours' bisectors and pull the faces back a little,
// leaving a dark joint with a thin, sunlit rim on the lower lip.
function stone({c,r}){
  const centers=[]
  for(let y=-15;y<366;y+=42)for(let x=-45;x<745;x+=71){
    centers.push([x+47*r(),y+34*r()])
  }
  c.save()
  for(const [x,y] of centers){
    let p=[[-102,-84],[102,-84],[102,84],[-102,84]]
    for(const [X,Y] of centers){
      const u=X-x,v=Y-y,d=(u*u+v*v)/2
      if(!d||d>10200)continue
      const cut=[]
      for(let i=0;i<p.length;i++){
        const a=p[i],b=p[(i+1)%p.length],da=a[0]*u+a[1]*v-d,db=b[0]*u+b[1]*v-d
        if(da<0)cut.push(a)
        if((da<0)!==(db<0))cut.push([a[0]+(b[0]-a[0])*da/(da-db),a[1]+(b[1]-a[1])*da/(da-db)])
      }
      p=cut
    }
    c.beginPath()
    for(const [a,b] of p)c.lineTo(x+a*.94,y+b*.94)
    c.closePath()
    c.fillStyle=r()<.35?'#ffdba718':'#431f2218'
    c.fill()
    c.lineWidth=2.8; c.strokeStyle='#1f191d34'
    c.stroke()
    // Only the upper facets catch light.
    c.beginPath()
    for(let i=0;i<p.length;i++){
      const a=p[i],b=p[(i+1)%p.length]
      if(b[0]<a[0])continue
      c.moveTo(x+a[0]*.79,y+a[1]*.79)
      c.lineTo(x+b[0]*.79,y+b[1]*.79)
    }
    c.lineWidth=2; c.strokeStyle='#ffe9bd4d'
    c.stroke()
  }
  c.restore()
}

function drips({r,box,dot},color,n){
  for(let i=0;i<n;i++){
    const x=33+r()*567,y=176+r()*47,w=.8+r()*3,h=7+r()**2*106
    box(x,y,w,h,color)
    dot(x+w/2,y+h,w*.78,color,1.2*w)
    if(i%3===1)dot(x+w/2,y+h*1.2,w*.6,color)
  }
}

export function piece(b,i){
  const {r,c,at,path,dot,line,bg,grad,glint}=b
  const {wall,ink,back,shadow,key,highlight,fill,letters,shine,round}=pieces[i]
  bg(wall)
  tags(b,16,[ink,back,'#3a2424','#eee9bc'])
  // Stray throws around the silhouette
  for(let j=0;j<23;j++){
    const x=27+r()*588,y=55+r()*176,d=10+r()**2*63
    const color=j%3?back:shadow
    if(round)dot(x,y,d,color,d*.94,0,ink,5)
    else at(x,y,d*.023,r()*3,()=>path('M-53 -23L19 -42L41 9L28 77L-39 27L-26 7Z',color,ink,3))
    spray(b,x,y,d*1.7,28,color+'a0')
  }
  const arrow='M3 261L112 212L68 215L168 184L413 105L321 75L562 82L545 58L634 17L582 91L605 80L556 131L560 100L350 212L154 223L58 256L67 275L14 278Z'
  if(i===0||i===4)path(arrow,key,ink,4)
  if(i===3)path('M2 250L80 181L97 209L356 59L320 56L387 23L353 74L357 60L128 207L551 140L606 98L627 134L599 127L594 148L502 163L122 230L160 246L39 286L58 247Z',key,ink)
  drips(b,ink,27); drips(b,fill[2],17)
  // Several nested rims, with one coherent key line around the word.
  const paint=grad(170,48,180,245,...fill)
  c.lineJoin=round?'round':'miter'
  c.miterLimit=2
  for(const [x,y,stroke,width] of [[-3,11,key,30],[0,7,ink,22],[-3,11,shadow,14],[4,0,ink,8]]){
    at(x,y,.985,0,()=>{for(const shape of letters)path(shape,stroke,stroke,width)})
  }
  at(4,0,.985,0,()=>{
    for(const shape of letters){
      path(shape,paint,i===2?highlight:ink,i===2?2.5:6)
      c.save(); c.clip(new Path2D(shape))
      // Broken strokes and a change of paint around the midline
      if(i!==2){
        for(let j=0;j<42;j++)dot(r()*620,130+r()*95,2+r()**4*12,j%2?fill[0]+'88':shadow+'77')
        line('M6 130 Q116 163 210 143T399 134T618 115',fill[0]+'7a',7)
        line('M-10 164 Q115 173 218 164T399 142T620 129',ink+'2c',4)
      }
      c.restore()
    }
    line(shine,highlight+'44',round?14:8)
    line(shine,highlight,round?7:3)
  })
  if(i===1){
    path('M66 48L30 9L73 24L83 2L105 29L136 15L127 43Z','#ffc435',ink,6)
    dot(79,37,4,ink);dot(98,36,4,ink)
  }
  if(i===4||i===2)mortar(b,i===4?69:40,150)
  if(i===1)stone(b)
  for(let j=0;j<(i===2?0:4);j++){
    const x=50+r()*550,y=r()*183+42
    glint(x,y,6+r()*13,i===2?shadow:highlight)
  }
  at(i%2?509:47,251,.86,-.19,()=>line(scrawls[i%4],i===1?highlight:ink,4))
  if(i%3===1)at(19,258,.59,.01,()=>line(scrawls[4],key,3))
}

export function scrawl(b,i){
  const {r,c,dot,path,line,bg,box,grad}=b
  bg(i?'#8a8078':'#cbb6a3')
  if(!i)mortar(b,53,124)
  tags(b,29,['#621f30','#224e66','#271724','#39252c'])
  if(i){
    box(18,25,613,228,'#cdcec8b9')
    // Painted roller grille
    for(let j=0;j<14;j++){
      const y=j*24
      box(0,y,640,23,grad(0,y,0,y+23,'#33232855','#e5ddcc99','#e5ddcc22','#40232922'))
      box(0,y,640,1.2,'#241c2a99')
    }
    line('M119 124Q197 41 280 104L410 168L561 94M175 40L214 232Q201 254 148 209M243 207Q333 140 283 72L247 100L307 190L395 76L332 210L420 105L399 175L367 215L515 77L427 229L458 134L482 190L528 129Q571 66 537 211L602 146M115 252Q186 185 482 218Q593 226 522 252L338 281','#221827bf',12)
    drips(b,'#2d172584',17)
  }else{
    // A faded roller patch with a sleepy fish
    for(let j=0;j<10;j++)box(20+j*58,46+r()*28,60,137+r()*62,'#846b65d0')
    const fish='M117 145Q228 31 343 111L417 158L517 85L495 157L537 221L394 191Q204 255 117 145Z'
    path(fish,'#56b8b0','#25323c',8)
    path('M406 155L482 123L445 159L481 192L413 179M126 158Q232 175 365 174Q224 251 126 158','#93e2c9')
    dot(205,137,31,'#f3e0a5',31,0,'#35343b',6)
    dot(194,146,15,'#29313d')
    path('M172 147L229 117Q192 84 172 147','#ee6b58','#25323c',4)
    line('M257 121Q301 148 256 201M296 121L319 151L298 170M332 128L355 151L336 170M147 171L164 168','#233143',6)
    for(let j=0;j<4;j++)dot(96-r()*48,110-r()*80,7+r()*11,null,11,0,'#f6e5b8',3)
  }
  c.globalAlpha=.87
  tags(b,9,i?['#8f1031','#142b37','#eedef4']:['#ffc85c','#f6e2c3','#26232a'])
  c.globalAlpha=1
}

