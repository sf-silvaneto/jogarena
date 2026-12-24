import type { ReactNode } from 'react';

export function Topo() {
  return (
    <header className="topo">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <a className="marca" href="/" translate="no">
        <img src="/icone.svg" alt="" width={28} height={28} />
        Jogarena
      </a>
      <nav aria-label="Principal">
        <a href="/">Jogos</a>
        <a href="/sobre/">Sobre</a>
      </nav>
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
      <p>Brasa é uma versão modificada de Cinderwatch, de kevintngo.</p>
      <nav aria-label="Rodapé">
        <a href="/sobre/#privacidade">Privacidade</a>
        <a href="/sobre/#contato">Contato</a>
        <a href="/licencas.txt">Licenças</a>
      </nav>
    </footer>
  );
}
