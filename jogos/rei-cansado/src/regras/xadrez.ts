// As regras do xadrez, completas e rápidas: servem à partida, ao computador e à ferramenta que gera os desafios.
// Casas de 0 (a1) a 63 (h8). Peça branca em maiúscula, preta em minúscula.
export type Cor = 'w' | 'b';
export interface Jogada { de: number; para: number; vira?: string; roque?: boolean; passando?: boolean; come?: string }
export interface Posicao { casas: string[]; vez: Cor; roques: string; passagem: number; meios: number }

const DIAG: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]], RETA: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const CAVALO: [number, number][] = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], TODAS = [...DIAG, ...RETA];
/** Para cada casa, os raios e os saltos já calculados. */
const raios = (dirs: [number, number][], longe: boolean) => Array.from({ length: 64 }, (_, i) => dirs.map(([dx, dy]) => {
  const l: number[] = []; for (let x = (i % 8) + dx, y = (i >> 3) + dy; x >= 0 && x < 8 && y >= 0 && y < 8; x += dx, y += dy) { l.push(y * 8 + x); if (!longe) break; }
  return l;
}).filter(l => l.length));
const R_DIAG = raios(DIAG, true), R_RETA = raios(RETA, true), R_TODAS = raios(TODAS, true), P_CAVALO = raios(CAVALO, false), P_REI = raios(TODAS, false);

export const corDe = (p: string): Cor | '' => !p ? '' : p < 'a' ? 'w' : 'b';
export const outra = (c: Cor): Cor => c === 'w' ? 'b' : 'w';
export const nomeDaCasa = (i: number) => 'abcdefgh'[i % 8]! + ((i >> 3) + 1);
export const casaDe = (s: string) => (Number(s[1]) - 1) * 8 + s.charCodeAt(0) - 97;
export const texto = (j: Jogada) => nomeDaCasa(j.de) + nomeDaCasa(j.para) + (j.vira ?? '');
export const INICIAL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function ler(fen: string): Posicao {
  const [tab, vez, roques = '-', passagem = '-', meios = '0'] = fen.split(' ');
  const casas = Array<string>(64).fill('');
  tab!.split('/').forEach((linha, k) => { let x = 0; for (const c of linha) { if (c >= '1' && c <= '8') x += Number(c); else casas[(7 - k) * 8 + x++] = c; } });
  return { casas, vez: vez === 'b' ? 'b' : 'w', roques: roques === '-' ? '' : roques, passagem: passagem === '-' ? -1 : casaDe(passagem), meios: Number(meios) };
}

/** A casa está sob ataque das peças da cor `por`? */
export function atacada(c: string[], casa: number, por: Cor): boolean {
  const w = por === 'w', y = casa >> 3, x = casa % 8, linha = w ? y - 1 : y + 1, peao = w ? 'P' : 'p';
  if (linha >= 0 && linha < 8 && ((x > 0 && c[linha * 8 + x - 1] === peao) || (x < 7 && c[linha * 8 + x + 1] === peao))) return true;
  const n = w ? 'N' : 'n', k = w ? 'K' : 'k', b = w ? 'B' : 'b', r = w ? 'R' : 'r', q = w ? 'Q' : 'q';
  for (const l of P_CAVALO[casa]!) if (c[l[0]!] === n) return true;
  for (const l of P_REI[casa]!) if (c[l[0]!] === k) return true;
  for (const l of R_DIAG[casa]!) for (const i of l) { const p = c[i]; if (p) { if (p === b || p === q) return true; break; } }
  for (const l of R_RETA[casa]!) for (const i of l) { const p = c[i]; if (p) { if (p === r || p === q) return true; break; } }
  return false;
}
export const reiDe = (p: Posicao, cor: Cor) => p.casas.indexOf(cor === 'w' ? 'K' : 'k');
export const emXeque = (p: Posicao, cor: Cor = p.vez) => atacada(p.casas, reiDe(p, cor), outra(cor));

function quaseLegais(p: Posicao): Jogada[] {
  const c = p.casas, vez = p.vez, l: Jogada[] = [];
  const poe = (de: number, para: number) => { const a = c[para]!; if (corDe(a) !== vez) l.push(a ? { de, para, come: a } : { de, para }); };
  for (let de = 0; de < 64; de++) {
    const peca = c[de]!; if (corDe(peca) !== vez) continue;
    const t = peca.toLowerCase();
    if (t === 'p') {
      const d = vez === 'w' ? 8 : -8, x = de % 8, y = de >> 3, ultimo = vez === 'w' ? y === 6 : y === 1;
      const vai = (para: number, mais: Partial<Jogada> = {}) => { const a = c[para]; if (ultimo) for (const vira of 'qrbn') l.push({ de, para, vira, ...(a ? { come: a } : {}) }); else l.push({ de, para, ...(a ? { come: a } : {}), ...mais }); };
      if (!c[de + d]) { vai(de + d); if ((vez === 'w' ? y === 1 : y === 6) && !c[de + 2 * d]) vai(de + 2 * d); }
      for (const dx of [-1, 1]) {
        if (x + dx < 0 || x + dx > 7) continue;
        const para = de + d + dx;
        if (c[para] && corDe(c[para]!) !== vez) vai(para); else if (para === p.passagem) vai(para, { passando: true, come: vez === 'w' ? 'p' : 'P' });
      }
      continue;
    }
    if (t === 'n') { for (const r of P_CAVALO[de]!) poe(de, r[0]!); continue; }
    if (t === 'k') {
      for (const r of P_REI[de]!) poe(de, r[0]!);
      const base = vez === 'w' ? 0 : 56, contra = outra(vez);
      if (de !== base + 4 || atacada(c, de, contra)) continue;
      if (p.roques.includes(vez === 'w' ? 'K' : 'k') && !c[base + 5] && !c[base + 6] && c[base + 7]?.toLowerCase() === 'r' && !atacada(c, base + 5, contra)) l.push({ de, para: base + 6, roque: true });
      if (p.roques.includes(vez === 'w' ? 'Q' : 'q') && !c[base + 3] && !c[base + 2] && !c[base + 1] && c[base]?.toLowerCase() === 'r' && !atacada(c, base + 3, contra)) l.push({ de, para: base + 2, roque: true });
      continue;
    }
    for (const r of (t === 'b' ? R_DIAG : t === 'r' ? R_RETA : R_TODAS)[de]!) for (const para of r) { poe(de, para); if (c[para]) break; }
  }
  return l;
}

/** A posição depois da jogada, que precisa ser uma das legais. */
export function fazer(p: Posicao, j: Jogada): Posicao {
  const casas = p.casas.slice(), peca = casas[j.de]!, vez = p.vez;
  casas[j.para] = j.vira ? (vez === 'w' ? j.vira.toUpperCase() : j.vira) : peca; casas[j.de] = '';
  if (j.passando) casas[j.para + (vez === 'w' ? -8 : 8)] = '';
  if (j.roque) { const curto = j.para % 8 === 6, t = curto ? j.para + 1 : j.para - 2; casas[curto ? j.para - 1 : j.para + 1] = casas[t]!; casas[t] = ''; }
  let roques = p.roques;
  if (roques) {
    if (peca === 'K') roques = roques.replace(/[KQ]/g, ''); else if (peca === 'k') roques = roques.replace(/[kq]/g, '');
    for (const [i, r] of [[0, 'Q'], [7, 'K'], [56, 'q'], [63, 'k']] as const) if (j.de === i || j.para === i) roques = roques.replace(r, '');
  }
  const peao = peca.toLowerCase() === 'p';
  return { casas, vez: outra(vez), roques, passagem: peao && Math.abs(j.para - j.de) === 16 ? (j.de + j.para) / 2 : -1, meios: peao || j.come ? 0 : p.meios + 1 };
}

export function legais(p: Posicao): Jogada[] { return quaseLegais(p).filter(j => { const q = fazer(p, j); return !atacada(q.casas, reiDe(q, p.vez), q.vez); }); }
export const temJogada = (p: Posicao) => quaseLegais(p).some(j => { const q = fazer(p, j); return !atacada(q.casas, reiDe(q, p.vez), q.vez); });
export const mate = (p: Posicao) => emXeque(p) && !temJogada(p);

/** Só reis, ou um bispo ou cavalo sozinho: ninguém consegue levar mate. */
export function semMaterial(p: Posicao) { const r = p.casas.filter(x => x && x.toLowerCase() !== 'k'); return r.length === 0 || (r.length === 1 && 'bnBN'.includes(r[0]!)); }
export const chave = (p: Posicao) => p.casas.map(x => x || '.').join('') + p.vez + p.roques + p.passagem;
