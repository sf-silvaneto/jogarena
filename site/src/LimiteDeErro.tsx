import { Component, type ReactNode } from 'react';

/** Mostra uma saída em vez de página em branco se algo quebrar. O React só oferece isso em classe. */
export class LimiteDeErro extends Component<{ children: ReactNode }, { comErro: boolean }> {
  override state = { comErro: false };
  static getDerivedStateFromError() {
    return { comErro: true };
  }
  override componentDidCatch(erro: unknown) {
    console.error('Erro ao exibir a página:', erro);
    window.dispatchEvent(new CustomEvent('jogarena:erro', { detail: { tipo: 'pagina', erro } })); // public/estado.js conta
  }
  override render() {
    if (!this.state.comErro) return this.props.children;
    return (
      <main className="faixa perdido">
        <div role="alert">
          <h1>O caramelo tropeçou no fio</h1>
          <p>Algo deu errado nesta página. Seus recordes continuam guardados.</p>
        </div>
        {/* Link comum: recarrega o site do zero. */}
        <a className="botao" href="/">Abrir o site de novo</a>
      </main>
    );
  }
}
