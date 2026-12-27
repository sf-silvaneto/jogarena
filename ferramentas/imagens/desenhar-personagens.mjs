// Desenha os personagens do perfil em public/img/personagens: um por jogo, premio da conquista lendaria. Mesmo traco dos bichos.
// Uso: node ferramentas/imagens/desenhar-personagens.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'img', 'personagens'), ESCURO = '#2b0f3a';
const olho = (x, y, r = 9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ESCURO}"/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .32}" fill="#fff"/>`;
const olhos = (y, d = 24, r = 9, m = 100) => olho(m - d, y, r) + olho(m + d, y, r);
const linha = (d, cor = ESCURO, l = 5) => `<path fill="none" stroke="${cor}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const forma = (cor, d) => `<path fill="${cor}" d="${d}"/>`;
const bochechas = (y, cor = '#f08a72', d = 40) => `<g fill="${cor}" fill-opacity=".6"><circle cx="${100 - d}" cy="${y}" r="8"/><circle cx="${100 + d}" cy="${y}" r="8"/></g>`;
const rosto = (cor, y = 108, r = 56) => `<circle cx="100" cy="${y}" r="${r}" fill="${cor}"/>`;
/** contorno: as formas de fora, que ganham a borda branca de figurinha. */
const P = {
  // Defenda o Fogo: o Rei Enterrado.
  'rei-enterrado': { contorno: '<path d="M100 48c44 0 64 30 62 62-1 20-12 28-22 32v22q0 12-12 12H72q-12 0-12-12v-22c-10-4-21-12-22-32-2-32 18-62 62-62z"/><path d="M48 62l-6-44 30 22 28-30 28 30 30-22-6 44z"/>',
    dentro: forma('#efe6cf', 'M100 48c44 0 64 30 62 62-1 20-12 28-22 32v22q0 12-12 12H72q-12 0-12-12v-22c-10-4-21-12-22-32-2-32 18-62 62-62z') + forma('#d3c5a2', 'M60 142q40 14 80 0v22q0 12-12 12H72q-12 0-12-12z') + forma('#f2b52c', 'M48 62l-6-44 30 22 28-30 28 30 30-22-6 44q-52-14-104 0z') + forma('#c9820f', 'M47 56q53-13 106 0l-1 12q-52-14-104 0z')
      + '<circle cx="100" cy="50" r="7" fill="#2fb8a6"/><circle cx="68" cy="53" r="5" fill="#e2461f"/><circle cx="132" cy="53" r="5" fill="#e2461f"/>' + `<ellipse cx="74" cy="106" rx="18" ry="20" fill="${ESCURO}"/><ellipse cx="126" cy="106" rx="18" ry="20" fill="${ESCURO}"/><circle cx="74" cy="108" r="8" fill="#4ff0d0"/><circle cx="126" cy="108" r="8" fill="#4ff0d0"/>` + forma(ESCURO, 'M100 126l8 14H92z') + linha('M76 152v16M92 155v18M108 155v18M124 152v16', ESCURO, 4) },
  // Drift na Serra: quem dirige, de capacete aberto.
  'piloto-da-serra': { contorno: '<path d="M100 28c50 0 74 36 74 78 0 40-26 68-74 68s-74-28-74-68c0-42 24-78 74-78z"/>',
    dentro: forma('#d8322c', 'M100 28c50 0 74 36 74 78 0 40-26 68-74 68s-74-28-74-68c0-42 24-78 74-78z') + forma('#fff', 'M88 29q12-2 24 0v36H88z') + forma('#a82420', 'M40 150q60 26 120 0-18 24-60 24t-60-24z') + forma('#f0b58c', 'M46 84q54-16 108 0v34c0 24-22 38-54 38s-54-14-54-38z') + forma('#4a2a1c', 'M46 84q54-16 108 0v8q-54-14-108 0z') + olhos(112) + bochechas(130) + linha('M84 134q16 13 32 0') + forma('#8f1d1a', 'M38 78q62-22 124 0l-2 9Q100 66 40 87z') },
  // Drift no Lago: o carro branco, de frente.
  'carro-do-lago': { contorno: '<path d="M56 46h88q10 0 14 10l12 32q14 6 14 22v40q0 8-8 8h-8v8q0 8-8 8h-12q-8 0-8-8v-8H60v8q0 8-8 8H40q-8 0-8-8v-8h-8q-8 0-8-8v-40q0-16 14-22l12-32q4-10 14-10z"/>',
    dentro: forma('#26222e', 'M32 140h28v26q0 8-8 8H40q-8 0-8-8zM140 140h28v26q0 8-8 8h-12q-8 0-8-8z') + forma('#f6f7fa', 'M56 46h88q10 0 14 10l12 32q14 6 14 22v40q0 8-8 8H24q-8 0-8-8v-40q0-16 14-22l12-32q4-10 14-10z') + forma('#7cc4e0', 'M60 56h80q6 0 8 6l10 26H42l10-26q2-6 8-6z') + forma('#a9dff0', 'M66 56h24L74 88H54z') + forma(ESCURO, 'M16 128h168v22q0 8-8 8H24q-8 0-8-8z') + '<circle cx="48" cy="112" r="17" fill="#ffe9a8"/><circle cx="152" cy="112" r="17" fill="#ffe9a8"/>' + olho(50, 112, 9) + olho(150, 112, 9) + linha('M82 112q18 15 36 0') + forma('#f0719c', 'M20 134h18v10H20zM162 134h18v10h-18z') + forma('#fff', 'M80 138h40v14H80z') },
  // Resgate no Temporal: quem e trazido do mar, de capa amarela.
  'pescador': { contorno: '<path d="M100 20c46 0 72 38 74 84 1 34-10 56-24 70H50c-14-14-25-36-24-70 2-46 28-84 74-84z"/>',
    dentro: forma('#ffc933', 'M100 20c46 0 72 38 74 84 1 34-10 56-24 70H50c-14-14-25-36-24-70 2-46 28-84 74-84z') + forma('#e0a01a', 'M100 48c36 0 54 24 54 56 0 34-24 54-54 54s-54-20-54-54c0-32 18-56 54-56z') + rosto('#d99a6c', 106, 47) + forma('#8a929e', 'M56 112q12 12 28 4 16-8 32 0 16 8 28-4c0 30-18 44-44 44s-44-14-44-44z') + olhos(98, 20) + linha('M66 80q8-6 16-2M118 78q8-4 16 2', '#6d747f', 6) + linha('M90 130q10 8 20 0') + '<circle cx="100" cy="108" r="7" fill="#c4794c"/>' + linha('M34 168q10-6 18 6M166 168q-10-6-18 6', '#e0a01a', 5) },
  // Desenhe e Corra: o lapis que corre.
  'lapis-corredor': { contorno: '<path d="M60 64h80v100q0 14-14 14H74q-14 0-14-14z"/><path d="M60 68l40-56 40 56z"/>',
    dentro: forma('#ffc933', 'M60 64h80v78H60z') + forma('#f0a01f', 'M60 64h18v78H60zM122 64h18v78h-18z') + forma('#f3d2a2', 'M60 68l40-56 40 56-10 6-10-7-10 7-10-7-10 7-10-7-10 7z') + forma(ESCURO, 'M100 12l13 18q-13 6-26 0z') + forma('#aeb6c2', 'M60 140h80v14H60z') + forma('#f0719c', 'M60 154h80v10q0 14-14 14H74q-14 0-14-14z') + linha('M60 147h80', '#7f8896', 3) + olhos(96, 20) + bochechas(112, '#e2461f', 30) + linha('M88 116q12 11 24 0') },
  // Samurai Saltador.
  'samurai': { contorno: '<circle cx="100" cy="112" r="60"/><path d="M34 92c0-44 28-66 66-66s66 22 66 66l20 26q-22 8-40-8H54q-18 16-40 8z"/><path d="M100 44Q70 40 58 6q12 18 42 18t42-18q-12 34-42 38z"/>',
    dentro: rosto('#f2c39a', 112, 60) + forma('#26304f', 'M34 92c0-44 28-66 66-66s66 22 66 66l20 26q-22 8-40-8-4-14-8-20H62q-4 6-8 20-18 16-40 8z') + linha('M100 30v50M66 40l-8 44M134 40l8 44', '#3e4d7a', 5) + forma('#c92d20', 'M36 84q64-20 128 0v14q-64-20-128 0z') + forma('#f2b52c', 'M100 48Q70 42 58 6q12 20 42 20t42-20q-12 36-42 42z') + '<circle cx="100" cy="50" r="9" fill="#c92d20"/>' + olhos(116, 23) + linha('M66 102l18 5M134 102l-18 5') + bochechas(132) + linha('M88 142q12 8 24 0') },
  // Voo na Costa.
  'aviadora': { contorno: '<path d="M100 28c46 0 66 32 66 72 0 20-2 40-10 54q-10 14-22 6-14 12-34 12t-34-12q-12 8-22-6c-8-14-10-34-10-54 0-40 20-72 66-72z"/>',
    dentro: forma('#8a5230', 'M100 28c46 0 66 32 66 72 0 20-2 40-10 54q-10 14-22 6H66q-12 8-22-6c-8-14-10-34-10-54 0-40 20-72 66-72z') + forma('#6d3f24', 'M34 104h20v52q-6 4-10-2c-8-14-10-30-10-50zM166 104h-20v52q6 4 10-2c8-14 10-30 10-50z') + rosto('#b9764a', 122, 48) + forma('#8a5230', 'M50 104q50-34 100 0V84H50z') + '<circle cx="74" cy="70" r="22" fill="#e9b23c"/><circle cx="126" cy="70" r="22" fill="#e9b23c"/><circle cx="74" cy="70" r="15" fill="#7cd0ee"/><circle cx="126" cy="70" r="15" fill="#7cd0ee"/>' + forma('#fff', 'M64 70a10 10 0 0 1 12-10zM116 70a10 10 0 0 1 12-10z') + olhos(120, 21) + bochechas(136, '#e2664a', 34) + linha('M86 142q14 12 28 0') },
  // Axolote na Tinta.
  'axolote': { contorno: '<ellipse cx="100" cy="112" rx="66" ry="56"/><path d="M52 78Q34 40 14 42q8 14 6 26-14-2-18 8 14 4 18 18-10 8-8 18 18-2 34 0zM148 78q18-38 38-36-8 14-6 26 14-2 18 8-14 4-18 18 10 8 8 18-18-2-34 0z"/>',
    dentro: forma('#e23a78', 'M52 78Q34 40 14 42q8 14 6 26-14-2-18 8 14 4 18 18-10 8-8 18 18-2 34 0zM148 78q18-38 38-36-8 14-6 26 14-2 18 8-14 4-18 18 10 8 8 18-18-2-34 0z') + '<ellipse cx="100" cy="112" rx="66" ry="56" fill="#ff9ec2"/><ellipse cx="100" cy="142" rx="42" ry="22" fill="#ffc4da"/>' + olhos(104, 38, 10) + bochechas(124, '#f0558a', 50) + linha('M74 122q26 24 52 0') + '<path fill="#5cc0ee" d="M100 60q12 14 0 22-12-8 0-22z"/><circle cx="76" cy="74" r="6" fill="#ffd23a"/><circle cx="124" cy="74" r="6" fill="#7ccf6a"/>' },
  // Bike na Ladeira.
  'ciclista': { contorno: '<circle cx="100" cy="116" r="56"/><path d="M36 92c0-44 26-66 64-66s64 22 64 66q-64-22-128 0z"/>',
    dentro: rosto('#8a5638', 116, 56) + forma('#2f7fd0', 'M36 92c0-44 26-66 64-66s64 22 64 66q-64-22-128 0z') + forma('#ffc933', 'M88 27h24l4 52H84z') + forma('#1b4f8c', 'M58 44l12-10 4 40-20 5zM142 44l-12-10-4 40 20 5z') + linha('M46 92q4 58 54 76 50-18 54-76', '#26222e', 5) + olhos(114, 22) + bochechas(132, '#c9563c', 36) + forma('#fff', 'M82 134q18 6 36 0-4 16-18 16t-18-16z') },
  // Rasante na Montanha: quem voa com o traje de asas.
  'planadora': { contorno: '<path d="M100 30c44 0 62 32 62 70 0 40-24 66-62 66s-62-26-62-66c0-38 18-70 62-70z"/><path d="M50 128L4 176h56l40-8 40 8h56l-46-48z"/>',
    dentro: forma('#e2561f', 'M50 128L4 176h56l40-8 40 8h56l-46-48z') + linha('M60 138l-30 34M140 138l30 34', '#ffb04a', 6) + forma('#f3f5f9', 'M100 30c44 0 62 32 62 70 0 40-24 66-62 66s-62-26-62-66c0-38 18-70 62-70z') + forma('#e2561f', 'M92 30h16v36H92z') + forma('#1d2c4a', 'M46 84q54-22 108 0 4 38-14 48-40 14-80 0-18-10-14-48z') + forma('#3f6fae', 'M54 88q26-10 50-10l-22 58q-10 0-20-4-14-10-8-44z') + `<circle cx="78" cy="106" r="9" fill="#fff"/><circle cx="122" cy="106" r="9" fill="#fff"/><circle cx="80" cy="107" r="5" fill="${ESCURO}"/><circle cx="124" cy="107" r="5" fill="${ESCURO}"/>` + linha('M90 124q10 7 20 0', '#fff', 4) + linha('M84 150h32', '#c5ccd8', 5) },
  // Manobras na Neve.
  'snowboarder': { contorno: '<circle cx="100" cy="114" r="58"/><path d="M42 84C38 30 162 30 158 84l6 16q-64-16-128 0z"/><circle cx="100" cy="34" r="16"/>',
    dentro: rosto('#f4c8a4', 114, 58) + '<circle cx="100" cy="34" r="16" fill="#fff"/>' + forma('#2f9c8f', 'M42 84C38 30 162 30 158 84z') + forma('#ffc933', 'M46 66q54-16 108 0l3 12q-57-14-114 0z') + forma('#1f7268', 'M40 80q60-14 120 0l4 20q-64-16-128 0z') + forma('#fff', 'M44 100q56-14 112 0v20q0 14-14 14h-20q-10 0-14-9-8-7-16 0-4 9-14 9H58q-14 0-14-14z') + forma('#ff8a2b', 'M52 104q24-6 48-6t48 6v14q0 8-8 8h-16q-8 0-12-8-12-8-24 0-4 8-12 8H60q-8 0-8-8z') + forma('#ffc07a', 'M60 104l18-3-10 24h-8q-6-2-6-8z') + olho(76, 113, 7) + olho(124, 113, 7) + bochechas(142, '#f08a72', 36) + linha('M86 148q14 11 28 0') },
  // Kart dos Bichos.
  'arara-piloto': { contorno: '<path d="M100 34c44 0 66 30 66 70s-24 70-66 70-66-30-66-70 22-70 66-70z"/><path d="M36 92C32 30 168 30 164 92z"/>',
    dentro: forma('#1f77d0', 'M100 34c44 0 66 30 66 70s-24 70-66 70-66-30-66-70 22-70 66-70z') + forma('#ffc933', 'M60 142q40 26 80 0-10 32-40 32t-40-32z') + '<ellipse cx="68" cy="100" rx="28" ry="30" fill="#fff"/><ellipse cx="132" cy="100" rx="28" ry="30" fill="#fff"/>' + linha('M48 112q8 6 18 4M50 122q8 5 16 2M152 112q-8 6-18 4M150 122q-8 5-16 2', '#1b1b24', 3) + forma('#26222e', 'M78 108q22-22 44 0 2 34-22 46-24-12-22-46z') + forma('#4a4556', 'M86 108q12-10 20-6-14 6-16 22-6-6-4-16z') + olhos(94, 30, 9) + forma('#e54892', 'M36 82C32 24 168 24 164 82q-64-22-128 0z') + forma('#fff', 'M90 36q10-2 20 0l2 35q-12-2-24 0z') + forma('#a82a68', 'M34 80q66-24 132 0l-2 10q-64-22-128 0z') + '<circle cx="100" cy="54" r="0"/>' },
};
mkdirSync(pasta, { recursive: true });
for (const [id, { contorno, dentro }] of Object.entries(P)) writeFileSync(join(pasta, `${id}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><g fill="#fff" stroke="#fff" stroke-width="14" stroke-linejoin="round">${contorno}</g>${dentro}</svg>`);
console.log(Object.keys(P).length + ' personagens');
