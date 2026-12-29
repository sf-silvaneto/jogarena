import * as T from 'three'

/** As luzes do three.js para usar no vertice. Desde a r188 elas medem o tamanho do pixel no reflexo do ceu, conta que so existe no fragmento. */
export const luzNoVertice = T.ShaderChunk.lights_pars_begin.replace('length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) )', '0.')
if (/dFd[xy]/.test(luzNoVertice)) throw new Error('rasante: o three.js mudou as luzes; ver luz-no-vertice.js')
