// Substitui o asset.js do original. Os arquivos ficam em assets/, com nome publicado pelo Vite.
// Os modelos vao embaralhados por passo (colunas juntas, as vezes so a diferenca) e em gzip: ver ferramentas/imagens/ e a ficha do jogo.
let enderecos={}
try{enderecos=import.meta.glob('../../assets/**/*',{eager:true,query:'?url',import:'default'})}catch{} // no node, os testes so usam as regras
let aoBaixar=()=>{}
export const contarArquivos=f=>{aoBaixar=f}
const nome=caminho=>{
  const f=caminho.split('/').pop()
  if(f.endsWith('.mp3'))return 'musicas/'+f.toLowerCase()
  if(f.endsWith('.car'))return 'modelos/carro-'+f.replace('.car','.bin')
  if(f.endsWith('.bin'))return 'modelos/'+f
  return 'imagens/'+f.replace('.png','.webp')
}
export const asset=caminho=>enderecos['../../assets/'+nome(caminho)]??'falta-'+nome(caminho)
export function abrir(b){
  const passo=b[0],diferenca=b[1],fim=b.length-2,linhas=Math.floor(fim/passo),n=linhas*passo
  if(passo===1&&!diferenca)return b.slice(2).buffer
  const saida=new Uint8Array(fim)
  for(let c=0;c<passo;c++){
    const de=2+c*linhas
    if(diferenca)for(let i=0,p=c,v=0;i<linhas;i++,p+=passo)saida[p]=v=v+b[de+i]&255
    else for(let i=0,p=c;i<linhas;i++,p+=passo)saida[p]=b[de+i]
  }
  saida.set(b.subarray(2+n),n)
  return saida.buffer
}
export async function binary(caminho){
  const r=await fetch(asset(caminho))
  if(!r.ok)throw Error('Nao baixou '+caminho+' ('+r.status+')')
  const cru=new Uint8Array(await r.arrayBuffer())
  // Alguns servidores ja abrem o gzip sozinhos.
  const b=cru[0]===31&&cru[1]===139?new Uint8Array(await new Response(new Blob([cru]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):cru
  aoBaixar()
  return new Response(abrir(b))
}
