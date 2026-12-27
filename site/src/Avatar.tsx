import { abrirAvatar, PERSONAGENS } from '../../jogos/comum/avatar';
import { useGuardado } from './desafio';
import { ANEL, BAIXOS, CHAPEU, CORPOS, FoneDeLado, FUNDO, Oculos } from './pecas';

const INICIAIS: Record<string, string> = { caramelo: '/img/caramelo.svg', gato: '/img/bichos/gato.svg', galinha: '/img/bichos/galinha.svg', ...Object.fromEntries(PERSONAGENS.map(p => [p.id, `/img/personagens/${p.id}.svg`])) };

/** Só enfeite: quem usa escreve o nome da pessoa ao lado. */
export function Avatar({ valor, tamanho = 96, solto }: { valor: string; tamanho?: number; solto?: boolean }) {
  const a = abrirAvatar(valor), corpo = CORPOS[a.bicho] ?? CORPOS.caramelo!, [cx, cy, k] = corpo.foto, [x, y, l, giro = 0] = (a.enfeite === 'fone' ? corpo.fone : a.enfeite === 'flor' || a.enfeite === 'laco' ? corpo.flor : null) ?? corpo.chapeu, alto = !BAIXOS.has(a.enfeite);
  const enfeite = a.enfeite === 'oculos' ? <Oculos corpo={corpo} /> : a.enfeite === 'fone' && corpo.haste ? <FoneDeLado corpo={corpo} /> : CHAPEU[a.enfeite] ? <g transform={`translate(${x} ${y + 4}) rotate(${giro}) scale(${l / 100})`}>{CHAPEU[a.enfeite]}</g> : null;
  return (
    <svg className={solto ? 'avatar' : 'avatar redondo'} viewBox="0 0 200 200" width={tamanho} height={tamanho} aria-hidden="true">
      {FUNDO[a.fundo]}
      <g transform={`translate(100 ${alto ? 114 : 106}) scale(${alto ? k * 0.9 : k}) translate(${-cx} ${-cy})`}>
        <image href={INICIAIS[a.bicho] ?? `/img/cartas/${a.bicho}.svg`} width="200" height="200" />
        {/* O mesmo contorno branco dos bichos, para o enfeite parecer parte da figurinha. */}
        {enfeite && <g className="contorno">{enfeite}</g>}
        {enfeite}
      </g>
      {!solto && <g fill="none" strokeWidth="16">{ANEL[a.moldura]}</g>}
    </svg>
  );
}
export const useMeuAvatar = () => useGuardado('jogarena.avatar');
