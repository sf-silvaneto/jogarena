import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { rali } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'rali-na-chuva-mata', nome: 'Mata da Neblina', alt: 'Estrada molhada entre pinheiros, vista do volante do carro' },
  { arquivo: 'rali-na-chuva-campo', nome: 'Campo Alto', alt: 'O piloto dirige por uma estrada aberta, com capim dos dois lados' },
  { arquivo: 'rali-na-chuva-serra', nome: 'Serra ao Anoitecer', alt: 'O farol do carro ilumina a estrada molhada no fim do dia' },
];

// Os números saem de jogos/rali-na-chuva/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Caminho', texto: 'A estrada inteira vale 2.000 pontos, aos poucos. Quem não chega ganha pelo que andou.' },
  { nome: 'Curvas limpas', texto: 'Todas juntas valem 3.000 pontos. Curva limpa é a que você faz sem sair da estrada, e as fechadas valem mais.' },
  { nome: 'Tempo', texto: 'Chegar rápido vale até 3.000 pontos. O bônus só conta para quem chega.' },
  { nome: 'Fora da estrada', texto: 'O carro escorrega mais. Se ele parar longe da estrada, volta sozinho e perde 3 segundos.' },
  { nome: 'Limite', texto: 'A corrida acaba em 4 minutos, mesmo sem chegar.' },
  { nome: 'Desafio do dia', texto: 'O lugar e a estrada são iguais para todo mundo e mudam no dia seguinte.' },
];
const avisos = [
  { nome: 'Leve ou aberta', texto: 'Dá para passar com o pé embaixo, ou quase.' },
  { nome: 'Média', texto: 'Solte o acelerador antes de entrar.' },
  { nome: 'Fechada', texto: 'Freie antes. A seta fica vermelha quando ela está perto.' },
  { nome: 'Muito fechada', texto: 'Freie bastante. O freio de mão ajuda a girar.' },
  { nome: 'Lombada', texto: 'O carro fica leve por um instante. Passe reto por ela.' },
  { nome: 'Depois', texto: 'Quando o copiloto diz "depois", a curva seguinte vem colada.' },
];

export function RaliNaChuva() {
  return (
    <>
      <CapaDoJogo jogo={rali} />

      <Tutorial jogo="rali-na-chuva" />

      <ListaDeRegras id="regras" titulo="Regras *da corrida*" regras={regras} />
      <ListaDeRegras id="regras-2" titulo="O que diz *o copiloto*" regras={avisos} />

      <section className="faixa">
        <h2><Realce texto="Três lugares, *três jeitos de ver*" /></h2>
        <p className="intro">Na partida livre, você escolhe o lugar, e a estrada muda a cada corrida. A câmera pode ficar do lado do piloto, no volante ou na frente do carro.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={rali} />

      <FinalDoJogo jogo={rali} titulo="Faz todas as curvas sem sair da estrada?" />
      <ParaPais jogo={rali} />
      <Creditos jogo="rali-na-chuva" />
      <Rodape />
    </>
  );
}
