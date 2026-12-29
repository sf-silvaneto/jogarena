// Pede os programas da placa de video logo que ela abre, antes de o jogo chegar em cada um. Compilar e o que mais demora na
// abertura, e a placa faz isso em paralelo enquanto a ilha e montada. A lista (assets/programas.json) e gravada por
// ferramentas/programas-da-pesca.mjs. Cada pedido do jogo e comparado por conteudo: igual, usa o que ja vem vindo; diferente,
// segue o caminho de sempre. A imagem nao depende da lista: lista velha so deixa a abertura mais lenta.
import { GPU } from './GPU.js';
import { createShaderModule, getBindGroupLayout, pipelineLayout } from './Shader.js';
import { chaveDoPrograma } from './chaves.js';

const PARTES = [ 'vertex', 'fragment', 'compute' ];

export function adiantarProgramas( lista ) {

	if ( ! lista || lista.marca !== GPU.marca ) return 0;
	const textos = lista.codigos.map( ( c ) => {

		const t = [];
		for ( let i = 0; i < c.length; i += 2 ) for ( let k = 0; k < c[ i + 1 ]; k ++ ) t.push( lista.linhas[ c[ i ] + k ] );
		return t.join( '\n' );

	} );
	for ( const p of lista.programas ) {

		const desc = { ...p, layout: pipelineLayout( p.layout.map( ( g ) => getBindGroupLayout( lista.grupos[ g ], p.label ) ) ) };
		for ( const k of PARTES ) if ( p[ k ] ) desc[ k ] = { ...p[ k ], module: createShaderModule( textos[ p[ k ].module ], p.label ) };
		const chave = chaveDoPrograma( desc );
		if ( GPU.adiantados.has( chave ) || GPU.pedidos.has( chave ) ) continue;
		const promessa = p.compute ? GPU.device.createComputePipelineAsync( desc ) : GPU.device.createRenderPipelineAsync( desc );
		const vem = { promessa, pipeline: null };
		promessa.then( ( x ) => { vem.pipeline = x; }, () => {} ); // quem usar trata o erro
		GPU.adiantados.set( chave, vem );

	}

	return GPU.adiantados.size;

}
