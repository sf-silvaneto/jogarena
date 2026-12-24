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

function Cartao({ jogo }: { jogo: Jogo }) {
  const pronto = jogo.situacao === 'pronto';
  const conteudo = (
    <>
      <img src={jogo.imagem} alt="" width={700} height={700} />
      <span className="legenda">
        <strong>{jogo.nome}</strong>
        <span>{jogo.genero}</span>
        {pronto && <span className="aparelhos">Para {new Intl.ListFormat('pt-BR').format(jogo.aparelhos.map(a => nomeAparelho[a]))}</span>}
      </span>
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
      <main className="faixa vitrine">
        <h1>Escolha um jogo e comece</h1>
        <p className="intro">Grátis, em português, direto no navegador. Sem baixar nada e sem cadastro.</p>
        <ul className="grade">
          {jogos.map(j => <Cartao key={j.id} jogo={j} />)}
        </ul>
        <p className="ajuda">
          Primeira vez em Brasa? <a href="/jogos/brasa/">Veja como jogar</a>
        </p>
      </main>
    </Moldura>
  );
}
