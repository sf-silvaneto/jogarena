// Canto. A voice becomes the wings of a flock.
export function song(b){
  const {r,path,line,dot,at,bg}=b
  const ink='#352136',orange='#fd8827',wine='#922842',cream='#ffedc1',rouge='#eb3251',sea='#39beac',jade='#007676'
  bg(orange)
  path('M0 0H640L559 84L323 151L551 166L641 228L312 182L640 298L630 320H0Z','#ffce3f')
  path('M318 154L541 0H436L315 163L570 57L325 171L565 135L327 182L560 234L363 185L540 284L292 176Z',cream)
  // Flowing ribbons of hair
  path('M-14 4Q73 32 106 -5L309 -8L321 67L287 104L342 189L240 294L202 334H-5Z',ink)
  path('M-18 32L41 10L8 39Q130 -20 186 -5L183 21Q18 35 -6 145Z',wine)
  line('M-7 263Q22 193 51 145 Q77 98 55 61L139 96 Q86 50 65 16M-12 314Q121 273 117 185 M53 289Q73 292 101 309',cream,6)
  path('M-8 146L31 91L24 176L39 137L48 168L54 142L72 223L52 199L-6 254Z',rouge)
  dot(79,72,53,orange,47,-.1,ink,7)
  for(let j=0;j<10;j++)at(79,70,1,j*.628,()=>{
    path('M-9 -13L-14 -36L1 -60L14 -29L8 -19L1 -38L-1 -23Z',j%2?cream:wine)
  })
  dot(79,72,20,ink)
  // Upturned face, planes of the nose leading into the voice
  path('M103 155Q130 185 167 165L191 140L263 222Q252 277 331 290L428 329L87 334Q140 252 103 155Z',jade,ink,8)
  path('M162 188L247 253L244 268L199 242L233 300L137 282L157 223L129 197Z',sea)
  path('M136 150L141 102Q169 83 206 36L258 26L293 49L299 72L310 91L319 98Q343 110 354 109L359 120L338 130L353 146L363 154L349 170L353 184L349 193L369 211L359 235Q313 257 267 251L198 225L173 182L140 183L120 159L124 139Z',sea,ink,8)
  path('M145 100Q244 51 269 64L259 84L301 78L273 44L235 41L154 74Z',jade)
  path('M278 63L292 83L266 94L287 106L251 131L304 139L302 191L335 225L301 238L250 210L262 239L309 250L352 230L333 184L328 143L311 112Z',jade)
  path('M218 74L265 70L295 64L281 56ZM298 87L304 115L344 122L353 114L321 105ZM192 138L261 124L228 148L201 167L190 144ZM332 200L361 212L356 225L329 216Z',cream)
  path('M187 102Q209 67 244 84L274 91L264 97L249 92L237 102ZM290 93L312 116L322 141L349 124L319 120ZM236 115Q255 127 289 97L283 112L296 103L281 122L260 130Z',ink)
  line('M262 118L246 109M253 117L233 113M271 114L263 106',ink,4)
  path('M314 170Q337 163 338 146L354 142L380 148L353 162L348 177L376 180L355 198L341 193Z',rouge,ink,5)
  path('M320 170L359 150L344 173L364 183L345 182Z',ink)
  line('M344 151L356 149M355 189L363 185',cream,3)
  dot(153,170,17,orange,17,0,ink,5)
  path('M153 185L189 220L151 272L124 220Z',orange,ink,6)
  path('M152 198L170 221L150 241L143 220Z',cream,ink,4)
  line('M107 261Q215 351 290 281M112 275Q181 344 254 315',rouge,8)
  for(const [x,y,s,t] of [[427,146,.53,-.28],[553,72,1.12,.1],[538,191,.82,.14],[616,262,.67,.29],[547,238,.29,.53],[481,38,.32,-.05]]){
    at(x,y,s,t,()=>{
      path('M-40 11L-51 -6L-28 -1Q-54 -29 -46 -86L-29 -51L-31 -74L-16 -49L-13 -63L0 -22L13 -52L19 -39L27 -59L23 -7L43 -12L58 -4L74 -3L51 1L15 26L-16 33L-43 58L-34 29L-76 30Z',ink)
      path('M-24 11Q-7 15 32 7L6 22L-2 21L-47 37Z',rouge)
      line('M-14 -6L-32 -36M-2 -8L-13 -32',sea,4)
      dot(42,-4,4,cream)
    })
  }
  for(let j=0;j<17;j++)dot(405+r()*260,r()*320,2+r()*4,ink)
}

// El jardín que te mira
export function garden(b){
  const {r,path,line,dot,at,bg,grad,box,rays,glint}=b
  const ink='#241539',plum='#572168',salmon='#f83171',pink='#fc83aa',teal='#03b0aa',leaf='#a8ec52',sun='#ffad31',milk='#fff0b9'
  bg(grad(0,0,600,90,plum,ink,plum))
  for(let j=0;j<29;j++){
    const t=j*2.399, d=14*Math.sin(j)+r()*15
    const x=320+268*Math.cos(t),y=160+118*Math.sin(t)
    at(x,y,.8+r()*.55,t+1.57+d*.012,()=>{
      path('M0 37C-18 10 -53 -17 -16 -79L-4 -48L5 -102L19 -52L36 -69Q56 -9 0 37Z',j%3?teal:salmon,ink,5)
      path('M-32 -50L-16 -30L-3 -29L1 -20L7 -56L10 -20L34 -34L13 -8L38 -16L2 10L-6 -9L-16 -13L-24 -24L-8 -19Z',j%3?leaf:sun)
      line('M0 17L5 -9L1 -31',ink)
    })
  }
  function bloom(x,y,s,t,front,back){
    at(x,y,s,t,()=>{
      for(let j=0;j<10;j++)at(0,0,1,j*.628,()=>{
        path('M-7 -14Q-21 -33 -17 -47L0 -74L15 -57L19 -37L5 -12Z',back,ink,5)
        path('M3 -25L-11 -48L-2 -43L0 -63L11 -39Z',front)
      })
      dot(0,0,31,sun,31,0,ink,4)
      path('M-31 1Q-8 -28 32 -3Q10 27 -31 1Z',milk,ink)
      dot(1,0,13,ink)
      dot(6,-2,4,milk)
    })
  }
  bloom(82,98,1.13,.15,pink,salmon);bloom(571,269,1.21,-.32,sun,salmon)
  bloom(548,58,.8,-.24,milk,teal);bloom(160,250,.8,.39,sun,salmon)
  for(let j=0;j<17;j++)at(330,155,1,1.18+j*.232,()=>{
    path('M-28 49L-35 101L-14 119L-7 111L6 166L33 113L21 52Z',j%3?salmon:sun,ink,6)
    path('M-9 97L6 138L20 81Z',j%2?pink:plum)
  })
  path('M141 166Q340 -60 508 139L543 145L522 168Q361 366 141 166Z',milk,ink,11)
  path('M171 151Q290 38 398 83Q251 76 180 174ZM490 147L452 128L422 101L395 93L471 110Z',pink)
  dot(335,153,92,teal,92,0,ink,6)
  rays(335,153,57,86,20,7,1,milk)
  dot(335,151,72,ink)
  dot(334,154,58,grad(333,93,333,189,pink,sun,milk))
  dot(337,145,30,milk)
  path('M275 167L287 162L302 165L320 161L329 165L336 161L355 163L389 155Q389 198 344 214Q285 212 275 167Z',teal)
  for(let j=0;j<14;j++)box(310+r()*47,167+r()*27,11+r()*19,1.8,milk)
  path('M315 154L332 153V124L315 154M338 152L352 152L338 136M301 158L362 155L349 166L311 166Z',ink)
  line('M335 119V163',ink,3)
  dot(288,111,19,milk);dot(277,137,6,milk);glint(462,153,18,sun)
  for(let i=0;i<27;i++){
    const t=i*2.4
    dot(305+242*Math.cos(t),174+128*Math.sin(t),2+r()*6,milk)
  }
}

// Painted letters on the fish market wall. Each counter is part of
// its letter path. The second edge is drawn by the reverse winding.
export function valpo(b){
  const {path,line,dot,at,bg,grad,gull}=b
  const ink='#102b44',red='#e73738',gold='#ffbe33',teal='#08b6ac',milk='#fff4ca'
  bg(grad(0,0,0,300,'#1b7fa8',teal,'#87dcbe'))
  dot(479,134,115,gold,115,0,milk,6)
  dot(479,134,94,null,94,0,milk,3)
  path('M-9 66L71 50L66 59L209 53L180 61L365 53L203 75L226 65L-6 95M425 40L549 36L519 45L644 40L483 58L496 48Z',milk)
  path('M-4 266 C170 287 152 159 315 222 Q521 293 655 178 L645 340H-7Z',ink)
  path('M-7 276Q72 292 155 242Q197 225 227 235Q47 313 -7 294M195 282Q242 241 346 269C484 304 527 272 652 211Q546 312 412 308L255 271Z',teal)
  line('M-19 240 Q30 285 166 208 M90 310Q192 267 255 283T431 305M333 220Q519 290 655 178',milk,5)
  gull(141,47,110,-.23,ink);gull(242,37,79,.15,ink);gull(543,57,65,-.08,milk)
  const letters=[
    'M23 82L83 86L82 108L74 110L84 192L116 104L106 104L109 78L166 75L158 106L149 106L97 233L50 240L36 110L23 108Z',
    'M126 207L136 204L192 82L243 77L258 189L268 189L269 215L211 218L209 195L219 191L216 183L179 186L176 197L187 197L183 221L120 232ZM192 155L213 153L209 111Z',
    'M275 74L341 72L341 97L326 98L315 188L348 187L355 154L381 153L378 211L265 215L269 190L278 190L288 101L274 102Z',
    'M390 71L462 67Q511 65 498 118Q493 162 436 164L429 164L428 183L445 183L442 206L378 211L381 187L390 186L400 95L386 96ZM431 136Q468 135 463 103Q461 93 436 96Z',
    'M511 99Q524 51 584 68Q628 80 608 162Q599 211 548 209Q481 210 511 99ZM558 98Q545 110 543 140Q539 192 563 173Q574 154 574 114Q572 91 558 98Z'
  ]
  // Navy key line, red shadow, yellow edge and creamy cap.
  for(const [x,y,width,fill,edge] of [[-7,16,17,ink,milk],[-7,16,10,ink,ink],[-5,13,3,red,red],[0,0,9,gold,ink],[1,-5,1,milk,milk]]){
    at(x,y,1,0,()=>{for(const shape of letters)path(shape,fill,edge,width)})
  }
  line('M56 102L65 190M218 96L232 159M309 90L299 169M419 86L406 181M471 87Q492 97 474 129M587 94Q605 111 582 173',gold,5)
  dot(43,257,6,gold);dot(603,224,5,gold)
}


// Los lobos. Salt and night, two inks on warm plaster.
export function seaLion(b){
  const {r,path,line,dot,at,bg,box,rays,gull}=b
  const paper='#f4deb2',ink='#133343',ochre='#e68632'
  bg(paper)
  rays(356,157,134,430,38,3,15,ink,.05)
  dot(361,159,150,ochre,150,0,ink,5)
  dot(361,159,138,null,138,0,paper,3)
  for(let j=0;j<12;j++){
    const x=257+r()*70,y=114+r()*154
    box(x,y,121,2,paper)
  }
  gull(402,71,98,.25,ink); gull(338,97,52,-.31,ink)
  // Bull sea lion, lifting his head
  path('M-5 283Q54 221 139 204Q115 111 192 88Q213 77 247 93L285 84Q298 76 310 94L313 122L284 167L270 173Q269 260 404 284L530 332H-16Z',ink)
  path('M126 215Q156 201 150 165Q159 184 174 181L191 194L184 204L212 201L187 222L215 218L157 247L162 232L107 266L136 237L79 254Z',paper)
  path('M148 154Q150 98 193 100L180 106L208 104L182 114L161 134L151 145M190 118Q217 90 237 113L211 107L204 111L233 125ZM240 111L268 100L287 100L282 109L259 116Z',paper)
  path('M260 116Q279 100 297 113L306 121L294 143L271 150L252 141L238 144L217 136Z',paper)
  dot(211,119,9,ochre);dot(213,117,6,ink);dot(216,115,2,paper)
  path('M252 129L278 118L272 122L288 124L305 111L293 94L312 104L312 121L286 130L278 136L259 135Z',ink)
  line('M239 153Q265 163 277 157L289 145M236 163L255 169',paper,3)
  for(let j=0;j<16;j++){
    const v=j*1.9
    line('M'+(243+v)+' '+(126+(j%3)*4)+' Q'+(223+v)+' '+(135+j*.7)+' '+(100+v*2)+' '+(136+j*2.8),j%2?paper:ink,1.6)
    line('M'+(294+j*.6)+' '+(112+j)+' Q324 116 '+(338+j*1.3)+' '+(97+j*3),paper,2)
  }
  for(let j=0;j<19;j++)at(234+Math.sin(j)*13,183+j*4.4,.79+j*.026,-j*.03,()=>{
    path('M-2 1L25 8L58 24L16 10Z',paper)
  })
  // Foam against the rocks
  path('M249 338Q327 207 438 211Q476 169 553 191L579 163L610 189L651 168V345Z',ink)
  for(let j=0;j<17;j++)at(286+j*24,331-j*5+7*Math.sin(j*.82),.7+r()*.7,j*.031,()=>{
    path('M0 0L1 -38L11 -15L24 -50L16 -7L65 -49L35 -19L36 -4L72 -14L41 1L77 5L46 14L12 8Z',paper)
    dot(21,-52,4,paper)
    dot(37,-46,2,paper)
  })
  // Watchful gull
  at(502,158,.81,.07,()=>{
    line('M-29 -16L-20 37L-42 40M-4 -15L3 27H-7',ochre,7)
    path('M-43 6Q-80 0 -67 -59Q-65 -80 -80 -87L-103 -90Q-79 -111 -38 -88L-3 -51L103 -29L43 -17Q21 8 -43 6',paper,ink,6)
    path('M-76 -78L-109 -77L-101 -91L-76 -90Z',ochre,ink,4)
    dot(-60,-80,6,ink)
    path('M-41 -50Q-10 -70 49 -40L122 -20L6 -21L13 -17L-26 -24L-8 -31Z',ink)
    line('M-12 -46L44 -31M-18 -41L-5 -37',paper,3)
  })
}
