import { Moldura } from '../Moldura';

export function Sobre() {
  return (
    <Moldura atual="sobre">
      <main className="texto" id="conteudo" tabIndex={-1}>
        <h1>Sobre a Jogarena</h1>
        <p>A Jogarena é um site brasileiro de jogos grátis, em português, que rodam direto no navegador. Já dá para jogar Defenda o Fogo, uma defesa de torre, Resgate no Temporal, um resgate no mar, e duas corridas de derrapagem: Drift na Serra e Drift no Lago, este só para computador.</p>
        <p>Não precisa de cadastro, e não há chat, compras nem anúncios.</p>

        <h2 id="contato">Contato</h2>
        <p>Achou um problema ou tem uma sugestão? Escreva para <a href="mailto:silvaneto.cc@gmail.com">silvaneto.cc@gmail.com</a>. Seu e-mail será usado só para responder. Se você tem menos de 18 anos, peça a um responsável para escrever.</p>

        <h2 id="denuncias">Denúncias</h2>
        <p>Viu algo errado, como uma pontuação falsa, um conteúdo que ofende ou um risco para crianças e adolescentes? Escreva para <a href="mailto:silvaneto.cc@gmail.com?subject=Den%C3%BAncia%20na%20Jogarena">silvaneto.cc@gmail.com</a> com o assunto “Denúncia” e conte:</p>
        <ul>
          <li>em que página ou jogo aconteceu e o que você viu;</li>
          <li>o dia e, se for do ranking, o nome que aparece na lista;</li>
          <li>se quiser resposta, um contato. Não precisa dizer seu nome.</li>
        </ul>
        <p>Se você tem menos de 18 anos, peça ajuda a um responsável. Não mande foto, documento, endereço nem o nome da escola.</p>
        <p>Uma pessoa lê cada denúncia. Se houver violação, o conteúdo sai do ar sem precisar de ordem da Justiça. Se uma pontuação sua foi retirada e você não concorda, escreva para o mesmo e-mail em até 30 dias: explicamos o motivo, uma pessoa olha de novo e a resposta sai em até 15 dias.</p>
        <p>Se uma criança ou um adolescente estiver em perigo agora, ligue 190. Para denunciar violência ou abuso, ligue 100, de graça e a qualquer hora.</p>

        <h2 id="privacidade">Privacidade e termos</h2>
        <p>Para jogar, não é preciso se identificar. Veja na página de <a href="/privacidade/">privacidade</a> o que fica guardado, por quanto tempo e como apagar. As regras para jogar e entrar no ranking estão nos <a href="/termos/">termos de uso</a>.</p>

        <h2 id="creditos">Créditos</h2>
        <p>Alguns jogos partem de projetos de outras pessoas. Os créditos de cada um ficam no fim da página do próprio jogo: <a href="/jogos/brasa/#creditos">Defenda o Fogo</a>, <a href="/jogos/poeira/#creditos">Drift na Serra</a>, <a href="/jogos/cerejeira/#creditos">Drift no Lago</a> e <a href="/jogos/mar-bravo/#creditos">Resgate no Temporal</a>.</p>
        <p>O site usa <a href="https://react.dev">React</a>, com licença MIT. As letras são a Rubik, no site, e a Londrina Solid, de Marcelo Magalhães, nos jogos, as duas com licença OFL. Leia os <a href="/licencas.txt">textos completos das licenças</a>.</p>
      </main>
    </Moldura>
  );
}
