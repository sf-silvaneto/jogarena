// Flight-wide patterns remain legible when only a narrow slice
// is visible on each riser. They can also wrap a garden wall.
export function loom(b){
  const {path,line,box,bg,at}=b
  const ink='#1b2951',cream='#f9edd5',red='#db3d30',teal='#11a6a4',sun='#ffac36'
  bg(teal)
  box(0,29,640,264,ink)
  for(let j=0;j<9;j++)at(j*80,0,1,0,()=>{
    path('M-40 44L-12 16H12L40 44ZM-40 276L-12 304H12L40 276Z',cream)
    path('M-10 49L0 39L10 49L0 59ZM-10 271L0 281L10 271L0 261Z',red)
    box(-20,65,40,8,sun); box(-20,247,40,8,sun)
  })
  for(let j=0;j<4;j++)at(78+j*160,160,1,0,()=>{
    path('M-80 0L0 -83L80 0L0 83Z',j%2?red:teal,cream,5)
    path('M-65 0L0 -62L65 0L0 62Z',j%2?sun:ink,ink,4)
    path('M-44 0L0 -42L44 0L0 42Z',j%2?ink:red,cream,4)
    path('M-24 0L0 -24L24 0L0 24Z',cream)
    line('M-79 -29L-42 -71L-79 -71ZM-79 29L-42 71L-79 71Z',sun,5)
  })
}

export function shoal(b){
  const {r,path,line,dot,bg,at}=b
  const ink='#1c3163',blue='#147bc9',teal='#21baa9',cream='#ffefc9',sun='#f9a12d',red='#ec452f'
  bg(blue)
  for(let j=0;j<5;j++)at(-12,j*80,1,0,()=>{
    path('M0 0Q80 -50 160 0T320 0T480 0T672 0L672 50Q560 4 480 50T320 50T160 50T0 50Z',j%2?ink:teal,cream,6)
    line('M0 20Q80 -30 160 20T320 20T480 20T672 20',blue,8)
  })
  for(let i=0;i<7;i++)at(85+i*80,i%2?218:95,i%2?-1:1,(i-3)*.05,()=>{
    path('M-68 0L-99 -30L-99 34L-68 5Q-6 63 58 0Q-11 -59 -68 0Z',i%3?sun:red,ink,6)
    line('M-8 -19L3 0L-9 20M-31 -15L-22 0L-32 14',cream,7)
    dot(27,-4,9,ink)
  },1)
  for(let i=0;i<29;i++)dot(r()*640,r()*320,1+6*r(),cream)
}

export function keys(b){
  const {r,box,bg,path,at}=b
  const ink='#171627',paper='#f2e3c7'
  bg(ink)
  for(let i=0;i<16;i++)at(i*40,0,1,0,()=>{
    const color=['#dc4642','#ef7e30','#fab332','#48af84','#3aa7bf','#3266c4','#a94ba2'][i%7]
    path('M1 6L39 8L40 309L1 314Z',i%2?paper:color)
    box(0,257,40,59,color)
  })
  for(let i=0;i<16;i++)at(i*40,0,1,0,()=>{
    if(i%7!==2&&i%7!==6){
      path('M28 -4H50L52 186L28 199Z',ink,ink,4)
      box(30,13,6,154,'#888084')
      box(33,183,15,5,'#494858')
    }
  })
  for(let i=0;i<260;i++){
    box(r()*640,r()*320,1+r()*4,2+r()**2*19,i%2?'#695a5266':'#f9e8c553')
  }
}

export function petals(b){
  const {path,at,bg,dot}=b
  const ink='#132d43',green='#159c72',lime='#c7e55e',orange='#ffa63e',pink='#ff5187',red='#c51d60'
  bg(ink)
  for(let i=0;i<11;i++)at(i*64,i%2?304:18,1,(i%2?.23:2.75),()=>{
    path('M0 0Q-96 -113 -20 -234Q73 -137 0 0Z',green,ink,5)
    path('M-7 -19L-49 -107L-23 -90L-16 -202L-4 -129L26 -167L-2 -93L27 -103Z',lime)
  })
  for(const [x,y,s] of [[30,228,.96],[608,109,1.2],[162,76,.86],[445,244,.87],[295,160,1.4]]){
    at(x,y,s,x*.016,()=>{
      for(let i=0;i<6;i++)at(0,0,1,i*Math.PI/3,()=>{
        path('M-11 -7Q-58 -63 -29 -83L-4 -80Q18 -108 34 -73Q42 -48 10 -8Z',pink,ink,6)
        path('M0 -1L-24 -64L-6 -56L7 -74L14 -46L27 -59Z',red)
      })
      dot(0,0,26,orange,26,0,ink,5)
      dot(0,0,9,ink)
    })
  }
}
