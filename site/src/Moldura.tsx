import type { ReactNode } from 'react';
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

export function Topo() {
  return (
    <header className="topo">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <a className="marca" href="/" translate="no">
        <img src="/icone.svg" alt="" width={40} height={40} />
        jogarena
      </a>
      <nav aria-label="Principal">
        <a href="/">Jogos</a>
        <a href="/sobre/">Sobre</a>
      </nav>
      <BotaoTema />
    </header>
  );
}

export function Moldura({ children }: { children: ReactNode }) {
  return (
    <>
      <Topo />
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
        <p>Feito no Brasil. Brasa é uma versão modificada de Cinderwatch, de kevintngo.</p>
      </div>
      <nav aria-label="Rodapé">
        <a href="/jogos/brasa/">Como jogar Brasa</a>
        <a href="/sobre/#privacidade">Privacidade</a>
        <a href="/sobre/#contato">Contato</a>
        <a href="/licencas.txt">Licenças</a>
      </nav>
    </footer>
  );
}
