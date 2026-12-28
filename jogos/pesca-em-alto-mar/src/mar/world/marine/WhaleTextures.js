// As texturas da baleia. No original eram dois PNG de 17 MB. Aqui, a cor e a rugosidade vao em arquivos separados, porque o canvas estraga a cor
// onde a transparencia e baixa; o relevo vai sem perda, com 12 bits em vermelho e verde.
import { Texture } from '../../engine/gpu/Texture.js';
import { generateMipmaps } from '../../engine/gpu/Mipmaps.js';
import { baixar } from '../../core/arquivos.js';
import { decodeImage } from '../../engine/loaders/GLTF.js';

const abrir = async ( nome ) => decodeImage( new Uint8Array( await baixar( 'models/whale/' + nome ) ), 'image/webp' );

export async function loadTexture( nome, srgb ) {

	const [ img, extra ] = await Promise.all( [ abrir( nome ), srgb ? abrir( 'humpback_rugosidade.webp' ) : null ] );
	if ( extra ) for ( let i = 0; i < img.data.length; i += 4 ) img.data[ i + 3 ] = extra.data[ i ];
	// sampled with the shared anisotropic clamp sampler (was ClampToEdge, trilinear, anisotropy 8)
	const tex = new Texture( {
		label: nome,
		width: img.width, height: img.height,
		format: srgb ? 'rgba8unorm-srgb' : 'rgba8unorm',
		mips: true,
		usage: [ 'sample', 'copyDst' ],
		sampler: 'anisoClamp',
		data: img.data,
	} );
	tex.getGPU();
	generateMipmaps( tex );
	return tex;

}
