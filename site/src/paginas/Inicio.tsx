import type { ReactNode } from 'react';
import { Album } from '../Album';
import { CartaDoDia, ChamadaFinal } from '../DesafioDoDia';
import { muitosJogos } from '../jogos';
import { MaisJogados } from '../MaisJogados';
import { Moldura } from '../Moldura';
import { Palco } from '../Palco';
import { RankingGeral } from '../Ranking';

// Valem para qualquer jogo: o que é de um jogo só fica na página dele.
const perguntas: { p: string; r: ReactNode }[] = [
  { p: 'Preciso pagar ou me cadastrar?', r: <p>Não. Todos os jogos são grátis, sem compra, assinatura nem propaganda. É só abrir e jogar.</p> },
  { p: 'Funciona no meu celular?', r: <p>A maioria dos jogos abre no celular e no computador, direto no navegador. A página de cada um, em “Como jogar”, mostra onde ele funciona, os comandos e quanto ele baixa de internet.</p> },
  { p: 'Como funciona o desafio do dia?', r: <p>Todo dia cada jogo ganha uma meta nova, igual para todo mundo. Você pode tentar quantas vezes quiser até a meia-noite de Brasília. Quem vence ganha uma carta.</p> },
  { p: 'Como desafio um amigo?', r: <p>Jogue o desafio do dia e toque em “Desafiar no WhatsApp”. A mensagem já vai pronta, com a sua marca. Quem abrir o link joga o mesmo desafio e tenta passar você.</p> },
  { p: 'Para que servem as cartas?', r: <p>Cada dia do mês tem um bicho brasileiro. O primeiro desafio que você vence no dia dá a carta de hoje, e cada outro recupera uma que ficou para trás. Conquistas também dão carta e liberam peças para o seu avatar. Nada é sorteado nem vendido.</p> },
  { p: 'Meu nome aparece para os outros?', r: <p>Só se você tocar em “Entrar no ranking”. Nesse caso, todos veem o apelido, o avatar e os pontos. Use um apelido que não diga quem você é. Dá para <a href="/ranking/">apagar tudo</a> quando quiser.</p> },
  { p: 'Meu filho pode jogar?', r: <><p>O site foi pensado também para menores: não há chat, contato com estranhos nem caixa de recompensa, e o ranking é opcional.</p><p>A página de cada jogo conta, para os pais, o que aparece nele. Jogue uma partida antes e combinem um <a href="/tempo/">limite de tempo</a>.</p></> },
  { p: 'Troquei de aparelho. Perco tudo?', r: <p>Recordes e cartas ficam no navegador em que você joga. Antes de trocar ou de limpar os dados, abra <a href="/progresso/">Meu progresso</a> e entre com Google, se quiser salvar tudo em uma conta, ou crie um código para levar ao outro aparelho.</p> },
];

export function Inicio() {
  return (
    <Moldura atual="jogos">
      <main id="conteudo" tabIndex={-1}>
        <Palco />
        <div className="faixa vitrine">
          <CartaDoDia />
          <RankingGeral />
          {muitosJogos && <Album />}
          {muitosJogos && <MaisJogados />}
        </div>
        <section className="faixa" aria-labelledby="combinado">
          <div className="combinado">
            <div>
              <h2 id="combinado">Pais: combinem o tempo de jogo</h2>
              <p>Escolham um limite por dia, a partir de 5 minutos. O jogo avisa antes de acabar e depois para.</p>
            </div>
            <a className="botao escuro" href="/tempo/">Escolher o limite</a>
          </div>
        </section>
        <section className="faixa duvidas" aria-labelledby="duvidas">
          <div className="duvidas-ao-lado">
            <h2 id="duvidas">Dúvidas</h2>
            <p>Não achou a sua? Escreva para a gente.</p>
            <a className="botao contorno" href="/contato/">Falar com a Jogarena</a>
          </div>
          <div>
            {perguntas.map(({ p, r }) => <details key={p}><summary>{p}</summary><div>{r}</div></details>)}
          </div>
        </section>
        <ChamadaFinal />
      </main>
    </Moldura>
  );
}
