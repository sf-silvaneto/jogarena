// As dicas que aparecem uma vez so, na primeira vez que cada coisa acontece. Vieram do guia do original; a abertura dele virou o tutorial da Jogarena.
const KEY = 'pesca-em-alto-mar.dicas';
const DICAS = {
	nibble: 'A boia está mexendo: é só uma beliscada. Espere ela afundar para fisgar.',
	fishOn: 'Segure para recolher. Quando a agulha chegar no vermelho, solte até ela voltar.',
	caught: 'O peixe foi para a caixa. Venda para o Joe, na banca perto do píer.',
	full: 'Sua caixa está cheia. Venda para o Joe ou compre uma maior com a Marta.',
	boat: 'Este barco é seu. Suba, vá até o timão e pegue para dirigir.',
	joe: 'O Joe compra os seus peixes.',
	marta: 'A Marta vende diesel e melhorias para a vara e o barco.',
};

export class Dicas {

	constructor( ui, game ) {

		this.ui = ui;
		this.game = game;
		this.vistas = {};
		try {

			this.vistas = JSON.parse( localStorage.getItem( KEY ) || '{}' ) || {};

		} catch { /* sem guardar, a dica aparece de novo */ }

		this.fila = [];
		this.t = 0;
		this.antes = {};

	}

	dica( id ) {

		if ( this.vistas[ id ] ) return;
		this.vistas[ id ] = 1;
		this.fila.push( id );
		try {

			localStorage.setItem( KEY, JSON.stringify( this.vistas ) );

		} catch { /* idem */ }

	}

	update( dt ) {

		const g = this.game, p = g.app.player, b = g.bite, a = this.antes, lc = g.state.lastCatch;
		if ( g.app.freeCam ) return;
		if ( b && b.phase === 'nibble' ) this.dica( 'nibble' );
		if ( g.fight && ! a.fight ) this.dica( 'fishOn' );
		if ( ! g.diaria ) {

			if ( lc && lc !== a.lc && lc.kept ) this.dica( 'caught' );
			if ( g.state.holdKg >= g.state.stats.holdKg * 0.92 ) this.dica( 'full' );
			if ( p.mode === 'walk' ) {

				const bt = g.app.boatCtl;
				if ( Math.hypot( bt.position.x - p.position.x, bt.position.z - p.position.z ) < 9 ) this.dica( 'boat' );
				for ( const v of g.vendors ) if ( v.inRange( p.position ) ) this.dica( v.kind === 'buyer' ? 'joe' : 'marta' );

			}

		}

		a.fight = !! g.fight;
		a.lc = lc;
		this.t -= dt;
		if ( this.t <= 0 && this.fila.length && ! ( g.hud && ( g.hud.catchOpen || g.hud.invOpen || g.hud.standOpen ) ) ) {

			this.ui.dica( DICAS[ this.fila.shift() ] );
			this.t = 6.5;

		}

	}

}
