// Correcao de tela preta, trazida do Fuji Drift (commit 0a45f48, de Allan Kayan, MIT).
// Um triangulo fino demais pode dar normal zero; normalize(0) vira NaN, e o brilho espalha o preto pela tela.
// O empurrao minimo aponta a face para a camera. Importe antes de criar material com flatShading.
import * as T from 'three';

export const ORIGINAL = 'cross( fdx, fdy )', CORRIGIDA = 'cross( fdx, fdy ) + vec3( 0., 0., 1e-12 )';
T.ShaderChunk.normal_fragment_begin = T.ShaderChunk.normal_fragment_begin.replace(ORIGINAL, CORRIGIDA);
