// The short captions are visual cues. No cart names or instructions.
// A comparison can be discovered in either order. Stable keys survive
// changes to the running order, to the models and to the captions.
export const tells={
 coffeeCup:['Copo de papel','Luva parda e emenda'],
 foamCup:['Copo de isopor','Granulado e fosco'],
 coldCup:['Copo plástico','Transparente e frisado'],
 mug:['Caneca','Alça grande'],
 coinCell:['Pilha de botão','Dois sinais de +'],
 lid:['Tampa de pote','Selo de estrela'],
 tuna:['Lata de sardinha','Borda prateada funda'],
 cupLid:['Tampa de copo','Bico para beber'],
 pieTin:['Marmita','Borda larga frisada'],
 pen:['Caneta','Presilha e ponta'],
 vape:['Cigarro eletrônico','Ponta preta com luz'],
 fork:['Garfo vegetal','Um garfo com folha'],
 utensils:['Talheres','Par azul cruzado'],
 toy:['Carrinho','Duas listras'],
 robot:['Carrinho elétrico','Antena com luz'],
 silver:['Garrafa','Tampa azul e gargalo'],
 silverCan:['Lata prateada','Lacre achatado'],
 juice:['Caixinha','Topo dobrado quadrado'],
 chips:['Salgadinho','Estufado, pontas seladas'],
 foil:['Papel-alumínio','Bola cheia de faces'],
 bag:['Sacola','Duas alças moles'],
 spray:['Borrifador','Gatilho comprido'],
 aerosol:['Aerossol','Válvula redonda'],
 paint:['Lata de tinta','Alça de arame'],
 bucket:['Balde','Alça verde alta'],
 foam:['Isopor','Recortes brancos'],
 takeaway:['Delivery','Bandeja escura'],
 eggCarton:['Caixa de ovos','Fileira de pés'],
 clamshell:['Bandeja','Transparente, selo roxo'],
 milkCarton:['Caixa de leite','Telhado dobrado'],
 soupCarton:['Caixa de molho','Lados vermelhos'],
 jug:['Galão','Tampa e alça lateral'],
 film:['Plástico-bolha','Bolinhas na borda'],
 sticky:['Bloco','Folha amarela enrolada'],
 pin:['Broche','Sensor preto'],
 powerbank:['Carregador','Raio e portas USB'],
 laptopBattery:['Bateria','Contatos dourados'],
 phone:['Celular','Tela acesa'],
 magazine:['Revista','Folhas curvadas'],
 nineVolt:['9 V','Dois encaixes de metal'],
 headset:['Óculos virtuais','Um visor largo'],
 goggles:['Óculos','Duas lentes redondas'],
 tub:['Iogurte','Tampa de encaixe'],
 pot:['Vaso','Borda laranja'],
 tin:['Lata de milho','Frisos no metal'],
 pet:['Garrafa de água','Gargalo comprido'],
 sport:['Squeeze','Bico de beber'],
 soda:['Refrigerante PET','Ombros verdes'],
 can:['Lata','Pontas redondas de metal'],
 seltzer:['Água com gás','Lados altos e lisos'],
 energy:['Energético','Topo de metal plano'],
 cableCar:['Bondinho','Janelas e trilhos'],
 juicer:['Espremedor','Cone laranja'],
 parcel:['Pacotinho','Etiqueta branca']
};
const pairs=[
 ['coffeeCup','foamCup'],['coffeeCup','coldCup'],['foamCup','coldCup'],['mug','coffeeCup'],['mug','coldCup'],
 ['coinCell','lid'],['coinCell','tuna'],['cupLid','lid'],['cupLid','coinCell'],['cupLid','tuna'],['cupLid','pieTin'],
 ['pen','vape'],['fork','utensils'],['toy','robot'],['silver','silverCan'],['juice','chips'],['foil','bag'],
 ['spray','aerosol'],['paint','bucket'],['foam','takeaway'],['foam','eggCarton'],['foam','clamshell'],
 ['eggCarton','clamshell'],['eggCarton','takeaway'],['milkCarton','jug'],['soupCarton','jug'],
 ['film','takeaway'],['film','clamshell'],['sticky','pin'],['powerbank','takeaway'],['laptopBattery','takeaway'],
 ['phone','magazine'],['nineVolt','juice'],['headset','goggles'],['tub','tin'],['pot','tin'],
 ['pot','coffeeCup'],['tub','coffeeCup'],['pet','can'],['soda','can'],['soda','seltzer'],['sport','energy'],
 ['jug','juicer'],['cableCar','parcel'],['cableCar','toy']
];
export const comparisons=pairs.map(([a,b])=>({id:a+'-'+b,a,b}));
export const compareByType=new Map();
for(const pair of comparisons)for(const type of [pair.a,pair.b]){
 if(!compareByType.has(type))compareByType.set(type,[]);
 compareByType.get(type).push(pair);
}
export function difference({a,b},portrait){
 return [a,b].map(k=>{
  const [what,tell]=tells[k];
  return '<div class="sample-pair"><span>'+portrait(k)+'</span><b>'+what+'</b><small>'+tell+'</small></div>';
 }).join('');
}
