/** A resposta a um toque: vermelha quando não deu, verde quando deu e neutra no resto. O desenho e o texto dizem o mesmo que a cor. */
export type Tom = 'erro' | 'certo' | 'neutro';
/** As mensagens de falha do site começam sempre assim. */
const tomDe = (texto: string): Tom => (/^(Não|Este navegador não|O navegador não)/.test(texto) ? 'erro' : 'certo');

export function Recado({ texto, tom = tomDe(texto), id, papel = 'status' }: { texto: string; tom?: Tom; id?: string; papel?: 'status' | 'alert' }) {
  return (
    <p id={id} className={`recado ${tom}`} role={papel}>
      {texto && tom !== 'neutro' && <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d={tom === 'erro' ? 'M12 7v6M12 16.6v.1' : 'M7.8 12.4l3 3 5.600-6.200'} /></svg>}
      {texto && <span>{texto}</span>}
    </p>
  );
}
