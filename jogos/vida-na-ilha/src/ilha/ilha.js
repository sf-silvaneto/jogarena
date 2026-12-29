
// Puddlewick Isle 1.12.0, de qamotech (Nathan Clark), licenca MIT. Traduzido e adaptado para a Jogarena.
// Este e o motor da ilha: mundo, dias, bichos, vizinhos, menus e som. O laco, a pausa, o placar e o recorde ficam em ../jogo.ts.
// Mudancas: um so jogo salvo, sem o fliperama, gincana com data e semente fixas (nova() com `gincana`), sorteios por ACASO,
// volume geral da Jogarena e textos em portugues. O fim do arquivo diz o que o jogo.ts pode usar.
import {lerMundo} from '../../../comum/mundos.ts';
/** Sorteio de tudo o que acontece na ilha. Na gincana, jogo.ts troca por um com semente. */
export const ACASO={f:Math.random};
const acaso=()=>ACASO.f();
let ativo=false,NITIDEZ=1;
/** O que o jogo.ts quer saber: pegar(tipo,dado), feito(nome,quantos) e recomecar(). */
const AVISA={pegar:()=>{},feito:()=>{},recomecar:()=>{}};
const APP_VERSION='1.12.0';   // keep in sync with VERSION in sw.js (tests/run.sh checks)
/* =====================================================================
   PUDDLEWICK ISLE: a single-file cozy island life sim
   Sections: utils · data · state · time · world gen · day cycle ·
             entities · rendering · actions · UI panels · audio · boot
   ===================================================================== */
const TS=32;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const fmt=n=>Math.round(n).toLocaleString('pt-BR');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(...p){let h=2166136261>>>0;for(const v of p){const s=String(v);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=124;h=Math.imul(h,16777619)}return h>>>0}
const rngFor=(...p)=>mulberry(hash(...p));
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const rint=(r,a,b)=>a+Math.floor(r()*(b-a+1));
function shuffle(r,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function wpick(r,list,wf){let tot=0;for(const x of list)tot+=wf(x);let v=r()*tot;for(const x of list){v-=wf(x);if(v<=0)return x}return list[list.length-1]}
function makeNoise(seed){
  const r=mulberry(seed),P=new Float32Array(65536);for(let i=0;i<P.length;i++)P[i]=r();
  const g=(x,y)=>P[((y&255)<<8)|(x&255)],sm=t=>t*t*(3-2*t);
  const n=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=sm(x-xi),yf=sm(y-yi);return lerp(lerp(g(xi,yi),g(xi+1,yi),xf),lerp(g(xi,yi+1),g(xi+1,yi+1),xf),yf)};
  return (x,y)=>n(x,y)*.55+n(x*2+17.3,y*2+31.1)*.3+n(x*4+5.7,y*4+9.2)*.15;
}
function parseRanges(s){if(s==='all')return null;return s.split(',').map(p=>{const [a,b]=p.split('-').map(Number);return [a,b===undefined?a:b]})}
const inMonth=(rg,m)=>!rg||rg.some(([a,b])=>a<=b?(m>=a&&m<=b):(m>=a||m<=b));
const inHour=(rg,h)=>!rg||rg.some(([a,b])=>a<b?(h>=a&&h<b):(h>=a||h<b));
const MONTHS=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const DOWS=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];

/* =============================== DATA =============================== */
// [name, price, shadow size (1-6, 7 finned, 8 narrow), R=river P=pond S=sea, months (north), hours, emoji, flag]
const FISH_RAW=[
['Lambari',900,1,'R','11-3','all','🐟'],['Piaba',200,1,'R','all','9-16','🐟'],['Carpa-cruciana',160,2,'R','all','all','🐟'],
['Escalo',240,3,'R','all','16-9','🐟'],['Carpa',300,4,'P','all','all','🐟'],['Carpa koi',4000,4,'P','all','16-9','🎏'],
['Peixinho-dourado',1300,1,'P','all','all','🐠'],['Peixe-telescópio',1300,1,'P','all','9-16','🐠'],['Girino',100,1,'P','3-7','all','🐸'],
['Rã',120,2,'P','5-8','all','🐸'],['Góbio de rio',400,2,'R','all','16-9','🐟'],['Dojô',400,2,'R','3-5','all','🐟'],
['Bagre',800,4,'P','5-10','16-9','🐟'],['Black bass',400,4,'R','all','all','🐟'],['Truta-arco-íris',800,4,'R','3-5,10-11','all','🐟'],
['Salmão',700,4,'R','9','all','🐟'],['Salmão-rei',1800,6,'R','9','all','🐟'],['Peixe-doce',900,3,'R','7-9','all','🐟'],
['Cabeça-de-cobra gigante',5500,5,'P','6-8','9-16','🐟'],['Truta dourada',15000,3,'R','3-5,9-11','16-9','✨'],['Peixe-barbante',15000,6,'R','12-3','16-9','🐟'],
['Robalo',400,5,'S','all','all','🐟'],['Carapau',150,2,'S','all','all','🐟'],['Anchova',200,2,'S','all','4-21','🐟'],
['Pargo',3000,4,'S','all','all','🐠'],['Lula',500,3,'S','12-8','all','🦑'],['Peixe-palhaço',650,1,'S','4-9','all','🐠'],
['Baiacu',250,3,'S','7-9','all','🐡'],['Baiacu-tigre',5000,3,'S','11-2','21-4','🐡'],['Linguado',800,5,'S','all','all','🐟'],
['Peixe-papagaio listrado',5000,3,'S','3-11','all','🐠'],['Borboleta-do-mar',1000,1,'S','12-3','all','🦐'],['Moreia',2000,8,'S','8-10','all','🐍'],
['Atum',7000,6,'S','11-4','all','🐟'],['Peixe-lua',4000,7,'S','7-9','4-21','🐟'],['Tubarão-martelo',8000,7,'S','6-9','16-9','🦈'],
['Tubarão-branco',15000,7,'S','6-9','16-9','🦈'],['Celacanto',15000,6,'S','all','all','🐟','rain'],['Peixe-gelo',600,2,'S','12-2','all','❄️'],['Garoupa-do-sol',800,3,'S','6-8','all','☀️'],['Carpa de outono',350,3,'R','9-11','all','🍂'],['Água-viva da colheita',750,2,'S','9-11','19-4','🪼'],['Peixinho-pétala',450,1,'R','3-5','8-17','🌸'],['Koi das flores',4500,4,'P','3-5','all','🎏'],['Koi do gelo',4200,4,'P','12-2','all','🧊'],['Koi do sol',4300,4,'P','6-8','all','🎏'],['Camarão-pétala',700,2,'S','3-5','all','🦐']];
// [name, price, spawn, months, hours, emoji, flag]
const BUG_RAW=[
['Borboleta comum',160,'fly','9-6','4-19','🦋'],['Borboleta amarela',160,'fly','3-6,9-10','4-19','🦋'],['Borboleta-tigre',240,'fly','3-9','4-19','🦋'],
['Borboleta-pavão',2500,'flower','3-6','4-19','🦋'],['Borboleta-monarca',140,'fly','9-11','4-17','🦋'],['Borboleta-imperador',4000,'fly','12-3,6-9','17-4','🦋'],
['Mariposa',130,'fly','all','19-4','🦋'],['Abelha',200,'fly','3-7','8-17','🐝'],['Libélula vermelha',180,'fly','9-10','8-19','🪰'],
['Libélula azul',230,'fly','4-10','8-17','🪰'],['Vaga-lume',300,'fly','6','19-4','✨'],['Mosquito',130,'fly','6-9','17-4','🦟'],
['Joaninha',200,'flower','3-6,10','8-17','🐞'],['Louva-a-deus-orquídea',2400,'flower','3-11','8-17','🦗'],['Gafanhoto',160,'ground','7-9','8-17','🦗'],
['Grilo',130,'ground','9-11','17-8','🦗'],['Formiga',80,'ground','all','all','🐜'],['Tarântula',8000,'ground','11-4','19-4','🕷️','chase'],
['Escorpião',8000,'ground','5-10','19-4','🦂','chase'],['Cigarra',300,'tree','7-8','8-17','🪲'],['Cigarra da tarde',550,'tree','7-8','4-8,16-19','🪲'],
['Besouro-de-chifre',1350,'tree','7-8','17-8','🪲'],['Besouro-serra',2000,'tree','7-8','all','🪲'],['Bicho-pau',600,'tree','7-11','4-8,17-19','🥢'],
['Besouro gigante',10000,'tree','7-8','23-8','🪲'],['Tatuzinho',250,'rock','9-6','23-16','🐛'],['Centopeia',300,'rock','9-6','16-23','🐛'],
['Caracol',250,'rock','all','all','🐌','rain'],['Caranguejo-eremita',1000,'beach','all','19-8','🦀'],['Baratinha-da-praia',200,'beach','all','all','🪳'],
['Inseto-jangadeiro',130,'pond','5-9','8-19','🦟'],['Bicho-do-cesto',600,'shake','all','all','🐛'],['Aranha',480,'shake','all','19-8','🕷️'],['Borboleta-pétala',400,'fly','3-5','8-17','🌸'],['Vespa',2500,'wasp','all','all','🐝'],
['Mariposa-brasa',350,'fly','9-11','19-4','🦋'],['Besouro-da-neve',900,'tree','12-2','8-17','🪲'],['Caranguejo-violinista',450,'beach','6-8','8-19','🦀'],['Escaravelho-joia',750,'tree','6-8','8-19','🪲'],['Besouro-trevo',450,'tree','3-4','8-17','🍀'],['Mariposa-orvalho',400,'fly','3-5','19-4','🌙'],['Besouro-âmbar',750,'tree','9-11','8-17','🪲']];
const FOSSIL_RAW=[['Amonite',1100,'🐚'],['Âmbar',1200,'🟠'],['Trilobita',1300,'🪲'],['Coprólito',1100,'💩'],['Pegada de dinossauro',1000,'🐾'],
['Marca de dente de tubarão',1000,'🦷'],['Arqueópterix',1300,'🪶'],['Dunkleosteus',3500,'🦴'],['Anomalocaris',2000,'🦐'],['Eusthenopteron',2000,'🐟'],
['Acanthostega',2000,'🦎'],['Juramaia',1500,'🐭'],['Myllokunmingia',1500,'🦴'],['Australopiteco',1100,'💀'],['Crânio de mamute',3000,'🦣'],
['Crânio de T. rex',6000,'🦖'],['Crânio de tricerátopo',5500,'🦕'],['Cauda de estegossauro',5000,'🦕'],['Asa de pteranodonte',4500,'🦴'],['Pescoço de plesiossauro',4500,'🦕'],
['Tronco de anquilossauro',3000,'🦴'],['Peito de braquiossauro',5500,'🦴']];
const FISH=FISH_RAW.map((f,i)=>({i,id:'fi'+i,n:f[0],p:f[1],sz:f[2],loc:f[3],mo:parseRanges(f[4]),hr:parseRanges(f[5]),ms:f[4],hs:f[5],e:f[6],rain:f[7]==='rain'}));
const BUGS=BUG_RAW.map((b,i)=>({i,id:'bu'+i,n:b[0],p:b[1],sp:b[2],mo:parseRanges(b[3]),hr:parseRanges(b[4]),ms:b[3],hs:b[4],e:b[5],rain:b[6]==='rain',chase:b[6]==='chase'}));
// Record Book: base length (fish cm by shadow, bug mm by price band + overrides); rolls are 0.72-1.28x base, trophy = top ~3%
const FISH_CM={1:8,2:18,3:32,4:55,5:85,6:120,7:320,8:95},BUG_MM_X={'Tarântula':110,'Escorpião':90,'Besouro-de-chifre':80,'Besouro-serra':85,'Besouro gigante':105},TROPHY=1.21,REC_MS=[10,25,50,FISH.length+BUGS.length],REC_PTS=[500,1000,2000,3000];
const recBase=(c,x)=>c==='fish'?FISH_CM[x.sz]||30:BUG_MM_X[x.n]||(x.p<300?25:x.p<1500?45:x.p<5000?70:95);
const FOSSILS=FOSSIL_RAW.map((f,i)=>({i,id:'fo'+i,n:f[0],p:f[1],e:f[2]}));
const FISH_PUN={'Celacanto':'Peguei um celacanto! Um fóssil vivo, e bem na chuva!','Tubarão-branco':'Peguei um tubarão-branco! Haja dentista!','Atum':'Peguei um atum! Esse não veio em lata!','Carpa koi':'Peguei uma carpa koi! Que koisa linda!','Truta dourada':'Peguei uma truta dourada! Brilha feito tesouro!','Peixe-barbante':'Peguei um peixe-barbante! Esse deu linha!','Carpa':'Peguei uma carpa! E sem escarpa!','Girino':'Peguei um girino! Daqui a pouco ele pula fora dessa fase!'};

const FLOWER_SP=[['tulip','Tulipa','🌷'],['rose','Rosa','🌹'],['cosmos','Cosmos','🌸'],['pansy','Amor-perfeito','🌼'],['lily','Lírio','💮'],['mum','Crisântemo','🏵️']];
const FCOL={red:'#e2474b',white:'#f7f4ee',yellow:'#f5cf3b',pink:'#f39bc0',orange:'#f39039',purple:'#9a6bd1',black:'#3a2f3d',blue:'#5a8fe0'};
const FCOL_PRICE={red:40,white:40,yellow:40,pink:80,orange:80,purple:140,black:220,blue:420};
const COR_N={red:'vermelha',white:'branca',yellow:'amarela',pink:'rosa',orange:'laranja',purple:'roxa',black:'preta',blue:'azul'};
const HYB={'red|white':'pink','red|yellow':'orange','white|white':'purple','red|red':'black','orange|purple':'blue','purple|purple':'blue','pink|yellow':'orange','orange|orange':'red','black|black':'black','pink|pink':'purple'};
const FRUITS=[['apple','Maçã','🍎'],['cherry','Cereja','🍒'],['pear','Pera','🍐'],['peach','Pêssego','🍑'],['orange','Laranja','🍊']];
const SHELLS=[['sanddollar','Bolacha-da-praia',120,'#f3e3c3',12],['cowrie','Búzio',60,'#f0d2b8',12],['conch','Concha-rainha',700,'#f5b6a6',2],['coral','Coral',500,'#ef7b7b',3],['giantclam','Marisco gigante',600,'#cbd7e8',2],['seasnail','Caracol-do-mar',180,'#c9a27a',8],['venus','Concha-pente',300,'#e8d6f3',4]];
const FURN_RAW=[
['chair','Cadeira de madeira','🪑',1200],['bed','Cama macia','🛏️',4800],['sofa','Sofá fofinho','🛋️',5200],['lamp','Luminária de mesa','💡',1800],['tv','TV antiga','📺',6200],
['radio','Radinho','📻',2800],['plant','Vaso de planta','🪴',1500],['books','Estante de livros','📚',3600],['clock','Relógio de pêndulo','🕰️',4200],['piano','Piano','🎹',9800],
['guitar','Violão','🎸',4400],['drums','Bateria','🥁',7600],['globe','Globo terrestre','🌍',2600],['teddy','Ursinho de pelúcia','🧸',1600],['mirror','Espelho de pé','🪞',3000],
['tub','Banheira antiga','🛁',6800],['toilet','Vaso sanitário','🚽',2200],['desk','Mesa com computador','🖥️',7200],['telescope','Telescópio','🔭',5400],['vase','Vaso antigo','🏺',3800],
['candle','Velas','🕯️',900],['robot','Robô de brinquedo','🤖',3300],['console','Videogame','🎮',5800],['camera','Câmera antiga','📷',2900],['microscope','Microscópio','🔬',4100],
['frame','Porta-retrato','🖼️',1400],['chess','Xadrez','♟️',2000],['dice','Jogo de tabuleiro','🎲',1100],['cactus','Cacto no vaso','🌵',1300],['phone','Telefone de disco','☎️',1700],
['hourglass','Ampulheta','⏳',2300],['umbrella','Guarda-sol','⛱️',3400],['tent','Barraca de acampar','⛺',8800],['bell','Sino de latão','🔔',2500],['trophy','Troféu','🏆',30000],
['crown','Coroa real','👑',300000]];
const SEASONAL_FURN=[['pumpkin','Abóbora iluminada','🎃',1800,'10'],['snowman','Boneco de neve','⛄',2600,'12-2'],['xmastree','Árvore enfeitada','🎄',5000,'12'],['balloon','Balões','🎈',1500,'all'],['cake','Bolo de aniversário','🎂',2400,'all'],['garland','Guirlanda assustadora','👻',2200,'10'],['turkey','Travessa de peru','🦃',3000,'11'],['stocking','Meia de Natal','🧦',1600,'12'],['guirlandaneve','Guirlanda de neve','❄️',2200,'12-2'],['lanternaflor','Lanterna florida','🏮',2400,'3-5'],['bamboomat','Esteira de bambu','🎋',1800,'3-6'],['beachumb','Barraca de praia','🏖️',2800,'6-8'],['moonlamp','Luminária da lua cheia','🌕',2400,'9-11'],['frostfire','Escultura de gelo e fogo','🧊',3200,'12-2'],['surfboard','Prancha de surfe','🏄',3400,'6-8'],['heartarch','Arco do amor','💘',2800,'2'],['kite','Pipa','🪁',2600,'7'],['cloverwreath','Guirlanda de trevos','🍀',2000,'3'],['eggbasket','Cesta de ovos pintados','🧺',2200,'4'],['maypole','Mastro de fitas','🎀',2400,'5'],['snowcandle','Vela de neve','🕯️',1800,'1'],['rosebouquet','Buquê de rosas','💐',1700,'2'],['paperfan','Leque de papel','🪭',2200,'7-8'],['harvgarland','Guirlanda da colheita','🍂',2000,'9-11'],['sled','Trenó','🛷',2800,'12-2']];
const CRAFT_FURN=[['logstool','Banquinho de tronco','🪵'],['stonestool','Banquinho de pedra','🪨'],['campfire','Fogueira','🔥'],['birdbath','Banheira de passarinho','⛲'],['basket','Cesto trançado','🧺'],
['shelllamp','Luminária de concha','🐚'],['lantern','Lanterna de papel','🏮'],['claypot','Vaso de barro','🏺'],['bench','Banco de jardim','🪑'],['starlamp','Luminária de estrela','🌟'],
['mushlamp','Luminária de cogumelo','🍄'],['wreath','Guirlanda de bolotas','🌰'],['tidesign','Placa da maré','🌊'],['flag','Bandeira da ilha','🚩'],['photo','Foto de vizinho','🖼️'],['flowerarch','Arco de flores','🌸'],
['phono','Vitrola','🎶'],['blossomlamp','Luminária de pétalas','💮'],['mapleumb','Sombrinha de folhas','☂️'],['leafpile','Monte de folhas','🍂'],['frostlamp','Luminária de gelo','💠'],['icechair','Cadeira de gelo','🧊'],
['flakewreath','Guirlanda de flocos','❄️'],['sunfountain','Fonte de conchas','⛲'],['sunbench','Banco de conchas','🏖️'],['sandcastle','Castelo de areia','🏰'],
['windchime','Sino dos ventos','🎐'],
['well','Poço dos desejos','💧'],
['birdhouse','Casinha de passarinho','🪹'],
['scarecrow','Espantalho','🌾']];
const WALLS=[['wcream','Parede creme','#fbefd5','#f3e2bf','plain',1200],['wmint','Parede listrada verde','#d8f1e0','#bfe6cc','stripe',1800],['wrose','Parede de bolinhas rosa','#fbe0e6','#f3bfcc','dots',1800],
['wsky','Parede céu','#d6ecfa','#b7dcf3','stripe',1600],['wlog','Parede de troncos','#c48a55','#a86f3f','wood',2400],['wnight','Parede estrelada','#2b2f62','#ffe9a8','dots',3200],['wbrick','Parede de tijolos','#c86a4f','#a6503a','brick',2200],
['wblossom','Parede florida','#fde6ee','#f5a9c4','dots',2000,1],['wmaple','Parede de folhas','#f3d7b0','#d9773a','stripe',2000,1]];
const FLOORS=[['fwood','Piso de madeira','#d9a66b','#c58e55','wood',1200],['fgrass','Piso de grama','#8cc66a','#79b45b','plain',1600],['ftile','Piso xadrez','#f4efe4','#d9cfbd','check',2000],
['fblue','Piso oceano','#7cc6e8','#5fb4dc','plain',1800],['fcarpet','Carpete vinho','#c9566a','#b0485b','plain',2200],['fsand','Piso de areia','#f1dfa6','#e5cf8c','check',1400],['fpetal','Tapete de pétalas','#fbd3e0','#f7b2c8','dots',1800,1]];

const IT={};
function def(id,o){IT[id]=Object.assign({id,s:1,c:'misc'},o)}
FISH.forEach(f=>def(f.id,{n:f.n,e:f.e,p:f.p,c:'fish'}));
BUGS.forEach(b=>def(b.id,{n:b.n,e:b.e,p:b.p,c:'bug'}));
FOSSILS.forEach(f=>def(f.id,{n:f.n,e:f.e,p:f.p,c:'fossil'}));
def('fossilU',{n:'Fóssil',e:'🦴',p:100,c:'fossilU',s:1,desc:'Ninguém sabe o que é. Leve ao museu para identificar.'});
[['branch','Graveto','🥢',5],['wood','Madeira','🪵',60],['softwood','Madeira macia','🪵',60,'#e9c48f'],['hardwood','Madeira dura','🪵',60,'#6e3f22'],['stone','Pedra','🪨',75],
 ['clay','Argila','🟫',100],['iron','Pepita de ferro','🔩',375],['gold','Pepita de ouro','🪙',10000],['weeds','Punhado de mato','🌱',10],['acorn','Bolota','🌰',200],['mush','Cogumelo','🍄',200],
 ['petal','Pétala','🌸',200],['maple','Folha de outono','🍁',200],['flake','Floco de neve','❄️',200],['sunshell','Concha-do-sol','🐚',250,'#ffc94a']]
 .forEach(([id,n,e,p,col])=>def(id,{n,e,p,c:'mat',s:30,col}));
def('clam',{n:'Vôngole',e:'🦪',p:100,c:'mat',s:10});
def('star',{n:'Pedaço de estrela',e:'⭐',p:500,c:'mat',s:10});
def('firefly',{n:'Vaga-lume',e:'✨',p:200,c:'mat',s:10,desc:'Tem um brilho suave. Pegue com a rede em noites de céu limpo.'});
def('bait',{n:'Isca',e:'🪱',p:200,c:'bait',s:10,desc:'Jogue na água para atrair um peixe.'});
def('med',{n:'Remédio',e:'💊',p:100,c:'med',s:10,desc:'Alivia picadas.'});
def('grill',{n:'Peixe grelhado',e:'🍢',p:0,c:'misc',desc:'Saiu agora da fogueira. Vale mais que peixe cru.'});
def('candy',{n:'Doce',e:'🍬',p:30,c:'candy',s:10});
def('choco',{n:'Chocolate de coração',e:'🍫',p:120,c:'candy',s:10,desc:'Presente do Dia do Coração. Coma ou guarde de lembrança.'});
def('sunroot',{n:'Batatas-do-sol',e:'🥔',p:0,c:'sunroot',s:100,desc:'Venda na loja do Bento antes do próximo domingo, ou elas estragam.'});
def('rotten',{n:'Batatas-do-sol estragadas',e:'🥔',p:0,c:'junk',s:100,col:'#6b5a3a'});
def('boot',{n:'Bota velha',e:'👢',p:10,c:'junk'});def('tin',{n:'Lata vazia',e:'🥫',p:10,c:'junk'});def('tire',{n:'Pneu velho',e:'⭕',p:10,c:'junk'});
def('bottle',{n:'Garrafa com mensagem',e:'🍾',p:0,c:'bottle',desc:'Tem um bilhete enrolado dentro.'});
def('present',{n:'Presente',e:'🎁',p:0,c:'present',desc:'Abra para ver o que tem dentro!'});
def('ticket',{n:'Passagem de passeio',e:'🎫',p:300,c:'ticket',s:10,desc:'Mostre no píer para visitar uma ilha misteriosa.'});
def('sapling',{n:'Muda de árvore',e:'🌱',p:160,c:'sapling',s:10,col:'#3f8a3b',desc:'Plante na grama livre.'});
FRUITS.forEach(([id,n,e])=>def(id,{n,e,p:100,c:'fruit',s:10}));
def('coconut',{n:'Coco',e:'🥥',p:250,c:'fruit',s:10});
SHELLS.forEach(([id,n,p,col])=>def(id,{n,e:'🐚',p,c:'shell',s:10,col}));
FLOWER_SP.forEach(([sp,n,e])=>{Object.keys(FCOL).forEach(c=>def(`fw_${sp}_${c}`,{n:`${n} ${COR_N[c]}`,e,p:FCOL_PRICE[c],c:'flower',s:10,col:FCOL[c],sp,fc:c}));
  ['red','white','yellow'].forEach(c=>def(`sd_${sp}_${c}`,{n:`Sementes de ${n.toLowerCase()} ${COR_N[c]}`,e:'🌾',p:60,c:'seed',s:10,col:FCOL[c],sp,fc:c}))});
const TOOLS={net:'🥅',rod:'🎣',axe:'🪓',shovel:'⛏️',can:'🪣',sling:'🏹',bike:'🚲'};
[['t_net0','Rede frágil','net',10,100],['t_net1','Rede','net',30,400],['t_rod0','Vara de pesca frágil','rod',10,100],['t_rod1','Vara de pesca','rod',30,400],['t_rod2','Vara de pesca dourada','rod',60,2500],
 ['t_axe0','Machado frágil','axe',40,200],['t_axe1','Machado','axe',100,625],['t_sho0','Pá frágil','shovel',40,200],['t_sho1','Pá','shovel',100,625],
 ['t_can0','Regador frágil','can',20,100],['t_can1','Regador','can',60,400],['t_sli','Estilingue','sling',20,225],
 ['t_bike','Bicicleta de passeio','bike',300,2500],['t_bike_stunt','Bicicleta de manobra','bike',500,6000]]
 .forEach(([id,n,tool,dur,p])=>def(id,{n,e:TOOLS[tool],p,c:'tool',tool,dur}));
def('bike_frame',{n:'Quadro de bicicleta',e:'🚲',p:600,c:'mat',s:5,desc:'Um quadro leve para montar uma bicicleta.'});
def('bike_wheel',{n:'Roda de bicicleta',e:'⚙️',p:300,c:'mat',s:10,desc:'Pneu de borracha e aro de aço.'});
def('lure_gold',{n:'Isca dourada',e:'🪝',p:900,c:'mat',s:5,desc:'Uma isca brilhante. Com ela no bolso, peixes gigantes mordem mais.'});
def('bike_bell',{n:'Buzina de bicicleta',e:'🔔',p:350,c:'mat',s:5,desc:'Com ela no bolso, a bicicleta anda 12% mais rápido. Trim, trim!'});
FURN_RAW.forEach(([id,n,e,b])=>def('fu_'+id,{n,e,p:Math.round(b/4),buy:b,c:'furn'}));
SEASONAL_FURN.forEach(([id,n,e,b,ms])=>def('fu_'+id,{n,e,p:Math.round(b/4),buy:b,c:'furn',ms:parseRanges(ms)}));
CRAFT_FURN.forEach(([id,n,e])=>def('fu_'+id,{n,e,p:300,c:'furn'}));
// Tidewater Tunes: Piper's Saturday-night songs [id,name,scaleIdx(SCALES),rootMidi,bpm,seed]; a record of each plays on a record player at home
const SONGS=[['dawn','Amanhecer na Praia',0,60,96,101],['kelp','Valsa das Algas',2,57,84,202],['lantern','Rua das Lanternas',3,62,104,303],['tide','Maré Baixa',1,55,112,404],
 ['heron','Garça em Um Pé Só',0,64,72,505],['sunroot','Domingo de Batata',2,60,120,606],['puddle','Pula-poça',0,67,132,707],['rain','Chuva no Telhado',1,57,68,808],
 ['star','Serenata das Estrelas',2,62,76,909],['glass','Balanço do Mar',3,59,100,1010],['tug','Dança do Rebocador',0,55,116,1111],['mud','Mangue à Meia-noite',1,52,80,1212]];
const SONG_BY={};SONGS.forEach(g=>{SONG_BY[g[0]]=g;def('rec_'+g[0],{n:'Disco: '+g[1],e:'💿',p:250,c:'furn',rec:g[0]})});def('fu_bloom',{n:'Troféu da ilha florida',e:'🏵️',p:0,c:'furn'});
[['hallfish','Estátua da sala dos peixes','🐋'],['hallbug','Estátua da sala dos insetos','🦋'],['hallfossil','Estátua da sala dos fósseis','🦕'],['goldquill','Troféu da pena dourada','🪶']].forEach(([id,n,e])=>def('fu_'+id,{n,e,p:0,c:'furn',desc:'Uma homenagem do Dr. Pena, do museu.'}));def('flowers',{n:'Qualquer flor',e:'💐'});
[['f','🎣','de pesca'],['b','🦋','de insetos']].forEach(([k,ic,ev])=>['Bronze','Prata','Ouro'].forEach((m,i)=>def(`fu_dt${k}${i+1}`,{n:`Troféu ${ev}, ${m.toLowerCase()} ${ic}`,e:['🥉','🥈','🥇'][i],p:[500,1200,3000][i],c:'furn'})));
WALLS.forEach(([id,n,a,b,pat,pr])=>def('wl_'+id,{n,e:'🧱',p:Math.round(pr/4),buy:pr,c:'wall',a,b,pat,col:a}));
FLOORS.forEach(([id,n,a,b,pat,pr])=>def('fl_'+id,{n,e:'🟫',p:Math.round(pr/4),buy:pr,c:'floor',a,b,pat,col:a}));
// Threadbare Tailors: Wren's clothing rack [id,name,emoji,price,slot,color,months,shape]; 5 wear slots drawn procedurally by drawPerson
const CLOTH_RAW=[['capred','Boné vermelho','🧢',580,'hat','#d9534f','all','cap'],['capdenim','Boné jeans','🧢',620,'hat','#4a74b8','all','cap'],['beanie','Gorro vinho','🧶',720,'hat','#7b5ea7','12-2','beanie'],
 ['beaniemint','Gorro verde de tricô','🧶',720,'hat','#5fbf9a','11-2','beanie'],['sunhat','Chapéu de palha','👒',980,'hat','#e8c66a','6-8','sunhat'],['crown','Coroa de flores','🌸',1200,'hat','#f5a9c4','3-5','crown'],
 ['daisycrown','Coroa de margaridas','🌼',1100,'hat','#fff6d6','4-6','crown'],['teewhite','Camiseta branca','👕',490,'top','#f4f1ea','all','tee'],['teesun','Camiseta amarela','👕',520,'top','#f6c445','all','tee'],
 ['teecoral','Camiseta coral','👕',520,'top','#ef7b7b','5-9','tee'],['hoodgray','Moletom nuvem','🧥',1400,'top','#9aa3ad','all','hoodie'],['hoodpine','Moletom verde','🧥',1400,'top','#3f7a5a','9-3','hoodie'],
 ['rainy','Capa de chuva amarela','🧥',1600,'top','#f2c230','all','raincoat'],['rainblue','Capa de chuva azul','🧥',1600,'top','#3d8fd1','3-6','raincoat'],['shortkhaki','Bermuda cáqui','🩳',640,'bot','#c8a86e','all','shorts'],
 ['shortsea','Bermuda verde-água','🩳',640,'bot','#6cc4b8','5-9','shorts'],['skirtrose','Saia rosa','👗',880,'bot','#e07fa0','all','skirt'],['skirtplum','Saia ameixa','👗',880,'bot','#7a4c8c','9-12','skirt'],
 ['overalls','Macacão jeans','👖',1500,'bot','#4f6fa8','all','overalls'],['jeans','Calça jeans','👖',1100,'bot','#3b5a8a','all','pants'],['pantschestnut','Calça marrom','👖',1050,'bot','#6b4a2e','all','pants'],['bootbrown','Botas de trilha','🥾',1200,'shoe','#7a4f2e','all','boots'],
 ['bootrain','Galochas','🥾',1000,'shoe','#e2b52a','all','boots'],['sandal','Sandálias de praia','🩴',450,'shoe','#d9a66b','5-9','sandals'],['sneakred','Tênis vermelho','👟',900,'shoe','#d24b4b','all','sneaker'],['sneakblack','Tênis preto','👟',900,'shoe','#2b2b30','all','sneaker'],
 ['glassround','Óculos redondos','👓',760,'acc','#202027','all','glasses'],['shades','Óculos escuros','🕶️',840,'acc','#1e1e24','6-8','shades'],['scarfred','Cachecol vermelho','🧣',900,'acc','#c0392b','12-2','scarf'],
 ['scarfmoss','Cachecol verde','🧣',900,'acc','#6b8e3e','10-3','scarf'],['packorange','Mochila de aventura','🎒',1800,'acc','#e8843a','all','backpack'],['packblue','Mochila da escola','🎒',1800,'acc','#4a7fd0','all','backpack'],['capjack','Boné de abóbora','🎃',780,'hat','#e8813a','10','cap'],['hoodrust','Moletom da colheita','🧥',1400,'top','#a8552a','10-11','hoodie'],['beaniesnow','Gorro de neve','🧶',720,'hat','#dfeefc','12-2','beanie'],['scarffrost','Cachecol de gelo','🧣',900,'acc','#a8d8e8','12-2','scarf'],['rainpink','Capa de chuva florida','🧥',1600,'top','#f2a7c3','3-5','raincoat'],['hatsun','Chapéu do sol','👒',950,'hat','#ffd25e','6-8','sunhat'],['crownwheat','Coroa de trigo','🌾',1300,'hat','#d9a441','9-11','crown'],['bootfrost','Botas de gelo','🥾',1350,'shoe','#a8d8e8','12-2','boots'],['teetide','Camiseta tie-dye maré','👕',560,'top','#4fb6c9','6-8','tee'],['bootbloom','Botas floridas','🥾',1350,'shoe','#f2a7c3','3-5','boots'],['bootmaple','Botas de outono','🥾',1350,'shoe','#a8552a','9-11','boots'],['teekite','Camiseta tie-dye pipa','👕',560,'top','#f2a7c3','7-8','tee'],['capclover','Boné de trevo','🍀',650,'hat','#3f9e4d','3','cap'],['capegg','Boné casca de ovo','🥚',690,'hat','#f2c9a0','4-5','cap'],['skirtlove','Saia do amor','💗',920,'bot','#e0668a','2','skirt'],['teepump','Camiseta de abóbora','👕',560,'top','#e07b39','10','tee'],['teelove','Camiseta do amor','💗',620,'top','#e0668a','2','tee'],
 ['tophat','Cartola','🎩',2400,'hat','#2b2b33','all','tophat'],
 ['goggles','Óculos de esqui','🥽',1850,'hat','#3f7fc4','12-3','goggles'],['safarivest','Colete de safári','🦺',2100,'top','#a89b6c','4-10','safarivest'],
 ['bellbottom','Calça boca de sino','👖',1450,'bot','#3b4a6b','all','bellbottom'],['slipon','Tênis de lona','👟',980,'shoe','#d9d2c4','4-9','slipon'],['turtle','Blusa de gola alta','👚',1500,'top','#8c5a8e','10-3','turtle'],
 ['denimjack','Jaqueta jeans','🧥',1650,'top','#4a74b8','all','jacket'],['gloves','Luvas de trilha','🧤',700,'acc','#7a4f2e','11-2','gloves'],
 ['capnews','Boina de jornaleiro','🧢',860,'hat','#8a6f4d','all','flatcap'],['swstripe','Suéter listrado','🧶',940,'top','#c65b3f','9-3','sweater'],
 ['cargokhaki','Calça cargo','🩳',1050,'bot','#8a7f5c','all','cargo'],['sneakhigh','Tênis cano alto','👟',1180,'shoe','#3f6fb5','all','hightop'],
 ['puffervest','Colete acolchoado','🦺',1780,'top','#5a7fd0','9-3','vest'],['skirtdenim','Saia jeans','👗',990,'bot','#4f6fa8','all','denimskirt'],
 ['chelsea','Botas de couro','🥾',1250,'shoe','#3a2e26','all','chelsea'],['headband','Faixa de cabelo','🎀',560,'hat','#d95f8e','all','headband'],
['headphones','DJ headphones','🎧',980,'hat','#3b3f4a','all','headphones'],['flannel','Camisa xadrez','👕',720,'top','#b5463a','9-3','flannel'],['flannelblue','Camisa xadrez azul','👕',760,'top','#3d7ab8','all','flannel'],
['rippedjeans','Jeans rasgado','👖',890,'bot','#4a6fa8','all','ripped'],['loafers','Mocassim social','🥿',760,'shoe','#5c3f2a','all','loafer'],['buckethat','Chapéu de pescador','🎣',980,'hat','#7a8e5a','4-9','bucket'],['cardigan','Cardigã de lã','🧶',1450,'top','#e8dcc8','10-4','cardigan'],['corduroy','Calça de veludo','🩳',1150,'bot','#9e5b3f','all','corduroy'],['moccasin','Mocassim de couro','🥿',1050,'shoe','#a67c4f','all','moccasin'],['cowboy','Chapéu de vaqueiro','🤠',1320,'hat','#8a6f4d','all','cowboy'],['varsity','Jaqueta de time','🧥',1720,'top','#3b5a8a','9-3','varsity'],['denimcut','Short jeans','🩳',980,'bot','#4f6fa8','5-9','denimcut'],['hikers','Botas de montanha','🥾',1420,'shoe','#6b4a2e','all','hiker'],
['beret','Boina cereja','🎨',880,'hat','#b5463a','all','beret'],
['trackjack','Jaqueta esportiva','🎽',1150,'top','#3d8fd1','all','trackjack'],
['trousers','Calça azul-marinho','👖',1250,'bot','#4a4f5a','all','trousers'],
['flats','Sapatilhas rosa','🩰',820,'shoe','#e07fa0','all','flats'],
['capgrad','Chapéu de formatura','🎓',1280,'hat','#3a3f4a','all','mortarboard'],
['windbreak','Corta-vento laranja','🧥',1520,'top','#e8873a','4-10','windbreaker'],
['plaidpants','Calça xadrez verde','🩳',1080,'bot','#3d6b4f','10-3','plaid'],
['maryjanes','Sapatos de boneca','🥿',990,'shoe','#c04b5a','all','maryjane'],
['antlers','Chifres de rena','🦌',840,'hat','#a67c4f','12-1','antlers'],
['kimono','Quimono pôr do sol','👘',1650,'top','#e07fa0','all','kimono'],
['maxiskirt','Saia longa verde','👗',1350,'bot','#7ac8a0','3-10','maxiskirt'],
['skates','Patins de gelo','⛸️',1320,'shoe','#7ab8d9','12-2','skates'],
['ushanka','Gorro de pelo','❄️',1180,'hat','#8a7f95','10-3','ushanka'],
['karategi','Roupa de caratê','🥋',1450,'top','#f4efe4','all','karategi'],
['joggers','Calça de moletom','🏃',1150,'bot','#5a6e85','all','joggers'],
['desertboot','Botas do deserto','🥾',1280,'shoe','#b08954','all','desertboot'],
['fez','Fez vermelho','🧿',980,'hat','#b5463a','all','fez'],
['poncho','Poncho','🦙',1580,'top','#c98f3f','all','poncho'],
['chinos','Calça bege','👖',1150,'bot','#9a938a','all','chinos'],
['brogue','Sapato social','👞',1150,'shoe','#7a3b2e','all','brogue']];
CLOTH_RAW.forEach(([id,n,e,b,slot,col,ms,shape])=>def('cl_'+id,{n,e,p:Math.round(b/4),buy:b,c:'cloth',slot,col,shape,ms:parseRanges(ms)}));
const WEAR_SLOTS=['hat','top','bot','shoe','acc'],SLOT_NAME={hat:'Chapéu',top:'Parte de cima',bot:'Parte de baixo',shoe:'Calçado',acc:'Acessório'},CLOSET_MAX=120;
// neighbors compliment outfits that match their personality's favorite shapes
const CL_STYLE={lazy:'hoodie beanie shorts sandals pants',peppy:'crown skirt sunhat shades tee',cranky:'cap boots overalls scarf',snooty:'sunhat glasses skirt scarf',
  normal:'tee crown raincoat backpack sneaker',jock:'cap tee shorts sneaker backpack',smug:'glasses shades scarf pants hoodie',sisterly:'hoodie boots shades cap overalls'};
const SHOP_WALLS=WALLS.filter(w=>!w[6]),SHOP_FLOORS=FLOORS.filter(f=>!f[6]);   // seasonal DIY patterns are never sold
// Bramble's Catalog: every furniture/wall/floor ever held; themed series (built from FURN_RAW ids, missing ids skipped) pay Tide Points once
const CATC={furn:1,wall:1,floor:1,cloth:1},CAT_SET_PTS=1000,CAT_MAXORD=5;
const FURN_SETS=[['music','Sala de música','🎵',['piano','guitar','drums','radio']],['bedroom','Quarto aconchegante','🛏️',['bed','lamp','teddy','clock']],
 ['study','Escritório','📚',['desk','books','globe','microscope','telescope']],['games','Noite de jogos','🎲',['chess','dice','console','robot']],
 ['bath','Hora do banho','🛁',['tub','toilet','candle','mirror']],['retro','Cantinho antigo','📺',['tv','phone','camera','hourglass']],
 ['camp','Ar livre','⛺',['tent','umbrella','cactus','bell']],['parlor','Sala de visitas','🛋️',['sofa','chair','frame','vase','plant']]]
 .map(([id,n,e,L])=>({id,n,e,ids:L.map(x=>'fu_'+x).filter(x=>IT[x])})).filter(s=>s.ids.length);
const CAT_SET_OF={};for(const s of FURN_SETS)for(const x of s.ids)(CAT_SET_OF[x]=CAT_SET_OF[x]||[]).push(s);
const NO_ORDER=new Set([...CRAFT_FURN.map(f=>'fu_'+f[0]),'fu_photo','fu_tidesign',...WALLS.filter(w=>w[6]).map(w=>'wl_'+w[0]),...FLOORS.filter(f=>f[6]).map(f=>'fl_'+f[0])]);
function isOrderable(id){const it=IT[id];return !!it&&!!CATC[it.c]&&it.p>0&&!it.ms&&!it.rec&&!it.ev&&!NO_ORDER.has(id)&&!/^fu_dt/.test(id)}
const catPrice=id=>IT[id].buy||IT[id].p*4;
let CAT_L=null;const catList=c=>{if(!CAT_L){CAT_L={furn:[],wall:[],floor:[],cloth:[]};for(const k in IT){const x=IT[k];if(CATC[x.c])CAT_L[x.c].push(k)}}return CAT_L[c]};
// neighbor home styles by personality: furniture pools reuse existing items (validated against IT below)
const VSTYLE={lazy:{wall:'wl_wlog',floor:'fl_fgrass',pool:'bed sofa tv console teddy plant logstool campfire basket mushlamp'},
  peppy:{wall:'wl_wrose',floor:'fl_fcarpet',pool:'mirror teddy radio camera dice frame starlamp flowerarch lamp'},
  cranky:{wall:'wl_wbrick',floor:'fl_fwood',pool:'chair clock books radio phone chess candle hourglass desk'},
  snooty:{wall:'wl_wnight',floor:'fl_ftile',pool:'piano mirror vase clock frame candle shelllamp bell books'},
  normal:{wall:'wl_wcream',floor:'fl_fwood',pool:'chair bed plant books lamp clock frame basket claypot birdbath'},
  jock:{wall:'wl_wsky',floor:'fl_fblue',pool:'drums guitar tent umbrella radio stonestool flag lamp console'},
  smug:{wall:'wl_wmint',floor:'fl_ftile',pool:'telescope microscope globe desk camera chess piano lantern hourglass'},
  sisterly:{wall:'wl_wbrick',floor:'fl_fsand',pool:'guitar robot console tv cactus campfire lantern dice radio wreath'}};
for(const k in VSTYLE){const s=VSTYLE[k];s.pool=s.pool.split(' ').map(i=>'fu_'+i).filter(i=>IT[i]);if(!IT[s.wall])s.wall='wl_wcream';if(!IT[s.floor])s.floor='fl_fwood'}
const CAT_NAME={fish:'Peixe',bug:'Inseto',fossil:'Fóssil',fossilU:'Fóssil',mat:'Material',fruit:'Fruta',shell:'Concha',flower:'Flor',seed:'Sementes',tool:'Ferramenta',furn:'Móvel',wall:'Papel de parede',floor:'Piso',cloth:'Roupa',sunroot:'Batatas-do-sol',junk:'Lixo',bait:'Isca',med:'Remédio',candy:'Doce',bottle:'Garrafa',present:'Presente',ticket:'Passagem',sapling:'Muda de árvore',misc:'Item'};

// DIY recipes. m = materials. `flowers` = any flowers
const RECIPES={
 r_net0:{out:'t_net0',m:{branch:5},start:1},r_rod0:{out:'t_rod0',m:{branch:5},start:1},r_axe0:{out:'t_axe0',m:{branch:5,stone:1},start:1},
 r_can0:{out:'t_can0',m:{softwood:5},start:1},r_campfire:{out:'fu_campfire',m:{branch:3},start:1},
 r_sho0:{out:'t_sho0',m:{hardwood:5}},r_sli:{out:'t_sli',m:{wood:5}},r_bait:{out:'bait',m:{clam:1}},r_med:{out:'med',m:{weeds:5}},
 r_net1:{out:'t_net1',m:{t_net0:1,iron:1},pg:1},r_rod1:{out:'t_rod1',m:{t_rod0:1,iron:1},pg:1},r_axe1:{out:'t_axe1',m:{t_axe0:1,wood:3,iron:1},pg:1},
 r_sho1:{out:'t_sho1',m:{t_sho0:1,iron:1},pg:1},r_can1:{out:'t_can1',m:{t_can0:1,iron:1},pg:1},
 r_logstool:{out:'fu_logstool',m:{wood:4}},r_stonestool:{out:'fu_stonestool',m:{stone:3}},r_birdbath:{out:'fu_birdbath',m:{stone:6,clay:2}},
 r_basket:{out:'fu_basket',m:{softwood:3,weeds:4}},r_shelllamp:{out:'fu_shelllamp',m:{cowrie:3,wood:2}},r_lantern:{out:'fu_lantern',m:{iron:2,clay:1,softwood:2}},
 r_claypot:{out:'fu_claypot',m:{clay:4}},r_bench:{out:'fu_bench',m:{iron:4,hardwood:3}},r_starlamp:{out:'fu_starlamp',m:{star:5,iron:1}},
 r_mushlamp:{out:'fu_mushlamp',m:{mush:3,clay:1}},r_wreath:{out:'fu_wreath',m:{acorn:6,branch:2}},r_chair:{out:'fu_chair',m:{wood:4}},
 r_frame:{out:'fu_frame',m:{softwood:2,hardwood:1}},r_flag:{out:'fu_flag',m:{wood:2,weeds:3}},r_flowerarch:{out:'fu_flowerarch',m:{wood:4,flowers:3}},r_phono:{out:'fu_phono',m:{iron:2,hardwood:3}},
 r_bike_frame:{out:'bike_frame',m:{iron:2,hardwood:1}},r_bike_wheel:{out:'bike_wheel',m:{iron:1,clay:1}},
 r_bike:{out:'t_bike',m:{bike_frame:1,bike_wheel:2}},r_bike_stunt:{out:'t_bike_stunt',m:{t_bike:1,gold:2,star:2}},
 r_lure:{out:'lure_gold',m:{iron:1,cowrie:2,gold:1}},
 r_rod2:{out:'t_rod2',m:{t_rod1:1,lure_gold:1,gold:2}},r_bike_bell:{out:'bike_bell',m:{iron:1,gold:1}},
 r_blossomlamp:{out:'fu_blossomlamp',m:{petal:5,wood:2},ss:'petal'},r_petalrug:{out:'fl_fpetal',m:{petal:6},ss:'petal'},r_blossomwall:{out:'wl_wblossom',m:{petal:6,softwood:2},ss:'petal'},
 r_mapleumb:{out:'fu_mapleumb',m:{maple:5,branch:3},ss:'maple'},r_leafpile:{out:'fu_leafpile',m:{maple:6},ss:'maple'},r_maplewall:{out:'wl_wmaple',m:{maple:6,hardwood:2},ss:'maple'},
 r_frostlamp:{out:'fu_frostlamp',m:{flake:5,iron:1},ss:'flake'},r_icechair:{out:'fu_icechair',m:{flake:6,wood:2},ss:'flake'},r_flakewreath:{out:'fu_flakewreath',m:{flake:6,branch:2},ss:'flake'},
 r_sunfountain:{out:'fu_sunfountain',m:{sunshell:5,stone:4},ss:'sunshell'},r_sunbench:{out:'fu_sunbench',m:{sunshell:4,wood:4},ss:'sunshell'},r_sandcastle:{out:'fu_sandcastle',m:{sunshell:3,clay:3},ss:'sunshell'},
 r_windchime:{out:'fu_windchime',m:{sunshell:3,iron:1}},
 r_well:{out:'fu_well',m:{stone:8,wood:4,iron:1}},
 r_birdhouse:{out:'fu_birdhouse',m:{wood:3,branch:2,softwood:1}},
 r_scarecrow:{out:'fu_scarecrow',m:{weeds:8,wood:2,branch:2}}};
for(const k in RECIPES){RECIPES[k].id=k}
const SHOP_RECIPES=['r_bike_stunt','r_lure','r_sli','r_logstool','r_stonestool','r_birdbath','r_basket','r_shelllamp','r_lantern','r_claypot','r_bench','r_chair','r_frame','r_flag','r_med','r_bike_frame','r_bike_wheel','r_bike','r_bike_bell','r_phono','r_windchime','r_well','r_birdhouse','r_scarecrow'];
// Seasonal forage: [material, months (effMonth), badge, events line]. Petals/leaves/flakes drift by and are caught with the net; sunshells wash up on the beach
const FORAGE=[['petal','3-4','🌸','🌸 Tem pétalas voando! Pegue com a rede.'],['maple','10-11','🍂','🍁 Tem folhas caindo! Pegue com a rede.'],
 ['flake','12-2','❄️','❄️ Flocos de neve passam em dias de neve e de nuvem. Pegue com a rede!'],['sunshell','6-8','☀️','🐚 Apareceram conchas-do-sol na praia!']].map(([id,ms,b,ev])=>({id,mo:parseRanges(ms),ms,b,ev}));
const SS_RECIPES=Object.keys(RECIPES).filter(k=>RECIPES[k].ss);
const BOTTLE_RECIPES=['r_sli','r_logstool','r_stonestool','r_birdbath','r_basket','r_shelllamp','r_lantern','r_claypot','r_bench','r_starlamp','r_mushlamp','r_wreath','r_frame','r_flag','r_med','r_chair','r_bike_frame','r_bike_wheel','r_bike','r_bike_stunt','r_phono','r_windchime','r_well','r_birdhouse','r_scarecrow'];

// Neighbors (original characters)
const VPOOL=[
 {n:'Picles',e:'🐸',p:'lazy',cp:'ribbit',bd:[7,12],col:'#8fd17a',fav:'bug',pitch:.9},
 {n:'Jujuba',e:'🐰',p:'peppy',cp:'hoppity',bd:[3,21],col:'#f6b8d0',fav:'flower',pitch:1.55},
 {n:'Bronca',e:'🐻',p:'cranky',cp:'grumble',bd:[11,2],col:'#b07a4f',fav:'fish',pitch:.65},
 {n:'Marzipã',e:'🐱',p:'snooty',cp:'darling',bd:[5,8],col:'#f2c46a',fav:'furn',pitch:1.25},
 {n:'Pipoca',e:'🐧',p:'normal',cp:'chilly',bd:[1,15],col:'#9ec3e8',fav:'fish',pitch:1.2},
 {n:'Ferrugem',e:'🦊',p:'smug',cp:'indeed',bd:[10,27],col:'#e8894a',fav:'furn',pitch:.95},
 {n:'Trevo',e:'🐨',p:'normal',cp:'leafy',bd:[4,4],col:'#b9c2c9',fav:'flower',pitch:1.1},
 {n:'Trufa',e:'🐷',p:'sisterly',cp:'oinkay',bd:[8,19],col:'#f3a7a7',fav:'fruit',pitch:1.0},
 {n:'Cevada',e:'🐮',p:'lazy',cp:'moo-hoo',bd:[9,9],col:'#e9dfcf',fav:'fruit',pitch:.75},
 {n:'Noz',e:'🐿️',p:'peppy',cp:'nutty',bd:[12,3],col:'#c98a5a',fav:'fruit',pitch:1.6},
 {n:'Biscoito',e:'🐶',p:'jock',cp:'woofit',bd:[6,23],col:'#e4c08f',fav:'bug',pitch:.85},
 {n:'Mochi',e:'🐹',p:'normal',cp:'squeak',bd:[2,14],col:'#f6d39b',fav:'shell',pitch:1.45},
 {n:'Basílio',e:'🐭',p:'smug',cp:'cheddar',bd:[10,5],col:'#c9c2d6',fav:'fossil',pitch:1.3},
 {n:'Cocada',e:'🐵',p:'sisterly',cp:'ooh-ooh',bd:[5,30],col:'#a87a5a',fav:'shell',pitch:1.05},
 {n:'Veludo',e:'🦌',p:'snooty',cp:'ai, ai',bd:[11,20],col:'#d9a27a',fav:'flower',pitch:1.15},
 {n:'Trovão',e:'🦘',p:'jock',cp:'boing',bd:[8,2],col:'#d8a066',fav:'fish',pitch:.8}];
const LINES={
 lazy:['Eu ia fazer alguma coisa hoje, mas achei um pedaço de grama tão macio...','Será que inseto sonha? Acho que sonha com lanche. Igual a mim.','Já comeu {fruit} de cabeça para baixo? O gosto é igual. Eu testei.','Meu plano de hoje: soneca, lanche, outra soneca. Dia cheio, {cp}.','Você tem cara de quem sabe onde ficam os bons lanches, {name}.','Se um dia eu me mudar, vai ser para mais perto das árvores de {fruit}.'],
 peppy:['AI, {name}! Hoje vai ser o MELHOR dia de todos, {cp}!','Ensaiei minha dança na praia! Os caranguejos AMARAM!','Gostou da minha roupa? Combina com o céu desta estação!','Vamos fazer uma festa! Ou um piquenique! Ou uma festa-piquenique, {cp}!','Uma vez vi uma estrela cadente e pedi MAIS estrelas cadentes. Esperto, né?','Todo mundo em {island} é um amor, mas você é o amor dos amores!'],
 cranky:['Hunf. Essa juventude com redes chiques. No meu tempo, a gente pescava com a pata.','Não ligue para mim. Só estou curtindo a paz e o silêncio... que você interrompeu, {cp}.','Quer um conselho? Pesque à noite. Os grandes saem quando o sol se põe.','Bah, o tempo nesta ilha não se decide.','Não digo isso sempre, {name}, mas você é gente boa.','Café. Forte. Esse é o meu segredo, {cp}.'],
 snooty:['Ah, é você, {name}. Mudou alguma coisa... não? Hum.','Uma ilha de respeito precisa de flores, meu bem. Muitas. Em cores que combinam.','Só aceito móveis de bom gosto. Ou seja, o meu, {cp}.','A brisa do mar faz maravilhas para a pele.','Tem ido ao museu? Cultura é TÃO importante, {cp}.','Sua casa é... simpática. Falo com carinho.'],
 normal:['Que bom ver você, {name}! Assei um bolo agorinha. Não deu certo, mas eu tentei, {cp}!','Adoro como {island} fica quieta no fim do dia. Que paz.','Já plantou flores uma do lado da outra? Dizem que nascem cores novas!','Sempre dou um oi para a coruja do museu. Ela sabe tanta coisa curiosa!','Não é linda esta época do ano? Eu ficaria lá fora o dia todo, {cp}.','Se precisar de ajuda, pode contar comigo!'],
 jock:['Ei, {name}! Bora suar! Acabei de dar 200 voltas na praça, {cp}!','Sacudir árvore é um ótimo treino de braço. Tente! Só cuidado com as vespas.','Proteína! Fruta! Mais proteína! Esse é o café da manhã dos campeões!','Você está precisando correr um pouco! Aposto uma corrida até a praia, {cp}!','Pescar é quase levantar peso, se o peixe for grande.','Em {island}, todo dia é dia de treinar perna!'],
 smug:['Ah, {name}. Chegou na hora certa, como sempre, {cp}.','Ando escrevendo poemas sobre a maré. São de emocionar.','A gente se veste para a ilha que quer, não para a ilha que tem.','O segredo da pesca é paciência. E charme. Mais charme, {cp}.','A loja do Bento paga o dobro por um item a cada dia. Quem é esperto confere sempre.','Já sei. Você andou explorando de novo. Esplêndido.'],
 sisterly:['Ei, {name}! Alguém incomodando você? É só me falar, {cp}.','Não esqueça de comer alguma coisa hoje. Fruta conta. Mais ou menos.','Consertei meu telhado sozinho na semana passada. Foram duas tentativas e muita gritaria.','Se vir um ninho de vespas, corra. Ou use a rede com vontade!','Você está indo muito bem. Sério, {cp}.','Gosto de você. Não faz drama. Isso é raro por aqui.']};
const LINES_TIME={morning:['Bom dia, {name}! Peixe madrugador pega a... minhoca? É algo assim.','Bom dia! Dormiu bem?'],
 evening:['Já é noite? O tempo voa em {island}.','O pôr do sol de hoje estava lindo, {cp}.'],
 night:['Está tarde, {name}... *bocejo* ... descanse você também.','Psiu... as estrelas saíram. Viu alguma estrela cadente?'],
 rainbow:['Viu o arco-íris sobre {island}? Fiz um pedido para ele, {cp}!','Um arco-íris depois da chuva! Hoje é dia de sorte, {name}.'],
 rain:['Chuva, chuva! Hoje a água das flores é de graça.','Dizem que os peixes raros adoram chuva. Só estou comentando, {cp}.'],
 snow:['Brrr! Neve em {island}! Vamos fazer um boneco?','Adoro o silêncio da ilha quando neva.']};
// Seasonal neighbor chatter — season-aware small talk folded into the regular chat pool
const LINES_SEASON={spring:['Já pegou pétalas com a rede, {name}? Elas rendem as receitas mais bonitas!','A primavera em {island} é a melhor! Está tudo florido, {cp}.','Vi uma borboleta-pétala nas flores hoje cedo. Linda!'],summer:['Tempo de praia de novo! Estou aproveitando cada raio de sol, {name}.','Já achou conchas-do-sol na praia? As receitas de verão são as melhores!','Dizem que tem uma garoupa-do-sol por aí. Quem pegar a maior pode se gabar!'],fall:['As folhas estão caindo! Use a rede para pegar, {cp}!','Outono em {island}... as árvores estão lindas hoje.','Estou juntando folhas para as receitas de outono. E à noite tem mariposa-brasa!'],winter:['Brrr! Tempo perfeito para chocolate quente, {name}.','Já pegou flocos de neve com a rede? As receitas de inverno são um sonho!','É época de peixe-gelo! O melhor do mar no inverno, {cp}.']};
const PERS_NAME={lazy:'Preguiça',peppy:'Animação',cranky:'Resmungo',snooty:'Elegância',normal:'Gentileza',jock:'Esporte',smug:'Charme',sisterly:'Proteção'};

// Tide Points achievements
const ACH=[
 ['fish','Pescaria perfeita','Pegue peixes',[1,10,50,100,300]],['bugs','Inseto não me incomoda','Pegue insetos',[1,10,50,100,300]],
 ['donated','Amigo do museu','Doe ao museu',[1,10,30,60,90]],['weeds','Guerra ao mato','Arranque mato',[10,50,150,400]],
 ['shakes','Sacode!','Sacuda árvores',[5,25,75,200]],['crafts','Mão na massa','Fabrique itens',[1,10,40,100]],
 ['earned','Cofrinho cheio','Ganhe moedas vendendo',[5000,50000,250000,1000000]],['talks','Bom de papo','Converse com os vizinhos',[10,50,150,400]],
 ['fossils','Cavando fundo','Desenterre fósseis',[1,10,30,80]],['watered','Mão boa para planta','Regue flores',[10,50,150,400]],
 ['hybrids','Mistura de cores','Cultive flores híbridas',[1,5,20,50]],['shells','Catador de conchas','Junte conchas',[10,40,120,300]],
 ['balloons','Chuva de presentes','Estoure balões',[1,10,30,80]],['rocks','Quebra-pedra','Bata em pedras',[10,50,150,400]],
 ['days','De casa','Jogue em dias diferentes',[2,7,30,100]],['wishes','Cheio de desejos','Faça pedidos a estrelas cadentes',[1,10,40]],
 ['gifts','Vizinho generoso','Dê presentes',[1,10,40]],['sunProfit','Lucro de raiz','Lucre com batatas-do-sol',[1000,20000,200000]],
 ['tours','De ilha em ilha','Faça passeios misteriosos',[1,5,20]],['furnPlaced','Decorador','Coloque móveis em casa',[1,10,30]],
 ['requests','Uma mãozinha','Atenda pedidos dos vizinhos',[1,5,20,50]],['visits','Pode entrar','Visite os vizinhos em casa',[1,10,40]],['forage','Colheita da estação','Junte materiais da estação',[5,30,100,300]],['bloom','Ilha estrelada','Aumente a nota da ilha',[1,2,3,4,5]],['derby','Sempre na disputa','Termine disputas',[1,5,20]],['catalog','Colecionador','Registre itens novos',[10,40,80,120]],['gigs','Na primeira fila','Ouça os shows de sábado',[1,5,20,50]],['fireflies','Luz da noite','Pegue vaga-lumes',[1,10,50,150]],['trickortreat','Doces ou travessuras','Distribua doces na Noite do Susto',[1,5,10,15]],['spotlight','Estrela da estação','Doe o destaque do museu',[1,2,3,4]],['freshthreads','Moda da estação','Compre roupas da estação com a Nina',[1,3,6]],['stung','Ai!','Leve picadas de vespa',[1]],['trophies','História de pescador','Pegue bichos gigantes',[1,5,20,50]]];
const ACH_PTS=[300,500,1000,2000,3000];
const DAILY_POOL=[['fish',3,'Pegue 3 peixes',200],['bugs',2,'Pegue 2 insetos',200],['weeds',5,'Arranque 5 matos',150],['sold',3,'Venda 3 itens',150],['shakes',3,'Sacuda 3 árvores',150],
 ['watered',5,'Regue 5 flores',150],['rocks',4,'Bata 4 vezes em pedras',150],['talks',4,'Converse com 4 vizinhos',200],['crafts',1,'Fabrique alguma coisa',150],['donated',1,'Doe ao museu',200],
 ['fossils',2,'Desenterre 2 fósseis',200],['shells',5,'Junte 5 conchas',150],['chops',3,'Corte madeira 3 vezes',150],['fruit',4,'Pegue 4 frutas',150]];
const REDEEM=[
 {id:'pocket1',n:'Bolso maior I',d:'Bolso de 20 para 30 espaços',e:'🎒',pts:4000,once:1,need:s=>s.invSize<30},
 {id:'pocket2',n:'Bolso maior II',d:'Bolso de 30 para 40 espaços',e:'🎒',pts:8000,once:1,need:s=>s.invSize===30},
 {id:'pgt',n:'Ferramentas melhores',d:'Aprenda as receitas das ferramentas resistentes',e:'🛠️',pts:3000,once:1,need:s=>!s.flags.pgt},
 {id:'ticket',n:'Passagem de passeio',d:'Voe do píer até uma ilha misteriosa',e:'🎫',pts:2000},
 {id:'storage',n:'Baú maior',d:'Mais 100 espaços em casa',e:'📦',pts:5000,once:1,need:s=>s.storSize<300},
 {id:'tidesign',n:'Placa da maré',d:'Uma lembrança para sua casa',e:'🌊',pts:1500},
 {id:'flagr',n:'Receita da bandeira',d:'Receita: Bandeira da ilha',e:'🚩',pts:1200,once:1,need:s=>!s.recipes.includes('r_flag')},
 {id:'bait5',n:'Pacote de iscas',d:'5 iscas',e:'🪱',pts:600},
 {id:'med3',n:'Primeiros socorros',d:'3 remédios',e:'💊',pts:400}];
const HOUSE_LV=[{n:'Barraca',w:5,h:5,cost:0},{n:'Chalé',w:7,h:6,cost:49800},{n:'Casa',w:9,h:7,cost:98000},{n:'Casa grande',w:11,h:8,cost:198000},{n:'Mansão',w:13,h:9,cost:398000}];
const SKINS=['#fbe0c8','#f1c9a0','#d9a477','#b07a4f','#7d5236','#5a3a26','#f7d3ae','#e8ba8b','#c68e5e','#96684a','#6b4229','#3a2317'];
const HAIRS=['#3b2a1e','#7a4a2a','#d9a441','#f2e3b3','#e15b4f','#5a8fe0','#9a6bd1','#2b2b2b','#e9e9ef','#5aa858','#7b2230','#1f9e8f','#f06ba8','#86d99a','#e07b2a','#7f9fc4'];
const SHIRTS=['#ef7b7b','#f5a524','#f5cf3b','#6dbb5a','#3f9fd2','#9a6bd1','#f39bc0','#fffaf0','#4a3a28','#2b2f62','#c0392b','#1e6b4f','#7ec8e3','#c3a6e8','#3a3f44','#ffd9e8'];

/* =============================== STATE =============================== */
const SAVE_KEY='vida-na-ilha.ilha',BAK_KEY=SAVE_KEY+'.bak';
let S=null;            // persistent save state
let ISLE=null;         // home island world
let W=null;            // world currently shown (island or tour)
const G={scene:'island',px:0,py:0,fx:0,fy:1,moving:false,run:false,step:0,swing:0,cast:null,busy:false,lastSave:0,tr:null,
  faint:0,stung:0,tour:null,cam:{x:0,y:0},t:0,dt:0,shake:0,flash:null,lastGround:{x:0,y:0,w:null},saveOk:null,savedAt:0,
  wearK:{s:null,hat:0,top:0,bot:0,shoe:0,acc:0,hatC:null,hatD:null,hatS:null,topC:null,topD:null,topS:null,botC:null,botD:null,botS:null,shoeC:null,shoeD:null,shoeS:null,accC:null,accD:null,accS:null}};
// Reduce motion: Settings Auto (follow the OS) / On / Off, stored in S.set.rm (null = Auto)
const RMQ=matchMedia('(prefers-reduced-motion: reduce)');
const calm=()=>S&&S.set.rm!=null?!!S.set.rm:RMQ.matches;
if(RMQ.addEventListener)RMQ.addEventListener('change',()=>{if(S)applyCalm()});

/* =============================== TIME =============================== */
const nowMs=()=>S&&S.gincana?S.gincana+G.t*1000:Date.now()+(S?S.timeOff:0);
function clk(){const d=new Date(nowMs());return {d,h:d.getHours(),mi:d.getMinutes(),mo:d.getMonth()+1,dd:d.getDate(),dow:d.getDay(),y:d.getFullYear()}}
function dayIdx(ms=nowMs()){const d=new Date(ms-5*36e5);return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}
const weekOf=day=>Math.floor((day+4)/7);
const dowOf=day=>((day+4)%7+7)%7;
const effMonth=(m=clk().mo)=>S&&S.hemi==='S'?((m+5)%12)+1:m;
const seasonOf=m=>m>=3&&m<=5?'spring':m>=6&&m<=8?'summer':m>=9&&m<=11?'fall':'winter';
const ESTACAO_N={spring:'primavera',summer:'verão',fall:'outono',winter:'inverno'};
const season=()=>seasonOf(effMonth());
// Seasonal museum spotlight: the current season's signature critter earns bonus Tide Points when donated
const SPOTLIGHT_N={winter:'Peixe-gelo',spring:'Borboleta-pétala',summer:'Garoupa-do-sol',fall:'Carpa de outono'};
function spotlightId(){const f=FISH.find(f=>f.n===SPOTLIGHT_N[season()])||BUGS.find(b=>b.n===SPOTLIGHT_N[season()]);return f&&f.id}
function wetChance(){const s=season();return s==='summer'?.2:s==='winter'?.24:.28}
function wetDay(day){return rngFor(S.seed,'wx',day)()<wetChance()}
function weather(day=dayIdx(),h=clk().h){
  const base=rngFor(S.seed,'wx',day)();
  if(base<wetChance()){
    const blk=rngFor(S.seed,'wxb',day,Math.floor(h/4))();
    if(blk<.7)return season()==='winter'&&effMonth()!==3?'snow':'rain';
    return 'cloudy';
  }
  return base<wetChance()+.24?'cloudy':'sunny';
}
const isRaining=()=>{const w=weather();return w==='rain'||w==='snow'};
// rainbow: the 4-hour block just ended was rain and this one is dry, 8 AM-6 PM, outdoors on the home island (weather part cached per island hour)
const RBC={k:-1,s:0,v:false};
function rainbowNow(){if(!S||W!==ISLE||G.scene!=='island'||!ativo)return false;const c=clk();if(c.h<8||c.h>=18)return false;
  const day=dayIdx(),k=(day*24+c.h)*2+(S.hemi==='S'?1:0);if(RBC.k!==k||RBC.s!==S.seed){RBC.k=k;RBC.s=S.seed;const w=weather(day,c.h);RBC.v=(w==='sunny'||w==='cloudy')&&weather(day,c.h-4)==='rain'}return RBC.v}
function meteorNight(){const c=clk();if(!(c.h>=19||c.h<4))return false;if(weather()!=='sunny')return false;return rngFor(S.seed,'meteor',dayIdx())()<.16}
function fireworksNight(){const c=clk();return effMonth()===8&&c.dow===0&&c.h>=19||(c.mo===12&&c.dd===31&&c.h>=20)||(c.mo===1&&c.dd===1&&c.h<2)}
function rosieHere(){const c=clk();return W===ISLE&&c.dow===0&&c.h>=5&&c.h<12}
function derbyKind(){const c=clk();return W===ISLE&&c.dow===6&&c.h>=9&&c.h<18?derbyWeek():null}
function buskerHere(){const c=clk();return W===ISLE&&c.dow===6&&c.h>=20}
const derbyWeek=()=>weekOf(dayIdx())%2?'bug':'fish';
const DERBY_N={fish:'🏆 Disputa de pesca',bug:'🏆 Disputa de insetos'};
/* ---- Winter Festival (Dec 20 - Jan 2): plaza skin + 3-step quest ---- */
function festivalNow(){const c=clk();return (c.mo===12&&c.dd>=20)||(c.mo===1&&c.dd<=2)}
function festYear(){const c=clk();return c.mo===12?c.y:c.y-1}
function fest(){if(!S||!festivalNow())return null;const yr=festYear();if(!S.wfest||S.wfest.yr!==yr)S.wfest={yr,step:0,flakes:0,met:[],done:0};return S.wfest}
function festFlake(){const f=fest();if(!f||f.done||f.step!==0)return;f.flakes++;if(f.flakes>=3){f.step=1;toast('❄️ Festival: 3 flocos juntados! Agora cumprimente 2 vizinhos.','big')}else toast(`❄️ Floco do festival ${f.flakes}/3`);save()}
function festTalk(p){const f=fest();if(!f||f.done||f.step!==1||f.met.includes(p))return;f.met.push(p);if(f.met.length>=2){f.step=2;toast('🎄 Festival: vizinhos cumprimentados! Agora visite a árvore grande da praça!','big')}else toast('🎄 Festival: vizinho cumprimentado (1 de 2)');save()}
function festTick(){const f=fest();if(!f||f.done||f.step!==2||G.scene!=='island'||!ISLE.plaza)return;const[tx,ty]=playerTile();if(Math.hypot(tx-ISLE.plaza.x,ty-ISLE.plaza.y)>2.5)return;f.done=1;f.step=3;S.coins+=500;giveOrDrop('fu_snowcandle',1);toast('🎆 Festival completo! +500 moedas e uma vela de neve! Boas festas!','big');sfx('learn');save()}
function drawFestDecor(){
  if(!festivalNow()||!ISLE||!ISLE.plaza)return;const pl=ISLE.plaza,cx=(pl.x+.5)*TS,gy=(pl.y+1)*TS,h=clk().h;
  if(h>=16||h<7){const gr=ctx.createRadialGradient(cx,gy-44,6,cx,gy-44,86);gr.addColorStop(0,'rgba(255,190,90,.20)');gr.addColorStop(1,'rgba(255,190,90,0)');ctx.fillStyle=gr;ctx.fillRect(cx-86,gy-130,172,172)}
  const cols=['#ef7b7b','#f5cf3b','#6dbb5a','#5bbfe6','#f39bc0'],tw=calm()?0:1;
  for(const sy of[(pl.y-2.1)*TS,(pl.y+3.6)*TS]){const x0=(pl.x-3.4)*TS,x1=(pl.x+4.4)*TS;ctx.strokeStyle='rgba(60,50,30,.55)';ctx.lineWidth=1.2;ctx.beginPath();for(let i=0;i<=16;i++){const t=i/16,x=x0+(x1-x0)*t,y=sy+Math.sin(Math.PI*t)*13;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
    for(let i=0;i<9;i++){const t=(i+.5)/9,x=x0+(x1-x0)*t,y=sy+Math.sin(Math.PI*t)*13+3;ctx.globalAlpha=tw?.65+.35*Math.sin(G.t*2.4+i*1.3+sy):.9;ctx.fillStyle=cols[i%5];circ(x,y,2.3)}ctx.globalAlpha=1}
  ctx.fillStyle='#6b4a2c';ctx.fillRect(cx-3,gy-14,6,14);
  const tiers=[[30,26,gy-12],[23,22,gy-32],[15,18,gy-49]];
  ctx.fillStyle='#2e6b3e';for(const[w,hh,y]of tiers){ctx.beginPath();ctx.moveTo(cx-w,y);ctx.lineTo(cx+w,y);ctx.lineTo(cx,y-hh);ctx.closePath();ctx.fill()}
  ctx.fillStyle='rgba(255,255,255,.85)';for(const[w,hh,y]of tiers){ell(cx-w*.45,y-2,w*.32,2.6);ell(cx+w*.4,y-1,w*.26,2.2)}
  const orn=[[-14,-20],[8,-24],[0,-34],[-9,-40],[13,-44],[-4,-52],[6,-58],[0,-16]];
  orn.forEach(([ox,oy],i)=>{ctx.fillStyle=cols[i%5];circ(cx+ox,gy+oy,2.4);ctx.fillStyle='rgba(255,255,255,.5)';circ(cx+ox-.7,gy+oy-.7,.8)});
  drawEmo('⭐',cx,gy-72,15);
}
/* ---- Photo mode: hide all UI for clean screenshots ---- */
function photoMode(on){document.body.classList.toggle('photo',!!on);const b=$('photoBar');if(b)b.hidden=!on;if(!on)toast('📸 Modo foto desligado')}
function shopOpen(){const h=clk().h;return h>=8&&h<22}
let evC=null;   // events() cache, one result per island minute (G.evK), reset on time travel / hemisphere / load
function events(){
  const rb=rainbowNow(),k=Math.floor(nowMs()/6e4)*2+(rb?1:0);if(evC&&G.evK===k)return evC;
  const c=clk(),out=[];G.evK=k;evC=out;
  if(rb)out.push(`🌈 Um arco-íris sobre ${S.island}!`);
  if(c.mo===2&&c.dd===14)out.push('💝 Dia do Coração: os vizinhos estão um doce!');
  else if(c.mo===2&&c.dd>=7)out.push('💝 O Dia do Coração é em 14 de fevereiro. Nesta semana, os vizinhos querem mais itens da estação.');
  if(c.mo===10&&c.dd===31)out.push('🎃 Noite do Susto: os vizinhos trocam presentes por doces!');
  else if(c.mo===10&&c.dd>=24)out.push('🎃 A Noite do Susto é em 31 de outubro. O Bento vende doces.');
  if(c.mo===12&&c.dd===21)out.push('🌙 Noite mais longa do ano! Os vizinhos estão aconchegados.');
  else if(c.mo===12&&c.dd>=14)out.push('🌙 21 de dezembro é dia de festa. O Bento vende itens especiais.');
  if(S&&festivalNow()){const f=fest();out.push(f&&f.done?'🎄 Festival de fim de ano: completo! A árvore da praça brilha até 2 de janeiro!':'🎄 Festival de fim de ano: '+(f?['pegue 3 flocos com a rede ❄️','cumprimente 2 vizinhos 👋','visite a árvore grande da praça 🎄'][f.step]:'pegue 3 flocos com a rede ❄️'))}
  if(c.mo===12&&c.dd===24)out.push('🎄 Véspera de festa: tem presente em toda caixa de correio!');
  if(c.mo===12&&c.dd===31)out.push('🎆 Contagem do Ano-Novo na praça!');
  if(c.mo===1&&c.dd===1)out.push('🎆 Ano-Novo: a ilha começa o ano com tudo! Novidades na loja do Bento.');
  else if(c.mo===12&&c.dd>=25)out.push('🎆 O Ano-Novo é em 1º de janeiro. Vem presente pelo correio.');
  if(c.mo===11&&c.dd===26)out.push('🦃 Dia do Banquete: os vizinhos estão festejando!');
  else if(c.mo===11&&c.dd>=19)out.push('🦃 O Dia do Banquete é em 26 de novembro. O Bento vende travessas.');
  if(c.mo===5&&c.dd===1)out.push('🌸 Festival das Flores: pétalas por todo lado! Os vizinhos trocam receitas o dia todo.');
  else if(c.mo===4&&c.dd>=24)out.push('🌸 O Festival das Flores é em 1º de maio. Os vizinhos trocam receitas.');
  if(c.mo===6&&c.dd===21)out.push('🔥 Festa de São João: tem fogueira e alegria na ilha!');
  else if(c.mo===6&&c.dd>=14)out.push('🔥 A festa de São João está chegando, em 21 de junho. O Bento vende itens especiais.');
  if(c.mo===8&&c.dd===15)out.push('🏄 Dia do Castelo de Areia: os vizinhos fazem obras de arte na praia.');
  else if(c.mo===8&&c.dd>=8)out.push('🏄 O Dia do Castelo de Areia é em 15 de agosto. O Bento vende itens de praia.');
  if(c.mo===9&&c.dd===22)out.push('🌕 Festival da Lua: a maior lua do ano! Os vizinhos se juntam para olhar.');
  else if(c.mo===9&&c.dd>=15)out.push('🌕 O Festival da Lua é em 22 de setembro. O Bento vende itens de lua.');
  if(c.mo===7&&c.dd===7)out.push('🪁 Festival da Pipa: o céu da praça está cheio de cores!');
  else if(c.mo===7&&c.dd>=1)out.push('🪁 O Festival da Pipa é em 7 de julho. Vem presente pelo correio.');
  if(c.mo===4&&c.dd===14)out.push('🐣 Caça aos Ovos: tem ovos pintados escondidos pela ilha!');
  else if(c.mo===4&&c.dd>=7)out.push('🐣 A Caça aos Ovos é em 14 de abril. Vem presente pelo correio.');
  if(c.mo===3&&c.dd===17)out.push('🍀 Dia do Trevo: o dia mais sortudo do ano! Todo mundo de verde.');
  else if(c.mo===3&&c.dd>=10)out.push('🍀 O Dia do Trevo é em 17 de março. Vem sorte pelo correio.');
  if(effMonth()===8&&c.dow===0)out.push('🎆 Fogos na praça a partir das 19h!');
  for(const v of S.vill){const P=VPOOL[v.p];if(P.bd[0]===c.mo&&P.bd[1]===c.dd)out.push(`🎂 Hoje é aniversário de ${P.n}!`)}
  if(c.dow===0&&c.h>=5&&c.h<12)out.push('🥔 A Rosinha vende batatas-do-sol na praça até o meio-dia.');
  if(c.dow===6&&c.h>=9&&c.h<18)out.push(`${DERBY_N[derbyWeek()]} na praça até as 18h! Fale com o Marujo.`);
  if(c.dow===5)out.push(`${DERBY_N[derbyWeek()]} amanhã, a partir das 9h, na praça!`);
  if(c.dow===6)out.push(c.h>=20?'🎵 A garça Lia toca violão na praça até a meia-noite. Peça uma música!':'🎵 Hoje, a partir das 20h, a garça Lia toca violão na praça.');
  {const sp=IT[spotlightId()];if(sp)out.push(`🌟 Destaque do museu: doe ${sp.n} nesta estação e ganhe mais Pontos da Maré!`)}{const f=forageNow();if(f)out.push(f.ev)}
  if(meteorNight())out.push(`🌠 Chuva de estrelas! Olhe para cima e faça um pedido (${ctl('wish')}).`);
  if(fireflyNight()&&!meteorNight())out.push('✨ Hoje tem vaga-lumes! Use a rede para pegar.');
  return out;
}

/* =============================== WORLD GEN =============================== */
const T_DEEP=0,T_SEA=1,T_SAND=2,T_GRASS=3,T_RIVER=4,T_POND=5,T_PATH=6,T_BRIDGE=7;
const isWaterT=t=>t===T_DEEP||t===T_SEA||t===T_RIVER||t===T_POND;
const isLandT=t=>t===T_SAND||t===T_GRASS||t===T_PATH||t===T_BRIDGE;
const BLD={hall:{w:5,h:3,n:'Prefeitura'},shop:{w:4,h:3,n:'Mercadinho do Bento'},museum:{w:5,h:3,n:'Museu'},home:{w:3,h:3,n:'Sua casa'},vh:{w:3,h:3,n:'Casa'},dock:{w:3,h:2,n:'Píer'}};

function genWorld(seed,kind){
  for(let a=0;a<40;a++){const w=tryGen((seed+a*7919)>>>0,kind);if(w){w.seed=seed;return w}}
  throw new Error('A ilha não pôde ser criada');
}
function tryGen(seed,kind){
  const isAtoll=kind==='tour_atoll',isCaldera=kind==='tour_caldera',isSpoke=kind==='tour_spoke',tour=kind==='tour'||isAtoll||isCaldera||isSpoke;
  const Wd=isCaldera?78:isAtoll?76:tour?54:84,Ht=isCaldera?66:isAtoll?64:tour?46:70;
  const r=mulberry(seed),nz=makeNoise(seed^0xa5a5a5);
  const N=Wd*Ht,ter=new Uint8Array(N),obj=new Array(N).fill(null);
  const I=(x,y)=>y*Wd+x,inb=(x,y)=>x>=0&&y>=0&&x<Wd&&y<Ht;
  for(let y=0;y<Ht;y++)for(let x=0;x<Wd;x++){
    const nx=(x+.5-Wd/2)/(Wd/2),ny=(y+.5-Ht/2)/(Ht/2);
    let h=1-Math.sqrt(nx*nx+ny*ny)*1.08+(nz(x*.085,y*.085)-.5)*.62;
    if(isAtoll){
      const d=Math.sqrt(nx*nx+ny*ny);
      h=Math.exp(-Math.pow((d-0.52)/0.22,2))*0.85-0.28+(nz(x*.09,y*.09)-.5)*.55;
      if(d<0.24)h=-0.08;
    }else if(isCaldera){
      const d=Math.sqrt(nx*nx+ny*ny);
      h=1-d*0.95+(nz(x*.07,y*.07)-.5)*.8;
      if(d<0.25&&nz(x*.15,y*.15)>.48)h=0.04;
    }
    if(x<3||y<3||x>=Wd-3||y>=Ht-3)h=-1;
    ter[I(x,y)]=h>.2?T_GRASS:h>.1?T_SAND:h>-.06?T_SEA:T_DEEP;
  }
  for(let pass=0;pass<2;pass++)for(let y=1;y<Ht-1;y++)for(let x=1;x<Wd-1;x++){if(ter[I(x,y)]!==T_DEEP)continue;let n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(ter[I(x+dx,y+dy)]!==T_DEEP)n++;if(n>=4)ter[I(x,y)]=T_SEA}
  // keep only the main landmass; fill inland lakes
  const flood=(sx,sy,pass)=>{const seen=new Uint8Array(N),q=[I(sx,sy)];seen[q[0]]=1;
    while(q.length){const i=q.pop(),x=i%Wd,y=(i/Wd)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(!inb(xx,yy))continue;const j=I(xx,yy);if(!seen[j]&&pass(ter[j])){seen[j]=1;q.push(j)}}}return seen};
  let cx0=Wd>>1,cy0=Ht>>1;
  if(!isLandT(ter[I(cx0,cy0)])){
    let found=false;
    for(let r0=1;r0<Wd/2&&!found;r0++)for(let da=0;da<12&&!found;da++){
      const ang=da*(Math.PI/6),fx=Math.round((Wd>>1)+Math.cos(ang)*r0),fy=Math.round((Ht>>1)+Math.sin(ang)*r0);
      if(inb(fx,fy)&&isLandT(ter[I(fx,fy)])){cx0=fx;cy0=fy;found=true}
    }
    if(!found)return null;
  }
  const land=flood(cx0,cy0,isLandT),sea=flood(0,0,t=>t===T_DEEP||t===T_SEA);
  let grass=0;
  for(let i=0;i<N;i++){if(isLandT(ter[i])&&!land[i])ter[i]=T_SEA;else if(!isLandT(ter[i])&&!sea[i])ter[i]=T_GRASS;if(ter[i]===T_GRASS)grass++}
  const minG=isAtoll?.18:isCaldera?.25:(tour?.3:.34);
  if(grass<N*minG)return null;
  // river
  if(!tour){
    let x=Wd/2+(r()<.5?-1:1)*(7+r()*6),ph=r()*6,prev=null;const rows=[];
    for(let y=0;y<Ht;y++){
      const cx=Math.round(x+Math.sin(y*.15+ph)*3.4+Math.sin(y*.05+ph*2)*2);
      const a=prev===null?cx:Math.min(prev,cx),b=prev===null?cx+1:Math.max(prev,cx)+1;let any=false;
      for(let xx=a;xx<=b;xx++){const i=I(xx,y);if(ter[i]===T_GRASS||ter[i]===T_SAND){ter[i]=T_RIVER;any=true}}
      prev=cx;if(any)rows.push([y,a,b]);
    }
    const ok=rows.filter(([y,a,b])=>b-a<=2&&y>4&&y<Ht-5&&ter[I(a-1,y)]===T_GRASS&&ter[I(b+1,y)]===T_GRASS&&ter[I(a-2,y)]!==T_RIVER&&ter[I(b+2,y)]!==T_RIVER);
    if(ok.length<3)return null;
    const span=ok[ok.length-1][0]-ok[0][0],chosen=[];
    for(const q of [.15,.5,.85]){const ty=ok[0][0]+span*q;let best=null;for(const c of ok)if(!chosen.some(o=>Math.abs(o[0]-c[0])<8)&&(!best||Math.abs(c[0]-ty)<Math.abs(best[0]-ty)))best=c;if(best)chosen.push(best)}
    if(chosen.length<2)return null;
    for(const [y,a,b] of chosen)for(let xx=a;xx<=b;xx++)ter[I(xx,y)]=T_BRIDGE;
  }
  // ponds
  const nP=isCaldera?3:tour?1+(r()<.5?1:0):2;
  for(let p=0;p<nP;p++){for(let k=0;k<300;k++){const x=rint(r,8,Wd-9),y=rint(r,8,Ht-9);let good=true;
    for(let dy=-4;dy<=4&&good;dy++)for(let dx=-4;dx<=4;dx++)if(ter[I(x+dx,y+dy)]!==T_GRASS){good=false;break}
    if(!good)continue;const rad=1.5+r()*1.2;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)if(Math.hypot(dx,dy)<rad+(nz((x+dx)*.7,(y+dy)*.7)-.5)*1.2)ter[I(x+dx,y+dy)]=T_POND;break}}
  const B=[];
  const fits=(x,y,w,h,sand)=>{for(let yy=y-1;yy<=y+h+1;yy++)for(let xx=x-1;xx<=x+w;xx++){if(!inb(xx,yy))return false;const t=ter[I(xx,yy)],ins=xx>=x&&xx<x+w&&yy>=y&&yy<y+h;
      if(ins){if(!(t===T_GRASS||(sand&&t===T_SAND)))return false}else if(!(t===T_GRASS||t===T_SAND||t===T_PATH))return false;if(obj[I(xx,yy)])return false}return true};
  const place=(t,tx,ty,spread,tries=500,sand=false,test)=>{const d=BLD[t];for(let k=0;k<tries;k++){const x=tx+rint(r,-spread,spread),y=ty+rint(r,-spread,spread);
      if(!fits(x,y,d.w,d.h,sand)||(test&&!test(x,y)))continue;const b={t,x,y,w:d.w,h:d.h,door:{x:x+(d.w>>1),y:y+d.h}};B.push(b);
      for(let yy=y;yy<y+d.h;yy++)for(let xx=x;xx<x+d.w;xx++)obj[I(xx,yy)]={k:'bld',b:B.length-1};
      obj[I(b.door.x,b.door.y)]={k:'rsv'};if(inb(b.door.x,b.door.y+1)&&!obj[I(b.door.x,b.door.y+1)])obj[I(b.door.x,b.door.y+1)]={k:'rsv'};return b}return null};
  let plaza=null;
  if(!tour){
    let best=null,bd=1e9;
    for(let y=6;y<Ht-14;y++)for(let x=6;x<Wd-14;x++){const dd=Math.hypot(x+4-cx0,y+4-cy0);if(dd>=bd)continue;let good=true;
      for(let yy=y;yy<y+8&&good;yy++)for(let xx=x;xx<x+8;xx++)if(ter[I(xx,yy)]!==T_GRASS){good=false;break}
      if(good){best=[x,y];bd=dd}}
    if(!best)return null;
    const [px0,py0]=[best[0]+1,best[1]+1];
    for(let yy=py0;yy<py0+6;yy++)for(let xx=px0;xx<px0+6;xx++)ter[I(xx,yy)]=T_PATH;
    plaza={x:px0+3,y:py0+3};
    if(!place('hall',px0,py0-4,1,200)&&!place('hall',px0,py0-4,5))return null;
    if(!place('shop',px0-7,py0+1,3,300)&&!place('shop',px0-6,py0+2,9))return null;
    if(!place('museum',px0+8,py0-5,4,300)&&!place('museum',px0+6,py0-3,11))return null;
    if(!place('home',px0-3,py0+10,4,300)&&!place('home',px0,py0+8,12))return null;
    for(let v=0;v<5;v++)if(!place('vh',Wd>>1,Ht>>1,Math.max(Wd,Ht)>>1,1500,false,(x,y)=>Math.hypot(x-plaza.x,y-plaza.y)>9&&B.every(b=>Math.hypot(b.x-x,b.y-y)>6)))return null;
  }
  // dock on the southern beach
  const dock=place('dock',Wd>>1,Math.round(Ht*.8),Math.round(Wd*.4),2500,true,(x,y)=>y>Ht*.55&&[0,1,2].every(dx=>ter[I(x+dx,y)]===T_SAND&&ter[I(x+dx,y+1)]===T_SAND));
  if(!dock)return null;
  if(tour)plaza={x:dock.door.x,y:dock.door.y+1};
  const home=B.find(b=>b.t==='home');
  if(home){const mx=home.door.x+2,my=home.door.y;if(!isLandT(ter[I(mx,my)])||obj[I(mx,my)])return null;obj[I(mx,my)]={k:'mail'}}
  if(!tour){const h=B.find(b=>b.t==='hall'),bx=h.door.x+2,by=h.door.y+1;obj[I(bx,by)]={k:'board'}}
  if(!tour){const cands=[];for(let dy=-3;dy<=3;dy++)for(let dx=-5;dx<=5;dx++){const x=dock.door.x+dx,y=dock.door.y+dy;if(inb(x,y)&&ter[I(x,y)]===T_SAND&&!obj[I(x,y)]&&!(x===dock.door.x&&y===dock.door.y+1))cands.push([x,y,Math.abs(dx)+Math.abs(dy)])}
    if(cands.length){cands.sort((a,b)=>b[2]-a[2]);obj[I(cands[0][0],cands[0][1])]={k:'derbysign'}}}
  // reachability + paths
  const walk=i=>isLandT(ter[i])&&(!obj[i]||obj[i].k==='rsv');
  const par=new Int32Array(N).fill(-1),st=I(plaza.x,plaza.y);par[st]=st;const q=[st];
  for(let h=0;h<q.length;h++){const i=q[h],x=i%Wd,y=(i/Wd)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const j=I(x+dx,y+dy);if(par[j]<0&&walk(j)){par[j]=i;q.push(j)}}}
  for(const b of B){const di=I(b.door.x,b.door.y);if(par[di]<0)return null;
    if(!tour&&b.t!=='dock'){let i=di;while(i!==st){if(ter[i]===T_GRASS)ter[i]=T_PATH;i=par[i]}}}
  // nature
  const free=(x,y,t)=>inb(x,y)&&ter[I(x,y)]===t&&!obj[I(x,y)];
  const spaced=(x,y)=>{for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!inb(x+dx,y+dy))return false;if(obj[I(x+dx,y+dy)]||ter[I(x+dx,y+dy)]===T_PATH)return false}return true};
  const fruit=FRUITS[Math.floor(r()*FRUITS.length)][0],flower=FLOWER_SP[Math.floor(r()*FLOWER_SP.length)][0];
  const nT=Math.round(grass*(tour?.13:.085));
  for(let k=0,c=0;k<nT*8&&c<nT;k++){const x=rint(r,2,Wd-3),y=rint(r,2,Ht-3);if(free(x,y,T_GRASS)&&spaced(x,y)){const ft=r()<(tour?.55:.38)?fruit:null;obj[I(x,y)]={k:'tree',ft,f:ft?3:0,fd:-9,g:4};c++}}
  for(let k=0;k<(isAtoll?N/3.2:N/6);k++){const x=rint(r,2,Wd-3),y=rint(r,2,Ht-3);if(free(x,y,T_SAND)&&spaced(x,y)&&r()<(isAtoll?.45:.25))obj[I(x,y)]={k:'palm',ft:'coconut',f:2,fd:-9,g:4}}
  const nRocks=isCaldera?10:isAtoll?4:(tour?5:6);
  for(let k=0,c=0;k<3000&&c<nRocks;k++){const x=rint(r,3,Wd-4),y=rint(r,3,Ht-4);if(free(x,y,T_GRASS)&&spaced(x,y)){obj[I(x,y)]={k:'rock',caldera:isCaldera?1:0};c++}}
  const cols=['red','white','yellow'];
  for(let c=0;c<(tour?14:9);c++){for(let k=0;k<200;k++){const x=rint(r,3,Wd-4),y=rint(r,3,Ht-4);if(!free(x,y,T_GRASS))continue;
    const sp=tour&&r()<.5?pick(r,FLOWER_SP)[0]:flower,col=tour?pick(r,Object.keys(FCOL)):pick(r,cols);
    for(let f=0;f<5;f++){const xx=x+rint(r,-1,1),yy=y+rint(r,-1,1);if(free(xx,yy,T_GRASS))obj[I(xx,yy)]={k:'flw',sp,c:r()<.7?col:pick(r,cols),st:3,w:-9}}break}}
  for(let k=0,c=0;k<2000&&c<18;k++){const x=rint(r,2,Wd-3),y=rint(r,2,Ht-3);if(free(x,y,T_GRASS)){obj[I(x,y)]={k:'weed',v:rint(r,0,2)};c++}}
  for(let i=0;i<N;i++)if(obj[i]&&obj[i].k==='rsv')obj[i]=null;
  return {kind,W:Wd,H:Ht,ter,obj,B,plaza,native:{fruit,flower},dock};
}
const I=(x,y)=>y*W.W+x;
const inb=(x,y)=>x>=0&&y>=0&&x<W.W&&y<W.H;
const terAt=(x,y)=>inb(x,y)?W.ter[y*W.W+x]:T_DEEP;
const objAt=(x,y)=>inb(x,y)?W.obj[y*W.W+x]:null;
function setObj(x,y,o){if(inb(x,y))W.obj[y*W.W+x]=o;dirtyObjs=true}
let dirtyObjs=true;
function blockedTile(x,y){
  if(G.scene==='house'){const L=HOUSE_LV[S.houseLv];if(x<0||y<0||x>=L.w||y>=L.h)return !(y===L.h&&x===(L.w>>1));return S.house.items.some(f=>f.x===x&&f.y===y)||(y===0&&(x===L.w-1||x===0))}
  if(G.scene==='vhouse'){const R=G.vh.room,L=HOUSE_LV[R.lv];if(x<0||y<0||x>=L.w||y>=L.h)return !(y===L.h&&x===(L.w>>1));return (x===R.nx&&y===R.ny)||R.items.some(f=>f.x===x&&f.y===y)}
  const t=terAt(x,y);if(!isLandT(t))return true;
  const o=objAt(x,y);if(!o)return false;
  return o.k==='bld'||o.k==='tree'||o.k==='palm'||o.k==='rock'||o.k==='mail'||o.k==='board'||o.k==='furn';
}
function randTile(w,r,pred,tries=600){for(let k=0;k<tries;k++){const x=Math.floor(r()*w.W),y=Math.floor(r()*w.H);if(pred(x,y,w.ter[y*w.W+x],w.obj[y*w.W+x]))return [x,y]}return null}

/* =============================== INVENTORY =============================== */
const isMat=(s,id)=>s.id===id||id==='flowers'&&IT[s.id].c==='flower';
function invCount(id){let n=0;for(const s of S.inv)if(s&&isMat(s,id))n+=s.q;return n}
function invFree(){return S.inv.filter(s=>!s).length}
function canAdd(id,q=1,extra){const it=IT[id];let room=0;for(const s of S.inv){if(!s)room+=it.s;else if(s.id===id&&it.s>1&&sameMeta(s,extra))room+=it.s-s.q}return room>=q}
const sameMeta=(s,x)=>(s.wk||0)===((x&&x.wk)||0)&&(s.tr||0)===((x&&x.tr)||0)&&(s.gp||0)===((x&&x.gp)||0);
function addItem(id,q=1,extra){
  const it=IT[id];if(!it)return 0;let left=q;
  if(it.s>1)for(const s of S.inv){if(left<=0)break;if(s&&s.id===id&&s.q<it.s&&sameMeta(s,extra)){const k=Math.min(left,it.s-s.q);s.q+=k;left-=k}}
  for(let i=0;i<S.inv.length&&left>0;i++){if(!S.inv[i]){const k=Math.min(left,it.s);S.inv[i]=Object.assign({id,q:k},extra||{});if(it.dur&&S.inv[i].d==null)S.inv[i].d=it.dur;left-=k}}
  if(left<q){uiDirty();if(CATC[it.c]&&!S.cat[id])catMark(id)}return q-left;
}
// wildcard materials ('flowers') use the cheapest matching items first so rare hybrids are kept
function removeItem(id,q=1){const ix=[];for(let i=S.inv.length-1;i>=0;i--)if(S.inv[i]&&isMat(S.inv[i],id))ix.push(i);if(id==='flowers')ix.sort((a,b)=>IT[S.inv[a].id].p-IT[S.inv[b].id].p);else ix.sort((a,b)=>(S.inv[a].tr|0)-(S.inv[b].tr|0));
  for(const i of ix){if(q<=0)break;const s=S.inv[i],k=Math.min(q,s.q);s.q-=k;q-=k;if(s.q<=0){S.inv[i]=null;if(S.eq===i)S.eq=-1}}uiDirty();return q===0}
function takeSlot(i,q=1){const s=S.inv[i];if(!s)return;s.q-=q;if(s.q<=0){S.inv[i]=null;if(S.eq===i)S.eq=-1}uiDirty()}
function eqTool(){const s=S.eq>=0?S.inv[S.eq]:null;if(!s||!IT[s.id]||IT[s.id].c!=='tool'){S.eq=-1;return null}return s}
function wearTool(){const s=eqTool();if(!s)return;s.d--;if(s.d<=0){const n=IT[s.id].n;S.inv[S.eq]=null;S.eq=-1;sfx('break');toast(`💥 Quebrou: ${n.toLowerCase()}!`);autoEquip(n)}uiDirty()}
function autoEquip(name){const tool=Object.values(TOOLS);for(let i=0;i<S.inv.length;i++){const s=S.inv[i];if(s&&IT[s.id].c==='tool'&&IT[s.id].n===name){S.eq=i;return}}}
function cycleTool(dir){
  const idx=[];S.inv.forEach((s,i)=>{if(s&&IT[s.id].c==='tool')idx.push(i)});
  if(!idx.length){toast('Você ainda não tem ferramentas. Faça algumas em uma bancada!');return}
  let p=idx.indexOf(S.eq);p=p<0?(dir>0?0:idx.length-1):p+dir;
  S.eq=p>=idx.length||p<0?-1:idx[p];cancelCast();sfx('tool');uiDirty();
}
// never lose an item: pockets -> ground (island only) -> home storage -> Lost & Found letter
function giveOrDrop(id,q=1,extra){const left=q-addItem(id,q,extra);if(left<=0)return;
  if(dropNear(id,left,extra))toast('Seu bolso está cheio. O item caiu no chão.');
  else if(stash(id,left,extra))toast('📦 Bolso cheio: o item foi para o baú de casa');
  else{mail('Achados e perdidos',`Seu bolso e seu baú estavam cheios, então guardamos isto para você: ${IT[id].n}${left>1?' ×'+left:''}.`,id,left,extra);toast('📬 Bolso e baú cheios: o item foi para a caixa de correio')}}
function stash(id,q=1,x){const it=IT[id];if(!it)return false;const ex=it.s>1&&S.stor.find(s=>s.id===id&&sameMeta(s,x)&&s.q+q<=it.s*10);if(ex){ex.q+=q;return true}
  if(S.stor.length>=S.storSize)return false;const o=Object.assign({id,q},x||{});if(it.dur&&o.d==null)o.d=it.dur;S.stor.push(o);if(CATC[it.c]&&!S.cat[id])catMark(id);return true}
function dropNear(id,q,extra){
  const [tx,ty]=playerTile();
  for(let r=0;r<4;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=tx+dx,y=ty+dy;
    if(G.scene==='island'&&isLandT(terAt(x,y))&&!objAt(x,y)){setObj(x,y,Object.assign({k:'it',id,q},extra||{}));return true}}
  return false;
}

/* =============================== STATS & TIDE POINTS =============================== */
function stat(k,n=1){AVISA.feito(k,n);if(S.gincana){S.stats[k]=(S.stats[k]||0)+n;return}S.stats[k]=(S.stats[k]||0)+n;
  for(const t of S.tasks)if(t.k===k&&!t.done){t.prog=Math.min(t.n,t.prog+n);if(t.prog>=t.n){t.done=1;S.pts+=t.pts;toast(`🌊 Tarefa do dia feita: ${t.t} (+${t.pts} pts)`);sfx('points')}}
  const a=ACH.find(a=>a[0]===k);if(a){const got=S.ach[k]||0;if(got<a[3].length&&S.stats[k]>=a[3][got]){S.ach[k]=got+1;const p=ACH_PTS[Math.min(got,4)];S.pts+=p;toast(`🌊 Pontos da Maré: “${a[1]}”, nível ${got+1} (+${fmt(p)})`,'big');sfx('points')}}
  uiDirty();
}
// Bramble's Catalog: first time an item is held it is cataloged (+stat); finishing a furniture series pays CAT_SET_PTS once
function catMark(id,quiet){S.cat[id]=1;if(quiet)S.stats.catalog=(S.stats.catalog||0)+1;else{stat('catalog');if(!S.flags.catTip){S.flags.catTip=1;toast('📒 Entrou no seu catálogo! Peça de novo quando quiser, na loja do Bento.')}}
  const L=CAT_SET_OF[id];if(L)for(const s of L)catSetChk(s)}
function catSetChk(s){if(S.catSets[s.id])return;for(const x of s.ids)if(!S.cat[x])return;S.catSets[s.id]=1;S.pts+=CAT_SET_PTS;toast(`${s.e} Coleção completa: ${s.n}! (+${fmt(CAT_SET_PTS)} pts)`,'big');sfx('points');uiDirty()}
function backfillCat(){if(S.flags.catBF)return;S.flags.catBF=1;const m=id=>{const it=IT[id];if(it&&CATC[it.c]&&!S.cat[id])catMark(id,1)};
  for(const s of S.inv)if(s)m(s.id);for(const s of S.stor)if(s)m(s.id);for(const f of S.house.items)if(f)m(f.id);m(S.house.wall);m(S.house.floor);
  for(const o of ISLE.obj)if(o&&o.k==='furn')m(o.id);for(const v of S.vill)if(Array.isArray(v.gifts))for(const g of v.gifts)m(g)}
function earn(n,silent){S.coins+=n;if(!silent)sfx('coins');uiDirty()}
// Isle Bloom Rating: Hazel rates the island 0-5 stars; each new star mails a one-time reward (granted through the S.bloom.best watermark)
// a new island (4 residents + full-grown trees) scores ~2700, so star 1 needs real work; max possible is ~9600
const BLOOM_STARS=[0,3400,4800,6200,7400,8600];
const BLOOM_REWARDS=[null,{t:'uma garrafa com mensagem. Leia para aprender uma receita nova',g:'bottle'},{t:'a receita do Arco de flores (madeira e 3 flores quaisquer)',r:'r_flowerarch'},
  {t:'20.000 moedas',g:'bag',v:20000},{t:'uma passagem de passeio para usar no píer',g:'ticket'},{t:'o Troféu da ilha florida, a marca das melhores ilhas',g:'fu_bloom'}];
function bloomScore(){let fl=0,hy=0,tr=0,wd=0,jk=0,fu=0,don=0;const dmax=FISH.length+BUGS.length+FOSSILS.length;
  for(const o of ISLE.obj){if(!o)continue;const k=o.k;
    if(k==='flw'){if(o.st>=3&&fl<120){fl++;if(o.c!=='red'&&o.c!=='white'&&o.c!=='yellow')hy++}}
    else if(k==='tree'||k==='palm'){if(o.g>=4)tr++}else if(k==='weed')wd++;
    else if(k==='it'&&IT[o.id]){const c=IT[o.id].c;if(c==='junk')jk++;else if(c==='furn')fu++}}
  tr=Math.min(tr,160);fu=Math.min(fu,40);for(const t in S.don)don+=Object.keys(S.don[t]).length;
  const hs=Math.min(1500,Math.floor(homeScore()/4)),pl=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
  const parts=[['Flores abertas',fl*12+hy*8,fl<120?'plante e regue mais flores':hy<fl?'cultive mais cores híbridas':null],
    ['Árvores grandes',tr*10,tr<160?'plante mais árvores e deixe crescer':null],['Mato',-25*wd,wd?`arranque ${pl(wd,'mato')}`:null],
    ['Lixo',-40*jk,jk?`recolha ${pl(jk,'lixo')}`:null],['Móveis ao ar livre',fu*30,fu<40?'coloque móveis do lado de fora':null],
    ['Moradores',S.vill.length*300,freePlot()!=null?'convide alguém para o terreno vazio':null],['Doações ao museu',don*15,don<dmax?'doe mais ao museu':null],
    ['Casa feliz',hs,hs<1500?'enfeite e aumente sua casa':null]];
  let score=0;for(const p of parts)score+=p[1];return {score:Math.max(0,score),parts}}
function updBloom(day){const b=bloomScore(),B=S.bloom;let st=0;while(st<5&&b.score>=BLOOM_STARS[st+1])st++;
  B.score=b.score;B.stars=st;if(day!=null)B.day=day;
  while(B.best<st){const n=++B.best,R=BLOOM_REWARDS[n];if(R.r)learn(R.r);
    mail('Prefeitura da ilha',`Que notícia boa! ${S.island} agora tem nota ${n} de 5 estrelas. Para agradecer o seu trabalho, aceite ${R.t}. - Zélia`,R.g);
    if(R.v)S.mail[0].gv=R.v;S.stats.bloom=n-1;stat('bloom');toast(`🌸 ${S.island} chegou a ${n}★! Veja sua caixa de correio.`,'big')}
  return b}

/* =============================== DAY CYCLE =============================== */
def('bag',{n:'Saco de moedas',e:'💰',p:0,c:'bag'});
const LETTERS=['Achei isto e lembrei de você na hora. Espero que goste!','Só queria agradecer por ser tão boa companhia. Aqui vai uma lembrancinha!','Vi isto na loja e tinha seu nome escrito. Não de verdade. Quase.','A ilha ficou mais alegre desde que você chegou. Cuide-se!'];
function mail(from,text,gift,q,x){const m={from,text,gift:gift||null,read:0,day:S.lastDay};if(q>1)m.q=q;if(x)m.gx=x;S.mail.unshift(m);trimMail()}
// mailbox trim: drop giftless letters first (read, then unread); then send old gifts to storage; above 60, old gifts go to pockets/ground, else the letter is kept past the cap
function trimMail(){const M=S.mail,cut=(f,cap)=>{for(let i=M.length-1;i>=0&&M.length>cap;i--)if(f(M[i]))M.splice(i,1)};
  cut(m=>m.read&&!m.gift,40);cut(m=>!m.gift,40);
  for(let i=M.length-1,k=M.length-40;i>=0&&k>0;i--){const m=M[i];if(!m.gift)continue;
    const bag=m.gift==='bag';if(bag)earn(m.gv||100,1);else if(!stash(m.gift,m.q||1,m.gx))break;
    m.gift=null;m.text+=bag?' (moedas na sua carteira)':' (foi para o baú)';k--}
  cut(m=>!m.gift,60);while(M.length>60){const m=M.pop();if(m.gift==='bag')earn(m.gv||100,1);else if(m.gift){const l=(m.q||1)-addItem(m.gift,m.q||1,m.gx);if(l>0&&!dropNear(m.gift,l,m.gx)){m.q=l;M.push(m);break}}}
  if(M.length>=36){if(!S.flags.mailFull){S.flags.mailFull=1;toast('📬 Sua caixa de correio está quase cheia')}}else if(M.length<30)S.flags.mailFull=0}
function nearTree(w,x,y){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w.W||yy>=w.H)continue;const o=w.obj[yy*w.W+xx];if(o&&o.k==='tree')return true}return false}
function freePlot(){const used=new Set(S.vill.map(v=>v.h));const i=ISLE.B.findIndex((b,i)=>b.t==='vh'&&!used.has(i));return i<0?null:i}
function processDays(){
  const today=dayIdx();if(S.lastDay===today)return false;
  if(S.lastDay!=null)bakUp();   // once per island day: keep the last good save before the day changes anything
  const last=S.lastDay==null?today-1:S.lastDay,keep=W;W=ISLE;
  if(today>last&&S.lastDay!=null){const n=clamp(today-last,1,30);for(let k=n-1;k>=0;k--)dailyGrowth(today-k,k===n-1)}
  else if(S.lastDay!=null){toast('⏳ O relógio mudou. Suas batatas-do-sol estragaram!');rotSunroots(-1)}
  S.lastDay=today;dailyRefresh(today);W=keep;dirtyObjs=true;ISLE._gk='';stat('days');return true;
}
function dailyGrowth(day,first){
  const w=ISLE,r=rngFor(S.seed,'grow',day),wetPrev=wetDay(day-1),births=new Set();
  for(let i=0;i<w.obj.length;i++){const o=w.obj[i];if(!o)continue;
    if(o.k==='flw'){if(o.st<3)o.st++;else if(first&&(o.w===day-1||wetPrev))births.add(i)}
    else if(o.k==='tree'||o.k==='palm'){if(o.g<4){o.g++;if(o.g===4&&o.ft){o.f=o.k==='palm'?2:3;o.fd=day}}else if(o.ft&&o.f<1&&day-o.fd>=3)o.f=o.k==='palm'?2:3}}
  for(const i of births){if(r()>.14)continue;const o=w.obj[i],x=i%w.W,y=(i/w.W)|0,mates=[],spots=[];
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w.W||yy>=w.H)continue;
      const j=yy*w.W+xx,p=w.obj[j];if(p&&p.k==='flw'&&p.sp===o.sp&&births.has(j))mates.push(p);else if(!p&&w.ter[j]===T_GRASS)spots.push(j)}
    if(!spots.length)continue;let c=o.c;
    if(mates.length){const m=pick(r,mates),h=HYB[[o.c,m.c].sort().join('|')];c=h&&r()<.55?h:(r()<.5?o.c:m.c)}
    w.obj[pick(r,spots)]={k:'flw',sp:o.sp,c,st:1,w:-9};
    if(!['red','white','yellow'].includes(c)){stat('hybrids');S.flags.hybridNote=COR_N[c]||c}}
  let weeds=0;for(const o of w.obj)if(o&&o.k==='weed')weeds++;
  for(let k=0;k<3&&weeds<45;k++){const t=randTile(w,r,(x,y,tt,o)=>tt===T_GRASS&&!o);if(t){w.obj[t[1]*w.W+t[0]]={k:'weed',v:rint(r,0,2)};weeds++}}
}
// daily Tide tasks only roll when doable: a hall still needs donations, a shovel / axe is owned or its recipe known
const mkTask=([k,n,t,pts])=>({k,n,t,pts,prog:0,done:0});
function hasTool(t){const is=x=>x&&IT[x.id]&&IT[x.id].tool===t;return S.inv.some(is)||S.stor.some(is)||S.recipes.some(k=>RECIPES[k]&&IT[RECIPES[k].out]&&IT[RECIPES[k].out].tool===t)}
function taskCan(k){return k==='donated'?['fish','bug','fossil'].some(h=>(S.musRw[h]|0)<4):k==='fossils'||k==='rocks'?hasTool('shovel'):k==='chops'?hasTool('axe'):true}
function taskSwap(i){const t=S.tasks[i];if(!t||t.done||!S.dly||S.dly.rr)return false;const L=DAILY_POOL.filter(p=>taskCan(p[0])&&!S.tasks.some(q=>q.k===p[0]));if(!L.length)return false;
  S.tasks[i]=mkTask(pick(acaso,L));S.dly.rr=1;return true}
function dailyRefresh(today){
  const w=ISLE,r=rngFor(S.seed,'day',today),m=effMonth(),c=clk();
  // birdhouse visitors: each placed birdhouse gets a feathered visitor each morning (seeded, 60% per house)
  w.obj.forEach(o=>{if(o&&o.k==='furn'&&o.id==='fu_birdhouse')o.bird=r()<.6?today:0});
  for(let i=0;i<w.obj.length;i++){const o=w.obj[i];if(o&&(o.k==='dig'||(o.k==='it'&&o.b)))w.obj[i]=null}
  const put=(pred,o)=>{const t=randTile(w,r,pred);if(t)w.obj[t[1]*w.W+t[0]]=o;return t};
  const gF=(x,y,t,o)=>t===T_GRASS&&!o,sF=(x,y,t,o)=>t===T_SAND&&!o;
  for(let k=0;k<4;k++)put(gF,{k:'dig',t:'fossil'});
  put(gF,{k:'dig',t:'glow'});
  for(let k=0;k<5;k++)put(sF,{k:'dig',t:'clam'});
  for(let k=0;k<7;k++){const sh=wpick(r,SHELLS,s=>s[4]);put(sF,{k:'it',id:sh[0],q:1,b:1})}
  put(sF,{k:'it',id:'bottle',q:1,b:1});
  if(S.wishes>0){for(let k=0;k<Math.min(S.wishes,15);k++)put(sF,{k:'it',id:'star',q:1,b:1});S.flags.starNote=S.wishes;S.wishes=0}
  for(let k=0;k<4;k++)put((x,y,t,o)=>t===T_GRASS&&!o&&nearTree(w,x,y),{k:'it',id:'branch',q:1,b:1});
  if(m===11)for(let k=0;k<3;k++)put((x,y,t,o)=>t===T_GRASS&&!o&&nearTree(w,x,y),{k:'it',id:'mush',q:1,b:1});
  const trees=[],rocks=[];w.obj.forEach((o,i)=>{if(!o)return;if(o.k==='tree'&&o.g>=4)trees.push(i);else if(o.k==='rock')rocks.push(i)});
  shuffle(r,trees);
  const pool=FURN_RAW.filter(f=>f[3]<100000).map(f=>'fu_'+f[0]).concat(SEASONAL_FURN.filter(s=>inMonth(IT['fu_'+s[0]].ms,m)).map(s=>'fu_'+s[0]));
  const unknown=SHOP_RECIPES.filter(k=>!S.recipes.includes(k));
  const sp1=pick(r,FLOWER_SP)[0],sp2=pick(r,FLOWER_SP.filter(f=>f[0]!==sp1))[0];
  S.dly={day:today,money:rocks.length?pick(r,rocks):-1,bag:trees.length?trees[0]:-1,furn:trees.slice(1,3),wasp:trees.slice(3,5),
    shop:{furn:shuffle(r,pool).slice(0,5),wall:'wl_'+pick(r,SHOP_WALLS)[0],floor:'fl_'+pick(r,SHOP_FLOORS)[0],recipe:unknown.length?pick(r,unknown):null,
      seeds:[sp1,sp2].flatMap(sp=>['red','white','yellow'].map(cc=>`sd_${sp}_${cc}`)),hot:pick(r,Object.values(RECIPES).filter(x=>IT[x.out].c==='furn'&&!x.ss)).out,bought:{},cloth:rollRack(today)},ord:0};
  if(S.orders.length){for(const id of S.orders)if(IT[id])mail('Catálogo do Bento',`Chegou seu pedido do catálogo, ${S.name}: ${IT[id].n.toLowerCase()}. Obrigado por comprar com o Bento!`,id);S.orders=[]}
  S.tasks=shuffle(r,DAILY_POOL.filter(p=>taskCan(p[0]))).slice(0,5).map(mkTask);
  for(const v of S.vill)v.req=r()<.4?makeRequest(r,v):null;
  const wk=weekOf(today);if(!S.sun||S.sun.week!==wk)rollSun(wk);
  if(S.upgradeDay!=null&&today>S.upgradeDay){S.houseLv=Math.min(HOUSE_LV.length-1,S.houseLv+1);S.upgradeDay=null;mail('Prefeitura da ilha',`A obra terminou: ${HOUSE_LV[S.houseLv].n.toLowerCase()}! Entre e aproveite o espaço novo.`)}
  const mk=c.y*12+c.mo;if(S.lastMonth!=null&&mk!==S.lastMonth&&S.bank>0){const it=Math.max(1,Math.floor(S.bank*.005));S.bank+=it;mail('Prefeitura da ilha',`Sua poupança rendeu ${fmt(it)} moedas neste mês. Obrigado pela confiança!`)}
  if(S.lastMonth!=null&&mk!==S.lastMonth)mail('Mamãe',`Oi, meu bem! Já é outro mês. Mandei uma coisinha para alegrar ${S.island}. Um beijo!`,'fu_'+pick(r,FURN_RAW.filter(f=>f[3]<6000))[0]);
  S.lastMonth=mk;
  if(S.moveIn!=null){const plot=freePlot();if(plot!=null){S.vill.push({p:S.moveIn,h:plot,fr:20,td:-1,gd:-1,req:null,gifts:[]});const P=VPOOL[S.moveIn];mail(P.n,`Já me mudei! Obrigado pelo convite para ${S.island}. Passa aqui para dar um oi, ${P.cp}!`,'fu_'+pick(r,FURN_RAW.filter(f=>f[3]<5000))[0]);S.flags.moved=P.n}S.moveIn=null;G.vact=null}
  // Heart Day (Feb 14): every friend (25+) mails chocolate, best friends (100+) a piece of furniture; once per year
  const hday=c.mo===2&&c.dd===14,heart=hday&&S.flags.heart!==c.y;if(heart){S.flags.heart=c.y;const fp=FURN_RAW.filter(f=>f[3]<100000);
    for(const v of S.vill)if(v.fr>=25){const P=VPOOL[v.p];mail(P.n,`Feliz Dia do Coração, ${S.name}! Obrigado por essa amizade tão doce. Um presentinho de coração, ${P.cp}!`,v.fr>=100?'fu_'+pick(r,fp)[0]:'choco')}}
  for(const v of S.vill)if(!(hday&&v.fr>=25)&&v.fr>=35&&r()<.1){const P=VPOOL[v.p];mail(P.n,pick(r,LETTERS)+` (${P.cp}!)`,rngFor(S.seed,'lcl',today,v.p)()<.5?pick(rngFor(S.seed,'lcp',today,v.p),clothPool()):'fu_'+pick(r,FURN_RAW.filter(f=>f[3]<8000))[0])}
  if(c.mo===12&&c.dd===24)mail('O duende dos brinquedos','Ho, ho! Uma lembrança para quem tem o maior coração da ilha. Boas festas!','fu_xmastree');
  if(c.mo===11&&c.dd===26)mail('Comissão do Banquete',`Glu, glu! Uma travessa para quem recebe melhor nesta ilha. Feliz Dia do Banquete!`,'fu_turkey');
  if(c.mo===12&&c.dd===21)mail('Clube da Fogueira',`A noite mais longa chegou. Deixamos uma meia na sua porta: pé quente, coração quente!`,'fu_stocking');
  if(c.mo===5&&c.dd===1)mail('Turma das Flores',`Pétalas ao vento, ${S.name}! Pelo Festival das Flores, aqui vai uma lanterna florida. Pendure onde a luz possa dançar.`,'fu_lanternaflor');
  if(c.mo===6&&c.dd===21)mail('Clube do Sol',`Olha a festa, ${S.name}! Pelo São João, você ganhou uma barraca de praia. Monte perto da água e aproveite!`,'fu_beachumb');
  if(c.mo===8&&c.dd===15)mail('Clube do Sol',`Sol na praia, ${S.name}! Pelo Dia do Castelo de Areia, você ganhou uma prancha de surfe. Pegue uma onda e depois faça a torre mais alta!`,'fu_surfboard');
  if(c.mo===9&&c.dd===22)mail('Turma da Lua',`A lua está alta, ${S.name}! Pelo Festival da Lua, você ganhou uma luminária. Acenda hoje e faça um pedido.`,'fu_moonlamp');
  if(c.mo===7&&c.dd===7)mail('Turma do Céu',`Olha o vento, ${S.name}! Pelo Festival da Pipa, você ganhou uma pipa. Solte bem alto sobre a praça!`,'fu_kite');
  if(c.mo===4&&c.dd===14)mail('Clube da Caça aos Ovos',`Feliz Caça aos Ovos, ${S.name}! Escondemos ovos pintados pela ilha. Aqui vai uma cesta para começar.`,'fu_eggbasket');
  if(c.mo===3&&c.dd===17)mail('Clube do Trevo',`Bom dia, ${S.name}! Pelo Dia do Trevo, você ganhou uma guirlanda de trevos. Pendure onde todo mundo veja.`,'fu_cloverwreath');
  if(c.mo===12&&c.dd===20)mail('Comissão de Fim de Ano',`É tempo de festa, ${S.name}! A árvore grande da praça fica acesa até 2 de janeiro. Pegue 3 flocos, cumprimente 2 vizinhos e visite a árvore: tem prêmio!`,'fu_guirlandaneve');
  if(c.mo===1&&c.dd===1)mail('Comissão de Fim de Ano',`Ano novo, maré nova, ${S.name}! Aqui vai uma escultura de gelo e fogo, que brilha até no dia mais quente de praia. Feliz Ano-Novo!`,'fu_frostfire');
  if(c.mo===10&&c.dd===31)S.flags.halloween=1;
  if(c.dd>new Date(c.y,c.mo,0).getDate()-3&&S.flags.leaveNote!==mk){S.flags.leaveNote=mk;const nx=m%12+1,lv=(x,cat)=>!S.pedia[cat][x.i]&&inMonth(x.mo,m)&&!inMonth(x.mo,nx);
    S.flags.leaveN=FISH.filter(x=>lv(x,'fish')).length+BUGS.filter(x=>lv(x,'bug')).length}
  if(m>=6&&m<=8)for(let k=0;k<3;k++)put(sF,{k:'it',id:'sunshell',q:1,b:1});
  // first day of each season (deferred past Heart Day letters): a neighbor mails an in-season DIY recipe (once per season, both hemispheres share the same real-month boundaries)
  const sk=ssKey();if(!hday&&S.flags.ssMail!==sk){S.flags.ssMail=sk;const u=ssUnknown();if(u.length&&S.vill.length){const k=pick(r,u),P=VPOOL[pick(r,S.vill).p];S.recipes.push(k);
    mail(P.n,`Oi, ${S.name}! ${forageNow().ev.replace(/^\S+ /,'')} Anotei para você a receita: ${IT[RECIPES[k].out].n}. Já está nas suas Receitas, ${P.cp}!`)}}
  updBloom(today);
}
// Wren's Rack: 4 in-season clothes a day, seeded by the island seed + day so reloads show the same rack
const clothPool=(m=effMonth())=>CLOTH_RAW.map(c=>'cl_'+c[0]).filter(id=>inMonth(IT[id].ms,m));
function rollRack(day){return shuffle(rngFor(S.seed,'cloth',day),clothPool()).slice(0,4)}
function rack(){const sh=S.dly.shop;if(!Array.isArray(sh.cloth)||sh.cloth.some(id=>!IT[id]))sh.cloth=rollRack(S.dly.day);return sh.cloth}
const forageNow=(m=effMonth())=>FORAGE.find(f=>inMonth(f.mo,m))||null;
const ssKey=()=>{const c=clk();return season()+Math.floor((c.y*12+c.mo-3)/3)};
function ssUnknown(){const f=forageNow();return f?SS_RECIPES.filter(k=>RECIPES[k].ss===f.id&&!S.recipes.includes(k)):[]}
// recipe sources: 50% chance of an unknown in-season seasonal recipe, else the regular pool (seasonal again if that pool is used up)
function pickRecipe(pool){const ss=ssUnknown(),u=pool.filter(k=>!S.recipes.includes(k));if(ss.length&&(!u.length||acaso()<.5))return pick(acaso,ss);return u.length?pick(acaso,u):null}
function makeRequest(r,v){
  const m=effMonth(),opts=[],c=clk(),bloom=(c.mo===4&&c.dd>=24)||(c.mo===5&&c.dd===1),sun=c.mo===6&&c.dd>=14,harv=c.mo===9&&c.dd>=15&&c.dd<=22,tide=(c.mo===12&&c.dd>=25)||(c.mo===1&&c.dd===1),sand=c.mo===8&&c.dd>=8&&c.dd<=15,kite=c.mo===7&&c.dd<=7,sham=c.mo===3&&c.dd>=10&&c.dd<=17,egg=c.mo===4&&c.dd>=7&&c.dd<=14,fest=c.mo===12&&c.dd>=18&&c.dd<=24,sweet=c.mo===2&&c.dd>=7&&c.dd<=14;   // bloom week / sunburst week (Jun 14-21) / harvest week (Sep 15-22) / tide-over week (Dec 25-Jan 1) / sandcastle week (Aug 8-15) / kite week (Jul 1-7) / shamrock week (Mar 10-17) / egg-hunt week (Apr 7-14) / festive week (Dec 18-24) / sweetheart week (Feb 7-14): neighbors are extra keen on seasonal forage
  const fish=FISH.filter(f=>inMonth(f.mo,m)&&f.p<1500&&!f.rain);
  const bugs=BUGS.filter(b=>inMonth(b.mo,m)&&b.p<1500&&b.sp!=='wasp'&&b.sp!=='shake'&&!b.rain);
  if(fish.length)opts.push(pick(r,fish).id);
  if(bugs.length)opts.push(pick(r,bugs).id);
  opts.push(ISLE.native.fruit,'coconut','wood','stone',pick(r,SHELLS)[0]);
  {const sf=m===12||m<=2?'flake':m>=6&&m<=8?'sunshell':m>=9&&m<=11?'maple':m>=3&&m<=5?'petal':null;   // seasonal villager requests: neighbors may ask for the current seasonal forage
  const wk=(bloom||sun||harv||tide||sand||kite||sham||egg||fest||sweet);   // event week: extra-eager neighbors AND +50% pay for seasonal forage
  if(sf&&r()<(wk?.9:.5))opts.push(sf);
  const id=pick(r,opts);return {id,rw:Math.round(Math.max(400,Math.round(IT[id].p*1.6/100)*100)*(wk&&id===sf?1.5:1)/100)*100,done:0};}
}
function rollSun(week){
  const r=rngFor(S.seed,'sun',week),prev=S.sun?S.sun.pat:3,T=[[5,25,20,50],[25,15,15,45],[45,25,5,25],[30,35,15,20]];
  let x=r()*100,pat=0;for(;pat<3;pat++){if(x<T[prev][pat])break;x-=T[prev][pat]}
  const base=rint(r,90,110),P=[],rr=(a,b)=>a+r()*(b-a),push=v=>P.push(Math.max(9,Math.ceil(v*base)));
  const decr=(n,start)=>{let rate=start;for(let i=0;i<n;i++){push(rate);rate-=rr(.03,.05)}};
  if(pat===2)decr(12,rr(.85,.9));
  else if(pat===0){decr(rint(r,1,7),rr(.85,.9));for(const [a,b] of [[.9,1.4],[1.4,2],[2,6],[1.4,2],[.9,1.4]])push(rr(a,b));while(P.length<12)push(rr(.4,.9))}
  else if(pat===1){decr(rint(r,0,7),rr(.4,.9));push(rr(.9,1.4));push(rr(.9,1.4));const pk=rr(1.4,2);P.push(Math.ceil(rr(1.4,pk)*base)-1,Math.ceil(pk*base),Math.ceil(rr(1.4,pk)*base)-1);decr(12-P.length,rr(.4,.9))}
  else{const d1=r()<.5?2:3,d2=5-d1,h1=rint(r,0,6),h3=rint(r,0,6-h1),h2=7-h1-h3;const hi=n=>{for(let i=0;i<n;i++)push(rr(.9,1.4))};
    const dec=n=>{let rate=rr(.6,.8);for(let i=0;i<n;i++){push(rate);rate-=rr(.04,.1)}};hi(h1);dec(d1);hi(h2);dec(d2);hi(h3)}
  P.length=12;
  S.sun={week,pat,base,P,seen:{},spent:0,bought:0};rotSunroots(week);
}
function rotSunroots(week){let rot=0;for(const arr of [S.inv,S.stor])for(const s of arr)if(s&&s.id==='sunroot'&&s.wk!==week){s.id='rotten';delete s.wk;rot+=s.q}if(rot)S.flags.rotNote=rot}
function sunPriceNow(){const c=clk();if(c.dow===0||!S.sun)return null;return S.sun.P[(c.dow-1)*2+(c.h>=12?1:0)]}

/* =============================== NEW GAME / SAVE =============================== */
function newState(o){
  return {v:1,name:o.name,island:o.island,hemi:o.hemi,look:o.look,seed:o.semente!=null?o.semente>>>0:(acaso()*2**31)>>>0,created:Date.now(),
    coins:1500,pts:0,bank:0,loan:0,houseLv:0,upgradeDay:null,invSize:20,inv:new Array(20).fill(null),eq:-1,stor:[],storSize:200,
    house:{wall:'wl_wcream',floor:'fl_fwood',items:[]},recipes:Object.keys(RECIPES).filter(k=>RECIPES[k].start),
    pedia:{fish:{},bug:{},fossil:{}},don:{fish:{},bug:{},fossil:{}},stats:{},ach:{},dly:null,tasks:[],lastDay:null,vill:[],mail:[],sun:null,
    flags:{},wfest:null,timeOff:0,at:0,set:{music:.45,sfx:.7,rm:null,radar:0,ts:1,fs:1},wishes:0,objs:null,pos:null,moveIn:null,lastMonth:null,met:{},
    derby:{best:{fish:0,bug:0},last:{fish:-1,bug:-1},rounds:0},bloom:{stars:0,best:0,score:0,day:-1},cat:{},orders:[],catSets:{},gig:{last:-1,heard:{}},musRw:{fish:0,bug:0,fossil:0},rec:{fish:{},bug:{},tro:0,ms:0},
    wear:{hat:null,top:'cl_flannelblue',bot:'cl_pantschestnut',shoe:'cl_sneakblack',acc:'cl_glassround'},closet:[]};
}
function newGame(o){
  S=newState(o);ISLE=genWorld(S.seed,'island');W=ISLE;G.tr=null;G.gig=null;G.vh=null;G.evK=-1;backfillCat();
  const r=rngFor(S.seed,'vill'),picks=shuffle(r,VPOOL.map((_,i)=>i)).slice(0,4),vhs=ISLE.B.map((b,i)=>b.t==='vh'?i:-1).filter(i=>i>=0);
  S.vill=picks.map((p,k)=>({p,h:vhs[k],fr:5,td:-1,gd:-1,req:null,gifts:[]}));
  S.inv[0]={id:'t_net0',q:1,d:10};S.inv[1]={id:'t_rod0',q:1,d:10};S.inv[2]={id:'branch',q:4};
  const c=clk();S.lastMonth=c.y*12+c.mo;S.flags.ssMail=ssKey();
  mail('Mamãe',`Meu bem! Que orgulho de você em ${S.island}! Aqui vai uma lembrança para a casa nova. Coma direito e escreva logo!`,'fu_plant');
  mail('Prefeitura da ilha',`Boas-vindas a ${S.island}! Faça ferramentas na bancada da Prefeitura ou de casa. Experimente coisas novas para ganhar Pontos da Maré e veja as tarefas do dia no celular (${ctl('phone')}).`,'bait');
  processDays();
  const home=ISLE.B.find(b=>b.t==='home');G.scene='island';G.px=(home.door.x+.5)*TS;G.py=(home.door.y+1.6)*TS;G.fx=0;G.fy=1;
  save();
}
function serialize(){const objs=[];ISLE.obj.forEach((o,i)=>{if(o)objs.push([i,o])});S.objs=objs;
  S.pos=isTour()?null:{scene:G.scene,px:Math.round(G.px),py:Math.round(G.py)};
  const json=JSON.stringify(S,(k,v)=>k.startsWith('_')?undefined:v);S.objs=null;return json}
// save health lives in transient G fields (saveOk/savedAt); the first failure in a row warns once
// backup slot SAVE_KEY+'.bak': the last good JSON, copied once per island day (processDays) and on every 10th save; dropped first if storage is full
const okSave=s=>!!s&&s.v===1&&typeof s.seed==='number'&&Array.isArray(s.inv)&&Array.isArray(s.vill);
function bakUp(j){if(S&&S.gincana)return false;try{if(j==null)j=localStorage.getItem(SAVE_KEY);if(!j)return false;const s=JSON.parse(j);if(!okSave(s)||(S&&s.seed!==S.seed))return false;localStorage.setItem(BAK_KEY,j);return true}catch(e){return false}}
function save(){if(!S||S.gincana)return;let ok=true,j=null;S.at=Date.now();try{j=serialize();try{const prev=localStorage.getItem(SAVE_KEY);if(prev&&prev!==j)localStorage.setItem(BAK_KEY,prev)}catch(_){}localStorage.setItem(SAVE_KEY,j)}catch(e){S.objs=null;try{localStorage.removeItem(BAK_KEY);if(j==null)throw e;localStorage.setItem(SAVE_KEY,j)}catch(e2){ok=false}}G.lastSave=performance.now();
  if(ok){G.saveOk=true;G.savedAt=Date.now();G.saveWarn=0;if((G.saveN=(G.saveN|0)+1)%10===0)bakUp(j)}else{G.saveOk=false;if(!G.saveWarn){G.saveWarn=1;toast('Este navegador não deixou salvar.')}}}
const hmTxt=t=>{const d=new Date(t),h=d.getHours();return `${h}:${String(d.getMinutes()).padStart(2,'0')}`};
function loadFrom(json){
  const s=JSON.parse(json);
  if(!okSave(s))throw new Error('Este arquivo não é um jogo salvo desta ilha');
  const base=newState({name:s.name,island:s.island,hemi:s.hemi,look:s.look});
  for(const k in base)if(!(k in s))s[k]=base[k];
  const LKD={glasses:'round',hat:'none',eyes:'brown'};if(!s.look||typeof s.look!=='object')s.look={skin:'#7d5236',hair:'#3b2a1e',shirt:'#3f9fd2',hairStyle:'swept'};for(const k in LKD)if(!(k in s.look))s.look[k]=LKD[k];
  const dd=s.derby=Object.assign({},base.derby,s.derby);dd.best=Object.assign({fish:0,bug:0},dd.best);dd.last=Object.assign({fish:-1,bug:-1},dd.last);s.bloom=Object.assign({},base.bloom,s.bloom);s.gig=Object.assign({},base.gig,s.gig);s.musRw=Object.assign({},base.musRw,s.musRw&&typeof s.musRw==='object'?s.musRw:{});for(const k in base.musRw)s.musRw[k]=clamp(s.musRw[k]|0,0,4);if(!s.gig.heard||typeof s.gig.heard!=='object')s.gig.heard={};const rr=s.rec=Object.assign({},base.rec,s.rec&&typeof s.rec==='object'&&!Array.isArray(s.rec)?s.rec:{});for(const k of ['fish','bug'])if(!rr[k]||typeof rr[k]!=='object'||Array.isArray(rr[k]))rr[k]={};rr.tro=Math.max(0,rr.tro|0);rr.ms=clamp(rr.ms|0,0,REC_MS.length);s.set=Object.assign({},base.set,s.set||{});if(![0,1,2,3].includes(s.set.ts))s.set.ts=1;if(!FS_STEPS.includes(s.set.fs))s.set.fs=1;
  for(const k of ['cat','catSets','flags'])if(!s[k]||typeof s[k]!=='object'||Array.isArray(s[k]))s[k]={};s.orders=Array.isArray(s.orders)?s.orders.filter(id=>IT[id]):[];
  s.inv=s.inv.map(x=>x&&IT[x.id]?x:null);while(s.inv.length<s.invSize)s.inv.push(null);
  s.stor=s.stor.filter(x=>x&&IT[x.id]);s.recipes=s.recipes.filter(k=>RECIPES[k]);
  const wr=s.wear&&typeof s.wear==='object'?s.wear:{};s.wear={};for(const k of WEAR_SLOTS){const id=wr[k],it=IT[id];s.wear[k]=it&&it.c==='cloth'&&it.slot===k?id:null}
  s.closet=Array.isArray(s.closet)?s.closet.filter(id=>IT[id]&&IT[id].c==='cloth').slice(0,CLOSET_MAX):[];
  s.name=String(s.name||'Ilhéu').slice(0,12);s.island=String(s.island||'Lagoinha').slice(0,14);
  S=s;ISLE=genWorld(S.seed,'island');
  if(Array.isArray(S.objs)){ISLE.obj.fill(null);for(const e of S.objs){if(Array.isArray(e)&&e[0]>=0&&e[0]<ISLE.obj.length&&e[1]&&typeof e[1].k==='string')ISLE.obj[e[0]]=e[1]}}
  S.objs=null;W=ISLE;G.scene='island';G.vact=null;G.tr=null;G.gig=null;G.evK=-1;
  const home=ISLE.B.find(b=>b.t==='home');
  S.vill.forEach(v=>{if(!Array.isArray(v.gifts))v.gifts=[]});G.vh=null;
  if(!S.flags.catBF){backfillCat();mail('Catálogo do Bento',`Olá, ${S.name}! Agora seu celular tem um Catálogo, que lembra todos os móveis, papéis de parede e pisos que você já teve. Peça de novo na minha loja e complete coleções para ganhar Pontos da Maré!`)}
  if(S.pos&&(S.pos.scene==='island'||S.pos.scene==='house')){G.scene=S.pos.scene;G.px=S.pos.px;G.py=S.pos.py}
  else{G.px=(home.door.x+.5)*TS;G.py=(home.door.y+1.6)*TS}
  if(G.scene==='island'&&blockedTile(Math.floor(G.px/TS),Math.floor(G.py/TS))){G.px=(home.door.x+.5)*TS;G.py=(home.door.y+1.6)*TS}
  processDays();musCheck();
}

/* =============================== ENTITIES =============================== */
const fishes=[],bugs=[],balloons=[],parts=[],shots=[],stars=[],bursts=[];
// in-place filter: no per-frame array allocation; keeps the same array instances (PW getters stay valid)
function prune(a,keep){let j=0;for(let i=0;i<a.length;i++){const o=a[i];if(keep(o))a[j++]=o}a.length=j;return a}
const notGone=o=>o.st!=='gone',tLive=o=>o.t<o.l,balLive=b=>b.t<60&&!b.popped,pLive=p=>p.l>0,shotLive=s=>s.t<.8;
const angDiff=(a,b)=>{let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d};
const angLerp=(a,b,t)=>a+angDiff(a,b)*Math.min(1,t);
const playerTile=()=>[Math.floor(G.px/TS),Math.floor(G.py/TS)];
const inHouse=()=>G.scene==='house'||G.scene==='vhouse';
const isTour=()=>!!(W&&W.kind&&W.kind.startsWith('tour'));   // classic tour and both expeditions ('tour_atoll', 'tour_caldera')
function frontDir(){const ax=G.fx,ay=G.fy;if(Math.abs(ax)>Math.abs(ay)*1.4)return [Math.sign(ax),0];if(Math.abs(ay)>Math.abs(ax)*1.4)return [0,Math.sign(ay)];return [Math.sign(ax),Math.sign(ay)]}
function frontCands(){
  const [tx,ty]=playerTile(),[dx,dy]=frontDir(),c=[[tx+dx,ty+dy]];
  if(dx&&dy)c.push([tx+dx,ty],[tx,ty+dy]);
  else if(dx===0){const f=(G.px%TS)/TS;if(f>.72)c.push([tx+1,ty+dy]);if(f<.28)c.push([tx-1,ty+dy])}
  else{const f=(G.py%TS)/TS;if(f>.72)c.push([tx+dx,ty+1]);if(f<.28)c.push([tx+dx,ty-1])}
  return c;
}
const waterLoc=t=>t===T_RIVER?'R':t===T_POND?'P':(t===T_SEA||t===T_DEEP)?'S':null;
const fishW=f=>f.p<500?10:f.p<1500?6:f.p<5000?3:f.p<10000?1.3:.55;
const fishR=o=>o.f.sz===7?16:o.f.sz===8?12:[0,5,7,9,11,13,16][o.f.sz];
function availFish(loc){const m=effMonth(),h=clk().h,rain=isRaining();return FISH.filter(f=>f.loc===loc&&inMonth(f.mo,m)&&inHour(f.hr,h)&&(!f.rain||rain))}
function nearLand(x,y,d){for(let dy=-d;dy<=d;dy++)for(let dx=-d;dx<=d;dx++)if(isLandT(terAt(x+dx,y+dy)))return true;return false}
function spawnFishAt(x,y,loc){const L=availFish(loc);if(!L.length)return null;const f=wpick(acaso,L,fishW);
  const o={x:(x+.5)*TS,y:(y+.5)*TS,f,loc,ang:acaso()*6.28,st:'swim',t:0,tx:0,ty:0,home:[x,y],al:1};pickFishTarget(o);fishes.push(o);return o}
function pickFishTarget(o){for(let k=0;k<8;k++){const x=o.home[0]+(acaso()*4-2),y=o.home[1]+(acaso()*4-2);if(waterLoc(terAt(Math.floor(x),Math.floor(y)))===o.loc){o.tx=x*TS+TS/2;o.ty=y*TS+TS/2;return}}o.tx=o.x;o.ty=o.y}
function manageFish(){
  if(inHouse()){fishes.length=0;return}
  const [px,py]=playerTile();prune(fishes,o=>o.st!=='gone'&&Math.abs(o.x/TS-px)<20&&Math.abs(o.y/TS-py)<15);
  const tour=isTour(),bb=bless('bounty')?2:0,want={S:(isRaining()?6:4)+(tour?2:0)+bb,R:3+bb,P:(tour?3:2)+bb},have={S:0,R:0,P:0};
  for(const o of fishes)have[o.loc]++;
  for(const loc of ['S','R','P']){if(have[loc]>=want[loc])continue;
    for(let k=0;k<30;k++){const x=px+rint(acaso,-13,13),y=py+rint(acaso,-10,10);
      if(waterLoc(terAt(x,y))!==loc||Math.hypot(x-px,y-py)<3)continue;if(loc==='S'&&!nearLand(x,y,3))continue;
      if(fishes.some(o=>Math.hypot(o.x/TS-x,o.y/TS-y)<2.2))continue;spawnFishAt(x,y,loc);break}}
}
function fleeFish(o){o.st='flee';o.ang=Math.atan2(o.y-G.py,o.x-G.px)}
function updateFish(dt){
  const c=G.cast;
  for(const o of fishes){o.t+=dt;
    if(o.st==='swim'){
      const dx=o.tx-o.x,dy=o.ty-o.y,d=Math.hypot(dx,dy);
      if(d<3||o.t>7){pickFishTarget(o);o.t=0}else{o.ang=angLerp(o.ang,Math.atan2(dy,dx),dt*2);const nx=o.x+Math.cos(o.ang)*13*dt,ny=o.y+Math.sin(o.ang)*13*dt;
        if(waterLoc(terAt(Math.floor(nx/TS),Math.floor(ny/TS)))===o.loc){o.x=nx;o.y=ny}else pickFishTarget(o)}
      if(c&&c.st==='float'&&!c.fish){const bx=c.x-o.x,by=c.y-o.y,bd=Math.hypot(bx,by);
        if(bd<TS*2.7&&(Math.abs(angDiff(o.ang,Math.atan2(by,bx)))<1.05||acaso()<dt*.18)){c.fish=o;o.st='approach';o.t=0}}
      if(G.run&&G.moving&&Math.hypot(G.px-o.x,G.py-o.y)<TS*2.8)fleeFish(o);
    }else if(o.st==='approach'){
      if(!c||c.fish!==o){o.st='swim';continue}
      const dx=c.x-o.x,dy=c.y-o.y,d=Math.hypot(dx,dy);o.ang=angLerp(o.ang,Math.atan2(dy,dx),dt*3);
      if(d>fishR(o)+2){o.x+=Math.cos(o.ang)*15*dt;o.y+=Math.sin(o.ang)*15*dt}
      else{o.st='nibble';o.nibs=rint(acaso,1,4);o.nt=.7+acaso()*.8}
    }else if(o.st==='nibble'){
      if(!c||c.fish!==o){fleeFish(o);continue}
      o.nt-=dt;if(o.nt<=0){if(o.nibs>0){o.nibs--;c.dip=.22;sfx('nibble');o.nt=.85+acaso()*1.2}
        else{o.st='bite';o.bt=o.f.sz>=7?.42:o.f.sz===8?.5:.6+acaso()*.18;c.under=true;sfx('bite');splash(c.x,c.y,10);vibrate(40)}}
    }else if(o.st==='bite'){o.bt-=dt;if(o.bt<=0){fleeFish(o);endCast('Escapou...')}}
    else if(o.st==='flee'){o.x+=Math.cos(o.ang)*95*dt;o.y+=Math.sin(o.ang)*95*dt;o.al-=dt*1.6;if(o.al<=0)o.st='gone'}
  }
  prune(fishes,notGone);
}
const bugW=b=>b.p<500?10:b.p<2000?4:b.p<5000?1.6:.6;
function availBugs(sp){const m=effMonth(),h=clk().h,rain=isRaining();return BUGS.filter(b=>b.sp===sp&&inMonth(b.mo,m)&&inHour(b.hr,h)&&(!b.rain||rain)&&!(rain&&b.e==='🦋'))}
function spawnBug(sp,x,y,extra){const L=availBugs(sp);if(!L.length)return null;const b=wpick(acaso,L,bugW);
  const o=Object.assign({b,sp,x:(x+.5)*TS,y:(y+.5)*TS,ox:(x+.5)*TS,oy:(y+.5)*TS,st:'idle',t:0,a:acaso()*6.28,z:sp==='fly'?18:sp==='tree'?16:0,born:G.t,al:1,hop:0},extra||{});
  bugs.push(o);return o}
function manageBugs(){
  if(inHouse()){bugs.length=0;return}
  const [px,py]=playerTile();
  prune(bugs,o=>o.st!=='gone'&&(o.sp==='wasp'||(Math.abs(o.x/TS-px)<20&&Math.abs(o.y/TS-py)<15&&G.t-o.born<180)));
  if(bugs.filter(o=>o.sp!=='wasp').length>=(isTour()?9:6)+(bless('bounty')?2:0))return;
  const sp=wpick(acaso,[['fly',5],['flower',2],['tree',3],['ground',2],['beach',1.2],['pond',.8]],x=>x[1])[0];
  for(let k=0;k<25;k++){const x=px+rint(acaso,-12,12),y=py+rint(acaso,-8,8);if(Math.hypot(x-px,y-py)<4)continue;const t=terAt(x,y),o=objAt(x,y);
    if(sp==='fly'&&t===T_GRASS&&!o){spawnBug('fly',x,y);return}
    if(sp==='flower'&&o&&o.k==='flw'&&o.st>=3&&!bugs.some(q=>q.ax===x&&q.ay===y)){const b=spawnBug('flower',x,y,{ax:x,ay:y});if(b)b.y-=4;return}
    if(sp==='tree'&&o&&o.k==='tree'&&o.g>=4&&!bugs.some(q=>q.ax===x&&q.ay===y)){spawnBug('tree',x,y,{ax:x,ay:y});return}
    if(sp==='ground'&&t===T_GRASS&&!o){spawnBug('ground',x,y);return}
    if(sp==='beach'&&t===T_SAND&&!o){spawnBug('beach',x,y);return}
    if(sp==='pond'&&t===T_POND){spawnBug('pond',x,y);return}}
}
function scare(o){if(o.st==='flee')return;o.st='flee';const a=Math.atan2(o.y-G.py,o.x-G.px);o.vx=Math.cos(a)*115;o.vy=Math.sin(a)*115}
function updateBugs(dt){
  const pm=G.moving?(G.run?2:G.sneak?0:1):0,alertR=pm===2?3.6*TS:pm===1?1.2*TS:0;
  for(const o of bugs){o.t+=dt;const dx=o.x-G.px,dy=o.y-G.py,d=Math.hypot(dx,dy);
    if(o.st==='flee'){o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=26*dt;o.al-=dt*.8;if(o.al<=0)o.st='gone';continue}
    if(o.sp==='wasp'){const a=Math.atan2(-dy,-dx);o.x+=Math.cos(a)*108*dt;o.y+=Math.sin(a)*108*dt;o.z=16+Math.sin(G.t*22)*2;
      if(d<15&&G.faint<=0&&!G.busy){sting();o.st='gone'}if(G.t-o.born>22||inHouse())o.st='gone';continue}
    if(o.b.chase){
      if(o.st==='idle'&&d<3*TS&&G.faint<=0){o.st='threat';o.t=0}
      if(o.st==='threat'&&o.t>1.4)o.st=pm>0?'chase':'idle';
      if(o.st==='chase'){const a=Math.atan2(-dy,-dx),s=pm===0?18:72;o.x+=Math.cos(a)*s*dt;o.y+=Math.sin(a)*s*dt;
        if(d<14&&G.faint<=0&&!G.busy){faint(`Você levou um susto: ${o.b.n.toLowerCase()}!`);o.st='gone'}if(d>7*TS)o.st='idle'}
      else if(o.st==='idle'&&o.t>2){o.t=0;o.a=acaso()*6.28;o.hop=.6}
      if(o.hop>0&&o.st==='idle'){o.hop-=dt;const nx=o.x+Math.cos(o.a)*20*dt,ny=o.y+Math.sin(o.a)*20*dt;if(!blockedTile(Math.floor(nx/TS),Math.floor(ny/TS))){o.x=nx;o.y=ny}}
      continue}
    if(alertR&&d<alertR){scare(o);continue}
    if((o.sp==='flower'||o.sp==='tree')&&!objAt(o.ax,o.ay)){scare(o);continue}
    if(o.sp==='fly'){o.a+=(acaso()-.5)*dt*3.5;o.x+=Math.cos(o.a)*26*dt;o.y+=Math.sin(o.a)*18*dt;
      if(Math.hypot(o.x-o.ox,o.y-o.oy)>TS*5)o.a=Math.atan2(o.oy-o.y,o.ox-o.x);o.z=18+Math.sin(G.t*3+o.ox)*5}
    else if(o.sp==='ground'||o.sp==='beach'||o.sp==='pond'){
      if(o.t>1.4+acaso()*2.5){o.t=0;o.hop=.35;o.a=acaso()*6.28}
      if(o.hop>0){o.hop-=dt;const nx=o.x+Math.cos(o.a)*42*dt,ny=o.y+Math.sin(o.a)*42*dt,tt=terAt(Math.floor(nx/TS),Math.floor(ny/TS));
        if(o.sp==='pond'?tt===T_POND:(!blockedTile(Math.floor(nx/TS),Math.floor(ny/TS)))){o.x=nx;o.y=ny}}}
    else if(o.sp==='shake'&&o.t>14)scare(o);
  }
  prune(bugs,notGone);
}
function manageBalloons(dt){
  if(inHouse())return;const h=clk().h;
  if(h>=7&&h<19&&!isRaining()){G.balT=(G.balT==null?50:G.balT)-dt;
    if(G.balT<=0){G.balT=130+acaso()*150;const dir=acaso()<.5?1:-1;balloons.push({x:G.px-dir*15*TS,y:G.py+(acaso()-.5)*7*TS,vx:dir*34,t:0,z:70,gold:acaso()<.07})}}
  for(const b of balloons){b.t+=dt;b.x+=b.vx*dt;b.z=72+Math.sin(b.t*1.7)*8}
  prune(balloons,balLive);
}
// neighbors
// seasonal drifts (petals / maple leaves / snowflakes): a fixed pool of 4 reused records, no per-frame allocation
const drifts=Array.from({length:4},()=>({on:false,x:0,y:0,vx:0,ph:0,id:'',t:0}));
function driftId(){const f=forageNow();if(!f||f.id==='sunshell')return null;if(f.id==='flake'){const w=weather();if(w!=='snow'&&w!=='cloudy')return null}return f.id}
function manageDrifts(){
  const h=clk().h,id=G.scene==='island'&&h>=6&&h<19?driftId():null;
  for(const d of drifts)if(d.on&&(!id||d.id!==id||Math.abs(d.x-G.px)>20*TS||Math.abs(d.y-G.py)>15*TS))d.on=false;
  if(!id||acaso()>=(calm()?.175:.35))return;const d=drifts.find(q=>!q.on);if(!d)return;
  const [px,py]=playerTile();for(let k=0;k<4;k++){const x=px+rint(acaso,-7,7),y=py+rint(acaso,-5,4);if(terAt(x,y)!==T_GRASS)continue;
    d.on=true;d.id=id;d.x=(x+.5)*TS;d.y=(y-1)*TS;d.vx=(acaso()-.5)*16;d.ph=acaso()*6.28;d.t=0;return}}
function updateDrifts(dt){const cm=calm();for(const d of drifts){if(!d.on)continue;d.t+=dt;if(d.t>8){d.on=false;continue}d.ph+=dt*2.2;d.x+=(d.vx+(cm?0:Math.cos(d.ph)*16))*dt;d.y+=9*dt}}
// fireflies: a fixed pool of 6 reused records, out on clear nights (catch with the net)
const flies=Array.from({length:6},()=>({on:false,x:0,y:0,ph:0,t:0}));
function fireflyNight(){const h=clk().h;return G.scene==='island'&&(h>=20||h<5)&&weather()==='sunny'}
function manageFlies(){
  const ok=fireflyNight();
  for(const f of flies)if(f.on&&(!ok||Math.abs(f.x-G.px)>18*TS||Math.abs(f.y-G.py)>14*TS))f.on=false;
  if(!ok||acaso()>=(calm()?.15:.3))return;const f=flies.find(q=>!q.on);if(!f)return;
  const [px,py]=playerTile();for(let k=0;k<4;k++){const x=px+rint(acaso,-6,6),y=py+rint(acaso,-4,3);if(terAt(x,y)!==T_GRASS)continue;
    f.on=true;f.x=(x+.5)*TS;f.y=(y+.3)*TS;f.ph=acaso()*6.28;f.t=0;return}}
function updateFlies(dt){const cm=calm();for(const f of flies){if(!f.on)continue;f.t+=dt;if(f.t>10){f.on=false;continue}f.ph+=dt*1.8;
  if(!cm){f.x+=Math.cos(f.ph)*22*dt;f.y+=Math.sin(f.ph*1.3)*12*dt}}}
function drawFlies(){for(const f of flies){if(!f.on)continue;const a=.55+Math.sin(G.t*5+f.ph)*.35;
  ctx.fillStyle=`rgba(255,240,140,${a*.28})`;circ(f.x,f.y,9);ctx.fillStyle=`rgba(255,246,170,${a})`;circ(f.x,f.y,2.6);LIGHTS.push([f.x,f.y,20])}}
function catchFly(){const [tx,ty]=netTip();for(const f of flies){if(!f.on||Math.hypot(f.x-tx,f.y-ty)>22)continue;
  f.on=false;if(!addItem('firefly',1))giveOrDrop('firefly',1);stat('fireflies');sfx('pick');puff(f.x,f.y,6,'#ffe87a');floatIcon('✨');
  if(!S.flags.tipFly){S.flags.tipFly=1;toast('✨ Você pegou um vaga-lume! Eles voam sobre a grama em noites de céu limpo.')}return true}return false}
function nearScarecrow(x,y,r){r=r||4;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const o=objAt(x+dx,y+dy);if(o&&o.k==='furn'&&o.id==='fu_scarecrow')return true}return false}
const netTip=()=>{const n=Math.hypot(G.fx,G.fy)||1;return [G.px+G.fx/n*24,G.py-14+G.fy/n*20]};
function catchDrift(){const [tx,ty]=netTip();for(const d of drifts){if(!d.on||Math.hypot(d.x-tx,d.y-ty)>22)continue;
  d.on=false;const id=d.id,it=IT[id];if(!addItem(id,1))giveOrDrop(id,1);puff(d.x,d.y,6,id==='maple'?'#e8894a':id==='flake'?'#e8f4ff':'#f7b2c8');stat('forage');sfx('pick');floatIcon(it.e);
  if(id==='flake')festFlake();
  if(!S.flags.tipForage){S.flags.tipForage=1;toast(`${it.e} Você pegou: ${it.n.toLowerCase()}! Itens da estação rendem receitas especiais. Procure o selo da estação na bancada.`)}return true}return false}
function villActors(){
  if(!G.vact)G.vact=S.vill.map(v=>{const b=ISLE.B[v.h];return {v,P:VPOOL[v.p],x:(b.door.x+.5)*TS,y:(b.door.y+1.5)*TS,tx:0,ty:0,st:'idle',t:acaso()*3,fx:0,fy:1,em:null,emt:0,step:0,home:false}});
  return G.vact;
}
function updateVill(dt){
  if(W!==ISLE)return;const h=clk().h,night=h>=22||h<6,k=dayIdx()*24+h;
  for(const a of villActors()){if(a.ik!==k){a.ik=k;a.ind=!night&&indoorNow(a.v)}a.home=night||a.ind||!!(G.vh&&G.vh.v===a.v);if(a.home||a.st==='talk')continue;a.t-=dt;if(a.emt>0)a.emt-=dt;
    if(a.st==='idle'){if(a.t<=0){const b=ISLE.B[a.v.h];
        for(let k=0;k<12;k++){const x=b.door.x+rint(acaso,-8,8),y=b.door.y+rint(acaso,-5,8);if(!blockedTile(x,y)){a.tx=(x+.5)*TS;a.ty=(y+.5)*TS;a.st='walk';a.t=9;break}}
        if(a.st!=='walk')a.t=2;if(acaso()<.35){a.em=pick(acaso,['♪','💭','✨','💤','😊','❗']);a.emt=2.4}}}
    else{const dx=a.tx-a.x,dy=a.ty-a.y,d=Math.hypot(dx,dy);
      if(d<3||a.t<=0){a.st='idle';a.t=2+acaso()*5}
      else{const nx=a.x+dx/d*38*dt,ny=a.y+dy/d*38*dt;a.fx=dx/d;a.fy=dy/d;a.step+=dt*8;
        if(!blockedTile(Math.floor(nx/TS),Math.floor(ny/TS))){a.x=nx;a.y=ny}else{a.st='idle';a.t=1}}}}
}
const ROSIE={P:{n:'Rosinha',e:'🐗',col:'#c98a7a',pitch:1.35,cp:'oink'},rosie:true,x:0,y:0,fx:0,fy:1,st:'idle',step:0};
const BUSKER={P:{n:'Lia',e:'🪶',col:'#8fa7b8',pitch:1.2,cp:'tra-la'},busker:true,x:0,y:0,fx:0,fy:1,st:'idle',step:0};
const TOURNEY={P:{n:'Marujo',e:'🦦',col:'#9a7a5a',pitch:1.1,cp:'splish'},derby:true,x:0,y:0,fx:0,fy:1,st:'idle',step:0};
// a neighbor is home for a 2-hour window each day (start 9-19, seeded) and on half of rainy hours
function indoorNow(v){const h=clk().h;if(h>=22||h<6)return false;const d=dayIdx(),s=9+Math.floor(rngFor(S.seed,'vin',d,v.p)()*11);
  return (h>=s&&h<s+2)||(isRaining()&&rngFor(S.seed,'vinr',d,h,v.p)()<.5)}
function npcs(){const L=[];if(G.scene==='vhouse'){L.push(G.vh.a);return L}if(G.scene==='house')return L;
  if(W===ISLE){for(const a of villActors())if(!a.home)L.push(a);if(rosieHere()){ROSIE.x=(ISLE.plaza.x+2.5)*TS;ROSIE.y=(ISLE.plaza.y+1.6)*TS;L.push(ROSIE)}
    if(derbyKind()){TOURNEY.x=(ISLE.plaza.x-2.5)*TS;TOURNEY.y=(ISLE.plaza.y+1.6)*TS;L.push(TOURNEY)}
    if(buskerHere()){BUSKER.x=(ISLE.plaza.x+.5)*TS;BUSKER.y=(ISLE.plaza.y-1.5)*TS;L.push(BUSKER)}}
  if(W.camper)L.push(W.camper);return L}
function npcInFront(){let best=null,bd=1e9;const fa=Math.atan2(G.fy,G.fx);
  for(const a of npcs()){const dx=a.x-G.px,dy=a.y-G.py,d=Math.hypot(dx,dy);if(d>TS*1.5)continue;if(d>18&&Math.abs(angDiff(fa,Math.atan2(dy,dx)))>1.2)continue;if(d<bd){bd=d;best=a}}return best}
// particles
function puff(x,y,n,col,o={}){if(n>3&&calm())n=3;for(let i=0;i<n;i++){const a=acaso()*6.28,s=(o.s||40)*(.4+acaso());parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.up||0),l:o.l||.6,ml:o.l||.6,c:col,r:o.r||2.5,g:o.g||0,txt:o.txt})}}
const splash=(x,y,n=8)=>puff(x,y,n,'rgba(255,255,255,.9)',{s:50,up:30,g:160,l:.5});
const sparkle=(x,y,n=6,c='#fff4a8')=>puff(x,y,n,c,{s:30,up:20,l:.8,r:2});
const dust=(x,y)=>puff(x,y,3,'rgba(160,130,90,.45)',{s:18,l:.45,r:3});
function updateParts(dt){for(const p of parts){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.vx*=.96}prune(parts,pLive);if(parts.length>400)parts.splice(0,parts.length-400)}

/* =============================== MOVEMENT =============================== */
const keys=new Set();
function inputVec(){
  let x=0,y=0;if(keys.has('ArrowLeft')||keys.has('KeyA'))x--;if(keys.has('ArrowRight')||keys.has('KeyD'))x++;if(keys.has('ArrowUp')||keys.has('KeyW'))y--;if(keys.has('ArrowDown')||keys.has('KeyS'))y++;
  let m=1;if(G.joy&&G.joy.m>.12){x=G.joy.x;y=G.joy.y;m=G.joy.m}
  const n=Math.hypot(x,y);return n<.01?null:{x:x/n,y:y/n,m};
}
// feet probe offsets (module-level: no per-call arrays). Airborne (bike hop, outdoors only) may cross water and small objects, never tall ones or the map edge
const CS_OFF=[[8,0],[-8,0],[0,4],[0,-6],[5.6,3],[-5.6,3],[5.6,-5],[-5.6,-5]];
function canStand(x,y,hopping=false){
  const air=hopping&&!inHouse();
  for(let k=0;k<8;k++){const q=CS_OFF[k],tx=Math.floor((x+q[0])/TS),ty=Math.floor((y+q[1])/TS);
    if(air){if(!inb(tx,ty))return false;const o=objAt(tx,ty);if(o&&(o.k==='bld'||o.k==='tree'||o.k==='palm'||o.k==='rock'))return false}
    else if(blockedTile(tx,ty))return false}
  return true;
}
function hopBike(){
  const tool=eqTool();
  if(!tool||IT[tool.id].tool!=='bike')return false;
  if((G.hopZ||0)<=0.1){
    const isStunt=tool.id==='t_bike_stunt';
    G.hopVy=isStunt?175:135;
    G.hopZ=1;
    sfx('hop');
    puff(G.px,G.py,4,'#e0d0b0',{s:25,l:.3});
    return true;
  }
  return false;
}
function updatePlayer(dt){
  if(G.faint>0){G.faint-=dt;if(G.faint<=0)wakeUp();G.moving=false;return}
  if(G.pose>0)G.pose-=dt;if(G.swing>0)G.swing-=dt;
  const curTool=eqTool(),onBike=curTool&&IT[curTool.id].tool==='bike';
  const isStunt=onBike&&curTool.id==='t_bike_stunt';
  if(G.hopZ>0||G.hopVy){
    G.hopZ=(G.hopZ||0)+(G.hopVy||0)*dt;
    G.hopVy=(G.hopVy||0)-380*dt;
    if(G.hopZ<=0){G.hopZ=0;G.hopVy=0;sfx('land');dust(G.px,G.py);
      // landed in water / on a blocked tile: back to the last solid ground in this world
      const LG=G.lastGround;if(!inHouse()&&LG.w===W&&!canStand(G.px,G.py,false)){G.px=LG.x;G.py=LG.y;splash(G.px,G.py-6,6)}}
  }
  if(!(G.hopZ>0)&&!inHouse()&&canStand(G.px,G.py,false)){const LG=G.lastGround;LG.x=G.px;LG.y=G.py;LG.w=W}
  const v=(G.busy||G.pose>0||G.swing>0||panelOpen())?null:inputVec();G.moving=false;
  if(!v){G.step=0;return}
  if(G.cast)cancelCast();
  G.fx=v.x;G.fy=v.y;
  const sneak=!onBike&&(keys.has('ControlLeft')||keys.has('ControlRight')||(G.joy&&G.joy.m>.12&&G.joy.m<.45));
  const run=!onBike&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||G.runT)&&!sneak;G.run=run;G.sneak=sneak;
  const baseSp=onBike?(isStunt?11.2:9.6)*(invCount('bike_bell')?1.12:1):(run?5.4:sneak?1.3:2.9);
  const sp=baseSp*TS*(G.stung?.85:1);
  const isAir=(G.hopZ||0)>4;
  let moved=false;const nx=G.px+v.x*sp*dt,ny=G.py+v.y*sp*dt;
  if(canStand(nx,G.py,isAir)){G.px=nx;moved=true}if(canStand(G.px,ny,isAir)){G.py=ny;moved=true}
  G.moving=moved;
  if(moved){
    G.step+=dt*(onBike?18:run?14:9);
    if(onBike){
      if(acaso()<dt*12){
        const ter=terAt(Math.floor(G.px/TS),Math.floor(G.py/TS));
        puff(G.px-G.fx*8,G.py-G.fy*8,2,ter===T_SAND?'#e2c69c':ter===T_GRASS?'#84b868':'rgba(160,130,90,.45)',{s:16,l:.35});
      }
    }else if(run&&acaso()<dt*9)dust(G.px,G.py);
  }
  if(v.y<-.6)tryDoor();
  if(G.scene==='house'){const L=HOUSE_LV[S.houseLv];if(G.py>=L.h*TS+4)exitHouse()}
  else if(G.scene==='vhouse'){const L=HOUSE_LV[G.vh.room.lv];if(G.py>=L.h*TS+4)exitVHouse()}
}
function tryDoor(){if(inHouse())return;const [tx,ty]=playerTile(),o=objAt(tx,ty-1);if(o&&o.k==='bld'){const b=W.B[o.b];if(b.door.x===tx&&b.door.y===ty)enterBuilding(b)}}
function updateCam(dt){
  const vw=CW/Z,vh=CH/Z;let tx=G.px-vw/2,ty=G.py-vh/2-12;
  if(inHouse()){const L=HOUSE_LV[G.scene==='vhouse'?G.vh.room.lv:S.houseLv],rw=L.w*TS,top=-2.4*TS,rh=L.h*TS-top+TS;
    tx=rw<vw?(rw-vw)/2:clamp(tx,-TS,rw-vw+TS);ty=rh<vh?top+(rh-vh)/2:clamp(ty,top-TS,L.h*TS+TS-vh)}
  else{tx=clamp(tx,0,W.W*TS-vw);ty=clamp(ty,0,W.H*TS-vh)}
  const k=G.snapCam?1:1-Math.exp(-dt*7);G.snapCam=false;G.cam.x=lerp(G.cam.x,tx,k);G.cam.y=lerp(G.cam.y,ty,k);
}

/* =============================== RENDER =============================== */
const cv=$('cena'),ctx=cv.getContext('2d');
let CW=innerWidth,CH=innerHeight,DPR=1,Z=1,P=null,LIGHTS=[];
const EMOJI_FONT='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const UIF='ui-rounded,"Segoe UI Rounded","Arial Rounded MT Bold","Segoe UI",system-ui,sans-serif';
function resize(){DPR=NITIDEZ;CW=innerWidth;CH=innerHeight;{const w=Math.round(CW*DPR),h=Math.round(CH*DPR);if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h}{const r=$('radarMap'),n=Math.round(110*DPR);if(r&&r.width!==n){r.width=r.height=n;RD.last=-9}}const z0=Z;Z=clamp(Math.min(CW/(13*TS),CH/(9*TS)),1,2.1);if(DPR!==RS.dpr||Z!==z0){RS.dpr=DPR;EMO.clear()}G.snapCam=true}
// emoji sprites are rebuilt only when DPR or zoom really change; window resize bursts (mobile address bar) coalesce into one frame
const RS={dpr:0,raf:0};function queueResize(){if(!RS.raf)RS.raf=requestAnimationFrame(()=>{RS.raf=0;resize()})}
const EMO=new Map();
function emo(ch,size){const sc=Math.min(4,Math.ceil(DPR*Z*2)/2),k=ch+'|'+size+'|'+sc;let c=EMO.get(k);
  if(!c){if(EMO.size>700)EMO.clear();const p=Math.ceil(size*sc*1.3);c=document.createElement('canvas');c.width=c.height=p;const g=c.getContext('2d');
    g.font=`${size*sc}px ${EMOJI_FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(ch,p/2,p/2+size*sc*.07);c._s=size*1.3;EMO.set(k,c)}return c}
function drawEmo(ch,x,y,size,a=1){const c=emo(ch,size);if(a<1)ctx.globalAlpha=a;ctx.drawImage(c,x-c._s/2,y-c._s/2,c._s,c._s);if(a<1)ctx.globalAlpha=1}
const ell=(x,y,rx,ry)=>{ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,6.2832);ctx.fill()};
const circ=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,Math.max(.1,r),0,6.2832);ctx.fill()};
function rrect(x,y,w,h,r,g=ctx){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fill()}
const isNightLight=()=>{const h=clk().h;return h>=18||h<6};
function palette(){const m=effMonth(),snow=m===12||m<=2;
  const g=snow?['#eef4f6','#e1ebf0','#b8c8d2']:m>=3&&m<=5?['#86d06a','#7bc45f','#5b9c47']:m>=6&&m<=8?['#62bd52','#57b04a','#3f8a3b']:m===9?['#80bf55','#75b34c','#548c3c']:m===10?['#a2bd52','#96b14b','#6f8a3a']:['#b7aa58','#aa9d50','#857a3d'];
  return {deep:'#3a8fc7',sea:'#5bbfe6',surf:'#8fdcf2',sand:'#f1dfa6',sand2:'#e3cc8a',grass:g[0],grass2:g[1],lip:g[2],river:'#69c8ec',dirt:snow?'#e2d7c6':'#dcbf8c',dirt2:snow?'#d3c6b2':'#c9a870',snow,m}}
const groundSig=()=>palette().grass+'|'+(isTour()?'t':'i');
function blob(g,w,test,color,rad,oy=0){g.fillStyle=color;const R=rad*TS;g.beginPath();
  for(let y=0;y<w.H;y++)for(let x=0;x<w.W;x++){if(!test(w.ter[y*w.W+x]))continue;const cx=(x+.5)*TS,cy=(y+.5)*TS+oy;g.moveTo(cx+R,cy);g.arc(cx,cy,R,0,6.2832);
    const rt=x+1<w.W&&test(w.ter[y*w.W+x+1]),dn=y+1<w.H&&test(w.ter[(y+1)*w.W+x]);if(rt)g.rect(cx,cy-R,TS,2*R);if(dn)g.rect(cx-R,cy,2*R,TS);if(rt&&dn&&test(w.ter[(y+1)*w.W+x+1]))g.rect(cx,cy,TS,TS)}
  g.fill()}
function buildGround(w){
  const p=palette(),c=document.createElement('canvas');c.width=w.W*TS;c.height=w.H*TS;const g=c.getContext('2d');
  g.fillStyle=p.deep;g.fillRect(0,0,c.width,c.height);
  blob(g,w,t=>t!==T_DEEP,p.sea,.72);
  blob(g,w,t=>t!==T_DEEP&&t!==T_SEA,p.surf,.98);
  blob(g,w,t=>t!==T_DEEP&&t!==T_SEA,p.sand,.62);
  blob(g,w,t=>t===T_RIVER||t===T_POND||t===T_BRIDGE,p.river,.58);
  blob(g,w,t=>t===T_GRASS||t===T_PATH,p.lip,.6,5);
  blob(g,w,t=>t===T_GRASS||t===T_PATH,p.grass,.58);
  blob(g,w,t=>t===T_PATH,p.dirt,.5);
  const r=mulberry(w.seed^77);
  for(let y=0;y<w.H;y++)for(let x=0;x<w.W;x++){const t=w.ter[y*w.W+x],X=x*TS,Y=y*TS;
    if(t===T_GRASS&&r()<.45){g.strokeStyle=r()<.5?p.lip:p.grass2;g.lineWidth=1.6;g.beginPath();const bx=X+4+r()*22,by=Y+8+r()*20;g.moveTo(bx,by);g.lineTo(bx+2,by-5);g.moveTo(bx+4,by);g.lineTo(bx+5,by-4);g.stroke()}
    else if(t===T_SAND&&r()<.6){g.fillStyle=p.sand2;for(let k=0;k<3;k++){g.beginPath();g.arc(X+r()*TS,Y+r()*TS,1+r(),0,6.3);g.fill()}}
    else if(t===T_PATH&&r()<.5){g.fillStyle=p.dirt2;g.beginPath();g.ellipse(X+6+r()*20,Y+6+r()*20,2.5+r()*2,1.6+r(),0,0,6.3);g.fill()}
    if(t===T_GRASS){const gh=((x*73856093)^(y*19349663)^0x9a3f)>>>0;
      for(let k=0;k<2;k++){if(((gh>>(k*6+1))%3)===0)continue;const tx=X+5+((gh>>(k*5+2))%22),ty=Y+11+((gh>>(k*7+3))%17);g.strokeStyle=k?p.grass2:p.lip;g.lineWidth=1.4;g.beginPath();g.moveTo(tx,ty);g.lineTo(tx-2,ty-6);g.moveTo(tx+2,ty);g.lineTo(tx+2,ty-7);g.moveTo(tx+4,ty);g.lineTo(tx+6,ty-5);g.stroke();g.strokeStyle='rgba(255,255,255,.24)';g.lineWidth=1;g.beginPath();g.moveTo(tx+2,ty);g.lineTo(tx+2,ty-7);g.stroke()}
      if(gh%11===0){const px=X+6+((gh>>8)%20),py=Y+7+((gh>>13)%20),pr=1.2+((gh>>5)%3)*.45;g.fillStyle='rgba(0,0,0,.19)';g.beginPath();g.ellipse(px,py+1,pr*1.15,pr*.7,0,0,6.3);g.fill();g.fillStyle='#a79b84';g.beginPath();g.ellipse(px,py,pr*1.15,pr*.75,0,0,6.3);g.fill();g.fillStyle='rgba(255,255,255,.24)';g.beginPath();g.ellipse(px-pr*.35,py-pr*.3,pr*.45,pr*.28,0,0,6.3);g.fill()}
      if(!p.snow&&gh%17===0){const fx=X+7+((gh>>9)%18),fy=Y+8+((gh>>14)%18);g.fillStyle=['#ffffff','#f7c8dc','#ffe27a'][gh%3];for(let k=0;k<4;k++){const a=k/4*6.283;g.beginPath();g.arc(fx+Math.cos(a)*1.9,fy+Math.sin(a)*1.9,1.35,0,6.3);g.fill()}g.fillStyle='#e8a020';g.beginPath();g.arc(fx,fy,1.1,0,6.3);g.fill();g.fillStyle='rgba(255,255,255,.24)';g.beginPath();g.arc(fx-.4,fy-.4,.45,0,6.3);g.fill()}}
    if(t===T_SAND){const sh=((x*73856093)^(y*19349663)^0x3d7)>>>0;if(sh%9===0){const px=X+6+((sh>>7)%20),py=Y+7+((sh>>12)%20);g.fillStyle='rgba(0,0,0,.19)';g.beginPath();g.ellipse(px,py+1,2.4,1.5,0,0,6.3);g.fill();g.fillStyle=sh%2?'#fff3d6':'#e8b4b8';g.beginPath();g.ellipse(px,py,2.4,1.55,0,0,6.3);g.fill();g.fillStyle='rgba(255,255,255,.24)';g.beginPath();g.ellipse(px-.7,py-.5,1,.6,0,0,6.3);g.fill()}}
    if(t===T_PATH){const th=((x*73856093)^(y*19349663)^0x51ab)>>>0;
      for(let k=0;k<3;k++){const px=X+5+((th>>(k*5))%22),py=Y+6+((th>>(k*5+3))%20),pr=1.3+((th>>(k*4+1))%3)*.5;g.fillStyle='rgba(0,0,0,.19)';g.beginPath();g.ellipse(px,py+1,pr*1.15,pr*.7,0,0,6.3);g.fill();g.fillStyle=k%2?'#b3a284':'#9c8f74';g.beginPath();g.ellipse(px,py,pr*1.15,pr*.75,0,0,6.3);g.fill();g.fillStyle='rgba(255,255,255,.24)';g.beginPath();g.ellipse(px-pr*.35,py-pr*.3,pr*.45,pr*.28,0,0,6.3);g.fill()}
      const edge=(dx,dy)=>{const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w.W||ny>=w.H)return false;const nt=w.ter[ny*w.W+nx];return nt!==T_PATH&&nt!==T_BRIDGE};
      const stone=(sx,sy)=>{g.fillStyle='rgba(0,0,0,.19)';g.beginPath();g.ellipse(sx,sy+1,3.1,2,0,0,6.3);g.fill();g.fillStyle='#a79b84';g.beginPath();g.ellipse(sx,sy,3.1,2.1,0,0,6.3);g.fill();g.fillStyle='rgba(255,255,255,.24)';g.beginPath();g.ellipse(sx-1,sy-.7,1.3,.8,0,0,6.3);g.fill()};
      if(edge(0,-1)){stone(X+8+((th>>6)%8),Y+2.5);stone(X+22+((th>>9)%6),Y+2.5)}
      if(edge(0,1)){stone(X+9+((th>>12)%7),Y+TS-2.5);stone(X+23+((th>>15)%5),Y+TS-2.5)}
      if(edge(-1,0)){stone(X+2.5,Y+9+((th>>18)%6));stone(X+2.5,Y+23+((th>>21)%5))}
      if(edge(1,0)){stone(X+TS-2.5,Y+8+((th>>8)%7));stone(X+TS-2.5,Y+22+((th>>11)%6))}}
    if(t===T_BRIDGE){g.fillStyle='#b98250';g.fillRect(X-2,Y+5,TS+4,TS-10);g.fillStyle='#9a6a3e';for(let k=4;k<TS;k+=7)g.fillRect(X+k,Y+5,1.5,TS-10);g.fillStyle='#7a5230';g.fillRect(X-2,Y+3,TS+4,3);g.fillRect(X-2,Y+TS-6,TS+4,3);
      g.fillStyle='rgba(255,255,255,.24)';g.fillRect(X-2,Y+6,TS+4,1.1);g.fillStyle='rgba(0,0,0,.19)';g.fillRect(X-2,Y+TS-7.5,TS+4,1.2);
      const th=((x*73856093)^(y*19349663)^0x7c3)>>>0;g.strokeStyle='rgba(122,82,48,.45)';g.lineWidth=.8;g.beginPath();for(let k=0;k<3;k++){const gy=Y+10+((th>>(k*4))%12),gx=X+3+((th>>(k*5+2))%10);g.moveTo(gx,gy);g.lineTo(gx+7+((th>>(k*3))%6),gy)}g.stroke();
      g.fillStyle='rgba(40,24,12,.55)';for(let k=4;k<TS;k+=7){g.beginPath();g.arc(X+k+.7,Y+7.5,1,0,6.3);g.fill();g.beginPath();g.arc(X+k+.7,Y+TS-7.5,1,0,6.3);g.fill()}
      g.fillStyle='rgba(255,255,255,.24)';for(let k=4;k<TS;k+=7){g.beginPath();g.arc(X+k+.3,Y+7.1,.45,0,6.3);g.fill()}}}
  if(w.dock){const d=w.dock;for(let k=1;k<=5;k++){const x=d.door.x,y=d.door.y+k;if(y>=w.H||!isWaterT(w.ter[y*w.W+x]))continue;
      g.fillStyle='#b98250';g.fillRect(x*TS+3,y*TS,TS-6,TS);g.fillStyle='#9a6a3e';for(let j=4;j<TS;j+=7)g.fillRect(x*TS+3,y*TS+j,TS-6,1.5);
      // dock pier polish (run2h gfx8): HL top sheen + HD bottom shade on the planks, seeded wood grain + nail glints (hash per tile, no flicker)
      g.fillStyle='rgba(255,255,255,.24)';g.fillRect(x*TS+3,y*TS+1,TS-6,1.1);g.fillStyle='rgba(0,0,0,.19)';g.fillRect(x*TS+3,y*TS+TS-2.2,TS-6,1.2);
      const dth=((x*73856093)^(y*19349663)^0x9d2)>>>0;g.strokeStyle='rgba(122,82,48,.45)';g.lineWidth=.8;g.beginPath();for(let j=0;j<3;j++){const gy=y*TS+7+((dth>>(j*4))%18),gx=x*TS+6+((dth>>(j*5+2))%9);g.moveTo(gx,gy);g.lineTo(gx+8+((dth>>(j*3))%6),gy)}g.stroke();
      g.fillStyle='rgba(40,24,12,.55)';for(let j=4;j<TS;j+=7){g.beginPath();g.arc(x*TS+6.7,y*TS+j+.7,1,0,6.3);g.fill();g.beginPath();g.arc(x*TS+TS-6.7,y*TS+j+.7,1,0,6.3);g.fill()}
      g.fillStyle='rgba(255,255,255,.24)';for(let j=4;j<TS;j+=7){g.beginPath();g.arc(x*TS+6.3,y*TS+j+.3,.45,0,6.3);g.fill();g.beginPath();g.arc(x*TS+TS-7.1,y*TS+j+.3,.45,0,6.3);g.fill()}
      // rope-wrapped posts (run2h gfx8): post body keeps its footprint, gains HL/HD edges + two tan rope bands with HD underlines
      for(const px0 of [x*TS+1,x*TS+TS-5]){g.fillStyle='#7a5230';g.fillRect(px0,y*TS+TS-4,4,8);g.fillStyle='rgba(255,255,255,.24)';g.fillRect(px0,y*TS+TS-4,1.1,8);g.fillStyle='rgba(0,0,0,.19)';g.fillRect(px0+2.9,y*TS+TS-4,1.1,8);
        g.fillStyle='#d9b77c';g.fillRect(px0-.6,y*TS+TS-2.6,5.2,1.5);g.fillRect(px0-.6,y*TS+TS+.6,5.2,1.5);g.fillStyle='rgba(0,0,0,.19)';g.fillRect(px0-.6,y*TS+TS-1.1,5.2,.6);g.fillRect(px0-.6,y*TS+TS+2.1,5.2,.6);g.fillStyle='rgba(255,255,255,.24)';g.fillRect(px0-.6,y*TS+TS-2.6,5.2,.55);g.fillRect(px0-.6,y*TS+TS+.6,5.2,.55)}}}
  if(!w.kind.startsWith('tour')&&w.plaza){const X=(w.plaza.x)*TS,Y=(w.plaza.y)*TS;g.fillStyle=p.dirt2;g.beginPath();g.arc(X,Y,TS*1.5,0,6.3);g.fill();g.fillStyle=p.dirt;g.beginPath();g.arc(X,Y,TS*1.2,0,6.3);g.fill();
    g.fillStyle=p.dirt2;for(let k=0;k<8;k++){const a=k/8*6.283;g.beginPath();g.arc(X+Math.cos(a)*TS*.8,Y+Math.sin(a)*TS*.8,4,0,6.3);g.fill()}
    for(let k=0;k<14;k++){const a=k/14*6.283+.22,sx=X+Math.cos(a)*TS*1.38,sy=Y+Math.sin(a)*TS*1.38;g.fillStyle='rgba(0,0,0,.19)';g.beginPath();g.ellipse(sx,sy+1,3.4,2.1,0,0,6.3);g.fill();g.fillStyle='#a79b84';g.beginPath();g.ellipse(sx,sy,3.4,2.2,0,0,6.3);g.fill();g.fillStyle='rgba(255,255,255,.24)';g.beginPath();g.ellipse(sx-1.1,sy-.8,1.4,.85,0,0,6.3);g.fill()}}
  return c;
}
// dock & boats polish (run2h gfx8): a moored rowboat + a channel buoy bob gently at the pier end
// (continuous G.t sine, same motion language as balloons/drifts — no calm/reduced-motion gating),
// with striped hull/buoy, an HL rim + HD shade in the game's volume language, a rope line back to
// the pier post, and soft reflection ripples expanding on a deterministic phase under both.
function drawDockFx(){const d=W.dock;if(!d)return;let endK=0;for(let k=1;k<=5;k++){const y=d.door.y+k;if(y<W.H&&isWaterT(W.ter[y*W.W+d.door.x]))endK=k}
  if(!endK)return;const px=(d.door.x+.5)*TS,ey=(d.door.y+endK+.5)*TS,eyT=d.door.y+endK;
  if(px+120<G.cam.x||px-120>G.cam.x+CW/Z||ey+50<G.cam.y||ey-50>G.cam.y+CH/Z)return;
  // side placement follows the actual water at the pier end (seed-dependent shoreline): the boat
  // takes the first side with two water tiles, the buoy the opposite water side or beyond the boat
  const wAt=tx=>tx>=0&&tx<W.W&&isWaterT(W.ter[eyT*W.W+tx]);
  const bs=wAt(d.door.x+1)&&wAt(d.door.x+2)?1:wAt(d.door.x-1)&&wAt(d.door.x-2)?-1:0;
  const us=bs&&wAt(d.door.x-bs)?-bs:bs&&wAt(d.door.x+bs*3)?bs:0;
  if(!bs&&!us)return;
  const bob=Math.sin(G.t*1.6)*1.8,bob2=Math.sin(G.t*1.9+1.7)*1.5,bx=px+bs*TS*1.3,by=ey-2+bob,ux=!us?0:us!==bs?px+us*TS*1.15:px+bs*TS*2.95,uy=ey+4+bob2;
  // reflection ripples: two expanding HL ellipses per float, phase offset per float (deterministic, no flicker)
  const floats=[];if(bs)floats.push([bx,by+9,26,0]);if(us)floats.push([ux,uy+8,13,.45]);
  for(const [rx,ry,rw,off] of floats){for(let k=0;k<2;k++){const ph=(G.t*.45+off+k*.5)%1;ctx.strokeStyle=`rgba(255,255,255,${.20*(1-ph)})`;ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(rx,ry,4+ph*rw,(4+ph*rw)*.30,0,0,6.283);ctx.stroke()}}
  if(bs){ // mooring rope from the pier-end post to the boat bow
  ctx.strokeStyle='rgba(90,65,35,.55)';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(px+bs*13,ey-12);ctx.quadraticCurveTo((px+bs*13+bx-bs*21)/2,ey-16,bx-bs*21,by-4);ctx.stroke()}
  if(us){ // buoy: red/white striped body, HL sheen, HD waterline shade, amber top light
  ctx.fillStyle='rgba(20,45,70,.20)';ell(ux,uy+7,9,2.8);
  ctx.save();ctx.beginPath();ctx.ellipse(ux,uy,7,8,0,0,6.283);ctx.clip();ctx.fillStyle='#e2474b';ctx.fillRect(ux-7,uy-8,14,16);ctx.fillStyle='#fffaf0';ctx.fillRect(ux-7,uy-2.5,14,5);ctx.fillStyle='rgba(0,0,0,.19)';ctx.fillRect(ux-7,uy+4.5,14,3.5);ctx.restore();
  ctx.strokeStyle='rgba(90,20,25,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(ux,uy,7,8,0,0,6.283);ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.24)';ell(ux-2.6,uy-4.6,2.2,3);
  ctx.fillStyle='#7a5230';ctx.fillRect(ux-1,uy-11,2,3.4);ctx.fillStyle='#f5cf3b';circ(ux,uy-12.2,1.9);ctx.fillStyle='rgba(255,255,255,.55)';circ(ux-.6,uy-12.8,.6)}
  if(!bs)return;
  // rowboat: teal hull with white + gold stripes, HL rim, HD bottom, bench + oar
  ctx.fillStyle='rgba(20,45,70,.22)';ell(bx,by+9,24,4);
  const hull=()=>{ctx.beginPath();ctx.moveTo(bx-23,by-6);ctx.lineTo(bx+23,by-6);ctx.lineTo(bx+16,by+7);ctx.lineTo(bx-16,by+7);ctx.closePath()};
  hull();ctx.fillStyle='#3f9fd2';ctx.fill();ctx.save();hull();ctx.clip();ctx.fillStyle='#fffaf0';ctx.fillRect(bx-23,by-1.5,46,3);ctx.fillStyle='#f5cf3b';ctx.fillRect(bx-23,by+2.6,46,1.7);ctx.fillStyle='rgba(0,0,0,.19)';ctx.fillRect(bx-23,by+4.8,46,2.4);ctx.restore();
  hull();ctx.strokeStyle='rgba(20,60,90,.40)';ctx.lineWidth=1;ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.24)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(bx-22,by-5.4);ctx.lineTo(bx+22,by-5.4);ctx.stroke();
  ctx.fillStyle='#2f7fb2';ctx.beginPath();ctx.ellipse(bx,by-6,19,3.4,0,0,6.283);ctx.fill();
  ctx.fillStyle='#b98250';ctx.fillRect(bx-13,by-7.4,26,2.4);ctx.fillStyle='rgba(255,255,255,.24)';ctx.fillRect(bx-13,by-7.4,26,.8);
  ctx.strokeStyle='#8a5a33';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(bx+6,by-6);ctx.lineTo(bx+17,by+4);ctx.stroke();ctx.fillStyle='#a7794a';ell(bx+18.5,by+5.5,3.4,1.8)}
// ambient motes (run2h gfx9): floating pollen by day and soft firefly motes by night, anchored
// near trees/palms and along shorelines. Every mote's anchor, phase and drift are hash-seeded per
// tile + mote index (deterministic, no flicker, no RNG-stream use) and motion runs on continuous
// G.t sines (no calm/reduced-motion gating, per Nathan's motion rule). Viewport tiles only, at
// most 3 motes per anchor tile, so frame cost stays low. Purely decorative: motes are never
// pushed into the catchable flies/drifts pools and touch no mechanics.
function drawMotes(x0,x1,y0,y1){const hr=clk().h,night=hr>=19||hr<5;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W.W+x,o=W.obj[i],t=W.ter[i];
    let kind=0,bx=0,by=0; // 1 = tree/palm canopy, 2 = shoreline
    if(o&&(o.k==='tree'||o.k==='palm')){kind=1;bx=(x+.5)*TS;by=y*TS+9}
    else{const shore=t===T_SAND||isWaterT(t);if(!shore)continue;
      const adj=(dx,dy)=>{const nx=x+dx,ny=y+dy;return nx>=0&&ny>=0&&nx<W.W&&ny<W.H&&(isWaterT(W.ter[ny*W.W+nx])!==isWaterT(t))};
      if(!(adj(0,-1)||adj(0,1)||adj(-1,0)||adj(1,0)))continue;kind=2;bx=(x+.5)*TS;by=(y+.5)*TS}
    const n=kind===1?3:2;
    for(let k=0;k<n;k++){const h=((x*73856093)^(y*19349663)^(k*0x9e37b1)^0x51f7)>>>0;if(kind===2&&(h%2))continue;
      const ph=(h%628)/100,ox=((h>>5)%25)-12,oy=((h>>11)%15)-4;
      const mx=bx+ox+Math.sin(G.t*.34+ph)*5.5+Math.sin(G.t*.13+ph*1.7)*2.5;
      const my=by+oy+Math.cos(G.t*.27+ph*1.3)*3.5+Math.sin(G.t*.09+ph)*1.5;
      const tw=.5+.5*Math.sin(G.t*1.05+ph*2.1),a=(night?.30+.38*tw:.22+.30*tw);
      if(night){ctx.fillStyle=`rgba(255,240,140,${a*.20})`;circ(mx,my,5.2);ctx.fillStyle=`rgba(235,255,175,${a})`;circ(mx,my,1.5);ctx.fillStyle='rgba(255,255,255,.24)';circ(mx-.5,my-.5,.55)}
      else{ctx.fillStyle=`rgba(255,244,170,${a})`;circ(mx,my,1.35);ctx.fillStyle='rgba(255,255,255,.24)';circ(mx-.45,my-.45,.5)}}}}
function waterFx(x0,x1,y0,y1){ctx.strokeStyle='rgba(255,255,255,.38)';ctx.lineWidth=1.4;ctx.beginPath();
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const t=W.ter[y*W.W+x];if(!isWaterT(t))continue;const h=(x*73856093^y*19349663)>>>0;if(h%3)continue;
    const ph=(G.t*.6+(h%100)/100)%1,X=x*TS+(h>>4)%22+4+Math.sin(G.t+h)*2,Y=y*TS+(h>>9)%22+6;if(ph>.6)continue;const w=4+ph*6;ctx.moveTo(X-w,Y);ctx.quadraticCurveTo(X,Y-3,X+w,Y)}
  ctx.stroke();
  // shore foam (style cycle 80): a soft pulsing foam lip hugs each water edge where it meets land, giving the sea, rivers and ponds a finished shoreline
  if(!calm()){ctx.lineWidth=1.8;ctx.lineCap='round';
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(!isWaterT(W.ter[y*W.W+x]))continue;const X=x*TS,Y=y*TS,pu=.5+.5*Math.sin(G.t*1.2+x*1.15+y*.75);
      const land=(dx,dy)=>{const nx=x+dx,ny=y+dy;return nx<0||ny<0||nx>=W.W||ny>=W.H||!isWaterT(W.ter[ny*W.W+nx])};
      if(!(land(0,-1)||land(0,1)||land(-1,0)||land(1,0)))continue;
      ctx.strokeStyle=`rgba(255,255,255,${.34+.24*pu})`;ctx.beginPath();
      if(land(0,-1)){ctx.moveTo(X+5,Y+2.5);ctx.quadraticCurveTo(X+TS/2,Y+5.5,X+TS-5,Y+2.5)}
      if(land(0,1)){ctx.moveTo(X+5,Y+TS-2.5);ctx.quadraticCurveTo(X+TS/2,Y+TS-5.5,X+TS-5,Y+TS-2.5)}
      if(land(-1,0)){ctx.moveTo(X+2.5,Y+5);ctx.quadraticCurveTo(X+5.5,Y+TS/2,X+2.5,Y+TS-5)}
      if(land(1,0)){ctx.moveTo(X+TS-2.5,Y+5);ctx.quadraticCurveTo(X+TS-5.5,Y+TS/2,X+TS-2.5,Y+TS-5)}
      ctx.stroke();
      // brighter shore-foam shimmer (run2h gfx2): a second, thinner HL arc inset on the water side, breathing on the same per-tile phase (deterministic, no flicker)
      ctx.strokeStyle=`rgba(255,255,255,${.14+.16*pu})`;ctx.lineWidth=1;ctx.beginPath();
      if(land(0,-1)){ctx.moveTo(X+8,Y+6);ctx.quadraticCurveTo(X+TS/2,Y+8.5,X+TS-8,Y+6)}
      if(land(0,1)){ctx.moveTo(X+8,Y+TS-6);ctx.quadraticCurveTo(X+TS/2,Y+TS-8.5,X+TS-8,Y+TS-6)}
      if(land(-1,0)){ctx.moveTo(X+6,Y+8);ctx.quadraticCurveTo(X+8.5,Y+TS/2,X+6,Y+TS-8)}
      if(land(1,0)){ctx.moveTo(X+TS-6,Y+8);ctx.quadraticCurveTo(X+TS-8.5,Y+TS/2,X+TS-6,Y+TS-8)}
      ctx.stroke();ctx.lineWidth=1.8}}
  const hr=clk().h;if(!calm()&&hr>=6&&hr<19){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(!isWaterT(W.ter[y*W.W+x]))continue;const h=(x*73856093^y*19349663^0x5bd1)>>>0;if(h%5)continue;
    const tw=(Math.sin(G.t*2.4+h)+1)/2;if(tw<.22)continue;const X=x*TS+6+(h>>5)%20,Y=y*TS+6+(h>>11)%20,r=1.2+tw*3;
    ctx.strokeStyle=`rgba(255,255,235,${.30+tw*.55})`;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(X-r,Y);ctx.lineTo(X+r,Y);ctx.moveTo(X,Y-r);ctx.lineTo(X,Y+r);ctx.moveTo(X-r*.55,Y-r*.55);ctx.lineTo(X+r*.55,Y+r*.55);ctx.moveTo(X+r*.55,Y-r*.55);ctx.lineTo(X-r*.55,Y+r*.55);ctx.stroke();ctx.fillStyle=`rgba(255,255,255,${.24+tw*.4})`;ctx.beginPath();ctx.arc(X,Y,.9+tw*.8,0,6.283);ctx.fill()}}
  if(!calm()&&(hr>=19||hr<6)){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(!isWaterT(W.ter[y*W.W+x]))continue;const h=(x*73856093^y*19349663^0x9e37)>>>0;if(h%5)continue;
    const tw=(Math.sin(G.t*2.4+h)+1)/2;if(tw<.22)continue;const X=x*TS+6+(h>>5)%20,Y=y*TS+6+(h>>11)%20,r=1.2+tw*2.8;
    ctx.strokeStyle=`rgba(185,212,255,${.28+tw*.5})`;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(X-r,Y);ctx.lineTo(X+r,Y);ctx.moveTo(X,Y-r);ctx.lineTo(X,Y+r);ctx.moveTo(X-r*.55,Y-r*.55);ctx.lineTo(X+r*.55,Y+r*.55);ctx.moveTo(X+r*.55,Y-r*.55);ctx.lineTo(X-r*.55,Y+r*.55);ctx.stroke();ctx.fillStyle=`rgba(255,255,255,${.20+tw*.35})`;ctx.beginPath();ctx.arc(X,Y,.8+tw*.7,0,6.283);ctx.fill()}}
  // rain/snow splash ripples on water tiles (respects reduced-motion)
  if(!calm()&&isRaining()){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(!isWaterT(W.ter[y*W.W+x]))continue;const h=(x*73856093^y*19349663^0x3ca7)>>>0;if(h%5)continue;
    const ph=(G.t*.9+(h%100)/100)%1,X=x*TS+(h>>4)%26+3,Y=y*TS+(h>>9)%26+3,r=3+ph*9;
    ctx.strokeStyle=`rgba(230,240,255,${.5*(1-ph)})`;ctx.lineWidth=1.3;ctx.beginPath();ctx.ellipse(X,Y,r,r*.42,0,0,6.283);ctx.stroke()}}
}
const FRUIT_COL={apple:'#e2474b',cherry:'#b8223a',pear:'#c9d65a',peach:'#f4a38a',orange:'#f39039',coconut:'#8a5a33'};
function canopyCol(o,i){const m=P.m,h=(i*2654435761)>>>0;
  if(m>=3&&m<=5)return m===4&&!o.ft?['#f4b6cc','#fbd9e5']:['#62b955','#82cc68'];
  if(m>=6&&m<=8)return ['#3f9b45','#58b14b'];if(m===9)return ['#56a346','#72b955'];
  if(m===10)return h%3?['#d98a2b','#eaa748']:['#c4a13a','#d9b952'];if(m===11)return h%2?['#c95a2e','#dd7a45']:['#d98533','#eaa24f'];
  return ['#3f7d5a','#4f9068']}
const wob=o=>{if(!o._sh||calm())return 0;const e=G.t-o._sh;return e<.5?Math.sin(e*55)*3.2*(1-e/.5):0};
const windSway=(x,y)=>calm()?0:Math.sin(G.t*1.4+x*1.7+y*.9)*(isRaining()?2.4:1.2);
function drawTree(x,y,o,i){
  const cx=(x+.5)*TS,by=(y+1)*TS-5,s=o.g>=4?1:([.32,.46,.62,.8][o.g]||.32),ox=wob(o)+windSway(x,y);
  ctx.fillStyle='rgba(40,60,20,.12)';ell(cx,by+1,22*s,8.5*s);ctx.fillStyle='rgba(40,60,20,.25)';ell(cx,by,15*s,6*s);
  ctx.fillStyle='#8a5a33';rrect(cx-4*s,by-16*s,8*s,16*s,3*s);
  ctx.fillStyle='rgba(255,220,170,.22)';ctx.fillRect(cx-4*s,by-16*s,2.2*s,16*s);ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(cx+1.8*s,by-16*s,2.2*s,16*s);
  const [c1,c2]=canopyCol(o,i),X=cx+ox,Y=by-27*s;
  ctx.fillStyle=c1;circ(X,Y,17*s);circ(X-10*s,Y+5*s,12*s);circ(X+10*s,Y+5*s,12*s);circ(X,Y-9*s,13*s);
  ctx.fillStyle=c2;circ(X-5*s,Y-10*s,7*s);circ(X+8*s,Y-3*s,5*s);
  ctx.fillStyle=c2;{const th=((x*73856093)^(y*19349663))>>>0;circ(X-13*s,Y-4*s,6.5*s);circ(X+13*s,Y-5*s,6*s);circ(X+(th>>4)%5*s-2*s,Y+10*s,7*s);circ(X-4*s,Y+3*s,6*s)}
  ctx.fillStyle='rgba(0,0,0,.19)';{const th=((x*73856093)^(y*19349663))>>>0;ell(X+((th>>7)%9-4)*s,Y+9*s,5*s,2.4*s);ell(X-((th>>11)%8)*s,Y+1*s,4*s,1.9*s)}
  ctx.fillStyle='rgba(255,255,255,.24)';ell(X-8*s,Y-14*s,5*s,2.4*s);
  ctx.fillStyle='rgba(255,255,255,.14)';ell(X-6*s,Y-13*s,7*s,4*s);ctx.fillStyle='rgba(0,0,0,.10)';ell(X+9*s,Y+8*s,8*s,4*s);
  if(P.snow){ctx.fillStyle='#fff';ell(X,Y-17*s,9*s,4*s);ell(X-11*s,Y-2*s,6*s,3*s);ell(X+11*s,Y-1*s,6*s,3*s)}
  if(o.ft&&o.g>=4&&o.f>0){ctx.fillStyle=FRUIT_COL[o.ft];const Q=[[-8,4],[7,-3],[1,9]];for(let k=0;k<Math.min(3,o.f);k++)circ(X+Q[k][0],Y+Q[k][1],4.2);
    ctx.fillStyle='rgba(255,255,255,.55)';for(let k=0;k<Math.min(3,o.f);k++)circ(X+Q[k][0]-1.3,Y+Q[k][1]-1.4,1.3)}
}
function drawPalm(x,y,o){const cx=(x+.5)*TS,by=(y+1)*TS-5,s=o.g>=4?1:([.35,.5,.65,.82][o.g]||.35),ox=wob(o)+windSway(x,y);
  ctx.fillStyle='rgba(40,60,20,.10)';ell(cx+6,by+1,21*s,7.5*s);ctx.fillStyle='rgba(40,60,20,.22)';ell(cx+6,by,14*s,5*s);
  for(let k=0;k<6;k++){ctx.fillStyle=k%2?'#a7794a':'#8f6538';ell(cx+k*1.4*s+ox*k/6,by-4*s-k*6.5*s,4.4*s,3.8*s)}
  const X=cx+8*s+ox,Y=by-42*s;ctx.fillStyle=P.snow?'#4a8560':'#357a42';
  for(let k=0;k<5;k++){const a=k/5*6.283+.75;ctx.save();ctx.translate(X,Y+2*s);ctx.rotate(a);ctx.beginPath();ctx.ellipse(10*s,3*s,11*s,3.6*s,.55,0,6.283);ctx.fill();ctx.restore()}
  ctx.fillStyle=P.snow?'#5f9a6a':'#45a352';
  for(let k=0;k<7;k++){const a=k/7*6.283+.3;ctx.save();ctx.translate(X,Y);ctx.rotate(a);ctx.beginPath();ctx.ellipse(12*s,2*s,14*s,4.2*s,.25,0,6.283);ctx.fill();ctx.restore()}
  ctx.fillStyle='rgba(255,255,255,.14)';for(let k=0;k<7;k++){const a=k/7*6.283+.3;ctx.save();ctx.translate(X,Y);ctx.rotate(a);ctx.beginPath();ctx.ellipse(11*s,.4*s,10*s,1.7*s,.25,0,6.283);ctx.fill();ctx.restore()}
  ctx.fillStyle='rgba(0,0,0,.10)';for(let k=0;k<7;k++){const a=k/7*6.283+.3;ctx.save();ctx.translate(X,Y);ctx.rotate(a);ctx.beginPath();ctx.ellipse(13*s,3.6*s,10*s,1.5*s,.25,0,6.283);ctx.fill();ctx.restore()}
  ctx.fillStyle='rgba(0,0,0,.19)';ell(X,Y+3.5*s,7*s,3*s);ctx.fillStyle='rgba(255,255,255,.24)';ell(X-2.5*s,Y-2.5*s,4*s,2*s);ctx.fillStyle='#8a5a33';circ(X,Y,3.2*s);
  if(o.f>0&&o.g>=4){ctx.fillStyle='#7a4f2c';circ(X-3,Y+5,3.8);if(o.f>1)circ(X+4,Y+6,3.8);ctx.fillStyle='rgba(255,255,255,.55)';circ(X-4.3,Y+3.6,1.3);if(o.f>1)circ(X+2.7,Y+4.6,1.3)}}
function drawRock(x,y,o){const cx=(x+.5)*TS+wob(o),by=(y+1)*TS-6;ctx.fillStyle='rgba(40,40,20,.25)';ell(cx,by+1,15,5);
  ctx.fillStyle='#9d978c';ell(cx,by-9,14,11);ctx.fillStyle='#b9b3a8';ell(cx-3,by-13,9,5.5);ctx.fillStyle='#857f75';ell(cx+4,by-3,9,3);ctx.fillStyle='rgba(255,255,255,.18)';ell(cx-5,by-15,6,3);ctx.fillStyle='rgba(0,0,0,.12)';ell(cx+6,by-4,7,3);ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx+1,by-14);ctx.lineTo(cx-1,by-9);ctx.lineTo(cx+3,by-5);ctx.stroke();if(P.snow){ctx.fillStyle='#fff';ell(cx-1,by-18,8,3)}}
function drawFlower(x,y,o){const cx=(x+.5)*TS,cy=(y+.6)*TS;
  if(o.w===S.lastDay||isRaining()){ctx.fillStyle='rgba(90,60,30,.22)';ell(cx,cy+7,9,3.5)}
  if(o.st===0){ctx.fillStyle='#8a6a44';ell(cx,cy+6,5,2.5);return}
  ctx.strokeStyle='#4f9a3e';ctx.lineWidth=2;const sh=o.st===1?6:11;ctx.beginPath();ctx.moveTo(cx,cy+7);ctx.lineTo(cx,cy+7-sh);ctx.stroke();
  ctx.fillStyle='#5aa848';ell(cx-4,cy+4,4,2);ell(cx+4,cy+3,4,2);ctx.fillStyle='rgba(255,255,255,.20)';ell(cx-5,cy+3.4,2,1);ell(cx+3,cy+2.4,2,1);if(o.st===1)return;
  const col=FCOL[o.c],hy=cy-5,sw=Math.sin(G.t*1.6+x*1.3+y)*.8;
  if(o.st===2){ctx.fillStyle=col;ell(cx,hy+1,3,4);ctx.fillStyle='rgba(255,255,255,.28)';ell(cx-1,hy-.5,1.2,1.8);ctx.fillStyle='rgba(0,0,0,.10)';ell(cx+1.2,hy+2.6,1.1,1.4);return}
  drawBloom(ctx,o.sp,col,cx+sw,hy,o.c)}
function drawBloom(g,sp,col,x,y,cn){g.fillStyle=col;const C=(a,b,r)=>{g.beginPath();g.arc(a,b,r,0,6.2832);g.fill()};
  if(cn==='white'){g.strokeStyle='rgba(120,110,90,.35)';g.lineWidth=1}
  if(sp==='tulip'){g.beginPath();g.ellipse(x,y,5,6,0,0,6.283);g.fill();g.beginPath();g.moveTo(x-5,y-1);g.lineTo(x-3.5,y-8);g.lineTo(x,y-3);g.lineTo(x+3.5,y-8);g.lineTo(x+5,y-1);g.fill();if(cn==='white')g.stroke();g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.ellipse(x-1.8,y-2.5,1.6,2.6,-.3,0,6.283);g.fill();g.fillStyle='rgba(0,0,0,.10)';g.beginPath();g.ellipse(x+2.2,y+2.8,1.4,2,-.3,0,6.283);g.fill();return}
  if(sp==='rose'){C(x,y,6);if(cn==='white')g.stroke();g.fillStyle='rgba(255,255,255,.22)';C(x-2.2,y-2.6,1.5);g.fillStyle='rgba(0,0,0,.08)';C(x+2.6,y+2.8,1.7);g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=1;g.beginPath();g.arc(x,y,3.4,0,4.6);g.stroke();return}
  const n={cosmos:8,pansy:5,lily:6,mum:11}[sp]||6,pr={cosmos:2.8,pansy:4.2,lily:3.2,mum:2.4}[sp]||3,d={cosmos:5,pansy:3.6,lily:5,mum:5.2}[sp]||4;
  for(let k=0;k<n;k++){const a=k/n*6.283;C(x+Math.cos(a)*d,y+Math.sin(a)*d,pr)}
  g.fillStyle='rgba(255,255,255,.20)';for(let k=0;k<n;k++){const a=k/n*6.283;C(x+Math.cos(a)*d-1,y+Math.sin(a)*d-1,pr*.45)}
  g.fillStyle='rgba(0,0,0,.08)';for(let k=0;k<n;k++){const a=k/n*6.283;if(Math.sin(a)>.3)C(x+Math.cos(a)*d+.8,y+Math.sin(a)*d+.8,pr*.4)}
  g.fillStyle=cn==='black'?'#7a2030':cn==='yellow'?'#e08a20':'#f5cf3b';C(x,y,2.3);g.fillStyle='rgba(255,255,255,.35)';C(x-.7,y-.7,.8)}
function drawWeed(x,y){const cx=(x+.5)*TS,cy=(y+.72)*TS,sw=calm()?0:Math.sin(G.t*1.3+x*1.7+y*.9)*1.4;ctx.strokeStyle=P.snow?'#7f9a6a':'#4e8f3a';ctx.lineWidth=2;ctx.beginPath();
  for(const [a,b] of [[-6,-8],[-2,-12],[3,-10],[7,-6]]){ctx.moveTo(cx+a*.4,cy);ctx.quadraticCurveTo(cx+a*.6,cy+b*.5,cx+a+sw,cy+b)}ctx.stroke()}
function drawDig(x,y,o){const cx=(x+.5)*TS,cy=(y+.55)*TS;
  if(o.t==='clam'){const ph=(G.t*1.2+x*.37+y*.21)%1;ctx.fillStyle='rgba(120,90,50,.3)';ell(cx,cy+3,4,2);if(ph<.4){ctx.fillStyle='rgba(255,255,255,.9)';circ(cx-1,cy-ph*22,1.8);circ(cx+2,cy-ph*14-2,1.3)}return}
  const gl=o.t==='glow';if(gl){const a=.35+Math.sin(G.t*4)*.15;ctx.fillStyle=`rgba(255,220,90,${a})`;circ(cx,cy,10);LIGHTS.push([cx,cy,26])}
  ctx.strokeStyle=gl?'#e0a020':'#6e5030';ctx.lineWidth=2;ctx.beginPath();for(let k=0;k<4;k++){const a=k*Math.PI/2+.4;ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*6,cy+Math.sin(a)*4)}ctx.stroke()}
function drawGroundItem(x,y,o){const it=IT[o.id];if(!it)return;const cx=(x+.5)*TS,cy=(y+.5)*TS,bob=o.id==='bottle'?Math.sin(G.t*2+x)*1.5:0;
  ctx.fillStyle='rgba(40,40,20,.18)';ell(cx,cy+8,8,3);drawEmo(it.e,cx,cy+bob,o.id==='bag'?17:15);
  if(it.col&&it.c!=='mat'){ctx.fillStyle=it.col;circ(cx+7,cy-6,3)}}
function drawMail(x,y){const cx=(x+.5)*TS,by=(y+1)*TS-6;ctx.fillStyle='rgba(40,40,20,.2)';ell(cx,by+1,8,3);ctx.fillStyle='#8a5a33';ctx.fillRect(cx-2,by-14,4,14);
  ctx.fillStyle='rgba(255,220,170,.25)';ctx.fillRect(cx-2,by-14,1.2,14);ctx.fillStyle='rgba(0,0,0,.14)';ctx.fillRect(cx+.8,by-14,1.2,14);
  ctx.fillStyle='#e2474b';rrect(cx-9,by-25,18,12,[6,6,2,2]);ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(cx-7,by-24,14,2.2);ctx.fillStyle='rgba(255,255,255,.20)';ell(cx-3.5,by-21,4.5,1.7);ctx.fillStyle='#b8323a';ctx.fillRect(cx-9,by-16,18,3);ctx.strokeStyle='rgba(90,20,25,.35)';ctx.lineWidth=1;ctx.strokeRect(cx-8.5,by-24.5,17,11);
  if(S.mail.some(m=>!m.read)){ctx.fillStyle='#f5cf3b';ctx.fillRect(cx+8,by-31,3,11);ctx.fillRect(cx+8,by-31,8,5);ctx.fillStyle='rgba(255,255,255,.55)';circ(cx+10,by-29.5,.7)}}
function drawBoard(x,y){const cx=(x+.5)*TS,by=(y+1)*TS-6;ctx.fillStyle='#7a5230';ctx.fillRect(cx-12,by-12,3,12);ctx.fillRect(cx+9,by-12,3,12);ctx.fillStyle='rgba(255,220,170,.25)';ctx.fillRect(cx-12,by-12,1.2,12);ctx.fillRect(cx+9,by-12,1.2,12);
  ctx.fillStyle='#b98250';rrect(cx-14,by-30,28,20,3);ctx.fillStyle='rgba(255,255,255,.20)';ctx.fillRect(cx-12,by-29,24,2.5);ctx.fillStyle='rgba(0,0,0,.14)';ctx.fillRect(cx-12,by-13,24,2.5);ctx.strokeStyle='rgba(90,55,25,.35)';ctx.lineWidth=1;ctx.strokeRect(cx-13.5,by-29.5,27,19);
  ctx.fillStyle='#fffaf0';ctx.fillRect(cx-10,by-27,9,10);ctx.fillRect(cx+1,by-26,9,8);ctx.fillStyle='rgba(0,0,0,.10)';ctx.fillRect(cx-10,by-18.5,9,1.5);ctx.fillRect(cx+1,by-19.5,9,1.5);ctx.fillStyle='#ef7b7b';circ(cx-5,by-26,1.6);circ(cx+6,by-25,1.6);ctx.fillStyle='rgba(255,255,255,.55)';circ(cx-5.5,by-26.5,.6);circ(cx+5.5,by-25.5,.6)}
function drawBikeRack(x,y){const cx=(x+.5)*TS,by=(y+1)*TS-6;ctx.fillStyle='rgba(40,40,20,.2)';ell(cx,by+1,12,3.5);
  ctx.fillStyle='#7a5230';ctx.fillRect(cx-16,by-20,4,20);ctx.fillRect(cx+12,by-20,4,20);
  ctx.fillStyle='rgba(255,220,170,.25)';ctx.fillRect(cx-16,by-20,1.2,20);ctx.fillRect(cx+12,by-20,1.2,20);ctx.fillStyle='rgba(0,0,0,.14)';ctx.fillRect(cx-13.2,by-20,1.2,20);ctx.fillRect(cx+14.8,by-20,1.2,20);
  ctx.fillStyle='#b98250';rrect(cx-20,by-44,40,26,4);ctx.fillStyle='#8a5a33';rrect(cx-20,by-44,40,7,4);
  ctx.fillStyle='rgba(255,255,255,.20)';ctx.fillRect(cx-18,by-36,36,2.2);ctx.fillStyle='rgba(0,0,0,.14)';ctx.fillRect(cx-18,by-21,36,2.2);ctx.fillStyle='rgba(255,255,255,.20)';ell(cx-9,by-31,7,2);ctx.strokeStyle='rgba(90,55,25,.35)';ctx.lineWidth=1;ctx.strokeRect(cx-19.5,by-43.5,39,25);
  drawEmo('🚲',cx,by-28,17);drawEmo('⭐',cx+14,by-40,9)}
function drawDerbySign(x,y){const cx=(x+.5)*TS,by=(y+1)*TS-6;ctx.fillStyle='rgba(40,40,20,.2)';ell(cx,by+1,12,3.5);
  ctx.fillStyle='#5a7a3a';ctx.fillRect(cx-16,by-20,4,20);ctx.fillRect(cx+12,by-20,4,20);
  ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(cx-16,by-20,1.2,20);ctx.fillRect(cx+12,by-20,1.2,20);ctx.fillStyle='rgba(0,0,0,.14)';ctx.fillRect(cx-13.2,by-20,1.2,20);ctx.fillRect(cx+14.8,by-20,1.2,20);
  ctx.fillStyle='#2a6f97';rrect(cx-20,by-44,40,26,4);ctx.fillStyle='#1d4e66';rrect(cx-20,by-44,40,7,4);
  ctx.fillStyle='rgba(255,255,255,.20)';ctx.fillRect(cx-18,by-36,36,2.2);ctx.fillStyle='rgba(0,0,0,.14)';ctx.fillRect(cx-18,by-21,36,2.2);ctx.fillStyle='rgba(255,255,255,.20)';ell(cx-9,by-31,7,2);ctx.strokeStyle='rgba(15,45,65,.35)';ctx.lineWidth=1;ctx.strokeRect(cx-19.5,by-43.5,39,25);
  drawEmo('🎣',cx-8,by-28,15);drawEmo('🏆',cx+10,by-29,13)}
function drawBld(b){
  const x=b.x*TS,y=b.y*TS,w=b.w*TS,h=b.h*TS,cx=x+w/2,night=isNightLight(),_ck=clk(),dusk=(_ck.h+_ck.mi/60>=16.6&&_ck.h<18);
  ctx.fillStyle='rgba(30,40,20,.12)';ell(cx,y+h-1,w/2+10,12);
  ctx.fillStyle='rgba(30,40,20,.25)';ell(cx,y+h-2,w/2+4,9);
  const win=(wx,wy,ww,wh,lit=true)=>{const warm=lit&&(night||dusk);if(warm){ctx.fillStyle=dusk?'rgba(255,183,77,.20)':'rgba(255,183,77,.16)';rrect(wx-4,wy-4,ww+8,wh+8,6)}ctx.fillStyle=warm?'#ffd77a':'#9fd6ee';rrect(wx,wy,ww,wh,3);ctx.fillStyle='rgba(0,0,0,.19)';ctx.fillRect(wx+2,wy+wh-2,ww-4,1.5);ctx.fillRect(wx+ww-2,wy+2,1.5,wh-4);ctx.fillStyle='rgba(255,255,255,.45)';ctx.fillRect(wx+2,wy+2,ww/3,wh-4);ctx.fillStyle='rgba(80,60,40,.5)';ctx.fillRect(wx+ww/2-.75,wy,1.5,wh);ctx.fillRect(wx,wy+wh/2-.75,ww,1.5);if(night&&lit)LIGHTS.push([wx+ww/2,wy+wh/2,46]);else if(dusk&&lit)LIGHTS.push([wx+ww/2,wy+wh/2,30])};
  const door=(col,dw=16)=>{ctx.fillStyle='rgba(0,0,0,.19)';rrect(cx-dw/2+2,y+h-23,dw,23,[8,8,0,0]);ctx.fillStyle=col;rrect(cx-dw/2,y+h-25,dw,25,[8,8,0,0]);ctx.fillStyle='rgba(255,255,255,.24)';ctx.fillRect(cx-dw/2+2,y+h-22,1.8,20);ctx.fillStyle='rgba(0,0,0,.19)';ctx.fillRect(cx+dw/2-3.8,y+h-22,1.8,20);ctx.fillStyle='rgba(0,0,0,.10)';rrect(cx-dw/2+3.5,y+h-21,dw-7,11,3);ctx.fillStyle='rgba(0,0,0,.19)';ctx.fillRect(cx-dw/2-3,y+h-2.5,dw+6,2.5);ctx.fillStyle='rgba(255,255,255,.24)';ctx.fillRect(cx-dw/2-3,y+h-2.5,dw+6,1);ctx.fillStyle='#f5cf3b';circ(cx+dw/2-4,y+h-12,1.6);ctx.fillStyle='rgba(255,255,255,.55)';circ(cx+dw/2-4.6,y+h-12.6,.6)};
  const roof=(c1,c2,top,bot,ov)=>{ctx.fillStyle=c1;ctx.beginPath();ctx.moveTo(x-ov,bot);ctx.lineTo(x+10,top);ctx.lineTo(x+w-10,top);ctx.lineTo(x+w+ov,bot);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(255,255,255,.24)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x-ov+1,bot-1);ctx.lineTo(x+10,top+1);ctx.lineTo(x+w-10,top+1);ctx.stroke();ctx.strokeStyle='rgba(0,0,0,.19)';ctx.beginPath();ctx.moveTo(x+w-10,top+1);ctx.lineTo(x+w+ov-1,bot-1);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.24)';ctx.fillRect(x+11,top,w-22,1.6);ctx.fillStyle=c2;ctx.fillRect(x-ov,bot-4,w+ov*2,5);ctx.fillStyle='rgba(255,255,255,.24)';ctx.fillRect(x-ov,bot-4,w+ov*2,1.2);ctx.fillStyle='rgba(0,0,0,.19)';ctx.fillRect(x-ov,bot,w+ov*2,1.2)};
  const sign=(t,sy,bg='#fffaf0')=>{ctx.font=`800 9px ${UIF}`;const tw=ctx.measureText(t).width+12;ctx.fillStyle=bg;rrect(cx-tw/2,sy,tw,14,7);ctx.fillStyle='#4a3a28';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,cx,sy+7.5)};
  const walls=(col,top)=>{ctx.fillStyle=col;rrect(x+4,top,w-8,y+h-top,[0,0,4,4]);ctx.fillStyle='rgba(255,255,255,.24)';ctx.fillRect(x+6,top+2,w-12,1.8);ctx.fillStyle='rgba(0,0,0,.10)';ctx.fillRect(x+w-7.5,top+2,2.5,y+h-top-7);ctx.fillStyle='rgba(0,0,0,.08)';ctx.fillRect(x+4,y+h-5,w-8,5)};
  switch(b.t){
    case 'hall':walls('#f6e7c8',y+h*.36);roof('#3f9f9b','#2f7f7b',y-8,y+h*.42,7);win(x+12,y+h*.56,22,17);win(x+w-34,y+h*.56,22,17);door('#8a5a33',20);sign('Prefeitura',y+h*.42-6);
      ctx.fillStyle='#7a5230';ctx.fillRect(x+w-6,y-34,2,30);ctx.fillStyle=S.look.shirt;ctx.beginPath();ctx.moveTo(x+w-4,y-34);ctx.lineTo(x+w+10+Math.sin(G.t*3)*2,y-30);ctx.lineTo(x+w-4,y-25);ctx.fill();break;
    case 'shop':{walls('#fbe9d0',y+h*.38);roof('#e8894a','#c96f35',y-4,y+h*.44,6);const open=shopOpen();win(x+10,y+h*.6,22,16,open);win(x+w-32,y+h*.6,22,16,open);
      for(let k=0;k<6;k++){ctx.fillStyle=k%2?'#fff':'#5aa848';ctx.fillRect(x+6+k*(w-12)/6,y+h*.5,(w-12)/6+.5,7)}ctx.fillStyle='rgba(0,0,0,.19)';ctx.fillRect(x+6,y+h*.5+7,w-12,2);ctx.fillStyle='rgba(255,255,255,.24)';ctx.fillRect(x+6,y+h*.5,w-12,1.2);door(open?'#5a8f3a':'#7a6a5a');sign(open?'Bento':'Fechado',y+h*.44-12);drawEmo('🦡',x+w-10,y+h*.3,14);break}
    case 'museum':walls('#efe6da',y+h*.34);roof('#6f5fb5','#56489a',y-10,y+h*.4,6);ctx.fillStyle='#fffaf0';for(let k=0;k<4;k++)ctx.fillRect(x+12+k*(w-30)/3,y+h*.46,6,h*.5);door('#5a4a8a',22);sign('Museu',y+h*.4-6);drawEmo('🦉',cx,y-2,15);break;
    case 'home':if(S.houseLv===0){ctx.fillStyle='#f5a524';ctx.beginPath();ctx.moveTo(x+2,y+h);ctx.lineTo(cx,y+8);ctx.lineTo(x+w-2,y+h);ctx.fill();ctx.fillStyle='#d98a1a';ctx.beginPath();ctx.moveTo(cx,y+8);ctx.lineTo(x+w-2,y+h);ctx.lineTo(cx+10,y+h);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.24)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x+3,y+h-1);ctx.lineTo(cx,y+9);ctx.stroke();ctx.strokeStyle='rgba(0,0,0,.19)';ctx.beginPath();ctx.moveTo(cx,y+9);ctx.lineTo(x+w-3,y+h-1);ctx.stroke();
        ctx.fillStyle='#4a3a28';ctx.beginPath();ctx.moveTo(cx-8,y+h);ctx.lineTo(cx,y+h-26);ctx.lineTo(cx+8,y+h);ctx.fill();if(night)LIGHTS.push([cx,y+h-10,40])}
      else{walls('#fff4e0',y+h*.42);roof(shade(S.look.shirt,-10),shade(S.look.shirt,-30),y+2,y+h*.48,5);win(x+8,y+h*.6,16,14);win(x+w-24,y+h*.6,16,14);door('#8a5a33');sign(S.name,y+h*.48-10)}break;
    case 'vh':{const v=S.vill.find(q=>q.h===ISLE.B.indexOf(b));
      if(!v||W!==ISLE){ctx.fillStyle=P.dirt;rrect(x+4,y+h*.4,w-8,h*.6,6);ctx.fillStyle='#b98250';ctx.fillRect(cx-1,y+h*.3,2,h*.5);ctx.fillStyle='#fffaf0';rrect(cx-14,y+h*.22,28,14,3);
        ctx.font=`800 7px ${UIF}`;ctx.fillStyle='#4a3a28';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(S.moveIn!=null?'SOLD!':'PLOT',cx,y+h*.22+7);break}
      const Pv=VPOOL[v.p],home=clk().h>=22||clk().h<6;walls('#fff6e6',y+h*.42);roof(Pv.col,shade(Pv.col,-25),y+2,y+h*.48,5);win(x+8,y+h*.6,16,14,home);win(x+w-24,y+h*.6,16,14,home);door(shade(Pv.col,-35));drawEmo(Pv.e,cx,y+h*.36,12);break}
    case 'dock':walls('#c48a55',y+h*.3);roof('#3f9fd2','#2f7fb2',y-6,y+h*.36,5);win(x+6,y+h*.5,14,12);door('#7a5230');sign('Píer',y-2);drawEmo('🛩️',x+w+8,y+h+22,20);break;
  }
}
function shade(hex,amt){const n=parseInt(hex.slice(1),16);const f=v=>clamp(v+amt,0,255);return '#'+[f(n>>16),f((n>>8)&255),f(n&255)].map(v=>v.toString(16).padStart(2,'0')).join('')}
function drawBikeSprite(g,x,y,side,step,moving,kind,hopZ=0){
  const by=y-hopZ;
  g.fillStyle='rgba(30,20,10,.25)';
  ell(x,y,13,4.5,g);
  g.save();
  g.translate(x,by);
  const dir=side||1;
  const col=kind==='stunt'?'#f59e0b':'#06b6d4';
  const accent=kind==='stunt'?'#8b5cf6':'#f43f5e';
  const bx=-9*dir,fx=9*dir,wy=-6;
  const wheel=(wx)=>{
    g.fillStyle='#1c1917';
    g.beginPath();g.arc(wx,wy,5.4,0,6.283);g.fill();
    g.fillStyle='#e2e8f0';
    g.beginPath();g.arc(wx,wy,3.4,0,6.283);g.fill();
    g.fillStyle='#0f172a';
    g.beginPath();g.arc(wx,wy,1.5,0,6.283);g.fill();
    g.strokeStyle='rgba(148,163,184,.8)';g.lineWidth=.8;
    const a=(moving?step*2.6:0)+(wx>0?0:1);
    g.beginPath();
    g.moveTo(wx+Math.cos(a)*3.2,wy+Math.sin(a)*3.2);g.lineTo(wx-Math.cos(a)*3.2,wy-Math.sin(a)*3.2);
    g.moveTo(wx+Math.cos(a+1.57)*3.2,wy+Math.sin(a+1.57)*3.2);g.lineTo(wx-Math.cos(a+1.57)*3.2,wy-Math.sin(a+1.57)*3.2);
    g.stroke();
  };
  wheel(bx);wheel(fx);
  g.strokeStyle=col;g.lineWidth=2.5;g.lineCap='round';
  const seatX=-2*dir,seatY=-14,bbX=0,bbY=-6,headX=6*dir,headY=-15;
  g.beginPath();
  g.moveTo(bx,wy);g.lineTo(bbX,bbY);g.lineTo(seatX,seatY);g.lineTo(bx,wy);
  g.moveTo(seatX,seatY);g.lineTo(headX,headY);g.lineTo(bbX,bbY);
  g.moveTo(headX,headY);g.lineTo(fx,wy);
  g.stroke();
  g.strokeStyle=accent;g.lineWidth=2;
  g.beginPath();
  g.moveTo(headX,headY);g.lineTo(headX+dir*1.5,headY-5);g.lineTo(headX+dir*3.5,headY-5.5);
  g.stroke();
  g.fillStyle='#0f172a';
  rrect(seatX-3.5,seatY-2,7,3,1.5,g);
  const pa=moving?step*2.2:0;
  g.strokeStyle='#94a3b8';g.lineWidth=1.5;
  g.beginPath();
  g.moveTo(bbX+Math.cos(pa)*3.5,bbY+Math.sin(pa)*3.5);g.lineTo(bbX-Math.cos(pa)*3.5,bbY-Math.sin(pa)*3.5);
  g.stroke();
  g.restore();
}
function drawPerson(g,x,y,look,fx,fy,step,moving,o={}){
  const onBike=!!o.bike,hopZ=o.hopZ||0,wk=o.wk||null;
  const side=Math.abs(fx)>Math.abs(fy)*.9?Math.sign(fx):0,up=fy<-.5&&Math.abs(fx)<.8;
  const E=(a,b,rx,ry)=>{g.beginPath();g.ellipse(a,b,rx,ry,0,0,6.2832);g.fill()};
  if(onBike)drawBikeSprite(g,x,y,side||1,step,moving,o.bike,hopZ);
  const by=y-hopZ,bob=onBike?Math.sin(step*1.8)*1:(moving?Math.abs(Math.sin(step))*2:0);
  const br=(!moving&&!onBike)?Math.sin(G.t*2.3)*1:0;
  const brA=(!moving&&!onBike&&!o.dizzy&&!o.stung)?(Math.sin(G.t*1.57)+1)/2*1.1:0;
  const idleT=G.t-(G._idleSince||G.t),stI=idleT%8,wvI=idleT%20,snI=idleT%24,rfI=idleT%32,ywI=idleT%40,runT=G._runSince?G.t-G._runSince:0,
    ftI=idleT%46,ftP=(idleT>36&&ftI<2)?Math.sin(ftI/2*Math.PI):0,
    stP=(idleT>16&&stI<2.4)?Math.min(1,stI/.6)*Math.min(1,(2.4-stI)/.6):0,
    wvP=(idleT>10&&wvI<1.8)?Math.sin(wvI/1.8*Math.PI):0,
    st=(!moving&&!onBike&&!o.dizzy&&!o.stung)?stP:0,lift=st*1.6,
    wvA=(!moving&&!onBike&&!o.dizzy&&!o.stung)?wvP:0,
    snP=(idleT>13&&snI<1.5)?Math.sin(snI/1.5*Math.PI):0,
    rfP=(idleT>25&&rfI<2&&!moving&&!onBike&&!o.dizzy&&!o.stung)?Math.sin(rfI/2*Math.PI):0,
    ywP=(idleT>28&&ywI<2.5&&!moving&&!onBike&&!o.dizzy&&!o.stung)?Math.sin(ywI/2.5*Math.PI):0,
    snA=(!moving&&!onBike&&!o.dizzy&&!o.stung)?snP:0,
    htI=idleT%48,htP=(idleT>32&&htI<2&&!moving&&!onBike&&!o.dizzy&&!o.stung&&wk&&wk.hatS)?Math.sin(htI/2*Math.PI):0,
    htA=(htP>0&&!st&&!wvA&&!snA&&!rfP&&!ywP&&!ftP)?htP:0,
    ftA=(!moving&&!onBike&&!o.dizzy&&!o.stung&&!st&&!wvA&&!snA&&!rfP&&!ywP&&!htP)?ftP:0;
  if(!onBike){
    const shS=Math.max(.5,1-(hopZ+bob)/70);
    const _ck3=clk(),_sunA=(_ck3.h+_ck3.mi/60)/24*Math.PI*2-Math.PI/2;
    const _shX=Math.cos(_sunA)*6*Math.max(.2,Math.abs(Math.sin(_sunA))),_shO=Math.max(.12,.25*shS-Math.abs(Math.cos(_sunA))*.06);
    g.fillStyle=`rgba(40,30,10,${_shO.toFixed(3)})`;E(x+_shX,y,9*shS,3.5*shS);
    const l=moving?Math.sin(step)*3:0;
    g.fillStyle='#5a4a3a';g.fillRect(x-5,by-8,4,8+(l>0?-1:0));g.fillRect(x+1,by-8,4,8+(l<0?-1:0));
    g.fillStyle='rgba(0,0,0,.20)';g.fillRect(x-1.7,by-8,1.7,8+(l>0?-1:0));g.fillRect(x+1,by-8,1.7,8+(l<0?-1:0));
    const bs=wk&&wk.botS,sc=wk&&wk.shoeC,sa=sc&&wk.shoeS==='sandals';
    if(bs){g.fillStyle=wk.botC;if(bs==='shorts')g.fillRect(x-5.5,by-8.5,11,5.5);
      else if(bs==='skirt'){g.beginPath();g.moveTo(x-6,by-9);g.lineTo(x+6,by-9);g.lineTo(x+8.5,by-3);g.lineTo(x-8.5,by-3);g.closePath();g.fill();g.fillStyle=wk.botD;g.fillRect(x-8.5,by-4,17,1)}
      else if(bs==='denimskirt'){g.beginPath();g.moveTo(x-6,by-9);g.lineTo(x+6,by-9);g.lineTo(x+8.5,by-3);g.lineTo(x-8.5,by-3);g.closePath();g.fill();
        g.fillStyle=wk.botD;g.fillRect(x-8.5,by-4,17,1);
        g.strokeStyle=shade(wk.botC,50);g.lineWidth=.8;g.beginPath();
        g.moveTo(x,by-8.6);g.lineTo(x,by-4.2);g.stroke();g.fillStyle='#f2c230';E(x,by-6.8,.7,.7);E(x,by-4.9,.7,.7)}
      else if(bs==='cargo'){g.fillRect(x-5.5,by-8.5,11,2);g.fillRect(x-5,by-8,4,7+(l>0?-1:0));g.fillRect(x+1,by-8,4,7+(l<0?-1:0));
        g.fillStyle=wk.botD;g.fillRect(x-4.6,by-5+(l>0?-1:0),3,2.4);g.fillRect(x+1.6,by-5+(l<0?-1:0),3,2.4);
        g.fillStyle=shade(wk.botC,-40);g.fillRect(x-5,by-1.8+(l>0?-1:0),4,1.2);g.fillRect(x+1,by-1.8+(l<0?-1:0),4,1.2)}
      else if(bs==='corduroy'){g.fillRect(x-5.5,by-8.5,11,2);g.fillRect(x-5,by-8,4,7+(l>0?-1:0));g.fillRect(x+1,by-8,4,7+(l<0?-1:0));
        g.strokeStyle=shade(wk.botC,-42);g.lineWidth=.8;g.lineCap='round';g.beginPath();
        for(let i=0;i<3;i++){g.moveTo(x-3.6+i*2.2,by-8);g.lineTo(x-3.6+i*2.2,by-1+(l>0?-1:0));
          g.moveTo(x+2.4+i*2.2,by-8);g.lineTo(x+2.4+i*2.2,by-1+(l<0?-1:0))}g.stroke();
        g.fillStyle=shade(wk.botC,-55);g.fillRect(x-5,by-1.8+(l>0?-1:0),4,1.2);g.fillRect(x+1,by-1.8+(l<0?-1:0),4,1.2)}
      else if(bs==='denimcut'){g.fillStyle=wk.botC;g.fillRect(x-5,by-8,4,4+(l>0?-1:0));g.fillRect(x+1,by-8,4,4+(l<0?-1:0));
        g.fillStyle=shade(wk.botC,30);g.fillRect(x-5,by-8,4,1.2);g.fillRect(x+1,by-8,4,1.2);
        g.strokeStyle=shade(wk.botC,-45);g.lineWidth=.8;g.lineCap='round';g.beginPath();
        for(let i=0;i<4;i++){g.moveTo(x-5+i,by-4+(l>0?-1:0));g.lineTo(x-5.4+i,by-2.6+(l>0?-1:0));
          g.moveTo(x+1+i,by-4+(l<0?-1:0));g.lineTo(x+.6+i,by-2.6+(l<0?-1:0))}g.stroke()}
      else if(bs==='plaid'){g.fillRect(x-5.5,by-8.5,11,2);g.fillRect(x-5,by-8,4,7+(l>0?-1:0));g.fillRect(x+1,by-8,4,7+(l<0?-1:0));
        g.strokeStyle=shade(wk.botC,52);g.lineWidth=.7;g.lineCap='round';g.beginPath();
        for(let i=0;i<2;i++){g.moveTo(x-3.4+i*3.2,by-8);g.lineTo(x-3.4+i*3.2,by-1+(l>0?-1:0));
          g.moveTo(x+2.6+i*3.2,by-8);g.lineTo(x+2.6+i*3.2,by-1+(l<0?-1:0))}
        for(let i=0;i<3;i++){g.moveTo(x-5,by-5.6+i*2);g.lineTo(x-1,by-5.6+i*2);
          g.moveTo(x+1,by-5.6+i*2);g.lineTo(x+5,by-5.6+i*2)}g.stroke();
        g.fillStyle=shade(wk.botC,-55);g.fillRect(x-5.5,by-8.6,11,1.4)}
      else if(bs==='trousers'){g.fillRect(x-6,by-8.5,12,2);g.fillRect(x-6,by-8,5.5,7+(l>0?-1:0));g.fillRect(x+.5,by-8,5.5,7+(l<0?-1:0));
        g.strokeStyle=shade(wk.botC,-50);g.lineWidth=.9;g.lineCap='round';g.beginPath();
        g.moveTo(x-3.2,by-8);g.lineTo(x-3.2,by-1+(l>0?-1:0));
        g.moveTo(x+3.2,by-8);g.lineTo(x+3.2,by-1+(l<0?-1:0));g.stroke();
        g.fillStyle=shade(wk.botC,-55);g.fillRect(x-6,by-8.6,12,1.4);
        g.fillStyle='#e8c66a';g.fillRect(x-1.6,by-8.8,3.2,1.8);g.fillStyle=shade('#e8c66a',-60);g.fillRect(x-1.6,by-8.8,3.2,.6)}
      else if(bs==='maxiskirt'){g.beginPath();g.moveTo(x-7,by-9);g.lineTo(x+7,by-9);g.lineTo(x+10,by-2);g.lineTo(x-10,by-2);g.closePath();g.fill();
        g.fillStyle=wk.botD;g.fillRect(x-8.6,by-4.2,17.2,1.2);
        g.strokeStyle=shade(wk.botC,-38);g.lineWidth=.8;g.lineCap='round';g.beginPath();
        g.moveTo(x-8.2,by-6.4);g.lineTo(x+8.2,by-6.4);g.stroke();
        g.fillStyle=shade(wk.botC,-55);g.fillRect(x-7,by-9.1,14,1.3)}
      else if(bs==='joggers'){g.fillRect(x-5.5,by-8.5,11,2);g.fillRect(x-5,by-8,4.5,6.2+(l>0?-1:0));g.fillRect(x+.5,by-8,4.5,6.2+(l<0?-1:0));
        g.fillStyle=wk.botD;g.fillRect(x-5,by-3+(l>0?-1:0),4.5,1.5);g.fillRect(x+.5,by-3+(l<0?-1:0),4.5,1.5);
        g.strokeStyle=shade(wk.botC,-42);g.lineWidth=.8;g.lineCap='round';g.beginPath();
        g.moveTo(x-1.5,by-8.2);g.lineTo(x-1.5,by-6.8);g.moveTo(x+1.5,by-8.2);g.lineTo(x+1.5,by-6.8);g.stroke();
        g.fillStyle=shade(wk.botC,-55);g.fillRect(x-5.5,by-8.6,11,1.2)}
      else if(bs==='bellbottom'){g.fillRect(x-5.5,by-8.5,11,2);
        g.beginPath();g.moveTo(x-5,by-8);g.lineTo(x-1,by-8);g.lineTo(x+.2,by-1+(l>0?-1:0));g.lineTo(x-6.2,by-1+(l>0?-1:0));g.closePath();g.fill();
        g.beginPath();g.moveTo(x+1,by-8);g.lineTo(x+5,by-8);g.lineTo(x+6.2,by-1+(l<0?-1:0));g.lineTo(x-.2,by-1+(l<0?-1:0));g.closePath();g.fill();
        g.strokeStyle=shade(wk.botC,-45);g.lineWidth=.7;g.lineCap='round';g.beginPath();
        g.moveTo(x-5.2,by-1.4+(l>0?-1:0));g.lineTo(x-.8,by-1.4+(l>0?-1:0));
        g.moveTo(x+.8,by-1.4+(l<0?-1:0));g.lineTo(x+5.2,by-1.4+(l<0?-1:0));g.stroke();
        g.fillStyle=shade(wk.botC,-55);g.fillRect(x-5.5,by-8.6,11,1.4);
        g.fillStyle='#e8c66a';g.fillRect(x-1.6,by-8.8,3.2,1.8);g.fillStyle=shade('#e8c66a',-60);g.fillRect(x-1.6,by-8.8,3.2,.6)}
      else if(bs==='chinos'){g.fillRect(x-5.5,by-8.5,11,2);g.fillRect(x-5,by-8,4,6.4+(l>0?-1:0));g.fillRect(x+1,by-8,4,6.4+(l<0?-1:0));
        g.fillStyle=shade(wk.botC,-40);g.fillRect(x-5,by-2.6+(l>0?-1:0),4,1.4);g.fillRect(x+1,by-2.6+(l<0?-1:0),4,1.4);
        g.strokeStyle=shade(wk.botC,35);g.lineWidth=.7;g.lineCap='round';g.beginPath();
        g.moveTo(x-5,by-2.6+(l>0?-1:0));g.lineTo(x-1,by-2.6+(l>0?-1:0));
        g.moveTo(x+1,by-2.6+(l<0?-1:0));g.lineTo(x+5,by-2.6+(l<0?-1:0));g.stroke();
        g.fillStyle=shade(wk.botC,-55);g.fillRect(x-5.5,by-8.6,11,1.4);
        g.fillStyle='#e8c66a';g.fillRect(x-1.6,by-8.8,3.2,1.8);g.fillStyle=shade('#e8c66a',-60);g.fillRect(x-1.6,by-8.8,3.2,.6)}
      else{g.fillRect(x-5.5,by-8.5,11,2);g.fillRect(x-5,by-8,4,7+(l>0?-1:0));g.fillRect(x+1,by-8,4,7+(l<0?-1:0));
        g.fillStyle='rgba(255,255,255,.14)';g.fillRect(x-5,by-8,1.1,7+(l>0?-1:0));g.fillRect(x+1,by-8,1.1,7+(l<0?-1:0));
        g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x-2.1,by-8,1.1,7+(l>0?-1:0));g.fillRect(x+3.9,by-8,1.1,7+(l<0?-1:0));
        if(bs==='pants'||bs==='cargo'||bs==='ripped'||bs==='corduroy'){g.fillStyle=shade(wk.botC,-55);g.fillRect(x-5.5,by-8.6,11,1.4);
          g.fillStyle='#e8c66a';g.fillRect(x-1.6,by-8.8,3.2,1.8);g.fillStyle=shade('#e8c66a',-60);g.fillRect(x-1.6,by-8.8,3.2,.6)}
        if(bs==='ripped'){g.fillStyle=look.skin;
          g.save();g.translate(x-3,by-4.5+(l>0?-.5:0));g.rotate(.5);g.fillRect(-2.4,-.9,4.8,1.8);g.restore();
          g.save();g.translate(x+3,by-3+(l<0?-.5:0));g.rotate(-.4);g.fillRect(-2,-.8,4,1.6);g.restore()}}}
    if(sc&&wk.shoeS==='boots'){g.fillStyle=sc;g.fillRect(x-5.5,by-4.5+(l>0?-1:0),5,4);g.fillRect(x+.5,by-4.5+(l<0?-1:0),5,4);
      g.fillStyle=shade(sc,-62);g.fillRect(x-5.5,by-1.7+(l>0?-1:0),5,1.2);g.fillRect(x+.5,by-1.7+(l<0?-1:0),5,1.2)}
    if(sc&&wk.shoeS==='chelsea'){g.fillStyle=sc;g.fillRect(x-5.5,by-3+(l>0?-1:0),5,2.6);g.fillRect(x+.5,by-3+(l<0?-1:0),5,2.6);
      g.fillStyle=shade(sc,48);g.fillRect(x-4+(l>0?-1:0),by-3,1.4,2.6);g.fillRect(x+2+(l<0?-1:0),by-3,1.4,2.6);
      g.fillStyle=shade(sc,-62);g.fillRect(x-5.5,by-1.7+(l>0?-1:0),5,1.2);g.fillRect(x+.5,by-1.7+(l<0?-1:0),5,1.2)}
    g.fillStyle='rgba(0,0,0,.14)';E(x-3+(side*1),by+1.6+l*.3,3.4,1);E(x+3+(side*1),by+1.6-l*.3,3.4,1);
    g.fillStyle=sa?look.skin:sc||'#3a2f28';E(x-3+(side*1),by-.5+l*.3,3,1.8);E(x+3+(side*1),by-.5-l*.3,3,1.8);
    g.fillStyle=sa?sc:'#ffffff';E(x-3+(side*1),by+.4+l*.3,2.8,0.8);E(x+3+(side*1),by+.4-l*.3,2.8,0.8);
    if(!sa){g.fillStyle='rgba(255,255,255,.22)';E(x-3.9+(side*1),by-1.1+l*.3,1.5,.8);E(x+2.1+(side*1),by-1.1-l*.3,1.5,.8);g.fillStyle='rgba(0,0,0,.12)';E(x-2.1+(side*1),by+.1+l*.3,1.4,.7);E(x+3.9+(side*1),by+.1-l*.3,1.4,.7)}
    if(sc&&wk.shoeS==='loafer'){g.fillStyle=sc;E(x-3+(side*1),by-.8+l*.3,3,2.2);E(x+3+(side*1),by-.8-l*.3,3,2.2);
      g.strokeStyle=shade(sc,60);g.lineWidth=1;g.beginPath();
      g.moveTo(x-5.4+(side*1),by-1.6+l*.3);g.quadraticCurveTo(x-3+(side*1),by-2.6+l*.3,x-.6+(side*1),by-1.6+l*.3);
      g.moveTo(x+.6+(side*1),by-1.6-l*.3);g.quadraticCurveTo(x+3+(side*1),by-2.6-l*.3,x+5.4+(side*1),by-1.6-l*.3);g.stroke();
      g.fillStyle=shade(sc,-62);g.fillRect(x-5.5,by+.6+l*.3,5,1);g.fillRect(x+.5,by+.6-l*.3,5,1)}
    if(sc&&wk.shoeS==='hiker'){g.fillStyle=sc;E(x-3+(side*1),by-1.6+l*.3,3,2.6);E(x+3+(side*1),by-1.6-l*.3,3,2.6);
      g.strokeStyle=shade(sc,50);g.lineWidth=.8;g.beginPath();
      for(let i=0;i<3;i++){g.moveTo(x-4.5+(side*1),by-3.4+i*1.1+l*.3);g.lineTo(x-.5+(side*1),by-3.4+i*1.1+l*.3);
        g.moveTo(x+.5+(side*1),by-3.4+i*1.1-l*.3);g.lineTo(x+4.5+(side*1),by-3.4+i*1.1-l*.3)}g.stroke();
      g.fillStyle=shade(sc,-62);for(let i=0;i<4;i++){g.fillRect(x-5+(side*1)+i*2.4,by+.6+l*.3,1.4,1);
        g.fillRect(x+1+(side*1)+i*2.4,by+.6-l*.3,1.4,1)}}
    if(sc&&wk.shoeS==='flats'){g.fillStyle=sc;E(x-3+(side*1),by-.8+l*.3,3,2);E(x+3+(side*1),by-.8-l*.3,3,2);
      g.strokeStyle=shade(sc,-50);g.lineWidth=.9;g.lineCap='round';g.beginPath();
      g.moveTo(x-4.2+(side*1),by-1.6+l*.3);g.lineTo(x-1.8+(side*1),by-1.6+l*.3);
      g.moveTo(x+1.8+(side*1),by-1.6-l*.3);g.lineTo(x+4.2+(side*1),by-1.6-l*.3);g.stroke();
      g.fillStyle=shade(sc,-62);g.fillRect(x-5.5,by+.5+l*.3,5,.9);g.fillRect(x+.5,by+.5-l*.3,5,.9)}
    if(sc&&wk.shoeS==='moccasin'){g.fillStyle=sc;E(x-3+(side*1),by-.9+l*.3,3,2.1);E(x+3+(side*1),by-.9-l*.3,3,2.1);
      g.strokeStyle=shade(sc,-58);g.lineWidth=.8;g.lineCap='round';g.beginPath();
      g.moveTo(x-5.2+(side*1),by-1.8+l*.3);g.quadraticCurveTo(x-3+(side*1),by-3.2+l*.3,x-.8+(side*1),by-1.8+l*.3);
      g.moveTo(x+.8+(side*1),by-1.8-l*.3);g.quadraticCurveTo(x+3+(side*1),by-3.2-l*.3,x+5.2+(side*1),by-1.8-l*.3);g.stroke();
      g.fillStyle=shade(sc,-62);g.fillRect(x-5.5,by+.5+l*.3,5,1);g.fillRect(x+.5,by+.5-l*.3,5,1)}
    if(sc&&wk.shoeS==='maryjane'){g.fillStyle=sc;E(x-3+(side*1),by-.8+l*.3,3,2.1);E(x+3+(side*1),by-.8-l*.3,3,2.1);
      g.strokeStyle=shade(sc,70);g.lineWidth=1;g.lineCap='round';g.beginPath();
      g.moveTo(x-5+(side*1),by-2.4+l*.3);g.lineTo(x-1+(side*1),by-2.4+l*.3);
      g.moveTo(x+1+(side*1),by-2.4-l*.3);g.lineTo(x+5+(side*1),by-2.4-l*.3);g.stroke();
      g.fillStyle='#f4efe4';E(x-3+(side*1),by-2.4+l*.3,.7,.7);E(x+3+(side*1),by-2.4-l*.3,.7,.7);
      g.fillStyle=shade(sc,-62);g.fillRect(x-5.5,by+.5+l*.3,5,1);g.fillRect(x+.5,by+.5-l*.3,5,1)}
    if(sc&&wk.shoeS==='hightop'){g.fillStyle=sc;E(x-3+(side*1),by-.8+l*.3,3,2.6);E(x+3+(side*1),by-.8-l*.3,3,2.6);
      g.fillStyle=shade(sc,-40);g.fillRect(x-5.4+(side*1),by-4.6+l*.3,4.8,1.6);g.fillRect(x+0.6+(side*1),by-4.6-l*.3,4.8,1.6);
      g.strokeStyle='#ffffff';g.lineWidth=.7;
      for(let i=0;i<3;i++){g.beginPath();g.moveTo(x-4.6+side*1,by-3.2+l*.3+i*.9);g.lineTo(x-1.4+side*1,by-3.2+l*.3+i*.9);
        g.moveTo(x+1.4+side*1,by-3.2-l*.3+i*.9);g.lineTo(x+4.6+side*1,by-3.2-l*.3+i*.9);g.stroke()}}
    if(sc&&(wk.shoeS==='sneaker'||wk.shoeS==='hightop'||wk.shoeS==='sandals'||wk.shoeS==='chelsea'||wk.shoeS==='loafer'||wk.shoeS==='moccasin'||wk.shoeS==='flats'||wk.shoeS==='maryjane'||wk.shoeS==='skates'||wk.shoeS==='desertboot'||wk.shoeS==='slipon'||wk.shoeS==='brogue')){
      g.fillStyle='#f7f3ea';g.fillRect(x-4.7,by-5.4+(l>0?-1:0),3.4,1.5);g.fillRect(x+1.3,by-5.4+(l<0?-1:0),3.4,1.5)}
    if(sc&&wk.shoeS==='desertboot'){g.fillStyle=sc;E(x-3+(side*1),by-1+l*.3,3,2.4);E(x+3+(side*1),by-1-l*.3,3,2.4);
      g.fillStyle=shade(sc,-34);g.fillRect(x-5.4+(side*1),by-4.6+l*.3,4.8,3.4);g.fillRect(x+0.6+(side*1),by-4.6-l*.3,4.8,3.4);
      g.strokeStyle=shade(sc,-60);g.lineWidth=.8;g.lineCap='round';g.beginPath();
      for(let i=0;i<3;i++){g.moveTo(x-4.4+(side*1),by-3.8+i*1.1+l*.3);g.lineTo(x-1.6+(side*1),by-3.8+i*1.1+l*.3);
        g.moveTo(x+1.6+(side*1),by-3.8+i*1.1-l*.3);g.lineTo(x+4.4+(side*1),by-3.8+i*1.1-l*.3)}g.stroke();
      g.fillStyle=shade(sc,-62);g.fillRect(x-5.5,by+.5+l*.3,5,1.1);g.fillRect(x+.5,by+.5-l*.3,5,1.1)}
    if(sc&&wk.shoeS==='slipon'){g.fillStyle=sc;E(x-3+(side*1),by-.9+l*.3,3,2.1);E(x+3+(side*1),by-.9-l*.3,3,2.1);
      g.strokeStyle=shade(sc,-50);g.lineWidth=.7;g.lineCap='round';g.beginPath();
      g.moveTo(x-4.6+(side*1),by-2.2+l*.3);g.quadraticCurveTo(x-3+(side*1),by-3+l*.3,x-1.4+(side*1),by-2.2+l*.3);
      g.moveTo(x+1.4+(side*1),by-2.2-l*.3);g.quadraticCurveTo(x+3+(side*1),by-3-l*.3,x+4.6+(side*1),by-2.2-l*.3);g.stroke();
      g.fillStyle=shade(sc,42);E(x-3+(side*1),by-1.6+l*.3,1.6,1);E(x+3+(side*1),by-1.6-l*.3,1.6,1);
      g.fillStyle=shade(sc,-62);g.fillRect(x-5.5,by+.5+l*.3,5,1);g.fillRect(x+.5,by+.5-l*.3,5,1)}
    if(sc&&wk.shoeS==='brogue'){g.fillStyle=sc;E(x-3+(side*1),by-.9+l*.3,3,2.1);E(x+3+(side*1),by-.9-l*.3,3,2.1);
      g.fillStyle=shade(sc,-70);for(let i=0;i<3;i++){E(x-3+(side*1)-1.6+i*1.6,by-2.2+l*.3,.45,.45);
        E(x+3+(side*1)-1.6+i*1.6,by-2.2-l*.3,.45,.45)}
      g.strokeStyle=shade(sc,55);g.lineWidth=.8;g.lineCap='round';g.beginPath();
      g.moveTo(x-5+(side*1),by-1.8+l*.3);g.quadraticCurveTo(x-3+(side*1),by-2.8+l*.3,x-1+(side*1),by-1.8+l*.3);
      g.moveTo(x+1+(side*1),by-1.8-l*.3);g.quadraticCurveTo(x+3+(side*1),by-2.8-l*.3,x+5+(side*1),by-1.8-l*.3);g.stroke();
      g.fillStyle=shade(sc,-62);g.fillRect(x-5.5,by+.5+l*.3,5,1);g.fillRect(x+.5,by+.5-l*.3,5,1)}
    if(ftA>0&&!side){g.strokeStyle='rgba(120,90,70,'+(.45*ftA).toFixed(2)+')';g.lineWidth=.9;g.lineCap='round';g.beginPath();
      g.arc(x+3,by+1.2-l*.3-ftA*1.6,3.6+ftA*1.3,Math.PI*1.15,Math.PI*1.85);g.stroke()}
    if(sc&&wk.shoeS==='sneaker'){g.strokeStyle='#ffffff';g.lineWidth=.8;g.beginPath();
      g.moveTo(x-4.6,by-1.6+l*.3);g.lineTo(x-1.4,by-1.6+l*.3);g.moveTo(x+1.4,by-1.6-l*.3);g.lineTo(x+4.6,by-1.6-l*.3);g.stroke();
      g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=.7;g.lineCap='round';
      for(let i=0;i<2;i++){g.beginPath();g.moveTo(x-4.1,by-3.1+l*.3+i*1);g.lineTo(x-2.1,by-3.1+l*.3+i*1);
        g.moveTo(x+2.1,by-3.1-l*.3+i*1);g.lineTo(x+4.1,by-3.1-l*.3+i*1);g.stroke()}}
    if(sc&&wk.shoeS==='skates'){g.fillStyle=sc;E(x-3+(side*1),by-1.2+l*.3,3,2.4);E(x+3+(side*1),by-1.2-l*.3,3,2.4);
      g.fillStyle=shade(sc,52);g.fillRect(x-5.4+(side*1),by-3.8+l*.3,4.8,1.4);g.fillRect(x+0.6+(side*1),by-3.8-l*.3,4.8,1.4);
      g.strokeStyle='#eef6fc';g.lineWidth=1;g.lineCap='round';g.beginPath();
      g.moveTo(x-5.2+(side*1),by+1.2+l*.3);g.lineTo(x-.8+(side*1),by+1.2+l*.3);
      g.moveTo(x+.8+(side*1),by+1.2-l*.3);g.lineTo(x+5.2+(side*1),by+1.2-l*.3);g.stroke();
      g.strokeStyle=shade('#9fb6c8',-30);g.lineWidth=.8;g.beginPath();
      g.moveTo(x-3+(side*1),by+.2+l*.3);g.lineTo(x-3+(side*1),by+1.2+l*.3);
      g.moveTo(x+3+(side*1),by+.2-l*.3);g.lineTo(x+3+(side*1),by+1.2-l*.3);g.stroke()}
  }else{
    const dir=side||1,l=Math.sin(step*2.2)*3;
    g.fillStyle='#5a4a3a';g.fillRect(x-4*dir,by-11,3.5,8+l);g.fillRect(x+2*dir,by-11,3.5,8-l);
    const bs=wk&&wk.botS;
    if(bs){g.fillStyle=wk.botC;if(bs==='shorts'){g.fillRect(x-4*dir,by-11,3.5,4);g.fillRect(x+2*dir,by-11,3.5,4)}
      else if(bs==='skirt'){g.beginPath();g.moveTo(x-6,by-12);g.lineTo(x+6,by-12);g.lineTo(x+7.5,by-7);g.lineTo(x-7.5,by-7);g.closePath();g.fill()}
      else if(bs==='maxiskirt'){g.beginPath();g.moveTo(x-7,by-12);g.lineTo(x+7,by-12);g.lineTo(x+9,by-6);g.lineTo(x-9,by-6);g.closePath();g.fill()}
      else if(bs==='denimskirt'){g.beginPath();g.moveTo(x-6,by-12);g.lineTo(x+6,by-12);g.lineTo(x+7.5,by-7);g.lineTo(x-7.5,by-7);g.closePath();g.fill()}
      else if(bs==='denimcut'){g.fillRect(x-4*dir,by-11,3.5,4);g.fillRect(x+2*dir,by-11,3.5,4)}
      else{g.fillRect(x-4*dir,by-11,3.5,7+l);g.fillRect(x+2*dir,by-11,3.5,7-l);
        if(bs==='pants'||bs==='cargo'||bs==='ripped'||bs==='corduroy'||bs==='trousers'||bs==='bellbottom'||bs==='chinos'){g.fillStyle=shade(wk.botC,-55);
          g.fillRect(x+Math.min(-4*dir,2*dir),by-11.5,Math.max(-4*dir,2*dir)+3.5-Math.min(-4*dir,2*dir),1.4)}}}
    g.fillStyle=wk&&wk.shoeC||'#ffffff';E(x-2.5*dir,by-3+l,2.8,1);E(x+3.5*dir,by-3-l,2.8,1);
  }
  const ty=by-(onBike?17:19)-bob-br-lift,as=wk&&wk.accS;
  g.fillStyle=shade(look.skin,-16);g.fillRect(x-3,ty-4,6,5);
  g.fillStyle='rgba(60,25,10,.22)';g.fillRect(x-3,ty-4,6,1.8);
  g.fillStyle='rgba(60,25,10,.28)';g.fillRect(x-3,ty-4,1.1,5);g.fillRect(x+1.9,ty-4,1.1,5);
  g.fillStyle='rgba(255,238,214,.20)';g.fillRect(x-1.1,ty-1.6,2.2,4.6);
  if(!up){g.fillStyle='rgba(90,45,20,.13)';E(x,ty-3.3,3.2,1.15)}
  if(as==='backpack'&&!up){g.fillStyle=shade(wk.accC,-32);
    if(side){g.fillRect(x-side*7.5-1.5,ty-2,3,3.6)}else{g.fillRect(x-5.8,ty-3,2.4,3.6);g.fillRect(x+3.4,ty-3,2.4,3.6)};
    g.fillStyle='#d9d2c4';
    if(side)g.fillRect(x-side*7.5-2.1,ty-1.1,1.2,1.6);
    else{g.fillRect(x-6.2,ty-2.2,3.2,1.8);g.fillRect(x+3,ty-2.2,3.2,1.8)}}
  if(as==='backpack'&&side&&!up){g.fillStyle=wk.accC;rrect(x-side*7.5-3,ty+1,6,10,2,g)}
  g.fillStyle=wk&&wk.topC||look.shirt;rrect(x-7.5,ty,15,13,5,g);
  if(!wk||!wk.topS){g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1.2;g.beginPath();g.arc(x,ty+1.5,4.5,Math.PI*.18,Math.PI*.82);g.stroke();
    g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=.8;g.beginPath();g.arc(x,ty+2.6,4.2,Math.PI*.2,Math.PI*.8);g.stroke()}
  g.strokeStyle='rgba(0,0,0,.14)';g.lineWidth=1;g.lineCap='round';g.beginPath();
  g.moveTo(x-7.5,ty+4.5);g.quadraticCurveTo(x-10.5,ty+5,x-10.8,ty+7.5);
  g.moveTo(x+7.5,ty+4.5);g.quadraticCurveTo(x+10.5,ty+5,x+10.8,ty+7.5);g.stroke();
  g.fillStyle='rgba(0,0,0,.10)';g.fillRect(x-7.5,ty+2,2,9);g.fillRect(x+5.5,ty+2,2,9);
  g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=.8;g.beginPath();g.moveTo(x-2,ty+2);g.lineTo(x-2.4,ty+11);g.moveTo(x+2,ty+2);g.lineTo(x+2.4,ty+11);g.stroke();
  if(brA>0){g.fillStyle='rgba(255,255,255,'+(0.05+brA*.05).toFixed(3)+')';g.fillRect(x-5.5,ty+2.4-brA,11,1.6)}
  if(wk&&wk.s)wearBody(g,wk,x,ty,side,up);
  g.fillStyle='rgba(255,255,255,.16)';E(x-3.5,ty+3.5,3.2,2);
  g.fillStyle='rgba(0,0,0,.13)';E(x+4,ty+10,3.5,1.6);
  g.fillStyle='rgba(0,0,0,.08)';E(x,ty+1.2,6.5,1.6);
  g.strokeStyle='rgba(0,0,0,.07)';g.lineWidth=1;g.lineCap='round';g.beginPath();g.moveTo(x-4.5,ty+5);g.quadraticCurveTo(x-4,ty+8,x-4.6,ty+11);g.moveTo(x+4.5,ty+5);g.quadraticCurveTo(x+4,ty+8,x+4.6,ty+11);g.stroke();
  g.fillStyle='rgba(255,255,255,.10)';g.fillRect(x-7,ty+10.4,14,1);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x-7.5,ty+11.5,15,1.5);
  g.strokeStyle='rgba(0,0,0,.07)';g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.moveTo(x-5.2,ty+4.5);g.quadraticCurveTo(x-5.6,ty+7.5,x-5,ty+10.2);g.moveTo(x+5.2,ty+4.5);g.quadraticCurveTo(x+5.6,ty+7.5,x+5,ty+10.2);g.stroke();g.strokeStyle='rgba(255,255,255,.06)';g.lineWidth=1;g.beginPath();g.moveTo(x,ty+4.8);g.lineTo(x,ty+10);g.stroke();
  g.fillStyle='rgba(255,255,255,.07)';E(x-5.8,ty+1.1,2.6,.9);E(x+5.8,ty+1.1,2.6,.9);
  g.fillStyle='rgba(255,255,255,.06)';E(x-3.1,ty+3,1.8,.6);E(x+3.1,ty+3,1.8,.6);
  g.fillStyle=look.skin;
  if(onBike){
    const dir=side||1;
    g.beginPath();g.ellipse(x+dir*4.5,by-13-bob,2.8,3.2,dir*0.4,0,6.283);g.fill();
  }else{
    const ax=moving?Math.sin(step)*2:0,asw=moving?Math.sin(step+Math.PI)*1.5:0;
    const aLX=x-8.5-asw-st*2,aRX=x+8.5-asw+st*2+wvA*3,aLY=by-12-bob+ax-11*st+Math.abs(ax)*.6,aRY=by-12-bob-ax-11*st+Math.abs(ax)*.6-wvA*9;
    if(wk&&wk.topS){g.fillStyle=wk.topC;E(aLX,aLY-2.4,2.9,1.9);E(aRX,aRY-2.4,2.9,1.9);g.fillStyle='rgba(255,255,255,.13)';E(aLX-.6,aLY-3.9,2,.55);E(aRX-.6,aRY-3.9,2,.55);g.fillStyle='rgba(0,0,0,.15)';E(aLX+2.3,aLY-2.4,.6,1.7);E(aRX+2.3,aRY-2.4,.6,1.7);g.fillStyle=look.skin}
    E(aLX,aLY-brA,2.6,3.2);E(aRX,aRY-brA,2.6,3.2);
    g.fillStyle='rgba(120,60,30,.13)';E(aLX+.7,aLY-brA+1.5,2,1.5);E(aRX+.7,aRY-brA+1.5,2,1.5);g.fillStyle='rgba(255,246,230,.15)';E(aLX-.8,aLY-brA-1.5,1.5,.85);E(aRX-.8,aRY-brA-1.5,1.5,.85);
    g.fillStyle='rgba(255,250,240,.6)';
    E(aLX-1,aLY-1.7,.7,.5);E(aLX+1,aLY-1.7,.7,.5);E(aRX-1,aRY-1.7,.7,.5);E(aRX+1,aRY-1.7,.7,.5);
    g.fillStyle=look.skin;
    g.strokeStyle='rgba(120,60,30,.28)';g.lineWidth=.7;g.lineCap='round';g.beginPath();
    g.arc(aLX,aLY-1,2.2,Math.PI*1.15,Math.PI*1.85);
    g.arc(aRX,aRY-1,2.2,Math.PI*1.15,Math.PI*1.85);g.stroke();
    g.strokeStyle=shade(look.skin,-45);g.lineWidth=.6;g.lineCap='round';
    g.beginPath();g.moveTo(aLX,aLY+.6);g.lineTo(aLX,aLY+1.8);
    g.moveTo(aRX,aRY+.6);g.lineTo(aRX,aRY+1.8);
    g.moveTo(aLX-2.2,aLY-.6);g.lineTo(aLX+2.2,aLY-.6);
    g.moveTo(aRX-2.2,aRY-.6);g.lineTo(aRX+2.2,aRY-.6);g.stroke();
    g.beginPath();g.arc(aLX,aLY+1.2,1.4,Math.PI*1.2,Math.PI*1.8);g.arc(aRX,aRY+1.2,1.4,Math.PI*1.2,Math.PI*1.8);g.stroke();
    if(wvA>0){g.strokeStyle=shade(look.skin,-45);g.lineWidth=.7;g.beginPath();
      g.arc(aRX,aRY-4.5,2.6+wvA,Math.PI*1.15,Math.PI*1.85);
      g.arc(aRX,aRY-4.5,4+wvA,Math.PI*1.15,Math.PI*1.85);g.stroke();
      g.font='700 7px sans-serif';g.textAlign='center';g.fillStyle='#2b2118';
      g.fillText('\u{1F44B}',aRX+wvA*2,aRY-7)}
    if(snA>0){g.strokeStyle=shade(look.skin,-45);g.lineWidth=.7;g.lineCap='round';g.beginPath();
      g.moveTo(aRX,aRY-.5);g.lineTo(aRX+1.2,aRY-2.6);g.moveTo(aRX+1.2,aRY-.6);g.lineTo(aRX-1,aRY-2.4);g.stroke();
      g.font='700 '+(6+snA*3).toFixed(1)+'px sans-serif';g.textAlign='center';
      g.fillStyle='rgba(255,220,120,'+(0.35+snA*.65).toFixed(2)+')';
      g.fillText('\u2726',aRX+1,aRY-6-snA*3)}
    g.fillStyle=shade(look.skin,-24);
    E(aLX,aLY+2.6,1.7,2.1);E(aRX,aRY+2.6,1.7,2.1);
    g.fillStyle=look.skin;
    if(as==='gloves'){g.fillStyle=wk.accC;E(aLX,aLY,3,3.6);E(aRX,aRY,3,3.6);
      g.fillStyle=wk.accD;E(aLX,aLY+2.4,2.2,1.4);E(aRX,aRY+2.4,2.2,1.4)}
    {const c2=clk(),wx=aLX,wy=aLY-1.8;
      g.fillStyle='#2e2a26';g.fillRect(wx-1.5,wy-2.6,3,5.2);
      g.strokeStyle='rgba(244,239,228,.45)';g.lineWidth=.35;g.setLineDash([.7,.7]);g.beginPath();
      g.moveTo(wx-.8,wy-2.4);g.lineTo(wx-.8,wy+2.4);g.moveTo(wx+.8,wy-2.4);g.lineTo(wx+.8,wy+2.4);g.stroke();g.setLineDash([]);
      g.fillStyle='#f4efe4';E(wx,wy,2.3,2.3);
      g.strokeStyle='#2e2a26';g.lineWidth=.7;g.beginPath();g.arc(wx,wy,2.3,0,6.2832);g.stroke();
      g.strokeStyle='#8a7f70';g.lineWidth=.3;g.beginPath();
      for(let i=0;i<4;i++){const ta=i*Math.PI/2;g.moveTo(wx+Math.cos(ta)*1.75,wy+Math.sin(ta)*1.75);
        g.lineTo(wx+Math.cos(ta)*2.05,wy+Math.sin(ta)*2.05)}g.stroke();
      const ha=((c2.h%12)+c2.mi/60)/12*6.2832-1.5708,ma=c2.mi/60*6.2832-1.5708;
      g.lineWidth=.8;g.beginPath();g.moveTo(wx,wy);g.lineTo(wx+Math.cos(ha)*1.1,wy+Math.sin(ha)*1.1);g.stroke();
      g.lineWidth=.55;g.beginPath();g.moveTo(wx,wy);g.lineTo(wx+Math.cos(ma)*1.7,wy+Math.sin(ma)*1.7);g.stroke();
      const sa=c2.d.getSeconds()/60*Math.PI*2-Math.PI/2;g.strokeStyle='#c0392b';g.lineWidth=.4;
      g.beginPath();g.moveTo(wx,wy);g.lineTo(wx+Math.cos(sa)*1.9,wy+Math.sin(sa)*1.9);g.stroke();
      g.fillStyle='#2e2a26';g.fillRect(wx+0.9,wy-0.6,1.8,1.2);
      g.fillStyle='#f4efe4';g.font='500 1.1px sans-serif';g.textAlign='center';
      g.fillText(String(c2.d.getDate()),wx+1.8,wy+0.35);
      g.fillStyle='#5a5148';g.fillRect(wx+2.3,wy-.5,.9,1.2);g.fillStyle=shade('#5a5148',40);g.fillRect(wx+2.3,wy-.5,.9,.5)}
  }
  const hy=by-(onBike?27:29)-bob-br-lift;
  // ==== clean character head (2026-10-24 rebuild: simple shapes, reference style) ====
  const blink=!o.dizzy&&((G.t*.5+x*.017)%4.3)<.13;
  const chunk=(cx,cy,w,h,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(cx-w,cy);g.quadraticCurveTo(cx-w*.4,cy-h,cx+w*.3,cy-h*.7);g.quadraticCurveTo(cx+w,cy-h*.2,cx+w*.6,cy+h*.5);g.quadraticCurveTo(cx,cy+h,cx-w*.7,cy+h*.6);g.closePath();g.fill()};
  g.fillStyle='rgba(120,70,40,.18)';E(x,hy+9.5,4.5,2.6);
  g.fillStyle=look.skin;E(x,hy,10.5,10.2);
  g.fillStyle='rgba(255,255,255,.13)';E(x-3.4,hy-3.6,5,3.4);
  g.fillStyle='rgba(90,45,20,.10)';E(x+3.6,hy+5.4,5.2,3);
  g.fillStyle=look.skin;
  if(up){E(x-10,hy+2,2.5,3.3);E(x+10,hy+2,2.5,3.3)}
  else if(side){E(x-side*3.5,hy+2.2,2.5,3.2)}
  else{E(x-10.2,hy+2.2,2.5,3.2);E(x+10.2,hy+2.2,2.5,3.2)}
  g.fillStyle='rgba(190,110,80,.35)';
  if(up){E(x-10,hy+2.2,1.2,1.9);E(x+10,hy+2.2,1.2,1.9)}
  else if(side){E(x-side*3.5,hy+2.4,1.2,1.9)}
  else{E(x-10.2,hy+2.4,1.2,1.9);E(x+10.2,hy+2.4,1.2,1.9)}
  // ear volume (style cycle 68): soft top-left sheen over the outer ear, matching NPC outer-ear treatment (cycle 59) and head sheen
  g.fillStyle='rgba(255,255,255,.20)';
  if(up){E(x-10.4,hy+1.3,.9,1.1);E(x+9.6,hy+1.3,.9,1.1)}
  else if(side){E(x-side*3.5-.4,hy+1.5,.9,1.1)}
  else{E(x-10.6,hy+1.5,.9,1.1);E(x+9.8,hy+1.5,.9,1.1)}
  const HC=look.hair,HD='rgba(0,0,0,.19)',HL='rgba(255,255,255,.24)';
  const HS=look.hairStyle||'swept';
  if(HS==='crop'){
    // full-coverage short cut (2026-11-01 redesign: the old skin cut erased all but a thin high strip -> read as bald)
    g.fillStyle=HC;E(x,hy-1.2,11.2,9.6);
    if(up){
      // back: full coverage down to a tapered nape line (higher behind the ears), erase clipped to the head so nothing paints outside it
      g.save();g.beginPath();g.ellipse(x,hy,10.5,10.2,0,0,6.2832);g.clip();
      g.fillStyle=look.skin;g.beginPath();
      g.moveTo(x-11.8,hy+11);g.lineTo(x-11.8,hy+3.4);
      g.quadraticCurveTo(x,hy+8.6,x+11.8,hy+3.4);
      g.lineTo(x+11.8,hy+11);g.closePath();g.fill();g.restore();
      g.strokeStyle='rgba(0,0,0,.30)';g.lineWidth=1;g.beginPath();
      g.moveTo(x-11.4,hy+3.4);g.quadraticCurveTo(x,hy+8.6,x+11.4,hy+3.4);g.stroke();
      chunk(x-3.5,hy-4.5,4.8,1.3,HL);chunk(x+3.5,hy-2,4.2,1.1,HD);
    }else{
      // front/side: low squared shape-up hairline (~hy-2.2, vs the old hy-7.4 strip and fade's blended hy-5) + crisp edge line
      g.fillStyle=look.skin;E(x,hy+3.6,10.4,5.8);
      g.strokeStyle='rgba(0,0,0,.30)';g.lineWidth=1;g.beginPath();
      g.ellipse(x,hy+3.6,10.4,5.8,0,Math.PI*1.07,Math.PI*1.93);g.stroke();
      chunk(x-3,hy-7.4,4.8,1.3,HL);chunk(x+3.5,hy-5.8,4.2,1.1,HD);chunk(x-6.4,hy-3.6,3.2,1,HD);
      g.fillStyle=HC;
      if(side)E(x+side*10.2,hy+0.9,1.4,2.7);
      else{E(x-10.4,hy+0.7,1.4,2.7);E(x+10.4,hy+0.7,1.4,2.7)}
    }
  }else if(HS==='spiky'){
    if(up){
      g.fillStyle=HC;E(x,hy-0.5,11.2,10.4);
      g.beginPath();g.moveTo(x-11.4,hy+6.8);
      for(let i=0;i<4;i++){const bx=x-11.4+i*5.7;g.lineTo(bx+2.8,hy+9.4);g.lineTo(bx+5.7,hy+6.8)}
      g.closePath();g.fill();
      for(const sx of[-6.5,0,6.5]){g.beginPath();g.moveTo(x+sx-2.6,hy-8.6);g.lineTo(x+sx,hy-12.6);g.lineTo(x+sx+2.6,hy-8.6);g.closePath();g.fill()}
      chunk(x-4,hy-4.5,4.8,1.4,HD);chunk(x+1,hy-7.8,4.6,1.1,HL);
    }else if(side){
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-side*10.6,hy+1.5);
      g.quadraticCurveTo(x-side*11,hy-4,x-side*8,hy-7);
      g.lineTo(x-side*6,hy-11.5);g.lineTo(x-side*3.5,hy-8.6);g.lineTo(x-side*1,hy-12.4);g.lineTo(x+side*1.5,hy-9);
      g.lineTo(x+side*4,hy-11.6);g.lineTo(x+side*6.5,hy-8.4);g.lineTo(x+side*9,hy-10.4);
      g.quadraticCurveTo(x+side*11.2,hy-6,x+side*10.8,hy-2);
      g.lineTo(x+side*8.4,hy-0.8);g.lineTo(x+side*5.8,hy+0.6);g.lineTo(x+side*3,hy-1);g.lineTo(x-side*0.5,hy+0.8);
      g.lineTo(x-side*4,hy-0.6);g.lineTo(x-side*7.5,hy+0.9);g.lineTo(x-side*10,hy-0.8);
      g.quadraticCurveTo(x-side*10.8,hy+0.6,x-side*10.6,hy+1.5);
      g.closePath();g.fill();
      chunk(x-side*2.5,hy-6.5,4.6,1.3,HD);chunk(x+side*1,hy-8.6,4.2,1.1,HL);
    }else{
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-10.8,hy+1);
      g.quadraticCurveTo(x-11.2,hy-4,x-9,hy-7);
      g.lineTo(x-7.5,hy-12.5);g.lineTo(x-5,hy-8.8);g.lineTo(x-3,hy-13.2);g.lineTo(x-0.5,hy-9.2);
      g.lineTo(x+2,hy-12.6);g.lineTo(x+4.5,hy-9);g.lineTo(x+7,hy-11.8);g.lineTo(x+9.5,hy-8.2);
      g.quadraticCurveTo(x+11.2,hy-5,x+10.9,hy+0.5);
      g.lineTo(x+8,hy-1.8);g.lineTo(x+5.6,hy-0.2);g.lineTo(x+3.2,hy-2);g.lineTo(x+0.4,hy-0.4);
      g.lineTo(x-2.4,hy-2.1);g.lineTo(x-5.2,hy-0.3);g.lineTo(x-7.8,hy-1.9);
      g.quadraticCurveTo(x-10.4,hy-0.8,x-10.8,hy+1);
      g.closePath();g.fill();
      chunk(x-3.5,hy-6.8,4.8,1.3,HD);chunk(x+4.2,hy-5.6,3.8,1.2,HD);chunk(x+0.2,hy-8.8,4.4,1.1,HL);
    }
  }else if(HS==='long'){
    if(up){
      g.fillStyle=HC;E(x,hy+1,11.4,12);
      g.beginPath();g.moveTo(x-9.5,hy+9.8);
      for(let i=0;i<5;i++){const bx=x-9.5+i*3.8;g.lineTo(bx+1.9,hy+12.6);g.lineTo(bx+3.8,hy+9.8)}
      g.closePath();g.fill();
      chunk(x-4.5,hy-3.5,4.8,1.5,HD);chunk(x+4.5,hy-3.5,4.8,1.5,HD);chunk(x-0.5,hy-7.6,4.6,1.2,HL);
      g.strokeStyle=HD;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.moveTo(x,hy-9.6);g.lineTo(x,hy-4.5);g.stroke();
      g.strokeStyle='rgba(255,255,255,.15)';g.lineWidth=2.4;g.beginPath();g.moveTo(x-6.5,hy-1);g.quadraticCurveTo(x,hy+1.2,x+6.5,hy-1);g.stroke();
      g.strokeStyle='rgba(255,255,255,.10)';g.beginPath();g.moveTo(x-7.5,hy+4.5);g.quadraticCurveTo(x,hy+6.7,x+7.5,hy+4.5);g.stroke();
    }else if(side){
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-side*11,hy+12.4);
      g.quadraticCurveTo(x-side*11.8,hy+2,x-side*10.4,hy-5);
      g.quadraticCurveTo(x-side*6,hy-10.6,x,hy-11.4);
      g.quadraticCurveTo(x+side*8,hy-11,x+side*10.6,hy-4.5);
      g.quadraticCurveTo(x+side*11.2,hy+2,x+side*10.6,hy+10.6);
      g.quadraticCurveTo(x+side*9.4,hy+12.6,x+side*8.2,hy+10.8);
      g.quadraticCurveTo(x+side*8.6,hy+2,x+side*7.6,hy-1.5);
      g.lineTo(x+side*4.6,hy-0.2);g.lineTo(x+side*1.8,hy-2);g.lineTo(x-side*2.2,hy-0.6);
      g.lineTo(x-side*5.6,hy-1.8);g.lineTo(x-side*7.8,hy+0.4);
      g.quadraticCurveTo(x-side*8.6,hy+6,x-side*8.2,hy+11);
      g.quadraticCurveTo(x-side*9.4,hy+13.4,x-side*11,hy+12.4);
      g.closePath();g.fill();
      chunk(x-side*3,hy-7.6,4.6,1.4,HD);chunk(x-0.5,hy-9.8,4.4,1.1,HL);
      g.strokeStyle=HD;g.lineWidth=1.2;g.beginPath();g.moveTo(x-side*9.6,hy-1);g.quadraticCurveTo(x-side*10.2,hy+5,x-side*9.8,hy+10.4);g.stroke();
      g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=2;g.lineCap='round';g.beginPath();g.moveTo(x-side*7.8,hy-2.5);g.quadraticCurveTo(x-side*9.2,hy+4,x-side*8.2,hy+9.8);g.stroke();
      g.fillStyle=HC;E(x-side*10.3,hy+12.3,2.2,1.9);E(x-side*7.4,hy+13,2,1.8);
    }else{
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-9.8,hy+0.8);
      g.quadraticCurveTo(x-11.3,hy-5,x-6,hy-10);
      g.quadraticCurveTo(x-1,hy-12.8,x+4.5,hy-11.8);
      g.quadraticCurveTo(x+10.4,hy-10.6,x+11,hy-3.6);
      g.quadraticCurveTo(x+11.2,hy-0.4,x+9.8,hy+0.8);
      g.lineTo(x+5.2,hy-2.4);g.lineTo(x+0.9,hy-3.4);g.lineTo(x-0.9,hy-3.4);g.lineTo(x-5.2,hy-2.4);
      g.quadraticCurveTo(x-8.6,hy-1.2,x-9.8,hy+0.8);
      g.closePath();g.fill();
      for(const sd of[-1,1]){g.beginPath();
        g.moveTo(x+sd*8.4,hy-1.5);
        g.quadraticCurveTo(x+sd*11.8,hy+3,x+sd*11.3,hy+10.6);
        g.quadraticCurveTo(x+sd*10.6,hy+13.2,x+sd*8.8,hy+12.4);
        g.quadraticCurveTo(x+sd*8,hy+6,x+sd*8.4,hy-1.5);
        g.closePath();g.fill();
        g.strokeStyle=HD;g.lineWidth=1.2;g.lineCap='round';g.beginPath();
        g.moveTo(x+sd*9.9,hy+0.5);g.quadraticCurveTo(x+sd*10.4,hy+6,x+sd*9.9,hy+10.8);g.stroke()}
      chunk(x-3.5,hy-8,4.8,1.4,HD);chunk(x+4.6,hy-6.2,3.8,1.3,HD);chunk(x+0.3,hy-9.8,4.4,1.1,HL);
      g.strokeStyle='rgba(255,255,255,.15)';g.lineWidth=2;g.lineCap='round';g.beginPath();
      g.moveTo(x-9.7,hy+0.8);g.quadraticCurveTo(x-10.3,hy+6,x-9.7,hy+10.6);
      g.moveTo(x+9.7,hy+0.8);g.quadraticCurveTo(x+10.3,hy+6,x+9.7,hy+10.6);g.stroke();
      g.fillStyle=HC;E(x-10.6,hy+12,1.9,1.8);E(x-8.9,hy+12.9,1.8,1.7);E(x+10.6,hy+12,1.9,1.8);E(x+8.9,hy+12.9,1.8,1.7);
    }
  }else if(HS==='fade'){
    if(up){
      g.fillStyle=HC;E(x,hy-0.6,11.2,10.2);
      g.fillStyle=look.skin;g.globalAlpha=.45;E(x,hy+3.2,11.2,7.2);g.globalAlpha=1;
      g.fillStyle=HC;E(x,hy-2.4,10.6,8.4);
      chunk(x-3.5,hy-6.2,4.8,1.2,HL);chunk(x+3.5,hy-4.2,4.2,1.1,HD);
    }else if(side){
      g.fillStyle=HC;E(x,hy-1.8,11,9.2);
      g.fillStyle=look.skin;E(x+side*1.4,hy+2.6,9.9,7.4);
      g.fillStyle=look.skin;E(x-side*9.2,hy-1.2,1.8,4.2);
      g.fillStyle=HC;g.globalAlpha=.45;E(x-side*9.2,hy-1.2,1.8,4.2);g.globalAlpha=1;
      chunk(x-side*2.5,hy-6.4,4.6,1.2,HL);chunk(x+side*2,hy-4.6,4,1.1,HD);
      g.fillStyle=HC;E(x+side*10.1,hy+0.5,1.2,2.3);
    }else{
      g.fillStyle=HC;E(x,hy-1.8,11.2,9.2);
      g.fillStyle=look.skin;E(x,hy+2.6,10.4,7.6);
      g.fillStyle=look.skin;E(x-9.3,hy-1.2,1.8,4.2);E(x+9.3,hy-1.2,1.8,4.2);
      g.fillStyle=HC;g.globalAlpha=.45;E(x-9.3,hy-1.2,1.8,4.2);E(x+9.3,hy-1.2,1.8,4.2);g.globalAlpha=1;
      chunk(x-3,hy-6.6,5,1.2,HL);chunk(x+3.5,hy-5.6,4.2,1.1,HD);chunk(x,hy-5.8,6.5,.8,HD);
    }
  }else if(HS==='curly'){
    const bumps=[-9.3,-6.2,-3.1,0,3.1,6.2,9.3];
    if(up){
      g.fillStyle=HC;E(x,hy-0.4,11.4,10.5);
      for(const dx of bumps)E(x+dx,hy-8.9-Math.sqrt(Math.max(0,1-(dx*dx)/129.96))*1.6,2.6,2.6);
      for(const dx of[-7,-3.5,0,3.5,7])E(x+dx,hy+9.2,2.3,2.3);
      chunk(x-4.5,hy-3.5,3,1.2,HD);chunk(x+4.5,hy-3.5,3,1.2,HD);chunk(x-0.5,hy-6.8,3,1.1,HL);chunk(x+1,hy+0.5,3,1.2,HD);chunk(x-5,hy+3,2.6,1.1,HL);
    }else if(side){
      g.fillStyle=HC;E(x,hy-1.3,11.3,9.7);
      for(const dx of bumps)E(x+dx,hy-8.7-Math.sqrt(Math.max(0,1-(dx*dx)/127.69))*1.6,2.55,2.55);
      E(x-side*10.9,hy-2.8,2.5,2.5);E(x+side*10.9,hy-2.8,2.5,2.5);
      g.fillStyle=look.skin;E(x+side*1.5,hy+2.5,9.9,7.7);
      chunk(x-side*3,hy-6.2,2.8,1.1,HD);chunk(x+side*1,hy-7.5,2.8,1,HL);chunk(x+side*4.5,hy-5.6,2.4,1,HD);
    }else{
      g.fillStyle=HC;E(x,hy-1.3,11.4,9.7);
      for(const dx of bumps)E(x+dx,hy-8.8-Math.sqrt(Math.max(0,1-(dx*dx)/129.96))*1.6,2.6,2.6);
      E(x-10.9,hy-2.6,2.5,2.5);E(x+10.9,hy-2.6,2.5,2.5);
      g.fillStyle=look.skin;E(x,hy+2.5,10.4,7.9);
      chunk(x-5,hy-5.8,2.8,1.1,HD);chunk(x+4.6,hy-5,2.6,1,HD);chunk(x+0.2,hy-7.2,2.8,1,HL);chunk(x-1.5,hy-6.2,2.4,1,HL);
    }
  }else if(HS==='mohawk'){
    if(up){
      g.fillStyle=HC;g.globalAlpha=.16;E(x,hy-0.5,11.2,10.4);g.globalAlpha=1;
      g.fillStyle=HC;E(x,hy-0.5,3.3,10.2);
      for(const dx of[-2,0,2]){g.beginPath();g.moveTo(x+dx-1.5,hy-9.6);g.lineTo(x+dx,hy-13);g.lineTo(x+dx+1.5,hy-9.6);g.closePath();g.fill()}
      chunk(x,hy-3,2.2,1.2,HD);chunk(x,hy+2.5,2.2,1.2,HL);
    }else if(side){
      g.fillStyle=HC;g.globalAlpha=.16;E(x,hy-1,11.2,9.6);g.globalAlpha=1;
      g.fillStyle=HC;E(x,hy-5.6,3.8,5.6);
      for(const sp of[[-4.4,-8.8,-12.2],[-1.5,-9.8,-13.6],[1.5,-9.8,-13.6],[4.4,-8.8,-12.2]]){g.beginPath();g.moveTo(x+sp[0]-1.7,hy+sp[1]);g.lineTo(x+sp[0],hy+sp[2]);g.lineTo(x+sp[0]+1.7,hy+sp[1]);g.closePath();g.fill()}
      chunk(x,hy-6,2.4,1.2,HD);
    }else{
      g.fillStyle=HC;g.globalAlpha=.16;E(x,hy-1,11.2,9.6);g.globalAlpha=1;
      g.fillStyle=HC;g.beginPath();g.moveTo(x-3.3,hy+2.6);g.quadraticCurveTo(x-3.6,hy-4,x-2.6,hy-8.2);g.lineTo(x+2.6,hy-8.2);g.quadraticCurveTo(x+3.6,hy-4,x+3.3,hy+2.6);g.quadraticCurveTo(x,hy+1.2,x-3.3,hy+2.6);g.closePath();g.fill();
      for(const sp of[[-2.1,-7.6,-12.4],[0,-8.2,-13.8],[2.1,-7.6,-12.4]]){g.beginPath();g.moveTo(x+sp[0]-1.7,hy+sp[1]);g.lineTo(x+sp[0],hy+sp[2]);g.lineTo(x+sp[0]+1.7,hy+sp[1]);g.closePath();g.fill()}
      chunk(x-0.8,hy-4.5,2,1.1,HL);chunk(x+0.8,hy-1.5,2,1.1,HD);
    }
  }else if(HS==='braids'){
    const braid=(bx,by)=>{for(let i=0;i<4;i++){const yy=by+i*3.3,xx=bx+(i%2?.7:-.7);g.fillStyle=HC;E(xx,yy,2.5,2);g.strokeStyle=HD;g.lineWidth=.9;g.lineCap='round';g.beginPath();g.moveTo(xx-1.7,yy-.8);g.lineTo(xx+1.7,yy+.8);g.moveTo(xx-1.7,yy+.8);g.lineTo(xx+1.7,yy-.8);g.stroke()}g.fillStyle='#ef7ba6';E(bx,by+12.4,1.5,1.5)};
    if(up){
      g.fillStyle=HC;E(x,hy-0.4,11.4,10.6);
      braid(x-6.8,hy+7);braid(x+6.8,hy+7);
      g.strokeStyle=HD;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.moveTo(x,hy-10.2);g.lineTo(x,hy-4.5);g.stroke();
      chunk(x-4.5,hy-3,4.4,1.4,HD);chunk(x+4.5,hy-3,4.4,1.4,HD);chunk(x-0.5,hy-7.4,4.4,1.1,HL);
      g.strokeStyle=HD;g.lineWidth=.8;g.beginPath();g.moveTo(x-10.6,hy-2);g.quadraticCurveTo(x-11.6,hy+2,x-10.8,hy+5.6);g.moveTo(x+10.6,hy-2);g.quadraticCurveTo(x+11.6,hy+2,x+10.8,hy+5.6);g.stroke();
    }else if(side){
      g.fillStyle=HC;E(x,hy-1.4,11.2,9.7);
      g.fillStyle=look.skin;E(x+side*1.4,hy+2.3,10,8);
      braid(x-side*11.2,hy+3.4);
      chunk(x-side*3,hy-7.4,4.6,1.3,HD);chunk(x-0.5,hy-9.6,4.4,1.1,HL);
      g.strokeStyle=HD;g.lineWidth=.8;g.lineCap='round';g.beginPath();g.moveTo(x+side*9.9,hy-3.2);g.quadraticCurveTo(x+side*11,hy-0.4,x+side*10.3,hy+2);g.moveTo(x-side*2,hy-10.8);g.quadraticCurveTo(x-side*3.8,hy-9.4,x-side*3.4,hy-7.4);g.stroke();
    }else{
      g.fillStyle=HC;E(x,hy-1.4,11.3,9.8);
      g.fillStyle=look.skin;E(x,hy+2.3,10.4,8);
      g.strokeStyle=HD;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.moveTo(x,hy-10.6);g.lineTo(x,hy-5.2);g.stroke();
      braid(x-11.5,hy+3.2);braid(x+11.5,hy+3.2);
      chunk(x-3.5,hy-7.8,4.6,1.3,HD);chunk(x+4.6,hy-6,3.8,1.2,HD);chunk(x+0.3,hy-9.6,4.4,1.1,HL);
      g.strokeStyle=HD;g.lineWidth=.8;g.lineCap='round';g.beginPath();
      g.moveTo(x-9.9,hy-3.4);g.quadraticCurveTo(x-11,hy-0.5,x-10.2,hy+2.2);
      g.moveTo(x+9.9,hy-3.4);g.quadraticCurveTo(x+11,hy-0.5,x+10.2,hy+2.2);
      g.moveTo(x-1.8,hy-10.9);g.quadraticCurveTo(x-3.6,hy-9.6,x-3.2,hy-7.6);g.stroke();
    }
  }else if(HS==='bun'){
    if(up){
      g.fillStyle=HC;E(x,hy-0.5,11.3,10.5);
      g.fillStyle=HC;E(x,hy-11.4,3.9,3.5);
      g.strokeStyle=HD;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.arc(x,hy-11.6,2.7,Math.PI*.25,Math.PI*.85);g.stroke();
      g.fillStyle=HL;E(x-1.2,hy-12.8,1.1,.9);
      chunk(x-4,hy-4.5,4.8,1.4,HD);chunk(x+4.5,hy-3,4.2,1.3,HD);chunk(x-0.5,hy-7.8,4.6,1.1,HL);
    }else if(side){
      g.fillStyle=HC;E(x,hy-1.6,11.1,9.5);
      g.fillStyle=look.skin;E(x+side*1.3,hy+2.1,10,8);
      g.fillStyle=HC;E(x-side*2.6,hy-11.8,3.7,3.3);
      g.strokeStyle=HD;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.arc(x-side*2.6,hy-12,2.5,Math.PI*.25,Math.PI*.85);g.stroke();
      g.fillStyle=HL;E(x-side*3.8,hy-13.2,1,.85);
      chunk(x-side*3,hy-7.6,4.6,1.3,HD);chunk(x-0.5,hy-9.6,4.4,1.1,HL);
    }else{
      g.fillStyle=HC;E(x,hy-1.6,11.2,9.6);
      g.fillStyle=look.skin;E(x,hy+2.1,10.4,8.1);
      g.fillStyle=HC;E(x,hy-12.4,3.9,3.6);
      g.strokeStyle=HD;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.arc(x,hy-12.6,2.7,Math.PI*.25,Math.PI*.85);g.stroke();
      g.fillStyle=HL;E(x-1.2,hy-13.8,1.1,.9);
      chunk(x-3.5,hy-7.8,5,1.3,HD);chunk(x+1,hy-9.4,5.5,1.1,HL);
    }
  }else if(HS==='twintails'){
    if(up){
      g.fillStyle=HC;E(x,hy-0.5,11.4,10.6);
      for(const sd of[-1,1]){g.fillStyle=HC;E(x+sd*12.2,hy+5,2.9,6.4);g.fillStyle='#ef7ba6';E(x+sd*11.4,hy-1.2,1.6,1.6);
        g.strokeStyle=HD;g.lineWidth=1.2;g.lineCap='round';g.beginPath();g.moveTo(x+sd*12.4,hy+0.5);g.quadraticCurveTo(x+sd*13,hy+5.5,x+sd*12.4,hy+10);g.stroke()}
      chunk(x-4,hy-4.5,4.8,1.4,HD);chunk(x+4.5,hy-3,4.2,1.3,HD);chunk(x-0.5,hy-8,4.6,1.1,HL);
    }else if(side){
      g.fillStyle=HC;E(x,hy-1.4,11.2,9.7);
      g.fillStyle=look.skin;E(x+side*1.3,hy+2.3,10,8);
      g.fillStyle=HC;E(x-side*12.1,hy+5,2.8,6.3);
      g.strokeStyle=HD;g.lineWidth=1.2;g.lineCap='round';g.beginPath();g.moveTo(x-side*12.3,hy+0.5);g.quadraticCurveTo(x-side*12.9,hy+5.5,x-side*12.3,hy+9.8);g.stroke();
      g.fillStyle='#ef7ba6';E(x-side*11.3,hy-1.2,1.6,1.6);
      chunk(x-side*3,hy-7.4,4.6,1.3,HD);chunk(x-0.5,hy-9.6,4.4,1.1,HL);
    }else{
      g.fillStyle=HC;E(x,hy-1.4,11.3,9.8);
      g.fillStyle=look.skin;E(x,hy+2.3,10.4,8);
      for(const sd of[-1,1]){g.fillStyle=HC;E(x+sd*12.3,hy+5.2,2.9,6.5);g.fillStyle='#ef7ba6';E(x+sd*11.5,hy-1,1.6,1.6);
        g.strokeStyle=HD;g.lineWidth=1.2;g.lineCap='round';g.beginPath();g.moveTo(x+sd*12.5,hy+0.6);g.quadraticCurveTo(x+sd*13.1,hy+5.6,x+sd*12.5,hy+10.2);g.stroke()}
      chunk(x-3.5,hy-7.8,4.6,1.3,HD);chunk(x+4.6,hy-6,3.8,1.2,HD);chunk(x+0.3,hy-9.6,4.4,1.1,HL);
    }
  }else if(HS==='sidepart'){
    if(up){
      g.fillStyle=HC;E(x,hy-0.5,11.2,10.6);
      g.beginPath();g.moveTo(x-11.4,hy+7.4);
      for(let i=0;i<4;i++){const bx=x-11.4+i*5.7;g.lineTo(bx+2.8,hy+10.2);g.lineTo(bx+5.7,hy+7.4)}
      g.closePath();g.fill();
      g.strokeStyle=look.skin;g.lineWidth=1.3;g.lineCap='round';g.beginPath();g.moveTo(x+4.2,hy-10.4);g.quadraticCurveTo(x+4.9,hy-5,x+3.6,hy+0.5);g.stroke();
      chunk(x-3.5,hy-5,5,1.4,HD);chunk(x+1,hy-8.3,4.6,1.1,HL);chunk(x-5,hy+0.5,4.2,1.4,HD);
    }else if(side){
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-side*10.8,hy+3);
      g.quadraticCurveTo(x-side*11.5,hy-5,x-side*5,hy-10.5);
      g.quadraticCurveTo(x+side*1,hy-13,x+side*7,hy-11);
      g.quadraticCurveTo(x+side*11.3,hy-8,x+side*10.9,hy-2.5);
      g.lineTo(x+side*8.6,hy-0.6);g.lineTo(x+side*9.4,hy+2.2);
      g.lineTo(x+side*5.5,hy+0.2);g.lineTo(x+side*2,hy+2.4);g.lineTo(x-side*1.5,hy+0.4);
      g.lineTo(x-side*5,hy+2.6);g.lineTo(x-side*7.5,hy-0.4);g.lineTo(x-side*10.2,hy+1.6);
      g.quadraticCurveTo(x-side*11,hy+2.4,x-side*10.8,hy+3);
      g.closePath();g.fill();
      g.strokeStyle=look.skin;g.lineWidth=1.2;g.lineCap='round';g.beginPath();g.moveTo(x-side*4.6,hy-11);g.quadraticCurveTo(x-side*5.6,hy-6,x-side*4.2,hy-1);g.stroke();
      chunk(x-side*2,hy-8,4.8,1.4,HD);chunk(x+side*1,hy-10.2,4.4,1.1,HL);
      g.fillStyle=HC;E(x-side*9.6,hy+1.1,2.1,3.3);
    }else{
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-10.8,hy+2.5);
      g.quadraticCurveTo(x-11.5,hy-6,x-6,hy-10.2);
      g.quadraticCurveTo(x-1,hy-13.4,x+5,hy-12.4);
      g.quadraticCurveTo(x+10.6,hy-11.2,x+11,hy-4);
      g.quadraticCurveTo(x+11.2,hy-0.5,x+9.6,hy+0.8);
      g.lineTo(x+7.8,hy-2.4);g.lineTo(x+5.2,hy-0.2);g.lineTo(x+2.4,hy-2.8);g.lineTo(x-0.6,hy-0.4);g.lineTo(x-3.4,hy-2.6);g.lineTo(x-6.2,hy-0.8);g.lineTo(x-8.6,hy-2);
      g.quadraticCurveTo(x-10.2,hy-0.6,x-10.8,hy+2.5);
      g.closePath();g.fill();
      g.strokeStyle=look.skin;g.lineWidth=1.3;g.lineCap='round';g.beginPath();g.moveTo(x+4.6,hy-11.4);g.quadraticCurveTo(x+5.3,hy-6,x+3.9,hy-1.4);g.stroke();
      chunk(x-3.8,hy-7.6,4.6,1.3,HD);chunk(x-0.5,hy-10.4,5,1.1,HL);chunk(x+6.5,hy-5.5,3.4,1.2,HD);
      g.fillStyle=HC;E(x-10.4,hy-0.2,2.6,3.2);E(x+10.4,hy-0.2,2.6,3.2);
    }
  }else if(HS==='locs'){
    const loc=(lx,top,len)=>{const n=Math.max(2,Math.round(len/3.4));for(let i=0;i<n;i++){const yy=top+i*3.3+1.6;g.fillStyle=HC;E(lx+(i%2?.35:-.35),yy,1.7,2.1);if(i<n-1){g.strokeStyle=HD;g.lineWidth=.9;g.beginPath();g.moveTo(lx-1.2,yy+1.7);g.lineTo(lx+1.2,yy+1.7);g.stroke()}}};
    if(up){
      g.fillStyle=HC;E(x,hy-0.4,11.4,10.6);
      for(const dx of[-8,-4,0,4,8])loc(x+dx,hy+2.5,11);
      chunk(x-4.5,hy-4.5,4.4,1.4,HD);chunk(x+4.5,hy-4.5,4.4,1.4,HD);chunk(x-0.5,hy-7.6,4.4,1.1,HL);
    }else if(side){
      g.fillStyle=HC;E(x,hy-1.4,11.2,9.7);
      g.fillStyle=look.skin;E(x+side*1.4,hy+2.3,10,8);
      loc(x-side*10.6,hy-1,13);loc(x+side*10.7,hy-2,11);
      chunk(x-side*3,hy-7.4,4.6,1.3,HD);chunk(x-0.5,hy-9.6,4.4,1.1,HL);
    }else{
      g.fillStyle=HC;E(x,hy-1.4,11.3,9.8);
      g.fillStyle=look.skin;E(x,hy+2.3,10.4,8);
      loc(x-10.9,hy-1,13);loc(x+10.9,hy-1,13);
      chunk(x-3.5,hy-7.8,4.6,1.3,HD);chunk(x+4.6,hy-6,3.8,1.2,HD);chunk(x+0.3,hy-9.6,4.4,1.1,HL);
    }
  }else if(HS==='spacebuns'){
    if(up){
      g.fillStyle=HC;E(x,hy-0.5,11.3,10.5);
      for(const sd of[-1,1]){g.fillStyle=HC;E(x+sd*8.8,hy-11,3.5,3.3);
        g.strokeStyle=HD;g.lineWidth=1;g.lineCap='round';g.beginPath();g.arc(x+sd*8.8,hy-11.2,2.4,Math.PI*.3,Math.PI*.9);g.stroke();
        g.fillStyle=HL;E(x+sd*7.8,hy-12.3,1,.85)}
      chunk(x-4,hy-4.5,4.8,1.4,HD);chunk(x+4.5,hy-3,4.2,1.3,HD);chunk(x-0.5,hy-7.8,4.6,1.1,HL);
    }else if(side){
      g.fillStyle=HC;E(x,hy-1.6,11.1,9.5);
      g.fillStyle=look.skin;E(x+side*1.3,hy+2.1,10,8);
      g.fillStyle=shade(HC,-25);E(x+side*5.2,hy-10.4,2.7,2.5);
      g.fillStyle=HC;E(x-side*3.4,hy-11.6,3.5,3.3);
      g.strokeStyle=HD;g.lineWidth=1;g.lineCap='round';g.beginPath();g.arc(x-side*3.4,hy-11.8,2.4,Math.PI*.3,Math.PI*.9);g.stroke();
      g.fillStyle=HL;E(x-side*4.4,hy-12.9,1,.85);
      chunk(x-side*3,hy-7.6,4.6,1.3,HD);chunk(x-0.5,hy-9.6,4.4,1.1,HL);
    }else{
      g.fillStyle=HC;E(x,hy-1.6,11.2,9.6);
      g.fillStyle=look.skin;E(x,hy+2.1,10.4,8.1);
      for(const sd of[-1,1]){g.fillStyle=HC;E(x+sd*8.8,hy-11.8,3.5,3.4);
        g.strokeStyle=HD;g.lineWidth=1;g.lineCap='round';g.beginPath();g.arc(x+sd*8.8,hy-12,2.4,Math.PI*.3,Math.PI*.9);g.stroke();
        g.fillStyle=HL;E(x+sd*7.8,hy-13.1,1,.85)}
      chunk(x-3.5,hy-7.8,5,1.3,HD);chunk(x+1,hy-9.4,5.5,1.1,HL);
    }
  }else if(HS==='waves'){
    if(up){
      g.fillStyle=HC;E(x,hy+1,11.4,12);
      for(const dx of[-8.2,-4.1,0,4.1,8.2])E(x+dx,hy+12.4,2.7,2.3);
      g.strokeStyle=HD;g.lineWidth=1.2;g.lineCap='round';g.beginPath();
      g.moveTo(x-6,hy-2);g.quadraticCurveTo(x-7.6,hy+4,x-6,hy+10);
      g.moveTo(x+6,hy-2);g.quadraticCurveTo(x+7.6,hy+4,x+6,hy+10);g.stroke();
      chunk(x-4.5,hy-3.5,4.8,1.5,HD);chunk(x+4.5,hy-3.5,4.8,1.5,HD);chunk(x-0.5,hy-7.6,4.6,1.2,HL);
      g.strokeStyle=HD;g.lineWidth=1.1;g.beginPath();g.moveTo(x,hy-9.6);g.lineTo(x,hy-4.5);g.stroke();
    }else if(side){
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-side*11,hy+12.4);
      g.quadraticCurveTo(x-side*11.8,hy+2,x-side*10.4,hy-5);
      g.quadraticCurveTo(x-side*6,hy-10.6,x,hy-11.4);
      g.quadraticCurveTo(x+side*8,hy-11,x+side*10.6,hy-4.5);
      g.quadraticCurveTo(x+side*11.2,hy+2,x+side*10.6,hy+10.6);
      g.quadraticCurveTo(x+side*9.4,hy+12.6,x+side*8.2,hy+10.8);
      g.quadraticCurveTo(x+side*8.6,hy+2,x+side*7.6,hy-1.5);
      g.lineTo(x+side*4.6,hy-0.2);g.lineTo(x+side*1.8,hy-2);g.lineTo(x-side*2.2,hy-0.6);
      g.lineTo(x-side*5.6,hy-1.8);g.lineTo(x-side*7.8,hy+0.4);
      g.quadraticCurveTo(x-side*8.6,hy+6,x-side*8.2,hy+11);
      g.quadraticCurveTo(x-side*9.4,hy+13.4,x-side*11,hy+12.4);
      g.closePath();g.fill();
      g.fillStyle=HC;E(x-side*10.2,hy+12.6,2.5,2.1);E(x-side*7.2,hy+13.2,2.3,2);
      chunk(x-side*3,hy-7.6,4.6,1.4,HD);chunk(x-0.5,hy-9.8,4.4,1.1,HL);
      g.strokeStyle=HD;g.lineWidth=1.2;g.lineCap='round';g.beginPath();g.moveTo(x-side*9.6,hy-1);g.quadraticCurveTo(x-side*11,hy+4,x-side*9.8,hy+8);g.quadraticCurveTo(x-side*9,hy+10.6,x-side*10,hy+12);g.stroke();
    }else{
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-9.8,hy+0.8);
      g.quadraticCurveTo(x-11.3,hy-5,x-6,hy-10);
      g.quadraticCurveTo(x-1,hy-12.8,x+4.5,hy-11.8);
      g.quadraticCurveTo(x+10.4,hy-10.6,x+11,hy-3.6);
      g.quadraticCurveTo(x+11.2,hy-0.4,x+9.8,hy+0.8);
      g.lineTo(x+5.2,hy-2.4);g.lineTo(x+0.9,hy-3.4);g.lineTo(x-0.9,hy-3.4);g.lineTo(x-5.2,hy-2.4);
      g.quadraticCurveTo(x-8.6,hy-1.2,x-9.8,hy+0.8);
      g.closePath();g.fill();
      for(const sd of[-1,1]){g.beginPath();
        g.moveTo(x+sd*8.4,hy-1.5);
        g.quadraticCurveTo(x+sd*11.8,hy+3,x+sd*11.4,hy+9.4);
        g.quadraticCurveTo(x+sd*10.4,hy+11.9,x+sd*9.7,hy+10);
        g.quadraticCurveTo(x+sd*9.1,hy+11.9,x+sd*8.6,hy+9.8);
        g.quadraticCurveTo(x+sd*7.9,hy+6,x+sd*8.4,hy-1.5);
        g.closePath();g.fill();
        g.strokeStyle=HD;g.lineWidth=1.2;g.lineCap='round';g.beginPath();
        g.moveTo(x+sd*9.9,hy+0.5);g.quadraticCurveTo(x+sd*11.2,hy+4,x+sd*9.9,hy+7.5);g.quadraticCurveTo(x+sd*9.3,hy+9.6,x+sd*10,hy+10.8);g.stroke()}
      chunk(x-3.5,hy-8,4.8,1.4,HD);chunk(x+4.6,hy-6.2,3.8,1.3,HD);chunk(x+0.3,hy-9.8,4.4,1.1,HL);
    }
  }else if(HS==='afro'){
    // full rounded puff: scalloped rim + speckled texture; front edge stays ~hy-2.4 so the face stays clear
    const puff=(bot)=>{g.fillStyle=HC;g.beginPath();
      g.moveTo(x-13.2,hy-3.4);
      g.quadraticCurveTo(x-14.2,hy-13,x-6.5,hy-18.4);
      g.quadraticCurveTo(x,hy-20.4,x+6.5,hy-18.4);
      g.quadraticCurveTo(x+14.2,hy-13,x+13.2,hy-3.4);
      g.quadraticCurveTo(x,hy+bot,x-13.2,hy-3.4);g.closePath();g.fill();
      for(let i=0;i<=8;i++){const a=Math.PI*(1.04+i/8*.92);E(x+Math.cos(a)*13.1,hy-9.6+Math.sin(a)*9.9,2.7,2.5)}
      chunk(x-6.2,hy-13.4,3.2,1.7,HD);chunk(x+5.2,hy-15.2,3.4,1.8,HL);chunk(x-0.8,hy-10.6,3.2,1.6,HD);chunk(x+8.4,hy-9.2,2.7,1.5,HD);chunk(x-9.2,hy-8.6,2.7,1.5,HL);chunk(x+1.8,hy-6.4,2.6,1.4,HL)};
    if(up){puff(-.6)}
    else if(side){g.fillStyle=HC;g.beginPath();
      g.moveTo(x-12.4,hy-3.2);
      g.quadraticCurveTo(x-13.4,hy-12.6,x-6,hy-17.8);
      g.quadraticCurveTo(x,hy-19.8,x+6,hy-17.8);
      g.quadraticCurveTo(x+13.4,hy-12.6,x+12.4,hy-3.2);
      g.quadraticCurveTo(x,hy-1.2,x-12.4,hy-3.2);g.closePath();g.fill();
      for(let i=0;i<=7;i++){const a=Math.PI*(1.05+i/7*.9);E(x+Math.cos(a)*12.3,hy-9.4+Math.sin(a)*9.6,2.6,2.4)}
      chunk(x-side*4.5,hy-13,3,1.6,HD);chunk(x+side*4,hy-14.6,3.2,1.7,HL);chunk(x-0.5,hy-10.2,3,1.5,HD);chunk(x+side*7.6,hy-8.8,2.5,1.4,HL)}
    else{puff(-.6)}
  }else if(HS==='curtains'){
    if(up){
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-10.8,hy+2.5);
      g.quadraticCurveTo(x-11.5,hy-6,x-6,hy-10.2);
      g.quadraticCurveTo(x-1,hy-13.2,x+4.5,hy-12.2);
      g.quadraticCurveTo(x+10.5,hy-11,x+11,hy-4);
      g.quadraticCurveTo(x+11.2,hy-0.5,x+10.2,hy+2.2);
      g.quadraticCurveTo(x,hy+5.2,x-10.2,hy+2.2);
      g.quadraticCurveTo(x-11,hy+1,x-10.8,hy+2.5);g.closePath();g.fill();
      g.strokeStyle=look.skin;g.lineWidth=1.3;g.lineCap='round';g.beginPath();g.moveTo(x,hy-12.6);g.lineTo(x,hy-1.5);g.stroke();
      chunk(x-3.5,hy-8.2,5,1.4,HD);chunk(x+4.8,hy-6.4,4,1.3,HD);chunk(x+0.5,hy-10,4.6,1.1,HL);
    }else if(side){
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-side*10.8,hy+3);
      g.quadraticCurveTo(x-side*11.5,hy-5,x-side*5,hy-10.5);
      g.quadraticCurveTo(x+side*1,hy-13,x+side*7,hy-11);
      g.quadraticCurveTo(x+side*11.3,hy-8,x+side*10.9,hy-2);
      g.quadraticCurveTo(x+side*11.3,hy+1.4,x+side*10.2,hy+2.6);
      g.lineTo(x+side*6,hy+1);g.lineTo(x+side*2.5,hy+2.6);g.lineTo(x-side*1.5,hy+0.6);
      g.lineTo(x-side*5,hy+2.6);g.lineTo(x-side*7.5,hy-0.2);g.lineTo(x-side*10.2,hy+1.8);
      g.quadraticCurveTo(x-side*11,hy+2.4,x-side*10.8,hy+3);g.closePath();g.fill();
      g.strokeStyle=look.skin;g.lineWidth=1.2;g.lineCap='round';g.beginPath();g.moveTo(x-side*7.5,hy-8.8);g.quadraticCurveTo(x,hy-12.6,x+side*7.5,hy-8.8);g.stroke();
      g.strokeStyle=HD;g.lineWidth=1;g.beginPath();g.moveTo(x+side*5.5,hy-7);g.quadraticCurveTo(x+side*8.6,hy-3.4,x+side*8.8,hy+0.8);g.stroke();
      chunk(x-side*3,hy-8,4.8,1.4,HD);chunk(x-side*.5,hy-10.2,4.4,1.1,HL);
      g.fillStyle=HC;E(x-side*9.6,hy+1.1,2.1,3.3);
    }else{
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-10.9,hy+1.4);
      g.quadraticCurveTo(x-11.6,hy-6,x-6,hy-10.4);
      g.quadraticCurveTo(x-1,hy-13.4,x+4.5,hy-12.4);
      g.quadraticCurveTo(x+10.6,hy-11.2,x+11.1,hy-4);
      g.quadraticCurveTo(x+11.3,hy-0.2,x+10.9,hy+1.4);
      g.quadraticCurveTo(x+8.6,hy+2.1,x+6.2,hy+0.6);
      g.quadraticCurveTo(x+3.4,hy-1.6,x,hy-4.6);
      g.quadraticCurveTo(x-3.4,hy-1.6,x-6.2,hy+0.6);
      g.quadraticCurveTo(x-8.6,hy+2.1,x-10.9,hy+1.4);g.closePath();g.fill();
      g.strokeStyle=look.skin;g.lineWidth=1.4;g.lineCap='round';g.beginPath();g.moveTo(x,hy-12.2);g.quadraticCurveTo(x+0.3,hy-8,x,hy-4.9);g.stroke();
      g.strokeStyle=HD;g.lineWidth=1;g.beginPath();
      g.moveTo(x-2.2,hy-10.6);g.quadraticCurveTo(x-6.4,hy-6,x-7.6,hy-0.2);
      g.moveTo(x+2.2,hy-10.6);g.quadraticCurveTo(x+6.4,hy-6,x+7.6,hy-0.2);g.stroke();
      chunk(x-4.6,hy-8.6,4.2,1.3,HD);chunk(x+4.8,hy-7.2,3.8,1.2,HD);chunk(x-1.8,hy-10.8,4,1.1,HL);
    }
  }else if(HS==='shaggy'){
    if(up){
      g.fillStyle=HC;E(x,hy-0.5,11.2,10.6);
      g.beginPath();g.moveTo(x-11.4,hy+6.8);
      g.lineTo(x-8.9,hy+10.6);g.lineTo(x-7.2,hy+7.6);g.lineTo(x-4.9,hy+11);g.lineTo(x-3.3,hy+8.2);g.lineTo(x-0.9,hy+10.2);g.lineTo(x+0.8,hy+7.4);g.lineTo(x+3.1,hy+10.8);g.lineTo(x+4.8,hy+7.9);g.lineTo(x+7.3,hy+10.4);g.lineTo(x+8.8,hy+7.2);g.lineTo(x+11.4,hy+9.6);g.lineTo(x+11.4,hy+6.8);
      g.closePath();g.fill();
      chunk(x-4.5,hy-4.5,4.8,1.4,HD);chunk(x+5,hy-3,4.2,1.3,HD);chunk(x-0.5,hy-7.8,4.6,1.1,HL);chunk(x-7.5,hy+1,3,1.2,HD);
    }else if(side){
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-side*10.8,hy+3.4);
      g.quadraticCurveTo(x-side*11.5,hy-5,x-side*5,hy-10.3);
      g.quadraticCurveTo(x+side*1,hy-12.8,x+side*7,hy-10.8);
      g.quadraticCurveTo(x+side*11.3,hy-7.8,x+side*10.9,hy-2.2);
      g.lineTo(x+side*9.6,hy+1.2);g.lineTo(x+side*8.2,hy-1.2);g.lineTo(x+side*6.4,hy+1.8);g.lineTo(x+side*4.6,hy-0.8);
      g.lineTo(x+side*2,hy+1.2);g.lineTo(x-side*1.5,hy-0.2);g.lineTo(x-side*5,hy+1.8);g.lineTo(x-side*7.5,hy-0.6);g.lineTo(x-side*10.2,hy+1.4);
      g.quadraticCurveTo(x-side*11,hy+2.6,x-side*10.8,hy+3.4);g.closePath();g.fill();
      g.fillStyle=HC;E(x-side*10.4,hy+2.6,2.2,2.8);E(x-side*4.3,hy-0.6,2.4,2);
      chunk(x-side*3,hy-7.8,4.8,1.4,HD);chunk(x+side*4.5,hy-5.8,3.6,1.3,HD);chunk(x-side*.5,hy-10,4.4,1.1,HL);chunk(x+side*6.8,hy-2.6,2.8,1.1,HD);
    }else{
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-10.9,hy+1.8);
      g.quadraticCurveTo(x-11.6,hy-5.6,x-6,hy-10.2);
      g.quadraticCurveTo(x-1,hy-13,x+4.5,hy-12);
      g.quadraticCurveTo(x+10.5,hy-10.8,x+11,hy-3.8);
      g.quadraticCurveTo(x+11.2,hy-0.2,x+10.9,hy+1.8);
      g.lineTo(x+9.4,hy-1.5);g.lineTo(x+8.1,hy+2.6);g.lineTo(x+6.3,hy-1);g.lineTo(x+4.7,hy+0.6);g.lineTo(x+3,hy-2.1);g.lineTo(x+1.1,hy+0.8);g.lineTo(x-0.8,hy-2.3);g.lineTo(x-2.9,hy+0.4);g.lineTo(x-4.6,hy-2);g.lineTo(x-6.4,hy+2);g.lineTo(x-8,hy-1.2);g.lineTo(x-9.5,hy+1.6);
      g.quadraticCurveTo(x-10.6,hy+1.2,x-10.9,hy+1.8);g.closePath();g.fill();
      g.fillStyle=HC;E(x-10.9,hy+1.6,2,2.7);E(x+10.9,hy+1.6,2,2.7);
      chunk(x-3.5,hy-8,5,1.4,HD);chunk(x+4.8,hy-6.2,4,1.3,HD);chunk(x+0.5,hy-9.8,4.6,1.1,HL);chunk(x-7.6,hy-3.4,3,1.2,HD);chunk(x+7.8,hy-4,3,1.2,HL);
      g.strokeStyle=HD;g.lineWidth=.9;g.lineCap='round';g.beginPath();
      g.moveTo(x-5.6,hy-3.6);g.quadraticCurveTo(x-5.9,hy-2,x-5.7,hy-0.4);
      g.moveTo(x+0.4,hy-4);g.quadraticCurveTo(x+0.1,hy-2.4,x+0.3,hy-0.8);
      g.moveTo(x+6.9,hy-3.4);g.quadraticCurveTo(x+7.2,hy-1.8,x+7,hy-0.2);g.stroke();
    }
  }else if(HS==='halfup'){
    if(up){
      g.fillStyle=HC;E(x,hy+1,11.4,12);
      g.beginPath();g.moveTo(x-9.5,hy+9.8);
      for(let i=0;i<3;i++){const bx=x-9.5+i*6.4;g.lineTo(bx+3.2,hy+13.2);g.lineTo(bx+6.4,hy+9.8)}
      g.closePath();g.fill();
      g.fillStyle=HC;E(x,hy-11.6,3.9,3.5);
      g.strokeStyle=HD;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.arc(x,hy-11.8,2.7,Math.PI*.25,Math.PI*.85);g.stroke();
      g.fillStyle=HL;E(x-1.2,hy-13,1.1,.9);
      chunk(x-4.5,hy-3.5,4.8,1.5,HD);chunk(x+4.5,hy-3.5,4.8,1.5,HD);chunk(x-0.5,hy-7.6,4.6,1.2,HL);
      g.strokeStyle=HL;g.lineWidth=2;g.beginPath();g.moveTo(x-6.8,hy-0.5);g.quadraticCurveTo(x-7.6,hy+5,x-6.8,hy+10);g.moveTo(x+6.8,hy-0.5);g.quadraticCurveTo(x+7.6,hy+5,x+6.8,hy+10);g.stroke();
    }else if(side){
      g.fillStyle=HC;g.beginPath();
      g.moveTo(x-side*11,hy+12.4);
      g.quadraticCurveTo(x-side*11.8,hy+2,x-side*10.4,hy-5);
      g.quadraticCurveTo(x-side*6,hy-10.6,x,hy-11.4);
      g.quadraticCurveTo(x+side*8,hy-11,x+side*10.6,hy-4.5);
      g.quadraticCurveTo(x+side*11.2,hy+2,x+side*10.6,hy+10.6);
      g.quadraticCurveTo(x+side*9.4,hy+12.6,x+side*8.2,hy+10.8);
      g.quadraticCurveTo(x+side*8.6,hy+2,x+side*7.6,hy-1.5);
      g.lineTo(x+side*4.6,hy-0.2);g.lineTo(x+side*1.8,hy-2);g.lineTo(x-side*2.2,hy-0.6);
      g.lineTo(x-side*5.6,hy-1.8);g.lineTo(x-side*7.8,hy+0.4);
      g.quadraticCurveTo(x-side*8.6,hy+6,x-side*8.2,hy+11);
      g.quadraticCurveTo(x-side*9.4,hy+13.4,x-side*11,hy+12.4);
      g.closePath();g.fill();
      g.fillStyle=HC;E(x-side*2.6,hy-11.9,3.7,3.3);
      g.strokeStyle=HD;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.arc(x-side*2.6,hy-12.1,2.5,Math.PI*.25,Math.PI*.85);g.stroke();
      g.fillStyle=HL;E(x-side*3.8,hy-13.3,1,.85);
      chunk(x-side*3,hy-7.6,4.6,1.4,HD);chunk(x-0.5,hy-9.8,4.4,1.1,HL);
      g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=1.4;g.lineCap='round';g.beginPath();g.moveTo(x-side*9.4,hy-0.5);g.quadraticCurveTo(x-side*10.2,hy+5,x-side*9.4,hy+10);g.stroke();
    }else{
      for(const sd of[-1,1]){g.fillStyle=HC;g.beginPath();
        g.moveTo(x+sd*8,hy-1.5);
        g.quadraticCurveTo(x+sd*11.4,hy+3,x+sd*11,hy+10.6);
        g.quadraticCurveTo(x+sd*10.2,hy+13.2,x+sd*8.4,hy+12.4);
        g.quadraticCurveTo(x+sd*7.6,hy+6,x+sd*8,hy-1.5);
        g.closePath();g.fill();
        g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=1.2;g.beginPath();g.moveTo(x+sd*9.8,hy+1.2);g.quadraticCurveTo(x+sd*10.2,hy+6,x+sd*9.7,hy+9.8);g.stroke()}
      g.fillStyle=HC;E(x,hy-1.6,11.2,9.6);
      g.fillStyle=look.skin;E(x,hy+2.1,10.4,8.1);
      g.fillStyle=HC;E(x,hy-12.3,3.9,3.6);
      g.strokeStyle=HD;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.arc(x,hy-12.5,2.7,Math.PI*.25,Math.PI*.85);g.stroke();
      g.fillStyle=HL;E(x-1.2,hy-13.7,1.1,.9);
      chunk(x-3.5,hy-7.8,5,1.3,HD);chunk(x+1,hy-9.4,5.5,1.1,HL);
    }
  }else if(HS==='bald'){
    // clean scalp (run2h gfx 1): NO hair mass — scalp follows head silhouette; soft HL sheen + faint HD hairline shadow so it reads intentionally bald, not missing hair. Ears/face untouched; hats draw after and sit on the bare scalp.
    if(up){
      g.strokeStyle=HL;g.lineWidth=2.2;g.lineCap='round';g.beginPath();g.arc(x-1,hy-1.6,7.1,Math.PI*1.12,Math.PI*1.62);g.stroke();
      g.strokeStyle=HD;g.lineWidth=1;g.beginPath();g.ellipse(x,hy,10.3,10,0,Math.PI*1.06,Math.PI*1.94);g.stroke();
    }else if(side){
      g.strokeStyle=HL;g.lineWidth=2.2;g.lineCap='round';g.beginPath();g.arc(x-side*1.1,hy-1.6,7.1,Math.PI*1.1,Math.PI*1.6);g.stroke();
      g.strokeStyle=HD;g.lineWidth=1;g.beginPath();g.ellipse(x,hy-0.4,10.3,9.4,0,Math.PI*1.07,Math.PI*1.7);g.stroke();
    }else{
      g.strokeStyle=HL;g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.arc(x-1.2,hy-1.8,7.3,Math.PI*1.12,Math.PI*1.62);g.stroke();
      g.strokeStyle=HD;g.lineWidth=1;g.beginPath();g.ellipse(x,hy-0.6,10.3,9.6,0,Math.PI*1.05,Math.PI*1.95);g.stroke();
    }
  }else{
  if(up){
    g.fillStyle=HC;E(x,hy-0.5,11.2,10.6);
    g.beginPath();g.moveTo(x-11.4,hy+7.4);
    for(let i=0;i<4;i++){const bx=x-11.4+i*5.7;g.lineTo(bx+2.8,hy+10.2);g.lineTo(bx+5.7,hy+7.4)}
    g.closePath();g.fill();
    chunk(x-4,hy-5,5,1.5,HD);chunk(x+4.5,hy-3.5,4.2,1.4,HD);chunk(x-0.5,hy-8.3,4.8,1.2,HL);chunk(x+1,hy+0.5,4.4,1.5,HD);
    g.strokeStyle=HD;g.lineWidth=1;g.lineCap='round';g.beginPath();
    g.moveTo(x-7.5,hy-7.5);g.quadraticCurveTo(x-3,hy-3.5,x+3.5,hy+2.5);
    g.moveTo(x-3,hy-9.3);g.quadraticCurveTo(x+1.5,hy-4.5,x+7,hy+0.5);g.stroke();
    g.strokeStyle='rgba(255,255,255,.14)';g.beginPath();g.moveTo(x-4.8,hy-8.6);g.quadraticCurveTo(x-0.8,hy-5.4,x+3.2,hy-1.2);g.stroke();
  }else if(side){
    g.fillStyle=HC;g.beginPath();
    g.moveTo(x-side*10.8,hy+3);
    g.quadraticCurveTo(x-side*11.5,hy-5,x-side*5,hy-10.5);
    g.quadraticCurveTo(x+side*1,hy-13,x+side*7,hy-11);
    g.quadraticCurveTo(x+side*11.3,hy-8,x+side*10.9,hy-2.5);
    g.lineTo(x+side*8.8,hy-0.2);g.lineTo(x+side*9.2,hy+1.6);
    g.lineTo(x+side*5.5,hy+0.2);g.lineTo(x+side*2.2,hy+2);g.lineTo(x-side*1.5,hy+0.4);
    g.lineTo(x-side*5,hy+2.6);g.lineTo(x-side*7.5,hy-0.4);g.lineTo(x-side*10.2,hy+1.6);
    g.quadraticCurveTo(x-side*11,hy+2.4,x-side*10.8,hy+3);
    g.closePath();g.fill();
    chunk(x-side*3,hy-8,4.8,1.4,HD);chunk(x+side*4.5,hy-6,3.6,1.3,HD);chunk(x-side*.5,hy-10.2,4.4,1.1,HL);
    g.strokeStyle=HD;g.lineWidth=1;g.lineCap='round';g.beginPath();
    g.moveTo(x-side*7.5,hy-8.6);g.quadraticCurveTo(x-side*1,hy-11.2,x+side*6.8,hy-6.2);
    g.moveTo(x-side*5,hy-5.6);g.quadraticCurveTo(x+side*0.5,hy-7.6,x+side*8,hy-3.4);g.stroke();
    g.strokeStyle=HL;g.beginPath();g.moveTo(x-side*4.2,hy-9.8);g.quadraticCurveTo(x+side*1,hy-11.6,x+side*5.2,hy-8);g.stroke();
    g.fillStyle=HC;E(x-side*9.6,hy+1.1,2.1,3.3);
  }else{
    g.fillStyle=HC;g.beginPath();
    g.moveTo(x-10.8,hy+2.5);
    g.quadraticCurveTo(x-11.5,hy-6,x-6,hy-10.2);
    g.quadraticCurveTo(x-1,hy-13.2,x+4.5,hy-12.2);
    g.quadraticCurveTo(x+10.5,hy-11,x+11,hy-4);
    g.quadraticCurveTo(x+11.2,hy-0.5,x+9.6,hy+0.8);
    g.lineTo(x+7.6,hy-1.2);g.lineTo(x+5.4,hy+1.5);g.lineTo(x+3.1,hy-1.1);g.lineTo(x+0.6,hy+0.9);g.lineTo(x-2,hy-1.7);g.lineTo(x-4.8,hy-0.1);g.lineTo(x-7.4,hy-1.6);
    g.quadraticCurveTo(x-10.2,hy-0.6,x-10.8,hy+2.5);
    g.closePath();g.fill();
    chunk(x-3.5,hy-8.2,5,1.4,HD);chunk(x+4.8,hy-6.4,4,1.3,HD);chunk(x+0.5,hy-10,4.6,1.1,HL);
    g.strokeStyle=HD;g.lineWidth=1;g.lineCap='round';g.beginPath();
    g.moveTo(x-8.2,hy-5.8);g.quadraticCurveTo(x-3,hy-8.6,x+4.2,hy-4.6);
    g.moveTo(x-6.4,hy-3.2);g.quadraticCurveTo(x-1,hy-5.2,x+6.2,hy-2.4);g.stroke();
    g.strokeStyle=HL;g.beginPath();g.moveTo(x-4.4,hy-8.9);g.quadraticCurveTo(x+0.5,hy-10.2,x+4.8,hy-7.2);g.stroke();
    g.fillStyle=HC;E(x-10.4,hy-0.2,2.6,3.2);E(x+10.4,hy-0.2,2.6,3.2);
  }
  }
  if(HS==='ponytail'){
    g.fillStyle='#ef7ba6';
    if(up){E(x,hy-5.4,3.6,1.9);
      g.fillStyle=HC;g.beginPath();g.moveTo(x-2.9,hy-4.6);g.lineTo(x+2.9,hy-4.6);g.lineTo(x+1.7,hy+11.2);g.quadraticCurveTo(x+0.9,hy+13.2,x,hy+13.9);g.quadraticCurveTo(x-0.9,hy+13.2,x-1.7,hy+11.2);g.closePath();g.fill();
      g.strokeStyle=HD;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.moveTo(x+1.1,hy-3.2);g.quadraticCurveTo(x+1.5,hy+4,x+0.7,hy+11.4);g.stroke();
      g.fillStyle='#ef7ba6';E(x,hy-4.7,3.5,1.5);g.fillStyle='rgba(255,255,255,.4)';E(x-1,hy-5.3,.95,.6);
    }else if(side){g.fillStyle=HC;E(x-side*9.2,hy-4.4,1.9,1.9);
      g.beginPath();g.moveTo(x-side*8.6,hy-4.8);
      g.quadraticCurveTo(x-side*13.6,hy+1,x-side*11.8,hy+10.4);
      g.quadraticCurveTo(x-side*10.8,hy+12.6,x-side*9.2,hy+10.8);
      g.quadraticCurveTo(x-side*8.2,hy+2,x-side*8,hy-3.4);
      g.closePath();g.fill();
      g.strokeStyle=HD;g.lineWidth=1.2;g.lineCap='round';g.beginPath();g.moveTo(x-side*10.6,hy-2);g.quadraticCurveTo(x-side*11.8,hy+4,x-side*10.9,hy+9.6);g.stroke();
      g.strokeStyle=HD;g.beginPath();g.moveTo(x-side*11.9,hy+0.5);g.quadraticCurveTo(x-side*12.4,hy+5,x-side*11.7,hy+9);g.stroke();
      g.fillStyle='#ef7ba6';E(x-side*11.3,hy-0.6,2.3,1.6);g.fillStyle='rgba(255,255,255,.4)';E(x-side*12,hy-1.2,.8,.55);
      g.strokeStyle=shade('#ef7ba6',-25);g.lineWidth=.9;g.beginPath();g.moveTo(x-side*13.2,hy+0.8);g.quadraticCurveTo(x-side*11.3,hy+1.7,x-side*9.4,hy+0.8);g.stroke();
    }else{E(x+10.5,hy+1.6,1.7,1.7);
      g.fillStyle=HC;g.beginPath();g.moveTo(x+9.1,hy+2.4);
      g.quadraticCurveTo(x+13.9,hy+3.4,x+13.6,hy+8.2);
      g.quadraticCurveTo(x+13.3,hy+11.8,x+11.6,hy+13.7);
      g.quadraticCurveTo(x+10.2,hy+11.9,x+9.9,hy+8.4);
      g.quadraticCurveTo(x+9.6,hy+4.6,x+9.1,hy+2.4);g.closePath();g.fill();
      g.strokeStyle=HD;g.lineWidth=1.2;g.lineCap='round';g.beginPath();g.moveTo(x+12.2,hy+3.4);g.quadraticCurveTo(x+12.9,hy+7.8,x+11.9,hy+12.2);g.stroke();
      g.fillStyle='#ef7ba6';E(x+11.4,hy+3.2,2.3,1.5);g.fillStyle='rgba(255,255,255,.4)';E(x+10.7,hy+2.6,.8,.55);
    }
  }
  if(!up){
    const ex=side*3.5;
    g.strokeStyle='#3a2a1c';g.lineWidth=1.25;g.lineCap='round';g.beginPath();
    if(side){g.moveTo(x+side*3,hy-0.8);g.quadraticCurveTo(x+side*4.7,hy-2,x+side*6.4,hy-0.9)}
    else{g.moveTo(x-5.6,hy-0.7);g.quadraticCurveTo(x-3.7,hy-1.9,x-1.8,hy-0.8);
      g.moveTo(x+1.8,hy-0.8);g.quadraticCurveTo(x+3.7,hy-1.9,x+5.6,hy-0.7)}
    g.stroke();
    const eyeX=side?x+side*4.7:x-3.7;
    if(o.dizzy){
      g.strokeStyle='#26221f';g.lineWidth=1.1;g.beginPath();
      for(const sgn of (side?[1]:[-1,1])){const cx=x+sgn*3.7+ (side?side*1:0);
        const exx=side?eyeX:cx;
        g.moveTo(exx-1.3,hy+0.6);g.lineTo(exx+1.3,hy+2.8);g.moveTo(exx+1.3,hy+0.6);g.lineTo(exx-1.3,hy+2.8)}
      g.stroke();
    }else if(o.stung||blink){
      g.strokeStyle='#26221f';g.lineWidth=1.1;g.beginPath();
      if(side){g.moveTo(eyeX-1.6,hy+1.5);g.quadraticCurveTo(eyeX,hy+2.5,eyeX+1.6,hy+1.5)}
      else{g.moveTo(x-5.3,hy+1.5);g.quadraticCurveTo(x-3.7,hy+2.5,x-2.1,hy+1.5);
        g.moveTo(x+2.1,hy+1.5);g.quadraticCurveTo(x+3.7,hy+2.5,x+5.3,hy+1.5)}
      g.stroke();
    }else{
      // eye color (batch 2): iris in the look color, darker pupil center, same white catchlight and geometry
      const EC=EYE_COL[look.eyes]||'#4a2e1c';
      g.fillStyle=EC;
      if(side)E(eyeX,hy+1.7,1.4,1.95);
      else{E(x-3.7,hy+1.7,1.5,2.05);E(x+3.7,hy+1.7,1.5,2.05)}
      g.fillStyle=shade(EC,-62);
      if(side)E(eyeX+side*.2,hy+1.8,.72,1.02);
      else{E(x-3.7,hy+1.8,.78,1.08);E(x+3.7,hy+1.8,.78,1.08)}
      g.fillStyle='#fff';
      if(side)E(eyeX+side*.4,hy+1,0.5,0.6);
      else{E(x-3.9,hy+1,0.55,0.65);E(x+3.5,hy+1,0.55,0.65)}
    }
    g.fillStyle='#e8a06a';g.beginPath();
    if(side){g.moveTo(x+side*9.3,hy+2.7);g.lineTo(x+side*9.3,hy+4.1);g.lineTo(x+side*10.7,hy+3.4)}
    else{g.moveTo(x-1,hy+3.1);g.lineTo(x+1,hy+3.1);g.lineTo(x,hy+4.3)}
    g.closePath();g.fill();
    g.strokeStyle='#7a4a30';g.lineWidth=.95;g.lineCap='round';g.beginPath();
    if(side)g.arc(x+side*7.2,hy+4.2,1.8,Math.PI*.15,Math.PI*.7);
    else g.arc(x,hy+4.3,2.3,Math.PI*.18,Math.PI*.82);
    g.stroke();
  }
  if(wk&&wk.hatS&&!up){g.fillStyle='rgba(40,25,15,.16)';g.beginPath();
    g.ellipse(x-side*1,hy-4.6,8.4,2.4,0,0,Math.PI);g.fill()}
  // look accessories (batch 2): worn clothing wins — clothing glasses/shades suppress look glasses, a clothing hat suppresses the look hat
  const LK_G=look.glasses||'round',LK_H=look.hat||'none',wornGlasses=as==='glasses'||as==='shades',wornHat=!!(wk&&wk.hatS);
  if(!wornGlasses&&LK_G!=='none')drawLookGlasses(g,LK_G,x,hy,side,up);
  if(!wornHat&&LK_H!=='none'){if(!up){g.fillStyle='rgba(40,25,15,.16)';g.beginPath();g.ellipse(x-side*1,hy-4.6,8.4,2.4,0,0,Math.PI);g.fill()}
    drawLookHat(g,LK_H,x,hy,side,up)}
  if(wk&&(wk.hatS||as))wearHead(g,wk,x,hy,side,up);
}
// worn clothing cache: colors/shapes resolved only when S.wear changes, so drawPerson allocates nothing per frame
function wearK(){const k=G.wearK,w=S&&S.wear;if(!w)return null;
  if(k.s===S&&k.hat===w.hat&&k.top===w.top&&k.bot===w.bot&&k.shoe===w.shoe&&k.acc===w.acc)return k;
  k.s=S;for(const sl of WEAR_SLOTS){const id=w[sl],it=id&&(IT[id]||IT['cl_'+id]);k[sl]=id||null;k[sl+'C']=it?it.col:null;k[sl+'D']=it?shade(it.col,-45):null;k[sl+'S']=it?it.shape:null}return k}
function wearBody(g,k,x,ty,side,up){
  const E=(a,b,rx,ry)=>{g.beginPath();g.ellipse(a,b,rx,ry,0,0,6.2832);g.fill()},ts=k.topS;
  if(ts==='hoodie'){g.fillStyle=k.topD;if(up)E(x,ty+3,6,3.5);else{g.fillRect(x-5,ty,10,2);rrect(x-4.5,ty+7,9,4,1.5,g);
    if(!side){g.fillStyle=k.topC;g.fillRect(x-3.4,ty+2.5,1.2,6);g.fillRect(x+2.2,ty+2.5,1.2,6);
      g.fillStyle=k.topD;E(x-2.8,ty+9,1,1.3);E(x+2.8,ty+9,1,1.3)}}}
  else if(ts==='raincoat'){g.fillStyle=k.topC;g.fillRect(x-7.5,ty+9,15,4.5);g.fillStyle=k.topD;g.fillRect(x-7.5,ty+12.5,15,1);if(!up&&!side){g.fillStyle='#fff4c2';E(x,ty+5,.9,.9);E(x,ty+9,.9,.9)}}
  else if(ts==='tee'&&!up){g.fillStyle=k.topD;g.fillRect(x-3,ty,6,1.4);
    g.strokeStyle=shade(k.topD,-30);g.lineWidth=.7;g.setLineDash([1.6,1.4]);g.beginPath();
    g.moveTo(x-6,ty+11.5);g.lineTo(x+6,ty+11.5);g.stroke();g.setLineDash([])}
  else if(ts==='turtle'){g.fillStyle=k.topD;rrect(x-5.5,ty-4.5,11,5.5,2,g);g.fillStyle=k.topC;rrect(x-4.5,ty-3.8,9,4,1.5,g);
    g.fillStyle=k.topD;for(let i=0;i<4;i++)g.fillRect(x-4+i*2.4,ty+2,1.1,9)}
  else if(ts==='jacket'){g.fillStyle=k.topD;g.fillRect(x-6.5,ty+1,13,11);g.fillStyle=k.topC;g.fillRect(x-5.5,ty+2,11,9);
    g.fillStyle=k.topD;g.fillRect(x-1,ty+2,2,9);if(!up){g.fillStyle='#f2c230';E(x-3.4,ty+8.5,1,1);E(x+3.4,ty+8.5,1,1)}}
  else if(ts==='sweater'){g.fillStyle=k.topC;g.fillRect(x-7.5,ty+1,15,11);g.fillStyle=k.topD;
    for(let i=0;i<3;i++)g.fillRect(x-7.5,ty+3.5+i*3.2,15,1.5);
    g.fillStyle=shade(k.topC,-30);g.fillRect(x-7.5,ty+10,15,2)}
  else if(ts==='flannel'){g.fillStyle=k.topC;g.fillRect(x-7.5,ty+1,15,11);
    g.globalAlpha=.4;g.fillStyle=k.topD;for(let i=0;i<2;i++)g.fillRect(x-7.5,ty+4+i*4.2,15,1.1);
    g.strokeStyle=k.topD;g.lineWidth=.8;g.beginPath();
    for(let i=0;i<3;i++){g.moveTo(x-5+i*5,ty+1);g.lineTo(x-5+i*5,ty+12)}g.stroke();g.globalAlpha=1;
    g.fillStyle=shade(k.topC,-30);g.fillRect(x-7.5,ty+10,15,2)}
  else if(ts==='vest'){g.fillStyle=k.topC;rrect(x-6.5,ty,13,11,4,g);g.fillStyle=k.topD;
    for(let i=0;i<4;i++)g.fillRect(x-6.5,ty+2.4+i*2.6,13,1);
    g.fillStyle=shade(k.topC,34);for(let i=0;i<4;i++)g.fillRect(x-6.5,ty+2.4+i*2.6,13,.8);
    g.fillStyle=k.topD;g.fillRect(x-1,ty,2,11)}
  else if(ts==='cardigan'){g.fillStyle=k.topC;g.fillRect(x-7.5,ty,15,12);
    g.fillStyle=shade(k.topC,-45);g.fillRect(x-1.6,ty,3.2,12);
    g.fillStyle='#f4efe4';for(let i=0;i<4;i++)E(x,ty+2.5+i*2.8,.8,.8);
    g.strokeStyle=k.topD;g.lineWidth=.9;g.lineCap='round';g.beginPath();
    g.moveTo(x-7.5,ty+2);g.lineTo(x-7.5,ty+11);g.moveTo(x+7.5,ty+2);g.lineTo(x+7.5,ty+11);g.stroke()}
  else if(ts==='trackjack'){g.fillStyle=k.topC;g.fillRect(x-7.5,ty+1,15,11);
    g.fillStyle=k.topD;g.fillRect(x-1,ty+1,2,11);
    g.fillStyle='#f4efe4';g.fillRect(x-7.5,ty+2.5,2,9.5);g.fillRect(x+5.5,ty+2.5,2,9.5);
    g.fillStyle=shade(k.topC,-42);g.fillRect(x-4.5,ty-1.5,9,3);
    g.strokeStyle=shade(k.topC,-55);g.lineWidth=.9;g.lineCap='round';g.beginPath();
    g.moveTo(x-7.5,ty+12);g.lineTo(x+7.5,ty+12);g.stroke()}
  else if(ts==='windbreaker'){g.fillStyle=k.topC;g.fillRect(x-7.5,ty+1,15,11);
    g.fillStyle=shade(k.topC,-42);g.fillRect(x-1.2,ty+1,2.4,11);
    g.fillStyle='#f4efe4';g.beginPath();g.moveTo(x-7.5,ty+9.5);g.lineTo(x+7.5,ty+4);g.lineTo(x+7.5,ty+6.5);g.lineTo(x-7.5,ty+12);g.closePath();g.fill();
    g.strokeStyle=shade(k.topC,46);g.lineWidth=1;g.lineCap='round';g.beginPath();
    g.moveTo(x-7.5,ty+2);g.lineTo(x+7.5,ty+2);g.stroke();
    g.fillStyle=shade(k.topC,30);g.fillRect(x-7.5,ty+10.5,15,1.5)}
  else if(ts==='varsity'){g.fillStyle=k.topC;g.fillRect(x-7.5,ty+1,15,11);
    g.fillStyle=shade(k.topC,40);g.fillRect(x-7.5,ty+1,3,11);g.fillRect(x+4.5,ty+1,3,11);
    g.fillStyle=k.topD;g.fillRect(x-1,ty+1,2,11);
    g.fillStyle='#f4efe4';for(let i=0;i<3;i++)E(x,ty+3.5+i*3,.9,.9);
    g.strokeStyle=shade(k.topC,-45);g.lineWidth=.9;g.lineCap='round';g.beginPath();
    g.moveTo(x-7.5,ty+1);g.lineTo(x-7.5,ty+12);g.moveTo(x+7.5,ty+1);g.lineTo(x+7.5,ty+12);g.stroke()}
  else if(ts==='kimono'){g.fillStyle=k.topC;g.fillRect(x-7.5,ty+1,15,11);
    g.strokeStyle=k.topD;g.lineWidth=1.4;g.lineCap='round';g.beginPath();
    g.moveTo(x-6,ty+2);g.quadraticCurveTo(x+2,ty+7,x+6,ty+12);g.stroke();
    g.fillStyle=k.topD;g.fillRect(x-7.5,ty+7,15,3);
    g.fillStyle=shade(k.topD,-40);g.fillRect(x-7.5,ty+9.4,15,.6);
    g.fillStyle=k.topC;E(x+2.4,ty+8.5,2,1.6);
    g.strokeStyle=shade(k.topC,40);g.lineWidth=.8;g.beginPath();
    g.moveTo(x-7.5,ty+1.8);g.lineTo(x+7.5,ty+1.8);g.stroke()}
  else if(ts==='karategi'){g.fillStyle=k.topC;g.fillRect(x-7.5,ty+1,15,11);
    g.strokeStyle=k.topD;g.lineWidth=1.6;g.lineCap='round';g.beginPath();
    g.moveTo(x-5,ty+1.5);g.lineTo(x+1,ty+8);g.moveTo(x+5,ty+1.5);g.lineTo(x-1,ty+8);g.stroke();
    g.fillStyle='#2e2a26';g.fillRect(x-7.5,ty+8,15,2.6);
    g.fillStyle=shade(k.topC,-30);g.fillRect(x-7.5,ty+10,15,2)}
  else if(ts==='safarivest'){g.fillStyle=k.topC;rrect(x-6.5,ty,13,11,3,g);
    g.fillStyle=shade(k.topC,-42);g.fillRect(x-1.2,ty,2.4,11);
    g.strokeStyle=shade(k.topC,-60);g.lineWidth=.8;g.lineCap='round';g.beginPath();
    g.moveTo(x-5.6,ty+4.6);g.lineTo(x-1.6,ty+4.6);g.moveTo(x+1.6,ty+4.6);g.lineTo(x+5.6,ty+4.6);
    g.moveTo(x-5.6,ty+8.8);g.lineTo(x-1.6,ty+8.8);g.moveTo(x+1.6,ty+8.8);g.lineTo(x+5.6,ty+8.8);g.stroke();
    g.fillStyle=k.topD;E(x-3.6,ty+5.2,.8,.8);E(x+3.6,ty+5.2,.8,.8);E(x-3.6,ty+9.4,.8,.8);E(x+3.6,ty+9.4,.8,.8);
    g.fillStyle=shade(k.topC,40);g.fillRect(x-6.5,ty+.8,13,.8)}
  else if(ts==='poncho'){g.fillStyle=k.topC;
    g.beginPath();g.moveTo(x-9,ty+1);g.lineTo(x+9,ty+1);g.lineTo(x+11.5,ty+12);g.lineTo(x-11.5,ty+12);g.closePath();g.fill();
    g.strokeStyle=shade(k.topC,-45);g.lineWidth=1;g.lineCap='round';g.beginPath();
    g.moveTo(x-9.5,ty+8.5);g.lineTo(x+9.5,ty+8.5);g.moveTo(x-9.5,ty+10.5);g.lineTo(x+9.5,ty+10.5);g.stroke();
    g.fillStyle=shade(k.topC,-55);g.fillRect(x-2.2,ty+1,4.4,4.2);
    g.strokeStyle=shade(k.topC,40);g.lineWidth=.8;g.beginPath();
    g.moveTo(x-7,ty+3);g.lineTo(x-4,ty+12);g.moveTo(x+7,ty+3);g.lineTo(x+4,ty+12);g.stroke()}
  if(up&&!k.topS){g.fillStyle='rgba(255,255,255,.10)';
    g.beginPath();g.ellipse(x-7,ty+4,2.6,4,0.35,0,6.2832);g.fill();
    g.beginPath();g.ellipse(x+7,ty+4,2.6,4,-0.35,0,6.2832);g.fill()}
  if(up&&k.topS&&k.topS!=='hoodie'&&k.topC){g.fillStyle=shade(k.topC,-45);
    g.beginPath();g.ellipse(x,ty+1,4.6,2.6,0,0,6.2832);g.fill();
    g.strokeStyle=shade(k.topC,-70);g.lineWidth=.8;g.lineCap='round';g.beginPath();
    g.moveTo(x-6.5,ty+5);g.quadraticCurveTo(x,ty+7.5,x+6.5,ty+5);g.stroke();
    g.strokeStyle=shade(k.topC,40);g.lineWidth=.7;g.beginPath();
    g.moveTo(x-4.6,ty+.6);g.quadraticCurveTo(x,ty+2.6,x+4.6,ty+.6);g.stroke()}
  if(k.botS==='overalls'){g.fillStyle=k.botC;g.fillRect(x-5,ty,1.6,6);g.fillRect(x+3.4,ty,1.6,6);rrect(x-4.5,ty+5,9,8,2,g);if(!up){g.fillStyle=k.botD;E(x-3.2,ty+5.8,.8,.8);E(x+3.2,ty+5.8,.8,.8)}}
  if(k.accS==='backpack'){if(up){g.fillStyle=k.accC;rrect(x-6,ty+1,12,11,3,g);g.fillStyle=k.accD;rrect(x-6,ty+1,12,4,2,g)}
    else{g.fillStyle=k.accD;if(side)g.fillRect(x-side*2-.9,ty,1.8,9);else{g.fillRect(x-5.5,ty,1.8,9);g.fillRect(x+3.7,ty,1.8,9)}}}
}
function wearHead(g,k,x,hy,side,up){
  const E=(a,b,rx,ry)=>{g.beginPath();g.ellipse(a,b,rx,ry,0,0,6.2832);g.fill()},hs=k.hatS,as=k.accS,ex=up?0:side*3.5;
  if(as==='scarf'){g.fillStyle=k.accC;rrect(x-8,hy+7.5,16,4.5,2,g);g.fillStyle=k.accD;
    for(let i=0;i<6;i++)g.fillRect(x-7+i*2.8,hy+7.8,1.2,3.9);
    if(!up){g.fillRect(side?x-side*4-1.75:x+2,hy+10,3.5,7)}}
  if((as==='glasses'||as==='shades')&&!up){g.strokeStyle=k.accC;g.lineWidth=1.05;if(as==='shades')g.fillStyle='rgba(20,20,30,.85)';
    for(let i=-1;i<=1;i+=2){if(side&&i!==side)continue;const lx=x+(side?ex+side*.4:i*3.6+ex);
      if(as==='shades'){g.beginPath();g.arc(lx,hy+1,2.7,0,6.2832);g.fill();g.stroke()}
      else{g.fillStyle='rgba(190,220,245,.13)';g.beginPath();if(g.roundRect)g.roundRect(lx-3,hy-1.4,6,4.8,1.7);else g.rect(lx-3,hy-1.4,6,4.8);g.fill();g.strokeStyle=k.accC;g.lineWidth=1.05;g.beginPath();if(g.roundRect)g.roundRect(lx-3,hy-1.4,6,4.8,1.7);else g.rect(lx-3,hy-1.4,6,4.8);g.stroke()}}
    if(side){g.beginPath();g.moveTo(x+ex-side*2.6,hy+.2);g.lineTo(x-side*5.5,hy-.2);g.stroke()}
    else{g.beginPath();g.moveTo(x-1+ex,hy+.6);g.lineTo(x+1+ex,hy+.6);g.stroke();
      g.beginPath();g.moveTo(x-6.6+ex,hy+.4);g.lineTo(x-9.6+ex,hy-.1);g.moveTo(x+6.6+ex,hy+.4);g.lineTo(x+9.6+ex,hy-.1);g.stroke()}
    g.fillStyle='rgba(255,255,255,.22)';E(x-4.4+ex,hy+0.2,.55,.55);E(x+2.8+ex,hy+0.2,.55,.55);
    if(as==='glasses'){g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=.55;g.lineCap='round';g.beginPath();
      g.moveTo(x-5.4+ex,hy-.4);g.lineTo(x-2.4+ex,hy+2.2);g.stroke();
      // glasses refinement (style cycle 78): matching diagonal glint on the right lens (front view) + a soft top-edge sheen line on each lens gives the glass balanced depth
      if(!side){g.beginPath();g.moveTo(x+1.6+ex,hy-.4);g.lineTo(x+4.6+ex,hy+2.2);g.stroke()}
      g.strokeStyle='rgba(255,255,255,.30)';g.beginPath();
      if(side){g.moveTo(x+ex-2.4,hy-1);g.lineTo(x+ex+2.4,hy-1)}else{g.moveTo(x-5.6+ex,hy-1);g.lineTo(x-.8+ex,hy-1);g.moveTo(x+.8+ex,hy-1);g.lineTo(x+5.6+ex,hy-1)}g.stroke()}}
  if(hs==='cap'){g.fillStyle=k.hatC;g.beginPath();g.ellipse(x,hy-5,11,7.5,0,Math.PI,0);g.fill();E(x,hy-12.3,1.4,1);
    if(!up){g.fillStyle=k.hatD;if(side)E(x+side*8,hy-5,7,2);else E(x,hy-4.5,11.5,2.4)}}
  else if(hs==='beanie'){g.fillStyle=k.hatC;g.beginPath();g.ellipse(x,hy-4,11.6,9.5,0,Math.PI,0);g.fill();g.fillStyle=k.hatD;g.fillRect(x-11.6,hy-6,23.2,3);g.fillStyle='#f7f3ea';E(x,hy-14,3,3)}
  else if(hs==='sunhat'){g.fillStyle=k.hatC;E(x,hy-6,up?15:17,4.5);g.beginPath();g.ellipse(x,hy-7,9,7,0,Math.PI,0);g.fill();g.fillStyle=k.hatD;g.fillRect(x-9,hy-9,18,2)}
  else if(hs==='bucket'){g.fillStyle=k.hatC;g.beginPath();g.ellipse(x,hy-6,10.5,7,0,Math.PI,0);g.fill();
    g.beginPath();g.ellipse(x,hy-5,up?13:15,4.2,0,0,6.2832);g.fill();
    g.fillStyle=k.hatD;g.fillRect(x-9,hy-7.5,18,1.6);
    g.strokeStyle=shade(k.hatC,-38);g.lineWidth=.9;g.beginPath();
    g.moveTo(x-4,hy-11);g.lineTo(x-4,hy-6);g.moveTo(x+4,hy-11);g.lineTo(x+4,hy-6);g.stroke()}
  else if(hs==='cowboy'){g.fillStyle=k.hatC;g.beginPath();g.ellipse(x,hy-5,11.5,6.5,0,Math.PI,0);g.fill();
    E(x,hy-5,up?12:14.5,3.4);
    g.beginPath();g.ellipse(x,hy-8,7,6,0,Math.PI,0);g.fill();
    g.fillStyle=k.hatD;g.fillRect(x-7,hy-9.5,14,1.8);
    g.strokeStyle=shade(k.hatC,-40);g.lineWidth=.9;g.beginPath();
    g.moveTo(x-3.5,hy-13.5);g.quadraticCurveTo(x,hy-11.5,x+3.5,hy-13.5);g.stroke()}
  else if(hs==='crown'){for(let i=0;i<7;i++){const a=Math.PI+i*Math.PI/6,px=x+Math.cos(a)*10,py=hy-4+Math.sin(a)*6;
    g.fillStyle=i&1?'#fff6d6':k.hatC;E(px,py,2.5,2.5);g.fillStyle='#ffd25e';E(px,py,.9,.9)}}
  else if(hs==='tophat'){g.fillStyle=k.hatC;E(x,hy-5,up?12:14,4);g.fillRect(x-7.5,hy-17.5,15,12.5);
    g.fillStyle=k.hatD;g.fillRect(x-7.5,hy-9,15,3.4);g.fillStyle=shade(k.hatC,42);g.fillRect(x-7.5,hy-17.5,15,1.6)}
  else if(hs==='mortarboard'){g.fillStyle=shade(k.hatC,-24);g.fillRect(x-6,hy-11,12,3);
    g.fillStyle=k.hatC;g.save();g.translate(x+side*1.5,hy-14.5);g.rotate(-.1);g.fillRect(-11,-2.6,22,5.2);g.restore();
    g.fillStyle=shade(k.hatC,38);g.save();g.translate(x+side*1.5,hy-14.5);g.rotate(-.1);g.fillRect(-11,-2.6,22,1.3);g.restore();
    g.fillStyle=shade(k.hatC,-55);E(x+side*1.5,hy-17.2,1.6,1.2);
    g.strokeStyle='#e8c66a';g.lineWidth=1.1;g.lineCap='round';g.beginPath();
    g.moveTo(x+side*1.5+8.5,hy-14.5);g.lineTo(x+side*1.5+8.5,hy-8.8);g.stroke();
    g.fillStyle='#e8c66a';E(x+side*1.5+8.5,hy-7.8,1.4,1.4)}
  else if(hs==='flatcap'){g.fillStyle=k.hatC;g.beginPath();g.ellipse(x,hy-5,10.5,6.5,0,Math.PI,0);g.fill();E(x,hy-11,1.6,1.2);
    g.strokeStyle=k.hatD;g.lineWidth=.8;g.beginPath();g.moveTo(x-6.5,hy-8);g.lineTo(x-10.2,hy-4.2);g.moveTo(x+6.5,hy-8);g.lineTo(x+10.2,hy-4.2);g.stroke();
    if(!up){g.fillStyle=k.hatD;if(side)E(x+side*7.5,hy-4.5,6,1.8);else E(x,hy-4,10.5,2)}}
  else if(hs==='headband'){g.strokeStyle=k.hatC;g.lineWidth=3.4;g.lineCap='round';g.beginPath();
    if(up)g.ellipse(x,hy-5,10.8,5,0,0,6.2832);
    else if(side)g.ellipse(x+side*1,hy-5,8,6,-side*.15,Math.PI*1.02,Math.PI*1.98);
    else g.ellipse(x,hy-5,10.4,6.4,0,Math.PI*1.04,Math.PI*1.96);
    g.stroke();g.fillStyle=k.hatD;E(x,hy-11.5,1.6,2.2)}
  else if(hs==='beret'){g.fillStyle=k.hatC;g.beginPath();
    g.ellipse(x+side*2,hy-8,12,5.5,-side*.12,Math.PI,0);g.fill();
    g.fillStyle=shade(k.hatC,-42);g.fillRect(x-8+side*2,hy-8.5,16,2);
    g.strokeStyle=shade(k.hatC,-30);g.lineWidth=1.2;g.lineCap='round';g.beginPath();
    g.moveTo(x+side*2-6,hy-11);g.quadraticCurveTo(x+side*2,hy-12.5,x+side*2+6,hy-11);g.stroke();
    g.fillStyle=k.hatD;E(x+side*2,hy-13.5,1.5,1.8)}
  else if(hs==='headphones'){g.strokeStyle=k.hatC;g.lineWidth=3.2;g.lineCap='round';g.beginPath();
    if(up)g.ellipse(x,hy-4,10.5,8.5,0,Math.PI,0);
    else if(side)g.ellipse(x+side*1.5,hy-4,9,8.5,-side*.12,Math.PI*1.05,Math.PI*1.95);
    else g.ellipse(x,hy-4,10.5,9,0,Math.PI*1.02,Math.PI*1.98);
    g.stroke();
    g.fillStyle=k.hatC;
    if(up){E(x-10.5,hy,3.6,5);E(x+10.5,hy,3.6,5)}
    else if(side)E(x+side*8.5,hy+1,3.8,5.2);
    else{E(x-10,hy+1,3.8,5.2);E(x+10,hy+1,3.8,5.2)}
    g.fillStyle=k.hatD;
    if(up){E(x-10.5,hy,1.8,2.8);E(x+10.5,hy,1.8,2.8)}
    else if(side)E(x+side*8.5,hy+1,2,3);
    else{E(x-10,hy+1,2,3);E(x+10,hy+1,2,3)}}
  else if(hs==='antlers'){g.strokeStyle=k.hatC;g.lineWidth=3.4;g.lineCap='round';g.beginPath();
    if(up)g.ellipse(x,hy-5,10.8,5,0,0,6.2832);
    else g.ellipse(x+side*1,hy-5,10.4,6.4,0,Math.PI*1.04,Math.PI*1.96);
    g.stroke();
    g.strokeStyle=shade(k.hatC,-30);g.lineWidth=1.6;g.beginPath();
    g.moveTo(x-6+side*1,hy-9);g.quadraticCurveTo(x-9+side*1,hy-14,x-7+side*1,hy-18);
    g.moveTo(x+6+side*1,hy-9);g.quadraticCurveTo(x+9+side*1,hy-14,x+7+side*1,hy-18);
    g.moveTo(x-8.2+side*1,hy-13);g.lineTo(x-11.5+side*1,hy-15.5);
    g.moveTo(x-7.2+side*1,hy-15.5);g.lineTo(x-9.5+side*1,hy-18.5);
    g.moveTo(x+8.2+side*1,hy-13);g.lineTo(x+11.5+side*1,hy-15.5);
    g.moveTo(x+7.2+side*1,hy-15.5);g.lineTo(x+9.5+side*1,hy-18.5);g.stroke();
    g.fillStyle='#c0392b';E(x-7+side*1,hy-18,1.4,1.4);E(x+7+side*1,hy-18,1.4,1.4)}
  else if(hs==='ushanka'){g.fillStyle=k.hatC;g.beginPath();g.ellipse(x,hy-5,10.8,8.5,0,Math.PI,0);g.fill();
    g.fillStyle=k.hatD;g.fillRect(x-10.8,hy-7,21.6,2.4);
    g.fillStyle=k.hatC;
    if(up){E(x-10.5,hy+1,3.2,4.5);E(x+10.5,hy+1,3.2,4.5)}
    else if(side)E(x+side*8.5,hy+1,3.4,4.8);
    else{E(x-10.2,hy+1,3.4,4.8);E(x+10.2,hy+1,3.4,4.8)}
    g.strokeStyle=shade(k.hatC,-40);g.lineWidth=.8;g.lineCap='round';g.beginPath();
    g.moveTo(x-8,hy-11);g.quadraticCurveTo(x-6,hy-14,x-2,hy-13);
    g.moveTo(x+8,hy-11);g.quadraticCurveTo(x+6,hy-14,x+2,hy-13);g.stroke();
    g.fillStyle=shade(k.hatC,40);E(x,hy-14.5,2.6,2)}
  else if(hs==='goggles'){g.strokeStyle=k.hatD;g.lineWidth=2.6;g.lineCap='round';g.beginPath();
    if(side)g.ellipse(x+side*1,hy-2,10,5,-side*.08,Math.PI*1.1,Math.PI*1.9);
    else if(up)g.ellipse(x,hy-4,10,5,0,0,6.2832);
    else g.ellipse(x,hy-2,10,5,0,Math.PI*1.08,Math.PI*1.92);
    g.stroke();
    g.fillStyle=k.hatC;
    if(up){E(x-4,hy-1,3,2.6);E(x+4,hy-1,3,2.6)}
    else if(side){E(x+side*3,hy-2,4.6,3.2);E(x-side*4,hy-2,2.6,2.4)}
    else{E(x-4.4,hy-2,4.4,3.2);E(x+4.4,hy-2,4.4,3.2)}
    g.fillStyle=shade(k.hatC,55);
    if(up){E(x-4.6,hy-1.6,1.3,1.1);E(x+3.4,hy-1.6,1.3,1.1)}
    else if(side)E(x+side*1.4,hy-2.8,1.4,1.1);
    else{E(x-5.8,hy-2.8,1.3,1.1);E(x+3,hy-2.8,1.3,1.1)}
    g.fillStyle=k.hatD;
    if(!up&&!side)g.fillRect(x-1,hy-2,2,3)}
  else if(hs==='fez'){g.fillStyle=k.hatC;
    g.beginPath();g.moveTo(x-7,hy-6);g.lineTo(x+7,hy-6);g.lineTo(x+5.4,hy-13);g.lineTo(x-5.4,hy-13);g.closePath();g.fill();
    g.fillStyle=k.hatD;g.fillRect(x-7,hy-7.2,14,1.8);
    g.fillStyle=shade(k.hatC,38);g.fillRect(x-5.4,hy-13,10.8,1.6);
    g.strokeStyle=k.hatD;g.lineWidth=1;g.lineCap='round';g.beginPath();
    g.moveTo(x,hy-13);g.quadraticCurveTo(x+side*3,hy-9,x+side*6,hy-11);g.stroke();
    g.fillStyle='#e8c66a';E(x+side*6,hy-10.6,1.3,1.3)}
}
// look-picked glasses (batch 2): drawn when no clothing glasses/shades are worn; lens tint + glint match the clothing pair
function drawLookGlasses(g,st,x,hy,side,up){
  const E=(a,b,rx,ry)=>{g.beginPath();g.ellipse(a,b,rx,ry,0,0,6.2832);g.fill()},
   FC={round:'#2b2b2b',square:'#6b4229',star:'#d9a441',heart:'#ef5da8',aviator:'#b9c2cc',cateye:'#7a4a9e',shades:'#20242a',rimless:'#b9c2cc'}[st]||'#2b2b2b',
   HW={round:3,square:3,star:4.4,heart:3.9,aviator:3.3,cateye:3.3,shades:3.2,rimless:3}[st]||3,
   lens=(cx,s)=>{const cy=hy+1;g.beginPath();
     if(st==='star'){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?1.9:4.4,px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r*.92;i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath()}
     else if(st==='heart'){g.moveTo(cx,cy+3.9);g.bezierCurveTo(cx-4.6,cy+.6,cx-3.4,cy-3.4,cx-1.4,cy-3.2);g.quadraticCurveTo(cx,cy-2.2,cx,cy-1.2);g.quadraticCurveTo(cx,cy-2.2,cx+1.4,cy-3.2);g.bezierCurveTo(cx+3.4,cy-3.4,cx+4.6,cy+.6,cx,cy+3.9)}
     else if(st==='aviator'){g.moveTo(cx-3.1,hy-1.5);g.quadraticCurveTo(cx,hy-2.1,cx+3.1,hy-1.5);g.quadraticCurveTo(cx+3.4,hy+1,cx+1.7,hy+3.9);g.quadraticCurveTo(cx,hy+4.6,cx-1.7,hy+3.9);g.quadraticCurveTo(cx-3.4,hy+1,cx-3.1,hy-1.5)}
     else if(st==='cateye'){const o=s*3.3,inn=-s*3.1;g.moveTo(cx+inn,hy-1.1);g.lineTo(cx+o,hy-2.7);g.quadraticCurveTo(cx+o+s*.5,hy-.4,cx+o-s*.7,hy+2.7);g.quadraticCurveTo(cx,hy+3.9,cx+inn+s*.4,hy+2.9);g.quadraticCurveTo(cx+inn-s*.3,hy,cx+inn,hy-1.1)}
     else if(g.roundRect)g.roundRect(cx-HW,hy-1.5,HW*2,5,st==='round'?2.4:st==='shades'?2.1:.7);
     else g.rect(cx-HW,hy-1.5,HW*2,5)};
  if(up){g.fillStyle=FC;g.fillRect(x-11.3,hy+.3,2.5,1.2);g.fillRect(x+8.8,hy+.3,2.5,1.2);return}
  if(side){const cx=x+side*3.9;lens(cx,side);
    g.fillStyle=st==='shades'?'rgba(18,20,28,.88)':'rgba(190,220,245,.13)';g.fill();
    if(st==='rimless'){g.strokeStyle='rgba(185,194,204,.85)';g.lineWidth=.65;g.beginPath();g.moveTo(cx-HW,hy-1.5);g.lineTo(cx+HW,hy-1.5);g.stroke()}
    else{g.strokeStyle=FC;g.lineWidth=1.05;g.stroke()}
    g.strokeStyle=FC;g.lineWidth=1.05;g.lineCap='round';g.beginPath();g.moveTo(cx-side*(HW-.4),hy+.2);g.lineTo(x-side*5.5,hy-.2);g.stroke();
    g.fillStyle='rgba(255,255,255,.5)';E(cx-side*.8,hy+.1,.5,.55);return}
  for(const i of[-1,1]){const cx=x+i*3.6;lens(cx,i);
    g.fillStyle=st==='shades'?'rgba(18,20,28,.88)':'rgba(190,220,245,.13)';g.fill();
    if(st!=='rimless'){g.strokeStyle=FC;g.lineWidth=1.05;g.stroke()}
    g.fillStyle='rgba(255,255,255,.22)';E(cx-.8,hy+.2,.55,.55);
    if(st==='shades'){g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=.6;g.lineCap='round';g.beginPath();g.moveTo(cx-1.9,hy-.7);g.lineTo(cx+.4,hy+2.1);g.stroke()}}
  g.strokeStyle=FC;g.lineWidth=1.05;g.lineCap='round';
  g.beginPath();g.moveTo(x-.9,hy+.55);g.lineTo(x+.9,hy+.55);g.stroke();
  if(st==='aviator'){g.beginPath();g.moveTo(x-1.1,hy-.75);g.lineTo(x+1.1,hy-.75);g.stroke()}
  for(const i of[-1,1]){g.beginPath();g.moveTo(x+i*(3.6+HW-.3),hy+.35);g.lineTo(x+i*9.7,hy-.15);g.stroke()}
  if(st==='rimless'){g.strokeStyle='rgba(185,194,204,.85)';g.lineWidth=.65;g.beginPath();g.moveTo(x-6.6,hy-1.5);g.lineTo(x+6.6,hy-1.5);g.stroke()}
  else if(st!=='shades'){g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=.55;g.beginPath();
    g.moveTo(x-5.4,hy-.5);g.lineTo(x-2.5,hy+2.2);g.moveTo(x+2.5,hy-.5);g.lineTo(x+5.4,hy+2.2);g.stroke();
    g.strokeStyle='rgba(255,255,255,.30)';g.beginPath();g.moveTo(x-5.6,hy-1.1);g.lineTo(x-.9,hy-1.1);g.moveTo(x+.9,hy-1.1);g.lineTo(x+5.6,hy-1.1);g.stroke()}
}
// look-picked hats (batch 2): drawn after hair in every view when no clothing hat is worn
function drawLookHat(g,st,x,hy,side,up){
  const E=(a,b,rx,ry)=>{g.beginPath();g.ellipse(a,b,rx,ry,0,0,6.2832);g.fill()},
   B={cap:'#d9534f',sunhat:'#e8c66a',beanie:'#2a9d8f',tophat:'#2b2b33',beret:'#8e2f38',cowboy:'#b08954'}[st];
  if(st==='cap'){g.fillStyle=B;g.beginPath();g.ellipse(x,hy-5,11,7.5,0,Math.PI,0);g.fill();E(x,hy-12.3,1.4,1);
    g.fillStyle=shade(B,-45);
    if(up)g.fillRect(x-6,hy-6.8,12,2.2);
    else if(side)E(x+side*8,hy-5,7,2);
    else E(x,hy-4.5,11.5,2.4);
    g.fillStyle=shade(B,42);E(x-3.5,hy-9.5,3.4,1.6)}
  else if(st==='sunhat'){g.fillStyle=B;E(x,hy-6,up?15:17,4.5);g.beginPath();g.ellipse(x,hy-7,9,7,0,Math.PI,0);g.fill();
    g.fillStyle=shade(B,-45);g.fillRect(x-9,hy-9,18,2);g.fillStyle=shade(B,38);E(x-3,hy-10.5,3,1.6)}
  else if(st==='beanie'){g.fillStyle=B;g.beginPath();g.ellipse(x,hy-4,11.6,9.5,0,Math.PI,0);g.fill();g.fillStyle=shade(B,-40);g.fillRect(x-11.6,hy-6,23.2,3);
    g.strokeStyle=shade(B,-55);g.lineWidth=.7;g.beginPath();for(let i=-4;i<=4;i++){g.moveTo(x+i*2.6,hy-6);g.lineTo(x+i*2.6,hy-3)}g.stroke();
    g.fillStyle='#f7f3ea';E(x,hy-14,3,3);g.fillStyle=shade(B,35);E(x-4,hy-9.5,3.6,1.8)}
  else if(st==='tophat'){g.fillStyle=B;E(x,hy-5,up?12:14,4);g.fillRect(x-7.5,hy-17.5,15,12.5);
    g.fillStyle='#6e1f2a';g.fillRect(x-7.5,hy-9,15,3.4);g.fillStyle=shade(B,42);g.fillRect(x-7.5,hy-17.5,15,1.6)}
  else if(st==='flowercrown'){for(let i=0;i<7;i++){const a=Math.PI+i*Math.PI/6,px=x+Math.cos(a)*10,py=hy-4+Math.sin(a)*6;
      g.fillStyle=i&1?'#fff6d6':'#f5a9c4';for(let k=0;k<5;k++){const pa=k*1.2566;E(px+Math.cos(pa)*1.25,py+Math.sin(pa)*1.25,1.1,1.1)}
      g.fillStyle='#ffd25e';E(px,py,.85,.85)}}
  else if(st==='beret'){const off=side*2;g.fillStyle=B;g.beginPath();g.ellipse(x+off,hy-8,12,5.5,side?-side*.12:-.1,Math.PI,0);g.fill();
    g.fillStyle=shade(B,-42);g.fillRect(x-8+off,hy-8.5,16,2);
    g.strokeStyle=shade(B,-30);g.lineWidth=1.2;g.lineCap='round';g.beginPath();g.moveTo(x+off-6,hy-11);g.quadraticCurveTo(x+off,hy-12.5,x+off+6,hy-11);g.stroke();
    g.fillStyle=shade(B,-45);E(x+off,hy-13.5,1.5,1.8)}
  else if(st==='cowboy'){g.fillStyle=B;g.beginPath();g.ellipse(x,hy-5,11.5,6.5,0,Math.PI,0);g.fill();
    E(x,hy-5,up?12:14.5,3.4);
    for(const sd of[-1,1]){g.save();g.translate(x+sd*13.2,hy-6.2);g.rotate(-sd*.38);E(0,0,3.4,1.7);g.restore()}
    g.beginPath();g.ellipse(x,hy-8,7,6,0,Math.PI,0);g.fill();
    g.fillStyle=shade(B,-45);g.fillRect(x-7,hy-9.5,14,1.8);
    g.strokeStyle=shade(B,-40);g.lineWidth=.9;g.lineCap='round';g.beginPath();g.moveTo(x-3.5,hy-13.5);g.quadraticCurveTo(x,hy-11.5,x+3.5,hy-13.5);g.stroke()}
  else if(st==='party'){g.fillStyle='#ef5da8';g.beginPath();g.moveTo(x-7,hy-4.6);g.lineTo(x+7,hy-4.6);g.lineTo(x,hy-14.8);g.closePath();g.fill();
    g.save();g.beginPath();g.moveTo(x-7,hy-4.6);g.lineTo(x+7,hy-4.6);g.lineTo(x,hy-14.8);g.closePath();g.clip();
    g.strokeStyle='#ffd25e';g.lineWidth=2.4;g.beginPath();g.moveTo(x-5,hy-7.8);g.lineTo(x+5,hy-7.8);g.stroke();
    g.strokeStyle='#4fb6c9';g.beginPath();g.moveTo(x-3.2,hy-10.6);g.lineTo(x+3.2,hy-10.6);g.stroke();
    g.strokeStyle='#ffd25e';g.beginPath();g.moveTo(x-1.5,hy-13);g.lineTo(x+1.5,hy-13);g.stroke();g.restore();
    g.fillStyle='#7a4a9e';g.fillRect(x-7,hy-5.9,14,1.9);
    g.fillStyle='#ffd25e';E(x,hy-15.6,2,2);g.fillStyle='rgba(255,255,255,.5)';E(x-.7,hy-16.3,.7,.7)}
}
function drawPlayer(){
  const tool=eqTool(),t=tool?IT[tool.id].tool:null,sw=G.swing>0;
  const dizzy=G.faint>0;
  const onBike=t==='bike';
  const bikeKind=onBike?(tool.id==='t_bike_stunt'?'stunt':'cruiser'):null;
  drawPerson(ctx,G.px,G.py,S.look,G.fx,G.fy,G.step,G.moving,{stung:G.stung>0,dizzy,bike:bikeKind,hopZ:G.hopZ||0,wk:wearK()});
  if(G.moving||bikeKind||dizzy||G.stung>0){G._idleSince=G.t;if(!dizzy&&!(G.stung>0))G._runSince=G._runSince||G.t;else G._runSince=0}else{G._runSince=0;
  if(G.t-(G._idleSince||G.t)>8){const yk=(G.t%3)/3;drawEmo('\u{1F4A4}',G.px+12+Math.sin(G.t*2)*2,G.py-46-yk*6,8+yk*3)}}
  if(!G.moving&&!onBike&&!dizzy&&!(G.stung>0)&&seasonOf(effMonth())==='winter'&&!calm()&&G.t-(G._mistT||0)>2.8){G._mistT=G.t;
    const ms=Math.abs(G.fx)>Math.abs(G.fy)*.9?Math.sign(G.fx):(G.fy<0?-1:1);
    puff(G.px+ms*7,G.py-30,1,'rgba(235,245,255,.5)',{r:2.5,l:.9,up:10,s:20})}
  if(G.moving&&!onBike&&!dizzy){
    const s2=Math.sin(G.step);
    if((G._pf>0)!==(s2>0)){G._pf=s2;puff(G.px+(acaso()*10-5),G.py-2,1,'rgba(215,195,165,.45)',{r:2.2,l:.5,up:14,s:30})}
    if(!G._wmv){G._wmv=1;puff(G.px-6,G.py-2,2,'rgba(215,195,165,.5)',{r:2.8,l:.6,up:16,s:40});
      puff(G.px+6,G.py-2,2,'rgba(215,195,165,.5)',{r:2.8,l:.6,up:16,s:40})}
  }else G._wmv=0;
  if(dizzy){for(let k=0;k<3;k++){const a=G.t*4+k*2.1;drawEmo('⭐',G.px+Math.cos(a)*12,G.py-44+Math.sin(a)*4,8)}return}
  if(!t||onBike)return;
  const side=Math.abs(G.fx)>Math.abs(G.fy)*.9?Math.sign(G.fx):(G.fy<0?-1:1);
  let ang=0,hx=G.px+side*10,hy=G.py-14;
  if(sw&&(t==='net'||t==='axe'||t==='shovel')){const k=1-G.swing/.32;ang=(side>=0?1:-1)*(-1.2+k*2.4);hx=G.px+Math.cos(Math.atan2(G.fy,G.fx))*14;hy=G.py-14+Math.sin(Math.atan2(G.fy,G.fx))*8}
  ctx.save();ctx.translate(hx,hy);ctx.rotate(ang);drawEmo(TOOLS[t],0,0,15);ctx.restore();
  if(G.cast){const c=G.cast,rx=hx+side*6,ry=hy-8;let bx=c.x,by=c.y;
    if(c.st==='fly'){const k=Math.min(1,c.t/.35);bx=lerp(c.sx,c.x,k);by=lerp(c.sy-20,c.y,k)-Math.sin(k*Math.PI)*30}
    ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(rx,ry);ctx.quadraticCurveTo((rx+bx)/2,Math.max(ry,by)+8,bx,by);ctx.stroke();
    if(c.under){ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(bx,by,8,4,0,0,6.283);ctx.stroke()}
    else{const d=c.dip>0?2.5:0;ctx.fillStyle='rgba(255,255,255,.4)';ell(bx,by+3,6,2.5);ctx.fillStyle='#fff';circ(bx,by+d,3.8);ctx.fillStyle='#e2474b';ctx.beginPath();ctx.arc(bx,by+d,3.8,Math.PI,0);ctx.fill()}}
}
function drawNpc(a){
  const P2=a.P,x=a.x,y=a.y,E=ell;
  const walking=a.st==='walk',talking=a.st==='talk';
  const sway=(!walking&&!talking)?Math.sin(G.t*1.8+x*.05)*1.5:0;
  const bob=walking?Math.abs(Math.sin(a.step))*2:(talking?Math.abs(Math.sin(G.t*6))*1.2:0);
  let fx=a.fx,fy=a.fy;
  const pdx=G.px-x,pdy=G.py-y,pd=Math.hypot(pdx,pdy);
  if(a.st==='idle'&&pd<TS*3&&pd>4){fx=pdx/pd;fy=pdy/pd}
  const side=Math.abs(fx)>Math.abs(fy)*.9?Math.sign(fx):0,ex=side*4;
  ctx.fillStyle='rgba(40,30,10,.25)';E(x,y,10,4);
  const lsw=walking?Math.sin(a.step)*3:0;
  ctx.fillStyle=shade(P2.col,-45);
  ctx.fillRect(x-5+sway*.4,y-9+(lsw>0?-1.5:0),4,8);
  ctx.fillRect(x+1+sway*.4,y-9+(lsw<0?-1.5:0),4,8);
  ctx.fillStyle=shade(P2.col,-62);
  E(x-3+sway*.4,y-1+lsw*.3,3,1.8);E(x+3+sway*.4,y-1-lsw*.3,3,1.8);
  // foot volume (style cycle 49): tiny top highlights on the feet give NPC limbs the same lit volume as head/torso
  ctx.fillStyle='rgba(255,255,255,.22)';E(x-3.8+sway*.4,y-1.6+lsw*.3,1.3,.7);E(x+2.2+sway*.4,y-1.6-lsw*.3,1.3,.7);
  ctx.fillStyle=P2.col;rrect(x-8+sway,y-20-bob,16,14,7);
  // torso volume (style cycle 39): soft top-left sheen + lower shade over the body base, matching head/player volume treatment
  ctx.fillStyle='rgba(255,255,255,.16)';E(x+sway-3,y-16.5-bob,4,2.6);
  ctx.fillStyle='rgba(60,35,15,.13)';E(x+sway+2.5,y-8.5-bob,5.5,3);
  ctx.fillStyle='rgba(255,255,255,.28)';E(x+sway+ex*.3,y-12-bob,4.5,5);
  const asw=walking?-Math.sin(a.step)*2.5:(talking?Math.sin(G.t*6)*1.5:0);
  ctx.fillStyle=shade(P2.col,-30);
  E(x-9.5+sway,y-13-bob+asw,2.4,3.4);E(x+9.5+sway,y-13-bob-asw,2.4,3.4);
  ctx.fillStyle='rgba(255,255,255,.18)';E(x-10.1+sway,y-14.2-bob+asw,1,.9);E(x+8.9+sway,y-14.2-bob-asw,1,.9);
  const hop=(a.em&&a.emt>2.2)?Math.sin((2.4-a.emt)/.2*Math.PI)*3:0;
  // ==== clean species head (2026-10-24 rebuild: drawn, not an emoji) ====
  const SP=P2.e,furL=shade(P2.col,28),furD=shade(P2.col,-35),hy2=y-27-bob-hop,up2=fy<-.5&&Math.abs(fx)<.8;
  const hx=x+sway;
  ctx.fillStyle=furD;
  if(SP==='🐰'||SP==='🦘'){for(const s2 of[-1,1]){ctx.save();ctx.translate(hx+s2*5.5,hy2-8);ctx.rotate(s2*.18);ctx.beginPath();ctx.ellipse(0,0,2.6,7,0,0,6.2832);ctx.fill();ctx.restore()}}
  else if(SP==='🐱'||SP==='🦊'||SP==='🐿️'){for(const s2 of[-1,1]){ctx.beginPath();ctx.moveTo(hx+s2*9.5,hy2-4);ctx.lineTo(hx+s2*10.5,hy2-11);ctx.lineTo(hx+s2*4.5,hy2-8.5);ctx.closePath();ctx.fill()}}
  else if(SP==='🦌'){for(const s2 of[-1,1]){ctx.strokeStyle=furD;ctx.lineWidth=1.6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(hx+s2*7,hy2-8);ctx.lineTo(hx+s2*10,hy2-13);ctx.moveTo(hx+s2*8.5,hy2-10.5);ctx.lineTo(hx+s2*11.5,hy2-11.5);ctx.stroke();ctx.fillStyle=furD;ctx.beginPath();ctx.ellipse(hx+s2*9,hy2-5,2.4,3.4,0,0,6.2832);ctx.fill()}}
  else if(SP==='🐻'||SP==='🐨'||SP==='🐹'||SP==='🐭'||SP==='🦦'||SP==='🐵'){const er=SP==='🐨'?4.4:SP==='🐭'?3.8:3;for(const s2 of[-1,1])E(hx+s2*8.6,hy2-7.5,er,er)}
  else if(SP==='🐶'){for(const s2 of[-1,1]){ctx.beginPath();ctx.ellipse(hx+s2*10.3,hy2-1,2.6,5,s2*.25,0,6.2832);ctx.fill()}}
  else if(SP==='🐮'){for(const s2 of[-1,1]){ctx.fillStyle='#e8e0cc';ctx.beginPath();ctx.ellipse(hx+s2*10.6,hy2-5.5,2.8,1.5,s2*.5,0,6.2832);ctx.fill();ctx.fillStyle=furD;E(hx+s2*9.4,hy2-2,2.2,3)}}
  // inner-ear detail (style cycle 19): soft pink inner ear gives species ears volume, matching head sheen/chin treatment
  ctx.fillStyle='rgba(255,205,190,.55)';
  if(SP==='🐰'||SP==='🦘'){for(const s2 of[-1,1]){ctx.save();ctx.translate(hx+s2*5.5,hy2-8);ctx.rotate(s2*.18);ctx.beginPath();ctx.ellipse(0,-.5,1.2,4.2,0,0,6.2832);ctx.fill();ctx.restore()}}
  else if(SP==='🐱'||SP==='🦊'||SP==='🐿️'){for(const s2 of[-1,1]){ctx.beginPath();ctx.moveTo(hx+s2*9.3,hy2-5.6);ctx.lineTo(hx+s2*9.9,hy2-9.6);ctx.lineTo(hx+s2*6,hy2-8);ctx.closePath();ctx.fill()}}
  else if(SP==='🐻'||SP==='🐨'||SP==='🐹'||SP==='🐭'||SP==='🦦'||SP==='🐵'){for(const s2 of[-1,1])E(hx+s2*8.6,hy2-7.5,1.7,1.7)}
  else if(SP==='🐶'){for(const s2 of[-1,1]){ctx.beginPath();ctx.ellipse(hx+s2*10.3,hy2-1,1.2,3,s2*.25,0,6.2832);ctx.fill()}}
  // ear volume (style cycle 59): soft top-left sheen on outer ears gives species ears the same lit volume as the head sheen/chin shade
  ctx.fillStyle='rgba(255,255,255,.20)';
  if(SP==='🐰'||SP==='🦘'){for(const s2 of[-1,1]){ctx.save();ctx.translate(hx+s2*5.5,hy2-8);ctx.rotate(s2*.18);ctx.beginPath();ctx.ellipse(-.8,-3,1,2.8,0,0,6.2832);ctx.fill();ctx.restore()}}
  else if(SP==='🐱'||SP==='🦊'||SP==='🐿️'){for(const s2 of[-1,1])E(hx+s2*8.6,hy2-8.4,1,1.7)}
  else if(SP==='🐻'||SP==='🐨'||SP==='🐹'||SP==='🐭'||SP==='🦦'||SP==='🐵'){for(const s2 of[-1,1])E(hx+s2*7.9,hy2-8.3,1.4,1.4)}
  else if(SP==='🐶'){for(const s2 of[-1,1])E(hx+s2*9.5,hy2-3.2,1,2)}
  else if(SP==='🦌'){for(const s2 of[-1,1])E(hx+s2*8.4,hy2-6.2,1,1.5)}
  else if(SP==='🐮'){for(const s2 of[-1,1])E(hx+s2*8.8,hy2-3,.9,1.3)}
  ctx.fillStyle=furL;E(hx,hy2,10.5,10);
  ctx.fillStyle='rgba(255,255,255,.20)';E(hx-2.8,hy2-4.6,5.2,3);
  ctx.fillStyle='rgba(60,35,15,.14)';E(hx,hy2+7,6.5,2.4);
  // cheek blush (style cycle 29): soft rose cheeks on front view give species heads warmth + face volume, matching player face treatment
  if(!up2&&!side){ctx.fillStyle='rgba(255,138,128,.38)';E(hx-6.7,hy2+3.4,2,1.25);E(hx+6.7,hy2+3.4,2,1.25)}
  if(SP==='🐸'){ctx.fillStyle=furL;E(hx-5,hy2-9,3.4,3);E(hx+5,hy2-9,3.4,3)}
  if(!up2){
    if(SP==='🐸'){
      ctx.fillStyle='#26221f';E(hx-5+ex,hy2-9.2,1.5,1.7);E(hx+5+ex,hy2-9.2,1.5,1.7);
      ctx.fillStyle='#fff';E(hx-5.5+ex,hy2-9.8,.5,.55);E(hx+4.5+ex,hy2-9.8,.5,.55);
      ctx.fillStyle='rgba(255,255,255,.85)';E(hx-4.4+ex,hy2-8.5,.22,.26);E(hx+5.6+ex,hy2-8.5,.22,.26);
      ctx.strokeStyle='#3f7031';ctx.lineWidth=1;ctx.lineCap='round';ctx.beginPath();ctx.arc(hx+ex,hy2+1.5,5.5,Math.PI*.2,Math.PI*.8);ctx.stroke();
    }else{
      ctx.fillStyle='#26221f';
      if(side)E(hx+ex+side*2.2,hy2+0.5,1.35,1.8);
      else{E(hx-3.6+ex,hy2+0.5,1.35,1.8);E(hx+3.6+ex,hy2+0.5,1.35,1.8)}
      ctx.fillStyle='#fff';
      if(side)E(hx+ex+side*2.2+.4,hy2-0.1,.45,.5);
      else{E(hx-3.9+ex,hy2-0.1,.45,.5);E(hx+3.3+ex,hy2-0.1,.45,.5)}
      // eye catchlight coherence (style cycle 79): a tiny second sparkle low-right in every pupil matches the main glint across all species (frog handled in its branch above)
      ctx.fillStyle='rgba(255,255,255,.85)';
      if(side)E(hx+ex+side*2.75,hy2+1.05,.22,.26);
      else{E(hx-3.05+ex,hy2+1.05,.22,.26);E(hx+4.15+ex,hy2+1.05,.22,.26)}
      // muzzle/beak/snout volume (style cycle 69): soft top-left sheen over each muzzle type gives faces the same lit volume as head/ears
      if(SP==='🐧'||SP==='🪶'){
        ctx.fillStyle='#f39c3a';ctx.beginPath();ctx.moveTo(hx+ex-2.1,hy2+2.6);ctx.lineTo(hx+ex+2.1,hy2+2.6);ctx.lineTo(hx+ex,hy2+4.8);ctx.closePath();ctx.fill();
        ctx.fillStyle='rgba(255,255,255,.30)';E(hx+ex-.7,hy2+3.1,.9,.5);
      }else if(SP==='🐷'||SP==='🐗'){
        ctx.fillStyle=shade(P2.col,-8);E(hx+ex,hy2+3.9,4.6,3.2);
        ctx.fillStyle='rgba(255,255,255,.22)';E(hx+ex-1.6,hy2+3,1.6,.9);
        ctx.fillStyle='#8a4a56';E(hx+ex-1.5,hy2+3.9,.75,1.05);E(hx+ex+1.5,hy2+3.9,.75,1.05);
      }else if(SP==='🐮'){
        ctx.fillStyle='#eec9b8';E(hx+ex,hy2+4.1,5.2,3.4);
        ctx.fillStyle='rgba(255,255,255,.28)';E(hx+ex-1.8,hy2+3.2,1.9,1);
        ctx.fillStyle='#a06a52';E(hx+ex-2,hy2+4.1,.8,1.1);E(hx+ex+2,hy2+4.1,.8,1.1);
      }else{
        ctx.fillStyle='rgba(255,250,240,.55)';E(hx+ex,hy2+4.3,4.4,3);
        ctx.fillStyle='rgba(255,255,255,.32)';E(hx+ex-1.3,hy2+3.5,1.7,1);
        ctx.fillStyle='#4a3038';E(hx+ex,hy2+3.1,1.25,.9);
        ctx.strokeStyle='#4a3038';ctx.lineWidth=.8;ctx.lineCap='round';ctx.beginPath();ctx.arc(hx+ex,hy2+4.1,1.9,Math.PI*.2,Math.PI*.8);ctx.stroke();
      }
    }
  }
  if(a.rosie){drawEmo('🧺',x+11,y-10,12)}else if(a.derby)drawEmo('🏆',x+11,y-10,12);else if(a.busker)drawEmo('🎸',x+11,y-10,12)
  if(a.em&&a.emt>0){ctx.fillStyle='#fffaf0';rrect(x+6,y-56,20,17,8);drawEmo(a.em,x+16,y-47.5,11)}
  const d=Math.hypot(G.px-x,G.py-y);
  if(d<TS*2.4||a.st==='talk'){ctx.font=`800 9px ${UIF}`;const tw=ctx.measureText(P2.n).width+12;ctx.fillStyle='rgba(255,250,240,.95)';rrect(x-tw/2,y-54,tw,14,7);ctx.fillStyle='#4a3a28';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(P2.n,x,y-46.5)}
}
function drawBug(o){
  const big=o.b.p>=2000,sz=o.sp==='fly'?14:big?17:14,al=o.al==null?1:Math.max(0,o.al);
  if(o.z>2){ctx.fillStyle=`rgba(40,40,20,${.18*al})`;ell(o.x,o.y+4,5,2)}
  let x=o.x,y=o.y-o.z;
  if(o.st==='threat'){x+=Math.sin(G.t*40)*1.5;ctx.fillStyle='#ef7b7b';ctx.font=`900 12px ${UIF}`;ctx.textAlign='center';ctx.fillText('!',x,y-14)}
  if(o.b.e==='✨'){const a=.5+Math.sin(G.t*5+o.ox)*.4;ctx.fillStyle=`rgba(230,255,120,${a})`;circ(x,y,3);LIGHTS.push([x,y,14*a+6]);return}
  const flap=o.sp==='fly'&&o.b.e==='🦋'?1+Math.sin(G.t*18+o.ox)*.18:1;
  ctx.save();ctx.translate(x,y);ctx.scale(flap,1);drawEmo(o.b.e,0,0,sz,al);ctx.restore();
}
function drawFishShadow(o){ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.ang);ctx.fillStyle=`rgba(20,45,70,${.42*o.al})`;const r=fishR(o);
  if(o.f.sz===8){ctx.beginPath();ctx.ellipse(0,0,r,r*.22,0,0,6.283);ctx.fill()}
  else{ctx.beginPath();ctx.ellipse(0,0,r,r*.55,0,0,6.283);ctx.fill();ctx.beginPath();ctx.moveTo(-r*.8,0);ctx.lineTo(-r*1.35,-r*.35);ctx.lineTo(-r*1.35,r*.35);ctx.fill();
    if(o.f.sz===7){ctx.fillStyle=`rgba(30,55,80,${.75*o.al})`;ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(4,-1.5);ctx.lineTo(4,1.5);ctx.fill();ctx.fillRect(-1,-5,3,10)}}
  ctx.restore()}
// day tint keyframes [hour,[r,g,b]]; tintNow() writes into one reused array (callers must not keep it)
const TINT_K=[[0,[78,88,150]],[4.5,[78,88,150]],[5.6,[160,140,175]],[6.6,[255,228,200]],[7.6,[255,255,255]],[16.6,[255,255,255]],[18,[255,200,160]],[19.2,[130,118,175]],[20.4,[78,88,150]],[24,[78,88,150]]],TINT=[255,255,255];
function tintNow(){const c=clk(),h=c.h+c.mi/60,K=TINT_K;
  for(let i=0;i<K.length-1;i++)if(h>=K[i][0]&&h<K[i+1][0]){const t=(h-K[i][0])/(K[i+1][0]-K[i][0]),a=K[i][1],b=K[i+1][1];for(let j=0;j<3;j++)TINT[j]=Math.round(lerp(a[j],b[j],t));return TINT}
  TINT[0]=TINT[1]=TINT[2]=255;return TINT}
// night-light glow: one pre-rendered warm radial sprite, drawn additively with globalAlpha (no per-light gradients)
const GLOW=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba(255,200,110,1)');gr.addColorStop(1,'rgba(255,200,110,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return c})();
function drawGlows(a){if(!LIGHTS.length||a<=0)return;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;
  for(let i=0;i<LIGHTS.length;i++){const L=LIGHTS[i],r=L[2];ctx.drawImage(GLOW,L[0]-r,L[1]-r,r*2,r*2)}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}

// warm ambient light pass (run2h gfx10): one pre-rendered warm vignette sprite (no per-frame
// gradients), a golden-hour sun wash reusing the GLOW sprite, and long gentle shadows for tall
// objects. All factors derive from the clock + day tint (deterministic, no flicker, no RNG);
// no calm/reduced-motion gating is added (motion always runs at full strength).
const VIGN=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),gr=g.createRadialGradient(128,128,0,128,128,128);
  gr.addColorStop(0,'rgba(56,32,12,0)');gr.addColorStop(.58,'rgba(56,32,12,0)');gr.addColorStop(.82,'rgba(56,32,12,.20)');gr.addColorStop(1,'rgba(46,24,8,.55)');g.fillStyle=gr;g.fillRect(0,0,256,256);return c})();
function goldenNow(){const c=clk(),h=c.h+c.mi/60;return h<12.5?clamp(1-Math.abs(h-6.8)/2.1,0,1):clamp(1-Math.abs(h-17.9)/2.2,0,1)}
function drawLongShadows(x0,x1,y0,y1){const day=cloudDay();if(day<=.03)return;const c=clk(),h=c.h+c.mi/60,gl=goldenNow(),dir=h<12.5?-1:1,len=9+gl*26,al=(.045+gl*.075)*day;
  ctx.fillStyle=`rgba(35,45,18,${al.toFixed(3)})`;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const o=W.obj[y*W.W+x];if(!o)continue;
    if(o.k==='tree'||o.k==='palm'){const s=o.g>=4?1:.62,cx=(x+.5)*TS,by=(y+1)*TS-5;ctx.beginPath();ctx.ellipse(cx+dir*len*s*.55,by+1.5,len*s,4.6*s,dir*-.07,0,6.2832);ctx.fill()}
    else if(o.k==='rock'){const cx=(x+.5)*TS,by=(y+1)*TS-6;ctx.beginPath();ctx.ellipse(cx+dir*len*.4,by+1.5,len*.62,3.4,dir*-.07,0,6.2832);ctx.fill()}}
  for(const b of W.B){const bx=(b.x+b.w/2)*TS,by=(b.y+b.h)*TS-4;if(bx<G.cam.x-80||bx>G.cam.x+CW/Z+80||by<G.cam.y-40||by>G.cam.y+CH/Z+60)continue;
    ctx.beginPath();ctx.ellipse(bx+dir*len*.5,by+1,b.w*TS*.5+len*.7,6.5,dir*-.05,0,6.2832);ctx.fill()}}

// layered soft clouds (run2h gfx7): pre-rendered puff sprites in two depth layers drift slowly across
// the world on continuous G.t time (seeded layout, no flicker); each cloud casts a soft shadow offset
// down-right that darkens ground/water at the start of overlays, before the tint pass. Alpha follows
// the day tint luminance so clouds fade out at night; no calm/reduced-motion gating is added.
const CLOUD_PUFFS=[[[.30,.60,.27],[.47,.49,.36],[.65,.57,.29],[.40,.67,.30],[.58,.67,.31]],[[.27,.61,.23],[.44,.50,.33],[.62,.53,.30],[.77,.62,.19],[.50,.68,.27]],[[.35,.56,.25],[.53,.47,.29],[.70,.58,.21],[.47,.67,.33]]];
function cloudSprite(puffs,body,halo,bottom){const c=document.createElement('canvas');c.width=280;c.height=140;const g=c.getContext('2d');
  const puff=(x,y,rx,ry,col,a0)=>{g.save();g.translate(x,y);g.scale(rx,ry);const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,col.replace('A',a0));gr.addColorStop(.55,col.replace('A',(a0*.78).toFixed(3)));gr.addColorStop(.8,col.replace('A',(a0*.30).toFixed(3)));gr.addColorStop(1,col.replace('A',0));g.fillStyle=gr;g.beginPath();g.arc(0,0,1,0,6.2832);g.fill();g.restore()};
  for(const p of puffs)puff(p[0]*280,p[1]*140,p[2]*280*1.15,p[2]*280*.58,halo,.35);
  for(const p of puffs)puff(p[0]*280,(p[1]+.10)*140,p[2]*280,p[2]*280*.52,bottom,.20);
  for(const p of puffs)puff(p[0]*280,p[1]*140,p[2]*280,p[2]*280*.52,body,.95);
  return c}
const CLOUD_SPR=CLOUD_PUFFS.map(p=>cloudSprite(p,'rgba(255,255,255,A)','rgba(255,255,255,A)','rgba(140,160,185,A)'));
const CLOUD_SH=CLOUD_PUFFS.map(p=>cloudSprite(p,'rgba(35,50,70,A)','rgba(35,50,70,A)','rgba(35,50,70,A)'));
const CLOUDS=(()=>{const r=mulberry(0xc10d5);return Array.from({length:11},(_,i)=>({fx:r(),fy:r(),near:i%3===2,s:.8+r()*.75,spr:i%3,ph:r()*6.283}))})();
function cloudDay(){const t=tintNow();return clamp(((t[0]+t[1]+t[2])/765-.42)/.5,0,1)}
function cloudXY(c){const spanX=W.W*TS+680,spanY=W.H*TS+320,sp=c.near?6.2:3.4;return [((c.fx*spanX+G.t*sp)%spanX)-340,c.fy*spanY-160+Math.sin(G.t*.07+c.ph)*6]}
function drawCloudShadows(vx,vy,vw,vh){const day=cloudDay();if(day<=.02)return;const wx=weather(),base=wx==='sunny'?.16:wx==='cloudy'?.09:.05;
  ctx.globalAlpha=base*day;
  for(const c of CLOUDS){const [cx,cy]=cloudXY(c),w=250*c.s*(c.near?1.3:.95),h=w*.5,sx=cx+34,sy=cy+44;
    if(sx+w/2<vx-40||sx-w/2>vx+vw+40||sy+h/2<vy-40||sy-h/2>vy+vh+40)continue;
    ctx.drawImage(CLOUD_SH[c.spr],sx-w/2,sy-h/2,w,h)}
  ctx.globalAlpha=1}
function drawClouds(vx,vy,vw,vh){const day=cloudDay();if(day<=.02)return;const wx=weather(),wf=wx==='cloudy'?1.3:wx==='sunny'?.85:1;
  for(const c of CLOUDS){const [cx,cy]=cloudXY(c),w=250*c.s*(c.near?1.3:.95),h=w*.5;
    if(cx+w/2<vx-40||cx-w/2>vx+vw+40||cy+h/2<vy-40||cy-h/2>vy+vh+40)continue;
    ctx.globalAlpha=Math.min(.92,(c.near?.52:.34)*(.22+.78*day)*wf);
    ctx.drawImage(CLOUD_SPR[c.spr],cx-w/2,cy-h/2,w,h)}
  ctx.globalAlpha=1}
function overlays(){
  const vw=CW/Z,vh=CH/Z,x=G.cam.x,y=G.cam.y,wx=weather();
  drawCloudShadows(x,y,vw,vh);
  if(wx!=='sunny'){ctx.fillStyle=wx==='cloudy'?'rgba(90,100,120,.12)':'rgba(70,80,110,.2)';ctx.fillRect(x,y,vw,vh)}
  const t=tintNow();if(t[0]<255||t[1]<255||t[2]<255){ctx.globalCompositeOperation='multiply';ctx.fillStyle=`rgb(${t[0]},${t[1]},${t[2]})`;ctx.fillRect(x,y,vw,vh);
    ctx.globalCompositeOperation='source-over';const dark=1-(t[0]+t[1]+t[2])/765;drawGlows(.55*Math.min(1,dark*2.2))}
  drawClouds(x,y,vw,vh);
  // warm ambient light pass (run2h gfx10): golden-hour warmth + sun wash, then the soft vignette
  {const gl=goldenNow(),day=cloudDay();
   if(gl>.02&&day>.02){ctx.fillStyle=`rgba(255,170,80,${(gl*.07*day).toFixed(3)})`;ctx.fillRect(x,y,vw,vh);
     const sx2=x+( (clk().h+clk().mi/60)<12.5?vw*.86:vw*.14 ),sy2=y+vh*.10,R=Math.max(vw,vh)*.62;
     ctx.globalCompositeOperation='lighter';ctx.globalAlpha=gl*.16*day;ctx.drawImage(GLOW,sx2-R,sy2-R,R*2,R*2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
   const td=1-(t[0]+t[1]+t[2])/765;ctx.globalAlpha=clamp(.58+td*.42+gl*.08,0,.96);ctx.drawImage(VIGN,x,y,vw,vh);ctx.globalAlpha=1}
  // fireworks
  if(calm()){for(const b of bursts){ctx.globalAlpha=Math.max(0,1-b.t/b.l)*.35;ctx.fillStyle=b.c;circ(b.x,b.y,b.r*.7)}ctx.globalAlpha=1}
  else for(const b of bursts){const k=b.t/b.l;for(let i=0;i<b.n;i++){const a=i/b.n*6.283,r=b.r*Math.sqrt(k);ctx.fillStyle=b.c;ctx.globalAlpha=Math.max(0,1-k);circ(b.x+Math.cos(a)*r,b.y+Math.sin(a)*r+k*k*14,2)}ctx.globalAlpha=1}
}
const RAIN=Array.from({length:140},()=>[acaso(),acaso(),.6+acaso()*.6]);
// rainbow arc: built once offscreen (soft radial bands), drawn with one drawImage per frame
const RAINBOW=(()=>{const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),gr=g.createRadialGradient(256,256,150,256,256,250),B=['255,90,90','255,170,70','255,230,90','110,210,110','90,170,240','140,120,230','200,120,220'];
  gr.addColorStop(0,'rgba(255,255,255,0)');B.forEach((b,i)=>gr.addColorStop(.12+i*.12,`rgba(${b},1)`));gr.addColorStop(1,'rgba(200,120,220,0)');g.fillStyle=gr;g.fillRect(0,0,512,256);return c})();
function drawRainbow(){const w=Math.min(CW*1.1,900),h=w/2,a=calm()?.22:.2+.05*Math.sin(G.t*.8);ctx.globalAlpha=a;ctx.drawImage(RAINBOW,(CW-w)/2,CH*.08,w,h);ctx.globalAlpha=1}
function screenFx(){
  const wx=weather();if(G.faint<=0&&rainbowNow())drawRainbow();
  if(wx==='rain'){ctx.strokeStyle='rgba(220,235,255,.55)';ctx.lineWidth=1.2;ctx.beginPath();for(const r of RAIN){const x=(r[0]*CW+G.t*90*r[2])%(CW+40)-20,y=(r[1]*CH+G.t*620*r[2])%(CH+40)-20;ctx.moveTo(x,y);ctx.lineTo(x-4,y+14)}ctx.stroke()}
  if(wx==='snow'){ctx.fillStyle='rgba(255,255,255,.85)';for(const r of RAIN){const x=(r[0]*CW+Math.sin(G.t+r[1]*9)*20)%CW,y=(r[1]*CH+G.t*45*r[2])%CH;ctx.beginPath();ctx.arc(x,y,1.5*r[2]+.8,0,6.283);ctx.fill()}}
  for(const s of stars){const k=s.t/s.l;ctx.strokeStyle=`rgba(255,248,200,${1-k})`;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(s.x+s.vx*s.t,s.y+s.vy*s.t);ctx.lineTo(s.x+s.vx*(s.t-.12),s.y+s.vy*(s.t-.12));ctx.stroke()}
  if(G.faint>0||G.fade>0){const a=G.faint>0?Math.min(1,(2.4-G.faint)*1.5):G.fade;ctx.fillStyle=`rgba(20,15,10,${clamp(a,0,1)})`;ctx.fillRect(0,0,CW,CH)}
}
function drawOutdoorFurn(x,y,o){
  const it=IT[o.id];if(!it)return;
  const cx=(x+.5)*TS,cy=(y+.8)*TS;
  ctx.fillStyle='rgba(30,20,10,.25)';
  ell(cx,cy+4,12,4.5);
  drawEmo(it.e,cx,cy-8,22);
  if(LIGHT_IDS.has(o.id))LIGHTS.push([cx,cy-6,55]);
  if(o.id==='fu_campfire'&&!calm()){for(let k=0;k<3;k++){const ph=(G.t*.22+k/3)%1;ctx.fillStyle=`rgba(160,160,160,${.26*(1-ph)})`;ctx.beginPath();ctx.arc(cx+Math.sin(G.t*2+k*2.1)*4*ph,cy-20-ph*30,2.5+ph*5.5,0,6.3);ctx.fill()}}
  if(o.id==='fu_birdhouse'&&o.bird===today()){const fl=calm()?0:Math.sin(G.t*6)*1.5;drawEmo('🐦',cx+9,cy-26+fl,16);ctx.fillStyle='rgba(30,20,10,.2)';ell(cx+9,cy-22,4,1.6)}
}
function renderWorld(){
  const w=W;if(w._gk!==groundSig()||!w._g){w._g=buildGround(w);w._gk=groundSig()}
  const vw=CW/Z,vh=CH/Z,cx0=G.cam.x,cy0=G.cam.y;
  const sx=clamp(Math.floor(cx0),0,w._g.width-1),sy=clamp(Math.floor(cy0),0,w._g.height-1),sw=Math.min(w._g.width-sx,Math.ceil(vw)+2),sh=Math.min(w._g.height-sy,Math.ceil(vh)+2);
  ctx.drawImage(w._g,sx,sy,sw,sh,sx,sy,sw,sh);
  const x0=Math.max(0,Math.floor(cx0/TS)-1),x1=Math.min(w.W-1,Math.ceil((cx0+vw)/TS)+1),y0=Math.max(0,Math.floor(cy0/TS)-1),y1=Math.min(w.H-1,Math.ceil((cy0+vh)/TS)+3);
  waterFx(x0,x1,y0,y1);
  for(const f of fishes)drawFishShadow(f);
  drawDockFx();
  drawLongShadows(x0,x1,y0,y1);
  const tall=[];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*w.W+x,o=w.obj[i];if(!o)continue;
    switch(o.k){case 'flw':drawFlower(x,y,o);break;case 'weed':drawWeed(x,y);break;case 'dig':drawDig(x,y,o);break;case 'it':drawGroundItem(x,y,o);break;
      case 'tree':case 'palm':case 'rock':case 'mail':case 'board':case 'furn':tall.push({y:(y+1)*TS-6,x,ty:y,o,i});break}}
  if(G.hintTile&&!G.busy){const [hx,hy]=G.hintTile;ctx.strokeStyle='rgba(255,250,240,.75)';ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.beginPath();ctx.ellipse((hx+.5)*TS,(hy+.78)*TS,12,5,0,0,6.283);ctx.stroke();ctx.setLineDash([])}
  for(const b of w.B)if(!(b.x*TS>cx0+vw+TS||(b.x+b.w)*TS<cx0-TS||b.y*TS>cy0+vh+TS||(b.y+b.h)*TS<cy0-3*TS))tall.push({y:(b.y+b.h)*TS-4,b});
  tall.push({y:G.py,p:1});for(const a of npcs())tall.push({y:a.y,a});for(const o of bugs)tall.push({y:o.sp==='tree'?o.y+TS*.5:o.y,bug:o});
  tall.sort((a,b)=>a.y-b.y);
  for(const t of tall){if(t.p)drawPlayer();else if(t.a)drawNpc(t.a);else if(t.bug)drawBug(t.bug);else if(t.b)drawBld(t.b);
    else{const o=t.o;if(o.k==='tree')drawTree(t.x,t.ty,o,t.i);else if(o.k==='palm')drawPalm(t.x,t.ty,o);else if(o.k==='rock')drawRock(t.x,t.ty,o);else if(o.k==='mail')drawMail(t.x,t.ty);else if(o.k==='furn')drawOutdoorFurn(t.x,t.ty,o);else drawBoard(t.x,t.ty)}}
  drawFestDecor();
  for(const d of drifts)if(d.on)drawEmo(IT[d.id].e,d.x,d.y,14,clamp(Math.min(d.t*2,8-d.t),0,1));
  drawFlies();drawMotes(x0,x1,y0,y1);
  for(const s of shots){ctx.fillStyle='#7a5230';circ(s.x,s.y,2.5)}
  for(const b of balloons){ctx.fillStyle='rgba(40,40,20,.15)';ell(b.x,b.y,7,3);const by=b.y-b.z;ctx.strokeStyle='rgba(80,60,40,.6)';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(b.x,by+8);ctx.lineTo(b.x,by+18);ctx.stroke();
    drawEmo('🎁',b.x,by+22,12);ctx.fillStyle=b.gold?'#f5cf3b':'#ef7b7b';ell(b.x,by,7.5,9);ctx.fillStyle='rgba(255,255,255,.5)';ell(b.x-2.5,by-3,2,3)}
  for(const p of parts){ctx.globalAlpha=clamp(p.l/p.ml,0,1);if(p.txt)drawEmo(p.txt,p.x,p.y,10);else{ctx.fillStyle=p.c;circ(p.x,p.y,p.r)}}ctx.globalAlpha=1;
  overlays();
}
function patFill(g,x,y,w,h,it,scale=1){g.fillStyle=it.a;g.fillRect(x,y,w,h);g.fillStyle=it.b;const s=TS*scale;
  if(it.pat==='stripe')for(let k=0;k<w;k+=s/2)g.fillRect(x+k,y,s/6,h);
  else if(it.pat==='dots')for(let j=6;j<h;j+=s/2)for(let k=((j/(s/2))|0)%2?s/4:6;k<w;k+=s/2){g.beginPath();g.arc(x+k,y+j,2,0,6.3);g.fill()}
  else if(it.pat==='wood')for(let j=0;j<h;j+=s/3)g.fillRect(x,y+j,w,1.5);
  else if(it.pat==='brick')for(let j=0;j<h;j+=s/3){g.fillRect(x,y+j,w,1.5);for(let k=((j/(s/3))|0)%2?0:s/3;k<w;k+=s*2/3)g.fillRect(x+k,y+j,1.5,s/3)}
  else if(it.pat==='check')for(let j=0;j<h;j+=s/2)for(let k=((j/(s/2))|0)%2?0:s/2;k<w;k+=s)g.fillRect(x+k,y+j,s/2,s/2)}
// interior draw list: preallocated {y,kind,ref} records sorted in place (no per-frame closures/arrays)
const LIGHT_IDS=new Set(['lamp','candle','lantern','lanternaflor','starlamp','mushlamp','shelllamp','campfire','blossomlamp','frostlamp'].map(i=>'fu_'+i)),HOUSE_DRAW=[];let HN=0;
function hdPush(y,kind,ref){let o=HOUSE_DRAW[HN];if(!o)o=HOUSE_DRAW[HN]={y:0,kind:0,ref:null};o.y=y;o.kind=kind;o.ref=ref;HN++}
function hdSort(){for(let i=1;i<HN;i++){const o=HOUSE_DRAW[i];let j=i-1;while(j>=0&&HOUSE_DRAW[j].y>o.y){HOUSE_DRAW[j+1]=HOUSE_DRAW[j];j--}HOUSE_DRAW[j+1]=o}}
function hdDraw(o,L){
  switch(o.kind){
    case 0:{const f=o.ref,it=IT[f.id],cx=(f.x+.5)*TS,cy=(f.y+.5)*TS;ctx.fillStyle='rgba(0,0,0,.15)';ell(cx,cy+11,12,4);
      if(it.c==='fish'||it.c==='bug'){ctx.fillStyle=it.c==='fish'?'rgba(120,200,240,.75)':'rgba(240,240,220,.7)';rrect(cx-13,cy-12,26,22,4);ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1.5;ctx.strokeRect(cx-13,cy-12,26,22);drawEmo(it.e,cx,cy-1,15)}
      else{drawEmo(it.e,cx,cy-2,24);if(it.col&&it.c==='flower'){ctx.fillStyle=it.col;circ(cx+9,cy-10,3)}}
      if(LIGHT_IDS.has(f.id))LIGHTS.push([cx,cy,60]);break}
    case 1:ctx.fillStyle='#a87a4a';rrect(4,6,TS-8,TS-12,4);drawEmo('📦',TS/2,TS/2-2,20);break;
    case 2:{const X=(L.w-1)*TS;ctx.fillStyle='#b98250';rrect(X+2,8,TS-4,TS-12,4);ctx.fillStyle='#8a5a33';ctx.fillRect(X+4,TS-6,4,6);ctx.fillRect(X+TS-8,TS-6,4,6);drawEmo('🛠️',X+TS/2,TS/2,18);break}
    case 3:drawPlayer();break;
    case 4:drawNpc(o.ref);break}
}
function renderHouse(room=null){
  const R=room||S.house,L=room?HOUSE_LV[room.lv]:HOUSE_LV[S.houseLv],rw=L.w*TS,rh=L.h*TS,wl=IT[R.wall]||IT.wl_wcream,fl=IT[R.floor]||IT.fl_fwood;
  patFill(ctx,0,0,rw,rh,fl);ctx.fillStyle='rgba(0,0,0,.08)';for(let x=1;x<L.w;x++)ctx.fillRect(x*TS,0,1,rh);
  patFill(ctx,0,-2.4*TS,rw,2.4*TS,wl);ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(0,-6,rw,6);ctx.fillStyle='#8a5a33';ctx.fillRect(0,-4,rw,4);
  const h=clk().h,sky=h>=19||h<5?'#2b2f62':h>=17?'#f3a77a':'#9fd6ee',wx=rw/2-22;ctx.fillStyle='#fffaf0';rrect(wx-3,-2*TS+3,50,36,5);ctx.fillStyle=sky;ctx.fillRect(wx,-2*TS+6,44,30);ctx.fillStyle='#fffaf0';ctx.fillRect(wx+21,-2*TS+6,2,30);ctx.fillRect(wx,-2*TS+20,44,2);
  ctx.fillStyle='#3a2f22';ctx.fillRect(-8,-2.4*TS,8,rh+2.4*TS);ctx.fillRect(rw,-2.4*TS,8,rh+2.4*TS);ctx.fillRect(-8,rh,rw/2-TS/2+8,8);ctx.fillRect(rw/2+TS/2,rh,rw/2-TS/2+8,8);
  ctx.fillStyle='#c9566a';rrect(rw/2-TS/2+3,rh-8,TS-6,10,4);
  HN=0;if(!room){hdPush(TS-4,1,null);hdPush(TS-4,2,null)}
  for(const f of R.items)if(IT[f.id])hdPush((f.y+1)*TS-4,0,f);
  if(room&&G.vh&&G.vh.a)hdPush(G.vh.a.y,4,G.vh.a);
  hdPush(G.py,3,null);hdSort();for(let i=0;i<HN;i++)hdDraw(HOUSE_DRAW[i],L);
  if(G.hintTile&&!G.busy){const [hx,hy]=G.hintTile;ctx.strokeStyle='rgba(255,250,240,.8)';ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.beginPath();ctx.ellipse((hx+.5)*TS,(hy+.8)*TS,12,5,0,0,6.283);ctx.stroke();ctx.setLineDash([])}
  for(const p of parts){ctx.globalAlpha=clamp(p.l/p.ml,0,1);if(p.txt)drawEmo(p.txt,p.x,p.y,10);else{ctx.fillStyle=p.c;circ(p.x,p.y,p.r)}}ctx.globalAlpha=1;
  drawGlows(.28);
}
// radar HUD: cached canvas/context, 110*DPR backing store, redrawn at 15 Hz, plain loops (no per-frame arrays); sweep frozen under reduce motion
const RD={c:null,g:null,last:-9,swp:-1.5708,on:null};
function radarDot(g,x,y,r,col){if(x>4&&x<106&&y>4&&y<106){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,6.283);g.fill()}}
function renderRadar(force){
  const c=RD.c||(RD.c=$('radarMap'));if(!c||c.hidden||!S||inHouse())return;
  if(!force&&G.t-RD.last<1/15&&G.t>=RD.last)return;RD.last=G.t;
  const g=RD.g||(RD.g=c.getContext('2d')),w=W,R=55,k=c.width/110;
  g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,110,110);g.save();
  g.beginPath();g.arc(R,R,R-3,0,6.283);g.clip();
  g.fillStyle='rgba(15,23,42,0.85)';g.fillRect(0,0,110,110);
  g.strokeStyle='rgba(56,189,248,0.2)';g.lineWidth=1;g.beginPath();for(let r=18;r<R;r+=18){g.moveTo(R+r,R);g.arc(R,R,r,0,6.283)}
  g.moveTo(R,0);g.lineTo(R,110);g.moveTo(0,R);g.lineTo(110,R);g.stroke();
  if(!calm())RD.swp=(G.t*2)%6.283;const swp=RD.swp;
  g.strokeStyle='rgba(56,189,248,0.45)';g.lineWidth=1.5;g.beginPath();g.moveTo(R,R);g.lineTo(R+Math.cos(swp)*(R-4),R+Math.sin(swp)*(R-4));g.stroke();
  const sx=110/(w.W*TS)*2.2,sy=110/(w.H*TS)*2.2,px=G.px,py=G.py;
  g.fillStyle='#fbbf24';for(let i=0;i<w.B.length;i++){const b=w.B[i],bx=R+(b.x*TS-px)*sx,by=R+(b.y*TS-py)*sy;if(bx>4&&bx<106&&by>4&&by<106)g.fillRect(bx-2,by-2,5,5)}
  if(w===ISLE){const A=villActors();for(let i=0;i<A.length;i++){const a=A[i];if(!a.home)radarDot(g,R+(a.x-px)*sx,R+(a.y-py)*sy,2.5,'#a855f7')}
    if(rosieHere())radarDot(g,R+(ROSIE.x-px)*sx,R+(ROSIE.y-py)*sy,2.5,'#a855f7');if(derbyKind())radarDot(g,R+(TOURNEY.x-px)*sx,R+(TOURNEY.y-py)*sy,2.5,'#a855f7');
    if(buskerHere())radarDot(g,R+(BUSKER.x-px)*sx,R+(BUSKER.y-py)*sy,2.5,'#a855f7')}
  if(w.camper)radarDot(g,R+(w.camper.x-px)*sx,R+(w.camper.y-py)*sy,2.5,'#a855f7');
  for(let i=0;i<fishes.length;i++){const f=fishes[i];radarDot(g,R+(f.x-px)*sx,R+(f.y-py)*sy,1.8,'#38bdf8')}
  for(let i=0;i<bugs.length;i++){const b=bugs[i];radarDot(g,R+(b.x-px)*sx,R+(b.y-py)*sy,1.8,'#4ade80')}
  g.fillStyle='#ef4444';g.strokeStyle='#ffffff';g.lineWidth=1.5;g.beginPath();g.arc(R,R,4,0,6.283);g.fill();g.stroke();
  g.strokeStyle='#ef4444';g.lineWidth=2;g.beginPath();g.moveTo(R,R);g.lineTo(R+G.fx*7,R+G.fy*7);g.stroke();
  g.restore();
}
// radar toggle lives in S.set.radar; hidden indoors (photo mode hides the whole HUD it sits in)
function syncRadar(){const c=RD.c||(RD.c=$('radarMap')),on=!!(S&&S.set.radar),hid=!on||inHouse();if(c.hidden!==hid){c.hidden=hid;RD.last=-9;document.body.classList.toggle('radarOn',!hid)}
  if(RD.on!==on){RD.on=on;const b=$('bRadar');b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}}
function toggleRadar(){if(!S)return;S.set.radar=S.set.radar?0:1;syncRadar();sfx('tool');save()}
function render(){
  if(!S)return;if(!P||G.t-(G.pT||-9)>2){P=palette();G.pT=G.t}
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=inHouse()?'#2e2418':P.deep;ctx.fillRect(0,0,cv.width,cv.height);
  const sc=DPR*Z;let sx=0,sy=0;if(G.shake>0&&!calm()){const k=G.shake*14*DPR;sx=(acaso()-.5)*k;sy=(acaso()-.5)*k}
  ctx.setTransform(sc,0,0,sc,Math.round(-G.cam.x*sc+sx),Math.round(-G.cam.y*sc+sy));LIGHTS.length=0;
  if(G.scene==='house')renderHouse();else if(G.scene==='vhouse')renderHouse(G.vh.room);else renderWorld();
  ctx.setTransform(DPR,0,0,DPR,0,0);if(!inHouse())screenFx();else if(G.faint>0||G.fade>0)screenFx();
  renderRadar();
}

/* =============================== ACTIONS =============================== */
const today=()=>S.lastDay;
const SYS={n:'',pitch:1},BRAMBLE={n:'Bento',pitch:.8},OWL={n:'Dr. Pena',pitch:.68},CLERK={n:'Zélia',pitch:1.35},CAP={n:'Capitão Gaivota',pitch:.75};
const vibrate=ms=>{if(calm())return;try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
function cancelCast(){if(G.cast&&G.cast.fish)fleeFish(G.cast.fish);G.cast=null}
function endCast(msg){G.cast=null;if(msg){toast(msg);sfx('err')}}
function learn(k){if(!RECIPES[k]||S.recipes.includes(k))return false;S.recipes.push(k);toast(`📜 Receita nova: ${IT[RECIPES[k].out].n}!`,'big');sfx('learn');return true}
function floatIcon(e,x=G.px,y=G.py-44){parts.push({x,y,vx:0,vy:-24,l:1,ml:1,c:'',r:0,g:0,txt:e})}
function hearts(x,y){for(let k=0;k<3;k++)parts.push({x:x+(k-1)*8,y,vx:(k-1)*10,vy:-30-k*6,l:1.1,ml:1.1,txt:'💗',g:0,r:0})}
function showCatch(e,text,sub){const c=$('cap');c.innerHTML=`<div><span class="e" aria-hidden="true">${esc(e)}</span>${esc(text)}${sub?`<small>${esc(sub)}</small>`:''}</div>`;c.hidden=false;clearTimeout(G.capT);G.capT=setTimeout(()=>{c.hidden=true},2700)}
function fillT(s,P){const m=effMonth();return s.replace(/\{name\}/g,S.name).replace(/\{island\}/g,S.island).replace(/\{cp\}/g,P&&P.cp||'').replace(/\{fruit\}/g,IT[ISLE.native.fruit].n.toLowerCase()).replace(/\{season\}/g,seasonOf(m))}
const TIPTOE_TIP=()=>isTouch?'Empurre o direcional de leve para andar na ponta do pé':'Segure Ctrl para andar na ponta do pé';
const tipText=t=>t.replace('__TIPTOE__',TIPTOE_TIP());
const TIPS=['O peixe só nota a boia se ela cair na frente dele. Espere a boia afundar para puxar!','Inseto foge de quem corre. Ande devagar. __TIPTOE__! ','Sacuda árvores para achar frutas, gravetos e até móveis. Mas cuidado com os ninhos de vespa!','As rachaduras no chão escondem fósseis. O Dr. Pena identifica no museu.','Bata nas pedras com a pá para tirar pedra, argila e ferro. Todo dia, uma delas dá moedas!','Flores vizinhas e regadas podem criar cores novas.','O Bento paga o dobro pelo item do dia. Confira na loja!','A Rosinha vende batatas-do-sol no domingo de manhã. Venda durante a semana, antes que estraguem.','Bolhas na areia escondem vôngoles, que viram ótimas iscas!','Em noites de céu limpo, pode passar estrela cadente. Faça um pedido!','Com uma passagem da Prefeitura, você visita uma ilha misteriosa. Pode até conhecer alguém novo.','Balões passam durante o dia. Estoure com o estilingue e ganhe presentes!','Cada estação tem algo para juntar: pétalas, conchas-do-sol, folhas ou flocos de neve. Pegue no ar com a rede!','O sábado tem disputa na praça, com o Marujo. Leve sua melhor vara ou sua rede!','Com uma buzina no bolso, a bicicleta anda mais rápido. A receita vende na loja do Bento!','Toque no espelho para girar e ver a roupa de costas antes de sair!','Com a bicicleta, você cruza a ilha bem mais rápido. Aperte a ação para descer dela.','Isca é fácil de fazer: 1 vôngole na bancada. De frente para a água, use pelo bolso, e um peixe vem ver!','Muito movimento na tela? Em Ajustes, no celular, ligue Menos movimento.','As tarefas do dia, no celular, dão Pontos da Maré rapidinho. Troque por prêmios na Prefeitura!','Jogue 100 moedas em um poço dos desejos e ganhe sorte pelo dia todo!','Coloque um espantalho perto das árvores: a até 4 passos dele, não cai ninho de vespa!','Com uma isca dourada no bolso, peixes gigantes mordem mais.','Ficou na dúvida? O Guia, no celular, explica pesca, receitas, radar e muito mais!','Doe peixes e insetos novos ao museu. O Dr. Pena manda Pontos da Maré a cada quarto da coleção!','Em noites de céu limpo, a partir das 20h, os vaga-lumes voam sobre a grama. Cada um vale 200 moedas!','Veja o mural toda manhã: tem os eventos do dia, a previsão do tempo e a próxima noite de estrelas!','Converse com os vizinhos e dê presentes. A amizade rende receitas secretas e até uma foto!','A cada estação, o museu tem um bicho em destaque. Doar esse bicho rende mais 150 Pontos da Maré!','Coloque uma casinha de passarinho lá fora. De manhã, um visitante canta e deixa 25 moedas!','De frente para uma fogueira, com um peixe no bolso, dá para grelhar. Vale muito mais que cru!','Olhe a caixa de correio toda manhã: vizinhos e museu mandam presentes!','Faça um passeio! Cada ilha misteriosa tem música, paisagem e vizinhos próprios. E você volta quando quiser!','A Lia toca na praça no sábado à noite. Peça uma música e fique até o fim para ganhar o disco!','Vença uma disputa de pesca no sábado, e o Marujo ensina a vara dourada, a melhor da ilha!','Móveis, flores e árvores aumentam a nota da ilha. A cada estrela nova, a Zélia manda um presente!','Faça uma vitrola e ouça em casa os discos da Lia, quando quiser!','Quando chover, pesque no mar: o celacanto só aparece na chuva e vale 15.000 moedas!','No inverno, das 16h às 9h, pesque no rio: o lendário peixe-barbante vale 15.000 moedas!','No verão, depois das 23h, olhe os troncos das árvores: o besouro gigante vale 10.000 moedas!','Na primavera e no outono, das 16h às 9h, pesque no rio: a truta dourada vale 15.000 moedas!','No verão e no inverno, das 17h às 4h, procure a borboleta-imperador. Vale 4.000 moedas!','No inverno, das 21h às 4h, pesque no mar: o baiacu-tigre vale 5.000 moedas!','Da primavera ao outono, pesque no mar: o peixe-papagaio listrado vale 5.000 moedas!','No inverno, pesque no mar: a borboleta-do-mar vale 1.000 moedas!','No verão, das 16h às 9h, pesque no mar: o tubarão-branco vale 15.000 moedas!','No verão, das 16h às 9h, pesque no mar: o tubarão-martelo vale 8.000 moedas!','No verão, das 4h às 21h, pesque no mar: o peixe-lua vale 4.000 moedas!','Do inverno ao verão, dá para pescar lula no mar. Vale 500 moedas!','No começo do outono, pesque no rio: o salmão-rei vale 1.800 moedas!','No começo do outono, pesque no rio: o salmão vale 700 moedas!'];
function act(){
  if(!S||G.faint>0||G.fade>0)return;
  if(DLG.on){dlgAdvance();return}
  if(panelOpen()||G.busy)return;
  if(G.cast){rodAction();return}
  if(G.swing>0||G.pose>0)return;
  if(G.scene==='house'){houseAct();return}if(G.scene==='vhouse'){vhouseAct();return}
  const npc=S.gincana?null:npcInFront();if(npc){talkTo(npc);return}
  const [ptx,pty]=playerTile(),C=frontCands();
  for(const [x,y] of [[ptx,pty],...C]){const o=objAt(x,y);if(o&&o.k==='it'){pickupGround(x,y,o);return}}
  for(const [x,y] of C){const o=objAt(x,y);if(!o)continue;
    if(o.k==='furn'){if(o.id==='fu_well'){useWell(x,y);return}if(o.id==='fu_campfire'){cookAtCampfire(x,y);return}if(o.id==='fu_birdhouse'){watchBird(x,y);return}if(!canAdd(o.id)){toast('Seu bolso está cheio!');return}addItem(o.id);setObj(x,y,null);sfx('pick');dust((x+.5)*TS,(y+.5)*TS);toast(`Você pegou: ${IT[o.id].n.toLowerCase()}.`);return}
    if(o.k==='bld'){enterBuilding(W.B[o.b]);return}if(S.gincana&&(o.k==='mail'||o.k==='board'))return;if(o.k==='mail'){openMail();return}if(o.k==='board'){openBoard();return}}
  const tool=eqTool(),t=tool?IT[tool.id].tool:null;
  const first=C.map(([x,y])=>({x,y,o:objAt(x,y)})).find(c=>c.o)||{x:C[0][0],y:C[0][1],o:null};
  const treeAt=C.map(([x,y])=>({x,y,o:objAt(x,y)})).find(c=>c.o&&(c.o.k==='tree'||c.o.k==='palm'));
  switch(t){
    case 'bike':hopBike();sfx('bell');return;
    case 'net':if(treeAt&&!bugs.some(b=>b.st!=='flee'&&Math.hypot(b.x-G.px,b.y-G.py)<TS*1.9)){shakeTree(treeAt.x,treeAt.y,treeAt.o);return}swingNet();return;
    case 'rod':castRod();return;
    case 'shovel':dig(first);return;
    case 'axe':if(treeAt)chop(treeAt.x,treeAt.y,treeAt.o);else{G.swing=.32;sfx('swish')}return;
    case 'can':water(C);return;
    case 'sling':shoot();return;
  }
  const o=first.o;if(!o)return;
  if(o.k==='tree'||o.k==='palm')shakeTree(first.x,first.y,o);
  else if(o.k==='weed')pullWeed(first.x,first.y);
  else if(o.k==='flw'&&o.st>=3)pickFlower(first.x,first.y,o);
  else if(o.k==='rock')toast('Uma pedra firme. Bata com a pá para tirar materiais.');
  else if(o.k==='dig')toast(o.t==='clam'?'Tem algo borbulhando na areia. Cave com a pá!':'Tem algo enterrado aqui. Cave com a pá!');
}
function pickupGround(x,y,o){
  const it=IT[o.id];if(!it){setObj(x,y,null);return}
  if(o.id==='bag'){const v=o.v||100;earn(v);setObj(x,y,null);floatIcon('💰');toast(`💰 +${fmt(v)} moedas`);return}
  if(!canAdd(o.id,o.q||1)){toast('Seu bolso está cheio!');sfx('err');return}
  addItem(o.id,o.q||1,o.gold?{gold:1}:o.tr?{tr:1}:null);setObj(x,y,null);AVISA.pegar(it.c==='shell'?'praia':it.c==='fruit'?'fruta':'item',it);sfx('pick');floatIcon(it.e);
  if(it.c==='shell')stat('shells');if(it.c==='fruit')stat('fruit');if(o.id==='sunshell'){stat('forage');if(!S.flags.tipForage){S.flags.tipForage=1;toast('🐚 Uma concha-do-sol! Itens da estação rendem receitas especiais. Procure o selo da estação na bancada.')}}
  if(o.id==='bottle'&&!S.flags.tipBottle){S.flags.tipBottle=1;toast('🍾 Abra as garrafas pelo bolso para aprender receitas!')}
  if(o.id==='star'&&!S.flags.tipStar){S.flags.tipStar=1;toast('⭐ Os pedaços de estrela vêm dos pedidos. Eles viram uma luminária!')}
}
function dropAround(x,y,d){
  for(const [dx,dy] of [[0,1],[-1,1],[1,1],[-1,0],[1,0],[0,2],[-1,2],[1,2],[0,-1]]){const xx=x+dx,yy=y+dy;if(isLandT(terAt(xx,yy))&&!objAt(xx,yy)){setObj(xx,yy,Object.assign({k:'it',q:1},d));return true}}
  if(d.id==='bag'){earn(d.v||100);return false}giveOrDrop(d.id,d.q||1);return false}
function shakeTree(x,y,o){
  o._sh=G.t;G.pose=.35;sfx('rustle');const [c1]=canopyCol(o,I(x,y));puff((x+.5)*TS,y*TS-4,5,c1,{s:30,g:70,l:.8,r:2.5});
  if(o.g<4)return;const i=I(x,y),d=today();if(o.sk===d)return;o.sk=d;stat('shakes');
  const drops=[];if(o.ft&&o.f>0){for(let k=0;k<o.f;k++)drops.push({id:o.ft});o.f=0;o.fd=d}
  if(W===ISLE&&S.dly){
    if(S.dly.bag===i){drops.push({id:'bag',v:100});S.dly.bag=-1}
    else if(S.dly.furn.includes(i)){drops.push({id:'fu_'+pick(acaso,FURN_RAW.filter(f=>f[3]<8000))[0]});S.dly.furn=S.dly.furn.filter(v=>v!==i)}
    else if(S.dly.wasp.includes(i)){S.dly.wasp=S.dly.wasp.filter(v=>v!==i);if(nearScarecrow(x,y,4)){drops.push({id:'branch'});toast('🌾 Seu espantalho afugentou as vespas!')}else spawnWasp(x,y)}
  }else if(W!==ISLE){const r=acaso();if(r<.06)spawnWasp(x,y);else if(r<.16)drops.push({id:'bag',v:100})}
  if(!drops.length&&!bugs.some(b=>b.sp==='wasp')){const r=acaso();
    if(seasonOf(effMonth())==='fall'&&o.k==='tree'&&!o.ft&&r<.35)drops.push({id:'acorn'});
    else if(r<.3)drops.push({id:'branch'});
    else if(r<.42&&o.k==='tree'){const b=spawnBug('shake',x,y+1);if(b)toast(`Caiu da árvore: ${b.b.n.toLowerCase()}!`)}}
  for(const dd of drops)dropAround(x,y,dd);
}
function spawnWasp(x,y){const b=BUGS.find(q=>q.sp==='wasp');bugs.push({b,sp:'wasp',x:(x+.5)*TS,y:(y+1)*TS,ox:0,oy:0,z:16,st:'chase',born:G.t,t:0,al:1});sfx('buzz');toast('😱 Caiu um ninho de vespas! Vire para elas e use a rede!');vibrate(80)}
function sting(){
  if(S.flags.stung){faint('Ai! Outra picada... você desmaiou!');return}
  S.flags.stung=1;G.stung=1;stat('stung');sfx('ouch');vibrate(120);G.shake=.3;toast('🐝 Ai! Picada de vespa. Um remédio ajuda (faça com 5 matos).');
}
function faint(msg){if(G.faint>0)return;cancelCast();derbyCancel();G.faint=2.4;sfx('faint');toast(msg);vibrate(200)}
function wakeUp(){S.flags.stung=0;G.stung=0;prune(bugs,b=>b.sp!=='wasp'&&!b.b.chase);
  if(isTour()){const d=W.dock;G.px=(d.door.x+.5)*TS;G.py=(d.door.y+.6)*TS}else{const h=ISLE.B.find(b=>b.t==='home');G.px=(h.door.x+.5)*TS;G.py=(h.door.y+.75)*TS}
  G.fx=0;G.fy=1;G.snapCam=true;toast('...Você acordou bem melhor.')}
function swingNet(){
  G.swing=.32;sfx('swish');if(catchDrift()||catchFly())return;const reach=1.75*TS,fa=Math.atan2(G.fy,G.fx);let got=null,gd=1e9;
  for(const o of bugs){if(o.st==='flee')continue;const dx=o.x-G.px,dy=(o.y-o.z*.3)-(G.py-10),d=Math.hypot(dx,dy);if(d>reach)continue;if(d>16&&Math.abs(angDiff(fa,Math.atan2(dy,dx)))>1.15)continue;if(d<gd){gd=d;got=o}}
  if(got){got.st='gone';prune(bugs,b=>b!==got);catchBug(got.b);wearTool()}
  else for(const o of bugs)if(o.sp!=='wasp'&&!o.b.chase&&Math.hypot(o.x-G.px,o.y-G.py)<2.6*TS)scare(o);
}
function catchBug(b){if(G.tr&&G.tr.k==='bug')derbyScore(1+(b.p>=1000?2:0));const first=!S.pedia.bug[b.i];S.pedia.bug[b.i]=(S.pedia.bug[b.i]||0)+1;stat('bugs');const rc=critRoll('bug',b);AVISA.pegar('inseto',b,rc.tr,first);giveOrDrop(b.id,1,rc.tr?{tr:1}:null);G.pose=1;
  const line={Vespa:'Peguei uma vespa! Vai zumbir para lá!','Tarântula':'Peguei uma tarântula! Meu coração ainda está disparado!','Escorpião':'Peguei um escorpião! Ninguém entra em pânico!','Besouro gigante':'Peguei um besouro gigante! É enorme e é meu!'}[b.n]||`Na rede: ${b.n.toLowerCase()}!`;
  showCatch(b.e,line,S.gincana?`+${G.ganhou||0} pontos`:first?'Novidade na sua Bichopédia!':`Vale ${fmt(b.p)} moedas`);sfx('fanfare');critDone('bug',b,rc);if(first&&!S.gincana)pediaChk('bug')}
/* Record Book: sizes roll only on catch events */
const tri=()=>(acaso()+acaso())/2,sizeRoll=base=>base*(.72+.56*tri()),recFmt=(c,v)=>`${(+v).toFixed(1).replace('.',',')} ${c==='fish'?'cm':'mm'}`;
function critRoll(c,x){const b=recBase(c,x),v=sizeRoll(b);return {sz:Math.round(v*10)/10,tr:v>=b*TROPHY*(bless('luck')?.82:1)*(invCount('lure_gold')?.85:1)}}
function critDone(c,x,r){if(r.tr){S.rec.tro++;stat('trophies');toast('🏆 Tamanho gigante! Vale 1,5 vez mais.','big');if(G.tr&&G.tr.k===c)derbyScore(1)}recCatch(c,x.i,r.sz)}
function recCount(){return Object.keys(S.rec.fish).length+Object.keys(S.rec.bug).length}
function recCatch(c,i,size){const R=S.rec[c],L=c==='fish'?FISH:BUGS,x=L[i];if(!R||!x||!(size>0))return false;const old=R[i];
  if(old!=null&&size<=old)return false;R[i]=size;
  if(!S.gincana)toast(old==null?`📏 ${x.n}: ${recFmt(c,size)}. Anotado no Livro de Recordes!`:`📏 Recorde novo: ${x.n}, ${recFmt(c,size)}!`);
  const n=recCount();while(S.rec.ms<REC_MS.length&&n>=REC_MS[S.rec.ms]){const k=S.rec.ms++,p=REC_PTS[k],all=k===REC_MS.length-1;S.pts+=p;
    mail(OWL.n,all?`Uh, uh! ${S.name}, você mediu todos os peixes e insetos. Seu Livro de Recordes está completo! Aceite ${fmt(p)} Pontos da Maré.`:`Uh! Seu Livro de Recordes já tem ${REC_MS[k]} espécies. Medir bem é o coração da ciência, ${S.name}! Você ganhou ${fmt(p)} Pontos da Maré.`);
    sfx('points');toast(`🦉 Livro de Recordes: ${REC_MS[k]} espécies! +${fmt(p)} Pontos da Maré`,'big')}
  uiDirty();return true}
// Critterpedia completion: Dr. Quillfeather mails Tide Points at 25/50/75/100% of each category (once per tier)
const PEDIA_TIERS=[[.25,250],[.5,500],[.75,1000],[1,2000]];
function pediaChk(c){const L=c==='fish'?FISH:c==='bug'?BUGS:FOSSILS,n=Object.keys(S.pedia[c]).length;let f=S.flags['pt_'+c]||0;
  for(let i=0;i<PEDIA_TIERS.length;i++){if(f&(1<<i))continue;const[q,p]=PEDIA_TIERS[i];
    if(n>=Math.ceil(L.length*q)){f|=1<<i;S.flags['pt_'+c]=f;S.pts+=p;sfx('points');
      const cn=c==='fish'?'peixes':c==='bug'?'insetos':'fósseis';
      mail(OWL.n,`Uh! Você já registrou ${n} de ${L.length} ${cn} na Bichopédia. A ciência agradece! Aceite ${fmt(p)} Pontos da Maré.`);
      toast(`📖 Bichopédia: ${Math.round(q*100)}% de ${cn}! +${fmt(p)} Pontos da Maré`,'big');uiDirty()}}}
// Wishing well blessings (fu_well): 100 chimes buys one random all-day blessing
const BLESS={luck:['🍀','Boa pesca','Hoje é mais fácil pegar bichos gigantes.'],wealth:['💰','Dia de ouro','Hoje tudo vende por 25% a mais.'],bounty:['🦋','Dia de fartura','Hoje tem mais peixes e insetos por aí.']};
const bless=k=>S&&S.flags.bless&&S.flags.bless.day===today()&&S.flags.bless.k===k;
function pickFurn(x,y,id){const o=objAt(x,y);if(o&&o.k==='furn'&&o.id===id){if(!canAdd(id)){toast('Seu bolso está cheio!');sfx('err');return false}addItem(id);setObj(x,y,null);sfx('pick');dust((x+.5)*TS,(y+.5)*TS);toast(`Você pegou: ${IT[id].n.toLowerCase()}.`);return true}return false}
async function useWell(x,y){
  const b=S.flags.bless;
  if(b&&b.day===today()){toast(`${BLESS[b.k][0]} Sua sorte de hoje já está valendo: ${BLESS[b.k][1]}.`);return}
  const c=await ask(SYS,'Um poço dos desejos! Jogar 100 moedas e fazer um pedido?',['💫 Jogar 100 moedas','📦 Guardar o poço','Só olhar']);
  if(c===0){if(S.coins<100){toast('Você precisa de 100 moedas para o pedido.');sfx('err');return}
    S.coins-=100;uiDirty();sfx('coins');splash(G.px,G.py-30,10);
    const k=pick(acaso,Object.keys(BLESS));S.flags.bless={k,day:today()};
    const[e,nm,d]=BLESS[k];hearts(G.px,G.py-50);sfx('wellwish');sfx('fanfare');
    toast(`${e} ${nm}! ${d}`,'big');uiDirty()}
  else if(c===1)pickFurn(x,y,'fu_well')}
async function cookAtCampfire(x,y){
  const fish=[];S.inv.forEach((s,i)=>{if(s&&IT[s.id]&&IT[s.id].c==='fish')fish.push([i,s])});
  if(!fish.length){if(await ask(SYS,'A fogueira estala. Tem um peixe para grelhar? (Grelhado vale 1,75 vez mais)',['📦 Guardar a fogueira','Deixa para lá'])===0)pickFurn(x,y,'fu_campfire');return}
  const shown=fish.slice(0,8),opts=shown.map(([i,s])=>`${IT[s.id].e} ${IT[s.id].n}${s.q>1?` ×${s.q}`:''}`);opts.push('📦 Guardar a fogueira','Deixa para lá');
  const c=await ask(SYS,'Grelhar um peixe na fogueira? (Grelhado vale 1,75 vez mais)',opts);
  if(c==null||c>=shown.length+2)return;
  if(opts[c]==='📦 Guardar a fogueira'){pickFurn(x,y,'fu_campfire');return}
  const[i,s]=shown[c],it=IT[s.id],gp=Math.round(it.p*1.75*(s.tr?1.5:1));
  takeSlot(i,1);addItem('grill',1,{gp});sfx('sizzle');sfx('fanfare');floatIcon('🍢');
  toast(`🍢 Grelhado: ${it.n.toLowerCase()}! Vale ${fmt(gp)} moedas.`);uiDirty()}
// Birdhouse visitors (fu_birdhouse): a daily feathered visitor that sings for 25 chimes, then flies off
function watchBird(x,y){
  const o=objAt(x,y);
  if(o&&o.bird===today()){delete o.bird;earn(25);sfx('twinkle');floatIcon('🐦',G.px,G.py-56);hearts(G.px,G.py-56);
    toast('🐦 Um passarinho cantou para você! +25 moedas');return}
  pickFurn(x,y,'fu_birdhouse')}
function castRod(){
  const n=Math.hypot(G.fx,G.fy)||1;
  for(const dist of [2.5,1.9,1.35]){const bx=G.px+G.fx/n*dist*TS,by=G.py-4+G.fy/n*dist*TS;if(isWaterT(terAt(Math.floor(bx/TS),Math.floor(by/TS)))){
      G.cast={sx:G.px,sy:G.py,x:bx,y:by,st:'fly',t:0,fish:null,dip:0,under:false};sfx('cast');return}}
  toast('Vire para a água para jogar a linha.');
}
function rodAction(){const c=G.cast;if(c.st==='fly')return;const f=c.fish;
  if(f&&f.st==='bite'){landFish(f);return}
  if(f){fleeFish(f);G.cast=null;toast('Escapou... espere a boia afundar!');sfx('err');return}
  G.cast=null;sfx('reel')}
function landFish(o){
  const junk=acaso()<.03;if(!junk&&G.tr&&G.tr.k==='fish')derbyScore(1+(DERBY_SZ[o.f.sz]||0));
  o.st='gone';prune(fishes,q=>q!==o);G.cast=null;wearTool();G.pose=1.2;splash(G.px+G.fx*30,G.py+G.fy*30,12);
  if(junk){const j=pick(acaso,['boot','tin','tire']);giveOrDrop(j);showCatch(IT[j].e,`Veio na linha: ${IT[j].n.toLowerCase()}...`,'Pelo menos a água ficou mais limpa.');sfx('meh');return}
  const f=o.f,first=!S.pedia.fish[f.i];S.pedia.fish[f.i]=(S.pedia.fish[f.i]||0)+1;stat('fish');const rc=critRoll('fish',f);AVISA.pegar('peixe',f,rc.tr,first);giveOrDrop(f.id,1,rc.tr?{tr:1}:null);
  showCatch(f.e,FISH_PUN[f.n]||`Fisguei: ${f.n.toLowerCase()}!`,S.gincana?`+${G.ganhou||0} pontos`:first?'Novidade na sua Bichopédia!':`Vale ${fmt(f.p)} moedas`);sfx('fanfare');vibrate(60);critDone('fish',f,rc);if(first&&!S.gincana)pediaChk('fish')
}
function dig(c){
  const {x,y,o}=c;G.swing=.32;
  if(!isLandT(terAt(x,y))){sfx('swish');return}
  if(o&&o.k==='dig'){sfx('dig');dust((x+.5)*TS,(y+.5)*TS);setObj(x,y,null);wearTool();
    if(o.t==='fossil'){giveOrDrop('fossilU');stat('fossils');AVISA.pegar('fossil');showCatch('🦴','Achei um fóssil!',S.gincana?`+${G.ganhou||0} pontos`:'Leve ao museu para identificar.')}
    else if(o.t==='clam'){giveOrDrop('clam');AVISA.pegar('praia');floatIcon('🦪');if(learn('r_bait'))toast('Vôngole vira isca!')}
    else if(o.t==='glow'){earn(1000);showCatch('💰','Achei 1.000 moedas!','Que lugar de sorte.')}
    else if(o.t==='buried'&&o.id){giveOrDrop(o.id,o.q||1);floatIcon(IT[o.id].e)}
    return}
  if(o&&o.k==='rock'){hitRock(x,y,o);return}
  if(o&&o.k==='flw'){const id=`fw_${o.sp}_${o.c}`;if(!canAdd(id)){toast('Seu bolso está cheio!');return}addItem(id);setObj(x,y,null);sfx('dig');toast(`Você desenterrou: ${IT[id].n.toLowerCase()}.`);return}
  if(o&&o.k==='weed'){pullWeed(x,y);return}
  if(o&&(o.k==='tree'||o.k==='palm')){if(o.g<4){const id=o.k==='palm'?'coconut':o.ft||'sapling';if(!canAdd(id)){toast('Seu bolso está cheio!');return}addItem(id);setObj(x,y,null);sfx('dig');toast('Você desenterrou a árvore nova.')}else toast('Esta árvore é grande demais para desenterrar.');return}
  if(o)return;sfx('dig');dust((x+.5)*TS,(y+.5)*TS);
}
function hitRock(x,y,o){
  const d=today();if(o.hd!==d){o.hd=d;o.hc=0}o._sh=G.t;G.pose=.25;sfx('rock');stat('rocks');wearTool();G.shake=.12;
  if(o.hc>=6)return;o.hc++;const i=I(x,y);let drop;
  if(W===ISLE&&S.dly&&S.dly.money===i)drop={id:'bag',v:[100,200,400,800,1600,3200][o.hc-1]};
  else{const r=acaso();drop={id:r<.5?'stone':r<.76?'clay':r<.975?'iron':'gold'}}
  dropAround(x,y,drop);
  if(acaso()<.08){const b=spawnBug('rock',x,y+1);if(b)toast(`Saiu da pedra: ${b.b.n.toLowerCase()}!`)}
}
function chop(x,y,o){
  G.swing=.32;o._sh=G.t;sfx('chop');if(o.g<4){toast('Esta árvore ainda está crescendo.');return}
  const d=today();if(o.cd!==d){o.cd=d;o.cc=0}if(o.cc>=3)return;o.cc++;wearTool();stat('chops');
  const r=acaso();dropAround(x,y,{id:o.k==='palm'?'wood':r<.5?'wood':r<.75?'softwood':'hardwood'});
}
function water(C){
  G.swing=.32;sfx('water');const tool=eqTool(),sturdy=tool&&tool.id==='t_can1',[dx,dy]=frontDir(),tiles=[C[0]];
  if(sturdy){const px=dy?1:0,py=dx?1:0;tiles.push([C[0][0]+px,C[0][1]+py],[C[0][0]-px,C[0][1]-py])}
  let n=0;for(const [x,y] of tiles){const o=objAt(x,y);puff((x+.5)*TS,(y+.5)*TS,5,'rgba(140,210,255,.9)',{s:25,g:80,l:.5});if(o&&o.k==='flw'&&o.w!==today()){o.w=today();n++;sparkle((x+.5)*TS,(y+.3)*TS,4)}}
  wearTool();if(n)stat('watered',n);
}
function pullWeed(x,y){if(!canAdd('weeds')){toast('Seu bolso está cheio!');return}setObj(x,y,null);addItem('weeds');stat('weeds');sfx('pluck');puff((x+.5)*TS,(y+.6)*TS,5,'#4e8f3a',{s:30,up:20,g:60,l:.6,r:2})}
function pickFlower(x,y,o){const id=`fw_${o.sp}_${o.c}`;if(!canAdd(id)){toast('Seu bolso está cheio!');return}setObj(x,y,null);addItem(id);sfx('pick');floatIcon(IT[id].e)}
function shoot(){G.swing=.25;sfx('sling');wearTool();let tgt=null,bd=9*TS;for(const b of balloons){const d=Math.hypot(b.x-G.px,b.y-G.py);if(d<bd){bd=d;tgt=b}}
  shots.push({x:G.px,y:G.py-24,tgt,t:0,vx:G.fx*240,vy:-260})}
function updateShots(dt){for(const s of shots){s.t+=dt;if(s.tgt&&!s.tgt.popped){const tx=s.tgt.x,ty=s.tgt.y-s.tgt.z,dx=tx-s.x,dy=ty-s.y,d=Math.hypot(dx,dy),sp=520*dt;
      if(d<sp+5){popBalloon(s.tgt);s.t=9}else{s.x+=dx/d*sp;s.y+=dy/d*sp}}else{s.x+=s.vx*dt;s.y+=s.vy*dt}}prune(shots,shotLive)}
function popBalloon(b){b.popped=true;sfx('pop');puff(b.x,b.y-b.z,14,b.gold?'#f5cf3b':'#ef7b7b',{s:80,l:.6});stat('balloons');
  const bx=Math.floor(b.x/TS),by=Math.floor(b.y/TS);
  for(let r=0;r<3;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=bx+dx,y=by+dy;if(isLandT(terAt(x,y))&&!objAt(x,y)){setObj(x,y,{k:'it',id:'present',q:1,gold:b.gold?1:0});toast('🎁 Caiu um presente do céu!');return}}
  toast('O presente caiu na água...')}
function openPresent(i){const s=S.inv[i],gold=s.gold;takeSlot(i,1);const r=acaso();let msg;
  if(gold){if(r<.5){giveOrDrop('gold');msg='uma pepita de ouro'}else{const id='fu_'+pick(acaso,['trophy','piano','tent','drums']);giveOrDrop(id);msg=IT[id].n.toLowerCase()}}
  else if(r<.35){const v=pick(acaso,[300,500,1000,2000]);earn(v);msg=`${fmt(v)} moedas`}
  else if(r<.65){const id='fu_'+pick(acaso,FURN_RAW.filter(f=>f[3]<9000))[0];giveOrDrop(id);msg=IT[id].n.toLowerCase()}
  else if(r<.85){const [id,q]=pick(acaso,[['wood',5],['iron',2],['clay',3],['softwood',5],['hardwood',5],['star',1]]);giveOrDrop(id,q);msg=`${IT[id].n.toLowerCase()} ×${q}`}
  else{const k=pickRecipe(BOTTLE_RECIPES);if(k){learn(k);msg=RECIPES[k].ss?'uma receita da estação':'uma receita'}else{giveOrDrop('iron',3);msg='pepitas de ferro ×3'}}
  sfx('fanfare');showCatch('🎁',`Tinha ${msg}!`,'')}

/* ---------- buildings ---------- */
function enterBuilding(b){if(S.gincana){if(G.t-(G.avPorta||-9)>4){G.avPorta=G.t;toast('Na gincana, as portas ficam fechadas.')}return}if(b.t!=='vh'&&b.t!=='dock')derbyCancel();
  if(b.t==='home')return enterHouse();if(b.t==='shop')return openShop();if(b.t==='museum')return openMuseum();
  if(b.t==='hall')return openHall();if(b.t==='dock')return openDock();if(b.t==='vh')return knock(b)}
async function convo(fn){G.busy=true;try{await fn()}finally{G.busy=false;closeDlg()}}
function knock(b){return convo(async()=>{
  const bi=ISLE.B.indexOf(b),v=S.vill.find(q=>q.h===bi);
  if(!v){await say(SYS,S.moveIn!=null?'Terreno vendido! O vizinho novo chega amanhã.':'Um terreno vazio. Convide alguém que você conhecer em uma ilha misteriosa!');return}
  const P=VPOOL[v.p],h=clk().h;
  if(indoorNow(v)){await say(SYS,'Toc, toc... pode entrar!');enterVHouse(v);const T=s=>fillT(s,P);
    if(v.fr>=60&&!v.fav&&await ask(P,T('Ah, {name}! Quer ver minha coisa preferida?'),['Claro!','Depois'])===0){const id=G.vh.room.fav;
      if(id){v.fav=1;await say(P,T(`Olha só: ${IT[id].n.toLowerCase()}! Gostei tanto que comprei dois. Este é seu, {cp}!`));giveOrDrop(id);toast(`🎁 Você ganhou: ${IT[id].n.toLowerCase()}!`)}}
    return}
  await say(SYS,h>=22||h<6?`Zzz... ${P.n} está dormindo. Melhor não acordar.`:`Toc, toc... ${P.n} não está em casa. Deve estar passeando por ${S.island}.`)})}
function enterHouse(){derbyCancel();G.scene='house';const L=HOUSE_LV[S.houseLv];G.px=((L.w>>1)+.5)*TS;G.py=(L.h-.45)*TS;G.fx=0;G.fy=-1;G.snapCam=true;fishes.length=0;bugs.length=0;G.cast=null;sfx('door');
  if(S.flags.upgraded!==S.houseLv&&S.houseLv>0){S.flags.upgraded=S.houseLv;toast(`🏠 Casa nova: ${HOUSE_LV[S.houseLv].n.toLowerCase()}!`)}}
function exitHouse(){G.scene='island';W=ISLE;const h=ISLE.B.find(b=>b.t==='home');G.px=(h.door.x+.5)*TS;G.py=(h.door.y+.75)*TS;G.fx=0;G.fy=1;G.snapCam=true;sfx('door')}
// neighbor homes: same seeded layout every visit, plus up to 6 of the furniture gifts you gave them
function vRoom(v){
  const st=VSTYLE[VPOOL[v.p].p]||VSTYLE.normal,r=rngFor(S.seed,'vhome',v.p),L=HOUSE_LV[2],gifts=Array.isArray(v.gifts)?v.gifts:[];
  const C=[];for(let x=0;x<L.w;x++)C.push([x,0]);for(let y=1;y<L.h-2;y++)C.push([0,y],[L.w-1,y]);C.push([2,2],[L.w-3,2],[3,L.h-3],[L.w-4,L.h-3]);
  shuffle(r,C);const pool=shuffle(r,st.pool.slice()),items=[];let k=0;
  for(const id of pool)if(k<C.length)items.push({id,x:C[k][0],y:C[k++][1]});
  for(const id of gifts.slice(-6))if(IT[id]&&k<C.length)items.push({id,x:C[k][0],y:C[k++][1]});
  for(const f of items)if(gifts.includes(f.id))f.g=1;
  const fav=items[0],occ=(x,y)=>x<0||y<0||x>=L.w||y>=L.h-1||items.some(f=>f.x===x&&f.y===y);let nx=L.w>>1,ny=2;
  if(fav)for(const [dx,dy] of [[0,1],[1,0],[-1,0],[1,1],[-1,1]])if(!occ(fav.x+dx,fav.y+dy)&&!(fav.x+dx===(L.w>>1)&&fav.y+dy>=L.h-2)){nx=fav.x+dx;ny=fav.y+dy;break}
  return {lv:2,wall:st.wall,floor:st.floor,items,fav:fav?fav.id:null,nx,ny};
}
function enterVHouse(v){derbyCancel();const room=vRoom(v),L=HOUSE_LV[room.lv],P=VPOOL[v.p];
  const a={v,P,x:(room.nx+.5)*TS,y:(room.ny+.7)*TS,tx:0,ty:0,st:'idle',t:0,fx:0,fy:1,em:null,emt:0,step:0,home:true};
  G.vh={v,room,a};G.scene='vhouse';G.px=((L.w>>1)+.5)*TS;G.py=(L.h-.45)*TS;G.fx=0;G.fy=-1;G.snapCam=true;fishes.length=0;bugs.length=0;G.cast=null;sfx('door');
  for(const q of villActors())if(q.v===v)q.home=true;
  if(v.vd!==today()){v.vd=today();v.fr=Math.min(255,v.fr+1);stat('visits')}
  if(!S.flags.visitTip){S.flags.visitTip=1;toast(`🏡 Esta é a casa de ${P.n}! Vire para um móvel e aperte a ação para olhar.`)}}
function exitVHouse(){const v=G.vh&&G.vh.v,b=v&&ISLE.B[v.h];G.vh=null;G.scene='island';W=ISLE;derbyCancel();
  const d=b?b.door:ISLE.B.find(q=>q.t==='home').door;G.px=(d.x+.5)*TS;G.py=(d.y+.75)*TS;G.fx=0;G.fy=1;G.snapCam=true;
  for(const q of villActors())q.ik=-1;sfx('door')}
function vhouseAct(){const npc=S.gincana?null:npcInFront();if(npc){talkTo(npc);return}
  const R=G.vh.room;for(const [x,y] of frontCands()){const f=R.items.find(q=>q.x===x&&q.y===y);
    if(f){const it=IT[f.id];toast(`${it.e} ${it.n}${f.g?' · Presente seu!':''}`);sfx('pick');return}}}
function houseAct(){
  const C=frontCands(),L=HOUSE_LV[S.houseLv];
  for(const [x,y] of C){
    if(y===0&&x===L.w-1){openCraft();return}
    if(y===0&&x===0){openStorage();return}
    const k=S.house.items.findIndex(f=>f.x===x&&f.y===y);
    if(k>=0){const f=S.house.items[k];if(!canAdd(f.id)){toast('Seu bolso está cheio!');return}S.house.items.splice(k,1);addItem(f.id);sfx('pick');toast(`Você pegou: ${IT[f.id].n.toLowerCase()}.`);return}}
}
function placeSlot(i){
  const s=S.inv[i];if(!s)return false;
  const it=IT[s.id],[px,py]=playerTile();
  if(G.scene==='house'){
    const L=HOUSE_LV[S.houseLv];
    for(const [x,y] of frontCands()){if(x<0||y<0||x>=L.w||y>=L.h||blockedTile(x,y)||(x===px&&y===py)||(y===L.h-1&&x===(L.w>>1)))continue;
      S.house.items.push({id:s.id,x,y});takeSlot(i,1);stat('furnPlaced');sfx('place');return true}
    toast('Não cabe aí. Vire para um espaço livre no chão, longe da porta.');return false;
  }
  if(it.c==='furn'){
    if(W!==ISLE||G.scene!=='island'){toast('Só dá para colocar móveis na sua ilha.');return false}   // tour worlds are discarded on returnHome
    for(const [x,y] of frontCands()){
      if(x<0||y<0||x>=W.W||y>=W.H||(x===px&&y===py))continue;
      if(!isLandT(terAt(x,y))||objAt(x,y)||blockedTile(x,y))continue;
      setObj(x,y,{k:'furn',id:s.id});
      takeSlot(i,1);stat('furnPlaced');sfx('place');dust((x+.5)*TS,(y+.5)*TS);
      toast(`Colocado lá fora: ${it.n}! 🏡`);
      return true;
    }
    toast('Vire para um espaço livre do lado de fora.');
    return false;
  }
  toast('Só dá para colocar móveis do lado de fora.');
  return false;
}
function spacedOK(x,y){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const o=objAt(x+dx,y+dy);if(o&&['tree','palm','rock','bld','mail','board'].includes(o.k))return false;if(terAt(x+dx,y+dy)===T_PATH)return false}return true}
function plantSlot(i){
  const s=S.inv[i],it=IT[s.id];
  for(const [x,y] of frontCands()){const t=terAt(x,y);if(objAt(x,y))continue;
    if(it.c==='flower'||it.c==='seed'){if(t!==T_GRASS)continue;setObj(x,y,{k:'flw',sp:it.sp,c:it.fc,st:it.c==='seed'?0:3,w:-9})}
    else{const palm=s.id==='coconut';if(palm?t!==T_SAND:t!==T_GRASS)continue;if(!spacedOK(x,y)){toast('Árvores precisam de espaço em volta.');return false}
      setObj(x,y,{k:palm?'palm':'tree',ft:it.c==='fruit'?s.id:null,f:0,fd:-9,g:0})}
    takeSlot(i,1);sfx('dig');dust((x+.5)*TS,(y+.5)*TS);return true}
  toast(s.id==='coconut'?'Coco cresce na areia. Vire para um espaço vazio na praia.':'Vire para um espaço de grama vazio para plantar.');return false;
}
function dropSlot(i){const s=S.inv[i],[px,py]=playerTile();
  for(const [x,y] of [...frontCands(),[px,py]]){if(isLandT(terAt(x,y))&&!objAt(x,y)){setObj(x,y,Object.assign({k:'it',id:s.id,q:s.q},s.wk?{wk:s.wk}:{},s.gold?{gold:1}:{},s.tr?{tr:1}:{}));S.inv[i]=null;if(S.eq===i)S.eq=-1;sfx('place');return true}}
  toast('Não tem espaço para soltar aqui.');return false}
function baitSlot(i){const n=Math.hypot(G.fx,G.fy)||1;
  for(const dist of [2,1.4]){const x=Math.floor((G.px+G.fx/n*dist*TS)/TS),y=Math.floor((G.py+G.fy/n*dist*TS)/TS),loc=waterLoc(terAt(x,y));
    if(loc){takeSlot(i,1);splash((x+.5)*TS,(y+.5)*TS,10);sfx('plop');const f=spawnFishAt(x,y,loc);if(f)toast('Tem algo nadando até a isca...');else toast('Nada quer morder aqui agora.');return true}}
  toast('Vire para a água para jogar a isca.');return false}

/* ---------- conversations ---------- */
function talkTo(a){return convo(async()=>{
  a.st='talk';const dx=G.px-a.x,dy=G.py-a.y,d=Math.hypot(dx,dy)||1;a.fx=dx/d;a.fy=dy/d;G.fx=-a.fx;G.fy=-a.fy;
  try{if(a.derby)await talkDerby();else if(a.busker)await talkBusker();else if(a.rosie)await talkRosie();else if(a.camper)await talkCamper(a);else await talkVillager(a)}finally{a.st='idle';a.t=1.5}})}
async function talkVillager(a){
  const v=a.v,P=a.P,d=today(),c=clk(),T=s=>fillT(s,P);
  festTalk(v.p);
  const first=v.td!==d;if(first){v.td=d;v.fr=Math.min(255,v.fr+1);stat('talks')}
  const bday=P.bd[0]===c.mo&&P.bd[1]===c.dd;
  if(!S.met[v.p]){S.met[v.p]=1;await say(P,T(`Ah! Você deve ser {name}! Eu sou ${P.n}. Que bom ter você por aqui, {cp}!`))}
  else if(bday)await say(P,T('Hoje é meu aniversário, {name}! Trouxe alguma coisa? Hi, hi!'));
  else if(first&&c.mo===2&&c.dd===14)await say(P,T(v.fr>=25?'Feliz Dia do Coração, {name}! Já olhou o correio? Mandei uma coisa doce, {cp}!':'Feliz Dia do Coração, {name}! A ilha inteira está mais doce hoje, {cp}.'));
  else if(first&&c.mo===11&&c.dd===26)await say(P,T(v.fr>=25?'Feliz Dia do Banquete, {name}! Que bom ter sua amizade, {cp}. A travessa chegou pelo correio?':'Feliz Dia do Banquete, {name}! A ilha toda está cheirosa hoje, {cp}.'));
  else if(first&&c.mo===12&&c.dd===21)await say(P,T(v.fr>=25?'A noite mais longa pede boa companhia, {name}, {cp}. O presente do Clube da Fogueira chegou?':'É a noite mais longa do ano, {name}! Até as estrelas estão dançando, {cp}.'));
  else if(first&&c.mo===12&&c.dd===24)await say(P,T(v.fr>=25?'Boas festas, {name}! Muita alegria para você, {cp}. O presente do duende chegou?':'Boas festas, {name}! Deixei biscoitos para o duende, {cp}.'));
  else if(first&&c.mo===12&&c.dd===31)await say(P,T(v.fr>=25?'Feliz véspera de Ano-Novo, {name}! A gente se vê na praça às 20h, {cp}!':'Feliz véspera de Ano-Novo, {name}! Tem fogos na praça às 20h, {cp}!'));
  else if(first&&c.mo===5&&c.dd===1)await say(P,T(v.fr>=25?'Feliz Festival das Flores, {name}! Pétalas combinam com você, {cp}. O presente chegou?':'Feliz Festival das Flores, {name}! Até o ar está perfumado hoje, {cp}.'));
  else if(first&&c.mo===6&&c.dd===21)await say(P,T(v.fr>=25?'Feliz São João, {name}! Fogueira boa e companhia melhor, {cp}. O presente chegou?':'Feliz São João, {name}! Hoje eu danço quadrilha o dia todo, {cp}.'));
  else if(first&&c.mo===8&&c.dd===15)await say(P,T(v.fr>=25?'Feliz Dia do Castelo de Areia, {name}! A torre mais alta ganha fama, {cp}. O presente chegou?':'Feliz Dia do Castelo de Areia, {name}! O meu vai ter QUATRO torres, {cp}.'));
  else if(first&&c.mo===9&&c.dd===22)await say(P,T(v.fr>=25?'Feliz Festival da Lua, {name}! Que ela traga sorte, {cp}. O presente chegou?':'Feliz Festival da Lua, {name}! Olha que lua hoje, {cp}.'));
  else if(first&&c.mo===1&&c.dd===1)await say(P,T(v.fr>=25?'Feliz Ano-Novo, {name}! Ano novo, aventuras novas, {cp}. O presente chegou?':'Feliz Ano-Novo, {name}! Hoje a ilha inteira começa de novo, {cp}.'));
  else if(first&&c.mo===3&&c.dd===17)await say(P,T(v.fr>=25?'Feliz Dia do Trevo, {name}! Que seu bolso tenha sorte, {cp}. O presente chegou?':'Feliz Dia do Trevo, {name}! Não esqueça de usar verde hoje, {cp}.'));
  else if(first&&c.mo===7&&c.dd===7)await say(P,T(v.fr>=25?'Feliz Festival da Pipa, {name}! Dia de vento é o melhor dia, {cp}. O presente chegou?':'Feliz Festival da Pipa, {name}! A minha tem TRÊS rabiolas hoje, {cp}.'));
  else if(first&&c.mo===4&&c.dd===14)await say(P,T(v.fr>=25?'Feliz Caça aos Ovos, {name}! Tomara que ache todos, {cp}. O presente chegou?':'Feliz Caça aos Ovos, {name}! Escondi TRÊS ovos hoje, {cp}. Adivinha onde?'));
  else if(c.mo===10&&c.dd===31&&c.h>=17){const ch=await ask(P,T('Doces ou travessuras, {name}! Tem doce aí?'),invCount('candy')?['Tenho, tome!','Travessura!']:['Não tenho...']);
    if(invCount('candy')&&ch===0){removeItem('candy',1);v.fr=Math.min(255,v.fr+3);stat('trickortreat');const id='fu_pumpkin';giveOrDrop(id);await say(P,T('Oba! Fique com esta lanterna assustadora, {cp}!'));return}await say(P,T('Então... BU! Hi, hi, peguei você, {cp}!'));return}
  else if(first&&v.rbd!==d&&rainbowNow()){v.rbd=d;await say(P,T(pick(acaso,LINES_TIME.rainbow)))}
  else{const wx=weather(),h=c.h;const pool=wx==='rain'?LINES_TIME.rain:wx==='snow'?LINES_TIME.snow:h<10?LINES_TIME.morning:h>=21||h<5?LINES_TIME.night:h>=17?LINES_TIME.evening:null;
    await say(P,T(pool&&acaso()<.5?pick(acaso,pool):acaso()<.3?pick(acaso,LINES_SEASON[season()]):pick(acaso,LINES[P.p])))}
  if(first&&v.cpd!==d&&acaso()<.15){const m=clothMatch(P.p);if(m){v.cpd=d;v.fr=Math.min(255,v.fr+1);stat('compliments');hearts(a.x,a.y-40);
    await say(P,T((CL_LINE[P.p]||CL_LINE.normal).replace('{it}',IT[m].n.toLowerCase())))}}
  if(v.req&&!v.req.done&&invCount(v.req.id)>0){const n=IT[v.req.id].n.toLowerCase();const ch=await ask(P,T(`Espera, isso aí é ${n}? Eu estava procurando! Pago ${fmt(v.req.rw)} moedas!`),['Pode levar!','Desculpe, eu preciso']);
    if(ch===0){removeItem(v.req.id,1);earn(v.req.rw);v.req.done=1;v.fr=Math.min(255,v.fr+4);stat('requests');hearts(a.x,a.y-40);await say(P,T('Oba! Você é demais, {name}! Muito obrigado, {cp}!'))}}
  const opts=['Vamos conversar'];if(v.req&&!v.req.done)opts.push('Precisa de algo?');opts.push('Dar um presente','Até mais!');
  const pickd=opts[await ask(P,T(pick(acaso,['E aí, {name}?','Precisa de alguma coisa, {name}?','Oi, oi! O que conta de novo?'])),opts)];
  if(pickd==='Vamos conversar'){await say(P,T(pick(acaso,LINES[P.p])));if(acaso()<.45)await say(P,T('Ah, e uma dica: '+tipText(pick(acaso,TIPS))))}
  else if(pickd==='Precisa de algo?')await say(P,T(`Ando com vontade de ter uma coisa: ${IT[v.req.id].n.toLowerCase()}... Se você achar, pago ${fmt(v.req.rw)} moedas!`));
  else if(pickd==='Dar um presente')await giftFlow(a,bday);
  else await say(P,T(pick(acaso,['A gente se vê, {name}!','Até logo, {cp}!','Tchau, tchau! Volte para conversar!'])));
  if(v.fr>=45&&!v.rcp){v.rcp=1;const unk=BOTTLE_RECIPES.filter(k=>!S.recipes.includes(k));if(unk.length){await say(P,T('Ei, {name}, já somos amigos de verdade. Vou contar minha receita secreta!'));learn(pick(acaso,unk))}}
  if(v.fr>=100&&!v.photo){v.photo=1;await say(P,T('Agora somos melhores amigos, {name}. Fique com minha foto para nunca me esquecer, {cp}!'));giveOrDrop('fu_photo')}
}
async function giftFlow(a,bday){
  const v=a.v,P=a.P,T=s=>fillT(s,P);closeDlg();
  const i=await pickSlot('Dar um presente',(s,j)=>j!==S.eq);
  if(i<0||!S.inv[i]){await say(P,T('Ah, deixa para lá!'));return}
  const s=S.inv[i],it=IT[s.id];
  if((it.c==='tool'||sellPrice(s)>=5000)&&await ask(SYS,`Quer mesmo dar isto: ${it.n.toLowerCase()}${it.c==='tool'?'':` (vale ${fmt(sellPrice(s))} moedas)`}?`,['Sim, dar','Não, guardar'])!==0){await say(P,T('Ah, deixa para lá!'));return}
  if(S.inv[i]!==s)return;takeSlot(i,1);stat('gifts');
  if(it.c==='furn'){if(!Array.isArray(v.gifts))v.gifts=[];v.gifts.push(s.id);if(v.gifts.length>6)v.gifts.splice(0,v.gifts.length-6)}
  let pts=it.c==='junk'||s.id==='weeds'||s.id==='rotten'?-1:(it.c===P.fav)?4:it.p>=1000?3:it.p>=300?2:1;if(bday&&pts>0)pts+=4;
  if(v.gd===today())pts=Math.min(pts,1);v.gd=today();v.fr=clamp(v.fr+pts,0,255);
  if(pts>0)hearts(a.x,a.y-40);sfx(pts>0?'learn':'meh');
  await say(P,T(pts<0?(P.p==='cranky'?'Hunf. Isso é uma piada? ...Vou ficar, né.':'Ah... hum... obrigado? Vou achar um uso para isto... em algum lugar.'):pts>=5?`Presente de aniversário?! ${it.n}, perfeito! Melhor aniversário de todos, {cp}!`:pts>=4?`Uau! ${it.n}! É a minha cara, {cp}!`:pts>=2?`Oba, ${it.n.toLowerCase()}! Gostei muito. Obrigado, {name}!`:`Obrigado, {name}! Que gentileza.`));
  if(pts>=2&&acaso()<.3){const id='fu_'+pick(acaso,FURN_RAW.filter(f=>f[3]<6000))[0];await say(P,T('Fique com isto em troca, {cp}!'));giveOrDrop(id);toast(`🎁 Você ganhou: ${IT[id].n.toLowerCase()}!`)}
}
async function talkRosie(){
  const P=ROSIE.P,price=S.sun.base;
  await say(P,'Batata-do-sol! Olha a batata fresquinha! Compre barato no domingo e venda caro na loja do Bento durante a semana, oinc!');
  const ch=await ask(P,`Hoje cada uma custa ${price} moedas, em pacotes de 10. Vai querer?`,['Comprar batatas','Como funciona?','Não, obrigado']);
  if(ch===1){await say(P,'O preço na loja do Bento muda de manhã e de tarde, de segunda a sábado. Em algumas semanas dispara, em outras só cai.');await say(P,'Elas estragam no domingo seguinte, então venda antes. Acompanhe os preços no celular. Boa sorte, oinc!');return}
  if(ch===0){closeDlg();openPanel('🐗','Batatas-do-sol da Rosinha',renderSunBuy,{kind:'sun'})}
}
/* ---------- Tidewater Tunes: Piper busks Saturdays 8 PM-midnight ---------- */
const GIG_T=36;
function startGig(id,pv){if(!SONG_BY[id])return false;G.gig={song:id,t:pv?12:GIG_T,pv:!!pv,nt:0,np:0};return true}
function endGig(){const g=G.gig;G.gig=null;if(!g||g.pv)return;const sg=SONG_BY[g.song],G2=S.gig;G2.heard[g.song]=1;
  if(G2.last!==today()){G2.last=today();giveOrDrop('rec_'+g.song);toast(`💿 A Lia deu um disco a você: ${sg[1]}! Ouça em casa, na vitrola.`,'big');learn('r_phono')}
  else toast(`🎵 Bravo! Essa foi "${sg[1]}".`);stat('gigs');save()}
// song playing now: a live gig or preview, else at home the last placed record when a record player is placed
function songNow(){if(G.gig)return G.gig.song;if(G.scene!=='house')return null;let ph=false,r=null;
  for(const f of S.house.items){if(f.id==='fu_phono')ph=true;else{const it=IT[f.id];if(it&&it.rec)r=it.rec}}return ph?r:null}
function pickSong(){return new Promise(res=>openPanel('🎵','Pedir uma música',()=>'<p class="mute">Escolha uma música para a Lia. As que você ainda não ouviu são surpresa!</p><div class="list">'+
  SONGS.map((g,i)=>{const hd=S.gig.heard[g[0]];return li(hd?'🎵':'❔',hd?esc(g[1]):'???',hd?`${g[4]} bpm`:'Uma música que você ainda não ouviu',`<button class="btn" data-a="pickg" data-i="${i}">Pedir</button>`)}).join('')+'</div>',{resolve:res,kind:'pick'}))}
async function talkBusker(){const P=BUSKER.P;
  if(G.gig&&!G.gig.pv){await say(P,`Psiu, lá vem a melhor parte de "${SONG_BY[G.gig.song][1]}", ${P.cp}!`);return}
  if(!S.flags.piperMet){S.flags.piperMet=1;await say(P,`Boa noite! Eu sou a Lia. Todo sábado à noite, toco músicas da ilha na praça até a meia-noite, ${P.cp}.`)}
  const ch=await ask(P,S.gig.last===today()?'Outra música? Acabaram meus discos por hoje, mas toco com prazer.':'Quer pedir uma música? Fique até o fim, e eu dou o disco!',['Pedir uma música','Me surpreenda','Só estou ouvindo']);
  let id=null;if(ch===0){closeDlg();const i=await pickSong();if(!(i>=0)){await say(P,'Sem pressa. Fique à vontade!');return}id=SONGS[i][0]}
  else if(ch===1){const un=SONGS.filter(g=>!S.gig.heard[g[0]]);id=pick(acaso,un.length?un:SONGS)[0]}
  else{await say(P,`Sente em uma pedra e aproveite a noite, ${P.cp}.`);return}
  startGig(id);await say(P,`Esta se chama "${SONG_BY[id][1]}". Lá vai, ${P.cp}!`)}
/* ---------- Saturday derby ---------- */
const DTIME=180,derbyClock=t=>{t=Math.max(0,Math.ceil(t));return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`};
function startDerby(k=derbyKind()){if(!k)return false;G.tr={k,t:DTIME,score:0};uiDirty();return true}
const DERBY_SZ={4:1,5:2,6:3,7:3,8:1};// shadow codes: 7 = fin (shark), 8 = narrow (eel)
function derbyScore(n){G.tr.score+=n;floatIcon('+'+n);uiDirty()}
function derbyCancel(){if(!G.tr)return;G.tr=null;toast('🏆 Você saiu da área, e a disputa foi cancelada.');uiDirty()}
function endDerby(){const r=G.tr,k=r.k,sc=r.score,D=S.derby,P=TOURNEY.P;G.tr=null;D.rounds++;
  const pb=sc>D.best[k];if(pb)D.best[k]=sc;const pts=sc*50;if(pts){S.pts+=pts;toast(`🌊 Disputa: +${fmt(pts)} Pontos da Maré`);sfx('points')}
  const tier=sc>=15?3:sc>=10?2:sc>=5?1:0,id=tier&&`fu_dt${k[0]}${tier}`,give=tier&&D.last[k]!==today();if(give){D.last[k]=today();giveOrDrop(id)}
  if(k==='fish'&&tier>=1)learn('r_rod2');
  stat('derby');save();
  convo(async()=>{await say(P,`Acabou o tempo! Você fez ${sc} ponto${sc===1?'':'s'}${pb?', seu novo recorde':''}, ${P.cp}!`);
    if(give)await say(P,`Seu prêmio: ${IT[id].n}! Mostre para todo mundo.`);
    else if(tier)await say(P,'Você já ganhou um troféu hoje, mas foi uma bela rodada!');
    else await say(P,'Faça 5 pontos ou mais para ganhar um troféu. Quer tentar de novo?')})}
async function talkDerby(){const P=TOURNEY.P,k=derbyKind()||G.tr&&G.tr.k,ev=k==='bug'?'de insetos':'pesca';
  if(G.tr){await say(P,`Faltam ${derbyClock(G.tr.t)}, e você tem ${G.tr.score} pontos. Continue, ${P.cp}!`);return}
  if(!k){await say(P,'A disputa acabou por hoje. Até sábado que vem!');return}
  if(!S.flags.derbyMet){S.flags.derbyMet=1;await say(P,`Ô de casa! Eu sou o Marujo e faço uma disputa aqui todo sábado. Uma semana de pesca, outra de insetos, ${P.cp}!`)}
  const ch=await ask(P,`Hoje é dia de ${ev}! Seu melhor é ${S.derby.best[k]} pontos. Vamos a uma rodada de 3 minutos?`,['Vamos!','Como funciona?','Agora não']);
  if(ch===1){await say(P,k==='bug'?'Pegue o máximo de insetos em 3 minutos. Cada um vale 1 ponto, e os de 1.000 moedas ou mais dão 2 pontos extras!':'Pegue o máximo de peixes em 3 minutos. Cada um vale 1 ponto, e sombras grandes dão pontos extras!');
    await say(P,'Cada ponto vale 50 Pontos da Maré. Faça 5, 10 ou 15 para ganhar troféu de bronze, prata ou ouro, um por sábado. Entrar em uma casa ou viajar cancela a rodada!');return}
  if(ch===0){startDerby(k);sfx('fanfare');await say(P,`Preparar... apontar... já! Três minutos no relógio, ${P.cp}!`)}}
async function talkCamper(a){
  const P=a.P;
  if(a.asked){await say(P,`Mal posso esperar para me mudar para ${S.island}! Até lá, ${P.cp}!`);return}
  await say(P,`Ah, oi! Eu sou ${P.n}. Estou acampando enquanto penso onde morar, ${P.cp}.`);
  if(freePlot()==null||S.moveIn!=null){await say(P,`Queria conhecer ${S.island}, mas parece que não tem vaga agora. Quem sabe na próxima!`);return}
  const ch=await ask(P,`Hum... será que tem lugar para mim em ${S.island}?`,['Venha para minha ilha!','Depois']);
  if(ch===0){S.moveIn=a.p;a.asked=1;hearts(a.x,a.y-40);await say(P,`Sério?! Vou fazer as malas e chego amanhã! Até já, ${P.cp}!`)}else await say(P,'Tudo bem! Boa viagem.')
}
// museum hall milestones: S.musRw[c] = highest tier (1-4 = 25/50/75/100%) already rewarded; one curator letter per hall per check (no retro bursts)
const MUS_T=[25,50,75,100],MUS_RW=['DIY recipe','Passagem de passeio','10.000 moedas','Estátua da sala'],MUS_L={fish:FISH,bug:BUGS,fossil:FOSSILS},MUS_N={fish:['fish','fish'],bug:['bug','bugs'],fossil:['fossil','fossils']};
function musProg(c){const L=MUS_L[c];let n=0;for(const x of L)if(S.don[c][x.i])n++;return {n,t:L.length,left:L.length-n}}
function musCheck(){let sent=0;
  for(const c in MUS_L){const {n,t}=musProg(c);let tier=0;while(tier<4&&n*100>=MUS_T[tier]*t)tier++;if(tier<=S.musRw[c])continue;S.musRw[c]=tier;sent++;
    const H=c[0].toUpperCase()+c.slice(1)+'Sala: ',pre=`Uh! A coleção de ${H} está ${MUS_T[tier-1]}% completa, graças a você, ${S.name}!`;
    if(tier===1){const k=pickRecipe(BOTTLE_RECIPES);if(k){S.recipes.push(k);mail(OWL.n,`${pre} Para agradecer, aqui vai uma receita das minhas anotações: ${IT[RECIPES[k].out].n}. Já está nas suas Receitas.`)}
      else{mail(OWL.n,`${pre} Para agradecer, aceite estas moedas para a sua pesquisa.`,'bag');S.mail[0].gv=3000}}
    else if(tier===2)mail(OWL.n,`${pre} Vai junto uma passagem de passeio. O que será que tem em uma ilha misteriosa?`,'ticket');
    else if(tier===3){mail(OWL.n,`${pre} O conselho do museu aprovou uma bolsa para você. Uh, uh!`,'bag');S.mail[0].gv=10000}
    else mail(OWL.n,`${pre} Está tudo exposto! A placa da entrada vai dizer: "${H}, por ${S.name}, de ${S.island}." Aceite esta estátua para sua casa. Uh... acho que caiu um cisco no meu olho.`,'fu_hall'+c)}
  if(!S.flags.goldQuill&&S.musRw.fish>=4&&S.musRw.bug>=4&&S.musRw.fossil>=4){S.flags.goldQuill=1;sent++;
    mail(OWL.n,`${S.name}... todas as salas estão completas. Nunca vi nada igual. O museu entrega a você sua maior honra, a Pena Dourada. Uh, uh, bravo!`,'fu_goldquill')}
  if(sent){sfx('points');toast('🦉 O Dr. Pena mandou uma carta para você!','big')}return sent}
function musLine(){let best=null;for(const c in MUS_L){const p=musProg(c);if(p.left&&(!best||p.left<best.left)){best=p;p.c=c}}
  if(!best)return 'Todas as salas estão completas. Que honra, uh!';const N=MUS_N[best.c];
  return best.left<=5?`Falta pouco na sala de ${best.c}: ${best.left} ${N[best.left===1?0:1]}!`:`A sala de ${best.c} está ${Math.floor(best.n*100/best.t)}% completa.`}
function openShop(){return convo(async()=>{
  if(!shopOpen()){await say(SYS,'A loja do Bento está fechada (abre das 8h às 22h). Na caixa da porta, você vende por 80% do preço.');closeDlg();openPanel('📦','Caixa de vendas',()=>renderSellList(.8),{kind:'shop'});return}
  const pr=sunPriceNow();if(pr&&S.sun){const c=clk();S.sun.seen[(c.dow-1)*2+(c.h>=12?1:0)]=pr}
  await say(BRAMBLE,pick(acaso,[`Pode entrar, ${S.name}! Tudo o que você precisa está aqui, sim, sim!`,`Ah, ${S.name}! O item do dia vale o dobro. Dê uma olhada!`,`Olá, olá! Vai comprar ou vender hoje?`]));
  closeDlg();openPanel('🦡','Mercadinho do Bento',renderShop,{tab:'buy',kind:'shop'})})}
function openMuseum(){return convo(async()=>{
  if(!S.flags.museum){S.flags.museum=1;await say(OWL,'Uh! Pode entrar! Eu sou o Dr. Pena e cuido deste humilde museu.');
    await say(OWL,'Traga peixes, insetos e fósseis, e juntos faremos uma coleção para a história! Uh, uh!');
    await say(OWL,'Ah, e você vai precisar de uma pá para desenterrar fósseis. Aqui está a receita!');learn('r_sho0')}
  else await say(OWL,pick(acaso,['Uh! Que maravilhas você trouxe hoje?','Uh, uh! Ah, é você. Espero que não tenha trazido... insetos. *arrepio* ...Mas eu aceito, pela ciência.','Uh! Sabia que alguns peixes só aparecem na chuva?'])+' '+musLine());
  closeDlg();openPanel('🦉','Museu',renderMuseum,{tab:'donate',kind:'museum'})})}
function openHall(){return convo(async()=>{
  if(!S.flags.hall){S.flags.hall=1;await say(CLERK,`Oi, ${S.name}! Esta é a Prefeitura. Aqui você usa a bancada, troca Pontos da Maré, pede empréstimo para a casa e guarda moedas no banco.`)}
  else await say(CLERK,pick(acaso,[`Olá, ${S.name}! Como posso ajudar hoje?`,'Que bom ver você! Precisa de algo?',`Todo mundo em ${S.island} anda tão alegre!`]));
  closeDlg();openPanel('🏛️','Prefeitura',renderHall,{tab:'craft',kind:'hall'})})}
function openDock(){return convo(async()=>{
  if(W.kind&&W.kind.startsWith('tour')){const ch=await ask(CAP,'Hora de voar para casa?',['Voar para casa','Ainda não']);if(ch===0){closeDlg();await fly(returnHome)}return}
  if(!invCount('ticket')){await say(CAP,'Olá! Eu levo gente para ilhas misteriosas, cheias de frutas, insetos e peixes. Você precisa de uma passagem. Troque 2.000 Pontos da Maré por uma na Prefeitura!');return}
  const ch=await ask(CAP,`Olá, ${S.name}! Para onde vamos com sua passagem?`,['Ilha misteriosa','Atol de coral (praia grande)','Caldeira antiga (vulcão)','Depois']);
  if(ch>=0&&ch<=2){
    const kinds=['tour','tour_atoll','tour_caldera'];
    removeItem('ticket',1);stat('tours');closeDlg();await fly(()=>startTour(kinds[ch]));
  }
})}
function tween(fn,a,b,dur){return new Promise(res=>{const t0=performance.now();const tick=()=>{const k=Math.min(1,(performance.now()-t0)/(dur*1000));fn(lerp(a,b,k));if(k<1)requestAnimationFrame(tick);else res()};tick()})}
async function fly(fn){sfx('plane');const d=calm()?.15:.7;await tween(v=>{G.fade=v},0,1,d);fn();G.snapCam=true;updateCam(1);save();await tween(v=>{G.fade=v},1,0,d);G.fade=0}
function startTour(kind='tour'){derbyCancel();
  // expedition shapes can fail generation for a seed family: retry with fresh seeds, then fall back to a classic tour (never strand the flight)
  let seed=0,w=null;for(let k=0;k<6&&!w;k++){seed=(acaso()*2**31)>>>0;try{w=genWorld(seed,kind)}catch(e){}}
  if(!w){kind='tour';w=genWorld(seed,kind)}const r=mulberry(seed^99);
  const taken=new Set(S.vill.map(v=>v.p));if(S.moveIn!=null)taken.add(S.moveIn);const pool=VPOOL.map((_,i)=>i).filter(i=>!taken.has(i));
  if(pool.length&&r()<.65){const p=pick(r,pool),t=randTile(w,r,(x,y,tt,o)=>tt===T_GRASS&&!o&&Math.hypot(x-w.plaza.x,y-w.plaza.y)>5);if(t)w.camper={P:VPOOL[p],p,camper:true,x:(t[0]+.5)*TS,y:(t[1]+.5)*TS,fx:0,fy:1,st:'idle',step:0}}
  const put=(pred,o)=>{const t=randTile(w,r,pred);if(t)w.obj[t[1]*w.W+t[0]]=o};
  const isAtoll=kind==='tour_atoll',isCaldera=kind==='tour_caldera';
  for(let k=0;k<(isCaldera?5:3);k++)put((x,y,t,o)=>t===T_GRASS&&!o,{k:'dig',t:'fossil'});
  for(let k=0;k<(isAtoll?10:5);k++)put((x,y,t,o)=>t===T_SAND&&!o,{k:'dig',t:'clam'});
  for(let k=0;k<(isAtoll?18:9);k++)put((x,y,t,o)=>t===T_SAND&&!o,{k:'it',id:wpick(r,SHELLS,s=>s[4])[0],q:1});
  if(isAtoll){for(let k=0;k<6;k++)put((x,y,t,o)=>t===T_SAND&&!o,{k:'it',id:'sunshell',q:1})}
  for(let k=0;k<5;k++)put((x,y,t,o)=>t===T_GRASS&&!o,{k:'it',id:'branch',q:1});
  W=w;G.tour=w;G.scene=kind;G.px=(w.dock.door.x+.5)*TS;G.py=(w.dock.door.y+.6)*TS;G.fx=0;G.fy=1;fishes.length=bugs.length=balloons.length=parts.length=0;G.cast=null;
  if(isAtoll)toast(`🏝️ Atol de coral! Muitas ilhotas, areia e corais.`,'big');
  else if(isCaldera)toast(`🌋 Caldeira antiga! Um platô vulcânico cheio de pedras e minerais.`,'big');
  else toast(`🏝️ Uma ilha misteriosa! A fruta daqui: ${IT[w.native.fruit].n.toLowerCase()}.`,'big');
}
function returnHome(){W=ISLE;G.scene='island';G.tour=null;const d=ISLE.dock;G.px=(d.door.x+.5)*TS;G.py=(d.door.y+.6)*TS;G.fx=0;G.fy=1;fishes.length=bugs.length=balloons.length=parts.length=0;G.cast=null;toast(`De volta a ${S.island}!`)}

/* ---------- economy ---------- */
function canCraft(R){for(const id in R.m)if(invCount(id)<R.m[id])return false;return true}
function craft(k){const R=RECIPES[k];if(!R||!canCraft(R))return;if(!canAdd(R.out)&&invFree()<1&&!Object.keys(R.m).length){toast('Seu bolso está cheio!');return}
  for(const id in R.m)removeItem(id,R.m[id]);giveOrDrop(R.out,1);stat('crafts');sfx('craft');toast(`🛠️ Você fez: ${IT[R.out].n}!`)}
function sellPrice(s,mult=1){const it=IT[s.id];if(!it)return 0;
  if(s.id==='sunroot'){const p=sunPriceNow();return p&&mult===1&&shopOpen()?p:0}
  let p=s.gp||it.p;if(it.c==='fruit'&&s.id!=='coconut'&&s.id!==ISLE.native.fruit)p*=5;if(S.dly&&S.dly.shop&&s.id===S.dly.shop.hot)p*=2;if(s.tr)p*=1.5;return Math.floor(p*mult*(bless('wealth')?1.25:1))}
function sellSlot(i,all,mult=1){const s=S.inv[i];if(!s)return;const q=all?s.q:1,per=sellPrice(s,mult);
  if(per<=0){toast(s.id==='sunroot'?'Batatas-do-sol só vendem no balcão, de segunda a sábado.':'O Bento não compra isso.');return}
  if(s.id==='sunroot'){const cost=S.sun.bought>0?S.sun.spent/S.sun.bought:S.sun.base,prof=(per-cost)*q;if(prof>0)stat('sunProfit',Math.round(prof))}
  takeSlot(i,q);earn(per*q);stat('earned',per*q);stat('sold');}
function buy(id,price,key){if(S.coins<price){toast('Você não tem moedas suficientes.');sfx('err');return false}if(!canAdd(id)){toast('Seu bolso está cheio!');sfx('err');return false}
  S.coins-=price;addItem(id);if(key)S.dly.shop.bought[key]=1;if(IT[id]&&IT[id].c==='cloth'&&inMonth(IT[id].ms,effMonth()))stat('freshthreads');sfx('coins');return true}
function redeem(id){const R=REDEEM.find(r=>r.id===id);if(!R||S.pts<R.pts||(R.need&&!R.need(S)))return;S.pts-=R.pts;
  switch(id){case 'pocket1':case 'pocket2':S.invSize+=10;while(S.inv.length<S.invSize)S.inv.push(null);toast('🎒 Seu bolso ficou maior!','big');break;
    case 'pgt':S.flags.pgt=1;['r_net1','r_rod1','r_axe1','r_sho1','r_can1'].forEach(learn);break;
    case 'ticket':giveOrDrop('ticket');toast('🎫 Você ganhou uma passagem! Mostre no píer.');break;case 'storage':S.storSize+=100;toast('📦 O baú de casa ficou maior!');break;
    case 'tidesign':giveOrDrop('fu_tidesign');break;case 'flagr':learn('r_flag');break;case 'bait5':giveOrDrop('bait',5);break;case 'med3':giveOrDrop('med',3);break}
  sfx('points')}
function homeScore(){const items=S.house.items,uniq=new Set(items.map(f=>f.id)).size;return S.houseLv*600+items.length*45+uniq*110+(S.house.wall!=='wl_wcream'?250:0)+(S.house.floor!=='fl_fwood'?250:0)}

/* =============================== UI: toasts, dialog, panels =============================== */
function toast(msg,cls){const box=$('toasts');if([...box.children].some(c=>c.textContent===msg))return;const d=document.createElement('div');d.className='toast'+(cls?' '+cls:'');d.textContent=msg;box.appendChild(d);
  while(box.children.length>4)box.firstChild.remove();setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),400)},3600)}
let uiD=true;const uiDirty=()=>{uiD=true};
const DLG={on:false,full:'',shown:0,choices:null,sel:0,res:null,who:null,acc:0};
function showDlg(who,text,choices,res){Object.assign(DLG,{on:true,who,full:text,shown:0,choices,sel:0,res,acc:0});$('dlg').hidden=false;
  $('dName').textContent=who&&who.n?who.n:'';$('dName').hidden=!(who&&who.n);$('dText').textContent='';$('dCh').innerHTML='';$('dNext').hidden=true;
  if(S&&S.set.ts===3){DLG.shown=text.length;dlgDone()}}
// Settings text speed S.set.ts: 0 slow, 1 normal, 2 fast (chars/s), 3 instant; blips every 2nd letter (every 4th when fast)
const TS_CPS=[30,58,110],FS_STEPS=[1,1.15,1.3];
const say=(who,text)=>new Promise(r=>showDlg(who,text,null,r));
const ask=(who,text,ch)=>new Promise(r=>showDlg(who,text,ch,r));
function updateDlg(dt){if(!DLG.on||DLG.shown>=DLG.full.length)return;const ts=S?S.set.ts:1;DLG.acc+=dt*(TS_CPS[ts]||1e4);const n=Math.floor(DLG.acc);if(n<=0)return;DLG.acc-=n;
  DLG.shown=Math.min(DLG.full.length,DLG.shown+n);$('dText').textContent=DLG.full.slice(0,DLG.shown);
  const ch=DLG.full[DLG.shown-1];if(ts<3&&DLG.who&&DLG.who.n&&/[a-z]/i.test(ch)&&(DLG.blipN=(DLG.blipN||0)+1)%(ts===2?4:2)===0)blip(ch,DLG.who.pitch||1);
  if(DLG.shown>=DLG.full.length)dlgDone()}
function dlgDone(){$('dText').textContent=DLG.full;if(DLG.choices)$('dCh').innerHTML=DLG.choices.map((c,i)=>`<button type="button" role="option" aria-selected="${i===DLG.sel}" data-i="${i}" class="${i===DLG.sel?'sel':''}">${!isTouch&&i<4?`<span class="num">${i+1}</span> `:''}${esc(c)}</button>`).join('');else $('dNext').hidden=false}
function dlgAdvance(){if(!DLG.on)return;if(DLG.shown<DLG.full.length){DLG.shown=DLG.full.length;dlgDone();return}if(DLG.choices){choose(DLG.sel);return}
  const r=DLG.res;DLG.res=null;DLG.on=false;$('dlg').hidden=true;sfx('blip2');r&&r()}
function choose(i){if(!DLG.on)return;const r=DLG.res;DLG.res=null;DLG.on=false;$('dlg').hidden=true;sfx('blip2');r&&r(i)}
function closeDlg(){if(!DLG.on)$('dlg').hidden=true}
$('dlgBox').addEventListener('click',()=>{if(!DLG.choices||DLG.shown<DLG.full.length)dlgAdvance()});
$('dCh').addEventListener('click',e=>{const b=e.target.closest('button');if(b)choose(+b.dataset.i)});

const PAN={open:false,render:null,tab:null,sel:-1,resolve:null,kind:'',after:null,moving:null,arg:null,opener:null,op:null};
const panelOpen=()=>PAN.open;
function openPanel(icon,title,render,o={}){const wasOpen=PAN.open;Object.assign(PAN,{open:true,bl:null,render,tab:o.tab||null,sel:-1,resolve:o.resolve||null,kind:o.kind||'',after:null,moving:null,arg:o.arg||null,confirm:null});
  $('pIcon').textContent=icon;$('pTitle').textContent=title;$('panel').hidden=false;$('pBody').scrollTop=0;refreshPanel();sfx('open');
  if(!wasOpen){const a=document.activeElement;PAN.opener=PAN.op||(a&&a!==document.body&&!$('panel').contains(a)?a:null)}const f=panelFocusables()[0];if(f)f.focus({preventScroll:true})}
// keyboard focus: kept inside #pWin while a panel is open, returned to the control that opened it
function panelFocusables(){const L=$('pWin').querySelectorAll('button,input,select,textarea,[tabindex]'),out=[];
  for(const el of L)if(!el.disabled&&el.tabIndex>=0&&!el.hidden&&el.offsetParent!==null)out.push(el);return out}
function trapTab(back){const L=panelFocusables();if(!L.length)return;const i=L.indexOf(document.activeElement);L[i<0?(back?L.length-1:0):(i+(back?L.length-1:1))%L.length].focus({preventScroll:true})}
function refreshPanel(){if(!PAN.open)return;const b=$('pBody'),st=b.scrollTop;PAN.after=null;b.innerHTML=PAN.render();b.scrollTop=st;if(PAN.after)PAN.after()}
function closePanel(){if(!PAN.open)return;PAN.open=false;$('panel').hidden=true;const r=PAN.resolve;PAN.resolve=null;if(r)r(-1);sfx('close');
  const o=PAN.opener;PAN.opener=null;(o&&o.isConnected&&o.offsetParent!==null?o:cv).focus({preventScroll:true})}
$('pClose').onclick=closePanel;
$('panel').addEventListener('pointerdown',e=>{if(e.target.id==='panel')closePanel()});
$('pBody').addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el||el.disabled)return;const f=PA[el.dataset.a];if(f){const keep=f(el.dataset,el);if(PAN.open&&keep!==false)refreshPanel();uiDirty()}});
const pct=v=>Math.round(v*100)+'%';
$('pBody').addEventListener('input',e=>{const el=e.target;if(el.dataset.set){S.set[el.dataset.set]=+el.value;if(el.dataset.set==='music'&&+el.value>0)musica(true);applyVol();const v=pct(+el.value),o=el.nextElementSibling;el.setAttribute('aria-valuetext',v);if(o&&o.tagName==='OUTPUT')o.textContent=v}});
// volume sticks on release (change, not every input step); the Effects slider plays a short preview
$('pBody').addEventListener('change',e=>{const el=e.target;if(el.dataset&&el.dataset.set){S.set[el.dataset.set]=+el.value;applyVol();if(el.dataset.set==='sfx')sfx('pick');save()}});
const tabs=list=>`<div class="tabs" role="tablist">${list.map(([k,l])=>`<button role="tab" aria-selected="${PAN.tab===k}" class="${PAN.tab===k?'on':''}" data-a="tab" data-t="${k}">${l}</button>`).join('')}</div>`;
function iconHTML(id){const it=IT[id];return `<span class="e" aria-hidden="true">${it.e}</span>`}
function slotHTML(s,i,act='sel'){if(!s)return `<button class="slot empty" data-a="${act}" data-i="${i}" aria-label="Espaço vazio"></button>`;const it=IT[s.id];
  return `<button class="slot${PAN.sel===i?' sel':''}${S.eq===i&&act==='sel'?' eq':''}" data-a="${act}" data-i="${i}" title="${esc(it.n)}${s.tr?' (gigante)':''}" aria-label="${esc(it.n)}${s.tr?', gigante':''}${s.q>1?' ×'+s.q:''}"><span class="e" aria-hidden="true">${it.e}</span>${s.q>1?`<span class="q">${s.q}</span>`:''}${it.dur?`<span class="d"><i style="width:${Math.max(4,s.d/it.dur*100)}%"></i></span>`:''}${it.col&&it.c!=='mat'?`<span class="dot" style="--c:${it.col}"></span>`:''}${s.tr?'<span class="tro" aria-hidden="true">🏆</span>':''}</button>`}
function matsHTML(m){return Object.entries(m).map(([id,q])=>{const h=invCount(id);return `<span style="white-space:nowrap;color:${h>=q?'inherit':'#c45656'}">${IT[id].e} ${esc(IT[id].n)} ${h}/${q}</span>`}).join(' · ')}
function li(icon,title,sub,right){return `<div class="li"><span class="e" aria-hidden="true">${icon}</span><div class="grow"><b>${title}</b>${sub?`<small>${sub}</small>`:''}</div>${right||''}</div>`}
function pickSlot(title,filter){return new Promise(res=>{openPanel('🎁',title,()=>{let h='<p class="mute">Escolha algo do seu bolso.</p><div class="grid">';
    S.inv.forEach((s,i)=>{h+=s&&filter(s,i)?slotHTML(s,i,'pickg'):`<button class="slot empty" disabled aria-hidden="true">${s?`<span class="e" aria-hidden="true" style="opacity:.3">${IT[s.id].e}</span>`:''}</button>`});return h+'</div>'},{resolve:res,kind:'pick'})})}
const PA={
  tab:d=>{PAN.tab=d.t;PAN.sel=-1;PAN.bl=null;PAN.confirm=null;$('pBody').scrollTop=0},
  pickg:d=>{const r=PAN.resolve;PAN.resolve=null;closePanel();r&&r(+d.i);return false},
  sel:d=>{const i=+d.i;if(PAN.moving!=null){const a=PAN.moving;[S.inv[a],S.inv[i]]=[S.inv[i],S.inv[a]];if(S.eq===a)S.eq=i;else if(S.eq===i)S.eq=a;PAN.moving=null;PAN.sel=i;sfx('place');return}
    PAN.sel=PAN.sel===i?-1:i;if(S.inv[i])sfx('tool')},
  move:d=>{PAN.moving=+d.i;toast('Escolha para onde mover.')},
  invcat:d=>{PAN.invCat=d.c},
  sort:()=>{
    const eqd=S.eq>=0?S.inv[S.eq]:null;
    for(let i=0;i<S.inv.length;i++){
      const a=S.inv[i];if(!a)continue;
      const it=IT[a.id];if(!it||it.s<=1||a.q>=it.s)continue;
      for(let j=i+1;j<S.inv.length;j++){
        const b=S.inv[j];if(!b||b.id!==a.id||!sameMeta(a,b))continue;
        const take=Math.min(it.s-a.q,b.q);
        a.q+=take;b.q-=take;
        if(b.q<=0)S.inv[j]=null;
        if(a.q>=it.s)break;
      }
    }
    const ord=['tool','fish','bug','fossilU','fossil','fruit','flower','seed','sapling','shell','mat','furn','wall','floor'];
    const items=S.inv.filter(Boolean).sort((a,b)=>{const ca=ord.indexOf(IT[a.id].c),cb=ord.indexOf(IT[b.id].c);return (ca<0?99:ca)-(cb<0?99:cb)||IT[a.id].n.localeCompare(IT[b.id].n)});
    S.inv=items.concat(new Array(S.invSize-items.length).fill(null));S.eq=eqd?S.inv.indexOf(eqd):-1;PAN.sel=-1;sfx('place');
  },
  equip:d=>{S.eq=+d.i;cancelCast();closePanel();sfx('tool');return false},
  unequip:()=>{S.eq=-1;cancelCast()},
  plant:d=>{closePanel();plantSlot(+d.i);return false},
  place:d=>{if(placeSlot(+d.i))closePanel();return false},
  apply:d=>{const s=S.inv[+d.i],it=IT[s.id],key=it.c==='wall'?'wall':'floor',old=S.house[key];takeSlot(+d.i,1);S.house[key]=s.id;if(old)addItem(old);sfx('place');toast(`Mudou: ${key==='wall'?'papel de parede':'piso'}!`)},
  eat:d=>{takeSlot(+d.i,1);sfx('eat');toast(pick(acaso,['Hum! Que delícia.','Crocante e doce!','Que energia!']));PAN.sel=-1},
  bait:d=>{closePanel();baitSlot(+d.i);return false},
  med:d=>{if(!S.flags.stung){toast('Você já está bem!');return}takeSlot(+d.i,1);S.flags.stung=0;G.stung=0;sfx('learn');toast('💊 Bem melhor! O inchaço passou.');PAN.sel=-1},
  read:d=>{takeSlot(+d.i,1);PAN.sel=-1;const k=pickRecipe(BOTTLE_RECIPES);if(k)learn(k);else{giveOrDrop('star',1);toast('O bilhete diz "Sonhe alto!" Tinha um pedaço de estrela dentro.')}},
  open:d=>{PAN.sel=-1;openPresent(+d.i)},
  release:d=>{const s=S.inv[+d.i];takeSlot(+d.i,1);PAN.sel=-1;toast(`Tchau, ${IT[s.id].n.toLowerCase()}! Se cuida!`);sfx('pluck')},
  drop:d=>{if(dropSlot(+d.i))PAN.sel=-1},
  // wardrobe
  dress:d=>{if(dressSlot(+d.i))PAN.sel=-1},
  ward:()=>{openWardrobe();return false},
  wearc:d=>{wearCloset(+d.j)},takeoff:d=>{takeOff(d.s)},cout:d=>{closetOut(+d.j)},hang:()=>{hangAll()},rndfit:()=>{randomOutfit()},hair:d=>{S.look.hairStyle=d.j},glass:d=>{S.look.glasses=d.j},hat:d=>{S.look.hat=d.j},eyes:d=>{S.look.eyes=d.j},
  // shop
  order:d=>{orderCat(d.id)},
  buy:d=>{const id=d.id,pr=+d.p;if(d.rc){if(S.coins<pr){toast('Você não tem moedas suficientes.');return}S.coins-=pr;S.dly.shop.bought[d.k]=1;learn(d.rc);sfx('coins');return}
    if(buy(id,pr,d.k)){toast(`Comprado: ${IT[id].n}!`);if(IT[id].c==='cloth')clothTip()}},
  sell1:d=>sellSlot(+d.i,false,+d.m||1),
  sellall:d=>{sellSlot(+d.i,true,+d.m||1);sfx('coins')},
  // fish & bugs: keep one specimen of each species the museum still needs, unless "Sell everything anyway"
  sellcat:d=>{const cats=d.c.split(','),m=+d.m||1,kept={};let n=0,k=0;for(let i=0;i<S.inv.length;i++){const s=S.inv[i];if(!s)continue;const c=IT[s.id].c;if(!cats.includes(c)||sellPrice(s,m)<=0)continue;
      if(!d.all&&(c==='fish'||c==='bug')&&!S.don[c][+s.id.slice(2)]&&!kept[s.id]){kept[s.id]=1;k++;for(let j=s.q-1;j>0;j--){sellSlot(i,false,m);n++}continue}
      sellSlot(i,true,m);n++}
    if(n)sfx('coins');if(k)toast(`Guardei ${k} espécies novas para o museu.`);else if(!n)toast('Não tem nada assim para vender.')},
  sunbuy:()=>{const n=clamp(parseInt($('sunN').value,10)||0,0,99),q=n*10,cost=q*S.sun.base;if(!n)return;if(S.coins<cost){toast('Você não tem moedas suficientes.');return}
    if(!canAdd('sunroot',q,{wk:S.sun.week})){toast('Não cabe tudo isso no seu bolso.');return}
    S.coins-=cost;addItem('sunroot',q,{wk:S.sun.week});S.sun.spent+=cost;S.sun.bought+=q;sfx('coins');toast(`🥔 Você comprou ${q} batatas-do-sol por ${fmt(cost)} moedas. Venda antes do próximo domingo!`)},
  // museum
  donate:d=>{const s=S.inv[+d.i];if(!s)return;const it=IT[s.id],cat=it.c,idx=+s.id.slice(2);S.don[cat][idx]=today();takeSlot(+d.i,1);stat('donated');sfx('learn');musCheck();
    if(s.id===spotlightId()){S.pts+=150;stat('spotlight');toast(`🌟 Destaque da estação: ${it.n}! Mais 150 Pontos da Maré!`,'big');sfx('points')}
    toast(pick(acaso,[`🦉 Uh! Que beleza: ${it.n.toLowerCase()}! Vou expor agora mesmo.`,`🦉 Maravilha! ${it.n}: uma bela novidade no acervo!`,`🦉 Uh, uh! A ciência agradece: ${it.n.toLowerCase()}!`]))},
  donall:()=>{let n=0,spn=0;for(let i=0;i<S.inv.length;i++){const s=S.inv[i];if(!s)continue;const it=IT[s.id];if(['fish','bug','fossil'].includes(it.c)&&!S.don[it.c][+s.id.slice(2)]){S.don[it.c][+s.id.slice(2)]=today();const sp=s.id===spotlightId();takeSlot(i,1);stat('donated');if(sp)spn++;n++}}
    if(n){sfx('learn');toast(`🦉 Uh! Novidades no museu: ${n}!`);musCheck()}
    if(spn){S.pts+=150*spn;for(let k=0;k<spn;k++)stat('spotlight');sfx('points');toast(`🌟 Destaque da estação ×${spn}: +${150*spn} Pontos da Maré!`,'big')}},
  assess:()=>{let n=0;for(let i=0;i<S.inv.length;i++){const s=S.inv[i];if(s&&s.id==='fossilU'){const und=FOSSILS.filter(f=>!S.don.fossil[f.i]&&!S.inv.some(q=>q&&q.id===f.id)),f=und.length&&acaso()<.65?pick(acaso,und):pick(acaso,FOSSILS);S.inv[i]={id:f.id,q:1};S.pedia.fossil[f.i]=1;n++}}
    if(n){sfx('fanfare');toast(`🦉 Fósseis identificados: ${n}!`);pediaChk('fossil')}},
  // hall
  craft:d=>craft(d.k),
  redeem:d=>redeem(d.id),
  upgrade:()=>{if(S.loan>0||S.upgradeDay!=null||S.houseLv>=HOUSE_LV.length-1)return;const nx=HOUSE_LV[S.houseLv+1];S.loan=nx.cost;S.upgradeDay=today();sfx('points');toast(`🏗️ A obra começa hoje à noite! Amanhã fica pronta: ${nx.n.toLowerCase()}.`,'big')},
  pay:d=>{const n=d.all?Math.min(S.loan,S.coins):clamp(parseInt($('payN').value,10)||0,0,Math.min(S.loan,S.coins));if(n<=0)return;S.coins-=n;S.loan-=n;sfx('coins');if(S.loan===0)toast('🎉 Empréstimo pago! Já dá para aumentar a casa de novo.','big')},
  dep:()=>{const n=clamp(parseInt($('bankN').value,10)||0,0,S.coins);if(!n)return;S.coins-=n;S.bank+=n;sfx('coins')},
  wd:()=>{const n=clamp(parseInt($('bankN').value,10)||0,0,S.bank);if(!n)return;S.bank-=n;S.coins+=n;sfx('coins')},
  // storage
  stIn:d=>{const i=+d.i,s=S.inv[i];if(!s)return;if(S.stor.length>=S.storSize){toast('O baú está cheio!');return}const it=IT[s.id];
    const ex=it.s>1&&S.stor.find(q=>q.id===s.id&&sameMeta(q,s)&&q.q<it.s*10);if(ex)ex.q+=s.q;else S.stor.push(Object.assign({},s));S.inv[i]=null;if(S.eq===i)S.eq=-1;sfx('place')},
  stOut:d=>{const s=S.stor[+d.i];if(!s)return;const it=IT[s.id],take=Math.min(s.q,it.s);if(!canAdd(s.id,take,s)){toast('Seu bolso está cheio!');return}
    addItem(s.id,take,s.wk?{wk:s.wk}:s.tr?{tr:1}:s.d!=null?{d:s.d}:null);s.q-=take;if(s.q<=0)S.stor.splice(+d.i,1);sfx('pick')},
  // mail
  take:d=>{const m=S.mail[+d.i];if(!m||!m.gift)return;const g=m.gift,v=m.gv||100,q=m.q||1,r=takeMail(m);if(r<0){toast('Seu bolso está cheio!');return}
    if(g==='bag'){sfx('coins');toast(`💰 +${fmt(v)} moedas`)}else if(r){toast(`Você ganhou: ${IT[g].n.toLowerCase()}${q>1?' ×'+q:''}!`);sfx('pick')}},
  takeall:()=>{let n=0,c=0,full=false;for(const m of S.mail){if(!m.gift)continue;const v=m.gift==='bag'?m.gv||100:0,r=takeMail(m);if(r<0){full=true;break}if(r){n++;c+=v;m.read=1}}
    if(n)sfx(c?'coins':'pick');if(full)toast(`Bolso cheio! Anexos retirados: ${n}${c?` (+${fmt(c)} moedas)`:''}.`);else if(n)toast(`📬 Anexos retirados: ${n}${c?` (+${fmt(c)} moedas)`:''}.`)},
  readm:d=>{PAN.sel=PAN.sel===+d.i?-1:+d.i;const m=S.mail[+d.i];if(m)m.read=1},
  clearm:()=>{S.mail=S.mail.filter(m=>!m.read||m.gift)},
  // phone
  app:d=>{PAN.tab=d.t;PAN.sub=null;$('pBody').scrollTop=0},
  songpv:d=>{if(G.gig&&!G.gig.pv){toast('🎵 A Lia está tocando para você agora. Ouça até o fim!');return}if(startGig(d.id,1))toast(`🎵 Um trecho de "${SONG_BY[d.id][1]}"`)},
  sub:d=>{PAN.sub=d.s},
  pf:d=>{PAN.pf=d.f},
  taskSwap:d=>{if(taskSwap(+d.i)){sfx('pick');toast('🔄 Tarefa nova!')}},
  rm:d=>{S.set.rm=d.v==='auto'?null:d.v==='1';applyCalm()},ts:d=>{S.set.ts=clamp(+d.v|0,0,3);save()},fs:d=>{const v=+d.v;if(FS_STEPS.includes(v)){S.set.fs=v;applyCalm();save()}},
  hemi:d=>{S.hemi=d.h;G.pT=-9;G.vact=null;G.evK=-1;toast(`Hemisfério: ${d.h==='N'?'Norte':'Sul'}.`)},
  tt:()=>{const v=$('ttIn').value;if(!v)return;const t=new Date(v).getTime();if(isNaN(t))return;timeTravel(t-Date.now())},
  ttReset:()=>timeTravel(0),
  photo:()=>{closePanel();G.photo=true;document.body.classList.add('photo');$('hud').hidden=true;$('toque').hidden=true;toast(`📷 Modo foto: ${ctl('any')} para voltar.`);setTimeout(()=>{const t=$('toasts');if(t)t.innerHTML=''},1800);return false},
  exp:()=>exportSave(),
  savenow:()=>{save();if(G.saveOk)toast('💾 Salvo!')},
  imp:()=>$('fileIn').click(),
  reset:()=>{if(PAN.confirm!=='reset'){PAN.confirm='reset';return}try{localStorage.removeItem(SAVE_KEY);localStorage.removeItem(BAK_KEY)}catch(e){}closePanel();S=null;ativo=false;AVISA.recomecar();return false},
};
function timeTravel(off){S.timeOff=Math.round(off);const before=S.lastDay;processDays();if(dayIdx()!==before)toast('⏳ O tempo mudou, e a ilha também.');G.vact=null;G.pT=-9;G.evK=-1;fishes.length=bugs.length=balloons.length=0;for(const d of drifts)d.on=false;for(const f of flies)f.on=false;uiDirty()}
function exportSave(){save();try{const blob=new Blob([serialize()],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${S.island.replace(/[^\w-]+/g,'_')}-save.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('💾 Cópia guardada.')}catch(e){toast('Não deu para guardar a cópia neste navegador.')}}

/* ---------- panel renderers ---------- */
function renderInv(){
  PAN.invCat=PAN.invCat||'all';
  const filterCat=PAN.invCat;
  const cats=[['all','Tudo'],['tool','Ferramentas'],['critter','Bichos'],['mat','Materiais'],['furn','Móvel'],['cloth','Roupas']];
  let h=`<div class="row" style="justify-content:space-between;margin-bottom:8px"><span><span class="e" aria-hidden="true">🎐</span> <b>${fmt(S.coins)}</b> moedas</span><span class="mute">${S.inv.filter(Boolean).length}/${S.invSize}</span><button class="btn alt" data-a="sort">Arrumar</button></div>`;
  h+=`<div class="inv-chips" style="display:flex;gap:4px;margin-bottom:8px;flex-wrap:wrap">`+cats.map(([k,l])=>`<button class="btn alt${filterCat===k?' on':''}" data-a="invcat" data-c="${k}" style="font-size:11px;padding:3px 8px">${l}</button>`).join('')+`</div>`;
  if(PAN.moving!=null)h+='<p class="mute">Escolha para onde mover.</p>';
  h+='<div class="grid">';
  S.inv.forEach((s,i)=>{
    if(!s){h+=slotHTML(s,i);return}
    const c=IT[s.id].c;
    const match=filterCat==='all'||(filterCat==='tool'&&c==='tool')||(filterCat==='critter'&&(c==='fish'||c==='bug'))||(filterCat==='mat'&&(c==='mat'||c==='shell'||c==='fruit'||c==='flower'||c==='seed'))||(filterCat==='furn'&&(c==='furn'||c==='wall'||c==='floor'))||(filterCat==='cloth'&&c==='cloth');
    if(!match){
      h+=`<button class="slot empty" data-a="sel" data-i="${i}" style="opacity:.25"><span class="e" aria-hidden="true">${IT[s.id].e}</span></button>`;
    }else{
      h+=slotHTML(s,i);
    }
  });
  h+='</div>';
  const i=PAN.sel,s=S.inv[i];if(i<0||!s)return h+'<p class="mute" style="margin-top:12px">Toque em um item para usar. As teclas de 1 a 8 pegam as ferramentas, e B sobe na bicicleta.</p>';
  const it=IT[s.id],acts=[],inH=G.scene==='house',out=!inHouse();
  if(it.c==='tool')acts.push(S.eq===i?['unequip','Guardar']:['equip','Usar']);
  if(it.c==='cloth')acts.push(['dress','Vestir']);
  if(['fruit','flower','seed','sapling'].includes(it.c)&&out)acts.push(['plant','Plantar']);
  if(it.c==='fruit'||s.id==='choco')acts.push(['eat','Comer']);
  if((inH&&['furn','fish','bug','fossil','flower','shell','fruit','mat','sapling'].includes(it.c))||(out&&W===ISLE&&it.c==='furn'))acts.push(['place','Colocar']);
  if(inH&&(it.c==='wall'||it.c==='floor'))acts.push(['apply','Aplicar']);
  if(it.c==='bait'&&out)acts.push(['bait','Jogar na água']);
  if(it.c==='med')acts.push(['med','Tomar']);if(it.c==='bottle')acts.push(['read','Ler o bilhete']);if(it.c==='present')acts.push(['open','Abrir']);
  if((it.c==='fish'||it.c==='bug')&&out)acts.push(['release','Soltar']);
  acts.push(['move','Mover']);if(out)acts.push(['drop','Largar']);
  const price=s.id==='sunroot'?(sunPriceNow()?`O Bento paga ${sunPriceNow()} por cada uma agora`:'O Bento compra de segunda a sábado'):it.p?`Vale ${fmt(sellPrice(s))} moedas`:'';
  return h+`<div class="ctx"><b><span class="e" aria-hidden="true">${it.e}</span> ${esc(it.n)}${s.q>1?' ×'+s.q:''}${s.tr?' <span aria-hidden="true">🏆</span>':''} <span class="mute">· ${CAT_NAME[it.c]||'Item'}</span></b>
    <span class="mute" style="width:100%">${[it.desc,price,it.dur?`Durabilidade ${s.d}/${it.dur}`:'',s.gold?'Um presente dourado!':'',s.tr?'Gigante! Vale 1,5 vez mais':''].filter(Boolean).map(esc).join(' · ')}</span>
    ${acts.map(([a,l])=>`<button class="btn${['drop','release','move'].includes(a)?' alt':''}" data-a="${a}" data-i="${i}">${l}</button>`).join('')}</div>`;
}
function openInv(){if(PAN.open&&PAN.kind==='inv'){closePanel();return}if(PAN.open||DLG.on||G.busy)return;openPanel('🎒','Bolso',renderInv,{kind:'inv'})}
const SHOP_TOOLS=[['t_net0',400],['t_rod0',400],['t_sho0',800],['t_axe0',800],['t_can0',500],['t_sli',900]];
function buyBtn(id,price,key,extra=''){const sold=key&&S.dly.shop.bought[key];return `<button class="btn" data-a="buy" data-id="${id}" data-p="${price}"${key?` data-k="${key}"`:''}${extra} ${sold||S.coins<price?'disabled':''}>${sold?'Esgotado':`🎐 ${fmt(price)}`}</button>`}
function renderShop(){
  let h=tabs([['buy','Comprar'],['cloth','🦔 Roupas da Nina'],['sell','Vender'],['sun','Batatas-do-sol'],['cat','📒 Catálogo']]);const sh=S.dly.shop;
  if(PAN.tab==='buy'){
    h+='<h3>Móveis de hoje</h3><div class="list">';for(const id of sh.furn)h+=li(IT[id].e,esc(IT[id].n),'Móvel',buyBtn(id,IT[id].buy,id));
    h+=li('🧱',esc(IT[sh.wall].n),'Papel de parede',buyBtn(sh.wall,IT[sh.wall].buy,sh.wall))+li('🟫',esc(IT[sh.floor].n),'Piso',buyBtn(sh.floor,IT[sh.floor].buy,sh.floor))+'</div>';
    if(sh.recipe){const R=RECIPES[sh.recipe],known=S.recipes.includes(sh.recipe);h+='<h3>Receita do dia</h3><div class="list">'+li('📜',`Receita: ${esc(IT[R.out].n)}`,matsHTML(R.m),known?'<span class="mute">Já sei</span>':buyBtn('',2400,'rc',` data-rc="${sh.recipe}"`))+'</div>'}
    h+='<h3>Ferramentas</h3><div class="list">';for(const [id,p] of SHOP_TOOLS)h+=li(IT[id].e,esc(IT[id].n),`${IT[id].dur} usos`,buyBtn(id,p));h+='</div>';
    h+='<h3>Jardim</h3><div class="list">';for(const id of sh.seeds)h+=li(`🌾<span class="dot" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${IT[id].col};margin-left:-6px"></span>`,esc(IT[id].n),'Planta uma flor',buyBtn(id,240));
    h+=li('🌱','Muda de árvore','Vira uma árvore de madeira em 4 dias',buyBtn('sapling',640))+'</div>';
    h+='<h3>Utilidades</h3><div class="list">'+li('💊','Remédio','Alivia picada de vespa',buyBtn('med',400));if(effMonth()===10||clk().mo===10)h+=li('🍬','Doce','Para a Noite do Susto',buyBtn('candy',120));h+='</div>';
  }else if(PAN.tab==='cloth'){h+=`<p>🦔 <b>Nina</b>: "${esc(pick(rngFor(S.seed,'wren',today()),WREN_LINES))}"</p><div class="list">`;
    for(const id of rack()){const it=IT[id];h+=li(`${it.e}<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${it.col};margin-left:-6px"></span>`,esc(it.n),`${SLOT_NAME[it.slot]}${it.ms?' · da estação':''} · ${clothOwned(id)?'você já tem':'nova!'}`,buyBtn(id,it.buy,id))}
    h+='</div><p class="mute">Tem roupa nova toda manhã, às 5h. No bolso, toque em uma roupa e escolha Vestir. O guarda-roupa fica no baú de casa.</p>'}
  else if(PAN.tab==='sell'){h+=renderSellList(1)}
  else if(PAN.tab==='cat')h+=renderCatShop();
  else{const p=sunPriceNow(),c=clk();h+=`<p>${p?`O Bento paga <b>${p}</b> moedas por batata-do-sol, nesta ${c.h>=12?'tarde':'manhã'}.`:'Hoje não tem venda de batata-do-sol. A Rosinha vende na praça, no domingo de manhã.'}</p>`+sunChart()}
  return h;
}
// Catalog tab: re-order anything cataloged and orderable; arrives in tomorrow's mail
function renderCatShop(){const n=S.dly.ord||0,left=CAT_MAXORD-n;let h=`<p>Peça o que quiser do seu catálogo e receba <b>amanhã pelo correio</b>. Pedidos de hoje: <b>${n}/${CAT_MAXORD}</b>${S.orders.length?` · a caminho: ${S.orders.map(id=>IT[id]?IT[id].e:'').join('')}`:''}</p>`,any=0;
  for(const [c,t] of [['furn','Móvel'],['wall','Papel de parede'],['floor','Piso'],['cloth','Roupa']]){const L=catList(c).filter(id=>S.cat[id]&&isOrderable(id));if(!L.length)continue;any=1;
    h+=`<h3>${t}</h3><div class="list">`+L.map(id=>{const p=catPrice(id);return li(IT[id].e,esc(IT[id].n),c==='furn'?'Móvel':t,`<button class="btn" data-a="order" data-id="${id}" ${left<=0||S.coins<p?'disabled':''}>🎐 ${fmt(p)}</button>`)}).join('')+'</div>'}
  return h+(any?'':'<p class="mute">Nada para pedir ainda. Móveis, papéis de parede, pisos e roupas que você tiver entram no catálogo (veja no celular).</p>')}
function orderCat(id){if(!S.cat[id]||!isOrderable(id)){toast('Isso não dá para pedir pelo catálogo.');return false}
  if((S.dly.ord||0)>=CAT_MAXORD){toast(`O Bento aceita ${CAT_MAXORD} pedidos por dia. Tente amanhã!`);return false}
  const p=catPrice(id);if(S.coins<p){toast('Você não tem moedas suficientes.');return false}
  S.coins-=p;S.dly.ord=(S.dly.ord||0)+1;S.orders.push(id);sfx('coins');toast(`📦 Pedido feito: ${IT[id].n.toLowerCase()}. Chega amanhã pelo correio!`);uiDirty();return true}
function renderSellList(mult){
  const sh=S.dly.shop,hot=IT[sh.hot];let h=mult<1?'<p class="mute">A caixa de vendas paga 80%. Batatas-do-sol só vendem no balcão.</p>':'';
  h+=`<div class="li" style="background:#fff0c8"><span class="e" aria-hidden="true">🔥</span><div class="grow"><b>Item do dia: ${esc(hot.n)}</b><small>Hoje vale o dobro. Faça em uma bancada!</small></div></div>`;
  h+=`<div class="row" style="margin:10px 0"><button class="btn alt" data-a="sellcat" data-c="fish,bug" data-m="${mult}" title="Guarda um de cada espécie que falta no museu">Vender peixes e insetos</button><button class="btn alt" data-a="sellcat" data-c="fish,bug" data-all="1" data-m="${mult}">Vender tudo mesmo assim</button><button class="btn alt" data-a="sellcat" data-c="shell,junk,fruit" data-m="${mult}">Vender conchas, frutas e lixo</button></div><div class="list">`;
  let any=false;S.inv.forEach((s,i)=>{if(!s)return;const it=IT[s.id],p=sellPrice(s,mult);if(it.c==='tool'&&!p)return;any=true;
    h+=li(it.e,`${esc(it.n)}${s.q>1?' ×'+s.q:''}`,p?`🎐 ${fmt(p)} cada${s.id===sh.hot?' 🔥':''}`:(s.id==='sunroot'?'Venda no balcão, de segunda a sábado':'Não dá para vender'),p?`<div class="row"><button class="btn" data-a="sell1" data-i="${i}" data-m="${mult}">Vender 1</button>${s.q>1?`<button class="btn alt" data-a="sellall" data-i="${i}" data-m="${mult}">Tudo</button>`:''}</div>`:'')});
  return h+(any?'':'<p class="mute">Seu bolso está vazio.</p>')+'</div>';
}
function sunChart(){const s=S.sun;if(!s)return '';const c=clk(),cur=c.dow>0?(c.dow-1)*2+(c.h>=12?1:0):-1,max=Math.max(s.base*1.5,...Object.values(s.seen));
  let h=`<p class="mute">Preço de compra desta semana: <b>${s.base}</b>. Você comprou ${s.bought} por ${fmt(s.spent)} moedas. Preços que você já viu na loja do Bento:</p><div class="chart" style="margin-bottom:24px">`;
  for(let i=0;i<12;i++){const v=s.seen[i];h+=`<div class="${v?'':'na'}${i===cur?' now':''}" style="height:${v?Math.max(4,v/max*100):3}%"><em>${v||''}</em><span>${['S','T','Q','Q','S','S'][i>>1]}${i%2?' tarde':' manhã'}</span></div>`}
  return h+'</div><p class="mute">Dica: passe na loja do Bento de manhã e de tarde para anotar os preços. Às vezes chega a 6 vezes o preço de compra!</p>'}
function renderSunBuy(){const s=S.sun,max=Math.max(0,Math.floor(S.coins/(s.base*10)));
  return `<p>Preço da Rosinha neste domingo: <b>${s.base}</b> moedas por batata-do-sol (pacote de 10 = ${fmt(s.base*10)} moedas).</p><div class="row"><label>Pacotes <input type="number" id="sunN" min="1" max="99" value="${Math.min(1,max)}" style="width:90px"></label><button class="btn" data-a="sunbuy" ${max?'':'disabled'}>Comprar</button><span class="mute">Você pode comprar ${max}.</span></div>`+sunChart()}
function renderMuseum(){
  const dn=c=>musProg(c).left?'':' ✔';let h=tabs([['donate','Doar'],['assess','Identificar fósseis'],['fish','Sala dos peixes'+dn('fish')],['bug','Sala dos insetos'+dn('bug')],['fossil','Sala dos fósseis'+dn('fossil')]]);
  if(PAN.tab==='donate'){const list=S.inv.map((s,i)=>[s,i]).filter(([s])=>s&&['fish','bug','fossil'].includes(IT[s.id].c)&&!S.don[IT[s.id].c][+s.id.slice(2)]);const sp=IT[spotlightId()];
    h+=`<p class="mute">🌟 Destaque da estação: doe <b>${esc(sp.n)}</b> ${sp.e} e ganhe mais 150 Pontos da Maré!</p>`;
    h+=list.length?`<div class="row" style="margin-bottom:10px"><button class="btn" data-a="donall">Doar tudo o que é novo</button></div><div class="list">${list.map(([s,i])=>li(IT[s.id].e,esc(IT[s.id].n),'Ainda não está na coleção',`<button class="btn" data-a="donate" data-i="${i}">Doar</button>`)).join('')}</div>`:'<p class="mute">Nada novo para doar. Uh! Traga bichos e fósseis identificados que o museu ainda não tem.</p>'}
  else if(PAN.tab==='assess'){const n=invCount('fossilU');h+=n?`<p>Fósseis para identificar: <b>${n}</b>.</p><button class="btn" data-a="assess">Identificar todos</button>`:'<p class="mute">Desenterre as rachaduras em forma de estrela pela ilha e traga os fósseis aqui para identificar.</p>'}
  else{const cat=PAN.tab,L=cat==='fish'?FISH:cat==='bug'?BUGS:FOSSILS,n=L.filter(x=>S.don[cat][x.i]).length;
    h+=`<p><b>${n}/${L.length}</b> doados${n===L.length?' · ✔ Sala completa!':''}</p><div class="bar tk"><i style="width:${n/L.length*100}%"></i>${MUS_T.map(t=>`<b class="tick${n*100>=t*L.length?' on':''}" style="left:calc(${t}% - ${t===100?2:1}px)"></b>`).join('')}</div>
      <p class="mute">Prêmios: ${MUS_T.map((t,i)=>`${S.musRw[cat]>i?'✔':'○'} ${t}% ${MUS_RW[i]}`).join(' · ')}</p><div class="ped" style="margin-top:12px">${L.map(x=>`<div class="${S.don[cat][x.i]?'':'no'}" title="${S.don[cat][x.i]?esc(x.n):'???'}">${x.e}</div>`).join('')}</div>`}
  return h;
}
function renderCraft(){const fn=forageNow(),L=S.recipes.map(k=>RECIPES[k]).filter(Boolean).sort((a,b)=>(canCraft(b)-canCraft(a))||IT[a.out].n.localeCompare(IT[b.out].n));
  return `<p class="mute">${L.length} receitas. Ache outras em garrafas, balões, com os vizinhos e na loja do Bento.</p><div class="list">${L.map(R=>li(IT[R.out].e,`${esc(IT[R.out].n)}${R.out===S.dly.shop.hot?' 🔥':''}${R.ss&&fn&&fn.id===R.ss?` <span class="ssb" title="Da estação" aria-label="da estação">${fn.b}</span>`:''}`,matsHTML(R.m),`<button class="btn" data-a="craft" data-k="${R.id}" ${canCraft(R)?'':'disabled'}>Fazer</button>`)).join('')}</div>`}
function openCraft(){openPanel('🛠️','Bancada',renderCraft,{kind:'craft'})}
function renderHall(){
  let h=tabs([['craft','Bancada'],['pts','Pontos da Maré'],['home','Empréstimo'],['bank','Banco'],['bloom','Nota da ilha']]);
  if(PAN.tab==='craft')return h+renderCraft();
  if(PAN.tab==='bloom'){const b=PAN.bl||(PAN.bl=updBloom()),st=S.bloom.stars,lo=BLOOM_STARS[st],nx=BLOOM_STARS[st+1],tips=b.parts.filter(p=>p[2]).sort((a,c)=>a[1]-c[1]).slice(0,2).map(p=>p[2]);
    h+=`<p style="font-size:26px;margin:4px 0;color:#a86f00" role="img" aria-label="${st} de 5 estrelas">${'★'.repeat(st)}${'☆'.repeat(5-st)}</p><p><b>${esc(S.island)}</b> · Pontos da ilha ${fmt(b.score)}</p>`;
    h+=nx!=null?`<div class="bar"><i style="width:${Math.min(100,(b.score-lo)/(nx-lo)*100)}%"></i></div><p class="mute">Faltam ${fmt(nx-b.score)} pontos para ${st+1}★. Cada estrela nova traz um presente pelo correio.</p>`:'<p class="mute">Uma ilha perfeita, com 5★!</p>';
    h+=`<p class="advice"><b>Conselho da Zélia:</b> ${tips.length?esc(tips.join(' e ').replace(/^./,x=>x.toUpperCase()))+'.':'Está tudo perfeito. Continue assim!'}</p><div class="list">`;
    for(const [l,v,t] of b.parts)h+=li(v<0?'🥀':'🌸',esc(l),t?esc(t[0].toUpperCase()+t.slice(1)):'Está ótimo!',`<b>${v>0?'+':''}${fmt(v)}</b>`);return h+'</div>'}
  if(PAN.tab==='pts'){h+=`<p>Você tem <b>🌊 ${fmt(S.pts)}</b> Pontos da Maré. Ganhe mais com as tarefas do dia e as metas, no celular.</p><div class="list">`;
    for(const R of REDEEM){if(R.once&&R.need&&!R.need(S))continue;h+=li(R.e,esc(R.n),esc(R.d),`<button class="btn" data-a="redeem" data-id="${R.id}" ${S.pts>=R.pts?'':'disabled'}>🌊 ${fmt(R.pts)}</button>`)}return h+'</div>'}
  if(PAN.tab==='home'){const L=HOUSE_LV[S.houseLv],nx=HOUSE_LV[S.houseLv+1];
    h+=li('🏠',`${L.n} (${L.w}×${L.h})`,`Nota da casa: ${fmt(homeScore())}`,'');
    if(S.loan>0)h+=`<p>Falta pagar: <b>🎐 ${fmt(S.loan)}</b>. Sem juros e sem prazo.</p><div class="row"><input type="number" id="payN" min="1" value="${Math.min(S.loan,S.coins)}" style="width:130px"><button class="btn" data-a="pay">Pagar</button><button class="btn alt" data-a="pay" data-all="1">Pagar o que der</button></div>`;
    if(S.upgradeDay!=null)h+='<p class="mute">🏗️ A obra está em andamento. Sua casa nova fica pronta amanhã!</p>';
    else if(nx&&S.loan===0)h+=`<p>Aumentar para <b>${nx.n.toLowerCase()}</b> (${nx.w}×${nx.h})? Fica pronta de um dia para o outro, e você paga as ${fmt(nx.cost)} moedas quando quiser.</p><button class="btn" data-a="upgrade">Aumentar minha casa</button>`;
    else if(!nx)h+='<p class="mute">Sua casa já é a maior de todas. Que beleza!</p>';else h+='<p class="mute">Termine de pagar para aumentar a casa de novo.</p>';
    return h}
  return h+`<p>Carteira: <b>🎐 ${fmt(S.coins)}</b> · Poupança: <b>🏦 ${fmt(S.bank)}</b></p><p class="mute">A poupança rende 0,5% no dia 1º de cada mês.</p><div class="row"><input type="number" id="bankN" min="1" value="1000" style="width:130px"><button class="btn" data-a="dep">Guardar</button><button class="btn alt" data-a="wd">Retirar</button></div>`;
}
function renderStorage(){let h=`<div class="row" style="margin-bottom:8px"><button class="btn" data-a="ward"><span aria-hidden="true">🪞</span> Guarda-roupa e espelho</button></div><p class="mute">Toque em um item do bolso para guardar ou em um do baú para pegar. No baú: ${S.stor.length}/${S.storSize}</p><h3>Bolso</h3><div class="grid">`;
  S.inv.forEach((s,i)=>h+=s?slotHTML(s,i,'stIn'):'<div class="slot empty"></div>');h+='</div><h3>Baú</h3><div class="grid">';
  S.stor.forEach((s,i)=>{const it=IT[s.id];h+=`<button class="slot" data-a="stOut" data-i="${i}" title="${esc(it.n)}" aria-label="${esc(it.n)}${s.tr?', gigante':''}"><span class="e" aria-hidden="true">${it.e}</span>${s.q>1?`<span class="q">${s.q}</span>`:''}${it.col&&it.c!=='mat'?`<span class="dot" style="--c:${it.col}"></span>`:''}${s.tr?'<span class="tro" aria-hidden="true">🏆</span>':''}</button>`});
  return h+(S.stor.length?'':'<p class="mute">Vazio.</p>')+'</div>'}
function openStorage(){openPanel('📦','Baú',renderStorage,{kind:'stor'})}
// Wardrobe: closet (S.closet ids) + worn items (S.wear); every move keeps the pockets+closet+wear total unchanged
function renderWardrobe(){PAN.after=drawMirror;const w=S.wear;let h=`<div class="row ward-top" style="align-items:flex-start;gap:12px"><canvas id="mirror" width="96" height="128" role="img" aria-label="Espelho do guarda-roupa" title="Toque para girar"></canvas><div class="grow"><p class="ward-count">👗 Roupas: ${S.closet.length}/${CLOSET_MAX}</p><div class="row"><button class="btn" data-a="rndfit" ${S.closet.length?'':'disabled'}><span aria-hidden="true">🎲</span> Sortear roupa</button><button class="btn alt" data-a="hang" ${S.inv.some(x=>x&&IT[x.id].c==='cloth')?'':'disabled'}>Pendurar roupas do bolso</button></div></div></div><h3 class="ward-h">Cabelo</h3><div class="row ward-hair">${HAIRSTYLES.map(([id,n])=>`<button class="btn${(S.look.hairStyle||'swept')===id?'':' alt'}" data-a="hair" data-j="${id}">${n}</button>`).join('')}</div><h3 class="ward-h">Óculos</h3><div class="row ward-hair">${[['none','🚫 Nenhum'],...GLASSES].map(([id,n])=>`<button class="btn${(S.look.glasses||'round')===id?'':' alt'}" data-a="glass" data-j="${id}">${n}</button>`).join('')}</div><h3 class="ward-h">Chapéus</h3><div class="row ward-hair">${[['none','🚫 Sem chapéu'],...HATS].map(([id,n])=>`<button class="btn${(S.look.hat||'none')===id?'':' alt'}" data-a="hat" data-j="${id}">${n}</button>`).join('')}</div><h3 class="ward-h">Olhos</h3><div class="row ward-hair">${EYES.map(([id,n])=>`<button class="btn${(S.look.eyes||'brown')===id?'':' alt'}" data-a="eyes" data-j="${id}">${n}</button>`).join('')}</div><h3 class="ward-h">Vestindo</h3><div class="list ward-list ward-worn">`;
  for(const sl of WEAR_SLOTS){const id=w[sl],it=id&&IT[id];h+=li(it?it.e:'▫️',SLOT_NAME[sl],it?esc(it.n):'Nada',it?`<button class="btn alt" data-a="takeoff" data-s="${sl}" aria-label="Tirar ${esc(it.n)}">Tirar</button>`:'')}
  h+='</div>';for(const sl of WEAR_SLOTS){const L=[];S.closet.forEach((id,j)=>{if(IT[id].slot===sl)L.push(j)});if(!L.length)continue;
    h+=`<h3 class="ward-h">${SLOT_NAME[sl]} (${L.length})</h3><div class="list ward-list">`+L.map(j=>{const it=IT[S.closet[j]];return li(it.e,esc(it.n),'',`<button class="btn" data-a="wearc" data-j="${j}" aria-label="Vestir ${esc(it.n)}">Vestir</button><button class="btn alt" data-a="cout" data-j="${j}" aria-label="Pôr no bolso: ${esc(it.n)}" title="Pôr no bolso"><span aria-hidden="true">🎒</span></button>`)}).join('')+'</div>'}
  return h+(S.closet.length?'':'<p class="ward-empty">Seu guarda-roupa está vazio. Compre roupas da Nina, na loja do Bento, e pendure aqui.</p>')}
function drawMirror(){const c=$('mirror');if(!c)return;const g=c.getContext('2d');
  const DIRS=[[0,1],[1,0],[0,-1],[-1,0]],d=DIRS[G.mirrorDir=(G.mirrorDir||0)%4];
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(2,0,0,2,0,0);
  drawPerson(g,24,58,S.look,d[0],d[1],0,false,{wk:wearK()});
  if(!c._rot){c._rot=1;c.style.cursor='pointer';c.onclick=()=>{G.mirrorDir=(G.mirrorDir+1)%4;drawMirror()}}}
function openWardrobe(){openPanel('🪞','Guarda-roupa',renderWardrobe,{kind:'ward'})}
const clothOwned=id=>S.closet.includes(id)||WEAR_SLOTS.some(k=>S.wear[k]===id)||S.inv.some(x=>x&&x.id===id);
function clothTip(){if(!S.flags.clothTip){S.flags.clothTip=1;toast('👗 Dica: no bolso, toque em uma roupa e escolha Vestir. O guarda-roupa fica no baú de casa.')}}
function dressSlot(i){const s=S.inv[i],it=s&&IT[s.id];if(!it||it.c!=='cloth')return false;const sl=it.slot,old=S.wear[sl];
  takeSlot(i,1);S.wear[sl]=s.id;if(old){if(S.closet.length<CLOSET_MAX)S.closet.push(old);else giveOrDrop(old)}
  stat('dressed');sfx('pick');toast(`👗 Vestindo: ${it.n}${old?`. Foi para o guarda-roupa: ${IT[old].n.toLowerCase()}.`:'!'}`);uiDirty();return true}
function wearCloset(j){const id=S.closet[j];if(!id||!IT[id])return false;const sl=IT[id].slot,old=S.wear[sl];S.closet.splice(j,1);S.wear[sl]=id;if(old)S.closet.push(old);stat('dressed');sfx('pick');uiDirty();return true}
function takeOff(sl){const id=S.wear&&S.wear[sl];if(!id)return false;if(S.closet.length<CLOSET_MAX)S.closet.push(id);else if(canAdd(id))addItem(id);else{toast('Seu guarda-roupa e seu bolso estão cheios!');return false}
  S.wear[sl]=null;sfx('tool');uiDirty();return true}
function closetOut(j){const id=S.closet[j];if(!id)return false;if(!canAdd(id)){toast('Seu bolso está cheio!');return false}S.closet.splice(j,1);addItem(id);sfx('pick');return true}
function hangAll(){let n=0;for(let i=0;i<S.inv.length&&S.closet.length<CLOSET_MAX;i++){const s=S.inv[i];if(s&&IT[s.id].c==='cloth'){S.closet.push(s.id);takeSlot(i,1);n++;i--}}
  if(n)toast(`Roupas penduradas: ${n}.`);else if(S.closet.length>=CLOSET_MAX)toast('Seu guarda-roupa está cheio!');return n}
function randomOutfit(){let n=0;for(const sl of WEAR_SLOTS){const L=[];S.closet.forEach((id,j)=>{if(IT[id].slot===sl)L.push(j)});if(!L.length)continue;
    if(S.wear[sl]&&acaso()<1/(L.length+1))continue;wearCloset(L[Math.floor(acaso()*L.length)]);n++}
  toast(n?'🎲 Visual novo!':'Nada novo para provar.');return n}
const WREN_LINES=['Costurei hoje cedo! Prove alguma coisa, meu bem.','Toda estação merece um visual novo, não acha?','Costurei estas à luz de lanterna. Não são lindas?','O pessoal desta ilha tem tão bom gosto. Vamos continuar assim!','Vista-se para o tempo. Ou por diversão. Mais por diversão!'];
const CL_LINE={cranky:'Hunf. Até que ficou bem em você, {name}: {it}.',snooty:'Meu bem, que visual: {it}! Enfim alguém com bom gosto, {cp}.',peppy:'AI, {name}! {it}! Que coisa mais FOFA! Amei, {cp}!',
  jock:'Gostei, {name}: {it}! Pronto para correr cedinho, {cp}!',lazy:'Hum, {it}, que conforto, {name}. Dá até sono, {cp}.',smug:'Uma escolha refinada, {name}: {it}. Aprovado, {cp}.',
  sisterly:'E aí, {name}! {it}, que estilo, {cp}.',normal:'Que lindo, {name}: {it}! Combina com você, {cp}.'};
function clothMatch(pp){const tags=(CL_STYLE[pp]||'').split(' ');for(const sl of WEAR_SLOTS){const id=S.wear[sl];if(id&&IT[id]&&tags.includes(IT[id].shape))return id}return null}
// one attachment from a letter: chime bags pay out, items need pocket room. 1 = taken, -1 = pockets full, 0 = nothing
function takeMail(m){if(!m||!m.gift)return 0;if(!IT[m.gift]){m.gift=null;return 0}
  if(m.gift==='bag'){earn(m.gv||100,1);m.gift=null;return 1}const q=m.q||1;if(!canAdd(m.gift,q,m.gx))return -1;addItem(m.gift,q,m.gx);m.gift=null;return 1}
const unreadMail=()=>{let n=0;for(const m of S.mail)if(!m.read)n++;return n};
function renderMail(){if(!S.mail.length)return '<p class="mute">Nenhuma carta agora.</p>';const ng=S.mail.filter(m=>m.gift).length;
  let h=`<div class="row" style="margin-bottom:10px">${ng>1?`<button class="btn" data-a="takeall">Pegar todos os anexos (${ng})</button>`:''}<button class="btn alt" data-a="clearm">Jogar fora as cartas lidas</button></div><div class="list">`;
  S.mail.forEach((m,i)=>{h+=`<div class="li" style="flex-wrap:wrap;cursor:pointer" data-a="readm" data-i="${i}"><span class="e" aria-hidden="true">${m.read?'📭':'✉️'}</span><div class="grow"><b>De: ${esc(m.from)}</b><small>${m.gift?`Anexo: ${esc(IT[m.gift].n)}${m.q>1?' ×'+m.q:''}`:'Sem anexo'}</small></div>${m.gift?`<button class="btn" data-a="take" data-i="${i}">Pegar <span aria-hidden="true">${IT[m.gift].e}</span></button>`:''}
    ${PAN.sel===i?`<p style="width:100%;margin:8px 4px 2px;font-weight:600;user-select:text">${esc(m.text)}</p>`:''}</div>`});
  return h+'</div>'}
function openMail(){openPanel('📬','Caixa de correio',renderMail,{kind:'mail'})}
// Board forecast: tomorrow's midday weather + next meteor night within 7 days (deterministic per island seed)
const WXE={sunny:'☀️',cloudy:'☁️',rain:'🌧️',snow:'🌨️'},WXN={sunny:'Sol',cloudy:'Nublado',rain:'Chuva',snow:'Neve'};
function nextMeteor(){const d0=dayIdx();for(let k=1;k<=7;k++){const d=d0+k;if(rngFor(S.seed,'meteor',d)()<.16&&weather(d,21)==='sunny')return k}return 0}
function forecastLis(){const t=weather(dayIdx()+1,12),k=nextMeteor(),lis=[li(WXE[t]||'🌤️',`Amanhã: ${WXN[t]||t}`,'','')];
  if(k){const wd=new Date(nowMs()+k*864e5);lis.push(li('🔭','Próxima noite de estrelas',DOWS[wd.getDay()],'Faça pedidos depois das 19h'))}
  else lis.push(li('🔭','Próxima noite de estrelas','Nenhuma prevista para esta semana',''));
  return lis.join('')}
function openBoard(){openPanel('📌','Mural',()=>{const c=clk(),ev=events(),bd=S.vill.map(v=>VPOOL[v.p]).filter(P=>P.bd[0]===c.mo).sort((a,b)=>a.bd[1]-b.bd[1]);
  return `<p><b>${DOWS[c.dow]}, ${c.dd} de ${MONTHS[c.mo-1]}</b> · ${esc(S.island)} · ${ESTACAO_N[season()]}</p>
    <h3>Hoje</h3><div class="list">${(ev.length?ev:['Um dia tranquilo na ilha.']).map(e=>li('📣',esc(e),'','')).join('')}${li('🌸',`Nota da ilha: ${S.bloom.stars}★`,'Pergunte à Zélia, na Prefeitura, como aumentar','')}</div>
    <h3>Previsão</h3><div class="list">${forecastLis()}</div>
    <h3>Aniversários do mês</h3><div class="list">${bd.length?bd.map(P=>li(P.e,esc(P.n),`${P.bd[1]} de ${MONTHS[c.mo-1]}`,'')).join(''):'<p class="mute">Nenhum aniversário neste mês.</p>'}</div>
    <h3>Aviso</h3><p>${esc(tipText(pick(rngFor(S.seed,'tip',today()),TIPS)))}</p>`},{kind:'board'})}

/* ---------- ShellPhone ---------- */
// Neighbors app: heart tiers and friendship gifts in the order they unlock [friendship, flag on the villager, name, how to get it once reached]
const HEART_T=[8,25,60,100,150],FR_GIFTS=[[45,'rcp','receita secreta','converse para ganhar!'],[60,'fav','lembrança preferida','visite a casa!'],[100,'photo','foto na moldura','converse para ganhar!']];
const APPS=[['tasks','🌊','Pontos da Maré','#d6ecfa'],['pedia','📖','Bichopédia','#d8f1e0'],['diy','📜','Receitas','#fbe0c8'],['map','🗺️','Mapa','#e8f3d0'],
  ['sun','🥔','Batatas-do-sol','#f6e3c4'],['neigh','🏡','Vizinhos','#fbe0e6'],['cal','📅','Calendário','#e8e0f8'],['cam','📷','Câmera','#e2e8ef'],['cat','📒','Catálogo','#efe4d0'],['songs','🎵','Músicas','#e6f0ff'],['set','⚙️','Ajustes','#ece6d8'],['help','❔','Guia','#fff0c8']];
function openPhone(app){if(PAN.open&&PAN.kind==='phone'){closePanel();return}if(PAN.open||DLG.on||G.busy)return;openPanel('📱','Celular',renderPhone,{kind:'phone',tab:app||null})}
function renderPhone(){
  const back='<button class="btn alt" data-a="app" data-t="" style="margin-bottom:12px">← Voltar</button>';
  switch(PAN.tab){
    case 'tasks':{let h=back+`<p><b>🌊 ${fmt(S.pts)}</b> Pontos da Maré</p><h3>Tarefas do dia</h3><div class="list">`;
      const rr=!S.dly||S.dly.rr;S.tasks.forEach((t,i)=>{h+=li(t.done?'✅':'🌊',esc(t.t),`${t.prog}/${t.n} · +${t.pts} pts`,`<div style="width:70px" class="bar"><i style="width:${t.prog/t.n*100}%"></i></div>${t.done?'':`<button class="btn alt" data-a="taskSwap" data-i="${i}"${rr?' disabled':''} aria-label="Trocar tarefa: ${esc(t.t)}" title="Trocar tarefa"><span aria-hidden="true">🔄</span></button>`}`)});
      h+=`</div><p class="mute">${rr?'Você já trocou uma tarefa hoje. Amanhã pode trocar outra.':'Troque uma tarefa por outra, uma vez por dia.'}</p><h3>Metas</h3><div class="list">`;for(const [k,n,d,tiers] of ACH){const got=S.ach[k]||0,v=S.stats[k]||0,nx=tiers[got];
        h+=li(got>=tiers.length?'🏅':'🎖️',`${esc(n)} ${'★'.repeat(got)}${'☆'.repeat(tiers.length-got)}`,nx!=null?`${esc(d)}: ${fmt(v)}/${fmt(nx)} · +${fmt(ACH_PTS[Math.min(got,4)])} pts`:'Todos os níveis completos!','')}
      return h+'</div>'}
    case 'pedia':{const sub=MUS_L[PAN.sub]?PAN.sub:'fish',L=sub==='fish'?FISH:sub==='bug'?BUGS:FOSSILS,m=effMonth(),hr=clk().h;
      let h=back+`<div class="tabs">${[['fish','Peixe'],['bug','Insetos'],['fossil','Fósseis']].map(([k,l])=>`<button class="${sub===k?'on':''}" data-a="sub" data-s="${k}">${l}</button>`).join('')}</div>`;
      const got=L.filter(x=>S.pedia[sub][x.i]).length,cr=sub!=='fossil',pf=cr||PAN.pf==='und'?PAN.pf||'all':'all',nx=m%12+1,lv=x=>cr&&inMonth(x.mo,m)&&!inMonth(x.mo,nx);
      const F=L.filter(x=>pf==='now'?inMonth(x.mo,m)&&inHour(x.hr,hr):pf==='leave'?lv(x):pf==='und'?!S.don[sub][x.i]:true);
      h+=`<div class="tabs" role="group" aria-label="Filtro">${[['all','Tudo'],...(cr?[['now','Agora'],['leave','⏳ Indo embora']]:[]),['und','Não doados']].map(([k,l])=>`<button class="${pf===k?'on':''}" data-a="pf" data-f="${k}" aria-pressed="${pf===k}">${l}</button>`).join('')}</div>`;
      h+=`<p><b>${got}/${L.length}</b> achados${pf!=='all'?` · mostrando ${F.length}`:''}${cr?' · borda verde = dá para pegar agora':''}</p>${cr?`<p class="mute">📏 Recordes: ${recCount()}/${REC_MS[REC_MS.length-1]} · 🏆 ${fmt(S.rec.tro)} gigantes · próximo prêmio: ${S.rec.ms<REC_MS.length?REC_MS[S.rec.ms]+' espécies':'tudo pronto!'}</p>`:''}<div class="list">`;
      if(!F.length)h+=`<p class="mute">${pf==='leave'?'Nada vai embora depois deste mês.':pf==='und'?'Tudo aqui já está no museu. Uh!':'Nada combina agora.'}</p>`;
      for(const x of F){const c=S.pedia[sub][x.i],now=cr&&inMonth(x.mo,m)&&inHour(x.hr,hr),gone=lv(x);
        const where=sub==='fish'?{R:'Rio',P:'Lago',S:'Mar'}[x.loc]:sub==='bug'?{fly:'Voando',flower:'Nas flores',tree:'Nas árvores',ground:'No chão',rock:'Embaixo de pedras',beach:'Na praia',pond:'Nos lagos',shake:'Sacudindo árvores',wasp:'Ninhos de vespa'}[x.sp]:'Enterrado';
        const sz=sub==='fish'?` · sombra ${x.sz===7?'com barbatana':x.sz===8?'fina':x.sz}`:'';
        h+=`<div class="li" data-pi="${x.i}"${now?' style="box-shadow:inset 0 0 0 3px #6dbb5a"':''}><span class="e" aria-hidden="true" style="${c?'':'filter:grayscale(1) brightness(.4);opacity:.5'}">${x.e}</span><div class="grow"><b>${c?esc(x.n):'???'}</b><small>${c?`🎐 ${fmt(x.p)} · ${where}${sz}${sub!=='fossil'?` · ${x.ms==='all'?'O ano todo':monthsText(x.ms)} · ${x.hs==='all'?'O dia todo':hoursText(x.hs)}${x.rain?' · só na chuva':''}${cr&&S.rec[sub][x.i]!=null?` · Melhor: ${recFmt(sub,S.rec[sub][x.i])}`:''}`:''}${S.don[sub][x.i]?' · 🏛 doado':''}`:sub==='fossil'?'Ainda não achado':`${where}${now?' · está por aí agora!':''}`}${gone?' · <b style="color:#c45656">⏳ indo embora</b>':''}</small></div></div>`}
      return h+'</div>'}
    case 'cat':{const sub=CATC[PAN.sub]?PAN.sub:'furn',L=catList(sub);let all=0,got=0;for(const c in CATC)for(const id of catList(c)){all++;if(S.cat[id])got++}
      let h=back+`<div class="tabs">${[['furn','Móvel'],['wall','Paredes'],['floor','Pisos'],['cloth','Roupas']].map(([k,l])=>`<button class="${sub===k?'on':''}" data-a="sub" data-s="${k}">${l}</button>`).join('')}</div>`;
      h+=`<p><b>${got}/${all}</b> no catálogo · nesta página ${L.filter(id=>S.cat[id]).length}/${L.length}. Peça de novo na aba Catálogo, na loja do Bento.</p>`;
      if(sub==='furn'){h+='<h3>Coleções de móveis</h3><div class="list">';for(const s of FURN_SETS){const n=s.ids.filter(id=>S.cat[id]).length,dn=!!S.catSets[s.id];
        h+=li(dn?'🏅':s.e,esc(s.n),`${n}/${s.ids.length} · ${s.ids.map(id=>S.cat[id]?IT[id].e:'❔').join(' ')}${dn?' · completa!':` · +${fmt(CAT_SET_PTS)} pts ao completar`}`,`<div style="width:70px" class="bar"><i style="width:${n/s.ids.length*100}%"></i></div>`)}h+='</div><h3>Todos os móveis</h3>'}
      h+='<div class="list">';for(const id of L){const it=IT[id],c=S.cat[id];
        h+=`<div class="li"><span class="e" aria-hidden="true" style="${c?'':'filter:grayscale(1) brightness(.4);opacity:.5'}">${it.e}</span><div class="grow"><b>${c?esc(it.n):'???'}</b><small>${c?(isOrderable(id)?`Dá para pedir · 🎐 ${fmt(catPrice(id))}`:'Não vende no catálogo'):'Ainda não está no catálogo'}</small></div></div>`}
      return h+'</div>'}
    case 'diy':return back+renderCraft().replace(/<button class="btn" data-a="craft"[^>]*>Fazer<\/button>/g,'')+'<p class="mute">Use a bancada de casa ou da Prefeitura.</p>';
    case 'map':PAN.after=drawMinimap;return back+`<canvas id="mm" class="map" width="${ISLE.W*4}" height="${ISLE.H*4}" role="img" aria-label="Mapa da ilha"></canvas><p class="mute"><span aria-hidden="true">🔴</span> Você · <span aria-hidden="true">🟣</span> Vizinhos · <span aria-hidden="true">🟡</span> Construções</p>`;
    case 'sun':return back+sunChart()+(S.sun?`<p class="mute">Você tem ${invCount('sunroot')} batatas-do-sol. ${invCount('sunroot')?'Venda na loja do Bento antes de domingo!':''}</p>`:'');
    case 'neigh':{let h=back+'<div class="list">';const d=today();for(const v of S.vill){const P=VPOOL[v.p],fr=v.fr|0,hearts=HEART_T.filter(t=>fr>=t).length,lo=HEART_T[hearts-1]||0,hi=HEART_T[hearts],pc=hi?Math.round((fr-lo)/(hi-lo)*100):100;
        const nx=FR_GIFTS.find(g=>!v[g[1]]),rq=v.req&&!v.req.done&&IT[v.req.id]?(v.td===d?` · quer: ${esc(IT[v.req.id].n)}`:' · Tem um pedido, passe lá!'):'';
        h+=li(esc(P.e),`${esc(P.n)} <span class="mute">· ${esc(PERS_NAME[P.p])}</span>${v.td===d?' <span title="Já conversou hoje" aria-label="Já conversou hoje">✅</span>':''}${v.gd===d?' <span title="Já deu presente hoje" aria-label="Já deu presente hoje">🎁</span>':''}`,
          `${'💗'.repeat(hearts)}${'🤍'.repeat(5-hearts)} · Aniversário em ${P.bd[1]} de ${MONTHS[P.bd[0]-1]}${rq}<span class="bar" style="display:block;height:6px" role="progressbar" aria-label="Amizade até o próximo coração" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pc}%"></i></span>${nx?`Próximo: ${nx[2]} com ${nx[0]} · ${fr>=nx[0]?nx[3]:`faltam ${nx[0]-fr}`}`:'Você já ganhou todos os presentes de amizade'}`,'')}
      if(freePlot()!=null)h+=li('🪧','Terreno vazio',S.moveIn!=null?`${esc(VPOOL[S.moveIn].n)} chega amanhã!`:'Convide alguém em uma ilha misteriosa','');return h+'</div>'}
    case 'cal':{const c=clk(),mo=c.mo,days=new Date(c.y,mo,0).getDate(),first=new Date(c.y,mo-1,1).getDay(),bds={};for(const v of S.vill){const P=VPOOL[v.p];if(P.bd[0]===mo)bds[P.bd[1]]=P.e}
      const hol={10:{31:'🎃'},12:{24:'🎄',31:'🎆'},1:{1:'🎉'},2:{14:'💝'}}[mo]||{};
      let h=back+`<p><b>${MONTHS[mo-1]} de ${c.y}</b> · ${ESTACAO_N[season()]} no ${S.hemi==='N'?'norte':'sul'}</p><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center">`;
      h+=DOWS.map(d=>`<b class="mute" style="font-size:11px">${d.slice(0,2)}</b>`).join('');for(let i=0;i<first;i++)h+='<span></span>';
      for(let d=1;d<=days;d++){const wd=(first+d-1)%7,sunday=wd===0;h+=`<div style="padding:6px 0;border-radius:10px;background:${d===c.dd?'#fff0c8':'var(--paper2)'};font-size:13px">${d}<br><span class="e" aria-hidden="true">${bds[d]||hol[d]||(sunday?'🥔':wd===6?'🏆🎵':'')||'&nbsp;'}</span></div>`}
      return h+'</div><p class="mute">🥔 = a Rosinha vende batatas-do-sol de manhã · 🏆 = disputa de sábado com o Marujo, das 9h às 18h · 🎵 = a Lia toca na praça, das 20h à meia-noite</p>'+forageLine()}
    case 'songs':{const own=id=>{const r='rec_'+id;return S.inv.some(s=>s&&s.id===r)||S.stor.some(s=>s.id===r)||S.house.items.some(f=>f.id===r)};let nh=0;for(const g of SONGS)if(S.gig.heard[g[0]])nh++;
      return back+`<p><b>${nh}/${SONGS.length}</b> músicas ouvidas. A Lia toca na praça aos sábados, das 20h à meia-noite. Ouça uma música inteira para ganhar o disco (um por noite) e toque em casa, na vitrola.</p><div class="list">`+
      SONGS.map(([id,nm,,,bpm])=>{const o=own(id),hd=S.gig.heard[id];return li(o?'💿':hd?'🎵':'❔',o||hd?esc(nm):'???',o?`É seu · ${bpm} bpm`:hd?'Ouvida em um show de sábado':'Ainda não ouvida',o?`<button class="btn alt" data-a="songpv" data-id="${id}">▶ Ouvir um trecho</button>`:'')}).join('')+'</div>'}
    case 'cam':return back+'<p>O modo foto esconde os menus para você tirar uma foto da ilha.</p><button class="btn" data-a="photo"><span aria-hidden="true">📷</span> Ligar o modo foto</button>';
    case 'set':{const local=new Date(nowMs()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16);
      return back+`<h3>Som</h3>${[['music','Música'],['sfx','Efeitos']].map(([k,l])=>{const x=k==='music'&&!AU.mus?0:S.set[k],v=pct(x);return `<label class="row">${l} <input type="range" min="0" max="1" step="0.05" value="${x}" data-set="${k}" aria-valuetext="${v}"><output>${v}</output></label>`}).join('')}
      <h3>Movimento</h3><div class="row" role="group" aria-label="Menos movimento"><span>Menos movimento:</span>${[['auto','Automático',S.set.rm==null],['1','Ligado',S.set.rm===true],['0','Desligado',S.set.rm===false]].map(([v,l,on])=>`<button class="btn ${on?'':'alt'}" data-a="rm" data-v="${v}" aria-pressed="${on}">${l}</button>`).join('')}</div><p class="mute">No automático, segue o seu aparelho. Ligado, tira tremores, árvores balançando e vibração.</p>
      <h3>Letras</h3><div class="row" role="group" aria-label="Velocidade do texto"><span>Velocidade:</span>${['Lento','Normal','Rápido','Na hora'].map((l,i)=>`<button class="btn ${S.set.ts===i?'':'alt'}" data-a="ts" data-v="${i}" aria-pressed="${S.set.ts===i}">${l}</button>`).join('')}</div>
      <div class="row" role="group" aria-label="Tamanho do texto" style="margin-top:8px"><span>Tamanho:</span>${FS_STEPS.map((v,i)=>`<button class="btn ${S.set.fs===v?'':'alt'}" data-a="fs" data-v="${v}" aria-pressed="${S.set.fs===v}">${['Normal','Grande','Maior'][i]}</button>`).join('')}</div>
      <h3>Estações</h3><div class="row"><button class="btn ${S.hemi==='N'?'':'alt'}" data-a="hemi" data-h="N">Hemisfério norte</button><button class="btn ${S.hemi==='S'?'':'alt'}" data-a="hemi" data-h="S">Hemisfério sul</button></div>
      <h3>Relógio da ilha</h3><p class="mute">A ilha segue o relógio de verdade. Dá para mudar a hora, mas as batatas-do-sol estragam se você voltar no tempo.</p><div class="row"><input type="datetime-local" id="ttIn" value="${local}"><button class="btn" data-a="tt">Mudar</button>${S.timeOff?'<button class="btn alt" data-a="ttReset">Voltar à hora certa</button>':''}</div>
      <h3>Jogo salvo</h3><p class="mute" id="saveSt">${G.saveOk===false?'⚠️ Este navegador não deixou salvar. Guarde uma cópia para não perder sua ilha.':G.savedAt?`Salva sozinho neste navegador. Última vez: ${hmTxt(G.savedAt)}.`:'Salva sozinho neste navegador.'} · v${APP_VERSION}</p><div class="row"><button class="btn" data-a="savenow">Salvar agora</button><button class="btn alt" data-a="exp">Guardar uma cópia</button><button class="btn alt" data-a="imp">Abrir uma cópia</button><button class="btn warn" data-a="reset">${PAN.confirm==='reset'?'Toque de novo para apagar tudo':'Começar de novo'}</button></div>`}
    case 'help':return back+`<div class="list">${[isTouch?['🕹️','Mover','Arraste o direcional embaixo, à esquerda. Toque em 🏃 para correr ou empurre de leve para andar na ponta do pé.']:['🕹️','Mover','WASD ou setas. Shift corre, e Ctrl anda na ponta do pé.'],isTouch?['🅰️','Ação','Botão A: conversar, pegar, sacudir árvores e usar a ferramenta.']:['🅰️','Ação','Espaço ou E: conversar, pegar, sacudir árvores e usar a ferramenta.'],isTouch?['🔧','Ferramentas','O botão 🔧 troca de ferramenta, e a ✋ guarda. Toque em 📱 para o celular e em 🎒 para o bolso.']:['🔧','Ferramentas','Q e R trocam. De 1 a 6: rede, vara, pá, machado, regador e estilingue. F guarda.'],
        ['🎣','Pesca','Jogue a boia na frente de uma sombra. Espere as beliscadas. Quando a boia afundar, aperte a ação bem rápido!'],['🦋','Insetos','Chegue devagar, vire para o inseto e use a rede. Correr assusta.'],['📏','Livro de Recordes','Todo peixe e inseto tem um tamanho, e a Bichopédia guarda o seu maior de cada espécie. Uns 3% são gigantes (🏆): valem 1,5 vez mais e dão um ponto extra nas disputas. Meça 10, 25, 50 e todas as espécies para ganhar Pontos da Maré.'],['🦴','Fósseis','Cave as rachaduras em forma de estrela com a pá. O museu identifica.'],['📖','Bichopédia','A Bichopédia, no celular, mostra cada peixe, inseto e fóssil que você achou. O Dr. Pena manda Pontos da Maré a cada quarto de cada coleção.'],
        ['🍂','Itens da estação','Pétalas na primavera, folhas no outono e flocos no inverno passam voando de dia: pegue com a rede. No verão, aparecem conchas-do-sol na praia. Eles rendem receitas que você aprende com vizinhos, presentes e garrafas.'],['👗','Roupas','A Nina vende 4 roupas novas toda manhã, na loja do Bento. No bolso, toque em uma roupa e escolha Vestir. O guarda-roupa e o espelho ficam no baú de casa. Os vizinhos reparam!'],['🌸','Flores','Regue as flores. Vizinhas do mesmo tipo, quando regadas, podem criar cores novas.'],['🥔','Batatas-do-sol','Compre da Rosinha no domingo de manhã e venda na loja do Bento durante a semana, quando o preço estiver alto.'],['🌊','Pontos da Maré','Você ganha com metas e tarefas do dia. Troque por prêmios na Prefeitura.'],['📒','Catálogo','Todo móvel, papel de parede e piso que você tiver entra no catálogo. Peça de novo na loja do Bento (5 por dia, chegam amanhã). Completar uma coleção rende 1.000 Pontos da Maré.'],['🌸','Nota da ilha','A Zélia dá uma nota de até 5 estrelas para a ilha. Flores, árvores, móveis, vizinhos, museu e casa ajudam. Mato e lixo atrapalham. Cada estrela nova traz um presente.'],['🏆','Disputa de sábado','Aos sábados, das 9h às 18h, fale com o Marujo na praça para 3 minutos de pesca ou de insetos (uma semana cada). Ganhe Pontos da Maré e troféus. Um troféu de pesca também ensina a receita da vara dourada!'],['🪞','Espelho','Toque no espelho para girar e ver a roupa de frente, de lado e de costas.'],['🪱','Isca','Cave as bolhas na areia da praia para achar vôngoles. Na bancada, cada um vira uma isca. De frente para a água, use a isca pelo bolso, e um peixe vem ver!'],['🪝','Isca dourada','Com ela no bolso, peixes gigantes mordem mais.'],['🔔','Buzina de bicicleta','Faça a buzina (receita na loja do Bento) e leve no bolso para andar 12% mais rápido na bicicleta.'],['🎵','Música no sábado','Aos sábados, das 20h à meia-noite, a garça Lia toca violão na praça. Peça uma música e fique até o fim para ganhar o disco (um por noite). Faça uma vitrola para ouvir em casa.'],['🏠','Casa','No bolso, escolha Colocar para enfeitar. Aumente a casa com um empréstimo na Prefeitura.'],['🏡','Visitas','Os vizinhos ficam em casa algumas horas por dia. Bata na porta para entrar! Os móveis que você der aparecem no quarto deles, e bons amigos podem dar uma peça preferida.'],['🧘','Jogo mais calmo','Em Ajustes, no celular, ligue Menos movimento e escolha letras maiores ou um texto mais lento.'],['🧭','Radar','Toque na bússola (ou aperte N) para ligar o radar, só do lado de fora. Você é o ponto vermelho no meio. Quadrados amarelos são construções; pontos roxos, vizinhos; azuis, peixes; e verdes, insetos.'],['💧','Poço dos desejos','Faça um poço dos desejos, coloque lá fora e jogue 100 moedas. Você ganha uma sorte para o dia: Boa pesca (mais gigantes), Dia de ouro (vende por 25% a mais) ou Dia de fartura (mais bichos).'],['🍢','Fogueira','Vire para a fogueira e grelhe um peixe do bolso. Ele passa a valer 1,75 vez o preço.'],['🪹','Casinha de passarinho','Faça uma casinha, coloque lá fora e, quase toda manhã, um passarinho aparece. Aperte a ação para ouvir: ele canta, deixa 25 moedas e vai embora.'],['✨','Vaga-lumes','Em noites de céu limpo, das 20h às 5h, eles voam sobre a grama. Pegue com a rede: cada um vale 200 moedas e conta para a meta Luz da noite.'],['🎃','Noite do Susto','31 de outubro, a partir das 17h: os vizinhos pedem doces! Distribua para ganhar amizade. O Bento vende doces e móveis assustadores em outubro.'],['🦃','Dia do Banquete','26 de novembro: a ilha festeja! Chega uma travessa pelo correio, e a loja do Bento tem móveis da colheita.'],['❄️','Noite mais longa','21 de dezembro: chega um presente pelo correio, e a loja do Bento tem itens especiais.'],['🌸','Festival das Flores','1º de maio: pétalas por todo lado! Chega uma lanterna florida pelo correio, e os vizinhos querem mais itens da estação naquela semana.'],['☀️','São João','21 de junho: fogueira e alegria! Chega uma barraca de praia pelo correio, e os vizinhos querem mais itens da estação naquela semana.'],['🌕','Festival da Lua','22 de setembro: a maior lua do ano! Chega uma luminária pelo correio, e os vizinhos querem mais itens da estação naquela semana.'],['🌟','Destaque da estação','A cada estação, o Dr. Pena destaca um bicho: peixe-gelo (inverno), borboleta-pétala (primavera), garoupa-do-sol (verão) ou carpa de outono. Doe e ganhe mais 150 Pontos da Maré. O museu e o mural dizem qual é o da vez.'],['🎆','Ano-Novo','1º de janeiro: a ilha começa de novo! Chega uma escultura pelo correio, e os vizinhos querem mais itens da estação naquela semana.'],['🪲','Besouro-da-neve','Inseto de árvore, no inverno, das 8h às 17h. Procure nos troncos.'],['🏄','Dia do Castelo de Areia','15 de agosto: a disputa de castelos! Chega uma prancha pelo correio, e os vizinhos querem mais itens da estação naquela semana.'],['🦀','Caranguejo-violinista','Bicho de praia, no verão, das 8h às 19h. Procure perto da água.'],['🪼','Água-viva da colheita','Água-viva do mar, no outono, das 19h às 4h. Brilha de leve sob a lua.'],['🌸','Peixinho-pétala','Peixe de rio, na primavera, das 8h às 17h. As nadadeiras parecem pétalas.'],
        ['🎏','Koi das flores','Koi de lago, na primavera, o dia todo. As escamas parecem pintadas à mão.'],
['🪁','Festival da Pipa','7 de julho: pipas no céu da praça! Chega uma pipa pelo correio, e os vizinhos querem mais itens da estação naquela semana.'],
['🪲','Escaravelho-joia','Inseto de árvore, no verão, das 8h às 19h. O casco brilha no sol.'],
['🍀','Dia do Trevo','17 de março: o dia mais sortudo do ano! Chega uma guirlanda de trevos pelo correio, e os vizinhos querem mais itens da estação naquela semana.'],
        ['🐣','Caça aos Ovos','14 de abril: ovos pintados escondidos pela ilha! Chega uma cesta pelo correio, e os vizinhos querem mais itens da estação naquela semana.'],
['🍀','Besouro-trevo','Inseto de árvore, na primavera, das 8h às 17h. Tem um trevo desenhado nas costas.'],
        ['🌾','Espantalho','Faça um espantalho e coloque lá fora. Árvores a até 4 passos dele não derrubam ninhos de vespa.'],
        ['🌤️','Previsão do tempo','O mural mostra o tempo de amanhã e a próxima noite de estrelas cadentes, para você se planejar.'],['🌠','Pedidos',(isTouch?'Em noites de estrelas, toque no botão 🌠 quando uma passar.':'Em noites de estrelas, aperte Y (ou o botão 🌠) quando uma passar.')+' Faça 3 pedidos na mesma noite e ganhe mais um pedaço de estrela!'],['🎄','Véspera de festa','24 de dezembro: presentes em toda caixa de correio! Os vizinhos querem mais itens da estação naquela semana.'],
        ['🍂','Guirlanda da colheita','Uma guirlanda de outono para sua casa, na loja do Bento.'],
        ['🛷','Trenó','Um trenó de madeira para os meses de frio, na loja do Bento.'],
        ['👕','Camiseta de abóbora','Uma roupa de outubro da Nina. Combina com o boné de abóbora.'],
        ['💗','Camiseta do amor','Uma roupa de fevereiro da Nina. Combina com a saia do amor.'],
        ['🪲','Besouro-âmbar','Inseto de árvore, no outono, das 8h às 17h. O casco brilha como o sol da tarde.'],
        ['💰','Semana de festa','Na semana de cada festa, os vizinhos pagam 50% a mais por itens da estação.'],
        ['💝','Dia do Coração','14 de fevereiro: o dia mais doce da ilha! Os amigos mandam chocolate, e os melhores amigos mandam até móveis.'],
        ['🎏','Koi do sol','Peixe de lago, no verão. As nadadeiras douradas brilham na água.'],
        ['🦐','Camarão-pétala','Bicho do mar, na primavera. Vem junto com as pétalas.'],['🎐','Sino dos ventos','Faça com 3 conchas-do-sol e 1 ferro na bancada e coloque lá fora.'],['🎣','Vara de pesca dourada','Vença uma disputa de pesca no sábado para aprender esta receita: a melhor vara da ilha.'],['🤝','Amizade','Converse todo dia e dê presentes para ganhar corações. Bons amigos ensinam uma receita secreta, e os melhores dão uma foto na moldura.'],['🎈','Balões','Balões passam em dias bonitos. Estoure com o estilingue, e cai um presente!'],['📌','Mural','O mural da praça mostra os eventos do dia, a previsão do tempo e a próxima noite de estrelas. Olhe toda manhã!'],['📬','Correio','Olhe a caixa de correio toda manhã: vizinhos mandam presentes, e o Dr. Pena manda Pontos da Maré.'],['🧳','Passeios','Compre uma passagem na Prefeitura para visitar a Ilha misteriosa, o Atol de coral ou a Caldeira antiga. Cada uma tem música, paisagem e vizinhos próprios. Volte quando quiser.'],['🔥','Fogueira','Coloque uma fogueira, vire para ela com um peixe no bolso e aperte a ação. O peixe grelhado vale 1,75 vez o preço.'],['🪨','Pedra da sorte','Bata nas pedras com a pá todo dia para tirar pedra, argila e ferro. Uma delas dá moedas! A sorte muda todo dia.'],['🌙','Mariposa-orvalho','Inseto da noite, na primavera, das 19h às 4h. Vale 400 moedas.'],['🦋','Mariposa-brasa','Inseto da noite, no outono, das 19h às 4h. Vale 350 moedas.'],['🧊','Koi do gelo','Peixe de lago, no inverno, o dia todo. Vale 4.200 moedas.'],['❄️','Peixe-gelo','Peixe do mar, no inverno, o dia todo. Vale 600 moedas.'],['☀️','Garoupa-do-sol','Peixe do mar, no verão, o dia todo. Vale 800 moedas e é o destaque de verão do museu.'],['🐟','Cabeça-de-cobra gigante','Peixe de lago, no verão, das 9h às 16h. Vale 5.500 moedas.'],['🍂','Carpa de outono','Peixe de rio, no outono, o dia todo. Vale 350 moedas e é o destaque de outono do museu.'],['🕷️','Tarântula','Inseto da noite, do fim do outono ao começo da primavera, das 19h às 4h. Corre atrás de você se errar! Vale 8.000 moedas.'],['🦂','Escorpião','Bicho da noite, nos meses quentes, das 19h às 4h. Corre atrás de você se errar! Vale 8.000 moedas.'],['🦋','Borboleta-imperador','Borboleta da noite, no verão e no inverno, das 17h às 4h. Vale 4.000 moedas.'],['🐠','Peixe-papagaio listrado','Peixe do mar, da primavera ao outono, o dia todo. Vale 5.000 moedas.'],['🦐','Borboleta-do-mar','Bicho do mar, no inverno, o dia todo. Vale 1.000 moedas.'],['🐡','Baiacu-tigre','Peixe do mar, no inverno, das 21h às 4h. Vale 5.000 moedas.'],['🐟','Atum','Peixe enorme do mar, nos meses frios, o dia todo. Vale 7.000 moedas.'],['🪼','Água-viva da colheita','Bicho do mar, no outono, das 19h às 4h. Vale 750 moedas.'],['🐍','Moreia','Peixe comprido do mar, no fim do verão, o dia todo. Vale 2.000 moedas.'],['🦑','Lula','Bicho do mar, do inverno ao verão, o dia todo. Vale 500 moedas.'],['🐟','Salmão-rei','O maior salmão do ano, só no começo do outono, no rio. Vale 1.800 moedas.'],['🐟','Salmão','Peixe de rio, só no começo do outono. Vale 700 moedas.'],['🍾','Garrafas com mensagem','As garrafas aparecem na praia. Pegue uma e abra pelo bolso para aprender uma receita nova!']].map(([e,t,d])=>li(e,t,esc(d),'')).join('')}</div>`;
    default:return `<p class="mute">${esc(S.name)} · ${esc(S.island)} · Dia ${fmt(S.stats.days||1)}</p><div class="apps">${APPS.map(([k,e,n,c])=>`<button class="app" data-a="app" data-t="${k}"><span class="e" aria-hidden="true" style="--c:${c}">${e}</span>${n}</button>`).join('')}</div>`;
  }
}
function forageLine(){const f=forageNow(),it=f&&IT[f.id];return `<p class="mute">${f?`${f.b} Item da estação: <b>${esc(it.n)}</b> (${f.id==='sunshell'?'na praia':f.id==='flake'?'pegue com a rede em dias de neve ou nuvem':'pegue com a rede'}). Rende receitas da estação.`:'Neste mês não tem item da estação. Pétalas voltam na primavera, conchas no verão, folhas no outono e flocos no inverno.'}</p>`}
function monthsText(s){const M=MONTHS.map(m=>m.slice(0,3));return parseRanges(s).map(([a,b])=>{const sh=x=>S.hemi==='S'?((x+5)%12)+1:x;const A=sh(a),B=sh(b);return A===B?M[A-1]:`${M[A-1]}-${M[B-1]}`}).join(', ')}
function hoursText(s){const f=h=>{h%=24;return `${h}h`};return parseRanges(s).map(([a,b])=>`${f(a)}-${f(b)}`).join(', ')}
function drawMinimap(){const c=$('mm');if(!c)return;const g=c.getContext('2d'),w=ISLE,s=4,col=['#3a8fc7','#5bbfe6','#f1dfa6',P.grass,'#69c8ec','#69c8ec','#dcbf8c','#b98250'];
  for(let y=0;y<w.H;y++)for(let x=0;x<w.W;x++){const t=w.ter[y*w.W+x],o=w.obj[y*w.W+x];g.fillStyle=o&&(o.k==='tree'||o.k==='palm')?'#3f8a3b':o&&o.k==='rock'?'#9d978c':col[t];g.fillRect(x*s,y*s,s,s)}
  g.font='14px '+EMOJI_FONT;g.textAlign='center';g.textBaseline='middle';
  for(const b of w.B){const e={hall:'🏛️',shop:'🦡',museum:'🦉',home:S.houseLv?'🏠':'⛺',dock:'🛩️',vh:'🏡'}[b.t];g.fillStyle='#f5cf3b';g.fillRect(b.x*s,b.y*s,b.w*s,b.h*s);g.fillText(e,(b.x+b.w/2)*s,(b.y+b.h/2)*s)}
  if(W===ISLE){for(const a of villActors())if(!a.home){g.fillStyle='#9a6bd1';g.beginPath();g.arc(a.x/TS*s,a.y/TS*s,4,0,6.3);g.fill()}
    const hb=G.scene==='vhouse'?ISLE.B[G.vh.v.h]:G.scene==='house'?ISLE.B.find(b=>b.t==='home'):null,px=hb?hb.door.x+.5:G.px/TS,py=hb?hb.door.y+.5:G.py/TS;g.fillStyle='#e2474b';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(px*s,py*s,6,0,6.3);g.fill();g.stroke()}}

/* ---------- HUD & hints ---------- */
function wxIcon(){const w=weather(),h=clk().h,n=h>=19||h<6;return w==='rain'?'🌧️':w==='snow'?'🌨️':w==='cloudy'?(n?'☁️':'⛅'):n?'🌙':'☀️'}
// HUD writes go through a last-value cache: unchanged fields never touch the DOM (no style/layout work every 0.2 s)
const HUDC={};
function hTxt(id,v){if(HUDC[id]!==v){HUDC[id]=v;$(id).textContent=v}}
function hHid(id,v){const k='h:'+id;if(HUDC[k]!==v){HUDC[k]=v;$(id).hidden=v}}
function updateHUD(){
  const c=clk();hTxt('hTime',`${c.h}:${String(c.mi).padStart(2,'0')}`);
  hTxt('hDate',`${DOWS[c.dow].slice(0,3).toLowerCase()}, ${c.dd} de ${MONTHS[c.mo-1].slice(0,3).toLowerCase()}`);hTxt('hWx',wxIcon());
  {const bl=S.flags.bless,bk=bl&&bl.day===today()?bl.k:null;hHid('bless',!bk||!!S.gincana);if(bk)hTxt('bless',`${BLESS[bk][0]} ${BLESS[bk][1]}`)}
  hTxt('hCoins',fmt(S.coins));hTxt('hPts',fmt(S.pts));
  const s=eqTool(),it=s?IT[s.id]:null;hTxt('tIcon',it?it.e:'✋');hTxt('tName',it?S.gincana?it.n.replace(' frágil',''):`${it.n} (${s.d})`:'Mãos');hHid('durbar',!it);if(it){const w=Math.max(4,s.d/it.dur*100)+'%';if(HUDC.dw!==w){HUDC.dw=w;$('durfill').style.width=w}
    const low=s.d<=it.dur*.25;$('durfill').style.background=low?'#d24b4b':'';if(low&&!s.lw){s.lw=1;toast(`⚠️ Quase quebrando: ${it.n}!`);sfx('err')}else if(!low)s.lw=0}
  if(G.tr){hHid('evt',false);hTxt('evt',`🏆 ${derbyClock(G.tr.t)} · ${G.tr.score} pts`)}
  else{const ev=events();hHid('evt',!ev.length||!!S.gincana);if(ev.length)hTxt('evt',ev[Math.floor(G.t/6)%ev.length])}
  hHid('bWish',!(meteorNight()&&!inHouse()));syncRadar();
  {const n=unreadMail();if(n!==G.mailN){G.mailN=n;const b=$('mailB');b.textContent=n>99?'99+':String(n);b.hidden=!n;$('bPhone').setAttribute('aria-label',n?`Celular, cartas não lidas: ${n}`:'Celular')}}   // written only when the count changes
  const hn=computeHint();G.hintTile=hn&&hn.tile;const show=!!(hn&&!DLG.on&&!PAN.open&&!G.busy);
  if(show){const k=(isTouch?'A':'Espaço')+'|'+hn.t;if(HUDC.hint!==k){HUDC.hint=k;$('hint').innerHTML=`<kbd>${isTouch?'A':'Espaço'}</kbd>${esc(hn.t)}`}}hHid('hint',!show);
}
function computeHint(){
  if(!S||G.busy||PAN.open||DLG.on||G.faint>0)return null;
  if(G.cast)return {t:G.cast.fish?'Puxe quando a boia afundar!':'Puxar'};
  const C=frontCands();
  if(G.scene==='house'){const L=HOUSE_LV[S.houseLv];for(const [x,y] of C){if(y===0&&x===L.w-1)return {t:'Usar a bancada',tile:[x,y]};if(y===0&&x===0)return {t:'Abrir o baú',tile:[x,y]};
      const f=S.house.items.find(q=>q.x===x&&q.y===y);if(f)return {t:`Pegar: ${IT[f.id].n.toLowerCase()}`,tile:[x,y]}}return null}
  if(G.scene==='vhouse'){const npc=npcInFront();if(npc)return {t:`Falar com ${npc.P.n}`};for(const [x,y] of C){const f=G.vh.room.items.find(q=>q.x===x&&q.y===y);if(f)return {t:`Olhar: ${IT[f.id].n.toLowerCase()}`,tile:[x,y]}}return G.py>(HOUSE_LV[G.vh.room.lv].h-2)*TS?{t:'Saia pela porta'}:null}
  const npc=S.gincana?null:npcInFront();if(npc)return {t:`Falar com ${npc.P.n}`};
  const [ptx,pty]=playerTile();for(const [x,y] of [[ptx,pty],...C]){const o=objAt(x,y);if(o&&o.k==='it'&&IT[o.id])return {t:`Pegar: ${o.id==='bag'?'moedas':IT[o.id].n.toLowerCase()}`,tile:[x,y]}}
  for(const [x,y] of C){const o=objAt(x,y);if(!o)continue;
    if(o.k==='furn')return {t:o.id==='fu_well'?'Fazer um pedido (100 moedas)':o.id==='fu_campfire'?'Grelhar um peixe':o.id==='fu_birdhouse'?(o.bird===today()?'Ver o passarinho 🐦':'Pegar a casinha'):`Pegar: ${IT[o.id].n.toLowerCase()}`,tile:[x,y]};
    if(S.gincana&&['bld','mail','board'].includes(o.k))continue;if(o.k==='bld'){const b=W.B[o.b],vv=b.t==='vh'&&W===ISLE&&S.vill.find(q=>q.h===o.b);return {t:vv&&indoorNow(vv)?`Visitar ${VPOOL[vv.p].n} (em casa agora)`:b.t==='vh'?'Bater na porta':b.t==='home'?'Entrar':`Entrar: ${BLD[b.t].n}`}}
    if(o.k==='mail'){const n=unreadMail();return {t:n?`Ver o correio (cartas novas: ${n})`:'Ver o correio',tile:[x,y]}}if(o.k==='board')return {t:'Ler o mural',tile:[x,y]}
    }
  const s=eqTool(),t=s?IT[s.id].tool:null,first=C.map(([x,y])=>({x,y,o:objAt(x,y)})).find(c=>c.o),o=first&&first.o,tl=first?[first.x,first.y]:null;
  if(t==='bike')return {t:'Pular e buzinar'};
  if(t==='rod'){const n=Math.hypot(G.fx,G.fy)||1;for(const d of [2.5,1.9,1.35])if(isWaterT(terAt(Math.floor((G.px+G.fx/n*d*TS)/TS),Math.floor((G.py+G.fy/n*d*TS)/TS))))return {t:'Jogar a linha'};return null}
  if(t==='net')return {t:o&&(o.k==='tree'||o.k==='palm')&&!bugs.some(b=>b.st!=='flee'&&Math.hypot(b.x-G.px,b.y-G.py)<TS*1.9)?'Sacudir a árvore':'Usar a rede',tile:tl};
  if(t==='shovel')return {t:!o?'Cavar':o.k==='dig'?'Cave!':o.k==='rock'?'Bater na pedra':o.k==='flw'?'Desenterrar a flor':o.k==='weed'?'Arrancar o mato':'Cavar',tile:tl||C[0]};
  if(t==='axe')return o&&(o.k==='tree'||o.k==='palm')?{t:'Cortar madeira',tile:tl}:null;
  if(t==='can')return o&&o.k==='flw'?{t:o.w===today()?'Regar (já regada)':'Regar a flor',tile:tl}:{t:'Regar'};
  if(t==='sling')return balloons.length?{t:'Estoure o balão!'}:null;
  if(!o)return null;
  if(o.k==='tree'||o.k==='palm')return {t:'Sacudir a árvore',tile:tl};if(o.k==='weed')return {t:'Arrancar o mato',tile:tl};if(o.k==='flw'&&o.st>=3)return {t:'Colher a flor',tile:tl};
  if(o.k==='dig')return {t:'Precisa de uma pá',tile:tl};if(o.k==='rock')return {t:'Precisa de uma pá',tile:tl};return null;
}

/* =============================== AUDIO =============================== */
const AU={mus:true,am:null,vol:.5,preso:false,g:null,c:null,s:null,m:null,nb:null,next:0,step:0,timer:0};
function auInit(){
  if(AU.c){if(AU.c.state==='suspended'&&!AU.preso)AU.c.resume().catch(()=>{});return}if(AU.preso)return;
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  try{AU.c=new C();AU.s=AU.c.createGain();AU.m=AU.c.createGain();AU.am=AU.c.createGain();const comp=AU.c.createDynamicsCompressor();AU.s.connect(comp);AU.m.connect(comp);AU.am.connect(comp);AU.g=AU.c.createGain();AU.g.gain.value=AU.vol;comp.connect(AU.g);AU.g.connect(AU.c.destination);
    const len=AU.c.sampleRate*.5,b=AU.c.createBuffer(1,len,AU.c.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=acaso()*2-1;AU.nb=b;applyVol();
    AU.timer=setInterval(musicTick,90);AU.ambi=setInterval(ambiTick,1400)}catch(e){AU.c=null}
}
function applyCalm(){document.body.classList.toggle('calm',!!calm());document.documentElement.style.setProperty('--fs',String(S&&S.set.fs||1))}   // also applies the text size setting
// a chave Musica da pausa cala so a musica (AU.m); o mar, a chuva e os grilos (AU.am) continuam no volume escolhido no celular da ilha
function applyVol(){if(!AU.c)return;AU.s.gain.value=S?S.set.sfx:.7;AU.am.gain.value=(S?S.set.music:.45)*.55;AU.m.gain.value=AU.mus?AU.am.gain.value:0}
function tone(f,d,type='sine',v=.2,t0=0,dest,f2){const c=AU.c;if(!c)return;const t=c.currentTime+t0,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(dest||AU.s);o.start(t);o.stop(t+d+.05)}
function noise(d,v=.2,t0=0,freq=1200,type='lowpass',dest){const c=AU.c;if(!c||!AU.nb)return;const t=c.currentTime+t0,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=AU.nb;f.type=type;f.frequency.value=freq;
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(f);f.connect(g);g.connect(dest||AU.s);s.start(t);s.stop(t+d+.05)}
const mtof=m=>440*Math.pow(2,(m-69)/12);
const FR_=()=>.9+acaso()*.2, VL_=()=>.85+acaso()*.3;   // pitch/volume jitter so repeated SFX never sound mechanical
function sfx(n){if(!AU.c||!S||S.set.sfx<=0)return;switch(n){
  case 'pick':{const f=FR_();tone(880*f,.08,'triangle',.16*VL_());tone(1320*f,.1,'triangle',.12,.05);break;}
  case 'coins':{const f=FR_();[1568,2093,2637].forEach((q,i)=>tone(q*f,.12,'triangle',.1*VL_(),i*.05));break;}
  case 'points':{const fr=FR_();[784,988,1175,1568].forEach((f,i)=>tone(f*fr,.14,'sine',.12*VL_(),i*.06));break;}
  case 'fanfare':{const fr=FR_();[523,659,784,1047,784,1047].forEach((f,i)=>tone(f*fr,.18,'triangle',.13*VL_(),i*.08));break;}
  case 'learn':{const fr=FR_();[659,880,1175].forEach((f,i)=>tone(f*fr,.2,'sine',.12*VL_(),i*.07));break;}
  case 'swish':noise(.18,.18*VL_(),0,2400*FR_(),'bandpass');break;case 'rustle':noise(.35,.2*VL_(),0,3000,'highpass');noise(.25,.12*VL_(),.12,2200,'highpass');break;
  case 'chop':{const f=FR_();tone(180*f,.12,'square',.14*VL_(),0,null,90*f);noise(.08,.2*VL_(),0,900*f);break;}case 'rock':{const f=FR_();tone(320*f,.08,'square',.12*VL_(),0,null,160*f);noise(.06,.25*VL_(),0,3000*f,'highpass');break;}
  case 'dig':noise(.2,.25*VL_(),0,700*FR_());break;case 'water':noise(.4,.12*VL_(),0,1800,'bandpass');break;case 'pluck':{const f=FR_();tone(500*f,.08,'triangle',.12*VL_(),0,null,800*f);break;}
  case 'cast':{const f=FR_();noise(.25,.12*VL_(),0,2000*f,'bandpass');tone(900*f,.25,'sine',.05,0,null,300*f);break;}case 'plop':{const f=FR_();tone(500*f,.12,'sine',.14*VL_(),0,null,160*f);break;}
  case 'nibble':{const f=FR_();tone(700*f,.06,'sine',.1*VL_(),0,null,400*f);break;}case 'bite':{const f=FR_();noise(.3,.35*VL_(),0,1400*f);tone(300*f,.25,'sine',.16*VL_(),0,null,90*f);break;}case 'reel':{const f=FR_();tone(1200*f,.12,'triangle',.06*VL_(),0,null,600*f);break;}
  case 'err':{const f=FR_();tone(220*f,.15,'square',.07*VL_());tone(180*f,.18,'square',.06*VL_(),.08);break;}case 'meh':tone(392,.2,'triangle',.1*VL_());tone(330,.3,'triangle',.1*VL_(),.15);break;
  case 'tool':{const f=FR_();tone(660*f,.05,'triangle',.08*VL_());break;}case 'open':{const f=FR_();tone(523*f,.06,'triangle',.08*VL_());tone(784*f,.08,'triangle',.07*VL_(),.04);break;}case 'close':{const f=FR_();tone(784*f,.06,'triangle',.07*VL_());tone(523*f,.08,'triangle',.06*VL_(),.04);break;}
  case 'bell':{const f=FR_();tone(1760*f,.08,'sine',.15*VL_());tone(2349*f,.12,'sine',.12*VL_(),.06);break;}case 'hop':{const f=FR_();tone(340*f,.12,'triangle',.14*VL_(),0,null,620*f);break;}case 'land':{const f=FR_();noise(.08,.16*VL_(),0,600*f);tone(130*f,.08,'sine',.12*VL_());break;}
  case 'blip2':tone(1046*FR_(),.04,'triangle',.05*VL_());break;case 'place':{const f=FR_();tone(300*f,.08,'triangle',.14*VL_(),0,null,220*f);break;}case 'craft':[0,.12,.24].forEach(t=>{tone(260,.06,'square',.08*VL_(),t);noise(.05,.15*VL_(),t,2500)});tone(1046,.25,'sine',.1*VL_(),.36);break;
  case 'pop':noise(.12,.4*VL_(),0,4000,'highpass');tone(900,.1,'sine',.12*VL_(),0,null,200);break;case 'sling':tone(400,.12,'triangle',.1*VL_(),0,null,1200);break;
  case 'buzz':{const f=FR_();tone(160*f,.6,'sawtooth',.05*VL_(),0,null,190*f);break;}case 'ouch':tone(600,.2,'square',.1*VL_(),0,null,200);break;case 'faint':[440,392,330,262].forEach((f,i)=>tone(f,.25,'triangle',.12*VL_(),i*.14));break;
  case 'break':noise(.3,.3*VL_(),0,2500);tone(400,.3,'square',.08*VL_(),0,null,80);break;case 'door':{const f=FR_();tone(330*f,.08,'triangle',.1*VL_());tone(440*f,.12,'triangle',.08*VL_(),.08);break;}
  case 'eat':noise(.08,.2*VL_(),0,1500*FR_());noise(.08,.2*VL_(),.14,1500*FR_());break;case 'plane':noise(1.4,.12*VL_(),0,500);break;case 'boom':noise(.6,.25*VL_(),0,400);tone(90,.5,'sine',.2*VL_(),0,null,40);break;
  case 'twinkle':tone(2093,.3,'sine',.04*VL_());tone(2637,.4,'sine',.03*VL_(),.1);break;case 'wish':[1047,1319,1568,2093].forEach((f,i)=>tone(f,.4,'sine',.07*VL_(),i*.09));break;
  case 'sizzle':{const f=FR_();noise(.9,.22*VL_(),0,3800*f,'highpass');for(let i=0;i<6;i++)tone(2400*f+acaso()*1800,.04,'sine',.05*VL_(),acaso()*.8);break;}
  case 'wellwish':{const f=FR_();tone(1400*f,.18,'sine',.1*VL_(),0,null,700*f);tone(1050,.4,'sine',.09*VL_(),.15);[1568,2093,2637].forEach((q,i)=>tone(q,.3,'sine',.05*VL_(),i*.07+.3));break}}}
function blip(ch,p){if(!AU.c||!S||S.set.sfx<=0)return;const k=(ch.toLowerCase().charCodeAt(0)-97+26)%26,f=(190+((k*7)%12)*18)*p;tone(f,.055,'triangle',.07,0,null,f*1.12)}
const SCALES=[[0,2,4,7,9],[0,3,5,7,10],[0,2,4,5,7,9,11],[0,2,3,5,7,9,10]];
function musicTick(){const c=AU.c;if(!c||c.state==='suspended'||!S||document.hidden||S.set.music<=0||!AU.mus||!ativo)return;
  const h=clk().h,sid=songNow(),sg=sid&&SONG_BY[sid],tourK=isTour()?W.kind:'',bpm=sg?sg[4]:tourK==='tour_atoll'?116:tourK==='tour_caldera'?92:tourK?104:h>=22||h<5?64:h<9?80:h<17?96:76,spb=60/bpm/2;
  if(AU.next<c.currentTime)AU.next=c.currentTime+.05;
  // track-change bridge: a soft ascending motif smooths the cut between music tracks (house ↔ outdoors, gig start/end)
  const mkey=(sid||'')+'|'+(tourK||(W&&W.kind)||'');
  if(AU.lastSid!==undefined&&AU.lastSid!==mkey){const t0b=AU.next-c.currentTime;[523,659,784].forEach((f,i)=>tone(f*FR_(),spb*.8,'triangle',.035,t0b+i*spb*.45,AU.m))}
  AU.lastSid=mkey;
  while(AU.next<c.currentTime+.3){if(sg)playSong(AU.step,sg,AU.next-c.currentTime,spb);else if(tourK)playTourStep(AU.step,tourK,AU.next-c.currentTime,spb);else playStep(AU.step,h,AU.next-c.currentTime,spb);AU.next+=spb;AU.step++}}
// songs: seeded 64-step melody built once per song (Int8Array, -1 = rest); per step only tone() nodes are created
const SONG_MEL={},SPROG=[[0,3,4,0],[0,5,3,4],[0,4,5,3],[0,2,3,4]];
function songMel(g){let m=SONG_MEL[g[0]];if(!m){m=SONG_MEL[g[0]]=new Int8Array(64);for(let i=0;i<64;i++){const r=rngFor('song',g[5],i%64)();m[i]=r<.3&&i%4?-1:Math.floor(r*997)%8}}return m}
function sdeg(sc,root,i){const L=sc.length;return root+sc[((i%L)+L)%L]+12*Math.floor(i/L)}
function playSong(st,g,t0,spb){
  const sc=SCALES[g[2]],root=g[3],pr=SPROG[g[5]%4][Math.floor(st/8)%4],n=songMel(g)[st%64],v=inHouse()?.75:1;
  if(st%8===0)tone(mtof(sdeg(sc,root,pr)-24),spb*5,'triangle',.08*v,t0,AU.m);
  if(st%4===2)for(let k=0;k<3;k++)tone(mtof(sdeg(sc,root,pr+k*2)-12),spb*2.5,'triangle',.022*v,t0+k*.018,AU.m);
  if(n>=0){const f=mtof(sdeg(sc,root,pr+n));tone(f,spb*1.5,'triangle',.06*v,t0,AU.m);tone(f*2,spb*.5,'sine',.012*v,t0,AU.m)}
}
function playStep(st,h,t0,spb){
  const sc=SCALES[h%4],root=[57,55,53,52,50,48,55,57][h%8]+(G.scene==='house'?0:0),bar=Math.floor(st/8)%4,prog=[0,3,4,2][(bar+(h%3))%4],deg=i=>root+sc[((i%sc.length)+sc.length)%sc.length]+12*Math.floor(i/sc.length);
  const soft=inHouse()?.7:1,rain=isRaining()?.75:1;
  if(st%8===0){tone(mtof(deg(prog)-24),spb*6,'triangle',.09*soft,t0,AU.m);[0,2,4].forEach(k=>tone(mtof(deg(prog+k)-12),spb*7,'sine',.025*soft*rain,t0,AU.m))}
  if(st%8===4)tone(mtof(deg(prog+4)-24),spb*3,'triangle',.06*soft,t0,AU.m);
  const r=rngFor('mel',h,st%32,Math.floor(st/64)%2)();
  if(r<.5){const n=deg(prog+Math.floor(rngFor('mn',h,st%32)()*7));tone(mtof(n),spb*1.6,'triangle',.05*soft*rain,t0,AU.m);tone(mtof(n+12),spb*.8,'sine',.012,t0,AU.m)}
  if(st%4===2&&h>=8&&h<20)noise(.03,.02,t0,6000,'highpass',AU.m);
  if(meteorNight()&&(st%16===6)){const f=mtof(sdeg(sc,root,8+Math.floor(rngFor('ms',h,st%64)()*8)+12));tone(f,spb*.8,'sine',.018*soft,t0,AU.m);tone(f*2,spb*.4,'sine',.006,t0+.02,AU.m)}
  // meteor-night celestial theme: sub-bass drone each bar + a slow ascending pentatonic sweep each 8 bars (soft in quiet/calm mode)
  if(meteorNight()&&st%32===0)tone(mtof(deg(prog)-36),spb*12,'sine',(calm()?.014:.028)*soft,t0,AU.m);
  if(meteorNight()&&st%64===40){const base=sdeg(sc,root,12),seq=[0,2,4,7,9];seq.forEach((s,i)=>{const f=mtof(base+s);tone(f,spb*.9,'sine',.02*soft,t0+i*spb*.5,AU.m)})}
  // fishing tension: adaptive motif while the bobber is out (island only)
  const cs=G.cast;
  if(cs&&cs.st!=='fly'&&G.scene==='island'){const low=mtof(deg(prog)-36),hig=mtof(deg(prog+3)-36);
    if(cs.fish&&cs.fish.st!=='bite'&&st%4===0){tone(cs.fish.st==='nibble'?hig:low,spb*.7,'sine',.03*soft,t0,AU.m);noise(.02,.015,t0,7000,'highpass',AU.m)}
    else if(!cs.fish&&st%16===0){tone(low,spb*2,'sine',.028*soft,t0,AU.m);tone(hig,spb*1.2,'sine',.018*soft,t0+spb,AU.m)}}
}

/* ---------- per-island default music: each tour island gets its own fun generative theme (home keeps its hour-based tunes) ---------- */
const TOUR_MUSIC={
  tour:{sc:0,root:60,bass:.085,melP:.62,prog:[0,4,5,3],wave:'triangle'},
  tour_atoll:{sc:2,root:62,bass:.07,melP:.55,prog:[0,5,4,3],wave:'sine'},
  tour_caldera:{sc:1,root:48,bass:.1,melP:.42,prog:[0,3,5,4],wave:'triangle'}
};
function playTourStep(st,kind,t0,spb){
  const M=TOUR_MUSIC[kind]||TOUR_MUSIC.tour,sc=SCALES[M.sc],bar=Math.floor(st/8)%4,pr=M.prog[bar%M.prog.length],deg=i=>M.root+sc[((i%sc.length)+sc.length)%sc.length]+12*Math.floor(i/sc.length);
  if(st%8===0){tone(mtof(deg(pr)-24),spb*6,'triangle',M.bass,t0,AU.m);[0,2,4].forEach(k=>tone(mtof(deg(pr+k)-12),spb*7,'sine',.022,t0,AU.m))}
  if(st%8===4)for(let k=0;k<3;k++)tone(mtof(deg(pr+k*2)-12),spb*2,'triangle',.028,t0+k*.02,AU.m);
  if(kind==='tour_atoll'&&st%8===6)for(let k=0;k<3;k++)tone(mtof(deg(pr+k*2)-12),spb*2,'sine',.02,t0+k*.02,AU.m);
  if(kind==='tour_caldera'&&st%16===0)tone(mtof(deg(pr)-36),spb*4,'sine',.07,t0,AU.m);
  const r=rngFor('tmel',kind,st%32,Math.floor(st/128))();
  if(r<M.melP){const n=deg(pr+Math.floor(rngFor('tmn',kind,st%32)()*7)),f=mtof(n);
    tone(f,spb*(kind==='tour_atoll'?1.1:1.6),kind==='tour_atoll'?'sine':M.wave,.055,t0,AU.m);tone(f*2,spb*.6,'sine',.012,t0,AU.m);
    if(kind==='tour'&&rngFor('tgr',kind,st%32)()<.18)tone(mtof(n+2),spb*.5,'triangle',.03,t0+spb*.5,AU.m)}
  const cs=G.cast;
  if(cs&&cs.st!=='fly'){const low=mtof(deg(pr)-36),hig=mtof(deg(pr+3)-36);
    if(cs.fish&&cs.fish.st!=='bite'&&st%4===0){tone(cs.fish.st==='nibble'?hig:low,spb*.7,'sine',.03,t0,AU.m);noise(.02,.015,t0,7000,'highpass',AU.m)}
    else if(!cs.fish&&st%16===0){tone(low,spb*2,'sine',.028,t0,AU.m);tone(hig,spb*1.2,'sine',.018,t0+spb,AU.m)}}
}

/* =============================== AMBIENCE =============================== */
function ambiTick(){const c=AU.c;if(!c||c.state==='suspended'||!S||document.hidden||S.set.music<=0||!ativo||G.scene!=='island')return;
  if(!AU.a){AU.a=c.createGain();AU.a.connect(AU.am)}
  AU.a.gain.value=calm()?.12:.32;   // reduced-motion users get a quieter ambience bed (audio equivalent of quiet mode)
  // ocean wave swells: slow-attack noise every ~7 s (quiet in calm mode; rain/snow patter already covers it there)
  AU.wv=(AU.wv||0)+1;
  if(AU.wv%5===0&&weather()!=='rain'&&weather()!=='snow'){const wt=c.currentTime,wv=calm()?.018:.045,ws=c.createBufferSource(),wf=c.createBiquadFilter(),wg=c.createGain();
    ws.buffer=AU.nb;ws.loop=true;wf.type='lowpass';wf.frequency.value=420;wg.gain.setValueAtTime(.0001,wt);
    wg.gain.linearRampToValueAtTime(wv,wt+.7);wg.gain.exponentialRampToValueAtTime(.0005,wt+2.6);
    ws.connect(wf);wf.connect(wg);wg.connect(AU.a);ws.start(wt);ws.stop(wt+2.8)}
  const h=clk().h,w=weather(),R=acaso;
  if(w==='rain'||w==='snow'){noise(.3,w==='rain'?.05:.025,R()*.4,5200,'highpass',AU.a);if(R()<.3){const f=1800+R()*2400;tone(f,.12,'sine',.02,R()*.6,AU.a,f*.7)}return}
  if(h>=19||h<5){if(w==='sunny'&&R()<.75){const n=2+Math.floor(R()*3),f=4200+R()*900;for(let i=0;i<n;i++)tone(f+R()*200,.045,'sine',.016,i*.085,AU.a)}return}
  if(w==='sunny'&&h>=6&&h<18&&R()<.3){const f=2300+R()*700;tone(f,.09,'sine',.03,0,AU.a,f*1.3);tone(f*1.1,.08,'sine',.02,.1,AU.a,f*.85);return}
  if(w==='cloudy'&&R()<.5)noise(1.1,.035,R()*.5,380,'lowpass',AU.a);
  // event crowd murmur: soft human-texture bed during fireworks nights and gigs (quieter in calm/quiet mode)
  if((fireworksNight()||G.gig)&&R()<.85){const ct=c.currentTime,mv=calm()?.02:.05,cs=c.createBufferSource(),cf=c.createBiquadFilter(),cg=c.createGain();
    cs.buffer=AU.nb;cs.loop=true;cf.type='bandpass';cf.frequency.value=480+R()*160;cf.Q.value=.7;
    cg.gain.setValueAtTime(.0001,ct);cg.gain.linearRampToValueAtTime(mv,ct+.5);cg.gain.exponentialRampToValueAtTime(.0005,ct+1.6);
    cs.connect(cf);cf.connect(cg);cg.connect(AU.a);cs.start(ct);cs.stop(ct+1.7);
    if(R()<.12)tone(300+R()*220,.5,'sine',mv*.5,.3,AU.a,600+R()*300)}   // occasional distant cheer swell
}

/* =============================== INPUT =============================== */
let isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window;
// platform-aware control labels for tips and the Guide (keyboard text stays as it always was)
const CTL={tool:['Q ou R','🔧'],act:['Espaço','A'],phone:['tecla C','botão 📱'],wish:['tecla Y','botão 🌠'],any:['aperte uma tecla ou toque','toque na tela']};
const ctl=k=>CTL[k][isTouch?1:0];
const TOOL_KEYS={Digit1:'net',Digit2:'rod',Digit3:'shovel',Digit4:'axe',Digit5:'can',Digit6:'sling',Digit7:'bike',Digit8:'bike'};
function toggleBikeMount(){
  if(!S)return;
  const b1=S.inv.findIndex(s=>s&&s.id==='t_bike_stunt');
  const b0=S.inv.findIndex(s=>s&&s.id==='t_bike');
  const target=b1>=0?b1:(b0>=0?b0:-1);
  if(target>=0){
    if(S.eq===target){S.eq=-1;cancelCast();sfx('tool')}
    else{S.eq=target;cancelCast();sfx('bell');toast(`Na bicicleta! Pule com ${isTouch?'o botão 🦘':'Espaço'}! 🚲`)}
    uiDirty();
  }else{
    toast('Faça uma bicicleta na bancada para pedalar!');
  }
}
function endPhoto(){if(!G.photo)return;G.photo=false;document.body.classList.remove('photo');$('hud').hidden=false;if(isTouch)$('toque').hidden=false}
export function tecla(e){
  if(!ativo||!S)return;auInit();
  if(G.photo){endPhoto();return}
  if(PAN.open){if(e.key==='Tab'){e.preventDefault();trapTab(e.shiftKey);return}if(e.code==='Escape'||(e.code==='KeyI'&&PAN.kind==='inv')||(e.code==='KeyC'&&PAN.kind==='phone')){e.preventDefault();closePanel()}return}
  if(DLG.on){
    if(['Space','Enter','KeyE'].includes(e.code)){e.preventDefault();if(!e.repeat)dlgAdvance()}
    else if(DLG.choices&&DLG.shown>=DLG.full.length&&['ArrowDown','KeyS','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();const n=DLG.choices.length;DLG.sel=(DLG.sel+(e.code==='ArrowDown'||e.code==='KeyS'?1:n-1))%n;dlgDone();sfx('tool')}
    else if(DLG.choices&&/^Digit[1-4]$/.test(e.code)&&+e.code[5]<=DLG.choices.length){e.preventDefault();choose(+e.code[5]-1)}
    else if(e.code==='Escape'&&DLG.choices&&DLG.shown>=DLG.full.length)choose(DLG.choices.length-1);
    return}
  // a focused HUD button (reached via Tab / focus return) keeps native Space/Enter activation
  if((e.code==='Enter'||e.code==='Space')&&document.activeElement&&document.activeElement!==cv&&document.activeElement.tagName==='BUTTON')return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(e.code))e.preventDefault();
  keys.add(e.code);if(e.repeat)return;
  switch(e.code){
    case 'Space':case 'KeyE':case 'Enter':act();break;
    case 'KeyB':toggleBikeMount();break;case 'KeyH':hopBike();break;
    case 'KeyQ':cycleTool(-1);break;case 'KeyR':cycleTool(1);break;
    case 'KeyF':S.eq=-1;cancelCast();uiDirty();break;
    case 'KeyI':openInv();break;case 'Tab':e.preventDefault();openInv();break;
    case 'KeyC':openPhone();break;case 'KeyG':openPhone('map');break;case 'KeyN':toggleRadar();break;case 'KeyY':wish();break;case 'KeyO':photoMode(!document.body.classList.contains('photo'));break;
    default:if(TOOL_KEYS[e.code]&&!G.busy){const t=TOOL_KEYS[e.code];let best=-1;S.inv.forEach((s,i)=>{if(s&&IT[s.id].tool===t&&(best<0||s.id>S.inv[best].id))best=i});
      if(best>=0){S.eq=S.eq===best?-1:best;cancelCast();sfx(t==='bike'?'bell':'tool');uiDirty()}else toast(`Você não tem: ${({can:'regador',sling:'estilingue',bike:'bicicleta',net:'rede',rod:'vara de pesca',axe:'machado',shovel:'pá'})[t]||t}.`)}
  }
}
addEventListener('keyup',e=>keys.delete(e.code));
export const soltar=()=>{keys.clear();G.joy=null};
addEventListener('blur',soltar);
addEventListener('pointerdown',e=>{if(!ativo)return;auInit();if(G.photo&&!e.target.closest('#panel'))endPhoto()});
$('toolchip').onclick=()=>cycleTool(1);$('bWish').onclick=wish;
for(const [id,fn] of [['bBag',openInv],['bPhone',()=>openPhone()]])$(id).onclick=e=>{PAN.op=e.currentTarget;try{fn()}finally{PAN.op=null}};
$('bRadar').onclick=toggleRadar;
$('bPhoto').onclick=()=>photoMode(true);$('bPhotoExit').onclick=()=>photoMode(false);
$('bPhotoSave').onclick=()=>{try{render();cv.toBlob(b=>{if(!b)throw 0;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='vida-na-ilha.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)})}catch(e){toast('Não deu para salvar a foto neste navegador.')}};
$('bBike').onclick=toggleBikeMount;
{const stick=$('stick'),knob=$('knob');let jid=null;
  const moveJ=e=>{const r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),R=r.width/2-12,d=Math.hypot(dx,dy),m=Math.min(1,d/R),nx=d?dx/d:0,ny=d?dy/d:0;
    G.joy={x:nx,y:ny,m};knob.style.transform=`translate(${nx*m*R}px,${ny*m*R}px)`};
  stick.addEventListener('pointerdown',e=>{e.preventDefault();jid=e.pointerId;stick.setPointerCapture(jid);moveJ(e)});
  stick.addEventListener('pointermove',e=>{if(e.pointerId===jid)moveJ(e)});
  const endJ=e=>{if(e.pointerId!==jid)return;jid=null;G.joy=null;knob.style.transform=''};stick.addEventListener('pointerup',endJ);stick.addEventListener('pointercancel',endJ);
  const tap=(id,fn)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();fn()});
  tap('bA',()=>{if(DLG.on)dlgAdvance();else act()});tap('bT',()=>cycleTool(1));tap('bX',()=>{S.eq=-1;cancelCast();uiDirty()});
  tap('bB',()=>{G.runT=!G.runT;$('bB').classList.toggle('on',G.runT)});
  tap('bHop',()=>{const tool=eqTool();if(tool&&IT[tool.id].tool==='bike')hopBike();else toggleBikeMount()})}

/* =============================== LOOP =============================== */
let acc1=0,acc5=0,hudT=0;
function updateSky(dt){
  if(!inHouse()&&meteorNight()){G.starT=(G.starT==null?2:G.starT)-dt;if(G.starT<=0){G.starT=1.2+acaso()*4;stars.push({x:CW*(.15+acaso()*.85),y:CH*acaso()*.3,vx:-260-acaso()*200,vy:140+acaso()*80,t:0,l:.9,w:false});sfx('twinkle')}}
  for(const s of stars)s.t+=dt;prune(stars,tLive);
  if(fireworksNight()&&W===ISLE&&G.scene==='island'){G.fwT=(G.fwT==null?1:G.fwT)-dt;if(G.fwT<=0){G.fwT=.9+acaso()*1.2;
    bursts.push({x:(ISLE.plaza.x+.5+(acaso()-.5)*8)*TS,y:(ISLE.plaza.y-4-acaso()*4)*TS,t:0,l:1.5,n:18,r:40+acaso()*30,c:pick(acaso,['#ff8a8a','#ffd36a','#8ad4ff','#c79bff','#9bffb0'])});sfx('boom')}}
  for(const b of bursts)b.t+=dt;prune(bursts,tLive);
}
function wish(){if(!meteorNight()||inHouse()||G.busy)return;const s=stars.find(q=>!q.w);G.pose=.8;
  if(s){s.w=true;S.wishes++;stat('wishes');sparkle(G.px,G.py-40,8);toast('🌠 Pedido feito! Olhe a praia amanhã.');sfx('wish');
    const wd=dayIdx();if(S.flags.wishDay!==wd){S.flags.wishDay=wd;S.flags.wishN=0}const wn=++S.flags.wishN;
    if(wn===3){giveOrDrop('star',1);sparkle(G.px,G.py-40,14);toast('🌠 Três pedidos na mesma noite! Um pedaço de estrela caiu no seu bolso!','big')}}else toast('🙏 Espere uma estrela cadente e faça o pedido!')}
function step(dt){
  // menus, dialogs and cutscenes freeze hazards, bite timers and spawns; the world keeps animating
  const frozen=PAN.open||DLG.on||G.busy;updateDlg(dt);
  if(frozen)G.moving=false;else{updatePlayer(dt);
    const c=G.cast;if(c){c.t+=dt;c.dip=Math.max(0,c.dip-dt);if(c.st==='fly'&&c.t>=.35){c.st='float';splash(c.x,c.y,5);sfx('plop');for(const o of fishes)if(Math.hypot(o.x-c.x,o.y-c.y)<13)fleeFish(o)}}
    updateFish(dt);updateBugs(dt);updateDrifts(dt);updateFlies(dt);manageBalloons(dt);updateShots(dt)}
  updateVill(dt);updateParts(dt);updateSky(dt);
  if(G.shake>0)G.shake-=dt;
  if(G.tr&&!frozen&&!(G.fade>0)&&G.faint<=0&&(G.tr.t-=dt)<=0)endDerby();
  if(G.gig&&!frozen){const g=G.gig;if(!calm()&&(g.nt-=dt)<=0){g.nt=1;g.np++;const b=G.scene==='island'&&buskerHere();floatIcon(g.np%2?'🎵':'🎶',b?BUSKER.x:G.px,(b?BUSKER.y:G.py)-44)}if((g.t-=dt)<=0)endGig()}
  acc1+=dt;if(acc1>1){acc1=0;if(!frozen){manageFish();manageBugs();manageDrifts();manageFlies();festTick()}}
  acc5+=dt;if(acc5>5){acc5=0;if(processDays()){toast(`☀️ Um novo dia começou em ${S.island}!`,'big');G.vact=null;notes()}}
  hudT-=dt;if(hudT<=0||uiD){hudT=.2;uiD=false;updateHUD()}
  updateCam(dt);
}
const quiet=f=>{try{const p=f();if(p&&p.catch)p.catch(()=>{})}catch(e){}};   // audio state promises may reject (autoplay policy): ignore
function notes(){
  const f=S.flags;if(f.rotNote){toast(`🥔 Batatas-do-sol estragadas: ${f.rotNote}...`);f.rotNote=0}
  if(f.starNote){toast('⭐ Apareceram pedaços de estrela na praia!');f.starNote=0}
  if(f.hybridNote){toast(`🌸 Nasceu uma flor de cor nova: ${f.hybridNote}!`);f.hybridNote=0}
  if(f.moved){toast(`🏡 ${f.moved} agora mora em ${S.island}!`,'big');f.moved=0}
  if(f.leaveN){toast(`⏳ Bichos que você ainda não pegou e vão embora neste mês: ${f.leaveN}.`);f.leaveN=0}
  if(S.mail.some(m=>!m.read))toast('📬 Chegou carta!');
}

/* =============================== TITLE / BOOT =============================== */
const HAIRSTYLES=[['swept','💇 Penteado'],['spiky','⚡ Espetado'],['crop','✂️ Curto'],['long','🌺 Longo'],['ponytail','🎀 Rabo de cavalo'],['fade','💈 Degradê'],['curly','🌀 Cachos em cima'],['mohawk','🦔 Moicano'],['braids','🪢 Tranças'],['bun','🍩 Coque'],['twintails','🎎 Maria-chiquinha'],['sidepart','💇 De lado'],['locs','🧶 Dreads'],['spacebuns','🐻 Dois coques'],['waves','🌊 Longo ondulado'],['afro','🌍 Black power'],['curtains','🎭 Franja aberta'],['shaggy','🦁 Bagunçado'],['halfup','👸 Meio preso'],['bald','🦲 Careca']];
// customization batch 2 (2026-10-30): look-selectable glasses, hats and eye colors (worn clothing still wins in drawPerson)
const GLASSES=[['round','👓 Redondos'],['square','🟦 Quadrados'],['star','⭐ Estrela'],['heart','💗 Coração'],['aviator','🛩️ Aviador'],['cateye','🐱 Gatinho'],['shades','🕶️ Escuros'],['rimless','💎 Sem aro']];
const HATS=[['cap','🧢 Boné'],['sunhat','👒 Chapéu de sol'],['beanie','🧶 Gorro'],['tophat','🎩 Cartola'],['flowercrown','🌸 Coroa de flores'],['beret','🎨 Boina'],['cowboy','🤠 Vaqueiro'],['party','🎉 Chapéu de festa']];
const EYES=[['brown','Castanhos','#4a2e1c'],['hazel','Avelã','#8a6d2f'],['green','Verdes','#2e7d4f'],['blue','Azuis','#2f5d8a'],['gray','Cinza','#6b7280']];
const EYE_COL={};EYES.forEach(([id,,c])=>EYE_COL[id]=c);
const look={skin:SKINS[4],hair:HAIRS[0],shirt:SHIRTS[4],hairStyle:'swept',glasses:'round',hat:'none',eyes:'brown'};
function styleChips(){const el=$('swStyle');if(!el)return;el.innerHTML=HAIRSTYLES.map(([id,n])=>`<button type="button" class="hchip${look.hairStyle===id?' on':''}" data-hs="${id}">${n}</button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button[data-hs]');if(!b)return;look.hairStyle=b.dataset.hs;[...el.children].forEach(x=>x.classList.toggle('on',x===b));drawPreview()}}
function glassChips(){const el=$('swGlass');if(!el)return;const cur=look.glasses||'round';el.innerHTML=[['none','🚫 Nenhum'],...GLASSES].map(([id,n])=>`<button type="button" class="hchip${cur===id?' on':''}" data-g="${id}">${n}</button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button[data-g]');if(!b)return;look.glasses=b.dataset.g;[...el.children].forEach(x=>x.classList.toggle('on',x===b));drawPreview()}}
function hatChips(){const el=$('swHat');if(!el)return;const cur=look.hat||'none';el.innerHTML=[['none','🚫 Sem chapéu'],...HATS].map(([id,n])=>`<button type="button" class="hchip${cur===id?' on':''}" data-ht="${id}">${n}</button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button[data-ht]');if(!b)return;look.hat=b.dataset.ht;[...el.children].forEach(x=>x.classList.toggle('on',x===b));drawPreview()}}
function eyeSwatches(){const el=$('swEyes');if(!el)return;const cur=look.eyes||'brown';el.innerHTML=EYES.map(([id,n,c])=>`<button type="button" style="--c:${c}" data-e="${id}" aria-label="Olhos: ${n}" class="${cur===id?'on':''}"></button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button[data-e]');if(!b)return;look.eyes=b.dataset.e;[...el.children].forEach(x=>x.classList.toggle('on',x===b));drawPreview()}}
function swatches(id,list,key){const el=$(id);el.innerHTML=list.map(c=>`<button type="button" style="--c:${c}" data-c="${c}" aria-label="cor ${c}" class="${look[key]===c?'on':''}"></button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;look[key]=b.dataset.c;[...el.children].forEach(x=>x.classList.toggle('on',x===b));drawPreview()}}
function defWk(){const w={hat:null,top:'cl_flannelblue',bot:'cl_pantschestnut',shoe:'cl_sneakblack',acc:'cl_glassround'},k={s:0};
  for(const sl of WEAR_SLOTS){const id=w[sl],it=id&&(IT[id]||IT['cl_'+id]);k[sl]=id||null;k[sl+'C']=it?it.col:null;k[sl+'D']=it?shade(it.col,-45):null;k[sl+'S']=it?it.shape:null}
  k.topC=look.shirt;k.topD=shade(look.shirt,-45);return k}
function drawPreview(){const c=$('preview'),g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(3,0,0,3,0,0);
  // creator preview: the default outfit's glasses step aside so the Glasses chips show — exactly one pair, never two
  let w;if(S)w=wearK();else{w=defWk();if(w.accS==='glasses'||w.accS==='shades'){w.acc=null;w.accC=null;w.accD=null;w.accS=null}}
  drawPerson(g,21,46,look,0,1,0,false,{wk:w})}
function mostrar(){
  $('hud').hidden=false;document.body.classList.toggle('touch',isTouch);document.body.classList.toggle('gincana',!!S.gincana);
}
function startGame(isNew){
  ativo=true;mostrar();
  resize();applyCalm();G.snapCam=true;updateCam(1);G.stung=S.flags.stung?1:0;cv.focus({preventScroll:true});auInit();if(S.gincana)return;
  if(isNew)convo(async()=>{await say(CLERK,`Boas-vindas a ${S.island}, ${S.name}! Eu sou a Zélia, da Prefeitura.`);
    await say(CLERK,'Sua barraca já está montada! A ilha segue o relógio de verdade: cada hora e cada estação traz algo novo.');
    await say(CLERK,isTouch?`Aqui estão uma rede e uma vara para começar. Toque em ${ctl('tool')} para trocar de ferramenta e em ${ctl('act')} para usar.`:'Aqui estão uma rede e uma vara para começar. Q e R trocam de ferramenta, e Espaço usa.');
    await say(CLERK,'Olhe o correio, venda o que achar na loja do Bento e leve seus achados para a coruja do museu. Divirta-se!');
    toast(`🌊 Dica: abra o celular (${ctl('phone')}) para ver as tarefas do dia.`)});
  else{toast(`Que bom ver você de novo em ${S.island}, ${S.name}!`);notes()}
}

/* =============================== PARA O JOGO.TS =============================== */
const limpar=()=>{for(const a of [fishes,bugs,balloons,parts,shots,stars,bursts])a.length=0;for(const d of drifts)d.on=false;for(const f of flies)f.on=false;
  keys.clear();for(const k in HUDC)delete HUDC[k];$('toasts').innerHTML='';$('cap').hidden=true;if(PAN.open){PAN.resolve=null;closePanel()}DLG.on=false;DLG.res=null;$('dlg').hidden=true;endPhoto();
  Object.assign(G,{t:0,joy:null,cast:null,busy:false,faint:0,fade:0,stung:0,hopZ:0,hopVy:0,pose:0,swing:0,shake:0,balT:null,starT:null,pT:-9,vact:null,tr:null,gig:null,vh:null,tour:null,avPorta:-9,runT:false,evK:-1});
  $('bB').classList.remove('on');P=null;acc1=acc5=hudT=0};
/** A ilha guardada, ou nulo. Defeituosa, tenta a copia. */
export function guardada(){for(const k of [SAVE_KEY,BAK_KEY])try{const j=localStorage.getItem(k),x=j&&JSON.parse(j);if(okSave(x))return {json:j,nome:x.name,ilha:x.island,look:x.look}}catch(e){}return null}
export function continuar(){const g=guardada();if(!g)return false;limpar();loadFrom(g.json);startGame(false);return true}
export function novaIlha(o){limpar();newGame({hemi:'S',...o});startGame(true)}
/** Ilha igual para todos: mesma semente, dia e hora. As ferramentas nao quebram, e ha mais coisas para achar. */
export function gincana({semente,quando,look:l,nome,ilha}){
  limpar();S={gincana:quando,timeOff:0,set:{rm:null},hemi:'S'};const g=quando;
  S=newState({name:nome||'Ilhéu',island:ilha||'Lagoinha',hemi:'S',look:l||Object.assign({},look),semente});S.gincana=g;S.set.ts=3;
  ISLE=genWorld(S.seed,'island');W=ISLE;
  const r=rngFor(S.seed,'vill'),vhs=ISLE.B.map((b,i)=>b.t==='vh'?i:-1).filter(i=>i>=0);
  S.vill=shuffle(r,VPOOL.map((_,i)=>i)).slice(0,4).map((p,k)=>({p,h:vhs[k],fr:5,td:-1,gd:-1,req:null,gifts:[]}));
  S.lastDay=dayIdx();dailyRefresh(S.lastDay);S.tasks=[];S.mail=[];S.dly.wasp=[];S.flags.bless={k:'bounty',day:S.lastDay};for(const k of ['tipFly','tipForage','tipBottle','tipStar','catTip','leaveNote','mailFull'])S.flags[k]=1;
  const q=rngFor(S.seed,'gincana'),put=(pred,o)=>{const t=randTile(ISLE,q,pred);if(t)ISLE.obj[t[1]*ISLE.W+t[0]]=o},gr=(x,y,t,o)=>t===T_GRASS&&!o,ar=(x,y,t,o)=>t===T_SAND&&!o;
  for(let k=0;k<9;k++)put(gr,{k:'dig',t:'fossil'});for(let k=0;k<9;k++)put(ar,{k:'dig',t:'clam'});for(let k=0;k<22;k++)put(ar,{k:'it',id:wpick(q,SHELLS,x=>x[4])[0],q:1,b:1});
  S.invSize=80;S.inv=new Array(80).fill(null);[['t_net0'],['t_rod0'],['t_sho0'],['t_axe0']].forEach(([id],i)=>{S.inv[i]={id,q:1,d:IT[id].dur}});S.eq=0;
  const c=ISLE.plaza;G.scene='island';G.px=(c.x+.5)*TS;G.py=(c.y+2.5)*TS;G.fx=0;G.fy=1;
  if(!canStand(G.px,G.py)){const h=ISLE.B.find(b=>b.t==='home');G.px=(h.door.x+.5)*TS;G.py=(h.door.y+1.6)*TS}
  manageFish();for(let k=0;k<8;k++)manageBugs();startGame(false)}
/** Um passo do mundo, em segundos. */
export function passo(dt){if(!S)return;if(S.gincana)for(const s of S.inv)if(s&&IT[s.id].dur)s.d=IT[s.id].dur;G.t+=dt;step(dt)}
export {render as desenhar,save as guardar,photoMode,cycleTool as trocar,act as agir,openInv,openPhone,wish,toggleBikeMount,sfx,toast,floatIcon};
export function medir(n){NITIDEZ=n;resize();render()}
/** Verdadeiro se havia menu, conversa ou foto aberta, e o Esc serviu para isso. */
export function voltar(){if(G.photo){endPhoto();return true}if(document.body.classList.contains('photo')){photoMode(false);return true}if(PAN.open){closePanel();return true}
  if(DLG.on&&DLG.choices&&DLG.shown>=DLG.full.length){choose(DLG.choices.length-1);return true}return false}
/** Conversa, menu ou cena: o relogio da gincana espera. */
export const parado=()=>PAN.open||DLG.on||G.busy;
export const menuAberto=()=>PAN.open?$('pWin'):DLG.on?$('dlg'):null;
export const falar=()=>{if(DLG.on)dlgAdvance()};
export function fechar(){ativo=false;limpar();S=null;document.body.classList.remove('touch','photo','gincana','calm','radarOn')}
export function porToque(x){isTouch=x;if(ativo)document.body.classList.toggle('touch',x)}
export const joy=v=>{G.joy=v};
export const correr=v=>{G.runT=v};
export function volume(v,preso){AU.vol=v;AU.preso=preso;if(!preso&&ativo)auInit();const c=AU.c;if(!c)return;AU.g.gain.setTargetAtTime(v,c.currentTime,.02);quiet(()=>preso?c.suspend():c.resume())}
/** A chave Musica da pausa. Sem valor, so diz se ha musica. Ligar com o volume dela no zero volta ao de fabrica. */
export function musica(x){if(x!==undefined){AU.mus=x;quiet(()=>localStorage.setItem('vida-na-ilha.musica',x?'sim':'nao'));if(x&&S&&S.set.music<=0)S.set.music=.45;applyVol()}return AU.mus&&!(S&&S.set.music<=0)}
export const ouvir=o=>Object.assign(AVISA,o);
export const ganhou=n=>{G.ganhou=n};
/** O que a pessoa ja fez nesta ilha, para as conquistas. */
export const conta=()=>S?{...S.stats,estrelas:S.bloom.best|0,casa:S.houseLv|0,amigos:S.vill.filter(v=>v.fr>=60).length,especies:Object.keys(S.pedia.fish).length+Object.keys(S.pedia.bug).length,doados:Object.values(S.don).reduce((n,x)=>n+Object.keys(x).length,0),dias:S.stats.days|0}:{};
export const eu=()=>S&&({nome:S.name,ilha:S.island,look:S.look,moedas:S.coins,pontos:S.pts});
/** A ficha do personagem, na primeira vez. */
export function ficha(){swatches('swSkin',SKINS,'skin');swatches('swHair',HAIRS,'hair');swatches('swShirt',SHIRTS,'shirt');styleChips();glassChips();hatChips();eyeSwatches();drawPreview()}
export const aparencia=()=>Object.assign({},look);
$('fileIn').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>3e6){toast('Esse arquivo é grande demais para ser uma ilha.');return}
  try{const m=lerMundo(await f.text());if(!m||m.mundo!=='vida-na-ilha')throw 0;limpar();loadFrom(m.texto);save();startGame(false);toast('Ilha aberta!')}catch(err){toast('Esse arquivo não é uma ilha guardada.')}};
/** So para os testes e os roteiros de imagem. */
export const interno={act,render,foto(z,x,y){Z=z;EMO.clear();P=null;G.cam.x=clamp(x-CW/z/2,0,W.W*TS-CW/z);G.cam.y=clamp(y-CH/z/2,0,W.H*TS-CH/z);render()},get S(){return S},get W(){return W},get ISLE(){return ISLE},G,AU,IT,FISH,BUGS,TS,fishes,bugs,balloons,keys,terAt,objAt,blockedTile,canStand,isWaterT,openShop,openMuseum,openHall,openMail,startTour,returnHome,enterHouse,exitHouse,stat,addItem,giveOrDrop,setObj,updBloom,learn,craft,processDays,spawnBug,spawnFishAt,PAN,DLG,computeHint,clk,APPS,VPOOL,villActors,talkTo,newGame,serialize,RECIPES,SHOP_RECIPES,weather,events};
