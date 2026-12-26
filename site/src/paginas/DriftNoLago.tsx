import { Realce } from '../Realce';
import { lago, serra } from '../jogos';
import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const lugares = [
  { arquivo: 'drift-no-lago-vila', nome: 'Vila', alt: 'Carro azul na rua da vila, entre casas de madeira e uma árvore florida' },
  { arquivo: 'drift-no-lago-mata', nome: 'Subida na mata', alt: 'Carro azul derrapando em uma curva de terra molhada, entre árvores altas' },
  { arquivo: 'drift-no-lago-beira', nome: 'Beira do lago', alt: 'Carro azul na estrada de terra, com o lago, uma casa de madeira e árvores floridas ao fundo' },
];

const regras = [
  { nome: 'Chegada', texto: 'A volta termina ao cruzar a chegada. Os pontos entram na hora: não precisa fechar a sequência antes.' },
  { nome: 'Cada curva, uma vez', texto: 'Cada trecho da pista só dá ponto na primeira vez que você passa na volta. Voltar e repetir a curva não soma.' },
  { nome: 'Voltar para a pista', texto: 'Não tira os pontos feitos, mas acaba com a sequência, e o relógio continua.' },
  { nome: 'Relógio', texto: 'Só começa quando o carro anda. A câmera segue o carro sozinha, e o mouse só serve para os menus.' },
];

export function DriftNoLago() {
  return (
    <>
      <CapaDoJogo jogo={lago} />

      <Tutorial jogo="drift-no-lago">
        <div>
          <h3>O que precisa</h3>
          <dl>
            <div><dt>Computador</dt><dd>De preferência com placa de vídeo dedicada. Se ficar lento, o jogo baixa a resolução sozinho. Chromebook e notebook simples podem não abrir</dd></div>
            <div><dt>Internet</dt><dd>São cerca de 60 MB na primeira vez. Depois, abre bem mais rápido</dd></div>
            <div><dt>Celular</dt><dd>Não funciona. Jogue <a href="/jogos/drift-na-serra/">{serra.nome}</a>, que tem a mesma pista em outro cenário. Recorde e ranking são separados</dd></div>
          </dl>
        </div>
      </Tutorial>

      <ListaDeRegras titulo="Regras *da volta*" regras={regras} />

      <section className="faixa">
        <h2><Realce texto="Em volta *do lago*" /></h2>
        <p className="intro">Uma volta leva de 2 a 3 minutos, e o tempo máximo é de 10 minutos: se ele acabar antes, os pontos feitos valem. O nitro dura 2 segundos e volta em 5. Medalha de bronze com 4 mil pontos, prata com 10 mil e ouro com 18 mil.</p>
        <div className="terras tres">
          {lugares.map(l => (
            <figure key={l.arquivo}>
              <img src={`/img/${l.arquivo}.webp`} alt={l.alt} width={960} height={640} loading="lazy" />
              <figcaption>{l.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={lago} />

      <FinalDoJogo jogo={lago} titulo="Quanto você consegue derrapar?" />
      <ParaPais jogo={lago} />
      <Creditos jogo="drift-no-lago" />
      <Rodape />
    </>
  );
}
