import { Par, Realce } from '../Realce';
import { useEffect, useRef, useState } from 'react';
import { useJogar } from '../hoje';
import { Recado } from '../Recado';
import { Recorde } from '../Recorde';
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
import { daqui, marcaDosMundos, receberMundos, sincronizarMundos, useDuvidas } from '../mundos-na-conta';
import { EditorAvatar } from '../EditorAvatar';
import { useOutros } from '../outros-perfis';
import { Perfis } from '../Perfis';
import { useEspera } from '../espera';
import { prontos } from '../jogos';
import { useAjustes, useConquistas, useProntos } from '../ajustes';
import { Cabeca, Moldura } from '../Moldura';

const SEM_GUARDAR = 'Este navegador não deixou guardar. Saia do modo anônimo e tente de novo.';
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function descrever(p: Dados): string {
  const partes = prontos.flatMap(j => (p.recordes[j.id] ? [`${j.nome}, ${j.lerRecorde(p.recordes[j.id]!)}`] : []));
  const cartas = Object.keys(p.cartas).length;
  if (cartas) partes.push(contar(cartas, 'carta', 'cartas'));
  if (p.favoritos.length) partes.push(contar(p.favoritos.length, 'favorito', 'favoritos'));
  return partes.join('; ');
}

/** Os três números e as saídas, logo no alto: o que a pessoa vem ver primeiro. */
function Numeros({ p, aoSair }: { p: Dados | null; aoSair: () => void }) {
  const conquistas = useConquistas(), { fora } = useAjustes(), temConta = useTemConta();
  const total = BICHOS.length + conquistas.length;
  const dia = useSementeDoDia(), cartas = p ? Object.keys(p.cartas).filter(c => !fora.some(j => c.startsWith(`${j}-`))).length : 0, data = dia === null ? null : dataDe(dia), doMes = p && data ? contarMes(p.meses[data.chave] ?? 0, data.tamanho) : 0;
  return (
    <section className="resumo-do-progresso" id="resumo" aria-label="Resumo">
      <dl className="numeros">
        <div><dt>Cartas</dt><dd>{cartas}<small> de {total}</small></dd></div>
        <div><dt>Desafios vencidos</dt><dd>{p?.vencidos ?? 0}</dd></div>
        <div><dt>Bichos no mês</dt><dd>{doMes}<small> de {data?.tamanho ?? 31}</small></dd></div>
      </dl>
      <p className="acoes"><a href="/cartas/">Ver minhas cartas</a><a href="/tempo/">Ver o tempo de jogo</a>{temConta && <a href="#conta" onClick={aoSair}>Sair</a>}</p>
    </section>
  );
}

function Resumo({ p }: { p: Dados | null }) {
  const jogar = useJogar(), prontos = useProntos();
  return (
    <>
      <h2><Realce texto="Próximas *conquistas*" /></h2>
      <MaisPerto />
      <h2><Realce texto="*Recordes*" /></h2>
      <p className="miudo">Vale a sua melhor partida, livre ou do desafio.</p>
      <ul className="recordes" role="list">
        {prontos.map(j => (
          <li key={j.id}>
            <img src={j.imagem} alt="" width={1000} height={750} loading="lazy" />
            <div>
              <h3 translate="no">{j.nome}</h3>
              {p?.recordes[j.id] ? <Recorde curto>{j.lerRecorde(p.recordes[j.id]!)}</Recorde> : <p>Ainda sem recorde</p>}
              {!j.onde.celular && <p className="miudo">Só no computador</p>}
            </div>
            <a className="cobre" {...jogar(j).link}>Jogar<span className="so-leitor"> {j.nome}</span></a>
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

function Conta({ pedirSaida }: { pedirSaida: number }) {
  const [conta, setConta] = useConta(), [situacao, setSituacao] = useState<Situacao>('parado'), [recado, setRecado] = useState(''), [passo, setPasso] = useState<'' | 'sair' | 'apagar'>(''), [emprestado, setEmprestado] = useState(false);
  const entrou = conta?.entrou ?? false;
  // O "Sair" do resumo abre aqui a pergunta se o aparelho é seu ou de outra pessoa.
  useEffect(() => { if (pedirSaida > 0 && entrou) { setRecado(''); setPasso('sair'); } }, [pedirSaida, entrou]);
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
    <section className="cartao" aria-labelledby="conta">
      <h2 id="conta"><Realce texto={entrou ? 'Sua *conta*' : 'Salve em *todos os aparelhos*'} /></h2>
      {entrou ? (
        <>
          <p><strong>Entre com o mesmo Google</strong> no celular e no computador. Recordes, cartas, favoritos, avatar, a ilha e a pescaria ficam iguais nos dois.</p>
          <p className="miudo">Aparelho da escola ou de outra pessoa? Ao terminar, toque em Sair e escolha “É de outro”.</p>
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
          <p>Jogar continua sem precisar de conta. Entrando, seus recordes, cartas, favoritos, avatar, a ilha e a pescaria aparecem em qualquer aparelho.</p>
          <p className="acoes">
            <a className="google" href={emprestado ? '/api/conta/entrar?emprestado=1' : '/api/conta/entrar'}>
              <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z" /><path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z" /><path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z" /><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z" /></svg>
              Continuar com Google
            </a>
          </p>
          <label className="marcar"><input type="checkbox" checked={emprestado} onChange={e => setEmprestado(e.target.checked)} /> Este aparelho é da escola ou de outra pessoa</label>
          {emprestado && <p className="miudo">A entrada vale por até 4 horas ou até fechar o navegador. Ao terminar, toque em Sair e escolha “É de outro”, para o seu progresso não ficar aqui.</p>}
          {!emprestado && <p className="miudo">Neste aparelho, a entrada vale por até 90 dias. Para sair antes, volte aqui e toque em Sair.</p>}
          <p className="miudo">O Google só nos diz que é você: ele não nos dá seu nome, e-mail nem foto. Tem menos de 16 anos? Entre junto com um responsável. <a href="/privacidade/#conta">O que fica guardado</a></p>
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
      <p>Crie um código de 6 letras e números e digite no outro aparelho. Ele vale por um dia e <strong>funciona uma vez só</strong>. Serve também para trocar de navegador. <strong>Não dê a outra pessoa:</strong> quem abrir copia todo o seu progresso. O limite de tempo, o som e o tema não vão junto. A ilha e a pescaria vão.</p>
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
        ) : <button type="button" className="botao" disabled={ocupado} aria-disabled={segura > 0} onClick={() => void criar()}>{ocupado ? 'Criando…' : segura ? `Novo código em ${segura} s` : 'Criar código'}</button>}
      </p>
      <p className="miudo">Vai limpar o navegador? Entre com Google antes: o código vale só por um dia.</p>
      <Recado texto={recado} tom={falhou ? 'erro' : 'certo'} />
    </>
  );
}

function Codigo({ p }: { p: Dados | null }) {
  const nome = useGuardado('jogarena.nome'), varios = useOutros().length > 0;
  const [texto, setTexto] = useState(''), [aviso, setAviso] = useState(''), [achado, setAchado] = useState<{ codigo: string; p?: Dados; mundos?: string[]; erro?: string } | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null), pequeno = curto(texto), busca = achado?.codigo === pequeno ? achado : null;
  const mundos = busca?.mundos ?? [], nomes = mundos.flatMap(t => lerMundo(t)?.nome ?? []);
  const chegou = pequeno ? busca?.p ?? null : texto.trim() ? deCodigo(texto) : null;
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
  useEffect(() => {
    // O código some do servidor ao abrir: o que já chegou não é pedido de novo.
    if (!pequeno || achado?.codigo === pequeno) return;
    let vale = true;
    pedirCodigo('/api/codigo/abrir', { codigo: pequeno }).then(d => { if (vale) setAchado({ codigo: pequeno, p: limpar(d.progresso), mundos: d.mundos ?? [] }); }, e => { if (vale) setAchado({ codigo: pequeno, erro: motivo(e) }); });
    return () => { vale = false; };
  }, [pequeno, achado]);
  return (
    <section className="cartao" aria-labelledby="codigo">
      <h2 id="codigo"><Realce texto="Leve por código, *sem conta*" /></h2>
      <div className="lados">
        <div>
          <h3>Deste aparelho para outro</h3>
          {p && !vazio(p) ? <LevarDaqui p={p} /> : <p>Ainda não há o que levar. Jogue uma partida, e o código aparece aqui.</p>}
        </div>
        <div>
          <h3 ref={titulo} tabIndex={-1}>De outro aparelho para este</h3>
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
      </div>
    </section>
  );
}

/** Um botão só para tudo: o perfil, os pontos do ranking e, para quem entrou, a conta. */
function Apagar({ aoApagarConta }: { aoApagarConta: () => void }) {
  const temConta = useTemConta(), varios = useOutros().length > 0, limpo = varios ? 'Este perfil ficou limpo' : 'Este aparelho ficou limpo', [perguntar, setPerguntar] = useState(false), [ocupado, setOcupado] = useState(false), [recado, setRecado] = useState('');
  async function apagar() {
    setOcupado(true);
    // A conta vai primeiro: aberta, ela traria tudo de volta.
    if (temConta) {
      const r = await chamar('DELETE').catch(() => null);
      if (!r?.ok) { setOcupado(false); setPerguntar(false); setRecado(r?.status === 401 ? 'Sua entrada venceu, e a conta não foi apagada. Entre de novo e repita.' : 'A conta não foi apagada agora, então nada mudou. Tente de novo daqui a pouco.'); return; }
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
    setOcupado(false); setPerguntar(false);
    setRecado(!ok ? 'Este navegador não deixou apagar. Tente pelas configurações dele.' : saiuDoRanking ? `Pronto. ${limpo}.` : `${limpo}, mas seus pontos do ranking não saíram agora. Guardamos só o código deles, para você tentar de novo mais tarde.`);
  }
  return (
    <section className="cartao" aria-labelledby="apagar">
      <h2 id="apagar"><Realce texto={varios ? 'Apagar *o que é deste perfil*' : 'Apagar *o que é seu*'} /></h2>
      <p>Tira recordes, cartas, avatar, apelido, favoritos, tutoriais vistos, escolhas de som, movimento e tema, a pista que você desenhou e os arquivos de jogo guardados neste navegador. Se você entrou no ranking, tira também seu nome e seus pontos. O <a href="/tempo/">limite de tempo</a> continua valendo.</p>
      {temConta && <p><strong>A sua conta também é apagada,</strong> em todos os aparelhos. Para manter a conta e limpar só este aparelho, use Sair, em <a href="#conta">Sua conta</a>.</p>}
      <p className="miudo">{varios && <>Os outros perfis continuam: para tirar um deles, use <a href="#perfis">Quem está jogando?</a>. </>}Quem usa este navegador pode ver e apagar tudo{varios && ', porque os perfis não têm senha'}. Em aparelho emprestado ou da escola, jogue em uma janela anônima, que não guarda nada.</p>
      {perguntar ? (
          <div className="pergunta" role="group" aria-label={varios ? 'Apagar o que é deste perfil' : 'Apagar o que é seu'}>
            <p>{temConta ? 'Apagar o progresso, a conta e os pontos do ranking?' : 'Apagar tudo?'} Isso não tem volta. Se quiser levar para outro aparelho, crie antes um código, logo acima.</p>
            <div className="acoes">
              <button type="button" className="botao" disabled={ocupado} onClick={() => void apagar()}>Sim, apagar tudo</button>
              <button type="button" className="simples" disabled={ocupado} autoFocus onClick={() => setPerguntar(false)}>Cancelar</button>
            </div>
          </div>
        ) : <p className="acoes"><button type="button" className="botao escuro" onClick={() => { setRecado(''); setPerguntar(true); }}>{temConta ? 'Apagar tudo, com a conta' : 'Apagar tudo'}</button></p>}
      <Recado texto={recado} tom={/não (saíram|foi apagada)/.test(recado) ? 'erro' : undefined} />
    </section>
  );
}

export function Progresso() {
  const p = useProgresso(), nome = useGuardado('jogarena.nome'), varios = useOutros().length > 0, temConta = useTemConta(), duvidas = useDuvidas(), mundos = Object.values(duvidas).some(Boolean), [vez, setVez] = useState(0), [querSair, setQuerSair] = useState(0);
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  const atalhos: [string, string][] = [['#resumo', 'Resumo'], ['#avatar', 'Avatar e apelido'], ...(temConta ? [['#conta', 'Conta'] as [string, string]] : []), ['#codigo', 'Código'], ...(mundos ? [['#mundos', 'Ilha e pescaria'] as [string, string]] : []), ['#apagar', 'Apagar'], ...(varios ? [['#perfis', 'Perfis'] as [string, string]] : [])];
  return (
    <Moldura atual="progresso">
      <main className="faixa progresso" id="conteudo" tabIndex={-1}>
        <Cabeca titulo="Meu progresso" texto={nome ? <>Oi, <span translate="no">{nome}</span>! Aqui ficam seu avatar, seus recordes e suas cartas.{varios && <> Não é você? <a href="#perfis">Troque de perfil</a>.</>}</> : 'Aqui ficam seu avatar, seus recordes e suas cartas.'} arte={<MeuAvatar tamanho={150} />} />
        <nav className="atalhos-do-progresso" aria-label="Atalhos desta página">
          <ul role="list">{atalhos.map(([href, texto]) => <li key={href}><a href={href}>{texto}</a></li>)}</ul>
        </nav>
        <Numeros p={p} aoSair={() => setQuerSair(n => n + 1)} />
        <EditorAvatar />
        <Conta key={vez} pedirSaida={querSair} />
        <Resumo p={p} />
        <Conforto />
        <Codigo p={p} />
        <Mundos />
        <Espaco />
        <Apagar aoApagarConta={() => setVez(v => v + 1)} />
        <Perfis />
      </main>
    </Moldura>
  );
}
