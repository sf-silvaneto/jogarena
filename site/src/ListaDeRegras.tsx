import { Realce } from './Realce';
/** As regras de um jogo em blocos curtos. O mesmo formato nas páginas dos quatro jogos. */
export function ListaDeRegras({ titulo, regras }: { titulo: string; regras: readonly { nome: string; texto: string }[] }) {
  return (
    <section className="faixa torres" id="regras">
      <h2><Realce texto={titulo} /></h2>
      <div className="lista">
        {regras.map(r => (
          <div key={r.nome}>
            <h3>{r.nome}</h3>
            <p>{r.texto}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
