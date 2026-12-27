// Los días de pesca. Rust and blue, crosshatched like a block print.
export function sailor(b){
  const {r,path,line,dot,at,bg,box,gull}=b
  const ink='#082831',sky='#83d9ce',snow='#f6e9c7',rust='#b82927',red='#f85930',sand='#ec9b5f',shade='#8b3132',sea='#317e81'
  bg(sky)
  dot(195,166,146,snow)
  dot(195,166,134,null,134,0,sand,3)
  dot(195,166,125,null,125,0,sand,1)
  path('M-6 72L115 66L95 75L198 72L138 78L3 81M382 22L478 26L470 22L573 22L604 20L541 29L345 30M439 126L591 124L621 113L643 117L643 130L442 131',snow)
  // Port cranes, rigging and swells
  for(const [x,y,s] of [[95,153,1],[26,169,.55],[533,114,1.13],[462,172,.65]]){
    at(x,y,s,0,()=>{
      path('M-18 90L-22 56L-11 36L-29 32L-12 14L0 3L13 16L100 -40L99 -25L29 23L13 25L28 95H20L6 36L-6 41L-12 53L-11 92Z',sea)
      box(-14,20,38,13,ink)
      line('M65 14L65 -18L95 -35L0 -4L-29 30M-18 96V62L16 60L-13 40L12 34M92 -23L92 47L97 48L95 42',ink,2)
    })
  }
  path('M-8 238Q87 242 129 226Q172 202 216 224L280 225L395 203L645 202L643 343H-8Z',sea)
  path('M-4 289L91 291L55 284L165 281L204 313L66 308L75 303L-8 302M441 227L552 226L538 232L640 225L650 232L443 239',snow)
  gull(134,109,96,-.12,ink); gull(42,47,60,.27,snow); gull(507,75,79,-.18,ink)
  // Coat and hair.
  path('M120 329Q149 243 212 253Q192 198 228 129L409 37Q468 66 449 139L468 129L451 169L461 168Q448 225 492 251L532 251L501 264Q560 258 584 326Z',ink)
  path('M417 175Q455 192 449 228L440 212Q449 245 479 256L451 254Q480 284 527 278L542 296L470 274L409 229Z',sea)
  path('M131 323L177 297L170 285L226 247L303 331M408 326L459 264L533 290L546 322Z',sand,ink,7)
  line('M441 321L480 279L513 315M159 318L218 288L235 324',rust,13)
  // Weather-beaten face
  path('M244 56L373 68L418 152Q441 116 452 152L427 198L399 205L380 260L254 236L220 187L212 141L226 86Z',shade,ink,8)
  path('M229 97L362 76L387 115L370 134L379 146L357 190L307 195L269 182L226 202L223 157L213 148Z',sand)
  path('M238 116L232 100L326 89L322 99L351 112L300 102L266 116L282 128L253 146L231 139Z',red)
  path('M208 145L216 122L251 126L253 137L228 141L226 159M279 132L299 115L373 116L356 124L374 131L353 153L309 161Z',shade)
  path('M217 142Q232 120 255 142L240 152L225 150ZM289 141L313 126L350 131L336 141L314 147Z',snow,ink,3)
  dot(228,141,10,ink);dot(311,136,11,ink);dot(230,140,2,snow);dot(309,133,3,snow)
  path('M210 135Q211 106 242 114L253 128L234 126ZM275 134Q292 97 349 110L369 117L345 118L358 123L333 121L320 125L304 119Z',ink)
  line('M290 118L305 111L340 114M221 117L241 121',sea,3)
  line('M306 154L324 151L347 141L360 147M346 138L370 134M342 148L361 151M218 156L229 157M279 110L295 102',ink,2.7)
  path('M258 121L243 148L222 167L223 186L240 197L274 189L302 197L296 172L279 169ZM315 171L364 158L332 192L322 182Z',red)
  path('M258 123L249 154L228 172L242 180L268 169Z',sand)
  path('M250 135L244 150L220 169L219 183L235 194L252 192L228 180L231 167ZM260 189L282 176L294 185L283 184L271 191ZM290 161L310 172L326 200L312 185Z',ink)
  path('M413 165Q453 114 436 169L429 154L419 182L401 192Z',sand)
  dot(413,204,11,null,13,0,snow,4)
  for(let j=0;j<8;j++)line('M'+(352+j*5)+' 179l10 -21',shade,2)
  // Beard and moustache
  path('M231 182Q198 185 216 245L233 254L228 281L246 276L248 306L274 290L284 322L313 306L355 334L421 278L412 262L453 273Q414 217 412 121L388 140Q391 197 368 194L373 211L332 192L309 206L263 194Z',ink)
  path('M249 234Q269 219 310 230L283 250L266 244L257 252L255 239Z',red)
  path('M267 218Q274 245 312 215L322 205Q286 223 267 218',snow)
  path('M243 193Q203 191 188 234L206 226L210 236L235 220L232 232L257 204Q252 237 340 212L364 199L331 201L352 187Q315 200 295 191L274 194Z',snow,ink,4)
  path('M205 221L227 203L248 198L230 207L225 205ZM267 204L301 199L297 203L326 203L296 215L281 208L271 210',sea)
  path('M245 261L283 280L275 260L307 299L344 278L335 303L380 271L368 293L405 262L388 223L420 242L403 190L396 217L382 209L371 232L365 211L344 252L345 240L314 261L307 243L328 232L293 246L302 265L263 257Z',sea)
  for(let i=0;i<25;i++){
    const x=226+r()*168,y=229+Math.sin((x-222)/173*Math.PI)*r()*61
    path('M'+x+' '+y+' l'+(14-(x-228)*.17)+' '+(10+r()*19)+' l3 -12Z',r()>.6?snow:ink)
  }
  // Wool watch cap
  path('M201 83Q203 12 266 3Q382 -49 435 52L428 79Z',rust,ink,7)
  path('M217 59L235 23L298 5L274 18L384 8L378 24L409 44Z',red)
  path('M204 113Q188 114 190 77L195 64Q322 6 429 47Q451 58 455 114L437 129Q339 71 204 113Z',red,ink,8)
  for(let i=0;i<24;i++){
    const x=i*10+202,y=42+.002*(x-316)**2
    path('M'+x+' '+y+' l1 39l-6 -6Z',i>16?ink:rust)
  }
  line('M206 73Q314 23 422 56',sand,3)
  path('M247 58L294 48L301 84L254 89Z',ink)
  line('M271 55L275 80M262 65L284 61M260 72L275 80L287 66',snow,3)
}

// Eight arms wrestling a storm.
export function octopus(b){
  const {r,path,line,dot,at,bg,grad,box}=b
  const ink='#131930',violet='#613163',red='#e8323d',coral='#ff7557',sun='#febf47',cream='#fff5bd',sky='#40bcca'
  bg(grad(0,0,0,270,'#291c4c',violet,'#d35a62',sun))
  dot(425,149,135,cream)
  dot(425,149,125,null,125,0,sun)
  for(let j=0;j<85;j++)box(r()*640,r()*180,r()*3+1,2,cream)
  path('M-4 267L87 201L346 248L539 207L650 249V330H-5Z',sky)
  const limb=(d,w)=>{
    line(d,ink,w+8)
    line(d,red,w)
    line(d,coral,w*.51)
    line(d,red,w*.25)
  }
  limb('M143 192Q1 103 36 43Q63 7 78 43Q93 66 67 70',20)
  limb('M190 209C247 97 288 255 340 138Q360 93 324 96Q292 98 316 119',18)
  limb('M258 274Q609 275 601 116Q592 75 559 98Q539 131 567 139',25)
  at(432,218,.96,.24,()=>{
    path('M-145 -51Q-42 -18 143 -48L188 -63L141 -16L128 -13L102 26H-97L-126 7Z',ink)
    path('M-133 -40 Q-27 -13 148 -40L137 -29 Q37 -2 -129 -25Z',sun)
    for(let j=0;j<12;j++)dot(-107+20*j,-10+Math.sin(j*.25)*5,4,cream)
    line('M-158 -70L-116 -29M-53 -32L-56 -123 M22 -35L23 -198M3 -188L23 -187L9 -183',ink,6)
    line('M-161 -67L-55 -92L23 -169L155 -51M-107 -120L-123 -35M-18 -167L-44 -36M52 -166L94 -35',ink,2)
    for(const [x,y,s] of [[-58,-113,.64],[22,-178,.97]])at(x,y,s,0,()=>{
      path('M-32 4H43Q17 19 42 57Q18 46 -38 58Q-57 25 -32 4M-50 70L52 65Q34 88 60 130L-54 127Q-76 89 -50 70Z',cream,ink,5)
      path('M-34 14L-26 49L33 51L-38 58ZM-50 83L-37 116L38 126L-51 125Z',sun)
      line('M-43 3H55M-56 67L59 62',ink,7)
    })
    path('M22 -202Q41 -211 82 -194L55 -195L66 -184L23 -190Z',red,ink)
    path('M65 -140L127 -55L82 -56Q93 -103 65 -140Z',ink)
  })
  path('M153 215Q51 184 87 78C115 10 234 3 260 84Q285 134 235 173L241 214Z',grad(142,40,191,189,coral,red,'#9f2045'),ink,8)
  path('M99 127Q107 10 209 49L227 64L197 55L208 67Q144 49 99 127',sun)
  for(let i=0;i<24;i++){
    const s=2+r()*4
    dot(142+r()*90,67+r()*52,s,coral)
  }
  limb('M182 211C184 281 125 305 70 265Q29 243 13 288',37)
  limb('M208 191C269 142 305 177 298 216Q273 289 397 262Q460 246 465 273',31)
  limb('M137 184Q52 143 38 200Q32 232 55 231',18)
  limb('M172 196Q133 270 225 279Q246 278 250 255',20)
  limb('M217 211C254 174 365 214 365 161Q367 126 340 154',19)
  path('M131 159Q171 189 221 148L239 176Q191 194 214 213L188 204L178 202L166 192L148 192Z',red)
  for(let j=0;j<8;j++){
    dot(287+j*18,262+14*Math.sin(j*.57),7,cream,6,0,ink,2)
    dot(57+j*15,268+21*Math.sin(j*.38),8,cream,7,0,ink,2)
  }
  for(const [x,y] of [[148,144],[224,135]]){
    dot(x,y,31,cream,33,0,ink,7)
    dot(x+9,y+5,20,sky,20,0,ink,4)
    dot(x+15,y+5,14,ink)
    dot(x+10,y-2,5,cream)
  }
  line('M175 178Q196 201 210 175',ink,6)
  for(let i=0;i<10;i++)at(i*74-20,317-Math.sin(i*2)*28,.96,-.12,()=>{
    path('M-70 3 Q-12 12 6 -25Q18 -43 52 -34Q34 -15 51 -9Q61 -3 90 -7V90H-70Z',ink)
    path('M-45 5 Q-1 3 8 -25Q25 -52 54 -35L39 -27L32 -10L25 -22Q14 9 -45 5Z',sky)
    line('M-5 18L24 1L40 14L56 17',cream,3)
    dot(5,-39,4,cream)
  })
}


// Dos cables. The old wooden cabin climbs past a leaning skyline.
export function ascensor(b){
  const {r,path,line,dot,at,bg,grad,box,gull}=b
  const ink='#123250',red='#e03537',sun='#ffd455',brick='#bb3742',lime='#89be60',cream='#ffeec4',blue='#2497ca'
  bg(grad(0,0,0,230,blue,'#6fd5d7',cream))
  dot(346,81,62,sun,62,0,cream,4)
  path('M-10 32Q58 28 91 22L69 37Q114 36 188 30L159 38L252 44L111 58L128 48L-5 57M284 68L450 48L430 58L624 44L428 70L444 62L309 68',cream)
  gull(277,58,73,-.21,ink);gull(326,98,43,.17,ink);gull(203,30,45,-.05,cream)
  function hillside(x,y,theta,scale,color){
    at(x,y,scale,theta,()=>{
      path('M-49 193V1L25 -8L49 3V193Z',color,ink,4)
      path('M25 -8L49 3V192H28Z','#22224476')
      for(let i=0;i<13;i++)box(-44+i*5,5,1,150,'#30224357')
      path('M-54 -2L26 -17L53 1V6L24 -6L-54 9Z',cream,ink,4)
      for(let j=0;j<3;j++)for(const u of [-36,-5]){
        const d=11+j*43
        box(u-2,d-2,24,34,cream)
        box(u,d,20,30,ink)
        box(u+3,d+2,6,12,blue)
        box(u+11,d+2,6,12,j%2?sun:blue)
        box(u+11,d+17,6,10,cream)
      }
    })
  }
  const paints=[lime,brick,sun,'#46baac','#e75c6b',blue,cream]
  for(let i=0;i<10;i++)hillside(60+i*62,157+i*6-178*Math.pow(i/9,2)+r()*58,r()*.2-.1,.65,paints[i%7])
  hillside(94,104,-.06,1.1,sun)
  hillside(177,157,.09,.95,red)
  hillside(33,192,-.15,1.33,blue)
  hillside(535,128,.1,1.1,lime)
  hillside(639,51,-.05,1.3,red)
  hillside(485,226,.12,1.3,brick)
  hillside(607,214,-.14,1.6,blue)
  // Cables on crooked poles
  line('M-3 101 Q120 186 174 68Q380 178 505 36Q609 109 656 102 M-6 122Q104 155 175 96Q405 157 505 57Q564 142 644 135',ink,3)
  line('M173 54L199 329M507 24L487 266M147 71L197 66M491 34L524 38',ink,6)
  path('M82 327L380 123H431L294 327Z',ink)
  for(let i=0;i<10;i++){
    const t=i*i/100
    line('M'+(382-298*t)+' '+(125+201*t)+'h'+(58+153*t),brick,2+i*1.7)
  }
  line('M109 327L399 119M258 323L420 123',cream,7)
  line('M133 331L406 128M241 329L409 142',ink,3)
  // Near car
  path('M145 250L292 136L427 150L291 286L155 294Z',ink)
  path('M133 134L297 65L425 84L421 161L290 252L137 262Z',red,ink,7)
  path('M286 128L427 82L422 163L290 258Z',brick,ink,6)
  path('M131 122L297 55L435 76L286 137L123 143Z',sun,ink,5)
  path('M132 139L284 136L286 223L137 225Z',cream,ink,4)
  for(let j=0;j<3;j++){
    const x=141+46*j,y=149-j*2,X=305+40*j,Y=142-j*14
    box(x,y,40,65,ink)
    path('M'+x+' '+y+'m4 4h30v27l-9 -3l-21 7Z',blue)
    line('M'+(x+7)+' '+(y+25)+'L'+(x+21)+' '+(y+8),cream,3)
    path('M'+X+' '+Y+'l30 -10v49l-30 16Z',ink,cream,4)
    dot(x+22,y+31,12,ink)
    dot(x+19,y+43,17,ink,8)
  }
  line('M151 238L273 234M145 127L280 119L373 79',cream,4)
  dot(218,247,14,sun,14,0,ink,4)
  dot(220,245,9,cream)
  line('M164 250L176 249M246 247L263 246',ink,5)
  line('M135 265L298 260L419 171M164 285L274 279',ink,9)
  line('M134 262L298 257L419 168M164 282L274 276',cream,3)
  for(let j=0;j<9;j++)dot(297+j*16,256-j*11,3,sun)
}


// Picaflor
export function hummingbird(b){
  const {r,path,line,dot,at,bg,grad,glint}=b
  const ink='#15132b',jade='#52f2cc',green='#1b947e',purple='#7541a8',fuchsia='#ec1e75',pink='#ff6593',sun='#ffac28',cream='#fff7be'
  bg(grad(0,80,640,180,'#13253c',ink,'#251437'))
  for(let j=0;j<48;j++){
    const x=r()*640,y=r()*320,s=r()**2*16+1
    dot(x,y,s,grad(x-s,y-s,x+s,y+s,'#87ff9410','#16cfeb44'))
    if(!(j%3))glint(x,y,s*.75,j%2?pink:sun)
  }
  // Bellflowers and bracts.
  for(let j=0;j<7;j++)at((j%2?660:535)-j*9,330,.92+j%2*.34,-1.1+j*.35,()=>{
    path('M0 0Q-73 -109 0 -231Q58 -97 0 0',green,ink,3)
    path('M0 -22Q-52 -109 0 -231L-18 -127L-1 -151L-10 -98L5 -113Z',jade)
    line('M-1 -31L6 -159L13 -186M6 -126L24 -151M5 -103L19 -126M2 -78L20 -100',ink,3)
  })
  line('M649 13Q580 -6 532 99M661 32Q628 24 606 69',jade,7)
  const flower=(x,y,s,theta)=>at(x,y,s,theta,()=>{
    path('M0 0Q39 -1 45 64Q44 92 83 118Q63 109 48 139L21 127Q6 146 -21 151Q-36 134 -63 128L-83 138Q-42 100 -36 59Q-31 6 0 0',grad(0,0,0,128,'#571765',fuchsia,pink),ink,6)
    path('M0 12Q6 85 -24 117Q-54 121 -61 110L-25 89L-36 83L-19 53L-30 79L-33 61ZM7 17Q31 36 26 80L58 110L20 106L3 88L11 63L-3 71Z',fuchsia)
    path('M-79 133Q-29 70 77 115Q57 117 48 139L14 124L-19 149L-56 123Z',ink)
    path('M-26 114Q-4 92 39 113L21 117L43 152Q18 169 -10 156L-6 123L-32 146L-49 137Z',fuchsia)
    path('M0 4L-30 37L-4 30L8 39L13 25L36 26L12 -8Z',jade)
    line('M-20 55L-10 40M-67 115L-41 96L-33 78M25 44L37 70M-17 123L-28 144M33 111L43 125',cream,4)
    for(let i=0;i<5;i++){
      const u=-37+18*i,v=170+16*Math.sin(i*.75)
      line('M0 118L'+u+' '+v,sun,3)
      dot(u,v,5,sun,8,i*.3)
    }
  })
  flower(611,64,.53,-.25); flower(537,68,.97,1.15)
  // Long shears of the tail
  path('M202 191L-4 247Q56 253 145 230L4 311Q110 297 215 221Z',purple,ink,4)
  path('M193 198L0 282L79 275L-2 321Q149 283 228 204Z',jade,ink,5)
  path('M180 211L16 278L104 262L76 281L171 232Z',green)
  // Two wings in motion
  for(let j=0;j<10;j++)at(243,159,1.04,.03+j*.061,()=>{
    const t=-181+j*4
    path('M0 0 Q-39 -49 -17 '+t+' Q36 -113 18 -43 L54 0Z',j<5?jade:green,ink,3)
  })
  path('M176 191Q186 148 261 130C293 109 277 58 346 66Q385 69 382 105Q397 146 340 204Q313 238 259 237L265 258L234 233L167 240Z',grad(288,92,318,221,green,jade,cream),ink,7)
  path('M298 108Q313 52 378 83L354 95L368 102L351 123L375 128L341 140L317 125L292 146Z',ink)
  dot(345,95,13,cream);dot(347,95,10,ink);dot(350,92,4,cream)
  path('M367 102L440 124L380 114Z',cream,ink,4)
  path('M359 125L381 116L374 154L355 147L364 159L338 186L339 170L313 190L318 154L303 152Z',fuchsia,ink,4)
  path('M321 149L345 139L339 153L364 133L350 158L324 168Z',pink)
  path('M229 167L246 181L232 197L261 186L248 205L272 197L264 215L205 219Z',green)
  line('M252 232L241 255L218 264M241 255L223 254M241 255L224 272',ink,4)
  for(let j=0;j<10;j++)at(243,168,1,-.38-j*.13,()=>{
    const t=-194-42*Math.sin(j*.44)
    path('M-33 3 Q-37 -59 -17 '+t+' Q24 -147 13 -61 L47 -21L8 0Z',grad(-18,t,0,0,[pink,sun,jade][Math.floor(j*.28)],purple,'#15387c'),ink,4)
    path('M-26 -51L-16 '+(t+21)+'L-11 -116L-4 -129L-12 -79Z',j%2?jade:cream)
  })
  path('M179 145Q240 95 303 130Q281 127 267 148Q215 201 126 206L161 180L135 180L179 162L147 162Z',green,ink,4)
  for(let j=0;j<22;j++){
    const x=177+(j*23)%102,y=154-(x-177)*.35+j*1.45
    dot(x,y,3,j%4?jade:sun,8,.98)
  }
}

