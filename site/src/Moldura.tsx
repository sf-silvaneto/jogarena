import type { ReactNode } from 'react';
import { Avatar, useMeuAvatar } from './Avatar';
import { useSincronia, useTemConta } from './conta';
import { escolherTema, useTema } from './tema';

function BotaoTema() {
  const tema = useTema();
  // Os dois desenhos vão na página e o CSS escolhe, para o ícone certo aparecer desde o começo.
  return (
    <button type="button" className="tema" aria-label="Tema escuro" aria-pressed={tema === 'escuro'} title="Trocar entre tema claro e escuro" onClick={() => escolherTema(tema === 'escuro' ? 'claro' : 'escuro')}>
      <svg className="lua" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.6 8.6 0 0 1 9.4 4a8.6 8.6 0 1 0 10.6 10.6z" /></svg>
      <svg className="sol" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6" /><path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M4.9 19.1l1.9-1.9M17.2 6.8l1.9-1.9" /></svg>
    </button>
  );
}

type Atual = 'jogos' | 'cartas' | 'ranking' | 'progresso' | 'tempo' | 'sobre';

export function Topo({ atual }: { atual?: Atual }) {
  const tem = useTemConta(), avatar = useMeuAvatar();
  useSincronia();
  return (
    <header className="topo">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <a className="marca" href="/" translate="no">
        <img src="/icone.svg" alt="" width={40} height={40} />
        jogarena
      </a>
      <nav aria-label="Principal">
        <a className="so-largo so-amplo" href="/" aria-current={atual === 'jogos' ? 'page' : undefined}>Jogos</a>
        <a href="/cartas/" aria-current={atual === 'cartas' ? 'page' : undefined}>Cartas</a>
        <a className="so-largo" href="/ranking/" aria-current={atual === 'ranking' ? 'page' : undefined}>Ranking</a>
        <a className="so-largo" href="/tempo/" aria-current={atual === 'tempo' ? 'page' : undefined}>Tempo de jogo</a>
      </nav>
      <a className={`eu${tem ? ' entrou' : ''}`} href="/progresso/" title="Meu progresso" aria-label="Meu progresso" aria-current={atual === 'progresso' ? 'page' : undefined}>
        <Avatar valor={avatar} tamanho={40} />
        <span>Meu progresso</span>
      </a>
      <BotaoTema />
    </header>
  );
}

export function Moldura({ atual, children }: { atual?: Atual; children: ReactNode }) {
  return (
    <>
      <Topo atual={atual} />
      {children}
      <Rodape />
    </>
  );
}

export function Rodape() {
  return (
    <footer className="faixa rodape">
      <div>
        <p className="assina" translate="no">jogarena</p>
        <p>Feito no Brasil. Brasa é uma versão modificada de Cinderwatch, de kevintngo. Cerejeira Drift é uma versão modificada do Fuji Drift, da Diffusion Studio, e Poeira usa partes dele. Mar Bravo é uma versão modificada do Storm Passage, de Heldeneye.</p>
      </div>
      <nav aria-label="Rodapé">
        <a href="/jogos/brasa/">Como jogar Brasa</a>
        <a href="/jogos/poeira/">Como jogar Poeira</a>
        <a href="/jogos/cerejeira/">Como jogar Cerejeira Drift</a>
        <a href="/jogos/mar-bravo/">Como jogar Mar Bravo</a>
        <a href="/ranking/">Ranking</a>
        <a href="/progresso/">Meu progresso</a>
        <a href="/sobre/">Sobre</a>
        <a href="/tempo/">Tempo de jogo</a>
        <a href="/privacidade/">Privacidade</a>
        <a href="/termos/">Termos de uso</a>
        <a href="/sobre/#denuncias">Denúncias</a>
        <a href="/sobre/#contato">Contato</a>
        <a href="/licencas.txt">Licenças</a>
      </nav>
    </footer>
  );
}
