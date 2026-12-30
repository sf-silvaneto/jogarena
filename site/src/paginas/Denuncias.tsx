import { Email, Regras } from '../Regras';

export function Denuncias() {
  return (
    <Regras endereco="/denuncias/" titulo="Denúncias" texto="Viu algo errado na Jogarena? Conte para a gente. Você não precisa escrever seu nome."
      secoes={[
        { id: 'perigo', sempre: 'alerta', titulo: 'Alguém em perigo agora?', corpo: <><p>Se uma criança ou um adolescente corre risco neste momento, ligue 190. Para denunciar violência ou abuso, ligue 100, de graça e a qualquer hora.</p><p className="acoes"><a className="botao" href="tel:190">Ligar para o 190</a><a className="botao escuro" href="tel:100">Ligar para o 100</a></p></> },
        { id: 'o-que', titulo: 'O que denunciar', corpo: <ul>
          <li>Apelido que ofende, ameaça, discrimina ou mostra dados de alguém.</li>
          <li>Pontuação falsa ou uso de programa para ganhar.</li>
          <li>Qualquer coisa no site que seja um risco para crianças e adolescentes.</li>
          <li>Alguém se passando pela Jogarena.</li>
        </ul> },
        { id: 'como', aberta: true, titulo: 'Como denunciar', corpo: <>
          <p><strong>Um apelido do ranking?</strong> Abra o <a href="/ranking/">ranking</a> e toque em “Denunciar um apelido”, embaixo da lista. Não precisa de e-mail, e não guardamos quem denunciou.</p>
          <p><strong>Outra coisa?</strong> Escreva para <Email assunto="Denúncia na Jogarena" /> com o assunto “Denúncia” e conte:</p>
          <ol>
            <li>em que página ou jogo aconteceu e o que você viu;</li>
            <li>o dia e, se for do ranking, o nome que aparece na lista;</li>
            <li>se quer receber resposta.</li>
          </ol>
          <p>Essa mensagem chega por e-mail, então vemos o endereço de quem enviou. Não mostramos esse endereço a ninguém, a não ser que a lei ou uma autoridade mande, e apagamos a mensagem até seis meses depois de resolver o assunto.</p>
          <p>Se você tem menos de 18 anos, peça ajuda a um adulto de confiança. Se não der, escreva mesmo assim. Não mande foto de pessoas, documento, endereço nem o nome da escola.</p>
        </> },
        { id: 'depois', titulo: 'O que acontece depois', corpo: <>
          <p>Uma pessoa lê cada denúncia, e as que envolvem crianças vêm primeiro. Procuramos olhar em até 7 dias. Se houver violação, o conteúdo sai do ar assim que confirmamos, sem precisar de ordem da Justiça, e avisamos quem pediu resposta por e-mail.</p>
          <p id="contestar"><strong>Uma pontuação sua foi retirada e você não concorda?</strong> Escreva para o mesmo e-mail em até 30 dias. Explicamos o motivo, uma pessoa olha de novo e a resposta sai em até 15 dias.</p>
        </> },
      ]} />
  );
}
