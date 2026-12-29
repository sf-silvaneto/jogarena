import { Regras } from '../Regras';

export function Sobre() {
  return (
    <Regras endereco="/sobre/" titulo="Sobre a Jogarena" bicho="tucano"
      texto="Um site brasileiro com vários jogos grátis, fáceis de achar e de começar."
      secoes={[
        { id: 'ideia', titulo: 'Por que ela existe', corpo: <>
          <p>Jogar com os amigos não deveria depender de aparelho caro, de instalar programa nem de pagar para continuar. A Jogarena junta jogos de vários tipos em um só lugar: você abre o site, escolhe um e começa. Sempre que um jogo novo fica pronto, ele entra na lista.</p>
          <p>Todo dia cada jogo tem um desafio, igual para todo mundo. Venceu? Mande para um amigo e veja se ele consegue também.</p>
        </> },
        { id: 'combinado', titulo: 'O nosso combinado', corpo: <ul>
          <li><strong>É grátis.</strong> Não há compra, assinatura nem propaganda.</li>
          <li><strong>Quem paga as contas?</strong> É um projeto pessoal, mantido por Silva Neto. Se isso mudar, contamos aqui.</li>
          <li><strong>É em português,</strong> feito no Brasil.</li>
          <li><strong>Você não precisa se cadastrar.</strong> Entrar no ranking é uma escolha.</li>
          <li><strong>O endereço é um só:</strong> jogarena.pages.dev. Desconfie de cópias que peçam senha, telefone ou dinheiro.</li>
          <li><strong>Ganha quem joga.</strong> Nada é sorteado nem vendido.</li>
          <li><strong>Menores também jogam.</strong> Por isso não há chat nem contato com estranhos, e dá para combinar um <a href="/tempo/">limite de tempo</a>.</li>
        </ul> },
        { id: 'acessibilidade', titulo: 'Acessibilidade', corpo: <>
          <p>Queremos que mais gente consiga jogar. Hoje funciona assim:</p>
          <ul>
            <li>o site inteiro e os menus dos jogos funcionam com teclado e têm textos para leitores de tela;</li>
            <li>com um controle ligado, dá para usar o site inteiro sem mouse: aperte qualquer botão, e as dicas aparecem embaixo da tela, com os nomes do seu controle;</li>
            <li>em <a href="/progresso/#conforto">Luzes, movimento e som</a>, você reduz clarões e balanço em todos os jogos de uma vez;</li>
            <li>nenhum jogo depende de som, e todos podem ser pausados;</li>
            <li>as partidas ainda são muito visuais, têm tempo correndo e pedem mais de um botão junto nos jogos de dirigir.</li>
          </ul>
          <p>Algo impede você de jogar? Conte em <a href="/contato/">Contato</a> qual é o jogo e o que atrapalha.</p>
        </> },
        { id: 'contato', titulo: 'Fale com a gente', corpo: <p>Tem uma ideia ou achou um erro? Veja como escrever em <a href="/contato/">Contato</a>.</p> },
        { id: 'denuncias', titulo: 'Viu algo errado?', corpo: <p>Pontuação falsa, nome que ofende ou risco para uma criança: conte em <a href="/denuncias/">Denúncias</a>. Uma pessoa lê cada uma.</p> },
        { id: 'creditos', titulo: 'Créditos', corpo: <>
          <p>Alguns jogos partem de projetos de outras pessoas, que permitem modificar e publicar. Os créditos ficam no fim da página de cada jogo.</p>
          <p>A Jogarena é desenvolvida por <a href="https://github.com/sf-silvaneto" rel="author">Silva Neto</a>.</p>
        </> },
      ]} />
  );
}
