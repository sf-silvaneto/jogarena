import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { rasante } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'rasante-na-montanha-gelo', nome: 'Paredes de gelo', alt: 'O piloto voa rente à neve, ao lado de um paredão de gelo azul' },
  { arquivo: 'rasante-na-montanha-agulhas', nome: 'Entre as rochas', alt: 'O piloto passa por um vale estreito e nevado, entre rochas altas' },
  { arquivo: 'rasante-na-montanha-mata', nome: 'Mata dourada', alt: 'O piloto desce sobre a grama, entre pinheiros amarelos e verdes' },
];

// Os números saem de jogos/rasante-na-montanha/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Rasante', texto: 'Abaixo de 8 metros do chão, cada 4 metros voados valem 1 ponto. Abaixo de 4 metros, vale o dobro. O painel mostra a faixa em que você está: “Alto” (acima de 8 m), “Rasante” (de 4 a 8 m) ou “Rente!” (abaixo de 4 m), com a altura em metros. Mil metros voados abaixo de 4 metros rendem 500 pontos.' },
  { nome: 'Aros', texto: 'São 40 em cada voo, perto do chão. Passar por dentro de cada um vale 60 pontos. O aro que você pega encostando no chão no mesmo instante conta os 60 e não desconta os 100 do voo limpo.' },
  { nome: 'Giros', texto: 'Cada giro completo vale 80. É preciso esperar 8 segundos para dar outro: quando a espera acaba, o botão Giro acende e, depois do primeiro giro, aparece o aviso “Giro pronto!”. O rasante continua contando durante o giro.' },
  { nome: 'Toques no chão', texto: 'Quem encosta volta ao ar. O voo limpo vale 500 pontos no fim, e cada toque tira 100, até o mínimo de zero: os outros pontos ficam.' },
  { nome: 'Tempo', texto: 'Um voo leva cerca de 3 minutos. Voar o caminho inteiro vale 400 pontos.' },
  { nome: 'Chegada', texto: 'No fim do caminho, o paraquedas abre sozinho e você pousa no vale. O lugar do pouso não muda os pontos.' },
  { nome: 'Desafio do dia', texto: 'O caminho, o céu e os aros são iguais para todo mundo e mudam no dia seguinte.' },
];

export function RasanteNaMontanha() {
  return (
    <>
      <CapaDoJogo jogo={rasante} />

      <Tutorial jogo="rasante-na-montanha" />

      <ListaDeRegras titulo="Regras *do voo*" regras={regras} />

      <section className="faixa">
        <h2><Realce texto="Três caminhos, *uma montanha*" /></h2>
        <p className="intro">Você salta do alto da neve e chega ao vale com paraquedas. A Encosta Branca é larga, o Vale do Riacho tem curvas e o Passo das Agulhas é estreito. Na partida livre, você escolhe.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={rasante} />

      <FinalDoJogo jogo={rasante} titulo="Desce sem encostar?" />
      <ParaPais jogo={rasante} />
      <Creditos jogo="rasante-na-montanha" />
      <Rodape />
    </>
  );
}
