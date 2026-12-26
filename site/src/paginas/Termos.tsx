import { Moldura } from '../Moldura';
import { RESPONSAVEL } from '../responsavel';

export function Termos() {
  return (
    <Moldura>
      <main className="texto" id="conteudo" tabIndex={-1}>
        <h1>Termos de uso</h1>
        <p>As regras para jogar e participar da Jogarena, em português simples. Ao usar o site, você concorda com elas.</p>
        <p>Atualizados em 25 de dezembro de 2026.</p>

        <h2>O que é a Jogarena</h2>
        <p>Um site de jogos grátis que rodam no navegador. Não há compras, assinatura, anúncios nem prêmio em dinheiro. Quem responde pelo site é {RESPONSAVEL}, e o contato é <a href="mailto:silvaneto.cc@gmail.com?subject=Termos%20da%20Jogarena">silvaneto.cc@gmail.com</a>.</p>

        <h2 id="menores">Se você tem menos de 18 anos</h2>
        <p>Leia esta página com um responsável e combinem juntos o que jogar e por quanto tempo. A página <a href="/tempo/">Tempo de jogo</a> ajuda a escolher um limite. Os pais e responsáveis podem pedir para apagar os dados de um filho a qualquer momento.</p>

        <h2 id="ranking">Ranking, apelido e avatar</h2>
        <p>Entrar no ranking é uma escolha. Se você entrar, seu apelido, seu avatar e seus resultados aparecem para todos nas listas de hoje, da semana, do mês e desde o começo. Você pode sair e apagar tudo quando quiser. Então:</p>
        <ul>
          <li>não use nome completo, telefone, escola, endereço nem dados de outra pessoa;</li>
          <li>não use nome que ofenda, ameace, discrimine ou tenha conteúdo sexual;</li>
          <li>não finja ser outra pessoa nem a equipe da Jogarena;</li>
          <li>jogue de verdade: não use programa, robô ou falha do jogo para aumentar o resultado.</li>
        </ul>
        <p>Podemos esconder ou retirar um nome ou uma pontuação que quebre estas regras. Não concorda? Escreva em até 30 dias: explicamos o motivo, uma pessoa olha de novo e a resposta sai em até 15 dias. Se vir algo errado, <a href="/sobre/#denuncias">faça uma denúncia</a>.</p>

        <h2>Cartas, conquistas e enfeites</h2>
        <p>Cartas e peças de avatar são ganhas jogando. Nada é sorteado nem vendido, e nada disso vale dinheiro ou pode ser trocado. Elas ficam no seu aparelho: se você limpar o navegador sem fazer um <a href="/progresso/#codigo">código ou uma cópia de reserva</a>, não temos como devolver.</p>

        <h2>O que não pode</h2>
        <ul>
          <li>tentar derrubar, invadir ou sobrecarregar o site;</li>
          <li>usar o site para enganar alguém, espalhar programa malicioso ou cometer crime;</li>
          <li>apresentar a Jogarena como se fosse sua.</li>
        </ul>
        <p>Achou uma falha de segurança? Avise por e-mail antes de contar a outras pessoas.</p>

        <h2>De quem são os jogos</h2>
        <p>Alguns jogos partem de projetos de outras pessoas, com licença que permite modificar e publicar. Os autores estão nos <a href="/sobre/#creditos">créditos</a>, e as regras de cada parte, nas <a href="/licencas.txt">licenças</a>. O nome Jogarena, o mascote e os desenhos feitos para o site não podem ser usados como se fossem de outro produto. Você pode gravar e publicar vídeos jogando.</p>

        <h2>Se algo falhar</h2>
        <p>Cuidamos para o site funcionar bem, mas ele é grátis e pode ficar fora do ar, mudar ou deixar de ter um jogo. O desempenho depende do seu aparelho e da sua internet. Os jogos têm movimento e luzes: se sentir enjoo, tontura ou mal-estar, pare. Defenda o Fogo e Resgate no Temporal têm opções para suavizar os clarões. Nada aqui tira direitos que a lei brasileira garante a você, como os do Código de Defesa do Consumidor e do Estatuto da Criança e do Adolescente.</p>

        <h2>Seus dados</h2>
        <p>O que guardamos, por quanto tempo e como apagar está na página de <a href="/privacidade/">privacidade</a>.</p>

        <h2>Mudanças e lei</h2>
        <p>Se estas regras mudarem, trocamos a data do começo. Vale a lei brasileira, e você pode procurar a Justiça da cidade onde mora.</p>
      </main>
    </Moldura>
  );
}
