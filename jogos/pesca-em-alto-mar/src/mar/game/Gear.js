// Gear and upgrade data. The upgrade shop (a vendor by the boathouse) is not built yet; everything
// the game reads goes through gearStats( state.upgrades ), so buying a level is just
// state.upgrades[ key ]++ and the stats follow.
//
// Each track: levels[ 0 ] is what you start with; cost is the price of that level (0 for the first).
export const UPGRADES = {
	// rod and reel
	line: { name: 'Linha', levels: [
		{ cost: 0, label: 'Nylon para 7 kg', lineKg: 7 },
		{ cost: 60, label: 'Nylon para 13 kg', lineKg: 13 },
		{ cost: 180, label: 'Multifilamento para 26 kg', lineKg: 26 },
		{ cost: 450, label: 'Multifilamento para 50 kg', lineKg: 50 },
	] },
	reel: { name: 'Molinete', levels: [
		{ cost: 0, label: 'Molinete velho', reelSpeed: 1.1 },
		{ cost: 90, label: 'Molinete macio', reelSpeed: 1.6 },
		{ cost: 320, label: 'Carretilha de alto-mar', reelSpeed: 2.2 },
	] },
	rod: { name: 'Vara', levels: [
		{ cost: 0, label: 'Vara herdada', castM: 22 },
		{ cost: 75, label: 'Vara de grafite, 2,1 m', castM: 32 },
		{ cost: 260, label: 'Vara de praia, 2,7 m', castM: 45 },
	] },
	// boat
	hold: { name: 'Porão', levels: [
		{ cost: 0, label: 'Caixa térmica', holdKg: 30 },
		{ cost: 120, label: 'Caixa de gelo', holdKg: 70 },
		{ cost: 400, label: 'Porão refrigerado', holdKg: 160 },
	] },
	fuel: { name: 'Tanque', levels: [
		{ cost: 0, label: 'Tanque de 40 L', fuelL: 40 },
		{ cost: 150, label: 'Tanque de 80 L', fuelL: 80 },
		{ cost: 380, label: 'Tanque de 150 L', fuelL: 150 },
	] },
	engine: { name: 'Motor', levels: [
		{ cost: 0, label: 'Motor cansado', speedMul: 1 },
		{ cost: 300, label: 'Motor retificado', speedMul: 1.15 },
		{ cost: 700, label: 'Motor turbo', speedMul: 1.3 },
	] },
	fishFinder: { name: 'Sonar', levels: [
		{ cost: 0, label: 'Nenhum', finder: false },
		{ cost: 250, label: 'Sonar: mostra o fundo e os peixes', finder: true },
	] },
	lights: { name: 'Luzes do barco', levels: [
		{ cost: 0, label: 'Só as de navegação', deckLights: false },
		{ cost: 140, label: 'Refletores para pescar à noite', deckLights: true },
	] },
};

export const FUEL_PRICE = 1.5; // $ per litre of diesel at the chandlery
// litres per second at the helm: idle plus a lot more at full rpm (40 L lasts ~25 min flat out)
export function fuelBurn( rpm ) {

	return 0.0025 + 0.024 * rpm * rpm;

}

// next level of a track, or null when maxed
export function nextLevel( upgrades, key ) {

	const lv = UPGRADES[ key ].levels;
	const i = ( upgrades[ key ] | 0 ) + 1;
	return i < lv.length ? { index: i, ...lv[ i ] } : null;

}

export function defaultUpgrades() {

	const u = {};
	for ( const k in UPGRADES ) u[ k ] = 0;
	return u;

}

// merged stats of the current levels
export function gearStats( upgrades ) {

	const s = {};
	for ( const k in UPGRADES ) {

		const lv = UPGRADES[ k ].levels;
		const i = Math.max( 0, Math.min( lv.length - 1, upgrades[ k ] | 0 ) );
		for ( const [ key, v ] of Object.entries( lv[ i ] ) ) if ( key !== 'cost' && key !== 'label' ) s[ key ] = v;

	}

	return s;

}
