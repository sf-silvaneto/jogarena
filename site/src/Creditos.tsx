import type { ReactNode } from 'react';

// De onde vem cada jogo. Aparece so na pagina dele; o rodape e as outras paginas nao citam os originais.
// Os avisos completos, que a licenca MIT exige, ficam em public/licencas.txt.
const creditos: Record<'brasa' | 'poeira' | 'cerejeira' | 'mar-bravo', ReactNode> = {
  brasa: <>Defenda o Fogo é uma versão modificada de <a href="https://github.com/kevintngo/cinderwatch">Cinderwatch</a>, de kevintngo.</>,
  poeira: <>Drift na Serra usa a direção, o traçado, a pontuação e o som do motor do <a href="https://github.com/diffusionstudio/fuji-drift">Fuji Drift</a>, da Diffusion Studio. O carro e o cenário são nossos.</>,
  cerejeira: <>Drift no Lago é uma versão modificada do <a href="https://github.com/diffusionstudio/fuji-drift">Fuji Drift</a>, da Diffusion Studio: tiramos as marcas do carro e o ranking original e traduzimos as telas. O céu parte de uma foto do <a href="https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky">Poly Haven</a>, e as montanhas, de dados de relevo do Serviço Geológico dos Estados Unidos.</>,
  'mar-bravo': <>Resgate no Temporal é uma versão modificada do <a href="https://github.com/heldeneye/storm-passage">Storm Passage</a>, de Heldeneye: o mar, a física do barco e o som vêm dele. O objetivo, o farol, os botes e as imagens são nossos.</>,
};

export function Creditos({ jogo }: { jogo: keyof typeof creditos }) {
  return (
    <section className="faixa creditos" id="creditos">
      <h2>Créditos</h2>
      <p>{creditos[jogo]} O jogo usa a biblioteca <a href="https://threejs.org">three.js</a>. Tudo com licença que permite modificar e publicar: leia os <a href="/licencas.txt">textos completos</a>.</p>
    </section>
  );
}
