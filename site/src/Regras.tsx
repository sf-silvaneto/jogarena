// As páginas sobre o site: Sobre, Contato, Denúncias, Termos e Privacidade. O resumo em cartões, e o texto inteiro em gavetas.
import type { ReactNode } from 'react';
import { Cabeca, Gavetas, Moldura, useGavetaDoEndereco } from './Moldura';

const paginas = [['/sobre/', 'Sobre'], ['/contato/', 'Contato'], ['/denuncias/', 'Denúncias'], ['/termos/', 'Termos de uso'], ['/privacidade/', 'Privacidade']] as const;

export interface Secao { id: string; titulo: string; corpo: ReactNode; /** Fica sempre à vista, em um quadro de cor, acima das gavetas. */ sempre?: 'alerta' | 'comum'; /** A gaveta já vem aberta. Sem nenhuma marcada, abre a primeira. */ aberta?: boolean }

export function Regras({ endereco, titulo, texto, atualizada, resumo, secoes }: {
  endereco: (typeof paginas)[number][0]; titulo: string; texto: ReactNode; atualizada?: string;
  /** O que a pessoa precisa saber se não ler mais nada. `onde` leva à seção, ou a outra página, com um endereço que começa com "/". */
  resumo?: { titulo: string; texto: ReactNode; onde?: string }[];
  secoes: Secao[];
}) {
  useGavetaDoEndereco();
  const quadros = secoes.filter(s => s.sempre), gavetas = secoes.filter(s => !s.sempre), marcada = gavetas.some(s => s.aberta) || quadros.length > 0;
  return (
    <Moldura atual={endereco === '/sobre/' ? 'sobre' : undefined}>
      <main className="faixa pagina" id="conteudo" tabIndex={-1}>
        <nav className="paginas-do-site" aria-label="Sobre o site">
          <ul role="list">{paginas.map(([href, nome]) => <li key={href}><a href={href} aria-current={href === endereco ? 'page' : undefined}>{nome}</a></li>)}</ul>
        </nav>
        <Cabeca titulo={titulo} texto={texto} />
        {resumo && (
          <section className="resumo-da-pagina" aria-label="Em resumo">
            <ul role="list" data-quantos={resumo.length}>{resumo.map(r => <li key={r.titulo} className="cor-viva"><h2>{r.onde ? <a href={r.onde.startsWith('/') ? r.onde : `#${r.onde}`}>{r.titulo}</a> : r.titulo}</h2><p>{r.texto}</p></li>)}</ul>
          </section>
        )}
        {quadros.map(s => <section key={s.id} className={`quadro-de-texto cor-viva ${s.sempre}`} aria-labelledby={s.id}><h2 id={s.id}>{s.titulo}</h2>{s.corpo}</section>)}
        <section className="texto-inteiro" aria-label={resumo ? undefined : titulo} aria-labelledby={resumo ? 'texto-inteiro' : undefined}>
          {resumo && <h2 id="texto-inteiro">O texto inteiro</h2>}
          <Gavetas nivel={resumo ? 'h3' : 'h2'} partes={gavetas.map((s, i) => ({ ...s, aberta: s.aberta ?? (!marcada && i === 0) }))} />
          {atualizada && <p className="atualizada">Atualizada em {atualizada}.</p>}
        </section>
      </main>
    </Moldura>
  );
}

export const EMAIL = 'contato.jogarena@gmail.com';
export const Email = ({ assunto }: { assunto?: string }) => <a href={`mailto:${EMAIL}${assunto ? `?subject=${encodeURIComponent(assunto)}` : ''}`}>{EMAIL}</a>;
