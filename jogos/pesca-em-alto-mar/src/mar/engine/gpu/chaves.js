// A identidade de cada texto e de cada layout, para comparar programas por conteudo (ver Programas.js).
const _ids = new WeakMap();

export function marcar( objeto, id ) {

	_ids.set( objeto, id );
	return objeto;

}

export const idDe = ( objeto ) => _ids.get( objeto );

// null quando alguma parte nao passou por Shader.js: esse programa nao e comparado
export function chaveDoPrograma( { label, layout, ...resto } ) {

	const l = idDe( layout );
	if ( l === undefined ) return null;
	for ( const k of [ 'vertex', 'fragment', 'compute' ] ) if ( resto[ k ] ) {

		const module = idDe( resto[ k ].module );
		if ( module === undefined ) return null;
		resto[ k ] = { ...resto[ k ], module };

	}

	return l + JSON.stringify( resto );

}
