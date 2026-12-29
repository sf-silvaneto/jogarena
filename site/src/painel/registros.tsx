// Erros, Histórico e Planilhas.
import type { Erro } from '../../../servidor/painel';
import { contar, dataDaHora, nomeDaPagina, type Parte } from './pecas';

const TIPOS: Record<Erro['tipo'], string> = { parou: 'O jogo parou no meio', video: 'O aparelho parou de mostrar o jogo', abrir: 'Não abriu', demora: 'Passou de 20 segundos para abrir', pagina: 'A página quebrou', solto: 'Erro que não parou nada' };
export function Erros({ dados, agir, ocupado }: Parte) {
  const lista = dados.erros ?? [];
  return (
    <section className="cartao">
      <h2>Erros dos últimos 30 dias</h2>
      <p>O que deu errado nos aparelhos de quem joga, sem dizer de quem. Os de hoje vêm primeiro.</p>
      {!lista.length && <p className="vazio">Nenhum erro. Quando um jogo travar ou não abrir, aparece aqui.</p>}
      <ul role="list" className="linhas">{lista.map(e => (
        <li key={e.pagina + e.tipo + e.detalhe}>
          <p><strong>{nomeDaPagina(e.pagina)}</strong><br />{TIPOS[e.tipo]}, {contar(e.vezes, 'vez', 'vezes')}{e.hoje ? ` (${e.hoje} hoje)` : ''}<br /><span className="miudo">{e.aparelhos.split(',').slice(0, 6).join(', ')}. Último: {dataDaHora(e.ultima)}</span>{e.detalhe && <><br /><code>{e.detalhe}</code></>}</p>
          <div className="acoes"><button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'resolver-erro', pagina: e.pagina, tipo: e.tipo, detalhe: e.detalhe }, 'Erro tirado da lista. Se acontecer de novo, ele volta.')}>Já resolvi</button></div>
        </li>
      ))}</ul>
    </section>
  );
}

export function Historico({ dados, agir, ocupado }: Parte) {
  const lista = dados.historico ?? [];
  return (
    <section className="cartao">
      <h2>Histórico</h2>
      <p>O que foi feito aqui nos últimos 90 dias, e quando o painel foi aberto. Se aparecer algo que não foi você, saia da conta Google nos outros aparelhos.</p>
      <ul role="list" className="linhas">{lista.map(h => (
        <li key={h.id}><p className={h.desfeito ? 'desfeito' : undefined}>{h.frase}{h.desfeito ? ' (desfeito)' : ''}<br /><span className="miudo">{dataDaHora(h.quando)}</span></p>
          {!!h.volta && !h.desfeito && <div className="acoes"><button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'desfazer', id: h.id }, 'Desfeito.')}>Desfazer</button></div>}</li>
      ))}</ul>
    </section>
  );
}

const PLANILHAS: [string, string, string][] = [
  ['visitas', 'Visitas por hora', 'Visitas, pessoas, páginas e partidas de cada hora'], ['paginas', 'Páginas, aparelhos e origem', 'Por dia'], ['jogos', 'Jogos', 'Partidas começadas e terminadas, tempo e desafios, por dia'],
  ['ranking', 'Ranking', 'Todos os resultados, com o apelido. Não passe adiante'], ['erros', 'Erros', 'Dos últimos 90 dias'],
];
export const Planilhas = () => (
  <section className="cartao">
    <h2>Planilhas</h2>
    <p>Baixe os números para guardar ou abrir no Excel e no Google Planilhas. Cada uma traz até 15 mil linhas, das mais novas para as mais antigas.</p>
    <ul role="list" className="linhas">{PLANILHAS.map(([id, nome, o]) => <li key={id}><p><strong>{nome}</strong><br /><span className="miudo">{o}</span></p><div className="acoes"><a className="baixar" href={`/api/painel/planilha?qual=${id}`} download>Baixar<span className="so-leitor"> {nome}</span></a></div></li>)}</ul>
  </section>
);
