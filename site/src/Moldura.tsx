import type { ReactNode } from 'react';
import { useSemMemoria } from './guardados';
import { Avatar, useMeuAvatar } from './Avatar';
import { useSincronia, useTemConta } from './conta';
import { Logo } from './Logo';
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
    <header className={`topo${atual === 'jogos' ? ' sobre-arte' : ''}`}>
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <a className="marca" href="/" translate="no"><Logo /></a>
      <nav aria-label="Principal">
        <a className="so-largo so-amplo" href="/#jogos" aria-current={atual === 'jogos' ? 'page' : undefined}>Jogos</a>
        <a href="/cartas/" aria-current={atual === 'cartas' ? 'page' : undefined}>Cartas</a>
        <a className="so-largo" href="/ranking/" aria-current={atual === 'ranking' ? 'page' : undefined}>Ranking</a>
        <a className="so-largo" href="/tempo/" aria-current={atual === 'tempo' ? 'page' : undefined}>Tempo de jogo</a>
      </nav>
      <a className={`eu${tem ? ' entrou' : ''}`} href="/progresso/" title="Meu progresso" aria-label="Eu, meu progresso" aria-current={atual === 'progresso' ? 'page' : undefined}>
        <Avatar valor={avatar} tamanho={40} />
        <span className="curto">Eu</span>
        <span className="inteiro">Meu progresso</span>
      </a>
      <BotaoTema />
    </header>
  );
}

/** Navegador que não guarda nada: avisa antes de a pessoa ganhar o que vai se perder. */
function SemMemoria() {
  return useSemMemoria() ? <p className="faixa sem-memoria" role="status">Este navegador não está guardando nada. Você pode jogar, mas recordes e cartas se perdem ao fechar.</p> : null;
}

export function Moldura({ atual, children }: { atual?: Atual; children: ReactNode }) {
  return (
    <>
      <Topo atual={atual} />
      <SemMemoria />
      {children}
      <Rodape />
    </>
  );
}

// Os jogos não entram aqui, porque a lista vai crescer: quem procura um jogo vai à página inicial.
const grupos: [string, [string, string][]][] = [
  ['Jogar', [['/#jogos', 'Todos os jogos'], ['/ranking/', 'Ranking'], ['/cartas/', 'Minhas cartas'], ['/progresso/', 'Meu progresso'], ['/progresso/#conforto', 'Luzes, movimento e som']]],
  ['Famílias e segurança', [['/tempo/', 'Limite de tempo'], ['/privacidade/#menores', 'Crianças e adolescentes'], ['/denuncias/', 'Fazer uma denúncia']]],
  ['Jogarena', [['/sobre/', 'Sobre'], ['/#duvidas', 'Dúvidas'], ['/sobre/#acessibilidade', 'Acessibilidade'], ['/contato/', 'Contato']]],
];
const regras: [string, string][] = [['/termos/', 'Termos de uso'], ['/privacidade/', 'Privacidade']];

export function Rodape() {
  return (
    <footer className="faixa rodape">
      <div className="assina">
        <p><Logo /></p>
        <p>Jogos grátis em português, com um desafio novo todo dia. Escolha o seu e aperte jogar: abre direto no navegador, sem instalar nada.</p>
      </div>
      <nav aria-label="Rodapé">
        {grupos.map(([titulo, links]) => (
          <div key={titulo}>
            <h2>{titulo}</h2>
            <ul role="list">{links.map(([href, nome]) => <li key={href}><a href={href}>{nome}</a></li>)}</ul>
          </div>
        ))}
      </nav>
      <div className="fim-do-rodape">
        <p>© 2026 Jogarena. Todos os direitos reservados.<br />Desenvolvido por <a href="https://github.com/sf-silvaneto" target="_blank" rel="author noopener">Silva Neto<span className="so-leitor"> (abre em outra aba)</span></a>.</p>
        <ul role="list" aria-label="Regras do site">{regras.map(([href, nome]) => <li key={href}><a href={href}>{nome}</a></li>)}<li><a href="#conteudo">Voltar ao topo</a></li></ul>
      </div>
    </footer>
  );
}

/** O alto das páginas de dentro: título, uma frase e um desenho. */
export function Cabeca({ titulo, texto, arte }: { titulo: string; texto: ReactNode; arte: ReactNode }) {
  return (
    <div className="cabeca">
      <div>
        <h1>{titulo}</h1>
        <p>{texto}</p>
      </div>
      <div className="cabeca-arte" aria-hidden="true">{arte}</div>
    </div>
  );
}
