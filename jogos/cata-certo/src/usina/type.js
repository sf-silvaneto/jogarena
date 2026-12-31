// Letras da placa esmaltada sobre a esteira. All contours are authored
// on a 136-unit cap height. The counters punch through every bevel layer.
const R='M4 136V3H61C93 3 109 21 109 46Q109 72 85 82L115 136H72L49 89H42V136Z M42 31V62H56Q72 62 72 46Q72 31 55 31Z';
const E='M5 3H97V33H43V53H88V82H43V106H98V136H5Z';
const O='M61 0C103 0 122 27 122 68C122 110 102 139 61 139C20 139 0 110 0 69C0 27 19 0 61 0Z M61 32C45 32 40 46 40 68C40 91 45 106 61 106C77 106 82 92 82 68C82 46 77 32 61 32Z';
const T='M0 3H109V35H74V136H35V35H0Z';

const C='M62 0C88 0 108 10 117 30L84 46C80 36 73 32 63 32C47 32 40 46 40 68C40 91 47 106 63 106C74 106 81 101 85 91L118 106C108 128 89 139 62 139C21 139 0 110 0 69C0 27 21 0 62 0Z';
const A='M0 136L40 3H80L120 136H83L77 112H43L37 136Z M51 82H69L60 46Z';
const H='M4 56H52V88H4Z';
// CATA-CERTO cabe na mesma largura da placa: as letras são só estreitadas (os caminhos usam x,y em pares; H leva x e V leva y).
const estreito=(d,k)=>d.replace(/([MLHVCQZ])([^MLHVCQZ]*)/g,(_,c,n)=>c+(n.trim()?n.trim().split(/[ ,]+/).map((v,i)=>c==='V'||c!=='H'&&i%2?v:(v*k).toFixed(1)).join(' '):''));
const K=.74;
export const letters=[[C,0],[A,124],[T,250],[A,365],[H,492],[C,560],[E,690],[R,798],[T,924],[O,1042]].map(([d,x])=>[estreito(d,K),Math.round(x*K)]);
