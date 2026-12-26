import type { ReactNode } from 'react';

// De onde vem cada jogo, em uma linha discreta no fim da pagina dele; o rodape e as outras paginas nao citam os originais.
// Os avisos completos, que a licenca MIT exige, vao ao ar em public/licencas.txt, sem link no site; o comeco do HTML de cada jogo aponta para la.
const creditos: Record<'brasa' | 'poeira' | 'cerejeira' | 'mar-bravo', ReactNode> = {
  brasa: <>Baseado em <a href="https://github.com/kevintngo/cinderwatch">Cinderwatch</a>, de kevintngo.</>,
  poeira: <>Usa partes de <a href="https://github.com/diffusionstudio/fuji-drift">Fuji Drift</a>, da Diffusion Studio.</>,
  cerejeira: <>Baseado em <a href="https://github.com/diffusionstudio/fuji-drift">Fuji Drift</a>, da Diffusion Studio.</>,
  'mar-bravo': <>Baseado em <a href="https://github.com/heldeneye/storm-passage">Storm Passage</a>, de Heldeneye.</>,
};

export function Creditos({ jogo }: { jogo: keyof typeof creditos }) {
  return <p className="faixa creditos" id="creditos">{creditos[jogo]}</p>;
}
