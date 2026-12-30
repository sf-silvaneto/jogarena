import { Realce } from './Realce';
import type { ReactNode } from 'react';
import type { Jogo } from '../../jogos/cadastro';
import { PESADO, prontos, type Compatibilidade, type Entrada, type JogoPronto } from './jogos';

const desenhos: Record<Entrada, { nome: string; icone: ReactNode }> = {
  celular: { nome: 'Celular', icone: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.2h3" /></> },
  computador: { nome: 'Computador', icone: <><rect x="4" y="4.5" width="16" height="11" rx="1.8" /><path d="M2 19.5h20" /></> },
  controle: { nome: 'Controle', icone: <><path d="M7.5 7h9a5 5 0 0 1 4.9 4.1l.8 4.4a2.6 2.6 0 0 1-4.6 2L15.5 15h-7l-2.1 2.5a2.6 2.6 0 0 1-4.6-2l.8-4.400A5 5 0 0 1 7.5 7z" /><path d="M8 9.5v3M6.5 11h3M16 11h.01" /></> },
};

/** Onde o jogo funciona. Na página do jogo, com o nome do aparelho; nas listas, só o desenho, e o nome fica para o leitor de tela. */
export function Selos({ onde, soIcone, dentroDeBotao }: { onde: Compatibilidade; soIcone?: boolean; dentroDeBotao?: boolean }) {
  // Lista não pode ficar dentro de botão: ali, viram trechos de texto.
  const Lista = dentroDeBotao ? 'span' : 'ul', Item = dentroDeBotao ? 'span' : 'li';
  return (
    <Lista className={soIcone ? 'selos so-icones' : 'selos'} role={dentroDeBotao ? undefined : 'list'} aria-label={dentroDeBotao ? undefined : 'Funciona em'}>
      {(Object.keys(desenhos) as Entrada[]).filter(e => onde[e]).map(e => [e, desenhos[e].nome] as const).map(([e, nome]) => (
        <Item key={e} className="selo-do-aparelho">
          <svg viewBox="0 0 24 24" aria-hidden="true">{desenhos[e].icone}</svg>
          {soIcone ? <span className="so-leitor">{dentroDeBotao ? `, ${nome}` : nome}</span> : nome}
        </Item>
      ))}
    </Lista>
  );
}

/** Dificuldade dos comandos e duração, juntas: ajudam a escolher e a combinar o tempo. */
export const Jeito = ({ jogo }: { jogo: JogoPronto }) => <p className="jeito">Nível {jogo.dificuldade}<span aria-hidden="true"> · </span><span className="so-leitor">, duração: </span>{jogo.dura}</p>;

/** O mesmo em poucas palavras, para a miniatura da escolha. O controle fica na página do jogo. */
export const lerAparelhos = (onde: Compatibilidade) => (onde.celular ? (onde.computador ? 'Celular e computador' : 'Só no celular') : 'Só no computador');

export const comMaiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Nível, duração e quanto baixa na primeira visita. Na página do jogo e no palco. */
export const FichaCurta = ({ jogo: { dificuldade, dura, peso } }: { jogo: JogoPronto }) => (
  <dl className="ficha-curta">
    <div><dt>Nível</dt><dd>{comMaiuscula(dificuldade)}</dd></div>
    <div><dt>Partida</dt><dd>{dura}</dd></div>
    <div><dt>Baixa</dt><dd>{peso.toLocaleString('pt-BR')} MB{peso >= PESADO && <small>Prefira o Wi-Fi</small>}</dd></div>
  </dl>
);

/** Nas listas, só no toque e só para jogo pesado: quem está no pacote de dados sabe antes de abrir. */
export const AvisoDePeso = ({ jogo }: { jogo: JogoPronto }) => (jogo.onde.celular && jogo.peso >= PESADO ? <p className="so-toque aviso-de-peso">{jogo.peso.toLocaleString('pt-BR')} MB: prefira o Wi-Fi</p> : null);

/** O que o aparelho precisa ter, igual em todas as páginas de jogo. A faixa é uma estimativa até alguém jogar no aparelho de verdade. */
export function OQuePrecisa({ id }: { id: Jogo }) {
  const { onde, peso, medio, precisa } = prontos.find(j => j.id === id)!, mb = peso.toLocaleString('pt-BR');
  const linhas = [
    ['Celular', precisa?.celular ?? (medio ? 'Médio para cima. Em um celular simples, pode travar ou não abrir' : 'Um celular simples já deve dar conta. Tablet também serve')],
    ['Computador', precisa?.computador ?? (medio ? 'Médio para cima. Em um computador simples, a imagem perde nitidez para não travar' : 'Um computador simples já deve dar conta')],
    ['Navegador', precisa?.navegador ?? 'Chrome, Edge, Firefox ou Safari atualizado'],
    ['Internet', peso >= PESADO ? `O jogo é pesado: baixa cerca de ${mb} MB na primeira vez. Prefira o Wi-Fi. Depois, abre mais rápido` : `Baixa cerca de ${mb} MB na primeira vez`],
  ];
  return (
    <div>
      <h3>O que precisa</h3>
      <dl>{linhas.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}</dl>
      {(onde.celular ?? onde.computador) === 'em-teste' && <p className="nota">É uma estimativa: ainda falta confirmar em mais aparelhos.</p>}
    </div>
  );
}

/** O que os pais precisam saber do conteúdo. Fica na página do jogo. */
export const ParaPais = ({ jogo }: { jogo: JogoPronto }) => (
  <section className="para-pais">
    <h2><Realce texto="Para *pais e responsáveis*" /></h2>
    <p>{jogo.paraPais} Não há chat, compra nem propaganda. Combinem um <a href="/tempo/">limite de tempo</a>.</p>
  </section>
);
