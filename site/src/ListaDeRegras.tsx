import { Realce } from './Realce';
/** As regras de um jogo em blocos curtos. O mesmo formato nas páginas dos jogos. */
export function ListaDeRegras({ titulo, regras, id = 'regras' }: { titulo: string; regras: readonly { nome: string; texto: string }[]; /** A primeira do jogo é "regras"; as outras recebem regras-2, regras-3. */ id?: string }) {
  return (
    <section className="faixa regras-do-jogo" id={id}>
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
