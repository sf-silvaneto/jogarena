// Os desenhos das peças do avatar. Quais existem e como se ganham fica em jogos/comum/avatar.ts.
import type { ReactNode } from 'react';

/**
 * Onde a peça encosta em cada bicho, na medida do desenho dele (0 a 200).
 * foto: o ponto que vai ao centro e o tamanho. chapeu: alto da cabeça (x, y), largura e giro.
 * fone e flor (que vale para o laço): só quando os olhos saltam da cabeça, para passar por fora ou ficar entre eles.
 * olhos: meio entre eles (x, y), distância e meia largura da lente; de lado, a distância é zero e "haste" diz para onde vai a perna dos óculos.
 */
export interface Corpo { foto: [number, number, number]; chapeu: [number, number, number, number?]; olhos: [number, number, number, number]; haste?: 1 | -1; fone?: [number, number, number]; flor?: [number, number, number] }
export const CORPOS: Record<string, Corpo> = {
  caramelo: { foto: [106, 100, 0.8], chapeu: [109, 44, 84], olhos: [109, 89, 48, 21] }, gato: { foto: [100, 102, 0.84], chapeu: [100, 55, 82], olhos: [100, 100, 52, 23] }, galinha: { foto: [100, 100, 0.84], chapeu: [100, 54, 88], olhos: [100, 97, 47, 21] },
  capivara: { foto: [100, 104, 0.8], chapeu: [100, 30, 90], olhos: [100, 84, 64, 24] }, onca: { foto: [100, 102, 0.86], chapeu: [100, 42, 100], olhos: [100, 98, 48, 22] }, tucano: { foto: [104, 104, 0.86], chapeu: [74, 42, 80, -8], olhos: [82, 82, 0, 19], haste: -1 },
  tatu: { foto: [100, 106, 0.9], chapeu: [100, 44, 90], olhos: [100, 122, 32, 14.5] }, boto: { foto: [96, 104, 0.96], chapeu: [80, 64, 66, -14], olhos: [66, 94, 0, 17], haste: 1 }, jabuti: { foto: [120, 104, 1.06], chapeu: [168, 97, 40, 6], olhos: [175, 112, 0, 11], haste: -1 },
  arara: { foto: [104, 104, 0.88], chapeu: [82, 40, 82, -6], olhos: [96, 76, 0, 19], haste: -1 }, coruja: { foto: [100, 104, 0.8], chapeu: [100, 38, 104], olhos: [100, 90, 56, 25] }, lobo: { foto: [100, 102, 0.86], chapeu: [100, 56, 84], olhos: [100, 98, 48, 21] },
  tamandua: { foto: [100, 104, 0.88], chapeu: [100, 42, 78], olhos: [100, 84, 56, 23] }, preguica: { foto: [100, 102, 0.86], chapeu: [100, 38, 96], olhos: [100, 102, 52, 22] }, quati: { foto: [104, 102, 0.94], chapeu: [100, 48, 80], olhos: [100, 90, 48, 21] },
  jaguatirica: { foto: [100, 104, 0.84], chapeu: [100, 52, 90], olhos: [100, 100, 50, 22] }, mico: { foto: [100, 100, 0.86], chapeu: [100, 46, 92], olhos: [100, 98, 36, 16.5] }, sabia: { foto: [100, 104, 0.88], chapeu: [100, 40, 86], olhos: [100, 82, 52, 23] },
  bemtevi: { foto: [100, 104, 0.88], chapeu: [100, 40, 86], olhos: [100, 82, 52, 23] }, jacare: { foto: [100, 104, 0.92], chapeu: [100, 60, 66], olhos: [100, 60, 68, 24], fone: [100, 42, 118], flor: [77, 62, 60] }, 'peixe-boi': { foto: [100, 102, 0.88], chapeu: [100, 38, 86], olhos: [100, 84, 60, 23] },
  perereca: { foto: [100, 104, 0.92], chapeu: [100, 68, 66], olhos: [100, 64, 84, 27], fone: [100, 42, 140], flor: [77, 68, 60] }, guara: { foto: [102, 96, 1], chapeu: [86, 34, 58, -8], olhos: [90, 58, 0, 15], haste: -1 }, harpia: { foto: [100, 102, 0.9], chapeu: [100, 48, 80], olhos: [100, 86, 48, 21] },
  anta: { foto: [100, 104, 0.88], chapeu: [100, 44, 80], olhos: [100, 90, 56, 23] }, cutia: { foto: [100, 104, 0.88], chapeu: [100, 54, 76], olhos: [100, 94, 52, 22] }, ariranha: { foto: [100, 104, 0.9], chapeu: [100, 48, 90], olhos: [100, 90, 56, 23] },
  tartaruga: { foto: [100, 90, 1.12], chapeu: [100, 29, 48], olhos: [100, 50, 24, 11] }, guaiamum: { foto: [100, 94, 0.98], chapeu: [100, 29, 54], olhos: [100, 54, 34, 15] }, baleia: { foto: [104, 104, 0.92], chapeu: [100, 62, 74, 4], olhos: [58, 96, 0, 18], haste: 1 },
  'urubu-rei': { foto: [100, 96, 0.98], chapeu: [100, 34, 70], olhos: [100, 70, 40, 18] }, sucuri: { foto: [100, 98, 0.98], chapeu: [100, 40, 68], olhos: [100, 68, 40, 18] }, borboleta: { foto: [100, 90, 1], chapeu: [100, 62, 32], olhos: [100, 72, 14, 6.4] }, sagui: { foto: [100, 102, 0.92], chapeu: [100, 46, 82], olhos: [100, 104, 40, 18] },
};

const tudo = (cor: string) => <path fill={cor} d="M0 0h200v200H0z" />;
const estrelinhas = [[36, 62], [70, 28], [24, 112], [178, 104], [168, 148], [44, 156], [112, 20]].map(([x, y]) => <path key={x} d={`M${x} ${y! - 7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z`} />);
export const FUNDO: Record<string, ReactNode> = {
  uva: <>{tudo('#6b3a8c')}<g fill="#7f4ba3">{[[30, 40], [54, 30], [42, 58], [160, 34], [178, 52], [156, 60], [22, 140], [44, 156], [24, 168], [170, 140], [180, 162], [156, 166]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="13" />)}</g></>,
  goiaba: <>{tudo('#d92c57')}<circle cx="100" cy="104" r="78" fill="#ec4f74" /><g fill="#ffd9a0">{[...Array(12)].map((_, i) => <ellipse key={i} cx="100" cy="24" rx="3.5" ry="6" transform={`rotate(${i * 30} 100 104)`} />)}</g></>,
  ceu: <>{tudo('#5cc0ee')}<path fill="#fff" fillOpacity=".75" d="M10 66a14 14 0 0 1 16-18 18 18 0 0 1 34 4 12 12 0 0 1 4 24H18a10 10 0 0 1-8-10zM134 44a12 12 0 0 1 14-14 16 16 0 0 1 30 4 11 11 0 0 1 4 21h-40a9 9 0 0 1-8-11zM128 160a14 14 0 0 1 16-17 18 18 0 0 1 34 4 12 12 0 0 1 4 23h-46a10 10 0 0 1-8-10z" /></>,
  folha: <>{tudo('#3f9a5c')}<g fill="#57b573">{[[30, 40, 30], [166, 36, -40], [24, 112, -20], [178, 108, 24], [44, 170, 50], [156, 172, -46], [98, 18, 80]].map(([x, y, g]) => <path key={x} transform={`translate(${x} ${y}) rotate(${g})`} d="M0-22c16 12 16 32 0 44-16-12-16-32 0-44zM-1.5 22v10h3v-10z" />)}</g></>,
  fogueira: <>{tudo('#3a1430')}<path fill="#e2461f" d="M0 200V96q18 34 32-20 14 60 36-6 14 40 32-26 18 66 34 24 18 56 36 8 12 46 30 20v104z" /><path fill="#ffa02e" d="M0 200v-54q20 30 36-10 14 40 34 0 14 28 30-16 16 44 34 14 16 30 34 4 14 26 32 12v50z" /><g fill="#ffc933"><circle cx="40" cy="42" r="4" /><circle cx="80" cy="26" r="3" /><circle cx="152" cy="36" r="4" /><circle cx="172" cy="72" r="3" /></g></>,
  serra: <>{tudo('#ffd27a')}<circle cx="150" cy="52" r="22" fill="#fff3d0" /><path fill="#c56a3a" d="M0 130l50-52 40 40 46-60 64 66v76H0z" /><path fill="#8f3f22" d="M0 166q50-32 100-6t100-10v50H0z" /></>,
  mar: <>{tudo('#22406b')}<path fill="#2f7fb0" d="M0 96q25-18 50 0t50 0 50 0 50 0v104H0z" /><path fill="#5cc0dc" d="M0 138q25-18 50 0t50 0 50 0 50 0v62H0z" /></>,
  petalas: <>{tudo('#ffc4d6')}<g fill="#f0719c">{[[34, 60], [168, 74], [52, 142], [150, 150], [104, 22], [20, 104], [184, 122]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="11" ry="6" transform={`rotate(${x! * 7} ${x} ${y})`} />)}</g></>,
  chegada: <>{tudo('#efeae0')}<path fill="#5d5470" d={[...Array(8)].map((_, l) => [...Array(4)].map((__, c) => `M${c * 50 + (l % 2) * 25} ${l * 25}h25v25h-25z`).join('')).join('')} /></>,
  lago: <>{tudo('#bfe6f2')}<path fill="#7fae8f" d="M0 92q34-34 72-12 20-30 58-14 34-16 70 18v24H0z" /><path fill="#3f8fb5" d="M0 100h200v100H0z" /><path fill="#8fd0e6" d="M10 118h50v5H10zM136 114h52v5h-52zM4 150h40v5H4zM154 152h42v5h-42zM60 184h80v5H60z" /></>,
  noite: <>{tudo('#171a4a')}<path fill="#ffe9a8" d="M150 26a24 24 0 1 0 22 36 20 20 0 1 1-22-36z" /><g fill="#fff">{estrelinhas}</g></>,
  neve: <>{tudo('#8fc3e8')}<path fill="#5b76a8" d="M-10 170L86 34q14-14 28 0l96 136z" /><path fill="#fff" d="M54 80l32-46q14-14 28 0l32 46-16 14-14-12-16 18-16-18-14 12z" /><path fill="#e8f3fb" d="M0 168q50-22 100-6t100-8v46H0z" /></>,
  confete: <>{tudo('#5b2a86')}{[[30, 40, '#ffc933'], [70, 24, '#5cc0ee'], [120, 36, '#ff7aa8'], [168, 30, '#7ccf6a'], [22, 96, '#ff7aa8'], [178, 88, '#ffc933'], [34, 150, '#7ccf6a'], [172, 146, '#5cc0ee'], [90, 60, '#ff8a2b'], [140, 74, '#fff']].map(([x, y, c], i) => <rect key={i} x={x} y={y} width="16" height="9" rx="2" fill={String(c)} transform={`rotate(${i * 47} ${x} ${y})`} />)}</>,
  pista: <><path fill="#7cc4e8" d="M0 0h200v110H0z" /><path fill="#5a9a4e" d="M0 92q50-22 100 0t100 0v108H0z" /><path fill="#3a3542" d="M78 96h44l70 104H8z" /><path fill="#ffe9b8" d="M97 102h6l2 20H95zM93 134h14l4 30H89zM86 176h28l5 24H81z" /></>,
  castelo: <>{tudo('#f7a24a')}<circle cx="100" cy="62" r="46" fill="#ffd27a" /><path fill="#6a4a78" d="M0 200V70h12v12h12V70h12v12h12V70h12v52h20v-12h12v12h16v-12h12v12h20V70h12v12h12V70h12v12h12V70h12v130z" /><path fill="#ffd84a" d="M24 100q6-8 12 0v16H24zM164 100q6-8 12 0v16h-12z" /><path fill="#d41f4c" d="M28 70V40l24 9-20 8v13zM168 70V40l24 9-20 8v13z" /></>,
  farol: <>{tudo('#1b2f57')}<path fill="#ffe9a8" fillOpacity=".3" d="M158 48L0 4v66zM166 48l34-10v24z" /><path fill="#fff" d="M150 62h24l8 100h-40z" /><path fill="#d41f4c" d="M147.5 86h29l2 22h-33zM144 130h36l2 22h-40z" /><path fill="#ffc933" d="M150 40h24v20h-24z" /><path fill="#d41f4c" d="M146 40l16-16 16 16z" /><path fill="#2f7fb0" d="M0 160q25-16 50 0t50 0 50 0 50 0v40H0z" /></>,
  caderno: <>{tudo('#f4f5f0')}<path stroke="#a9c8dc" strokeWidth="2.5" d={[...Array(8)].map((_, i) => `M0 ${14 + i * 25}h200M${14 + i * 25} 0v200`).join('')} /><path fill="none" stroke="#e23a34" strokeWidth="4" d="M34 0v200" /><path fill="none" stroke="#3a3d44" strokeWidth="6" strokeLinecap="round" d="M8 150c-14-60 20-126 62-136s54 20 92 10 40 60 22 90 6 60-20 74" /></>,
  ponte: <>{tudo('#9bd3ec')}<path fill="#5a9a4e" d="M0 120q50-26 100-6t100-8v94H0z" /><path fill="#3a3542" d="M70 200l22-92h20l26 92z" /><path fill="#ffe9b8" d="M99 150h6l2 18H98zM97 178h9l2 22H96z" /><path fill="#8d93a8" d="M0 66h200v30H0zM14 96h20v62H14zM166 96h20v62h-20z" /><path fill="#e23a34" d="M0 60h200v9H0z" /><path fill="#fff" d="M20 60h20v9H20zM60 60h20v9H60zM100 60h20v9h-20zM140 60h20v9h-20zM180 60h20v9h-20z" /></>,
  traco: <>{tudo('#1d3a5c')}<path stroke="#33587f" strokeWidth="2" d={[...Array(8)].map((_, i) => `M0 ${14 + i * 25}h200M${14 + i * 25} 0v200`).join('')} /><path fill="none" stroke="#e08e10" strokeWidth="15" strokeLinejoin="round" d="M22 156C-8 92 40 10 92 28s54 18 82 2 34 60 12 92 4 62-40 58-96 28-124-24z" /><path fill="none" stroke="#ffd84a" strokeWidth="7" strokeLinejoin="round" d="M22 156C-8 92 40 10 92 28s54 18 82 2 34 60 12 92 4 62-40 58-96 28-124-24z" /></>,
  bambuzal: <>{tudo('#bfe6d8')}<g fill="#4d9a42"><path d="M6 0h20v200H6zM62 0h16v200H62zM126 0h16v200h-16zM174 0h20v200h-20z" /></g><g fill="#a8dc78"><path d="M6 0h7v200H6zM62 0h5v200h-5zM126 0h5v200h-5zM174 0h7v200h-7z" /></g><path fill="#2f7f58" d="M4 40h24v6H4zM4 104h24v6H4zM4 168h24v6H4zM60 22h20v6H60zM60 86h20v6H60zM60 150h20v6H60zM124 54h20v6h-20zM124 118h20v6h-20zM124 182h20v6h-20zM172 30h24v6h-24zM172 94h24v6h-24zM172 158h24v6h-24z" /><path fill="#7cc653" d="M78 24q26-10 40 10-26 8-40-10zM126 56q-26-8-38 10 24 10 38-10zM26 42q22-6 32 12-22 6-32-12zM174 96q-20-10-32 6 18 12 32-6z" /></>,
  lanternas: <>{tudo('#3a1d4f')}<path fill="none" stroke="#e9b23c" strokeWidth="3" d="M0 14q50 34 100 12t100-6M0 92q26 10 42 2M158 96q24 10 42-2" />{[[30, 46, 1], [100, 44, 0.8], [168, 42, 1], [22, 128, 0.85], [180, 128, 0.85], [58, 180, 0.7], [142, 180, 0.7]].map(([x, y, k]) => <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${k})`}><circle r="30" fill="#ffb050" opacity=".22" /><ellipse rx="19" ry="18" fill="#e23a34" /><ellipse rx="9" ry="18" fill="#ff7a4a" /><path fill="#ffc933" d="M-9-21H9v5H-9zM-9 16H9v5H-9z" /></g>)}</>,
  templo: <>{tudo('#28508c')}<g fill="#fff">{[[20, 20], [58, 44], [150, 16], [184, 52], [96, 12], [12, 84], [188, 100], [40, 110], [162, 90]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" />)}</g><path fill="#c92d20" d="M44 116h14v64H44zM142 116h14v64h-14zM30 104h140v14H30z" /><path fill="#eaf3ff" d="M8 108Q60 92 92 44h16q32 48 84 64l-6 8Q100 96 14 116z" /><path fill="#c6d8ee" d="M14 110q86-22 172 0v6q-86-20-172 0z" /><path fill="#eaf3ff" d="M0 172q50-14 100-4t100-4v36H0z" /></>,
  baia: <>{tudo('#8fd4f2')}<circle cx="150" cy="46" r="20" fill="#ffe68a" /><path fill="#6f9fb8" d="M0 112l40-44 34 32 30-40 44 50 24-22 28 26v20H0z" /><path fill="#1f9cc0" d="M0 116h200v84H0z" /><path fill="#c4442f" d="M44 62h9v62h-9zM147 62h9v62h-9zM0 104h200v6H0z" /><path fill="none" stroke="#c4442f" strokeWidth="3" d="M0 84Q24 92 48 64Q100 134 152 64Q176 92 200 84" /><path fill="#fff" opacity=".6" d="M20 142h40v4H20zM96 158h56v4H96zM40 180h50v4H40zM140 134h30v4h-30z" /></>,
  aeros: <>{tudo('#6a4a9a')}<path fill="#e8825a" d="M0 120h200v80H0z" /><path fill="#ffb86a" d="M0 150h200v50H0z" /><g fill="#fff" opacity=".35"><ellipse cx="40" cy="130" rx="46" ry="12" /><ellipse cx="160" cy="164" rx="56" ry="13" /><ellipse cx="150" cy="40" rx="40" ry="10" /></g><g fill="none" stroke="#ffc933"><circle cx="100" cy="100" r="82" strokeWidth="9" /><circle cx="34" cy="44" r="22" strokeWidth="6" /><circle cx="172" cy="38" r="15" strokeWidth="5" /></g></>,
  pegadas: <>{tudo('#2f8f83')}<g fill="#57b8a8">{[[34, 44, -20], [164, 40, 24], [22, 114, -30], [178, 116, 30], [54, 172, -14], [148, 172, 16], [100, 20, 0]].map(([x, y, g]) => <g key={x} transform={`translate(${x} ${y}) rotate(${g})`}><ellipse cy="6" rx="11" ry="9" /><circle cx="-13" cy="-6" r="5" /><circle cx="-5" cy="-12" r="5" /><circle cx="5" cy="-12" r="5" /><circle cx="13" cy="-6" r="5" /></g>)}</g></>,
  mata: <>{tudo('#0f5c43')}<path fill="#2f9a5b" d="M-10 90Q50 40 70-10 20 0-10 40zM210 90Q150 40 130-10q50 10 80 50zM-10 190q60-20 60-90Q10 110-10 150zM210 190q-60-20-60-90 40 10 60 50z" /><path fill="#7ccf6a" d="M0 200q10-50 50-60 0 40-14 60zM200 200q-10-50-50-60 0 40 14 60z" /></>,
};

const florzinha = (x: number, y: number, k: number, cor: string) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`}><g fill={cor}>{[0, 72, 144, 216, 288].map(g => <ellipse key={g} cy="-9" rx="7" ry="9" transform={`rotate(${g})`} />)}</g><circle r="5" fill="#ffc933" /></g>;
/** O que vai na cabeça: zero no alto dela, cem de largura. O contorno branco é posto por quem desenha. */
export const CHAPEU: Record<string, ReactNode> = {
  bone: <><path fill="#d41f4c" d="M-46 10C-46-36 46-36 46 10z" /><path fill="#a3173c" d="M-4-25q2 18 0 35h-6q2-18 0-35z" /><path fill="#8f1233" d="M-10 4h72q16 2 14 12-40-6-86-2z" /><circle cy="-25" r="5" fill="#ffe9b8" /></>,
  festa: <><path fill="#5cc0ee" d="M-30 10L0-54 30 10Q0 20-30 10z" /><path fill="#ffc933" d="M-22-6l33-24 5 11-42 27zM-11-32l13-9 5 11-24 16z" /><circle cy="-54" r="10" fill="#d41f4c" /></>,
  palha: <><ellipse cy="6" rx="76" ry="16" fill="#d9a441" /><path fill="#f0c463" d="M-42 4c0-50 84-50 84 0Q0 14-42 4z" /><path fill="#d41f4c" d="M-43 4q-1-10 2-16 41 12 82 0 3 6 2 16-43 12-86 0z" /></>,
  pescador: <><path fill="#e0a91f" d="M-66 14q16-18 26-22h80q10 4 26 22-66-14-132 0z" /><path fill="#ffc933" d="M-40-6c2-42 78-42 80 0Q0 4-40-6z" /><path fill="#b8820e" d="M-41-10Q0 0 41-10l1 8Q0 8-42-2z" /></>,
  chama: <><path fill="#e2461f" d="M0 14c-34 0-38-32-22-50 2 12 8 14 12 10-6-20 4-32 16-42 0 20 26 26 26 52 0 18-14 30-32 30z" /><path fill="#ffc933" d="M0 12c-16 0-18-16-8-28 4 8 8 4 8-8 10 8 18 14 16 24-1 8-8 12-16 12z" /></>,
  marinheiro: <><path fill="#fff" d="M-44-6c-14-34 102-34 88 0z" /><path fill="#c9d6ea" d="M-44-6q-3-9 3-15 41 10 82 0 6 6 3 15z" /><path fill="#1f3f7a" d="M-46-8h92v16Q0 18-46 8z" /><path fill="#ffc933" d="M-3-6h6v5h6v5H3v6h-6V4h-6v-5h6z" /></>,
  arqueiro: <><path fill="#2f7d46" d="M-52 12C-40-12-30-34 6-36c24 0 36 20 58 34-20 8-30 6-46 8z" /><path fill="#205a31" d="M-54 14q50-16 118-16 2 8-6 10-60-2-108 14-8-2-4-8z" /><path fill="#d41f4c" d="M-14-10c-18-18-26-32-24-46 16 6 26 22 30 42z" /></>,
  laco: <g transform="translate(24 0) rotate(14)"><path fill="#ff7aa8" d="M0 0C-14-24-40-24-38-4S-14 18 0 6C14 18 40 14 38-4S14-24 0 0z" /><path fill="#d9487c" d="M-9 2l-20-8 18 14zM9 2l20-8-18 14z" /><rect x="-9" y="-8" width="18" height="20" rx="7" fill="#d9487c" /></g>,
  coroa: <><path fill="#ffc933" d="M-40 10l-8-44 26 20L0-46l22 32 26-20-8 44Q0 20-40 10z" /><path fill="#e59a12" d="M-41 2Q0 12 41 2l-1 9Q0 21-40 11z" /><circle cy="-46" r="6" fill="#d41f4c" /><circle cx="-48" cy="-34" r="5" fill="#5cc0ee" /><circle cx="48" cy="-34" r="5" fill="#5cc0ee" /></>,
  mago: <><path fill="#4a3bb0" d="M-34 8C-22-24-18-44 14-58c-4 10 2 14 10 16-6 14 4 34 12 50Q0 18-34 8z" /><path fill="#33268a" d="M-62 12q62-20 124 0-6 12-62 12t-62-12z" /><path fill="#ffd84a" d="M-6-26l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1zM14-10l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" /></>,
  floral: <><path fill="none" stroke="#3f9a5c" strokeWidth="8" strokeLinecap="round" d="M-46 12Q0-16 46 12" />{florzinha(-42, 8, 0.95, '#ff9dc0')}{florzinha(-22, -2, 1.05, '#ffd9a0')}{florzinha(0, -5, 1.2, '#ff7aa8')}{florzinha(22, -2, 1.05, '#bfe0ff')}{florzinha(42, 8, 0.95, '#ff9dc0')}</>,
  fone: <><path fill="none" stroke="#2b2233" strokeWidth="11" strokeLinecap="round" d="M-52 40C-58-26 58-26 52 40" /><rect x="-66" y="26" width="22" height="38" rx="10" fill="#d41f4c" /><rect x="44" y="26" width="22" height="38" rx="10" fill="#d41f4c" /><path fill="#ff8aa6" d="M-60 34h5v18h-5zM55 34h5v18h-5z" /></>,
  elmo: <><path fill="#9aa6b8" d="M-48 16C-52-46 52-46 48 16z" /><path fill="#dfe5ee" d="M-34 6C-36-26-14-32-6-33l-4 41z" /><path fill="#d41f4c" d="M-6-32C-10-60 34-66 48-46 34-50 18-46 10-30z" /><path fill="#ffc933" d="M-50 10Q0-4 50 10v10Q0 6-50 20z" /></>,
  capacete: <><path fill="#d41f4c" d="M-50 20C-56-52 56-52 50 20z" /><path fill="#fff" d="M-10-34h20v40h-20z" /><path fill="#1a1022" d="M-46 4Q0-12 46 4l2 14Q0 2-48 18z" /><path fill="#8adcf5" d="M-36 4Q-14-3 4-3l-6 6Q-20 4-35 10z" /></>,
  quepe: <><path fill="#fff" d="M-40-4c-26-20-12-38 6-40h68c18 2 32 20 6 40z" /><path fill="#14264a" d="M-42-8h84v16Q0 18-42 8z" /><path fill="#0c1730" d="M-42 8Q0 18 42 8q8 14-6 18-36-10-72 0-14-4-6-18z" /><path fill="#ffc933" d="M0-34l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" /></>,
  lapis: <g transform="translate(34 10) rotate(-24)"><path fill="#ffc933" d="M-44-8h62v16h-62z" /><path fill="#e59a12" d="M-44 2h62v6h-62z" /><path fill="#ff8aa6" d="M-58-8h10v16h-10q-5-8 0-16z" /><path fill="#c9d2e0" d="M-48-8h6v16h-6z" /><path fill="#ffe0b0" d="M18-8L38 0 18 8z" /><path fill="#2b2233" d="M31-2.8L38 0l-7 2.800z" /></g>,
  viseira: <><path fill="#1d3a5c" d="M-48 10C-44-14 44-14 48 10q-48-14-96 0z" /><path fill="#ffc933" d="M-49 12Q0-6 49 12l-1 9Q0 4-48 21z" /><path fill="#5cc0ee" d="M-44 18Q0 2 44 18c16 6 22 14 20 18-40-14-88-14-128 0-2-4 4-12 20-18z" /><path fill="#bfeaf7" d="M-36 21Q-10 12 8 12l-8 9q-22 0-40 6z" /></>,
  louros: <><path fill="none" stroke="#a87a10" strokeWidth="5" strokeLinecap="round" d="M-46 18Q-40-20-6-26M46 18Q40-20 6-26" />{[[-50, 10, -14], [-46, -6, 8], [-37, -20, 28], [-23, -30, 52], [50, 10, 14], [46, -6, -8], [37, -20, -28], [23, -30, -52]].map(([x, y, g]) => <path key={x} fill="#ffc933" transform={`translate(${x} ${y}) rotate(${g})`} d="M0 10C-11 2-9-12 0-20 9-12 11 2 0 10z" />)}<circle cy="-28" r="6" fill="#d41f4c" /></>,
  coque: <><path fill="#2b2233" d="M-46 18C-46-18-24-30 0-30s46 12 46 48Q0-2-46 18z" /><path fill="#4a3a55" d="M-34 4C-30-14-16-20-4-22 -16-12-24-2-26 6z" /><ellipse cy="-40" rx="17" ry="14" fill="#2b2233" /><path fill="#e23a34" d="M-14-32h28v8h-28z" /><path fill="none" stroke="#ffc933" strokeWidth="4" strokeLinecap="round" d="M-30-46L30-34" /><circle cx="-31" cy="-46" r="5" fill="#e23a34" /></>,
  kabuto: <><path fill="#8f1a18" d="M-46 6C-62 16-68 30-66 42-52 40-42 30-40 18zM46 6C62 16 68 30 66 42 52 40 42 30 40 18z" /><path fill="#2c2636" d="M-48 16C-52-46 52-46 48 16Q0-2-48 16z" /><path fill="#4a4258" d="M-34 4C-34-20-18-28-6-30L-10 0z" /><path fill="#d0281e" d="M-52 14Q0-10 52 14l-3 10Q0 4-49 24z" /><path fill="#ffc933" d="M-5-8C-32-14-44-36-38-64-28-46-16-36 0-32 16-36 28-46 38-64 44-36 32-14 5-8z" /><circle cy="-14" r="10" fill="#e59a12" /><circle cy="-15" r="6.500" fill="#ffe68a" /></>,
  aviador: <><path fill="#7a4a24" d="M-50 30C-58-22-28-40 0-40s58 18 50 70l-12 6C38 8 24-6 0-6S-38 8-38 36z" /><path fill="#9a6434" d="M-34-14C-28-30-14-35 0-36v8c-12 1-22 5-26 18z" /><path fill="#2b2233" d="M-42-20h84v12h-84z" /><circle cx="-17" cy="-14" r="16" fill="#ffc933" /><circle cx="17" cy="-14" r="16" fill="#ffc933" /><circle cx="-17" cy="-14" r="11" fill="#5cc0ee" /><circle cx="17" cy="-14" r="11" fill="#5cc0ee" /><path fill="#fff" d="M-24-18l8-6 3 3-8 7zM10-18l8-6 3 3-8 7z" /></>,
  asas: <><path fill="#1f3a6e" d="M-48 2C-58-36-26-44 0-44s58 8 48 46Q0-16-48 2z" /><path fill="#16294f" d="M-48 2Q0-18 48 2l-2 10Q0-6-46 12z" /><path fill="#ffc933" d="M-8-26C-20-34-34-34-42-28c4 2 6 4 8 8 4 0 6 2 8 6 6-2 12-2 18 0zM8-26C20-34 34-34 42-28c-4 2-6 4-8 8-4 0-6 2-8 6-6-2-12-2-18 0z" /><circle cy="-20" r="10" fill="#e59a12" /><circle cy="-21" r="6" fill="#ffe68a" /></>,
  flor: <g transform="translate(38 -3)"><g fill="#ff9dc0">{[0, 72, 144, 216, 288].map(g => <ellipse key={g} cy="-17" rx="12" ry="16" transform={`rotate(${g})`} />)}</g><circle r="9" fill="#ffc933" /></g>,
  faixa: <><path fill="#8f1233" d="M42 14l32-6-8 14 14 10-36-6z" /><path fill="#d41f4c" d="M-49 12Q0-8 49 12l-1 18Q0 10-48 30z" /></>,
};
/** Estes ocupam pouco espaço no alto: com eles, o bicho não precisa encolher. */
export const BAIXOS = new Set(['nada', 'oculos', 'faixa', 'flor', 'laco', 'floral', 'fone', 'lapis', 'viseira']);

const lente = (x: number, w: number) => <g key={x} transform={`translate(${x}) scale(${w / 20})`}><path fill="#1a1022" d="M-20-12Q0-17 20-12C21 6 14 16 0 16S-21 6-20-12z" /><path fill="#4b3a66" d="M-16-9Q0-13 16-9 16-3 14 1-2-5-16 0z" /><path fill="#fff" fillOpacity=".85" d="M-11-8l7-1-7 14-4-6z" /></g>;
/** De frente, duas lentes na distância dos olhos. De lado, uma lente e a perna indo para trás da cabeça. */
export function Oculos({ corpo }: { corpo: Corpo }) {
  const [x, y, d, w] = corpo.olhos, h = corpo.haste;
  return (
    <g transform={`translate(${x} ${y})`}>
      {h ? <path fill="none" stroke="#1a1022" strokeWidth={w * 0.3} strokeLinecap="round" d={`M${h * w * 0.8} ${-w * 0.4}l${h * w * 0.95} ${-w * 0.1}`} />
        : <path fill="none" stroke="#1a1022" strokeWidth={w * 0.3} strokeLinecap="round" d={`M${-d / 2 + w * 0.8} ${-w * 0.3}Q0 ${-w * 0.75} ${d / 2 - w * 0.8} ${-w * 0.3}`} />}
      {h ? lente(0, w) : [lente(-d / 2, w), lente(d / 2, w)]}
    </g>
  );
}

/** De perfil só um lado do fone aparece: fica atrás do olho, com a haste subindo até o alto da cabeça. */
export function FoneDeLado({ corpo }: { corpo: Corpo }) {
  const [x, y, , w] = corpo.olhos, tras = x + corpo.haste! * w * 1.75, topo = corpo.chapeu[1] - 2, k = w / 19;
  return (
    <>
      <path fill="none" stroke="#2b2233" strokeWidth={8 * k} strokeLinecap="round" d={`M${tras} ${y}Q${tras - corpo.haste! * w * 0.1} ${topo + 4} ${tras - corpo.haste! * w * 1.1} ${topo}`} />
      <circle cx={tras} cy={y + 4 * k} r={14 * k} fill="#d41f4c" /><circle cx={tras} cy={y + 4 * k} r={7 * k} fill="#ff8aa6" />
    </>
  );
}

const aro = (cor: string) => <circle cx="100" cy="100" r="92" stroke={cor} />;
const volta = (n: number, desenho: (i: number) => ReactNode) => <g stroke="none">{[...Array(n)].map((_, i) => <g key={i} transform={`rotate(${i * 360 / n} 100 100) translate(100 8)`}>{desenho(i)}</g>)}</g>;
export const ANEL: Record<string, ReactNode> = {
  papel: aro('#fff'),
  muralha: <>{aro('#8d93a3')}<circle cx="100" cy="100" r="86.5" stroke="#666c7c" strokeWidth="5" />{volta(20, i => <path fill={i % 2 ? '#b9bfcc' : '#a3a9b8'} d="M-11-7h22v11h-22z" />)}</>,
  selo: <>{aro('#5cc0ee')}{volta(24, () => <circle cy="-6" r="7" fill="#fff" />)}<circle cx="100" cy="100" r="87" stroke="#fff" strokeWidth="5" /></>,
  tracos: <>{aro('#2b0f3a')}<circle cx="100" cy="100" r="92" stroke="#ffe9b8" strokeWidth="5" strokeDasharray="14.12 10" /></>,
  pneu: <>{aro('#2a2730')}{volta(28, () => <path fill="#55515f" d="M-5-8h6l4 13h-6z" />)}<circle cx="100" cy="100" r="85" stroke="#d8d5de" strokeWidth="3" /></>,
  boia: <>{aro('#fff')}<circle cx="100" cy="100" r="92" stroke="#e23a34" strokeDasharray="72.26 72.26" strokeDashoffset="36.13" />{volta(8, () => <path fill="#2b0f3a" fillOpacity=".25" d="M-1.5-8h3V8h-3z" />)}</>,
  brasas: <>{aro('#8f1f12')}<circle cx="100" cy="100" r="92" stroke="#ff8a2b" strokeWidth="9" strokeDasharray="3 13 18 14.17" strokeLinecap="round" /></>,
  ouro: <>{aro('#e59a12')}<circle cx="100" cy="100" r="94" stroke="#ffe27a" strokeWidth="6" />{volta(4, () => <path fill="#fff6cf" d="M0-8l2.5 5.5L8 0 2.5 2.5 0 8l-2.5-5.5L-8 0l5.5-2.5z" />)}</>,
  ondas: <>{aro('#1f5f9a')}{volta(18, () => <path fill="#9be4f5" d="M-14 5C-8-9 4-9 6-1c-4-3-8-1-6 3 3 4 9 4 13 2-6 6-20 5-27 1z" />)}</>,
  rosa: <>{aro('#f0719c')}{volta(16, i => i % 2 ? <circle r="3.5" fill="#fff" /> : florzinha(0, 0, 0.5, '#fff'))}</>,
  trevos: <>{aro('#1f6b3f')}{volta(12, i => i % 3 ? <circle r="3" fill="#7ccf6a" /> : <g fill="#8fe07a">{[0, 90, 180, 270].map(g => <circle key={g} cy="-4.5" r="4.6" transform={`rotate(${g + 45})`} />)}</g>)}</>,
  jardim: <>{aro('#3f9a5c')}{volta(12, i => florzinha(0, 0, 0.62, i % 2 ? '#ff9dc0' : '#fff'))}</>,
  estrelas: <>{aro('#2b1a5e')}{volta(10, () => <path fill="#ffd84a" d="M0-9l2.6 5.8 6.2.6-4.7 4.2 1.4 6.2L0 4.6l-5.5 3.2 1.4-6.2-4.7-4.2 6.2-.6z" />)}</>,
  zebra: <>{aro('#fff')}<circle cx="100" cy="100" r="92" stroke="#e23a34" strokeDasharray="24.09 24.09" /><circle cx="100" cy="100" r="84.5" stroke="#3a3542" strokeWidth="3" /></>,
  regua: <>{aro('#ffd76b')}{volta(48, i => <path fill="#6b4a10" d={i % 4 ? 'M-1-8h2v7h-2z' : 'M-1.5-8h3V5h-3z'} />)}<circle cx="100" cy="100" r="84.500" stroke="#c98a12" strokeWidth="3" /></>,
  bambu: <>{aro('#4d9a42')}<circle cx="100" cy="100" r="95" stroke="#a8dc78" strokeWidth="4" />{volta(12, () => <path fill="#2f7f58" d="M-3-9h6V9h-6z" />)}</>,
  corte: <>{aro('#1b1622')}<circle cx="100" cy="100" r="92" stroke="#d0281e" strokeWidth="8" />{volta(8, () => <path fill="#eef2f8" d="M-16 5Q2 2 16-8 6 8-16 5z" />)}</>,
  folhas: <>{aro('#2f5a3a')}{volta(24, i => <path fill={i % 2 ? '#ffc933' : '#ffe68a'} d="M-11 3Q0-10 12-3 0 8-11 3z" />)}</>,
  alvo: <>{aro('#ffc933')}<circle cx="100" cy="100" r="95" stroke="#e59a12" strokeWidth="4" />{volta(16, i => <path fill={i % 2 ? '#fff' : '#d0281e'} d="M-6-5H6V5H-6z" />)}</>,
  helice: <>{aro('#2f5f8a')}{volta(8, () => <><path fill="#e6edf5" d="M-17-3Q-8-8 0-2 8-8 17-3 8 8 0 2-8 8-17-3z" /><circle r="3.500" fill="#d0281e" /></>)}</>,
  nuvens: <>{aro('#5cb8e6')}{volta(10, () => <g fill="#fff"><circle cx="-9" cy="2" r="6" /><circle cx="0" cy="-2" r="8" /><circle cx="9" cy="2" r="6" /><path d="M-10 1h20v7h-20z" /></g>)}</>,
  penas: <>{aro('#4a4258')}{volta(20, i => <path fill={i % 2 ? '#eef2f8' : '#8f879f'} d="M-9 6Q-6-8 9-9 8 4-9 6z" />)}</>,
  arco: <>{['#d41f4c', '#ff8a2b', '#ffc933', '#3f9a5c', '#2f7fd0', '#8a4ab0'].map((c, i) => <circle key={c} cx="100" cy="100" r="92" stroke={c} strokeDasharray="96.4 481.6" strokeDashoffset={-96.4 * i} />)}</>,
};
