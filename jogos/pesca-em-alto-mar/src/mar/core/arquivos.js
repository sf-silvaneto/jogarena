// Os arquivos do jogo (modelos, texturas, sons), com o endereco que o Vite deu a cada um, e quanto ja foi baixado.
// Os .bin, .glb e .json vao em gzip: a Cloudflare nao comprime esses tipos. Ver ferramentas/montar/construir-pesca-em-alto-mar.mjs.
const MAPA = import.meta.glob( [ '../../../assets/**/*.{webp,png,bin,glb,json,ogg}' ], { eager: true, query: '?url', import: 'default' } );

export function endereco( nome ) {

	const u = MAPA[ '../../../assets/' + nome ];
	if ( ! u ) throw new Error( 'arquivo sem endereco: ' + nome );
	return u;

}

export async function baixar( nome ) {

	let ultimo;
	for ( let vez = 0; vez < 3; vez ++ ) try {

		const r = await fetch( endereco( nome ) );
		if ( ! r.ok ) throw new Error( nome + ': HTTP ' + r.status );
		const bruto = await r.arrayBuffer(), b = new Uint8Array( bruto );
		// gzip por fora (0x1f8b): abre aqui. As nuvens ja vem em gzip do original, e quem abre e o SkyProClouds.
		if ( b[ 0 ] === 0x1f && b[ 1 ] === 0x8b && ! nome.startsWith( 'clouds/' ) ) return await new Response( new Blob( [ bruto ] ).stream().pipeThrough( new DecompressionStream( 'gzip' ) ) ).arrayBuffer();
		return bruto;

	} catch ( e ) {

		ultimo = e;
		await new Promise( ( ok ) => setTimeout( ok, 400 * ( vez + 1 ) ) );

	}

	throw ultimo;

}
