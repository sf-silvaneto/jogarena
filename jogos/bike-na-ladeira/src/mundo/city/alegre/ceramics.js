import * as T from 'three'
import {random} from '../../math.js'
import {brushes} from '../../paint/brushes.js'

// The vertical paintings belong on the exposed ends of the narrow
// houses, while the longer fired panels run down the steps. The artist
// market sells small framed prints of both alongside the wall paintings.
const navy='#0a2442',indigo='#152b5a',black='#151630',teal='#007480'
const white='#ffefce',gold='#ffb92e',coral='#f45438',mint='#7de7c9'

// A pelican's long beak leads down to the sardines and their foam trails.
function pelican(b){
  const {box,dot,path,line,gull,glint,grad,at,rays}=b
  box(-1,-1,386,643,grad(0,0,0,630,'#08577f','#3ccfbe','#146793'))
  rays(120,148,96,580,19,7,32,'#71dec75e',.24)
  dot(136,151,119,gold)
  dot(136,151,100,'#ff7728')
  line('M43 140 Q89 28 186 74',white,6)
  gull(249,37,89,.19,indigo)
  gull(311,74,64,-.14,navy)
  gull(309,31,33,.29,white)
  // Broad, dark wing. Small ochre barbules turn into crest feathers.
  path('M287 185 Q345 173 391 233 L403 505 Q255 617 109 460 Q175 466 206 425 L184 358 Q231 193 287 185Z',navy,black,10)
  path('M271 283 Q308 177 346 216 T398 327 L355 351 L334 287 L327 342 L303 309 L286 335Z','#244d7d')
  for(let k=0;k<5;k++){
    at(296+k*27,262+k*28,1.1,-.1*k,()=>{
      path('M0 4 Q51 54 35 136 Q4 91 0 4Z',k%2?'#387998':'#24588a',black,5)
      line('M9 35 Q31 83 29 106',mint,3.2)
    })
  }
  // Charcoal neck and white breast.
  path('M99 424 Q95 360 183 307 Q225 276 229 217 L143 174 Q127 152 151 120 Q173 76 228 78 Q271 78 286 143 Q314 244 195 352 Q170 386 256 383 Q343 411 390 466 L395 538 Q185 600 118 502Z',black,black,11)
  path('M205 177 Q247 244 176 285 Q49 349 80 444 Q103 539 215 516 Q280 502 359 480 Q242 443 249 352 Q169 390 157 362 Q147 338 206 311 Q284 263 269 141Z',white,black,8)
  path('M106 360 Q68 450 177 473 L155 448 L208 462 L185 429 L249 441 Q211 394 223 381 Q101 410 150 338 L205 300 Q118 328 106 360','#98cbcb')
  path('M193 475 Q261 449 332 482 Q252 526 152 511 L155 500Z','#559bb0')
  line('M228 282 Q165 336 145 374 M222 296 Q181 333 177 357','#508caa',3)
  // Yellow nape and ragged white head.
  path('M132 156 Q122 125 149 102 Q186 54 263 79 L244 91 Q290 78 320 141 L287 135 L313 173 L276 152 L283 195 L245 169 L232 207 L194 187 L149 193Z',white,black,8)
  path('M148 124 Q186 67 247 91 L224 102 L262 98 Q294 109 296 127 L254 118 L245 135 L214 105 Q161 98 148 124Z',gold)
  path('M140 136 Q185 100 222 130 Q252 160 219 182 Q175 201 141 156Z','#104565',black,7)
  path('M170 168 Q221 161 246 145 L224 172 L239 166 L225 192 L240 190 Q218 239 184 186Z',teal)
  // Soft beak pouch and diagonal orange blade.
  path('M139 147 L198 174 Q194 255 56 336 Q27 353 28 330Z','#dc4229',black,9)
  path('M150 181 L182 185 Q136 274 58 318 Q114 243 150 181Z','#f98428')
  line('M100 289 Q131 271 179 200','#f7bb38',5)
  path('M141 132 Q175 143 194 172 Q123 209 44 318 L27 348 Q8 348 15 319 L81 208Z',gold,black,8)
  path('M15 337 L31 298 Q103 177 142 144 L145 157 Q94 204 15 337',white)
  line('M40 314 Q119 181 181 168','#ce5532',4)
  line('M99 215 Q108 198 138 180',black,5)
  dot(187,142,20,black)
  dot(188,142,13,gold)
  dot(190,141,8,black)
  dot(193,137,3,white)
  // Swell and darting schools.
  path('M-6 411 Q128 571 271 510 Q351 468 399 382 L398 650 L-9 651Z','#42d5c7',navy,8)
  path('M-6 474 Q111 592 261 532 Q357 493 396 431 L398 650 L-9 651Z',teal,white,6)
  path('M-5 552 Q200 628 391 478 L395 650 H-4Z',navy,mint,7)
  for(const [x,y,s,a] of [[66,521,.91,.42],[176,550,.66,-.15],[223,589,1.28,-.34],[322,518,.85,-.49],[90,609,.77,.2]]){
    at(x,y,s,a,()=>{
      path('M49 0 Q17 -26 -32 -3 L-55 -15 L-51 0 L-55 16 L-31 5 Q11 25 49 0Z',white,black,4)
      path('M43 -1 Q16 -18 -31 0 Q-5 6 43 -1Z',gold)
      dot(27,-3,4,black)
      line('M15 -9 Q12 0 17 9',teal,3)
    })
  }
  for(const [x,y,s] of [[46,66,10],[34,403,19],[333,181,12],[368,568,19],[136,613,10]])glint(x,y,s,white)
}

// The printmaker and a copper plate. The offset red contours evoke
// two impressions from slightly different woodcuts.
function printer(b){
  const {box,dot,path,line,glint,grad,at,rays}=b
  const red='#da342d',ochre='#e88d2a',ink='#321839',blue='#246378'
  box(-1,-1,386,643,grad(0,0,10,620,'#e85331','#f6b938','#d6512c'))
  rays(217,188,64,585,23,5,36,'#f8dc6f',-.3)
  dot(197,222,163,red,163,0,ink,9)
  dot(200,219,144,'#f9d47a')
  // Hair, scarf, blouse.
  path('M-11 404 Q90 344 114 269 Q-2 230 46 122 Q81 43 209 89 Q366 53 368 187 L351 286 Q410 365 353 462 L286 559 L64 538Z',ink)
  path('M53 110 Q106 32 208 87 Q320 62 368 159 Q312 126 200 123 Q141 129 53 110Z',red,ink,8)
  path('M46 127 Q87 109 147 121 Q74 117 72 206 Q43 177 46 127',blue)
  for(let i=0;i<5;i++)line('M'+(98+13*i)+' 102 Q128 '+(78-i*8)+' 205 103','#ff9961',4)
  path('M90 166 L179 106 Q227 105 281 172 L305 256 L291 348 L369 408 L268 523 L163 425 L195 345 Q146 360 113 328 L64 255 L81 244Z',ochre,ink,9)
  path('M81 174 Q104 119 195 117 Q247 134 266 218 Q268 272 237 298 Q221 333 180 340 Q125 353 106 309Z','#ffd69a',ink,6)
  path('M207 138 Q255 162 258 222 Q263 277 210 313 L233 273 L215 249 L229 223Z','#e98662')
  path('M295 219 Q239 207 200 79 Q344 62 355 188 L351 281 L331 269 L315 314 L295 290 L282 241Z',ink)
  // The cheek, squinting eyes, and chiselled shadows.
  path('M79 212 Q111 172 147 196 L130 200 Q110 199 82 224Z',ink)
  path('M166 183 Q212 141 240 174 Q209 160 171 194Z',ink)
  path('M97 221 Q116 207 144 216 Q116 242 97 221Z',white,ink,4)
  path('M171 208 Q195 178 229 196 Q203 217 171 208Z',white,ink,4)
  for(const [u,v] of [[114,220],[190,201]]){
    dot(u,v,9,ink)
    dot(u-3,v-4,3,white)
  }
  path('M151 209 Q143 238 119 256 Q121 264 156 266 L163 246Z','#e99258')
  line('M150 210 Q146 237 125 256 Q125 264 157 264',ink,5)
  path('M130 285 Q148 275 160 280 Q178 268 204 270 Q176 316 130 285',red,ink,5)
  line('M136 286 Q163 291 191 276',ink,3)
  dot(218,230,17,red,10,-.24)
  path('M268 216 Q325 171 315 234 Q307 264 280 270 L277 247',ochre,ink,7)
  line('M288 227 Q307 206 296 235 L285 245',ink,4)
  dot(302,259,9,white)
  dot(309,290,20,gold,23,0,ink,5)
  dot(308,286,10,red)
  // Loose dark curls.
  for(let i=0;i<5;i++){
    at(308+17*i,132+i*53,1.1-.07*i,i*.1-.32,()=>{
      line('M-22 -44 Q42 -12 26 31 T-3 23 Q17 34 9 8',blue,8)
      line('M-12 -44 Q39 -20 36 14',coral,3)
    })
  }
  path('M-3 441 Q123 333 189 373 L257 427 L310 360 Q388 383 399 447 V656 H-8Z',blue,ink,10)
  path('M178 369 L243 415 L210 458 L277 424 L240 477 L184 450Z',red,ink,8)
  path('M301 359 L255 427 L304 501 L371 419Z','#0c364f',ink,8)
  for(let i=0;i<6;i++)line('M'+(287+6*i)+' 415 l25 43',mint,2.5)
  // Copper plate held at an oblique angle, its incisions in cream.
  at(125,501,1,-.27,()=>{
    box(-110,-128,205,271,ink)
    box(-98,-117,180,247,'#b54123')
    box(-91,-110,167,230,red)
    dot(-7,-18,73,gold,74,0,ink,7)
    path('M-77 56 Q-66 -11 -15 8 Q22 -35 68 -46 L54 83 L-79 106Z',blue,white,5)
    path('M-61 51 L-35 -8 L31 -41 L-8 27 L47 25 L4 43 L33 55 L-20 63Z',ink,white,4)
    line('M-80 86 Q-26 56 50 81 M-71 105 Q-31 69 57 104',white,5)
    glint(-37,-46,16,white)
  })
  path('M-8 467 Q30 441 62 455 Q60 472 22 481 L37 496 L58 516 L54 536 L19 550 L-6 593Z','#eaa666',ink,6)
  path('M332 537 Q302 438 259 437 L221 411 Q186 425 211 444 L232 459 L183 491 Q173 525 230 558 L264 602 L333 556Z','#ffcd8a',ink,8)
  path('M376 376 L274 486 L249 466 L354 353 L391 338Z',gold,ink,6)
  line('M205 487 Q250 505 251 519 M202 510 Q240 517 237 542 M213 455 L244 472',ink,5)
  path('M272 606 L352 528 L395 591 V653 H270Z',blue,ink,9)
  glint(297,39,17,white);glint(49,252,10,white)
  glint(161,38,8,white);glint(32,300,20,white)
}

function peacock(b){
  const {path,line,at,dot,box,glint}=b
  box(-1,-1,770,324,'#efb436')
  for(let i=0;i<14;i++){
    at(i*59,13,1,i*.081,()=>path('M0 -10 L32 16 L-5 58 L-39 19Z','#e99330'))
    at(i*67,322,1,i*.07,()=>path('M0 -8 Q-48 -42 -46 -92 Q-10 -82 0 -8','#fbdb68'))
  }
  function plume(x,y,s,a,i){
    at(x,y,s,a,()=>{
      path('M-11 244 Q17 161 -20 93 Q-69 -4 4 -46 Q82 -13 27 74 Q-3 114 -11 244Z',i%2?'#11657e':'#119284',navy,7)
      line('M-12 218 Q32 123 -3 53',white,4)
      dot(1,11,31,white,43,.08,navy,3.5)
      dot(1,13,24,coral,33)
      dot(4,19,19,navy,24)
      dot(0,21,8,mint)
      for(let j=0;j<3;j++)line('M-15 '+(52+j*15)+' l17 16 l17 -25',mint,3)
    })
  }
  for(const [i,f] of [[638,291,1.23,1.569],[684,185,1.31,1.38],[632,72,1.26,1.12],
    [496,42,1.19,.871],[368,42,1,.65],[264,87,1.1,.43],[575,232,1.05,1.53],
    [530,121,1.2,1.034],[426,106,1,.92],[389,210,1,1.26],[308,152,1.03,.541]].entries())plume(...f,i)
  path('M155 75 C235 154 73 152 148 201 Q233 178 339 223 L479 286 Q385 305 271 297 C172 350 47 234 114 149 Q147 111 105 105Z','#246a9b',navy,10)
  path('M152 103 Q89 202 195 225 Q101 187 142 138 Q157 115 152 103',mint)
  path('M210 219 Q279 189 422 271 L270 267 L223 288 L197 258Z',teal,navy,7)
  for(let i=0;i<4;i++)line('M'+(223+i*29)+' 232 l13 16 l14 -15',white,4)
  path('M116 83 L37 118 L65 88 L70 81 L92 66Z',white,navy,6)
  path('M78 80 Q130 28 175 78 L175 131 L152 116 L130 123 Q122 88 78 80Z','#145d8e',navy,8)
  path('M89 74 Q126 47 148 88 Q115 99 89 74Z',white)
  dot(117,76,11,navy);dot(115,74,3,white)
  for(const [x,y] of [[102,31],[144,22],[193,32],[217,54]]){
    line('M152 75 L'+x+' '+y,navy,4)
    dot(x,y,9,coral,9,0,navy,4)
  }
  glint(60,201,17,white);glint(53,53,11,white);glint(213,112,12,navy);glint(715,50,14,white)
}

function boats(b){
  const {path,line,at,dot,rays,box,glint,gull,grad}=b
  box(-2,-2,772,325,grad(0,0,0,320,'#d43c28','#e6712e','#faba2d'))
  rays(470,111,74,662,29,5,39,'#ffce4a',-.1)
  dot(470,111,94,white)
  dot(470,111,73,'#ffe265')
  path('M-10 202 Q81 145 222 204 Q358 266 565 172 Q682 104 783 167 V337 H-10Z',teal,navy,9)
  for(const [x,y,a,s,c] of [[552,160,.056,.73,white],[54,178,-.16,.92,white],[341,218,-.12,1.14,coral]]){
    at(x,y,s,a,()=>{
      path('M-81 -42 L-51 -42 L-57 -81 L35 -77 L47 -29Z',white,navy,6)
      path('M-61 -78 L-61 -89 L42 -89 L39 -75Z',navy)
      box(-45,-69,18,23,navy);box(-19,-69,23,23,navy)
      path('M13 -69 L29 -69 L34 -46 H13Z',navy)
      line('M-14 -84 V-153 M-43 -122 H9 M56 -27 L95 -77 M92 -20 L66 -76',navy,6)
      path('M-15 -156 L-69 -136 L-14 -121Z',coral,navy,4)
      path('M-143 -56 L-51 -42 L132 -37 L99 21 L-88 39Z',c,navy,9)
      path('M-121 -20 Q-10 -5 111 -18 L101 -2 L-99 22Z',navy)
      dot(-95,-29,7,navy);dot(95,-18,15,navy);dot(95,-18,7,gold)
    })
  }
  path('M-20 213 Q71 156 197 243 T444 246 Q541 186 631 211 Q694 231 778 165 V330 H-12Z','#057594',white,10)
  path('M-9 261 Q123 211 220 286 T471 266 Q543 203 659 246 Q735 242 783 212 V339 H-8Z',navy,mint,8)
  path('M467 315 Q591 243 691 274 Q707 246 782 263 L778 331 H462Z','#256797')
  for(const [x,y,s] of [[59,246,10],[123,249,18],[167,274,7],[543,277,12],[642,254,9],[694,285,15]])glint(x,y,s,white)
  gull(710,54,79,.23,navy);gull(641,31,55,.09,navy);gull(199,89,98,-.23,white)
}

function windRose(b){
  const {at,path,line,box,dot,rays}=b
  box(-1,-1,386,386,navy)
  rays(192,192,100,301,32,3,24,'#0e6179',0)
  dot(192,192,168,mint,168,0,white,6)
  dot(192,192,151,teal,151,0,navy,7)
  for(let i=0;i<16;i++){
    at(192,192,i%2?.66:1,i*Math.PI/8,()=>{
      path('M0 -180 L24 -39 L0 -9 L-24 -39Z',i%4?gold:coral,navy,7)
      path('M0 -159 L0 -15 L19 -39Z',white)
    })
  }
  dot(192,192,43,gold,43,0,navy,8)
  dot(192,192,27,coral)
  line('M170 191 Q192 163 210 191',white,5)
}

function passage(b){
  const {path,line,dot,rays,at,box,glint,gull}=b
  box(-1,-1,771,386,navy)
  rays(361,201,64,571,22,6,37,'#182a63',-.3)
  dot(372,159,128,white)
  dot(382,149,102,'#f5b440')
  dot(404,134,83,'#e56339')
  for(const [x,y,s] of [[45,42,18],[92,156,37],[179,60,13],[124,80,11],[516,34,15],[671,74,20],[735,118,9],[601,123,32]])glint(x,y,s,white)
  gull(325,101,91,-.24,navy);gull(424,64,51,.24,navy)
  path('M-8 201 Q94 231 254 187 T558 188 Q668 242 790 197 V385 H-8Z',teal,white,7)
  path('M-10 263 Q130 213 269 273 Q349 328 531 253 Q632 193 786 260 V387 H-10Z','#1a7197',mint,8)
  path('M-12 307 Q32 310 73 290 Q155 256 214 311 Q281 359 419 329 Q649 259 780 327 V398 H-11Z','#1b3d6b',white,9)
  for(const [x,y,s,c] of [[147,287,1.18,coral],[657,282,.94,gold],[53,335,.83,mint],[744,359,.92,coral],[487,356,.62,gold],[275,366,.52,mint]]){
    at(x,y,s,-.15,()=>{
      path('M40 0 Q24 -28 -24 -2 L-43 -18 L-43 17 L-24 4 Q18 31 40 0Z',c,navy,4)
      dot(21,-1,4,navy)
      line('M10 -8 Q8 -4 11 9',white,3)
    })
  }
  // The letters cast a solid red block shadow rather than a soft glow.
  const c=b.c
  c.font='italic 900 141px serif';c.textAlign='center'
  c.lineWidth=16;c.lineJoin='round';c.strokeStyle=navy
  c.strokeText('GÁLVEZ',383,277,586)
  c.fillStyle=coral;c.fillText('GÁLVEZ',383,277,586)
  c.fillStyle=white;c.fillText('GÁLVEZ',377,266,586)
  c.font='italic 900 38px serif'
  c.lineWidth=9;c.strokeText('P A S A J E',390,142,215)
  c.fillText('P A S A J E',390,142,215)
}

function sign(b,i){
  const names=['TALLER','GRABADOS','LIBROS','MOSAICOS']
  const c=b.c,colors=[coral,white,gold,mint]
  b.box(0,0,384,96,navy)
  b.box(5,5,374,86,colors[i]);b.box(9,9,366,78,i?'#13363f':'#501f29')
  c.textAlign='center';c.font='900 53px serif';c.fillStyle=i?colors[i]:white
  c.fillText(names[i],192,66,282)
  for(const x of [29,355])b.glint(x,47,12,colors[i])
}

// Grouted tesserae on an irregular grid. A shadow on one edge and a
// sharp light catching another let the grout survive the mip chain.
function tesserae(g,w,h,s,r){
  const nx=Math.ceil(w/s)+1,ny=Math.ceil(h/s)+1
  s=w/(nx-1)
  const row=j=>Array.from({length:nx+1},(_,i)=>[s*(i-.5+r()*.36),s*(j-.4+r()*.32+.14*Math.sin(i*.73))])
  let prior=row(0)
  for(let j=0;j<=ny;j++){
    const next=row(j+1)
    for(let i=0;i<nx;i++){
      g.beginPath();g.moveTo(...prior[i]);g.lineTo(...prior[i+1]);g.lineTo(...next[i+1]);g.lineTo(...next[i]);g.closePath()
      const a=r()
      g.fillStyle=a>.54?'rgba(252,245,235,'+(.055+r()*.118)+')':'rgba(5,7,53,'+(.065+r()*.142)+')'
      g.fill();g.strokeStyle='#19273a95';g.lineWidth=1.37;g.stroke()
      g.beginPath();g.moveTo(prior[i][0]+1,prior[i][1]+2);g.lineTo(prior[i+1][0]-1,prior[i+1][1]+2)
      g.lineWidth=1.1;g.strokeStyle='#fff0bb90';g.stroke()
    }
    prior=next
  }
  g.globalAlpha=1
}

export function kiln(){
  const W=1536,H=1024
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const g=canvas.getContext('2d',{alpha:false})
  const sheets={}
  function draw(id,x,y,w,h,fn,tile=0){
    const rng=random(y*771+x+15152)
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
    fn(brushes(g,rng))
    if(tile)tesserae(g,w,h,tile,rng)
    for(let n=0;n<w*h*.017;n++){
      g.fillStyle=rng()<.39?'#20172443':'#fff3c632'
      g.fillRect(rng()*w,rng()*h,1+rng()**5*3.5,1+rng()**3*1.5)
    }
    g.restore()
    sheets[id]=[(x+3)/W,1-(y+h-3)/H,(w-6)/W,(h-6)/H]
  }
  draw('pelican',0,0,384,640,pelican)
  draw('printer',384,0,384,640,printer)
  draw('peacock',768,0,768,320,peacock,15)
  draw('boats',768,320,768,320,boats,17)
  draw('rose',0,640,384,384,windRose,16)
  for(let i=0;i<4;i++)draw('sign'+i,384,640+i*96,384,96,b=>sign(b,i))
  draw('passage',768,640,768,384,passage,24)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
  const uv=(id,l=0,b=0,r=1,t=1)=>{
    const [x,y,w,h]=sheets[id]
    return [x+w*l,y+h*b,x+w*r,y+h*b,x+w*r,y+h*t,x+w*l,y+h*t]
  }
  return {material,uv}
}
