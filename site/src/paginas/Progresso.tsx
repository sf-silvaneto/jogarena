import { Par } from '../Realce';
import { useEffect, useRef, useState } from 'react';
import { useJogar } from '../hoje';
import { Recado } from '../Recado';
import { BICHOS, conferirRecordes, contarMes, dataDe } from '../../../jogos/comum/album';
import { apagarDoAparelho, deCodigo, limpar, limparAparelho, paraCodigo, vazio, type Progresso as Dados } from '../../../jogos/comum/progresso';
import type { RespostaCodigo } from '../../../servidor/codigos';
import { chamar, esquecerConta, lembrarConta, receber, sincronizar, useConta, useProgresso, useTemConta, type Situacao } from '../conta';
import { MeuAvatar } from '../MeuAvatar';
import { useGuardado, useSementeDoDia } from '../desafio';
import { Conforto } from '../Conforto';
import { Espaco } from '../Espaco';
import { MaisPerto } from '../Conquistas';
import { lerMundo } from '../../../jogos/comum/mundos';
import { Mundos } from '../Mundos';
import { daqui, marcaDosMundos, receberMundos, sincronizarMundos } from '../mundos-na-conta';
import { EditorAvatar } from '../EditorAvatar';
import { useOutros } from '../outros-perfis';
import { Perfis } from '../Perfis';
import { useEspera } from '../espera';
import { prontos } from '../jogos';
import { useConquistas, useProntos } from '../ajustes';
import { Moldura } from '../Moldura';
import { useAlbum } from '../guardados';
import { MESES } from '../bichos';

const SEM_GUARDAR = 'Este navegador não deixou guardar. Saia do modo anônimo e tente de novo.';
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function descrever(p: Dados): string {
  const partes = prontos.flatMap(j => (p.recordes[j.id] ? [`${j.nome}, ${j.lerRecorde(p.recordes[j.id]!)}`] : []));
  const cartas = Object.keys(p.cartas).length;
  if (cartas) partes.push(contar(cartas, 'carta', 'cartas'));
  if (p.favoritos.length) partes.push(contar(p.favoritos.length, 'favorito', 'favoritos'));
  return partes.join('; ');
}

/** Abre uma parte guardada quando a pessoa toca no botão dela ou chega por um link (#avatar). */
function useParte(id: string) {
  const [aberta, abrir] = useState(false), parte = useRef<HTMLElement>(null), levar = useRef(false);
  useEffect(() => {
    const ver = () => { if (location.hash === `#${id}`) { levar.current = true; abrir(true); parte.current?.scrollIntoView(); } };
    ver();
    window.addEventListener('hashchange', ver);
    return () => window.removeEventListener('hashchange', ver);
  }, [id]);
  useEffect(() => { if (aberta && levar.current) { levar.current = false; parte.current?.scrollIntoView(); parte.current?.focus({ preventScroll: true }); } }, [aberta]);
  return { aberta, parte, abrir: () => { levar.current = true; abrir(true); }, fechar: () => abrir(false) };
}

function QuemSou({ nome, varios, editar }: { nome: string; varios: boolean; editar: () => void }) {
  return (
    <section className="quadro quem-sou cor-viva" aria-label="Seu perfil">
      <MeuAvatar tamanho={150} />
      <h1>{nome ? <><span className="so-leitor">Meu progresso: </span><span translate="no">{nome}</span></> : 'Meu progresso'}</h1>
      <button type="button" className="botao claro" onClick={editar}>Mudar avatar e apelido</button>
      {varios && <p>Não é você? <a href="#perfis">Troque de perfil</a>.</p>}
    </section>
  );
}

/** O mês em uma olhada: os últimos bichos ganhos e quantos mais há. Leva às cartas. */
function CartasDoMes({ p }: { p: Dados | null }) {
  const dia = useSementeDoDia(), data = dia === null ? null : dataDe(dia), marcas = p && data ? p.meses[data.chave] ?? 0 : 0, tem = contarMes(marcas, data?.tamanho ?? 31);
  const ganhos = BICHOS.map((b, i) => ({ ...b, i })).filter(b => marcas >> b.i & 1), aVista = ganhos.length > 6 ? ganhos.slice(-5) : ganhos;
  return (
    <a className="quadro cartas-do-mes cor-viva" href="/cartas/">
      <h2>{data ? `Cartas de ${MESES[data.mes - 1]}` : 'Cartas do mês'}</h2>
      <p>{tem ? `${tem} de ${data?.tamanho ?? 31} bichos` : 'Vença um desafio do dia e ganhe o primeiro bicho'}</p>
      <span className="ultimos-bichos" aria-hidden="true">
        {aVista.map(b => <span key={b.id} className={`cor-${b.i % 6}`}><img src={`/img/cartas/${b.id}.svg`} alt="" width={200} height={200} /></span>)}
        {Array.from({ length: 6 - aVista.length - (ganhos.length > 6 ? 1 : 0) }, (_, i) => <span key={i} className="vaga">?</span>)}
        {ganhos.length > 6 && <span className="mais">+{ganhos.length - 5}</span>}
      </span>
    </a>
  );
}

const A_VISTA = 4;
/** Só os jogos em que já há recorde: uma lista de 21 linhas vazias não conta nada a ninguém. */
function Recordes({ p }: { p: Dados | null }) {
  const jogar = useJogar(), noAr = useProntos(), [todos, mostrar] = useState(false), com = noAr.filter(j => p?.recordes[j.id]), sem = noAr.length - com.length;
  return (
    <section className="quadro seus-recordes" aria-labelledby="recordes">
      <h2 id="recordes">Seus recordes</h2>
      {com.length > 0 && (
        <ul className="recordes" role="list">
          {(todos ? com : com.slice(0, A_VISTA)).map(j => (
            <li key={j.id}>
              <img src={j.miniatura} alt="" width={480} height={360} loading="lazy" />
              <div><h3 translate="no">{j.nome}</h3><p><span className="so-leitor">Seu recorde: </span><strong>{j.lerRecorde(p!.recordes[j.id]!)}</strong>{!j.onde.celular && <span className="miudo">, só no computador</span>}</p></div>
              <a className="cobre" {...jogar(j).link}>Jogar<span className="so-leitor"> {j.nome}</span></a>
            </li>
          ))}
        </ul>
      )}
      {com.length > A_VISTA && !todos && <button type="button" className="simples" onClick={() => mostrar(true)}>Ver os {com.length} recordes</button>}
      {sem > 0 && <p className="miudo">{com.length ? `Falta jogar ${sem === 1 ? '1 jogo' : `${sem} jogos`}.` : 'Jogue uma partida, e a sua melhor marca aparece aqui.'} <a href="/#jogos">Escolher um</a></p>}
    </section>
  );
}

const avisos: Record<Situacao, string> = {
  parado: '', salvando: 'Salvando…', salvo: 'Tudo salvo na sua conta.', saiu: 'Sua entrada venceu. Entre de novo para continuar salvando.',
  falhou: 'Não deu para salvar agora. Seu progresso continua neste aparelho, e tentamos de novo na próxima visita.',
};
const chegadas: Record<string, string> = { nao: 'Você voltou sem entrar. Nada mudou.', erro: 'Não deu para entrar com o Google. Tente de novo.' };

function Conta() {
  const [conta, setConta] = useConta(), [situacao, setSituacao] = useState<Situacao>('parado'), [recado, setRecado] = useState(''), [passo, setPasso] = useState<'' | 'sair' | 'apagar'>(''), [emprestado, setEmprestado] = useState(false);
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
    if (limparAparelho && !(await sincronizarMundos(true))) { setRecado('A sua ilha ou pescaria ainda não está igual na conta, então nada foi apagado. Feche o jogo, veja a parte “Sua ilha e sua pescaria” e tente de novo.'); return; }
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
    <section className="parte-da-conta" aria-labelledby="conta">
      <h3 id="conta">{entrou ? 'Sua conta' : 'Com o Google'}</h3>
      {entrou ? (
        <>
          <p>Entre com o mesmo Google no outro aparelho, e fica tudo igual nos dois. Aparelho da escola ou de outra pessoa? Ao terminar, toque em Sair e escolha “É de outro”.</p>
          <Recado texto={avisos[situacao]} tom={situacao === 'falhou' || situacao === 'saiu' ? 'erro' : situacao === 'salvo' ? 'certo' : 'neutro'} />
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
          <p>Recordes, cartas, favoritos, avatar, a ilha e a pescaria aparecem em qualquer aparelho. É opcional.</p>
          <p className="acoes">
            <a className="google" href={emprestado ? '/api/conta/entrar?emprestado=1' : '/api/conta/entrar'}>
              <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z" /><path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z" /><path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z" /><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z" /></svg>
              Continuar com Google
            </a>
          </p>
          <label className="marcar"><input type="checkbox" checked={emprestado} onChange={e => setEmprestado(e.target.checked)} /> Este aparelho é da escola ou de outra pessoa</label>
          {emprestado && <p className="miudo">A entrada vale por até 4 horas ou até fechar o navegador. Ao terminar, toque em Sair e escolha “É de outro”, para o seu progresso não ficar aqui.</p>}
          <p className="miudo">{!emprestado && 'A entrada vale por até 90 dias neste aparelho. '}O Google não nos dá seu nome, e-mail nem foto. Menos de 16 anos? Entre junto com um responsável. <a href="/privacidade/#conta">O que fica guardado</a></p>
        </>
      )}
      <Recado texto={recado} tom={recado === chegadas.nao ? 'neutro' : undefined} />
    </section>
  );
}

const curto = (texto: string) => /^[2-9A-Z]{6}$/.exec((/codigo=([\w-]+)/.exec(texto)?.[1] ?? texto).toUpperCase().replace(/[\s-]/g, ''))?.[0] ?? '';
const SEM_REDE = 'Não deu para falar com o servidor. Confira a internet e tente de novo.';
async function pedirCodigo(endereco: string, corpo: unknown): Promise<RespostaCodigo> {
  const r = await chamar('POST', endereco, corpo), d = (await r.json()) as RespostaCodigo & { erro?: { mensagem: string } };
  if (d.erro) throw new Error(d.erro.mensagem);
  if (!d.ligado) throw new Error('O código está fora do ar. Tente de novo mais tarde.');
  return d;
}
const motivo = (e: unknown) => (e instanceof Error && !(e instanceof TypeError) && !(e instanceof SyntaxError) ? e.message : SEM_REDE);

function LevarDaqui({ p }: { p: Dados }) {
  const nome = useGuardado('jogarena.nome'), varios = useOutros().length > 0, [feito, setFeito] = useState<{ codigo: string; ate: number; de: string } | null>(null), [recado, setRecado] = useState(''), [falhou, setFalhou] = useState(false), [ocupado, setOcupado] = useState(false), [segura, segurar] = useEspera('codigo');
  // Quem jogou mais depois de criar o código precisa de outro: o antigo levaria o progresso velho.
  const agora = paraCodigo(p) + marcaDosMundos(), vale = feito && feito.de === agora ? feito : null;
  async function criar() {
    if (segura) return;
    setOcupado(true); setRecado('');
    try { const d = await pedirCodigo('/api/codigo', { progresso: p, mundos: [daqui('vida-na-ilha')?.texto, daqui('pesca-em-alto-mar')?.texto].filter(Boolean) }); setFeito({ codigo: d.codigo!, ate: d.ate!, de: agora }); segurar(); } catch (e) { setFalhou(true); setRecado(motivo(e)); }
    setOcupado(false);
  }
  async function copiar(texto: string, ok: string) {
    try { await navigator.clipboard.writeText(texto); setFalhou(false); setRecado(ok); } catch { setFalhou(true); setRecado('O navegador não deixou copiar.'); }
  }
  return (
    <>
      <p>Um código de 6 letras e números, para digitar no outro aparelho ou navegador. Vale por um dia e <strong>funciona uma vez só</strong>.</p>
      {varios && <p><strong>Cada perfil tem o seu código.</strong> Este leva só {nome ? <>o de <span translate="no">{nome}</span></> : 'o perfil que está jogando'}. Para levar outro, troque em <a href="#perfis">Quem está jogando?</a> e crie mais um.</p>}
      <div role="status">
        {vale && (
          <>
            <p className="codigo-curto" translate="no" aria-label={[...vale.codigo].join(' ')}>{vale.codigo.slice(0, 3)} {vale.codigo.slice(3)}</p>
            <p>Vale até {new Date(vale.ate).toLocaleString('pt-BR', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}, uma vez só. Quem abrir copia todo o seu progresso.</p>
          </>
        )}
      </div>
      <p className="acoes">
        {vale ? (
          <>
            <button type="button" className="botao" onClick={() => void copiar(vale.codigo, 'Código copiado.')}>Copiar código</button>
            <button type="button" className="simples" onClick={() => void copiar(`${location.origin}/progresso/#codigo=${vale.codigo}`, 'Link copiado. Abra só no outro aparelho: ele funciona uma vez.')}>Copiar link</button>
          </>
        ) : <button type="button" className="botao contorno" disabled={ocupado} aria-disabled={segura > 0} onClick={() => void criar()}>{ocupado ? 'Criando…' : segura ? `Novo código em ${segura} s` : 'Criar código'}</button>}
      </p>
      <p className="miudo">Não dê a outra pessoa: quem abrir copia todo o seu progresso. O limite de tempo, o som e o tema não vão junto.</p>
      <Recado texto={recado} tom={falhou ? 'erro' : 'certo'} />
    </>
  );
}

function Codigo({ p }: { p: Dados | null }) {
  const nome = useGuardado('jogarena.nome'), varios = useOutros().length > 0;
  const [texto, setTexto] = useState(''), [aviso, setAviso] = useState(''), [achado, setAchado] = useState<{ codigo: string; p?: Dados; mundos?: string[]; erro?: string } | null>(null);
  const gaveta = useRef<HTMLDetailsElement>(null), pequeno = curto(texto), busca = achado?.codigo === pequeno ? achado : null;
  const mundos = busca?.mundos ?? [], nomes = mundos.flatMap(t => lerMundo(t)?.nome ?? []);
  const chegou = pequeno ? busca?.p ?? null : texto.trim() ? deCodigo(texto) : null;
  useEffect(() => {
    const abrir = () => {
      if (!location.hash.startsWith('#codigo=')) return;
      setTexto(location.hash.slice(8)); setAviso('');
      history.replaceState(null, '', location.pathname);
      const g = gaveta.current!; g.open = true; g.scrollIntoView({ block: 'center' }); g.querySelector('summary')!.focus({ preventScroll: true });
    };
    abrir();
    window.addEventListener('hashchange', abrir);
    return () => window.removeEventListener('hashchange', abrir);
  }, []);
  useEffect(() => {
    // O código some do servidor ao abrir: o que já chegou não é pedido de novo.
    if (!pequeno || achado?.codigo === pequeno) return;
    let vale = true;
    pedirCodigo('/api/codigo/abrir', { codigo: pequeno }).then(d => { if (vale) setAchado({ codigo: pequeno, p: limpar(d.progresso), mundos: d.mundos ?? [] }); }, e => { if (vale) setAchado({ codigo: pequeno, erro: motivo(e) }); });
    return () => { vale = false; };
  }, [pequeno, achado]);
  return (
    <section className="parte-do-codigo" aria-labelledby="codigo">
      <h3 id="codigo">Com um código, sem conta</h3>
      {p && !vazio(p) ? <LevarDaqui p={p} /> : <p>Ainda não há o que levar. Jogue uma partida, e o código aparece aqui.</p>}
      <details ref={gaveta}>
        <summary>Tenho um código</summary>
        <div>
          {varios && <p>O que vier entra {nome ? <>no perfil de <strong translate="no">{nome}</strong></> : 'no perfil que está jogando'}. O código é de outra pessoa da casa? Antes de digitar, crie ou escolha o perfil dela em <a href="#perfis">Quem está jogando?</a>.</p>}
          <label htmlFor="colar">Digite o código</label>
          <input id="colar" type="text" placeholder="K7M 4P9" spellCheck={false} autoComplete="off" autoCapitalize="characters" aria-describedby="colar-ajuda" value={texto} onChange={e => { setTexto(e.target.value); setAviso(''); }} />
          <p className="miudo" id="colar-ajuda">São 6 letras e números, e a busca começa sozinha.</p>
          <div role="status">
            {pequeno && !busca && <p>Procurando…</p>}
            {busca?.erro && <Recado texto={busca.erro} tom="erro" />}
            {chegou && (!vazio(chegou) || nomes.length > 0) && <p><Par nome="Este código traz">{[descrever(chegou), ...nomes].filter(Boolean).join('; ')}.</Par> Dos dois, fica o melhor resultado.{nomes.length > 0 && ' Se já houver ilha ou pescaria aqui, você escolhe qual fica.'}{pequeno && ' Junte agora: este código já foi usado e não abre de novo.'}</p>}
            {!pequeno && texto.trim() && (!chegou || vazio(chegou)) && <p>O código tem 6 letras e números.</p>}
            {aviso && <Recado texto={aviso} />}
          </div>
          {chegou && (!vazio(chegou) || nomes.length > 0) && <p className="acoes"><button type="button" className="botao" onClick={() => { const ok = receber(chegou) && receberMundos(mundos); if (ok) setTexto(''); setAviso(ok ? 'Pronto! O progresso já está neste aparelho.' : SEM_GUARDAR); }}>Juntar com o meu</button></p>}
        </div>
      </details>
    </section>
  );
}

/** Um botão só para tudo: o perfil, os pontos do ranking e, para quem entrou, a conta. Fechado, é só um link no fim da página. */
function Apagar({ aoApagarConta }: { aoApagarConta: () => void }) {
  const temConta = useTemConta(), varios = useOutros().length > 0, limpo = varios ? 'Este perfil ficou limpo' : 'Este aparelho ficou limpo', { aberta, parte, abrir, fechar } = useParte('apagar'), [ocupado, setOcupado] = useState(false), [recado, setRecado] = useState('');
  async function apagar() {
    setOcupado(true);
    // A conta vai primeiro: aberta, ela traria tudo de volta.
    if (temConta) {
      const r = await chamar('DELETE').catch(() => null);
      if (!r?.ok) { setOcupado(false); fechar(); setRecado(r?.status === 401 ? 'Sua entrada venceu, e a conta não foi apagada. Entre de novo e repita.' : 'A conta não foi apagada agora, então nada mudou. Tente de novo daqui a pouco.'); return; }
      esquecerConta(); aoApagarConta();
    }
    // Quem entrou no ranking: tira os pontos do servidor antes de perder o código que permite tirar.
    let jogador = '', saiuDoRanking = true;
    try { jogador = localStorage.getItem('jogarena.jogador') ?? ''; } catch { /* nada guardado */ }
    if (jogador) {
      try {
        const r = await chamar('DELETE', '/api/jogador', { jogador });
        saiuDoRanking = r.ok && ((await r.json()) as { ligado: boolean }).ligado;
      } catch { saiuDoRanking = false; }
    }
    const ok = limparAparelho(saiuDoRanking ? [] : ['jogarena.jogador', 'jogarena.apelido', 'jogarena.nome']);
    try { for (const c of await caches.keys()) await caches.delete(c); } catch { /* navegador sem essa memória */ }
    window.dispatchEvent(new Event('jogarena:guardado'));
    setOcupado(false); fechar();
    setRecado(!ok ? 'Este navegador não deixou apagar. Tente pelas configurações dele.' : saiuDoRanking ? `Pronto. ${limpo}.` : `${limpo}, mas seus pontos do ranking não saíram agora. Guardamos só o código deles, para você tentar de novo mais tarde.`);
  }
  return (
    <section id="apagar" ref={parte} tabIndex={-1} className={aberta || recado ? 'quadro inteiro' : 'link-do-fim'} aria-label={varios ? 'Apagar o que é deste perfil' : 'Apagar o que é meu'}>
      {!aberta && <button type="button" className="simples" onClick={() => { setRecado(''); abrir(); }}>{varios ? 'Apagar o que é deste perfil' : 'Apagar o que é meu'}</button>}
      {aberta && (
        <>
          <h2>{varios ? 'Apagar o que é deste perfil?' : 'Apagar o que é seu?'}</h2>
          <p>Tira recordes, cartas, avatar, apelido, favoritos, tutoriais vistos, escolhas de som, movimento e tema, a pista que você desenhou e os arquivos de jogo guardados neste navegador. Se você entrou no ranking, tira também seu nome e seus pontos. O <a href="/tempo/">limite de tempo</a> continua valendo.</p>
          {temConta && <p><strong>A sua conta também é apagada,</strong> em todos os aparelhos. Para manter a conta e limpar só este aparelho, use Sair, em <a href="#conta">Sua conta</a>.</p>}
          <p><strong>Isso não tem volta.</strong> Se quiser levar para outro aparelho, crie antes um <a href="#codigo">código</a>.</p>
          <div className="acoes">
            <button type="button" className="botao" disabled={ocupado} onClick={() => void apagar()}>{temConta ? 'Sim, apagar tudo, com a conta' : 'Sim, apagar tudo'}</button>
            <button type="button" className="simples" disabled={ocupado} onClick={fechar}>Cancelar</button>
          </div>
          <p className="miudo">{varios && <>Os outros perfis continuam: para tirar um deles, use <a href="#perfis">Quem está jogando?</a>. </>}Quem usa este navegador pode ver e apagar tudo{varios && ', porque os perfis não têm senha'}. Em aparelho emprestado ou da escola, jogue em uma janela anônima, que não guarda nada.</p>
        </>
      )}
      <Recado texto={recado} tom={/não (saíram|foi apagada)/.test(recado) ? 'erro' : undefined} />
    </section>
  );
}

export function Progresso() {
  const p = useProgresso(), nome = useGuardado('jogarena.nome'), varios = useOutros().length > 0, [vez, setVez] = useState(0), conquistas = useConquistas(), album = useAlbum(), avatar = useParte('avatar');
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  return (
    <Moldura atual="progresso">
      <main className="faixa pagina progresso" id="conteudo" tabIndex={-1}>
        <div className="quadros">
          <QuemSou nome={nome} varios={varios} editar={avatar.abrir} />
          <CartasDoMes p={p} />
          <p className="quadro numero"><strong>{(p?.vencidos ?? 0).toLocaleString('pt-BR')}</strong> <span>{p?.vencidos === 1 ? 'desafio vencido' : 'desafios vencidos'}</span></p>
          <p className="quadro numero"><strong>{conquistas.filter(c => album.cartas[c.id]).length}</strong> <span>conquistas de {conquistas.length}</span></p>
          <section id="avatar" ref={avatar.parte} tabIndex={-1} className="quadro inteiro" aria-label="Seu avatar e apelido" hidden={!avatar.aberta}>
            {avatar.aberta && <EditorAvatar fechar={avatar.fechar} />}
          </section>
          <Mundos />
          <Recordes p={p} />
          <section className="quadro quase-suas" aria-labelledby="quase"><h2 id="quase">Conquistas quase suas</h2><MaisPerto /><p><a href="/cartas/#conquistas">Ver todas</a></p></section>
          <section className="quadro guardar cor-viva" aria-labelledby="guardar">
            <h2 id="guardar">Não perca o que ganhou</h2>
            <p>Tudo fica só neste navegador. Leve para outro aparelho de um destes jeitos:</p>
            <Conta key={vez} />
            <Codigo p={p} />
          </section>
          <div className="quadro ajustes-do-aparelho"><Conforto /><Espaco /></div>
          <Perfis />
          <div className="fim-dos-quadros">
            <p><a href="/tempo/">Ver o tempo de jogo</a></p>
            <Apagar aoApagarConta={() => setVez(v => v + 1)} />
          </div>
        </div>
      </main>
    </Moldura>
  );
}
