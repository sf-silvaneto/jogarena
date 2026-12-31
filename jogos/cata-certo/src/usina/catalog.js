// The belt, replay, studio portraits and report all use this one registry.
// The first 22 models retain their old IDs to preserve the player's book.
import {petBottle,jug,tub} from './props/plastic.js';
import {paper,box} from './props/paper.js';
import {bag,hanger,hose,lights} from './props/wraps.js';
import {aa,powerbank,vape} from './props/batteries.js';
import {mug,foam,clog} from './props/trash.js';
import {duck,bowling,juicer,trophy,keyboard,lanyards} from './props/finds.js';
import {can} from './props/cans.js';
import * as metal from './props/metal.js';
import * as plastic from './props/molding.js';
import * as print from './props/print-shop.js';
import * as mixed from './props/mixed.js';
import * as tech from './props/circuits.js';
import * as local from './props/haight.js';

// A flat object can be tilted a little farther in the book to show its face.
const flat=new Set('lid pieTin tuna cupLid mail paper magazine cardboard wrapping sticky pitch pen fork bands utensils keyboard lanyards powerbank phone coinCell laptopBattery pin'.split(' '));
const tangles=new Set(['bag','hose','hanger','lights']);
const kinds={};
function shelf(cat,rows){
 for(const [key,shift,name,model,fact,cap,why] of rows){
  const make=(choice,display)=>{
   const source=model(choice,display);
   return {obj:source.obj||source,name};
  };
  kinds[key]={name,cat,shift,make,fact,cap,why,flat:flat.has(key),wraps:tangles.has(key)};
 }
}
shelf('can',[
 ['can',1,'Lata de refrigerante',can],
 ['seltzer',1,'Lata de água com gás',metal.seltzer],
 ['tallboy',3,'Latão',metal.tallboy],
 ['crushed',3,'Lata amassada',metal.crushed],
 ['energy',3,'Lata de energético',metal.energy],
 ['tin',3,'Lata de milho',metal.tin],
 ['tuna',3,'Lata de sardinha',metal.tuna],
 ['aerosol',5,'Aerossol vazio',metal.aerosol],
 ['pieTin',3,'Marmita de alumínio',metal.pieTin,'foil'],
 ['foil',3,'Bola de papel-alumínio',metal.foil,'foil'],
 ['paint',5,'Lata de tinta seca',metal.paintCan,'paint'],
 ['lid',3,'Tampa de pote',metal.lid],
 ['silverCan',4,'Lata prateada',metal.silverCan]
]);
shelf('plastic',[
 ['pet',1,'Garrafa de água',petBottle,'caps'],
 ['soda',1,'Garrafa PET de 2 L',plastic.soda,'caps'],
 ['sport',3,'Squeeze',plastic.sport,'caps'],
 ['silver',4,'Garrafa prateada',plastic.silver,'caps'],
 ['spray',5,'Borrifador',plastic.spray],
 ['detergent',5,'Galão de sabão',plastic.detergent],
 ['jug',2,'Galão de leite',jug],
 ['tub',2,'Pote de iogurte',tub],
 ['clamshell',2,'Bandeja de morango',plastic.clamshell],
 ['takeaway',2,'Caixa de delivery',plastic.takeaway],
 ['cupLid',2,'Tampa plástica',plastic.cupLid,'cups'],
 ['coldCup',2,'Copo plástico',plastic.coldCup],
 ['pot',4,'Vaso plástico',plastic.pot,'rigid'],
 ['toy',4,'Carrinho de plástico',plastic.toy,'rigid'],
 ['utensils',4,'Talheres plásticos',plastic.utensils,'rigid'],
 ['bucket',5,'Balde',plastic.bucket]
]);
shelf('paper',[
 ['paper',1,'Jornal',paper],
 ['box',1,'Caixa de encomenda',box],
 ['parcel',1,'Pacotinho',print.parcel],
 ['movingBox',5,'Caixa de mudança',print.movingBox],
 ['cardboard',1,'Papelão dobrado',print.cardboard],
 ['magazine',2,'Revista',print.magazine],
 ['mail',2,'Panfletos',print.mail],
 ['cereal',2,'Caixa de cereal',print.cereal],
 ['eggCarton',2,'Caixa de ovos',print.eggCarton],
 ['paperBag',2,'Saco de papel',print.paperBag],
 ['shoeBox',5,'Caixa de sapato',print.shoeBox],
 ['tube',5,'Tubo de papelão',print.tube],
 ['juice',4,'Caixinha de suco',print.juice,'cartons'],
 ['milkCarton',4,'Caixa de leite',print.milkCarton,'cartons'],
 ['soupCarton',4,'Caixa de molho',print.soupCarton,'cartons'],
 ['coffeeCup',2,'Copo de café de papel',print.coffeeCup,'cups'],
 ['sticky',7,'Bloco adesivo',print.sticky],
 ['wrapping',6,'Papel de presente',print.wrapping],
 ['shredded',6,'Papel picado',print.shredded,'shredded']
]);
shelf('trash',[
 ['bag',2,'Sacola plástica',bag,'film'],
 ['chips',3,'Pacote de salgadinho',mixed.chips,'mylar'],
 ['film',3,'Plástico-bolha',mixed.film,'film'],
 ['foam',2,'Isopor de embalagem',foam,'foam'],
 ['foamCup',2,'Copo de isopor',mixed.foamCup,'foam'],
 ['mug',2,'Caneca de louça',mug,'ceramic'],
 ['hanger',4,'Cabide',hanger,'hanger'],
 ['hose',5,'Mangueira',hose],
 ['lights',6,'Pisca-pisca',lights],
 ['pen',7,'Caneta',mixed.pen],
 ['bands',5,'Elásticos',mixed.bands],
 ['fork',4,'Garfo “compostável”',mixed.fork,'compostable'],
 ['umbrella',5,'Guarda-chuva quebrado',mixed.umbrella],
 ['clog',5,'Tamanco de borracha',clog],
 ['bow',6,'Laço de presente',mixed.bow]
]);
shelf('battery',[
 ['aa',4,'Pilhas AA',aa,'cells'],
 ['nineVolt',4,'Bateria 9 V',tech.nineVolt,'cells'],
 ['coinCell',4,'Pilhas de botão',tech.coinCell,'cells'],
 ['powerbank',4,'Carregador portátil',powerbank,'cells'],
 ['vape',7,'Cigarro eletrônico',vape,'cells'],
 ['phone',4,'Celular velho',tech.phone,'cells'],
 ['laptopBattery',6,'Bateria de notebook',tech.laptopBattery,'cells'],
 ['robot',4,'Carrinho elétrico',plastic.robot,'cells']
]);
// Finds have a punchline plus an explanation specific to this object on
// the hand-sort line. Only the separate fact index teaches curbside rules.
function find(key,day,name,make,cat,cap,why,cell=false){
 shelf(cat,[[key,day,name,make,cell?'cells':undefined,cap,why]]);
}
find('bowling',5,'Bola de boliche',bowling,'trash','Mais uma e o Marco abre um boliche.','Miolo de resina maciça');
find('duck',5,'Patinho de borracha',duck,'trash','Aposentado após 14 mil horas caçando bugs.','Borracha, sem motor');
find('juicer',5,'Espremedor com Wi-Fi',juicer,'trash','Ficaram com o motor. E com a senha do Wi-Fi.','Carcaça vazia com pés de borracha');
find('trophy',5,'Troféu de fundador',trophy,'trash','“Fundador mais ou menos do ano.” Alguém mudou de ramo.','Materiais misturados');
find('keyboard',7,'Teclado mecânico',keyboard,'battery','O escritório ficou mais silencioso.','Tem placa de circuito');
find('lanyards',7,'Crachás de evento',lanyards,'trash','O congresso contra congressos foi cancelado.','Tecido e presilhas');
find('goggles',5,'Óculos de carnaval',local.goggles,'trash','Ainda no clima do bloco da manhã.','Elástico e plástico');
find('horn',5,'Buzina de bicicleta',local.horn,'trash','Dava para ouvir a três quarteirões.','Borracha e metal');
find('cableCar',5,'Bondinho de enfeite',local.cableCar,'trash','Sem fila para subir o morro.','Madeira pintada');
find('seal',5,'Foca de pelúcia',local.seal,'trash','Pegou o ônibus errado.','Tecido com enchimento');
find('wheel',5,'Roda de hoverboard',tech.wheelUnit,'battery','Equilíbrio nunca foi o forte.','Bateria no cubo',true);
find('headset',6,'Óculos de realidade virtual',tech.headset,'battery','Agora o Marco tem casa própria (virtual).','Tem bateria recarregável',true);
find('hoodie',7,'Moletom de startup',local.hoodie,'trash','404. Empregador não encontrado.','Tecido e cordão');
find('pitch',7,'Apresentação para investidor',local.pitch,'paper','O gráfico que só sobe era o slide dois.','Encadernação só de papel');
find('pin',7,'Broche de IA',tech.pin,'battery','“Desculpe, não consigo me separar sozinho.”','Tem uma bateria dentro',true);
export const TYPES=kinds;
export const variants=Object.fromEntries(Object.keys(kinds).map(k=>[k,({pet:3,tub:2,paper:2})[k]||1]));
