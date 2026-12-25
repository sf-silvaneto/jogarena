import { jogos } from '../jogos';
import { Moldura } from '../Moldura';

export function NaoEncontrada() {
  return (
    <Moldura>
      <main className="faixa perdido" id="conteudo" tabIndex={-1}>
        <img src="/img/caramelo.svg" alt="" width={220} height={226} />
        <h1>O caramelo farejou e não achou</h1>
        <p>Esta página não existe. O endereço pode ter mudado ou ter sido digitado errado. Que tal um jogo?</p>
        <ul className="atalhos" role="list">
          {jogos.flatMap(j => (j.situacao === 'pronto' ? [
            <li key={j.id} className={j.onde.celular ? undefined : 'so-computador'}>
              <a href={`${j.endereco}#direto=1`}><img src={j.imagem} alt="" width={1000} height={750} /><span className="so-leitor">Jogar </span><span translate="no">{j.nome}</span></a>
            </li>,
          ] : []))}
        </ul>
        <a className="botao" href="/">Ir para a página inicial</a>
      </main>
    </Moldura>
  );
}
