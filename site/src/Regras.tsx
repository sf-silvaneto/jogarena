// As páginas sobre o site: Sobre, Contato, Denúncias, Termos e Privacidade. Todas com o mesmo desenho e o mesmo índice.
import type { ReactNode } from 'react';
import { Cabeca, Moldura } from './Moldura';

const paginas = [['/sobre/', 'Sobre'], ['/contato/', 'Contato'], ['/denuncias/', 'Denúncias'], ['/termos/', 'Termos de uso'], ['/privacidade/', 'Privacidade']] as const;

export interface Secao { id: string; titulo: string; corpo: ReactNode }

export function Regras({ endereco, titulo, texto, bicho, atualizada, resumo, secoes }: {
  endereco: (typeof paginas)[number][0]; titulo: string; texto: ReactNode;
  /** Arquivo da carta que ilustra o alto da página. */
  bicho: string; atualizada?: string;
  /** O que a pessoa precisa saber se não ler mais nada. `onde` leva à seção, ou a outra página, com um endereço que começa com "/". */
  resumo?: { titulo: string; texto: ReactNode; onde?: string }[];
  secoes: Secao[];
}) {
  const links = secoes.map(s => <li key={s.id}><a href={`#${s.id}`}>{s.titulo}</a></li>);
  return (
    <Moldura atual={endereco === '/sobre/' ? 'sobre' : undefined}>
      <main className="faixa pagina" id="conteudo" tabIndex={-1}>
        <Cabeca titulo={titulo} texto={texto} arte={<img src={`/img/cartas/${bicho}.svg`} alt="" width={200} height={200} />} />
        <nav className="abas" aria-label="Sobre o site">
          <ul role="list">{paginas.map(([href, nome]) => <li key={href}><a href={href} aria-current={href === endereco ? 'page' : undefined}>{nome}</a></li>)}</ul>
        </nav>
        {resumo && (
          <section className="resumo-da-pagina" aria-labelledby="em-resumo">
            <h2 id="em-resumo">Em resumo</h2>
            <ul role="list">{resumo.map(r => <li key={r.titulo}><h3>{r.onde ? <a href={r.onde.startsWith('/') ? r.onde : `#${r.onde}`}>{r.titulo}</a> : r.titulo}</h3><p>{r.texto}</p></li>)}</ul>
          </section>
        )}
        <div className={secoes.length > 5 ? 'com-indice' : undefined}>
          {secoes.length > 5 && (<>
            <nav className="indice indice-largo" aria-labelledby="nesta-pagina">
              <h2 id="nesta-pagina">Nesta página</h2>
              <ul role="list">{links}</ul>
            </nav>
            <details className="indice indice-curto">
              <summary>Nesta página</summary>
              <ul role="list">{links}</ul>
            </details>
          </>)}
          <div className="texto">
            {secoes.map(s => <section key={s.id} aria-labelledby={s.id}><h2 id={s.id}>{s.titulo}</h2>{s.corpo}</section>)}
            {atualizada && <p className="atualizada">Atualizada em {atualizada}.</p>}
          </div>
        </div>
      </main>
    </Moldura>
  );
}

export const EMAIL = 'contato.jogarena@gmail.com';
export const Email = ({ assunto }: { assunto?: string }) => <a href={`mailto:${EMAIL}${assunto ? `?subject=${encodeURIComponent(assunto)}` : ''}`}>{EMAIL}</a>;
