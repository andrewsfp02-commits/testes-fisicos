/* Kinetra · Salto no chão: análise com referências e treino de 6 semanas (fase 3, versão 37)
   Recebe os resultados salvos do atleta (salto com os dois pés e com uma perna), a idade, o sexo
   e a classificação feita no index.html (Koivunen et al., 2026). Devolve a análise em HTML
   (tela) e em texto (botão Copiar), e o treino escolhido pelo perfil:
   - força de base, se o salto com os dois pés estiver na faixa Abaixo da média ou Média;
   - potência (pliometria), se estiver de Acima da média para cima;
   - + perna fraca, se a assimetria for grande ou muito grande e maior que a variação dos saltos;
   - ajustes por idade: menos de 12 anos (peso do corpo, brincadeira), 12 a 17 (cargas leves,
     sem salto em profundidade), 50 ou mais (sem salto em profundidade, menos séries, mais descanso).
   Referências (lista FONTES abaixo):
   - Read et al., J Athl Train 2021;56(1):46-53: 203 jogadores profissionais de futebol, 24 anos,
     plataforma de força, mãos no quadril: salto com os dois pés ~34,8 cm; com uma perna ~17,4 cm
     (média dos quartis da tabela 3); faixas de assimetria do salto com uma perna.
   - Markovic, Br J Sports Med 2007;41(6):349-55: pliometria melhora o CMJ em 8,7% em média.
   - de Villarreal et al., J Strength Cond Res 2009;23(2):495-506: mais de 10 semanas e 20 sessões,
     mais de 50 saltos por sessão e misturar tipos de salto dão os maiores ganhos.
   - Zhang et al., Front Physiol 2023;14:1128250: treino em uma perna melhora mais o salto.
   - Sun et al., Front Physiol 2025;16:1551523: pliometria em uma perna reduz a assimetria
     (programas de 6 a 10 semanas, 1 ou 2 sessões por semana).
   - Potach e Chu, Essentials of Strength Training and Conditioning (NSCA), pliometria: 80 a 100
     contatos por sessão para iniciantes, 48 a 72 h entre sessões. */
(function(root){'use strict';
const f1=(x,d=1)=>(+x).toFixed(d).replace('.',',');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dm=s=>/^\d{4}-\d\d-\d\d/.test(s||'')?s.slice(8,10)+'/'+s.slice(5,7):'';
// distribuição normal acumulada (Abramowitz e Stegun 7.1.26), para o percentil da classificação
const Phi=z=>{const t=1/(1+.3275911*Math.abs(z)/Math.SQRT2),y=1-(((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t)*Math.exp(-z*z/2);return z>=0?(1+y)/2:(1-y)/2};
const PRO={bi:34.8,uni:17.4};// futebol profissional, Read et al. 2021

/* exercícios: nome e como fazer */
const EX={
  pogo:['Saltitos no lugar','saltos curtos e rápidos só com o tornozelo, joelhos quase retos, pouco tempo no chão'],
  cmj:['Salto vertical','igual ao teste: agacha rápido e salta o mais alto possível; cai macio e para'],
  caixote:['Salto no caixote','salta e cai em cima de um caixote firme (40 a 60 cm); desce andando'],
  horiz:['Salto em distância parado','salta para a frente o mais longe possível com os dois pés, cai e segura 2 s'],
  drop:['Salto em profundidade','desce (sem pular) de um caixote de 30 a 40 cm e, ao tocar o chão, salta o mais rápido e alto possível'],
  barreira:['Saltos sobre barreiras','5 barreiras ou cones de 30 a 50 cm em fila, saltos seguidos com pouco tempo no chão'],
  bound:['Saltos alternados','passadas longas saltando de uma perna para a outra, por 20 m'],
  cmj1:['Salto vertical em uma perna','igual ao teste de uma perna: a outra dobrada atrás, cai na mesma perna e segura'],
  hop:['Salta e para em uma perna','salta para a frente numa perna e segura a aterrissagem 2 s, joelho alinhado com o pé'],
  lateral:['Saltos laterais (patinador)','salta de lado, de uma perna para a outra, e segura 1 s em cada'],
  hop3:['3 saltos seguidos em uma perna','três saltos para a frente na mesma perna, o último com parada'],
  agach:['Agachamento','com halter no peito no começo, com barra se já souber; desce até a coxa ficar paralela ao chão'],
  agachL:['Agachamento sem peso','desce até a coxa ficar paralela ao chão, costas retas'],
  afundo:['Afundo para trás','dá um passo para trás e desce o joelho de trás até quase o chão'],
  bulg:['Afundo búlgaro','pé de trás apoiado num banco; desce o joelho de trás até quase o chão'],
  terra:['Levantamento terra romeno','halteres ou barra; joelhos levemente dobrados, leva o quadril para trás com as costas retas'],
  terra1:['Terra romeno em uma perna','um halter; o tronco desce enquanto a perna de trás sobe'],
  step:['Subida no caixote','sobe num caixote de 40 a 50 cm empurrando só com a perna de cima'],
  quadril:['Elevação de quadril','costas apoiadas num banco, peso no quadril; sobe até alinhar o tronco'],
  ponte:['Ponte de glúteo','deitado de costas, pés no chão; sobe o quadril e segura 2 s'],
  pant:['Panturrilha em pé','sobe na ponta dos pés devagar e segura 2 s em cima'],
  pant1:['Panturrilha em uma perna','como a de cima, numa perna só'],
  prancha:['Prancha','apoio nos antebraços, corpo reto'],
  pranchaL:['Prancha lateral','de lado, um antebraço no chão, quadril alto'],
  corda:['Pular corda','pulos leves e ritmados'],
  amarel:['Amarelinha e cones','percurso de saltos com os dois pés e com um, em forma de brincadeira']};

/* planos: [exercício, séries, repetições, opções]. Opções: c = cada perna; f = 1 série a mais na perna
   fraca; número = saltos por repetição (ou por série, quando a repetição é tempo ou distância) */
const PL={
  forca:{nome:'Força de base',fases:[
    {foco:'técnica e base',saltos:[['pogo',3,10],['cmj',3,5]],forca:[['agach',3,8],['afundo',3,8,'c'],['terra',3,8],['pant',3,12],['prancha',3,'30 s']]},
    {foco:'mais carga',saltos:[['pogo',3,10],['cmj',3,5],['caixote',3,5]],forca:[['agach',4,6],['bulg',3,8,'c'],['terra',4,6],['pant1',3,10,'c'],['pranchaL',3,'20 s','c']]},
    {foco:'força e potência',saltos:[['cmj',4,4],['caixote',3,5],['horiz',3,5]],forca:[['agach',4,5],['bulg',3,6,'c'],['quadril',3,8],['pant1',3,10,'c']]}]},
  forcaP:{nome:'Força de base + perna {f}',fases:[
    {foco:'técnica e base',saltos:[['pogo',2,10],['hop',3,4,'cf'],['cmj1',2,3,'cf']],forca:[['agach',3,8],['afundo',3,8,'cf'],['terra1',3,8,'cf'],['pant1',3,12,'cf'],['prancha',3,'30 s']]},
    {foco:'mais carga',saltos:[['pogo',2,10],['cmj',2,5],['cmj1',3,4,'cf'],['lateral',3,5,'cf']],forca:[['agach',3,6],['bulg',3,8,'cf'],['terra1',3,8,'cf'],['pant1',3,10,'cf'],['pranchaL',3,'20 s','c']]},
    {foco:'força e potência',saltos:[['cmj',3,4],['caixote',3,4],['cmj1',4,3,'cf'],['lateral',3,6,'cf']],forca:[['agach',4,5],['bulg',3,6,'cf'],['step',3,6,'cf'],['pant1',3,10,'cf']]}]},
  pot:{nome:'Potência (pliometria)',fases:[
    {foco:'volume de saltos',saltos:[['pogo',3,15],['cmj',3,6],['caixote',3,5],['horiz',3,4]],forca:[['agach',3,5],['terra',3,6],['pant',3,10]]},
    {foco:'saltos reativos',saltos:[['pogo',3,15],['drop',3,6],['barreira',4,5],['horiz',3,5]],forca:[['agach',3,4],['terra',3,5],['pant1',3,10,'c']]},
    {foco:'intensidade máxima',saltos:[['pogo',2,15],['drop',4,5],['barreira',4,6],['bound',3,'20 m','10'],['cmj',3,3]],forca:[['agach',3,3],['terra',3,5]]}]},
  potP:{nome:'Potência + perna {f}',fases:[
    {foco:'volume de saltos',saltos:[['pogo',2,15],['cmj',3,5],['caixote',2,5],['hop',3,4,'cf'],['cmj1',2,4,'cf']],forca:[['agach',3,5],['terra1',3,6,'cf'],['pant1',3,10,'cf']]},
    {foco:'saltos reativos',saltos:[['pogo',2,15],['drop',3,5],['cmj1',3,4,'cf'],['lateral',3,5,'cf']],forca:[['agach',3,4],['bulg',3,6,'cf'],['pant1',3,10,'cf']]},
    {foco:'intensidade máxima',saltos:[['drop',3,5],['barreira',3,5],['cmj1',4,3,'cf'],['lateral',3,6,'cf'],['hop3',2,1,'cf3']],forca:[['agach',3,3],['bulg',3,5,'cf']]}]},
  kids:{nome:'Saltos e força com o peso do corpo',fases:[
    {foco:'técnica brincando',saltos:[['corda',3,'30 s','0'],['amarel',3,'1 percurso','10'],['cmj',2,5]],forca:[['agachL',2,10],['afundo',2,8,'c'],['ponte',2,10],['prancha',2,'20 s']]},
    {foco:'mais saltos',saltos:[['corda',3,'30 s','0'],['cmj',3,5],['hop',2,4,'cf'],['amarel',2,'1 percurso','10']],forca:[['agachL',3,10],['afundo',3,8,'cf'],['ponte',3,12],['pranchaL',2,'15 s','c']]},
    {foco:'saltar longe e alto',saltos:[['cmj',3,5],['horiz',3,4],['hop',3,4,'cf'],['lateral',2,4,'cf']],forca:[['agachL',3,12],['step',2,8,'cf'],['ponte',3,12],['prancha',3,'25 s']]}]}};
// 50 anos ou mais: troca os saltos de maior impacto
const VET={drop:'caixote',barreira:'cmj',bound:'horiz',lateral:'hop',hop3:'cmj1'};
// 12 a 17 anos: sem salto em profundidade
const JOV={drop:'caixote'};
const ASYB={pequena:'até 3,3%',moderada:'3,4 a 8,7%',grande:'8,8 a 14,9%','muito grande':'15% ou mais'};
const SEM=['1 e 2','3 e 4','5 e 6'];
const FONTES=[
  'Koivunen K, Laakkonen EK, Ahtiainen JP, Walker S. Effect of age and sex on lower extremity power production capacity throughout the lifespan based on 30 217 Finnish participant data. Scand J Med Sci Sports. 2026. doi:10.1111/sms.70322 (classificação por idade e sexo).',
  'Read PJ et al. Asymmetry thresholds for common screening tests and their effects on jump performance in professional soccer players. J Athl Train. 2021;56(1):46-53.',
  'Markovic G. Does plyometric training improve vertical jump height? A meta-analytical review. Br J Sports Med. 2007;41(6):349-55.',
  'de Villarreal ES et al. Determining variables of plyometric training for improving vertical jump height performance: a meta-analysis. J Strength Cond Res. 2009;23(2):495-506.',
  'Zhang W et al. Effect of unilateral training and bilateral training on physical performance: a meta-analysis. Front Physiol. 2023;14:1128250.',
  'Sun W et al. Unilateral plyometric training effectively reduces lower limb asymmetry in athletes: a meta-analysis. Front Physiol. 2025;16:1551523.',
  'Potach DH, Chu DA. Program design and technique for plyometric training. Em: Essentials of Strength Training and Conditioning (NSCA).'];

/* escolhe e monta o plano */
function plano(o){
  const age=o.idade||null,kid=!!(age&&age<12),bi=o.bi,u=o.uni,cls=bi&&bi.cls;
  const low=!cls||cls.nivel==='Abaixo da média'||cls.nivel==='Média';
  const perna=!!(u&&u.real&&(u.nivel==='grande'||u.nivel==='muito grande'));
  const fraca=perna?(u.D>=u.E?'esquerda':'direita'):null;
  const id=kid?'kids':(low?'forca':'pot')+(perna?'P':''),P=PL[id],vet=!!(age&&age>=50),jov=!!(age&&age>=12&&age<18);
  const it=(a,jump)=>{let[ex,s,r,op='']=a;if(vet&&VET[ex])ex=VET[ex];if(jov&&JOV[ex])ex=JOV[ex];if(vet&&jump)s=Math.max(2,s-1);// 50+: menos impacto e menos séries de saltos
   const c=op.includes('c'),f=op.includes('f')&&!!fraca,k=op.match(/\d+/),num=typeof r==='number';
    const per=k?+k[0]:(num?1:0),jumps=num?s*r*per*(c?2:1)+(f?r*per:0):s*per*(c?2:1)+(f?per:0);
    return{ex,nome:EX[ex][0],s,r,c,f,jumps,txt:`${s} × ${r}${c?' cada perna':''}${f?` (+1 série na ${fraca})`:''}`}};
  const uniq=L=>L.filter((x,i)=>L.findIndex(y=>y.ex===x.ex)===i);// a troca dos 50+ pode repetir um exercício
  const fases=P.fases.map((F,i)=>{const sal=uniq(F.saltos.map(a=>it(a,1))),fo=uniq(F.forca.map(a=>it(a,0)));return{sem:SEM[i],foco:F.foco,saltos:sal,forca:fo,contatos:sal.reduce((t,x)=>t+x.jumps,0)}});
  const why=[];
  if(kid)why.push('Até 11 anos: saltos em forma de brincadeira e força com o peso do corpo.');
  if(!bi)why.push('Sem o salto com os dois pés salvo, o plano começa pela base de força.');
  else if(!cls)why.push(`Sem idade e sexo no cadastro não dá para classificar o salto (${f1(bi.m)} cm); o plano começa pela base de força.`);
  else if(!kid)why.push(low?`O salto com os dois pés (${f1(bi.m)} cm) está na faixa ${cls.nivel} para ${cls.grupo}: o plano junta força de pernas e quadril com saltos de técnica, para construir a base.`
    :`O salto com os dois pés (${f1(bi.m)} cm) está na faixa ${cls.nivel} para ${cls.grupo}: a base está boa, então o plano usa mais saltos, e mais intensos, com força para manter.`);
  if(perna)why.push(`A assimetria é ${u.nivel} (${f1(u.as)}%) e maior que a variação dos saltos: os exercícios em uma perna começam pela ${fraca}, com 1 série a mais nela. Treino em uma perna melhora o salto e reduz a assimetria (Zhang et al., 2023; Sun et al., 2025).`);
  else if(u)why.push(u.real?`A assimetria (${f1(u.as)}%, ${u.nivel}) não pede trabalho extra numa perna.`:`A diferença entre as pernas (${f1(u.as)}%) cabe na variação dos saltos: não pede trabalho extra numa perna.`);
  else why.push('Falta o teste de uma perna (Direita e Esquerda) para saber se uma perna precisa de mais trabalho.');
  const notas=['2 sessões por semana, com pelo menos 2 dias entre elas (por exemplo, terça e sexta).',
    'Aquecimento de 10 min: 3 min de corrida leve ou corda, mobilidade de quadril e tornozelo e 2 séries de 5 saltos leves.',
    'Saltos antes da força, descansado, com 2 min entre as séries. Cada salto com esforço máximo e aterrissagem macia, joelho alinhado com o pé; pare a série se a técnica piorar.',
    kid?'Sem pesos, em forma de brincadeira, com um adulto olhando a técnica.':'Força: termine cada série sentindo que daria para fazer mais 2 repetições; quando sobrarem 4, aumente o peso.',
    'Semana 6: metade das séries nos 3 dias antes do reteste.',
    'Dor no joelho, no tornozelo ou na coluna: pare e procure um profissional.'];
  if(jov)notas.push('De 12 a 17 anos: pesos leves com técnica perfeita e um treinador olhando; sem salto em profundidade.');
  if(vet)notas.push('A partir de 50 anos: sem salto em profundidade e com 3 dias entre as sessões com saltos; com dor nas articulações, troque os saltos por subidas rápidas no caixote.');
  const ret=['No fim da semana 6, repita o teste: mesmo chão, celular, tênis e horário.'];
  if(bi)ret.push(`Treino de saltos melhora o salto com contramovimento em 8,7% em média (Markovic, 2007): de ${f1(bi.m)} para cerca de ${f1(bi.m*1.087)} cm. Os maiores ganhos vêm com mais de 10 semanas e 20 sessões (de Villarreal et al., 2009): depois do reteste, repita o ciclo com o novo resultado.`);
  if(u&&u.as>=8.75)ret.push('Assimetria: a meta é ficar abaixo de 8,8% (faixa moderada ou pequena).');
  return{id,nome:P.nome.replace('{f}',fraca||''),fraca,why,fases,notas,ret}}

/* análise: linhas da tabela */
function linhas(o){const L=[],bi=o.bi,u=o.uni,adultM=o.sexo==='M'&&o.idade>=18&&o.idade<=35;// referência de atletas: homens de 18 a 35 anos
  if(bi){const c=bi.cls,pr=c?Math.round(Phi(c.z)*100):null;
    L.push(['Dois pés',`${f1(bi.m)} cm`,[c?`${c.nivel} para ${c.grupo} (${c.faixa}${pr!=null?`; melhor que cerca de ${Math.min(99,Math.max(1,pr))}%`:''}).`:'Cadastre idade e sexo para classificar.',
      adultM?`Jogadores profissionais de futebol: cerca de ${f1(PRO.bi,0)} cm (Read et al., 2021).`:'',`Salvo em ${dm(bi.date)}.`].filter(Boolean).join(' ')])}
  if(u){const pc=x=>bi&&bi.m>0?` · ${f1(x/bi.m*100,0)}% dos dois pés`:'';
    for(const[k,v]of[['Perna direita',u.D],['Perna esquerda',u.E]])L.push([k,`${f1(v)} cm${pc(v)}`,adultM?`Futebol profissional: cerca de ${f1(PRO.uni,0)} cm (metade do salto com os dois pés).`:''])
    L.push(['Assimetria',`${f1(u.as)}% · ${u.nivel}`,`${u.real?'Maior':'Menor'} que a variação entre os saltos (até ${f1(u.cvM)}%)${u.real?': diferença real':': pode ser só oscilação'}. Faixa ${u.nivel} de Read et al. (2021): ${ASYB[u.nivel]||''}. Salvo em ${dm(u.date)}.`])}
  if(bi&&o.biPrev){const p=o.biPrev,d=bi.m-p.m,pc=d/p.m*100,cv=Math.max(bi.cv||0,p.cv||0);
    L.push(['Evolução',`${d>=0?'+':'−'}${f1(Math.abs(d))} cm (${d>=0?'+':'−'}${f1(Math.abs(pc))}%)`,`Desde ${dm(p.date)} (${f1(p.m)} cm). ${Math.abs(pc)>cv?'Maior':'Menor'} que a variação entre os saltos (${f1(cv)}%)${Math.abs(pc)>cv?'.':': pode ser só oscilação.'}`])}
  if(u&&o.uniPrev)L.push(['Assimetria antes',`${f1(o.uniPrev.as)}%`,`Em ${dm(o.uniPrev.date)}.`]);
  return L}

function html(o,plan=true){
  if(!o)return'<p class="note">Escolha o atleta no topo para ver a análise.</p>';
  if(!o.bi&&!o.uni)return`<p class="note">Salve o salto com os dois pés e o de uma perna (direita e esquerda): aqui aparece a análise com referências${plan?' e um treino de 6 semanas para o atleta':''}.</p>`;
  const p=plano(o),L=linhas(o),tb=rows=>`<table><tbody>${rows}</tbody></table>`;
  const ex=fs=>fs.map(x=>`<tr><td>${esc(x.nome)}</td><td>${esc(x.txt)}</td></tr>`).join('');
  return`<p class="lbl">Análise de ${esc(o.nome)}</p>
  ${tb(L.map(([a,b,c])=>`<tr><td>${a}</td><td><b>${b}</b>${c?`<br><span class="note">${c}</span>`:''}</td></tr>`).join(''))}
  ${!o.bi?'<p class="note">Falta o salto com os dois pés para comparar.</p>':''}${!o.uni?'<p class="note">Falta o salto com uma perna (Direita e Esquerda) para ver a assimetria.</p>':''}
  ${!plan?`<details><summary>Fontes</summary>${FONTES.map(n=>`<p class="note">${esc(n)}</p>`).join('')}</details>`:`<p class="lbl" style="margin-top:18px">Treino de 6 semanas</p>
  <p style="margin:0 0 6px"><b style="font-size:20px">${esc(p.nome)}</b></p>
  ${p.why.map(w=>`<p class="note" style="margin:4px 0">${w}</p>`).join('')}
  ${p.fases.map(F=>`<p style="margin:16px 0 0"><b>Semanas ${F.sem}</b> · ${F.foco} <span class="note">· cerca de ${F.contatos} saltos por sessão</span></p>
    ${tb(`<tr><th colspan="2">Saltos</th></tr>${ex(F.saltos)}<tr><th colspan="2">Força</th></tr>${ex(F.forca)}`)}`).join('')}
  <details><summary>Como fazer cada exercício</summary><table><tbody>${[...new Set(p.fases.flatMap(F=>[...F.saltos,...F.forca].map(x=>x.ex)))].map(k=>`<tr><td>${EX[k][0]}</td><td class="note">${EX[k][1]}</td></tr>`).join('')}</tbody></table></details>
  <details><summary>Regras do treino</summary>${p.notas.map(n=>`<p class="note">${n}</p>`).join('')}</details>
  <p class="lbl" style="margin-top:18px">Reteste</p>${p.ret.map(n=>`<p class="note" style="margin:4px 0">${n}</p>`).join('')}
  <details><summary>Fontes</summary>${FONTES.map(n=>`<p class="note">${esc(n)}</p>`).join('')}</details>
  <div class="row"><button id="cRelCopy">Copiar análise e treino</button></div>`}`}

function texto(o){if(!o||(!o.bi&&!o.uni))return'';const p=plano(o),L=linhas(o),out=[];
  out.push(`KINETRA · Salto vertical · ${o.nome}${o.idade?` · ${o.idade} anos`:''}${o.sexo?` · ${o.sexo}`:''}`,'');
  for(const[a,b,c]of L)out.push(`${a}: ${b}.${c?' '+c:''}`);
  out.push('',`TREINO DE 6 SEMANAS: ${p.nome}`,...p.why.map(w=>'· '+w));
  for(const F of p.fases){out.push('',`Semanas ${F.sem} · ${F.foco} · cerca de ${F.contatos} saltos por sessão`);
    for(const x of F.saltos)out.push(`- ${x.nome}: ${x.txt}`);out.push('Força:');for(const x of F.forca)out.push(`- ${x.nome}: ${x.txt}`)}
  out.push('','REGRAS',...p.notas.map(n=>'· '+n),'','RETESTE',...p.ret.map(n=>'· '+n),'','FONTES',...FONTES.map(n=>'· '+n));
  return out.join('\n')}

root.RS={plano,html,texto,EX,PL,Phi};
})(typeof window!=='undefined'?window:globalThis);
