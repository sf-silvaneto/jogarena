import type { ReactNode } from 'react';
import { abrirAvatar } from '../../jogos/avatar';
import { useGuardado } from './desafio';

/** Onde cada desenho tem o alto da cabeça (x, y, largura) e os olhos (x, y, distância; zero quando está de lado). */
const CABECAS: Record<string, [number, number, number, number, number, number]> = {
  caramelo: [102, 46, 88, 0, 0, 0], capivara: [100, 30, 90, 100, 84, 64], onca: [100, 42, 100, 100, 98, 48], tucano: [74, 42, 80, 78, 82, 0], tatu: [100, 44, 90, 100, 121, 29], boto: [84, 62, 66, 69, 93, 0],
  jabuti: [168, 92, 40, 174, 110, 0], arara: [82, 40, 82, 96, 76, 0], coruja: [100, 38, 104, 100, 90, 56], lobo: [100, 54, 84, 100, 98, 48], tamandua: [100, 42, 78, 100, 84, 56], preguica: [100, 38, 96, 100, 102, 52],
  quati: [100, 48, 80, 100, 90, 48], jaguatirica: [100, 50, 94, 100, 100, 50], mico: [100, 44, 96, 100, 98, 36], sabia: [100, 38, 88, 100, 82, 52], bemtevi: [100, 38, 88, 100, 82, 52], jacare: [100, 58, 74, 100, 60, 68],
  'peixe-boi': [100, 38, 86, 100, 84, 60], perereca: [100, 66, 70, 100, 64, 84], guara: [90, 34, 58, 90, 58, 0], harpia: [100, 44, 84, 100, 86, 48], anta: [100, 44, 80, 100, 90, 56], cutia: [100, 52, 80, 100, 94, 52],
  ariranha: [100, 48, 92, 100, 90, 56], tartaruga: [100, 28, 50, 100, 50, 24], guaiamum: [100, 42, 56, 100, 54, 34], baleia: [96, 64, 84, 58, 96, 0], 'urubu-rei': [100, 32, 72, 100, 70, 40], sucuri: [100, 40, 68, 100, 68, 40],
  borboleta: [100, 60, 34, 100, 72, 14], sagui: [100, 44, 86, 100, 104, 40],
};
const FUNDO: Record<string, ReactNode> = {
  uva: <path fill="#6b3a8c" d="M0 0h200v200H0z" />, goiaba: <path fill="#d92c57" d="M0 0h200v200H0z" />, ceu: <path fill="#5cc0ee" d="M0 0h200v200H0z" />, folha: <path fill="#3f9a5c" d="M0 0h200v200H0z" />,
  fogueira: <><path fill="#3a1430" d="M0 0h200v200H0z" /><path fill="#e2461f" d="M0 200V96q18 34 32-20 14 60 36-6 14 40 32-26 18 66 34 24 18 56 36 8 12 46 30 20v104z" /><path fill="#ffa02e" d="M0 200v-54q20 30 36-10 14 40 34 0 14 28 30-16 16 44 34 14 16 30 34 4 14 26 32 12v50z" /></>,
  serra: <><path fill="#ffd27a" d="M0 0h200v200H0z" /><circle cx="150" cy="52" r="22" fill="#fff3d0" /><path fill="#c56a3a" d="M0 130l50-52 40 40 46-60 64 66v76H0z" /><path fill="#8f3f22" d="M0 166q50-32 100-6t100-10v50H0z" /></>,
  mar: <><path fill="#22406b" d="M0 0h200v200H0z" /><path fill="#2f7fb0" d="M0 96q25-18 50 0t50 0 50 0 50 0v104H0z" /><path fill="#5cc0dc" d="M0 138q25-18 50 0t50 0 50 0 50 0v62H0z" /></>,
  petalas: <><path fill="#ffc4d6" d="M0 0h200v200H0z" /><g fill="#f0719c">{[[34, 60], [168, 74], [52, 142], [150, 150], [104, 22], [20, 104], [184, 122]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="11" ry="6" transform={`rotate(${x! * 7} ${x} ${y})`} />)}</g></>,
  noite: <><path fill="#171a4a" d="M0 0h200v200H0z" /><path fill="#ffe9a8" d="M150 26a24 24 0 1 0 22 36 20 20 0 1 1-22-36z" /><g fill="#fff">{[[36, 62], [70, 28], [24, 112], [178, 104], [168, 148], [44, 156], [112, 20]].map(([x, y]) => <path key={x} d={`M${x} ${y! - 7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z`} />)}</g></>,
  confete: <><path fill="#5b2a86" d="M0 0h200v200H0z" />{[[30, 40, '#ffc933'], [70, 24, '#5cc0ee'], [120, 36, '#ff7aa8'], [168, 30, '#7ccf6a'], [22, 96, '#ff7aa8'], [178, 88, '#ffc933'], [34, 150, '#7ccf6a'], [172, 146, '#5cc0ee'], [90, 60, '#ff8a2b'], [140, 74, '#fff']].map(([x, y, c], i) => <rect key={i} x={x} y={y} width="16" height="9" rx="2" fill={String(c)} transform={`rotate(${i * 47} ${x} ${y})`} />)}</>,
  pista: <><path fill="#7cc4e8" d="M0 0h200v110H0z" /><path fill="#5a9a4e" d="M0 92q50-22 100 0t100 0v108H0z" /><path fill="#3a3542" d="M78 96h44l70 104H8z" /><path fill="#ffe9b8" d="M97 102h6l2 20H95zM93 134h14l4 30H89zM86 176h28l5 24H81z" /></>,
  mata: <><path fill="#0f5c43" d="M0 0h200v200H0z" /><path fill="#2f9a5b" d="M-10 90Q50 40 70-10 20 0-10 40zM210 90Q150 40 130-10q50 10 80 50zM-10 190q60-20 60-90Q10 110-10 150zM210 190q-60-20-60-90 40 10 60 50z" /><path fill="#7ccf6a" d="M0 200q10-50 50-60 0 40-14 60zM200 200q-10-50-50-60 0 40 14 60z" /></>,
};
/** Chapéus: zero no alto da cabeça, cem de largura. */
const CHAPEU: Record<string, ReactNode> = {
  bone: <><path fill="#d41f4c" d="M-46 10C-46-34 46-34 46 10z" /><path fill="#8f1233" d="M-10 4h72q16 2 14 12-40-6-86-2z" /><circle cy="-24" r="5" fill="#ffe9b8" /><path fill="#ffe9b8" d="M-16-14h24v14h-24z" /></>,
  festa: <><path fill="#5cc0ee" d="M-30 10L0-62 30 10Q0 20-30 10z" /><path fill="#ffc933" d="M-22-8l34-24 5 12-43 28zM-10-37l13-9 5 12-23 15z" /><circle cy="-62" r="10" fill="#d41f4c" /></>,
  palha: <><ellipse cy="6" rx="78" ry="16" fill="#d9a441" /><path fill="#f0c463" d="M-42 4c0-50 84-50 84 0Q0 14-42 4z" /><path fill="#d41f4c" d="M-43 4q-1-10 2-16 41 12 82 0 3 6 2 16-43 12-86 0z" /></>,
  chama: <><path fill="#e2461f" d="M0 14c-34 0-38-32-22-50 2 12 8 14 12 10-6-20 4-36 16-46 0 20 26 30 26 56 0 18-14 30-32 30z" /><path fill="#ffc933" d="M0 12c-16 0-18-16-8-28 4 8 8 4 8-8 10 8 18 14 16 24-1 8-8 12-16 12z" /></>,
  marinheiro: <><path fill="#fff" d="M-44-6c-14-34 102-34 88 0z" /><path fill="#1f3f7a" d="M-46-8h92v16Q0 18-46 8z" /><path fill="#ffc933" d="M-3-6h6v5h6v5H3v6h-6V4h-6v-5h6z" /></>,
  coroa: <><path fill="#ffc933" d="M-40 10l-8-46 26 20L0-50l22 34 26-20-8 46Q0 20-40 10z" /><path fill="#e59a12" d="M-41 2Q0 12 41 2l-1 9Q0 21-40 11z" /><circle cy="-50" r="6" fill="#d41f4c" /><circle cx="-48" cy="-36" r="5" fill="#5cc0ee" /><circle cx="48" cy="-36" r="5" fill="#5cc0ee" /></>,
  elmo: <><path fill="#9aa6b8" d="M-48 16C-52-46 52-46 48 16z" /><path fill="#dfe5ee" d="M-34 6C-36-26-14-32-6-33l-4 41z" /><path fill="#d41f4c" d="M-6-32C-10-66 34-72 48-50 34-54 18-48 10-30z" /><path fill="#ffc933" d="M-50 10Q0-4 50 10v10Q0 6-50 20z" /></>,
  capacete: <><path fill="#d41f4c" d="M-50 20C-56-52 56-52 50 20z" /><path fill="#fff" d="M-10-34h20v40h-20z" /><path fill="#1a1022" d="M-46 4Q0-12 46 4l2 14Q0 2-48 18z" /><path fill="#8adcf5" d="M-36 4Q-14-3 4-3l-6 6Q-20 4-35 10z" /></>,
  quepe: <><path fill="#fff" d="M-40-4c-26-20-12-38 6-40h68c18 2 32 20 6 40z" /><path fill="#14264a" d="M-42-8h84v16Q0 18-42 8z" /><path fill="#0c1730" d="M-42 8Q0 18 42 8q8 14-6 18-36-10-72 0-14-4-6-18z" /><path fill="#ffc933" d="M0-30l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" /></>,
  flor: <g transform="translate(34 6)"><g fill="#ff9dc0">{[0, 72, 144, 216, 288].map(g => <ellipse key={g} cy="-17" rx="12" ry="16" transform={`rotate(${g})`} />)}</g><circle r="9" fill="#ffc933" /></g>,
  faixa: <><path fill="#8f1233" d="M42 14l32-6-8 14 14 10-36-6z" /><path fill="#d41f4c" d="M-49 12Q0-8 49 12l-1 18Q0 10-48 30z" /></>,
};
const ANEL: Record<string, ReactNode> = {
  papel: <circle cx="100" cy="100" r="92" stroke="#fff" />, tracos: <><circle cx="100" cy="100" r="92" stroke="#2b0f3a" /><circle cx="100" cy="100" r="92" stroke="#ffe9b8" strokeWidth="5" strokeDasharray="14 10" /></>,
  brasas: <><circle cx="100" cy="100" r="92" stroke="#8f1f12" /><circle cx="100" cy="100" r="92" stroke="#ff8a2b" strokeWidth="9" strokeDasharray="3 13 18 13" strokeLinecap="round" /></>, ouro: <><circle cx="100" cy="100" r="92" stroke="#e59a12" /><circle cx="100" cy="100" r="94" stroke="#ffe27a" strokeWidth="6" /></>,
  ondas: <><circle cx="100" cy="100" r="92" stroke="#1f5f9a" /><circle cx="100" cy="100" r="92" stroke="#9be4f5" strokeWidth="8" strokeDasharray="22 14" strokeLinecap="round" /></>, rosa: <><circle cx="100" cy="100" r="92" stroke="#f0719c" /><circle cx="100" cy="100" r="92" stroke="#fff" strokeWidth="9" strokeDasharray="1 20" strokeLinecap="round" /></>,
  jardim: <><circle cx="100" cy="100" r="92" stroke="#3f9a5c" /><g stroke="none">{[...Array(12)].map((_, i) => <g key={i} transform={`rotate(${i * 30} 100 100) translate(100 8)`}><circle r="9" fill={i % 2 ? '#ff9dc0' : '#fff'} /><circle r="3.5" fill="#ffc933" /></g>)}</g></>,
  estrelas: <><circle cx="100" cy="100" r="92" stroke="#2b1a5e" /><g stroke="none" fill="#ffd84a">{[...Array(10)].map((_, i) => <path key={i} transform={`rotate(${i * 36} 100 100) translate(100 8)`} d="M0-9l2.6 5.8 6.2.6-4.7 4.2 1.4 6.2L0 4.6l-5.5 3.2 1.4-6.2-4.7-4.2 6.2-.6z" />)}</g></>,
  arco: <>{['#d41f4c', '#ff8a2b', '#ffc933', '#3f9a5c', '#2f7fd0', '#8a4ab0'].map((c, i) => <circle key={c} cx="100" cy="100" r="92" stroke={c} strokeDasharray="96.4 481.6" strokeDashoffset={-96.4 * i} />)}</>,
};

/** Só enfeite: quem usa escreve o nome da pessoa ao lado. */
export function Avatar({ valor, tamanho = 96, solto }: { valor: string; tamanho?: number; solto?: boolean }) {
  const a = abrirAvatar(valor), [x, y, l, ox, oy, od] = CABECAS[a.bicho] ?? CABECAS.caramelo!, lente = od ? Math.min(od * 0.46, 25) : 17;
  return (
    <svg className={solto ? 'avatar' : 'avatar redondo'} viewBox="0 0 200 200" width={tamanho} height={tamanho} aria-hidden="true">
      {FUNDO[a.fundo]}
      <g transform="translate(26 40) scale(.74)">
        <image href={a.bicho === 'caramelo' ? '/img/caramelo.svg' : `/img/cartas/${a.bicho}.svg`} width="200" height="200" />
        {a.enfeite === 'oculos' && (
          <g transform={a.bicho === 'caramelo' ? 'translate(86 86)' : `translate(${ox} ${oy})`} fill="#1a1022" stroke="#1a1022" strokeWidth="7" strokeLinecap="round">
            {(od ? [-od / 2, od / 2] : a.bicho === 'caramelo' ? [-20, 22] : [0]).map(d => <g key={d}><rect x={d - lente} y={-lente * 0.7} width={lente * 2} height={lente * 1.5} rx={lente * 0.5} stroke="none" /><path d={`M${d - lente * 0.5} ${-lente * 0.25}l${lente * 0.5} ${lente * 0.1}`} stroke="#fff" strokeWidth="4" /></g>)}
            {od > 0 && <path d={`M${-od / 2} ${-lente * 0.4}H${od / 2}`} />}
          </g>
        )}
        {CHAPEU[a.enfeite] && <g transform={`translate(${x} ${y + 4}) scale(${l / 100})`}>{CHAPEU[a.enfeite]}</g>}
      </g>
      {!solto && <g fill="none" strokeWidth="16">{ANEL[a.moldura]}</g>}
    </svg>
  );
}
export const useMeuAvatar = () => useGuardado('jogarena.avatar');
