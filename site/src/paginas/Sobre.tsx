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
        <p>Defenda o Fogo é uma versão modificada de <a href="https://github.com/kevintngo/cinderwatch">Cinderwatch</a>, de kevintngo. Drift no Lago é uma versão modificada do <a href="https://github.com/diffusionstudio/fuji-drift">Fuji Drift</a>, da Diffusion Studio: tiramos as marcas do carro e o ranking original e traduzimos as telas. Drift na Serra usa a direção, o traçado, a pontuação e o som do motor do mesmo jogo; o carro e o cenário são nossos. O céu de Drift no Lago parte de uma foto do <a href="https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky">Poly Haven</a>, e as montanhas, de dados de relevo do Serviço Geológico dos Estados Unidos. Resgate no Temporal é uma versão modificada do <a href="https://github.com/heldeneye/storm-passage">Storm Passage</a>, de Heldeneye: o mar, a física do barco e o som vêm dele; o objetivo, o farol, os botes e as imagens são nossos. Os quatro usam a biblioteca <a href="https://threejs.org">three.js</a>. O site usa <a href="https://react.dev">React</a>. Todos esses programas têm licença MIT. A letra dos títulos é a Londrina Solid, de Marcelo Magalhães, com licença OFL. Leia os <a href="/licencas.txt">textos completos das licenças</a>.</p>
      </main>
    </Moldura>
  );
}
