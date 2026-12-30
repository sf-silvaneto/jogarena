import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useSemMemoria } from './guardados';
import { MeuAvatar } from './MeuAvatar';
import { usePainel, useSincronia, useTemConta } from './conta';
import { Logo } from './Logo';
import { EsperaControle } from './EsperaControle';
import { AvisoDoSite, Presentes } from './Presentes';
import { escolherTema, useTema } from './tema';

/** No celular, o topo fica para Cartas e Ranking, e este botão vai para o rodapé, com o nome escrito. */
function BotaoTema({ noRodape }: { noRodape?: boolean }) {
  const tema = useTema();
  // Os dois desenhos vão na página e o CSS escolhe, para o ícone certo aparecer desde o começo.
  return (
    <button type="button" className={noRodape ? 'tema no-rodape' : 'tema'} aria-label="Tema escuro" aria-pressed={tema === 'escuro'} title="Trocar entre tema claro e escuro" onClick={() => escolherTema(tema === 'escuro' ? 'claro' : 'escuro')}>
      <svg className="lua" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.6 8.6 0 0 1 9.4 4a8.6 8.6 0 1 0 10.6 10.6z" /></svg>
      <svg className="sol" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6" /><path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M4.9 19.1l1.9-1.9M17.2 6.8l1.9-1.9" /></svg>
      {noRodape && 'Trocar tema'}
    </button>
  );
}

type Atual = 'jogos' | 'cartas' | 'ranking' | 'progresso' | 'tempo' | 'sobre';

/** Ao descer, o menu sai com a página. Ao subir um pouco, volta preso no alto, e no começo da página retoma o lugar dele. */
function useVoltaAoSubir(topo: RefObject<HTMLElement | null>) {
  const [modo, mudar] = useState<'' | ' preso' | ' preso saindo'>(''), [alto, medir] = useState(0);
  useEffect(() => {
    let antes = scrollY, subiu = 0, agora: typeof modo = '', espera = 0;
    const por = (m: typeof modo) => {
      if (m === agora) return;
      clearTimeout(espera); agora = m;
      if (m === ' preso') medir(topo.current!.offsetHeight);
      if (m === ' preso saindo') espera = window.setTimeout(() => por(''), 200);
      mudar(m);
    };
    const rolar = () => {
      const y = Math.max(0, scrollY), d = y - antes; antes = y;
      if (!y) { subiu = 0; por(''); }
      else if (d < 0) { subiu -= d; if (subiu > 40 && y > topo.current!.offsetHeight) por(' preso'); }
      // Quem está no menu pelo teclado não o perde de vista.
      else if (d > 0) { subiu = 0; if (agora === ' preso' && !topo.current!.querySelector(':focus-visible')) por(' preso saindo'); }
    };
    addEventListener('scroll', rolar, { passive: true });
    return () => { clearTimeout(espera); removeEventListener('scroll', rolar); };
  }, [topo]);
  return { modo, alto };
}

/** Só existe na página de quem entrou com a conta do dono (servidor/conta.ts). */
function BotaoDoPainel() {
  const espera = usePainel();
  if (espera === null) return null;
  return <a className="ir-ao-painel" href="/painel/#abrir" aria-label={espera ? `Painel, ${espera} ${espera === 1 ? 'denúncia' : 'denúncias'} para ver` : 'Painel'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20v-7M12 20V4M19 20v-11" /></svg><span>Painel</span>{espera > 0 && <b>{espera}</b>}</a>;
}
export function Topo({ atual }: { atual?: Atual }) {
  const tem = useTemConta(), topo = useRef<HTMLElement>(null), { modo, alto } = useVoltaAoSubir(topo);
  useSincronia();
  return (
    <>
    <header ref={topo} className={`topo${atual === 'jogos' ? ' sobre-arte' : ''}${modo}`}>
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <a className="marca" href="/" translate="no"><Logo /></a>
      <nav aria-label="Principal">
        <a className="so-largo so-amplo" href="/#jogos" aria-current={atual === 'jogos' ? 'page' : undefined}>Jogos</a>
        <a href="/cartas/" aria-current={atual === 'cartas' ? 'page' : undefined}>Cartas</a>
        <a href="/ranking/" aria-current={atual === 'ranking' ? 'page' : undefined}>Ranking</a>
        <a className="so-largo" href="/tempo/" aria-current={atual === 'tempo' ? 'page' : undefined}>Tempo de jogo</a>
      </nav>
      <a className={`eu${tem ? ' entrou' : ''}`} href="/progresso/" title="Meu progresso" aria-label="Eu, meu progresso" aria-current={atual === 'progresso' ? 'page' : undefined}>
        <MeuAvatar tamanho={40} />
        <span className="curto">Eu</span>
        <span className="inteiro">Meu progresso</span>
      </a>
      <BotaoDoPainel />
      <BotaoTema />
    </header>
    <EsperaControle />
    {/* guarda o lugar do menu enquanto ele está preso no alto */}
    {modo && <div aria-hidden="true" style={{ flex: 'none', height: alto }} />}
    </>
  );
}

/** Navegador que não guarda nada: avisa antes de a pessoa ganhar o que vai se perder. */
function SemMemoria() {
  return useSemMemoria() ? <p className="faixa sem-memoria" role="status">Este navegador não está guardando nada. Você pode jogar, mas recordes e cartas se perdem ao fechar.</p> : null;
}

/** O que toda página avisa no alto, com a moldura comum ou a dos jogos. */
export function Avisos() {
  return <><SemMemoria /><AvisoDoSite /><Presentes /></>;
}

export function Moldura({ atual, children }: { atual?: Atual; children: ReactNode }) {
  // A página já mostra o que é da pessoa: public/tema.js pode parar de esconder.
  useEffect(() => document.documentElement.removeAttribute('data-espera'), []);
  return (
    <>
      <Topo atual={atual} />
      <Avisos />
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
        <BotaoTema noRodape />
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
        <ul role="list" aria-label="Regras do site">{regras.map(([href, nome]) => <li key={href}><a href={href}>{nome}</a></li>)}<li><a href="#">Voltar ao topo</a></li></ul>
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
