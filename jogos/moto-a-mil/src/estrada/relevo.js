// O relevo do couro: junta o grao da foto com o corte, a costura e os furos pintados no molde.
// Conta ponto por ponto, por isso roda no relevo.worker.js, ao lado da montagem das motos.
import {smooth} from './math.js'

export function relevo({ink,p,w,h,kind}) {
  const height=new Float32Array(w*h)
  // As medidas abaixo sao do molde de 1536 de altura; no celular a imagem tem metade.
  const k=1536/h
  for(let j=0;j<height.length;j++){
    const i=j*4
    height[j]=.9*ink[i]+.407*ink[i+1]+.247*ink[i+2]
  }
  for(let y=4;y<h-4;y++){
    for(let x=4;x<w-4;x++){
      const j=x+y*w,i=j*4
      const dx=height[j-1]-height[j+1]+.57*(height[j-4]-height[j+4])
      const dy=height[j-w]-height[j+w]+.57*(height[j-4*w]-height[j+4*w])
      const grainStrength=.0161-.0047*smooth(63,184,ink[i+1])
      const nx=(p[i]-127.5)*grainStrength+dx*.0032
      const ny=(p[i+1]-127.5)*grainStrength+dy*.0032
      const grain=(p[i+2]-251)*.681
      const inv=127/Math.sqrt(1+nx*nx+ny*ny)
      p[i]=128+inv*nx;p[i+1]=128+inv*ny;p[i+2]=128+inv
      // Smooth, dyed panels polish at the high points. Stitching,
      // perforations and the darker stretch inserts stay rough.
      const lacquer=smooth(29,202,ink[i])*(1-.38*smooth(61,211,ink[i+1]))
      const insert=kind==='back'?smooth(144,241,k*Math.abs(x-w*.5))*(1-smooth(901,1120,k*y))
        :kind==='leg'?smooth(423,525,k*y)*(1-smooth(719,829,k*y)):0
      p[i+3]=194-99*lacquer+31*insert-grain*lacquer
        +Math.min(48,.133*(Math.abs(dx)+Math.abs(dy)))
    }
  }
  return p
}
