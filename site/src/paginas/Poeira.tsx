import { Rodape, Topo } from '../Moldura';
import { poeira } from '../jogos';
import { Selos } from '../Selos';

const comandos: { modo: string; nota?: string; lista: [string, string][] }[] = [
  { modo: 'Celular', nota: 'O carro acelera sozinho. Com o celular deitado, dá para ver mais estrada.', lista: [['Setas', 'Viram o carro'], ['Derrapar', 'Puxa o freio de mão'], ['Freio', 'Freia e dá ré'], ['Nitro', 'Dá um impulso de até 2 segundos']] },
  { modo: 'Computador', lista: [['Setas ou WASD', 'Dirigem'], ['Espaço', 'Derrapa'], ['Shift', 'Solta o nitro'], ['R', 'Volta para a pista'], ['P', 'Pausa']] },
  { modo: 'Controle', nota: 'Em teste. Se o jogo não responder, aperte qualquer botão do controle para o navegador reconhecê-lo.', lista: [['Analógico', 'Vira o carro'], ['Gatilho direito', 'Acelera'], ['Gatilho esquerdo', 'Freia'], ['A ou ✕', 'Derrapa'], ['RB ou R1', 'Solta o nitro'], ['Y ou △', 'Volta para a pista'], ['Start ou Options', 'Pausa']] },
];
const dicas = [
  { nome: 'Entre virando', texto: 'Vire para dentro da curva e dê um toque curto em Derrapar.' },
  { nome: 'Segure de lado', texto: 'Vire para o outro lado para o carro não rodar. Quanto mais de lado e mais rápido, mais pontos.' },
  { nome: 'Emende as curvas', texto: 'Troque de lado sem parar de derrapar. Cada troca aumenta o multiplicador, até x3.' },
  { nome: 'Não bata', texto: 'Encostar na cerca ou no muro zera o multiplicador.' },
];
const lugares = [
  { arquivo: 'poeira-vila', nome: 'Vila da represa', alt: 'Carro verde na rua da vila, entre casas coloridas de telha' },
  { arquivo: 'poeira-serra', nome: 'Subida da serra', alt: 'Carro derrapando em uma curva fechada de terra vermelha, ao lado do guard-rail' },
  { arquivo: 'poeira-ipes', nome: 'Alameda dos ipês', alt: 'Carro derrapando na terra, cercado de ipês amarelos em flor' },
];

export function Poeira() {
  return (
    <>
      <div className="capa">
        <picture>
          <source media="(max-width:640px)" srcSet="/img/poeira-capa-celular.webp" />
          <img src="/img/poeira-capa.webp" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <h1 translate="no">Poeira</h1>
          <p>Uma volta na serra, em estrada de terra. Quanto mais você derrapa, mais pontos faz.</p>
          <Selos onde={poeira.onde} />
          <div className="acoes"><a className="botao" href="/jogar/poeira/#direto=1">Jogar</a></div>
        </main>
      </div>

      <section className="faixa comandos" id="como-jogar">
        <h2>Como jogar</h2>
        <p className="intro">São 3,5 km e uma volta leva de 2 a 3 minutos. Na pausa, você pode desligar a ajuda, que freia antes das curvas e segura o carro para não rodar.</p>
        <div className="modos">
          {comandos.map(c => (
            <div key={c.modo}>
              <h3>{c.modo}</h3>
              <dl>{c.lista.map(([tecla, acao]) => <div key={tecla}><dt>{tecla}</dt><dd>{acao}</dd></div>)}</dl>
              {c.nota && <p className="nota">{c.nota}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="faixa torres">
        <h2>Como fazer mais pontos</h2>
        <p className="intro">Medalha de bronze com 4 mil pontos, prata com 10 mil e ouro com 18 mil.</p>
        <div className="lista">{dicas.map(d => <div key={d.nome}><h3>{d.nome}</h3><p>{d.texto}</p></div>)}</div>
      </section>

      <section className="faixa">
        <h2>Da represa ao alto da serra</h2>
        <div className="terras tres">
          {lugares.map(l => (
            <figure key={l.arquivo}>
              <img src={`/img/${l.arquivo}.webp`} alt={l.alt} width={960} height={640} loading="lazy" />
              <figcaption>{l.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="faixa final">
        <h2>Quanta poeira você levanta?</h2>
        <a className="botao" href="/jogar/poeira/#direto=1">Jogar Poeira</a>
      </section>
      <Rodape />
    </>
  );
}
