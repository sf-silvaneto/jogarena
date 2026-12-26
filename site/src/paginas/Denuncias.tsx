import { Email, Regras } from '../Regras';

export function Denuncias() {
  return (
    <Regras endereco="/denuncias/" titulo="Denúncias" bicho="coruja" texto="Viu algo errado na Jogarena? Conte para a gente. Você não precisa dizer seu nome."
      secoes={[
        { id: 'perigo', titulo: 'Alguém em perigo agora?', corpo: <p>Se uma criança ou um adolescente corre risco neste momento, <strong>ligue 190</strong>. Para denunciar violência ou abuso, <strong>ligue 100</strong>, de graça e a qualquer hora.</p> },
        { id: 'o-que', titulo: 'O que denunciar', corpo: <ul>
          <li>Apelido que ofende, ameaça, discrimina ou mostra dados de alguém.</li>
          <li>Pontuação falsa ou uso de programa para ganhar.</li>
          <li>Qualquer coisa no site que seja um risco para crianças e adolescentes.</li>
          <li>Alguém se passando pela Jogarena.</li>
        </ul> },
        { id: 'como', titulo: 'Como denunciar', corpo: <>
          <p>Escreva para <Email assunto="Denúncia na Jogarena" /> com o assunto “Denúncia” e conte:</p>
          <ol>
            <li>em que página ou jogo aconteceu e o que você viu;</li>
            <li>o dia e, se for do ranking, o nome que aparece na lista;</li>
            <li>se quiser resposta, um contato.</li>
          </ol>
          <p>Se você tem menos de 18 anos, peça ajuda a um responsável. Não mande foto de pessoas, documento, endereço nem o nome da escola.</p>
        </> },
        { id: 'depois', titulo: 'O que acontece depois', corpo: <>
          <p>Uma pessoa lê cada denúncia, e as que envolvem crianças vêm primeiro. Procuramos olhar em até 7 dias. Se houver violação, o conteúdo sai do ar assim que confirmamos, sem precisar de ordem da Justiça, e avisamos quem deixou contato.</p>
          <p id="contestar"><strong>Uma pontuação sua foi retirada e você não concorda?</strong> Escreva para o mesmo e-mail em até 30 dias. Explicamos o motivo, uma pessoa olha de novo e a resposta sai em até 15 dias.</p>
        </> },
      ]} />
  );
}
