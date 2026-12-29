import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { samurai } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'samurai-saltador-ventania', nome: 'A lanterna', alt: 'O samurai corta uma lanterna vermelha no ar, entre bambus verdes' },
  { arquivo: 'samurai-saltador-seco', nome: 'O bambu seco', alt: 'O samurai salta entre bambus amarelos sobre o lago' },
  { arquivo: 'samurai-saltador-neve', nome: 'O templo', alt: 'O samurai chega perto do templo de telhado branco, na neve' },
];

// Os números saem de jogos/samurai-saltador/src/partida.ts e motor/caminho.js. Mudou lá, mude aqui.
const regras = [
  { nome: 'Pontos', texto: 'Cada bambu novo vale 1. São 107 até o templo, contando com o sino.' },
  { nome: 'Relógio', texto: 'A partida dura 2 minutos e meio. Quem toca o sino ganha mais 1 por segundo que sobrar.' },
  { nome: 'Cair na água', texto: 'Você volta ao último ponto de retorno, marcado por uma bandeira a cada 11 bambus. Os pontos ficam, e o relógio não para.' },
  { nome: 'Bambus diferentes', texto: 'O amarelo e rachado aguenta um pulo só: já saia dele para o próximo. Tambor e panda jogam o samurai para o alto.' },
  { nome: 'Ventania', texto: 'O vento não empurra o samurai. Quem se mexe são alguns bambus, sempre no mesmo vaivém: espere ele chegar perto e caia em cima.' },
  { nome: 'Espada', texto: 'Só dá para cortar uma vez por pulo. Quem corta uma lanterna pode cortar de novo antes de cair.' },
  { nome: 'Caminho do dia', texto: 'No desafio, o caminho é igual para todo mundo e muda no dia seguinte. Na partida livre, ele muda a cada tentativa.' },
];

export function SamuraiSaltador() {
  return (
    <>
      <CapaDoJogo jogo={samurai} />

      <Tutorial jogo="samurai-saltador" />

      <ListaDeRegras titulo="Regras *do bambuzal*" regras={regras} />

      <section className="faixa">
        <h2><Realce texto="Do primeiro bambu *ao sino*" /></h2>
        <p className="intro">O caminho passa por cinco partes: bambuzal, ventania, bambu seco, sol vermelho e neve. Em cada uma aparece algo novo, como bambus que balançam, cercas para cortar e um panda que não se assusta com nada.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={samurai} />

      <FinalDoJogo jogo={samurai} titulo="Até que bambu você chega?" />
      <ParaPais jogo={samurai} />
      <Creditos jogo="samurai-saltador" />
      <Rodape />
    </>
  );
}
