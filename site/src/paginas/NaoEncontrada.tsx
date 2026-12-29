import { useProntos } from '../ajustes';
import { Moldura } from '../Moldura';
import { Parecido } from '../Parecido';
import { lerAparelhos } from '../Selos';
import { useSoToque } from '../aparelho';

export function NaoEncontrada() {
  const prontos = useProntos(), soToque = useSoToque(), atalhos = (soToque ? prontos.filter(j => j.onde.celular) : prontos).slice(0, 6);
  return (
    <Moldura>
      <main className="faixa perdido" id="conteudo" tabIndex={-1}>
        <img src="/img/caramelo.svg" alt="" width={220} height={226} />
        <h1>O caramelo farejou e não achou</h1>
        <p>Esta página não existe. O endereço pode ter mudado ou ter sido digitado errado. Que tal um jogo?</p>
        <p className="acoes"><a className="botao" href="/">Ir para a página inicial</a><a className="botao contorno" href="/#jogos">Ver todos os jogos</a></p>
        <Parecido />
        <ul className="atalhos" role="list">
          {atalhos.map(j => (
            <li key={j.id} className={j.onde.celular ? undefined : 'so-computador'}>
              <a href={j.detalhes}><img src={j.miniatura} srcSet={`${j.miniatura} 480w, ${j.imagem} 1000w`} sizes="(max-width:40em) 45vw, 190px" alt="" width={1000} height={750} loading="lazy" decoding="async" /><span translate="no">{j.nome}</span> <small>{lerAparelhos(j.onde)}</small></a>
            </li>
          ))}
        </ul>
        <p>Veio por um link da Jogarena? <a href="/contato/">Avise a gente</a>.</p>
      </main>
    </Moldura>
  );
}
