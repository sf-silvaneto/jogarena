import { Email, Regras } from '../Regras';

export function Contato() {
  return (
    <Regras endereco="/contato/" titulo="Contato" texto="Ideia, dúvida ou erro em um jogo: escreva. Uma pessoa lê cada mensagem."
      secoes={[
        { id: 'email', sempre: 'comum', titulo: 'Escreva para a gente', corpo: <>
          <p className="destaque"><Email assunto="Contato pela Jogarena" /></p>
          <p>Se você tem menos de 18 anos, peça a um responsável para escrever.</p>
        </> },
        { id: 'erro', titulo: 'Achou um erro em um jogo?', corpo: <>
          <p>Com estes três pontos, conseguimos repetir o problema e corrigir mais rápido:</p>
          <ul>
            <li>qual é o jogo, o dia e o que aconteceu;</li>
            <li>em que aparelho e navegador, como “celular Android, no Chrome”;</li>
            <li>uma foto da tela, se der, sem nada pessoal nela.</li>
          </ul>
        </> },
        { id: 'nao-abre', titulo: 'O site ou um jogo não abre?', corpo: <ul>
          <li>Abra outro site. Se ele também falhar, o problema é a internet.</li>
          <li>Atualize a página e o navegador, ou tente em outro aparelho.</li>
          <li>Ainda não foi? Pode ser aqui: escreva para a gente.</li>
        </ul> },
        { id: 'outros', titulo: 'Outros assuntos', corpo: <ul>
          <li><strong>Nome que ofende, pontuação falsa ou risco para uma criança:</strong> use <a href="/denuncias/">Denúncias</a>.</li>
          <li><strong>Ver, corrigir ou apagar seus dados:</strong> veja <a href="/privacidade/#direitos">seus direitos</a>.</li>
          <li><strong>Falha de segurança no site:</strong> avise por e-mail antes de contar a outras pessoas.</li>
        </ul> },
        { id: 'mensagem', titulo: 'O que fazemos com a sua mensagem', corpo: <p>Usamos o seu e-mail só para responder e apagamos a conversa até seis meses depois de resolver o assunto. Se a lei ou uma autoridade mandar, guardamos por mais tempo.</p> },
      ]} />
  );
}
