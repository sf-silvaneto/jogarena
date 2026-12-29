import { Email, Regras } from '../Regras';
import { RESPONSAVEL } from '../responsavel';

export function Privacidade() {
  return (
    <Regras endereco="/privacidade/" titulo="Privacidade" bicho="tatu" atualizada="29 de dezembro de 2026"
      texto="Você joga sem cadastro e sem dizer quem é. Não há anúncios, e ninguém acompanha o que você faz em outros sites."
      resumo={[
        { titulo: 'Só jogar', texto: 'Recordes, cartas e escolhas ficam no seu aparelho. Recebemos só somas: que uma página abriu, que uma partida começou, de qual tipo de aparelho e de onde a pessoa chegou, sem saber de quem. No desafio do dia, guardamos também a hora, por cerca de dois dias. Para entregar o site e barrar abusos, usamos dados técnicos da conexão.' },
        { titulo: 'Entrar no ranking', texto: 'Apelido, avatar e resultados aparecem para todos. Você apaga quando quiser, e nós apagamos depois de um ano sem você enviar pontos.' },
        { titulo: 'Criar um código', texto: 'Uma cópia do progresso fica conosco e deixa de valer em 24 horas.' },
        { titulo: 'Entrar com Google', texto: 'É opcional. Guardamos o seu progresso, sem nome, e-mail nem foto. Você apaga a conta quando quiser.' },
        { titulo: 'Escrever para nós', texto: 'A mensagem é apagada até seis meses depois de resolver o assunto.' },
      ]}
      secoes={[
        { id: 'so-jogar', titulo: 'Se você só joga', corpo: <>
        <p>Estas coisas ficam guardadas só no seu aparelho. Para nós, vão só somas: que uma página abriu, que uma partida começou, e a hora em que o desafio do dia começou, apagada em cerca de dois dias. A contagem de visitas está na seção <a href="#contagem">contagem de visitas e partidas</a>. O resto da lista só vem se você <a href="#ranking">entrar no ranking</a>, <a href="#codigo">criar um código</a> ou <a href="#conta">entrar com Google</a>:</p>
        <ul>
          <li>seu recorde e até onde você chegou nos desafios do dia;</li>
          <li>suas cartas e os dias em que você venceu desafios;</li>
          <li>seus jogos favoritos e o último que você abriu;</li>
          <li>o avatar que você montou e o apelido que escolheu;</li>
          <li>os outros perfis deste navegador, se vocês criaram: são só seus e nunca vêm para nós;</li>
          <li>se você escolheu o tema claro ou o escuro;</li>
          <li>quais tutoriais você já viu;</li>
          <li>a última pista que você desenhou em Desenhe e Corra e a qualidade de imagem que funcionou no seu aparelho;</li>
          <li>o volume do som, se ele está desligado e se você pediu menos movimento e luzes;</li>
          <li>quanto tempo você jogou no último dia e o limite, se você escolheu um, e a senha do responsável, embaralhada;</li>
          <li>os avisos do site: quais jogos estão fora do ar e qual foi o último presente que você viu;</li>
          <li>o dia da sua última visita, guardado só como um número, para contar quantos aparelhos diferentes vieram hoje. Ele não diz quem é você;</li>
          <li>os arquivos dos jogos mais pesados, para eles abrirem mais rápido na próxima vez.</li>
        </ul>
        <p>Para apagar, abra <a href="/progresso/#apagar">Meu progresso</a> e toque em “Apagar tudo”. Sai tudo o que está nesta lista e, se você entrou no ranking, também seu nome e seus pontos. Ficam só os outros perfis, o tempo jogado, o limite e a senha dele. Cada perfil é apagado separado. O limite de tempo só sai na página <a href="/tempo/">Tempo de jogo</a> ou limpando os dados deste site no navegador. A Jogarena não usa cookies de propaganda nem de medição.</p>
        </> },
        { id: 'conta', titulo: 'Se você entrar com Google', corpo: <>
        <p>Entrar é opcional e fica em <a href="/progresso/">Meu progresso</a>. Você joga tudo sem conta. O Google confirma que é você e nos manda um número de identificação. Não pedimos seu nome, e-mail, foto nem contatos. Guardamos:</p>
        <ul>
          <li>esse número, embaralhado, para reconhecer você na próxima vez;</li>
          <li>recordes, resultados do desafio do dia, cartas, dias em que venceu, favoritos e avatar;</li>
          <li>a sua ilha em Vida na Ilha, com os nomes que você escreveu para a pessoa e para a ilha, e a sua vida de pescador em Pesca em Alto-Mar;</li>
          <li>o último dia em que a conta foi usada.</li>
        </ul>
        <p>Um cookie mantém você dentro por até 90 dias e só serve para isso. Se você marcar que o aparelho é da escola ou de outra pessoa, são no máximo 4 horas, ou até fechar o navegador. O limite e o tempo de jogo não vão para a conta. Ninguém vê o seu progresso, e a conta não cria perfil público. O que aparece para todos é só o ranking, se você entrar nele.</p>
        <p><strong>Para apagar:</strong> em <a href="/progresso/">Meu progresso</a>, toque em “Apagar minha conta” ou, para tirar também o perfil e os pontos do ranking, em “Apagar tudo, com a conta”. Some na hora do banco em uso; cópias de segurança da Cloudflare podem levar até 30 dias. Conta parada por um ano também é apagada. Usamos esses dados só para prestar o serviço que você pediu, que é guardar o seu progresso.</p>
        </> },
        { id: 'codigo', titulo: 'Código para outro aparelho', corpo: <>
        <p>Só se você tocar em “Criar código”, guardamos uma cópia dos seus recordes, cartas, dias em que venceu, favoritos, avatar, da sua ilha e da sua vida de pescador, para o outro aparelho buscar. Na ilha vão os nomes que você escreveu nela: use nomes inventados. Fora isso, não vai nada que diga quem é você. Quem tiver o código consegue copiar tudo isso. Ele funciona uma vez só, e a cópia é apagada na hora em que alguém o abre. Se ninguém abrir, ele deixa de valer em 24 horas, e a cópia sai quando alguém volta a usar o serviço depois disso.</p>
        </> },
        { id: 'contagem', titulo: 'Contagem de visitas e partidas', corpo: <>
        <p>Para saber quantas pessoas usam o site, quais páginas abrem, de onde vêm e o que quebra, o site manda avisos ao servidor e nós só somamos. Não usamos cookies de medição, não há número de visita nem anúncios, e o que é guardado não permite saber quem visitou.</p>
        <ul>
          <li><strong>Visitas:</strong> cada chegada ao site soma uma. Guardamos a hora, em qual página a pessoa entrou, se veio direto, de uma busca, do WhatsApp, de um convite de amigo, de uma rede social ou de outro site, e se o aparelho é celular, tablet ou computador. O endereço de onde a pessoa saiu não é enviado, só essas categorias.</li>
          <li><strong>Pessoas:</strong> quando o aparelho entra no site pela primeira vez no dia, a soma é de mais um aparelho. Para isso o seu aparelho guarda só o número do dia da visita. É uma contagem por dia: quem volta noutro dia conta de novo, e não dá para acompanhar ninguém de um dia para o outro.</li>
          <li><strong>Partidas:</strong> guardamos qual jogo começou e, na tela de resultado, quanto tempo durou e se o desafio foi vencido, por jogo e por dia. É assim que sai a lista de mais jogados.</li>
          <li><strong>Erros:</strong> se um jogo parar, não abrir, demorar mais de 20 segundos ou um vídeo não tocar, o aparelho avisa a página, o que houve, o nome do erro, o lugar no nosso código e o sistema e o navegador em palavras gerais, como “Android com Chrome”. O texto do erro e o que a pessoa estava fazendo não são enviados. Erros com cara de conversa são descartados.</li>
          <li><strong>Presentes:</strong> somamos quantos aparelhos receberam cada carta de presente.</li>
        </ul>
        <p>Para barrar abusos, contamos quantos envios chegam de cada conexão, e o endereço IP vai embaralhado, como está dito na seção <a href="#ranking">ranking</a>. Os erros ficam 90 dias e depois são apagados. As somas de visitas, partidas e presentes são pequenas e não são ligadas a você, então ficam para mostrar o histórico do site. As suas próprias visitas não entram na conta quando você está no painel do site.</p>
        </> },
        { id: 'ranking', titulo: 'Se você entrar no ranking', corpo: <>
        <p>Ao começar um desafio do dia, o jogo avisa o servidor. Guardamos um número sorteado para a partida, qual é o jogo e a hora em que ela começou. Isso serve para conferir pontuações falsas, não mostra quem é você e é apagado por volta de dois dias depois.</p>
        <p>Você só aparece na lista se tocar em “Entrar no ranking”. Nesse caso, guardamos:</p>
        <ul>
          <li>o apelido que você escreveu ou o que sugerimos, como “Capivara Veloz 42”, o seu avatar e o seu melhor resultado em cada jogo, que ficam visíveis para todos nas listas de hoje, da semana, do mês e desde o começo;</li>
          <li>o dia, a hora e a duração da melhor partida de cada dia, que só nós vemos;</li>
          <li>um código sorteado que fica no seu aparelho. No servidor, ele fica embaralhado, e serve só para você ver a sua posição e melhorar ou apagar os seus pontos.</li>
        </ul>
        <p>Se alguém <a href="/denuncias/">denunciar</a> o seu apelido, guardamos o apelido, o motivo, quantas vezes foi denunciado e desde quando, até uma pessoa olhar. Não guardamos quem denunciou. Um apelido que trocamos por ofender ou mostrar dados de alguém fica em uma lista de nomes que não podem voltar, sem dizer de quem era.</p>
        <p>Quem cuida do site vê o histórico do que mudou no painel, por 90 dias: as frases dizem o apelido da pessoa, o jogo e o que foi feito. Os acessos ao painel também ficam nesse histórico, sem o seu e-mail. O e-mail do dono não é guardado: só é comparado com o cadastrado no servidor.</p>
        <p>Às vezes damos uma carta de presente. Se ela for só para você, guardamos qual é e o recado junto do seu nome no ranking, por cerca de 30 dias. Para saber se há presente, o seu aparelho nos mostra o código sorteado do ranking.</p>
        <p>Como há uma lista desde o começo, guardamos isso enquanto você continuar enviando pontos. Depois de um ano sem enviar, apagamos tudo. Quem entrou até 25 de dezembro de 2026 e não enviar mais nada sai em sete dias, como dizia esta página. Não pedimos nome de verdade, idade, foto, telefone nem lugar, e pedimos que ninguém escreva isso no apelido.</p>
        <p>Para barrar abusos no ranking, nas denúncias, nos códigos e na contagem de partidas, contamos quantos envios chegam de cada conexão. Guardamos essa conta com o endereço IP embaralhado, e ela é apagada no primeiro envio do dia seguinte.</p>
        <p><strong>Para apagar antes:</strong> abra o <a href="/ranking/">ranking</a> no mesmo aparelho e toque em “Apagar meu nome e meus pontos”.</p>
        </> },
        { id: 'motivos', titulo: 'Por que podemos usar esses dados', corpo: <>
        <p>Usamos o mínimo para mostrar o ranking em que você escolheu entrar, para guardar a cópia que você pediu e para manter a disputa justa e o site seguro. Na lei, isso é o legítimo interesse (LGPD, art. 7º, IX). Como crianças e adolescentes também jogam, o interesse deles vem primeiro (art. 14): por isso ninguém precisa dizer quem é, entrar é uma escolha e dá para apagar tudo com um toque. Não vendemos dados, não montamos perfil e não usamos nada disso para propaganda.</p>
        </> },
        { id: 'quem', titulo: 'Quem mais participa', corpo: <>
        <p>O site e o banco de dados ficam na Cloudflare, que recebe dados técnicos da conexão, como o endereço IP, para entregar as páginas e proteger o serviço. Se você escolher entrar, o Google sabe que você usou a conta dele aqui. As páginas são entregues pelo servidor da Cloudflare mais perto de você, e os dados podem ser guardados ou tratados fora do Brasil. Veja a <a href="https://www.cloudflare.com/pt-br/privacypolicy/">política de privacidade da Cloudflare</a>.</p>
        <p>Os botões “Desafiar no WhatsApp” e “Chamar amigos no WhatsApp” abrem o WhatsApp com uma mensagem pronta. Você escolhe para quem enviar, e a Jogarena não vê seus contatos.</p>
        <p>Se você nos escrever, a mensagem fica no Gmail, do Google, que também pode guardá-la fora do Brasil. Junto com ela vem o seu endereço de e-mail, mesmo que você não escreva seu nome. Usamos só para responder e apagamos até seis meses depois de resolver o assunto, a não ser que a lei ou uma autoridade mande guardar por mais tempo.</p>
        </> },
        { id: 'menores', titulo: 'Crianças e adolescentes', corpo: <>
        <p>A Jogarena pode ser usada por menores de idade, então olhamos os riscos antes de abrir cada recurso:</p>
        <ul>
          <li><strong>Contato com estranhos:</strong> não existe. Não há chat, comentário nem mensagem entre jogadores.</li>
          <li><strong>Exposição:</strong> ninguém entra no ranking sem querer. Já vem um apelido pronto, e quem quiser escreve outro. Um filtro barra ofensa e telefone, mas não reconhece todo nome, escola ou endereço: ajudem a criança a escolher um apelido que não diga quem ela é, e <a href="/denuncias/">avisem</a> se virem algo errado.</li>
          <li><strong>Conta:</strong> não é preciso ter. Quem entra com Google não nos passa nome, e-mail nem idade; com menos de 16 anos, entre junto com um responsável.</li>
          <li><strong>Gastos:</strong> não há compras, anúncios, prêmio em dinheiro nem caixa de recompensa.</li>
          <li><strong>Tempo de jogo:</strong> não mandamos avisos para você voltar e nenhum prêmio exige jogar dias seguidos: os dias em que você vence somam no seu ritmo. Dá para pausar e sair quando quiser, ver quanto jogou no dia e <a href="/tempo/">escolher um limite</a>.</li>
          <li><strong>Conteúdo:</strong> a página de cada jogo diz, para os responsáveis, o que aparece nele.</li>
        </ul>
        <p>Para pais e responsáveis: joguem uma partida antes e combinem um <a href="/tempo/">limite de tempo</a>. Para apagar os pontos de uma criança, usem o botão do ranking no aparelho dela ou escrevam para nós.</p>
        </> },
        { id: 'direitos', titulo: 'Seus direitos', corpo: <>
        <p>A lei (LGPD, art. 18) garante que você possa pedir, de graça, para saber o que guardamos, receber uma cópia, corrigir, apagar ou reclamar do uso dos seus dados. Respondemos em até 15 dias corridos. Como não sabemos quem é quem, talvez seja preciso dizer o nome que aparece no ranking e o dia.</p>
        <p>Quem responde pela Jogarena é {RESPONSAVEL}. Escreva para <Email assunto="Privacidade na Jogarena" />. Se não resolvermos, você pode procurar a Autoridade Nacional de Proteção de Dados, a <a href="https://www.gov.br/anpd/pt-br">ANPD</a>.</p>
        <p>As regras para usar o site estão nos <a href="/termos/">termos de uso</a>. Se esta página mudar, trocamos a data do começo. Se a mudança for importante, avisamos também na página inicial.</p>
        </> },
      ]} />
  );
}
