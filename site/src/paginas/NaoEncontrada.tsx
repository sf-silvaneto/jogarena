import { Moldura } from '../Moldura';

export function NaoEncontrada() {
  return (
    <Moldura>
      <main className="faixa perdido" id="conteudo" tabIndex={-1}>
        <img src="/img/caramelo.svg" alt="" width={200} height={196} />
        <h1>O caramelo farejou e não achou</h1>
        <p>Esta página não existe. O endereço pode ter mudado ou ter sido digitado errado.</p>
        <a className="botao" href="/">Ver os jogos</a>
      </main>
    </Moldura>
  );
}
