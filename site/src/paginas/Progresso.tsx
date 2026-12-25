import { useEffect, useRef, useState } from 'react';
import { BICHOS, conferirRecordes, CONQUISTAS, diasSeguidos } from '../../../jogos/album';
import { apagarDoAparelho, deCodigo, limparAparelho, paraCodigo, vazio, type Progresso as Dados } from '../../../jogos/progresso';
import { chamar, esquecerConta, lembrarConta, receber, sincronizar, useConta, useProgresso, useTemConta, type Situacao } from '../conta';
import { useSementeDoDia } from '../desafio';
import { jogos, type JogoPronto } from '../jogos';
import { Moldura } from '../Moldura';

const prontos = jogos.filter((j): j is JogoPronto => j.situacao === 'pronto');
const TOTAL = BICHOS.length + CONQUISTAS.length;
const SEM_GUARDAR = 'Este navegador não deixou guardar. Saia do modo anônimo e tente de novo.';
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function descrever(p: Dados): string {
  const partes = prontos.flatMap(j => (p.recordes[j.id] ? [`${j.nome}, ${j.lerRecorde(p.recordes[j.id]!)}`] : []));
  const cartas = Object.keys(p.cartas).length;
  if (cartas) partes.push(contar(cartas, 'carta', 'cartas'));
  if (p.favoritos.length) partes.push(contar(p.favoritos.length, 'favorito', 'favoritos'));
  return partes.join('; ');
}

function Resumo({ p }: { p: Dados | null }) {
  const dia = useSementeDoDia(), cartas = p ? Object.keys(p.cartas).length : 0, seguidos = p && dia !== null ? diasSeguidos(p.dias, dia) : 0;
  return (
    <>
      <dl className="numeros">
        <div><dt>Cartas</dt><dd>{cartas}<small> de {TOTAL}</small></dd></div>
        <div><dt>Desafios vencidos</dt><dd>{p?.vencidos ?? 0}</dd></div>
        <div><dt>Dias seguidos</dt><dd>{seguidos}</dd></div>
      </dl>
      <p className="acoes"><a href="/cartas/">Ver minhas cartas</a><a href="/tempo/">Ver o tempo de jogo</a></p>
      <h2>Recordes</h2>
      <ul className="recordes" role="list">
        {prontos.map(j => (
          <li key={j.id}>
            <img src={j.imagem} alt="" width={1000} height={750} loading="lazy" />
            <div>
              <h3 translate="no">{j.nome}</h3>
              <p>{p?.recordes[j.id] ? j.lerRecorde(p.recordes[j.id]!) : 'Ainda sem recorde'}</p>
            </div>
            <a className="cobre" href={`${j.endereco}#direto=1`}>Jogar<span className="so-leitor"> {j.nome}</span></a>
          </li>
        ))}
      </ul>
    </>
  );
}

const avisos: Record<Situacao, string> = {
  parado: '', salvando: 'Salvando…', salvo: 'Tudo salvo na sua conta.', saiu: 'Sua entrada venceu. Entre de novo para continuar salvando.',
  falhou: 'Não deu para salvar agora. Seu progresso continua neste aparelho, e tentamos de novo na próxima visita.',
};
const chegadas: Record<string, string> = { nao: 'Você voltou sem entrar. Nada mudou.', erro: 'Não deu para entrar com o Google. Tente de novo.' };

function Conta() {
  const [conta, setConta] = useConta(), [situacao, setSituacao] = useState<Situacao>('parado'), [recado, setRecado] = useState(''), [passo, setPasso] = useState<'' | 'sair' | 'apagar'>('');
  const entrou = conta?.entrou ?? false;
  useEffect(() => {
    const veio = /entrou=(\w+)/.exec(location.hash)?.[1];
    if (!veio) return;
    setRecado(chegadas[veio] ?? '');
    history.replaceState(null, '', location.pathname);
  }, []);
  useEffect(() => {
    if (!entrou) return;
    lembrarConta();
    setSituacao('salvando');
    void sincronizar(true).then(s => { setSituacao(s); if (s === 'saiu') setConta({ ligado: true, entrou: false }); });
  }, [entrou, setConta]);
  if (!conta?.ligado) return null;

  async function encerrar(limparAparelho: boolean) {
    const apagar = passo === 'apagar';
    // Só limpa o aparelho depois de garantir que a conta tem tudo.
    if (limparAparelho && (await sincronizar(true)) !== 'salvo') { setRecado('Não deu para salvar antes de limpar, então nada foi apagado. Tente de novo.'); return; }
    try {
      const r = await (apagar ? chamar('DELETE') : chamar('POST', '/api/conta/sair'));
      if (!r.ok) throw new Error();
    } catch { setRecado('Não deu certo agora. Tente de novo daqui a pouco.'); return; }
    esquecerConta();
    if (limparAparelho) { apagarDoAparelho(); window.dispatchEvent(new Event('jogarena:guardado')); }
    setPasso(''); setSituacao('parado'); setConta({ ligado: true, entrou: false });
    setRecado(apagar ? 'Conta apagada. O progresso continua só neste aparelho.' : limparAparelho ? 'Você saiu, e este aparelho ficou limpo.' : 'Você saiu. O progresso continua neste aparelho.');
  }
  return (
    <section className="cartao" aria-labelledby="conta">
      <h2 id="conta">{entrou ? 'Sua conta' : 'Salve em todos os aparelhos'}</h2>
      {entrou ? (
        <>
          <p>Entre com o mesmo Google no celular e no computador: recordes, cartas e favoritos ficam iguais nos dois.</p>
          <p className="situacao" role="status">{avisos[situacao]}</p>
          {passo === '' && (
            <div className="acoes">
              <button type="button" className="botao escuro" onClick={() => { setRecado(''); setPasso('sair'); }}>Sair</button>
              <button type="button" className="simples" onClick={() => { setRecado(''); setPasso('apagar'); }}>Apagar minha conta</button>
            </div>
          )}
          {passo === 'sair' && (
            <div className="pergunta" role="group" aria-label="Sair da conta">
              <p>Este aparelho é seu ou de outra pessoa?</p>
              <div className="acoes">
                <button type="button" className="botao escuro" onClick={() => void encerrar(false)}>É meu: só sair</button>
                <button type="button" className="botao escuro" onClick={() => void encerrar(true)}>É de outro: sair e limpar</button>
                <button type="button" className="simples" onClick={() => setPasso('')}>Cancelar</button>
              </div>
            </div>
          )}
          {passo === 'apagar' && (
            <div className="pergunta" role="group" aria-label="Apagar a conta">
              <p>Apagar o que está guardado na conta? Isso não tem volta. O progresso deste aparelho continua aqui.</p>
              <div className="acoes">
                <button type="button" className="botao" onClick={() => void encerrar(false)}>Apagar minha conta</button>
                <button type="button" className="simples" onClick={() => setPasso('')}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <p>Jogar continua sem precisar de conta. Entrando, seus recordes, cartas e favoritos aparecem em qualquer aparelho.</p>
          <p className="acoes">
            <a className="google" href="/api/conta/entrar">
              <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z" /><path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z" /><path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z" /><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z" /></svg>
              Continuar com Google
            </a>
          </p>
          <p className="miudo">O Google só nos diz que é você: não recebemos seu nome, e-mail nem foto. Tem menos de 16 anos? Entre junto com um responsável. <a href="/privacidade/#conta">O que fica guardado</a></p>
        </>
      )}
      <p className="recado" role="status">{recado}</p>
    </section>
  );
}

function Codigo({ p }: { p: Dados | null }) {
  const [texto, setTexto] = useState(''), [aviso, setAviso] = useState(''), [copiado, setCopiado] = useState('');
  const titulo = useRef<HTMLHeadingElement>(null), meu = p && !vazio(p) ? paraCodigo(p) : '', chegou = texto.trim() ? deCodigo(texto) : null;
  useEffect(() => {
    const abrir = () => {
      if (!location.hash.startsWith('#codigo=')) return;
      setTexto(location.hash.slice(8)); setAviso('');
      history.replaceState(null, '', location.pathname);
      titulo.current?.scrollIntoView(); titulo.current?.focus({ preventScroll: true });
    };
    abrir();
    window.addEventListener('hashchange', abrir);
    return () => window.removeEventListener('hashchange', abrir);
  }, []);
  async function copiar() {
    try { await navigator.clipboard.writeText(meu); setCopiado('Código copiado. Cole no outro aparelho.'); }
    catch { setCopiado('O navegador não deixou copiar. Use o botão do WhatsApp.'); }
  }
  const zap = meu && `https://wa.me/?text=${encodeURIComponent(`Meu progresso na Jogarena. Abra no outro aparelho: ${location.origin}/progresso/#codigo=${meu}`)}`;
  return (
    <section className="cartao" aria-labelledby="codigo">
      <h2 id="codigo">Leve por código, sem conta</h2>
      <div className="lados">
        <div>
          <h3>Deste aparelho para outro</h3>
          {meu ? (
            <>
              <p>Mande o link para você mesmo e abra no outro aparelho. Serve também de cópia, caso você limpe o navegador.</p>
              <p className="acoes">
                <a className="botao" href={zap} target="_blank" rel="noopener noreferrer">Enviar pelo WhatsApp</a>
                <button type="button" className="simples" onClick={() => void copiar()}>Copiar código</button>
              </p>
              <p className="recado" role="status">{copiado}</p>
            </>
          ) : <p>Ainda não há o que levar. Jogue uma partida, e o código aparece aqui.</p>}
        </div>
        <div>
          <h3 ref={titulo} tabIndex={-1}>De outro aparelho para este</h3>
          <label htmlFor="colar">Cole o código ou o link</label>
          <textarea id="colar" rows={3} spellCheck={false} autoComplete="off" autoCapitalize="off" value={texto} onChange={e => { setTexto(e.target.value); setAviso(''); }} />
          <div role="status">
            {chegou && !vazio(chegou) && <p>Este código traz: {descrever(chegou)}. Dos dois, fica o melhor resultado.</p>}
            {texto.trim() && (!chegou || vazio(chegou)) && <p>Este código está incompleto ou vazio. Copie tudo de novo no outro aparelho.</p>}
            {aviso && <p className="recado">{aviso}</p>}
          </div>
          {chegou && !vazio(chegou) && <p className="acoes"><button type="button" className="botao" onClick={() => { const ok = receber(chegou); if (ok) setTexto(''); setAviso(ok ? 'Pronto! O progresso já está neste aparelho.' : SEM_GUARDAR); }}>Juntar com o meu</button></p>}
        </div>
      </div>
    </section>
  );
}

function Apagar() {
  const temConta = useTemConta(), [perguntar, setPerguntar] = useState(false), [ocupado, setOcupado] = useState(false), [recado, setRecado] = useState('');
  async function apagar() {
    setOcupado(true);
    // Quem entrou no ranking: tira os pontos do servidor antes de perder o código que permite tirar.
    let jogador = '', saiuDoRanking = true;
    try { jogador = localStorage.getItem('jogarena.jogador') ?? ''; } catch { /* nada guardado */ }
    if (jogador) {
      try {
        const r = await chamar('DELETE', '/api/jogador', { jogador });
        saiuDoRanking = r.ok && ((await r.json()) as { ligado: boolean }).ligado;
      } catch { saiuDoRanking = false; }
    }
    const ok = limparAparelho(saiuDoRanking ? [] : ['jogarena.jogador', 'jogarena.apelido']);
    try { for (const c of await caches.keys()) await caches.delete(c); } catch { /* navegador sem essa memória */ }
    window.dispatchEvent(new Event('jogarena:guardado'));
    setOcupado(false); setPerguntar(false);
    setRecado(!ok ? 'Este navegador não deixou apagar. Tente pelas configurações dele.' : saiuDoRanking ? 'Pronto. Este navegador ficou limpo.' : 'Este navegador ficou limpo, mas seus pontos do ranking não saíram agora. Guardamos só o código deles, para você tentar de novo mais tarde.');
  }
  return (
    <section className="cartao" aria-labelledby="apagar">
      <h2 id="apagar">Apagar deste navegador</h2>
      <p>Tira recordes, cartas, favoritos, tutoriais vistos, escolhas de som e de tema e os arquivos do Cerejeira Drift. Se você entrou no ranking, tira também seu nome e seus pontos. O <a href="/tempo/">limite de tempo</a> continua valendo.</p>
      {temConta ? <p>Você está com a conta aberta, que traria tudo de volta. Saia dela primeiro, em <a href="#conta">Sua conta</a>.</p>
        : perguntar ? (
          <div className="pergunta" role="group" aria-label="Apagar deste navegador">
            <p>Apagar tudo? Isso não tem volta. Se quiser guardar uma cópia, copie antes o código logo acima.</p>
            <div className="acoes">
              <button type="button" className="botao" disabled={ocupado} onClick={() => void apagar()}>Sim, apagar tudo</button>
              <button type="button" className="simples" disabled={ocupado} autoFocus onClick={() => setPerguntar(false)}>Cancelar</button>
            </div>
          </div>
        ) : <p className="acoes"><button type="button" className="botao escuro" onClick={() => { setRecado(''); setPerguntar(true); }}>Apagar tudo</button></p>}
      <p className="recado" role="status">{recado}</p>
    </section>
  );
}

export function Progresso() {
  const p = useProgresso();
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  return (
    <Moldura atual="progresso">
      <main className="faixa progresso" id="conteudo" tabIndex={-1}>
        <h1>Meu progresso</h1>
        <Resumo p={p} />
        <Conta />
        <Codigo p={p} />
        <Apagar />
      </main>
    </Moldura>
  );
}
