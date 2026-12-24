import { fuji } from '../jogos';
import { Rodape, Topo } from '../Moldura';
import { Selos } from '../Selos';

const comandos: { modo: string; nota?: string; lista: [string, string][] }[] = [
  { modo: 'Teclado', nota: 'P ou Esc pausa. H esconde o painel.', lista: [['W ou seta para cima', 'Acelera'], ['A e D ou setas', 'Viram o carro'], ['S ou seta para baixo', 'Freia e dá ré'], ['Espaço', 'Derrapa'], ['Shift', 'Solta o nitro'], ['R', 'Volta para a pista']] },
  { modo: 'Controle', nota: 'Em teste. Se o jogo não responder, aperte qualquer botão do controle para o navegador reconhecê-lo.', lista: [['Analógico', 'Vira o carro'], ['Gatilho direito', 'Acelera'], ['Gatilho esquerdo', 'Freia e dá ré'], ['A ou ✕', 'Derrapa'], ['RB ou R1', 'Solta o nitro'], ['Y ou △', 'Volta para a pista'], ['Start ou Options', 'Pausa']] },
];
const lugares = [
  { arquivo: 'fuji-vila', nome: 'Vila', alt: 'Carro azul na rua da vila, entre casas de madeira e uma cerejeira' },
  { arquivo: 'fuji-mata', nome: 'Subida na mata', alt: 'Carro azul derrapando em uma curva de terra molhada, entre árvores altas' },
  { arquivo: 'fuji-cerejeiras', nome: 'Beira do lago', alt: 'Carro azul na estrada de terra, com o lago, uma casa de madeira e cerejeiras ao fundo' },
];

export function Fuji() {
  return (
    <>
      <div className="capa">
        <picture>
          <source media="(max-width:640px)" srcSet="/img/fuji-capa-celular.webp" />
          <img src="/img/fuji-capa.webp" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <h1 translate="no">Fuji</h1>
          <p>Uma volta ao pé da montanha, entre o lago e a mata. Quanto mais você derrapa, mais pontos faz.</p>
          <Selos onde={fuji.onde} />
          <div className="acoes"><a className="botao" href="/jogar/fuji/#direto=1">Jogar</a></div>
        </main>
      </div>

      <section className="faixa comandos" id="como-jogar">
        <h2>Como jogar</h2>
        <p className="intro">São 3,56 km, e uma volta leva de 2 a 3 minutos. O relógio só começa quando você acelera.</p>
        <div className="modos">
          {comandos.map(c => (
            <div key={c.modo}>
              <h3>{c.modo}</h3>
              <dl>{c.lista.map(([tecla, acao]) => <div key={tecla}><dt>{tecla}</dt><dd>{acao}</dd></div>)}</dl>
              {c.nota && <p className="nota">{c.nota}</p>}
            </div>
          ))}
          <div>
            <h3>O que precisa</h3>
            <dl>
              <div><dt>Computador</dt><dd>De preferência com placa de vídeo dedicada. Se ficar lento, o jogo baixa a resolução sozinho</dd></div>
              <div><dt>Internet</dt><dd>São cerca de 90 MB na primeira vez. Depois, abre bem mais rápido</dd></div>
              <div><dt>Celular</dt><dd>Não funciona. Jogue <a href="/jogos/poeira/">Poeira</a>, que tem a mesma pista em outro cenário</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section className="faixa">
        <h2>Em volta do lago</h2>
        <p className="intro">Medalha de bronze com 4 mil pontos, prata com 10 mil e ouro com 18 mil.</p>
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
        <h2>Quanto você consegue derrapar?</h2>
        <a className="botao" href="/jogar/fuji/#direto=1">Jogar Fuji</a>
      </section>
      <Rodape />
    </>
  );
}
