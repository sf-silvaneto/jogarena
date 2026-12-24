import { Moldura } from '../Moldura';

export function Sobre() {
  return (
    <Moldura atual="sobre">
      <main className="texto" id="conteudo" tabIndex={-1}>
        <h1>Sobre a Jogarena</h1>
        <p>A Jogarena é um site brasileiro de jogos grátis, em português, que rodam direto no navegador. O primeiro jogo é Brasa, uma defesa de torre em 3D.</p>
        <p>Não há cadastro, chat, compras nem anúncios.</p>

        <h2 id="contato">Contato</h2>
        <p>Achou um problema ou tem uma sugestão? Escreva para <a href="mailto:silvaneto.cc@gmail.com">silvaneto.cc@gmail.com</a>. Seu e-mail será usado só para responder. Se você tem menos de 18 anos, peça a um responsável para escrever.</p>

        <h2 id="privacidade">Privacidade</h2>
        <p>Para jogar, a Jogarena não pede nome, e-mail, telefone nem idade. O site guarda só estas coisas, e elas ficam no seu aparelho:</p>
        <ul>
          <li>seu recorde em Brasa e até onde você chegou no desafio do dia;</li>
          <li>se você escolheu o tema claro ou o escuro;</li>
          <li>se você deixou o som ligado ou desligado.</li>
        </ul>
        <p>Para apagar, limpe os dados deste site nas configurações do navegador.</p>
        <p>O botão “Desafiar no WhatsApp” abre o WhatsApp com uma mensagem pronta. Você escolhe para quem enviar, e a Jogarena não vê seus contatos.</p>
        <p>O site fica hospedado na Cloudflare, que recebe dados técnicos da conexão, como o endereço IP, para entregar as páginas e proteger o serviço. Veja a <a href="https://www.cloudflare.com/pt-br/privacypolicy/">política de privacidade da Cloudflare</a>.</p>

        <h2 id="creditos">Créditos</h2>
        <p>Brasa é uma versão modificada de <a href="https://github.com/kevintngo/cinderwatch">Cinderwatch</a>, de kevintngo, e usa a biblioteca <a href="https://threejs.org">three.js</a>. O site usa <a href="https://react.dev">React</a>. Todos têm licença MIT. A letra dos títulos é a Londrina Solid, de Marcelo Magalhães, com licença OFL. Leia os <a href="/licencas.txt">textos completos das licenças</a>.</p>
      </main>
    </Moldura>
  );
}
