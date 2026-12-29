// Abre as imagens fora da linha principal, para a montagem do cenario nao esperar. Ver decodeTile, em materials.ts.
/** Do jeito que o three.js espera na textura: de cabeca para baixo e sem mexer nas cores. */
const opcoes: ImageBitmapOptions = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
onmessage = async ({ data }: MessageEvent<{ n: number, blob: Blob }>) => {
  const imagem = await createImageBitmap(data.blob, opcoes).catch(() => null)
  postMessage({ n: data.n, imagem }, { transfer: imagem ? [imagem] : [] })
}
