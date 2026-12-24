import { Moldura } from '../Moldura';

export function NaoEncontrada() {
  return (
    <Moldura>
      <main className="texto">
        <h1>Esta página não existe</h1>
        <p>O endereço pode ter mudado ou ter sido digitado errado.</p>
        <a className="botao" href="/">Ver os jogos</a>
      </main>
    </Moldura>
  );
}
