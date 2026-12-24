import { terraDaSemente, useGuardado, useSementeDoDia } from '../desafio';
import { jogos, type Aparelho, type Jogo } from '../jogos';
import { Moldura } from '../Moldura';

const nomeAparelho: Record<Aparelho, string> = { celular: 'celular', computador: 'computador', controle: 'controle' };
/** "celular, computador e controle". Intl.ListFormat falta em iPhone antigo e quebraria a página toda. */
const juntar = (nomes: string[]) => nomes.join(', ').replace(/, ([^,]*)$/, ' e $1');

function Recorde({ chave }: { chave: string }) {
  const onda = Number(useGuardado(chave)) || 0;
  return onda > 0 ? <p className="selo">Seu recorde: onda {onda}</p> : null;
}

function Figurinha({ jogo, numero }: { jogo: Jogo; numero: number }) {
  const legenda = (
    <div className="legenda">
      <span className="numero" aria-hidden="true">{numero}</span>
      <div>
        <h2 translate="no">{jogo.nome}</h2>
        <p>{jogo.genero}{jogo.situacao === 'pronto' && `, para ${juntar(jogo.aparelhos.map(a => nomeAparelho[a]))}`}</p>
      </div>
    </div>
  );
  if (jogo.situacao === 'em-breve') {
    return (
      <li className="vaga">
        <div className="arte"><img src={jogo.imagem} alt="" width={400} height={400} loading="lazy" /></div>
        {legenda}
        <p className="selo">Em breve</p>
      </li>
    );
  }
  return (
    <li className="figurinha destaque">
      <a href={jogo.endereco}>
        <div className="arte"><img src={jogo.imagem} alt="" width={700} height={900} fetchPriority="high" /></div>
        {legenda}
        <Recorde chave={jogo.chaveRecorde} />
      </a>
    </li>
  );
}

function DesafioDoDia() {
  const semente = useSementeDoDia();
  const [dia, onda] = useGuardado('brasa.desafio').split(':');
  const terra = semente === null ? null : terraDaSemente(semente);
  const jaJogou = semente !== null && Number(dia) === semente;
  return (
    <li className="figurinha desafio">
      <a href={semente === null ? '/jogar/brasa/' : `/jogar/brasa/#semente=${semente}`}>
        <div className="arte">{terra && <img src={`/img/${terra.arquivo}.webp`} alt="" width={960} height={640} />}</div>
        <div className="chamado">
          <h2>Desafio do dia</h2>
          <p>{terra ? <>Hoje é em <strong>{terra.nome}</strong>. </> : null}Todo mundo joga Brasa no mesmo mapa, e ele muda à meia-noite.</p>
          <span className="botao">{jaJogou ? 'Tentar de novo' : 'Aceitar o desafio'}</span>
          {jaJogou && <p className="marca-do-dia">Hoje você chegou à onda {onda}</p>}
        </div>
      </a>
    </li>
  );
}

const perguntas = [
  { p: 'É grátis mesmo?', r: 'É. Não há cadastro, compra nem propaganda.' },
  { p: 'Preciso baixar alguma coisa?', r: 'Não. O jogo abre no navegador do celular ou do computador.' },
  { p: 'Como desafio um amigo?', r: 'Termine uma partida de Brasa e toque em “Desafiar no WhatsApp”. Quem receber joga no mesmo mapa e vê a onda que precisa passar.' },
  { p: 'Meu filho pode jogar?', r: 'Não há chat, contato com estranhos nem caixa de recompensa. Brasa tem monstros e combate de fantasia, então vale jogar uma partida antes e decidir.' },
];

export function Inicio() {
  const [pronto, ...outros] = jogos;
  return (
    <Moldura>
      <main id="conteudo" tabIndex={-1}>
        <section className="faixa vitrine">
          <div className="abertura">
            <div>
              <h1>Escolha a figurinha e jogue</h1>
              <p className="intro">Jogos grátis em português, direto no navegador.</p>
            </div>
            <img className="caramelo" src="/img/caramelo.svg" alt="" width={200} height={196} />
          </div>
          {/* role: o Safari deixa de anunciar a lista quando ela não tem marcadores */}
          <ul className="album" role="list">
            {pronto && <Figurinha jogo={pronto} numero={1} />}
            <DesafioDoDia />
            {outros.map((j, i) => <Figurinha key={j.id} jogo={j} numero={i + 2} />)}
          </ul>
        </section>
        <section className="faixa duvidas">
          <h2>Antes de jogar</h2>
          <div>
            {perguntas.map(({ p, r }) => (
              <details key={p}>
                <summary>{p}</summary>
                <p>{r}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </Moldura>
  );
}
