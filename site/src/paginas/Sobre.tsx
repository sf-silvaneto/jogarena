import { Regras } from '../Regras';

export function Sobre() {
  return (
    <Regras endereco="/sobre/" titulo="Sobre a Jogarena" bicho="tucano"
      texto="Um lugar brasileiro para abrir um jogo em segundos, bater a meta do dia e provocar os amigos."
      secoes={[
        { id: 'ideia', titulo: 'Por que ela existe', corpo: <>
          <p>Jogar com os amigos não deveria depender de aparelho caro, de instalar programa nem de pagar para continuar. Na Jogarena, você abre o site, escolhe um jogo e começa.</p>
          <p>Todo dia cada jogo tem um desafio, igual para todo mundo. Venceu? Mande para um amigo e veja se ele consegue também.</p>
        </> },
        { id: 'combinado', titulo: 'O nosso combinado', corpo: <ul>
          <li><strong>É grátis.</strong> Não há compra, assinatura nem propaganda.</li>
          <li><strong>É em português,</strong> feito no Brasil.</li>
          <li><strong>Você não precisa se cadastrar.</strong> Entrar no ranking é uma escolha.</li>
          <li><strong>Ganha quem joga.</strong> Nada é sorteado nem vendido.</li>
          <li><strong>Menores também jogam.</strong> Por isso não há chat nem contato com estranhos, e dá para combinar um <a href="/tempo/">limite de tempo</a>.</li>
        </ul> },
        { id: 'contato', titulo: 'Fale com a gente', corpo: <p>Tem uma ideia ou achou um erro? Veja como escrever em <a href="/contato/">Contato</a>.</p> },
        { id: 'denuncias', titulo: 'Viu algo errado?', corpo: <p>Pontuação falsa, nome que ofende ou risco para uma criança: conte em <a href="/denuncias/">Denúncias</a>. Uma pessoa lê cada uma.</p> },
        { id: 'creditos', titulo: 'Créditos', corpo: <>
          <p>Alguns jogos partem de projetos de outras pessoas, com licença que permite modificar e publicar. Os créditos ficam no fim da página de cada jogo.</p>
          <p>O site usa <a href="https://react.dev">React</a>, com licença MIT, e a letra Rubik, com licença OFL. Leia os <a href="/licencas.txt">textos completos das licenças</a>.</p>
        </> },
      ]} />
  );
}
