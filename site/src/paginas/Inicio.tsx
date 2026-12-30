import { Realce } from '../Realce';
import type { ReactNode } from 'react';
import { Album } from '../Album';
import { CartaDoDia, ChamadaFinal } from '../DesafioDoDia';
import { AvisoDeFavorito } from '../Favoritos';
import { muitosJogos } from '../jogos';
import { MaisJogados } from '../MaisJogados';
import { Moldura } from '../Moldura';
import { Palco } from '../Palco';
import { RankingGeral } from '../Ranking';

// Valem para qualquer jogo: o que é de um jogo só fica na página dele.
const perguntas: { p: string; r: ReactNode }[] = [
  { p: 'Preciso pagar ou me cadastrar?', r: <p>Não. Todos os jogos são grátis, sem compra, assinatura nem propaganda. É só abrir e jogar.</p> },
  { p: 'Funciona no meu celular?', r: <p>A maioria dos jogos abre no celular e no computador, direto no navegador. A página de cada um, em “Como jogar”, mostra os comandos, o aparelho que ele precisa e quanto ele baixa de internet. Se o seu celular é simples, escolha “Leves” no álbum de jogos.</p> },
  { p: 'Funciona com controle?', r: <p>Sim, nos jogos e no site inteiro. Ligue o controle e aperte qualquer botão: as dicas aparecem embaixo da tela, com os nomes do seu controle. O botão View, Create ou − abre a ajuda.</p> },
  { p: 'Como funciona o desafio do dia?', r: <p>Todo dia cada jogo ganha uma meta nova, igual para todo mundo. Você pode tentar quantas vezes quiser até a meia-noite de Brasília, e a partida vale para o dia em que começou. Quem vence ganha uma carta. Batida a meta, continuar é só se quiser.</p> },
  { p: 'Como desafio um amigo?', r: <p>Jogue o desafio do dia e toque em “Desafiar no WhatsApp”. A mensagem já vai pronta, com a sua marca. Quem abrir o link joga o mesmo desafio e tenta passar você. O WhatsApp é outro aplicativo: criança pede a um responsável para mandar.</p> },
  { p: 'Para que servem as cartas?', r: <p>Cada dia do mês tem um bicho brasileiro. O primeiro desafio que você vence no dia dá a carta de hoje, e o segundo recupera uma que ficou para trás: uma por dia. Conquistas também dão carta e liberam peças para o seu avatar. Nada é sorteado nem vendido.</p> },
  { p: 'Meu nome aparece para os outros?', r: <p>Só se você tocar em “Entrar no ranking”. Nesse caso, todos veem o apelido, o avatar e os pontos. Use um apelido que não diga quem você é. Dá para <a href="/ranking/">apagar tudo</a> quando quiser, no mesmo aparelho em que entrou. Veja <a href="/privacidade/">o que guardamos</a>.</p> },
  { p: 'Uma criança pode jogar?', r: <><p>O site foi pensado também para menores: não há chat, contato com estranhos nem caixa de recompensa, e o ranking é opcional.</p><p>A página de cada jogo conta, para os responsáveis, o que aparece nele. Jogue uma partida antes e combinem um <a href="/tempo/">limite de tempo</a>.</p></> },
  { p: 'Troquei de aparelho. Perco tudo?', r: <p>Não, se você salvar antes. Em <a href="/progresso/">Meu progresso</a>, entre com Google ou crie um código para levar ao outro aparelho. Sem isso, recordes e cartas ficam só no navegador em que você joga, e somem se os dados dele forem apagados. Em janela anônima, nada fica guardado.</p> },
  { p: 'Mais gente joga no mesmo aparelho?', r: <p>No fim de <a href="/progresso/#perfis">Meu progresso</a>, toque em “Mais alguém joga neste aparelho?”. Cada pessoa fica com os seus recordes, as suas cartas e o seu avatar.</p> },
  { p: 'E se a internet cair?', r: <p>A partida continua, e o recorde e a carta ficam guardados no seu aparelho. Para entrar no ranking, precisa de internet no começo e no fim da partida.</p> },
];

export function Inicio() {
  return (
    <Moldura atual="jogos">
      <main id="conteudo" tabIndex={-1}>
        <Palco />
        <div className="faixa vitrine">
          <Album />
          <AvisoDeFavorito />
          <CartaDoDia />
          <RankingGeral />
          {muitosJogos && <MaisJogados />}
        </div>
        <section className="faixa" aria-labelledby="combinado">
          <div className="combinado">
            <div>
              <h2 id="combinado"><Realce texto="Tempo de jogo *em família*" /></h2>
              <p>Combinem <strong>um limite por dia</strong>, a partir de 5 minutos. O jogo avisa antes de acabar e depois para.</p>
              <p><strong>Sem chat, sem compra e sem propaganda.</strong> <a href="/privacidade/#menores">Veja como cuidamos de crianças e adolescentes</a>.</p>
            </div>
            <a className="botao escuro" href="/tempo/">Escolher o limite</a>
          </div>
        </section>
        <section className="faixa duvidas" aria-labelledby="duvidas">
          <div className="duvidas-ao-lado">
            <h2 id="duvidas"><Realce texto="*Dúvidas*" /></h2>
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
