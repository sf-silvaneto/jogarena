import { Email, Regras } from '../Regras';
import { RESPONSAVEL } from '../responsavel';

export function Termos() {
  return (
    <Regras endereco="/termos/" titulo="Termos de uso" bicho="jabuti" atualizada="29 de dezembro de 2026"
      texto="As regras para jogar e participar da Jogarena, em português simples. Ao usar o site, você concorda com elas."
      resumo={[
        { titulo: 'Jogue de verdade', onde: 'proibido', texto: 'Nada de robô, programa ou falha do jogo para subir no ranking.' },
        { titulo: 'Escolha um bom apelido', onde: 'ranking', texto: 'Sem ofensa e sem dados seus ou de outra pessoa. Todos veem.' },
        { titulo: 'Nada é vendido', onde: 'cartas', texto: 'Jogos, cartas e peças de avatar são grátis e não valem dinheiro.' },
        { titulo: 'Menor de 18?', onde: 'menores', texto: 'Leia com um responsável e combinem o tempo de jogo.' },
      ]}
      secoes={[
        { id: 'o-site', titulo: 'O que é a Jogarena', corpo: <>
        <p>Um site de jogos grátis que rodam no navegador. Não há compras, assinatura, anúncios nem prêmio em dinheiro. Quem responde pelo site é {RESPONSAVEL}, e o contato é <Email assunto="Termos da Jogarena" />.</p>
        </> },
        { id: 'menores', titulo: 'Se você tem menos de 18 anos', corpo: <>
        <p>Leia esta página com um responsável e combinem juntos o que jogar e por quanto tempo. A página <a href="/tempo/">Tempo de jogo</a> ajuda a escolher um limite. Os responsáveis podem pedir para apagar os dados da criança a qualquer momento.</p>
        </> },
        { id: 'ranking', titulo: 'Ranking, apelido e avatar', corpo: <>
        <p>Entrar no ranking é uma escolha. Se você entrar, seu apelido, seu avatar e seus resultados aparecem para todos nas listas de hoje, da semana, do mês e desde o começo. Você pode sair e apagar tudo quando quiser, no mesmo aparelho em que entrou ou escrevendo para nós. Então:</p>
        <ul>
          <li>não use nome completo, telefone, escola, endereço nem dados de outra pessoa;</li>
          <li>não use nome que ofenda, ameace, discrimine ou tenha conteúdo sexual;</li>
          <li>não finja ser outra pessoa nem a equipe da Jogarena;</li>
          <li>jogue de verdade: não use programa, robô ou falha do jogo para aumentar o resultado.</li>
        </ul>
        <p>Podemos esconder ou retirar um nome ou uma pontuação que quebre estas regras. Não concorda? Escreva em até 30 dias: explicamos o motivo, uma pessoa olha de novo e a resposta sai em até 15 dias. Se vir algo errado, <a href="/denuncias/">faça uma denúncia</a>.</p>
        </> },
        { id: 'conta', titulo: 'Conta com Google e código', corpo: <>
        <p>Ninguém precisa de conta para jogar. Se você quiser, pode entrar com a sua conta Google para ter o mesmo progresso em outros aparelhos. Com menos de 16 anos, entre junto com um responsável.</p>
        <p>Você apaga a conta quando quiser em <a href="/progresso/">Meu progresso</a>. O que estava guardado nela sai do servidor, e o progresso continua no aparelho em que você está. Isso não tira você do ranking, que tem um botão próprio.</p>
        <p>O código para levar o progresso é para você mudar de aparelho. Quem recebe o código fica com uma cópia de tudo, então não mande para outra pessoa. O que guardamos em cada caso está em <a href="/privacidade/#conta">Privacidade</a>.</p>
        </> },
        { id: 'limites', titulo: 'Limites de uso', corpo: <>
        <p>Para o site continuar rápido e justo para todos, algumas ações têm uma espera ou um limite:</p>
        <ul>
          <li><strong>apelido:</strong> depois de salvar, dá para trocar de novo em 1 minuto. No ranking, cada pessoa troca de nome até 5 vezes por dia;</li>
          <li><strong>sorteio de apelido e de avatar:</strong> um a cada 2 segundos;</li>
          <li><strong>código para levar o progresso:</strong> um novo a cada minuto;</li>
          <li><strong>envios ao servidor:</strong> pontos, partidas, códigos, entradas na conta e pedidos para apagar têm um teto por conexão. Ele é alto, e quem joga normalmente não chega nele.</li>
        </ul>
        <p>Passou do limite? Nada é perdido: o site avisa, e é só esperar. Os jogos continuam funcionando.</p>
        </> },
        { id: 'cartas', titulo: 'Cartas, conquistas e enfeites', corpo: <>
        <p>Cartas e peças de avatar são ganhas jogando. Cada conquista diz o que fazer e se é fácil, média, difícil ou lendária. Nada é sorteado nem vendido, e nada disso vale dinheiro ou pode ser trocado. Elas ficam no seu aparelho: se você limpar o navegador sem fazer um <a href="/progresso/#codigo">código ou uma cópia de reserva</a>, não temos como devolver.</p>
        </> },
        { id: 'proibido', titulo: 'O que não pode', corpo: <>
        <ul>
          <li>tentar derrubar, invadir ou sobrecarregar o site;</li>
          <li>usar o site para enganar alguém, espalhar programa malicioso ou cometer crime;</li>
          <li>apresentar a Jogarena como se fosse sua.</li>
        </ul>
        <p>Achou uma falha de segurança? Avise por e-mail antes de contar a outras pessoas.</p>
        </> },
        { id: 'autores', titulo: 'De quem são os jogos', corpo: <>
        <p>A Jogarena é de Silva Neto, com todos os direitos reservados. Alguns jogos partem de projetos de outras pessoas, que permitem modificar e publicar: a parte delas continua delas, e os autores estão nos créditos, no fim da página de cada jogo. O nome Jogarena, o mascote e os desenhos feitos para o site não podem ser usados como se fossem de outro produto. Se você pensa em publicar um vídeo jogando, cuidado: ele pode mostrar voz, rosto e nome, e recebe comentários de quem você não conhece. Com menos de 18 anos, só com um responsável.</p>
        </> },
        { id: 'falhas', titulo: 'Se algo falhar', corpo: <>
        <p>Cuidamos para o site funcionar bem, mas ele é grátis e pode ficar fora do ar, mudar ou deixar de ter um jogo. O desempenho depende do seu aparelho e da sua internet. Os jogos têm movimento e luzes: se sentir enjoo, tontura ou mal-estar, pare. Os jogos com clarões têm opções para suavizá-los. Nada aqui tira direitos que a lei brasileira garante a você, como os do Código de Defesa do Consumidor e do Estatuto da Criança e do Adolescente.</p>
        </> },
        { id: 'fim', titulo: 'Se um jogo sair ou o site fechar', corpo: <>
        <p>Se um jogo for sair, avisamos na página dele com pelo menos 15 dias. Se a Jogarena for fechar, avisamos na página inicial com pelo menos 30 dias, para você copiar o seu progresso, e depois apagamos o que está no servidor. Só não dá para avisar antes em caso de falha grave ou de ordem da Justiça.</p>
        </> },
        { id: 'dados', titulo: 'Seus dados', corpo: <>
        <p>O que guardamos, por quanto tempo e como apagar está na página de <a href="/privacidade/">privacidade</a>.</p>
        </> },
        { id: 'lei', titulo: 'Mudanças e lei', corpo: <>
        <p>Se estas regras mudarem, trocamos a data do começo. Se a mudança for importante, avisamos também na página inicial. Vale a lei brasileira, e você pode procurar a Justiça da cidade onde mora.</p>
        </> },
      ]} />
  );
}
