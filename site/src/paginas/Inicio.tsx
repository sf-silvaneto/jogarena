import { useSyncExternalStore } from 'react';
import { jogos, type Aparelho, type Jogo } from '../jogos';
import { Moldura } from '../Moldura';

const nomeAparelho: Record<Aparelho, string> = { celular: 'celular', computador: 'computador', controle: 'controle' };

function assinar(avisar: () => void) {
  // pageshow cobre a volta do jogo pelo botão "voltar" do navegador.
  window.addEventListener('pageshow', avisar);
  window.addEventListener('storage', avisar);
  return () => {
    window.removeEventListener('pageshow', avisar);
    window.removeEventListener('storage', avisar);
  };
}
function lerRecorde(chave: string): number {
  try {
    return Number(localStorage.getItem(chave)) || 0;
  } catch {
    return 0;
  }
}

function Recorde({ chave }: { chave: string }) {
  const onda = useSyncExternalStore(assinar, () => lerRecorde(chave), () => 0);
  return onda > 0 ? <span className="selo recorde">Seu recorde: onda {onda}</span> : null;
}

function Cartao({ jogo, primeiro }: { jogo: Jogo; primeiro: boolean }) {
  const pronto = jogo.situacao === 'pronto';
  const conteudo = (
    <>
      <img src={jogo.imagem} alt="" width={700} height={700} fetchPriority={primeiro ? 'high' : undefined} />
      <div className="legenda">
        <h2 translate="no">{jogo.nome}</h2>
        <p>{jogo.genero}</p>
        {pronto && <p className="aparelhos">Para {new Intl.ListFormat('pt-BR').format(jogo.aparelhos.map(a => nomeAparelho[a]))}</p>}
      </div>
      {pronto ? <Recorde chave={jogo.chaveRecorde} /> : <span className="selo">Em breve</span>}
    </>
  );
  return (
    <li className={pronto ? 'cartao' : 'cartao em-breve'}>
      {pronto ? <a href={jogo.endereco}>{conteudo}</a> : <div>{conteudo}</div>}
    </li>
  );
}

export function Inicio() {
  return (
    <Moldura>
      <main className="faixa vitrine" id="conteudo" tabIndex={-1}>
        <h1>Escolha um jogo e comece</h1>
        <p className="intro">Grátis, em português, direto no navegador. Sem baixar nada e sem cadastro.</p>
        {/* role: o Safari deixa de anunciar a lista quando ela não tem marcadores */}
        <ul className="grade" role="list">
          {jogos.map((j, i) => <Cartao key={j.id} jogo={j} primeiro={i === 0} />)}
        </ul>
        {jogos.map(j => j.situacao === 'pronto' && (
          <p className="ajuda" key={j.id}>
            <a href={j.detalhes}>Como jogar {j.nome}</a>
          </p>
        ))}
      </main>
    </Moldura>
  );
}
