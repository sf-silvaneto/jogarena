// Da Jogarena: de onde vem cada arquivo, e quanto a imagem pode pesar neste aparelho.
import * as T from 'three'
import terreno from '../../assets/terrain.bin?url'
import cobertura from '../../assets/landcover.bin?url'
import pastos from '../../assets/pasture.bin?url'
import admissao from '../../assets/intake.wav?url'
import folego from '../../assets/breath.wav?url'

const imagens=import.meta.glob('../../assets/texturas/*.webp',{query:'?url',import:'default',eager:true})
export const binarios={terreno,cobertura,pastos}
export const sons={intake:admissao,breath:folego}
// Mudados por jogo.ts antes de tudo: `leve` escolhe as imagens menores, sombras de metade do tamanho e menos amostras.
// `minima` e o celular: escolhe as imagens de 512 pixels, ainda mais leves que as de 1024 do modo leve.
// `semCena` so liga no teste sem placa de video: nada e desenhado, nem as sombras de contato das motos.
// `semPlaca`: a placa e desenhada no processador (SwiftShader, llvmpipe). Abre em modo leve e sem a luz assada das motos, que levaria dezenas de segundos.
export const peso={leve:false,minima:false,escala:1,semCena:false,semPlaca:false}
// O que passa perto da camera fica com 1024 tambem no celular.
const PERTO=/^(asphalt_02|aerial_asphalt|road_damaged|mossy_stone_wall|grass_ground|leafy_grass)/
export const imagem=nome=>imagens['../../assets/texturas/'+nome+(peso.minima&&!PERTO.test(nome)?'-minima':peso.leve?'-leve':'')+'.webp']
  ??imagens['../../assets/texturas/'+nome+(peso.leve?'-leve':'')+'.webp']??imagens['../../assets/texturas/'+nome+'.webp']

// O ceu e o ambiente eram HDR de 22 MB. Aqui sao WebP com a raiz quadrada da luz, ate um teto, e voltam a ser luz linear.
export async function luz(nome,teto){
  const foto=new Image();foto.src=imagem(nome);await foto.decode()
  // No celular o ceu e o ambiente guardam metade da largura e da altura (a imagem de 512 do celular ja e pequena): a luz e macia e nao perde nada na tela.
  const metade=peso.leve&&!peso.minima?2:1
  const w=Math.round(foto.naturalWidth/metade),h=Math.round(foto.naturalHeight/metade)
  const c=document.createElement('canvas');c.width=w;c.height=h
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(foto,0,0,w,h)
  const p=x.getImageData(0,0,w,h).data,meia=new Uint16Array(w*h*4),tabela=new Uint16Array(256)
  for(let i=0;i<256;i++)tabela[i]=T.DataUtils.toHalfFloat(teto*(i/255)**2)
  const um=T.DataUtils.toHalfFloat(1)
  for(let i=0;i<p.length;i+=4){meia[i]=tabela[p[i]];meia[i+1]=tabela[p[i+1]];meia[i+2]=tabela[p[i+2]];meia[i+3]=um}
  c.width=c.height=1
  const t=new T.DataTexture(meia,w,h,T.RGBAFormat,T.HalfFloatType)
  t.minFilter=t.magFilter=T.LinearFilter;t.flipY=true;t.needsUpdate=true
  return t
}
