/* Kinetra · Resultado bem elaborado (versão 41)
   Recebe os resultados salvos (S.results) e o cadastro do atleta e monta:
   - #resultado/<id>: o resultado de um teste, com figura própria, posição na tabela da idade e do sexo, o que os números
     querem dizer, evolução, meta para 8 semanas e o convite para o treino individual;
   - #resultados: o perfil do atleta, com a nota de cada qualidade, a evolução e o histórico;
   - o quadro de notas e os números dos blocos da tela inicial.
   Primeira parte: tabelas e contas (sem tela, testável fora do navegador). Segunda parte: telas.

   Tabelas (cada resultado cita a sua):
   - Salto e alcance: Beashel e Taylor 1997, Davis 2000, Arkinstall 2010 (as mesmas do index.html).
   - Salto com mãos no quadril: Koivunen et al., 2026 (a mesma do index.html).
   - VO2máx, adultos: Kaminsky et al., Mayo Clin Proc 2015 (registro FRIEND, esteira). 9 a 17 anos: Tomkinson et al., Br J Sports Med 2017.
   - Sprint 20 m, 6 a 17 anos: PROESP-Br, Gaya et al., 2021. 30 m: Davis 2000. 35 m: Arkinstall 2010.
   - Início do cronômetro: Haugen, Tønnessen e Seiler, 2012. O app conta desde o bipe; as tabelas, desde o primeiro pé no chão.
   - Assimetria: Read et al., J Athl Train 2021. Estatura 6 a 19 anos: OMS 2007.
   - Ganho com treino: Markovic 2007 (saltos), Rumpf et al. 2016 (sprint) e Milanovic et al. 2015 (VO2máx), em adultos;
     Chen et al. 2023 (saltos, 10 a 19 anos) e Costigan et al. 2015 (VO2máx, 13 a 18 anos). */
(function(root){'use strict';
/* ================= 1. TABELAS ================= */
const FRIEND={P:[5,10,25,50,75,90,95],
  M:[[20,29,29.0,32.1,40.1,48.0,55.2,61.8,66.3],[30,39,27.2,30.2,35.9,42.4,49.2,56.5,59.8],[40,49,24.2,26.8,31.9,37.8,45.0,52.1,55.6],[50,59,20.9,22.8,27.1,32.6,39.7,45.6,50.7],[60,69,17.4,19.8,23.7,28.2,34.5,40.3,43.0],[70,79,16.3,17.1,20.4,24.4,30.4,36.6,39.7]],
  F:[[20,29,21.7,23.9,30.5,37.6,44.7,51.3,56.0],[30,39,19.0,20.9,25.3,30.2,36.1,41.4,45.8],[40,49,17.0,18.8,22.1,26.7,32.4,38.4,41.7],[50,59,16.0,17.3,19.9,23.4,27.6,32.0,35.9],[60,69,13.4,14.6,17.2,20.0,23.8,27.0,29.4],[70,79,13.1,13.6,15.6,18.3,20.8,23.1,24.1]]};
const TOMK={P:[10,30,50,70,90],
  M:{9:[43.1,46.1,48.1,50.2,53.2],10:[41.3,44.6,46.9,49.2,52.5],11:[39.5,43.2,45.8,48.4,52.1],12:[38.0,42.3,45.2,48.2,52.4],13:[36.9,41.7,45.0,48.3,53.1],14:[35.8,41.0,44.6,48.3,53.5],15:[34.5,40.1,44.0,47.9,53.4],16:[33.2,39.1,43.2,47.3,53.3],17:[32.0,38.2,42.6,46.9,53.2]},
  F:{9:[42.5,45.0,46.7,48.4,50.8],10:[40.4,43.2,45.1,47.0,49.8],11:[38.3,41.4,43.5,45.7,48.7],12:[36.2,39.6,42.0,44.3,47.7],13:[34.3,37.9,40.4,42.9,46.5],14:[32.4,36.2,38.8,41.4,45.2],15:[30.5,34.5,37.2,39.9,43.9],16:[28.7,32.8,35.6,38.4,42.5],17:[26.8,31.1,34.1,37.0,41.3]}};
// PROESP-Br, corrida de 20 m: maior tempo (s) para Excelência (P98), Muito bom (P80), Bom (P60) e Razoável (P40)
const PROESP={P:[98,80,60,40],
  M:{6:[3.61,4.21,4.57,4.94],7:[3.52,4.08,4.42,4.75],8:[3.44,3.97,4.28,4.59],9:[3.37,3.86,4.15,4.44],10:[3.30,3.76,4.03,4.30],11:[3.22,3.65,3.91,4.16],12:[3.14,3.56,3.80,4.04],13:[3.04,3.44,3.68,3.91],14:[2.92,3.30,3.54,3.78],15:[2.78,3.16,3.39,3.63],16:[2.68,3.05,3.28,3.53],17:[2.58,2.95,3.19,3.43]},
  F:{6:[3.98,4.56,4.91,5.27],7:[3.84,4.39,4.72,5.05],8:[3.72,4.23,4.55,4.86],9:[3.60,4.09,4.39,4.68],10:[3.50,3.97,4.25,4.53],11:[3.41,3.86,4.14,4.41],12:[3.34,3.79,4.06,4.33],13:[3.27,3.73,4.00,4.28],14:[3.20,3.67,3.96,4.25],15:[3.11,3.61,3.91,4.22],16:[3.03,3.55,3.87,4.21],17:[2.95,3.49,3.83,4.19]}};
// 30 e 35 m: tempo que separa Excelente | Bom | Média | Um pouco abaixo | Abaixo
const TIRO={30:{fonte:'Davis et al., 2000',id:16,M:[4.0,4.25,4.45,4.65],F:[4.5,4.65,4.85,5.05]},35:{fonte:'Arkinstall et al., 2010',id:18,M:[4.80,5.095,5.295,5.605],F:[5.30,5.595,5.895,6.205]}};
const BIPE=.69;// s entre o bipe e o pé sair do chão, em média (desvio 0,11)
const BOLT=[[0,0],[10,1.89],[20,2.88],[30,3.78],[40,4.64],[50,5.47],[60,6.29],[70,7.10],[80,7.92],[90,8.75],[100,9.58]];// final de Berlim, 2009, com o tempo de reação
// estatura (cm) por idade: P15, P50 e P85 da OMS
const OMS={M:{6:[110.8,116.0,121.1],7:[116.3,121.7,127.2],8:[121.4,127.3,133.1],9:[126.3,132.6,138.8],10:[131.2,137.8,144.4],11:[136.1,143.1,150.1],12:[141.7,149.1,156.4],13:[148.3,156.0,163.7],14:[155.2,163.2,171.2],15:[160.9,169.0,177.0],16:[164.8,172.9,181.0],17:[167.2,175.2,183.1],18:[168.4,176.1,183.9],19:[169.0,176.5,184.1]},
  F:{6:[109.8,115.1,120.4],7:[115.1,120.8,126.5],8:[120.5,126.6,132.6],9:[126.2,132.5,138.8],10:[132.0,138.6,145.3],11:[138.1,145.0,151.9],12:[144.1,151.2,158.3],13:[149.2,156.4,163.6],14:[152.6,159.8,167.0],15:[154.5,161.7,168.8],16:[155.5,162.5,169.6],17:[155.9,162.9,169.8],18:[156.2,163.1,169.9],19:[156.4,163.2,169.9]}};
// ganho médio com treino: [baixo, médio, alto]; f = fração do valor, s = soma. Fora das idades estudadas (12 a 45 anos) não há projeção
const GANHO={ad:{sa:{f:[.042,.075,.108],fonte:'Markovic, 2007',que:'treino de saltos'},cmj:{f:[.07,.087,.104],fonte:'Markovic, 2007',que:'treino de saltos'},sprint:{f:[-.032,-.032,-.032],fonte:'Rumpf et al., 2016',que:'treino de sprint'},vo2:{s:[4.3,5.2,6.7],fonte:'Milanovic et al., 2015',que:'treino de corrida'}},
  jo:{sa:{s:[2,2.6,3.3],fonte:'Chen et al., 2023',que:'treino de saltos'},cmj:{s:[2,2.6,3.3],fonte:'Chen et al., 2023',que:'treino de saltos'},sprint:{f:[-.032,-.032,-.032],fonte:'Rumpf et al., 2016',que:'treino de sprint'},vo2:{s:[1.8,2.6,3.3],fonte:'Costigan et al., 2015',que:'treino intervalado'}}};
const MARCOS={M:[[210,'porta comum','da porta'],[243,'rede de vôlei','da rede de vôlei'],[305,'aro de basquete','do aro de basquete']],F:[[210,'porta comum','da porta'],[224,'rede de vôlei','da rede de vôlei'],[305,'aro de basquete','do aro de basquete']]};
const SEMANAS=8;

/* ================= 2. CONTAS ================= */
const f1=(x,d=1)=>Number.isFinite(+x)?(+x).toFixed(d).replace('.',','):'—',lim=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,u)=>a+(b-a)*u;
const Phi=z=>{const t=1/(1+.3275911*Math.abs(z)/Math.SQRT2),y=1-(((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t)*Math.exp(-z*z/2);return z>=0?(1+y)/2:(1-y)/2};
const zP=p=>{let a=-4,b=4;for(let i=0;i<50;i++){const m=(a+b)/2;Phi(m)<p/100?a=m:b=m}return(a+b)/2};// z de um percentil
/* reta por partes, continuada pela inclinação da ponta (X crescente) */
function reta(X,Y,x){const n=X.length;let i=0;while(i<n-2&&x>X[i+1])i++;return Y[i]+(x-X[i])/(X[i+1]-X[i])*(Y[i+1]-Y[i])}
const CLP=['Abaixo da média','Média','Acima da média','Bom','Excelente'],ZC=[-.84,.25,.84,1.65];// cortes P20, P60, P80 e P95 (os mesmos de CLS no index.html)
const CLF=['Abaixo da média','Um pouco abaixo da média','Média','Bom (acima da média)','Excelente'];
const idadeDe=a=>Math.floor(+(a&&a.idade))||0;
const quem=(sx,lo,hi,pal)=>`${pal||(sx==='M'?(hi<18?'meninos':'homens'):(hi<18?'meninas':'mulheres'))} de ${hi>=100?lo+' anos ou mais':lo===hi?lo+' anos':lo+' a '+hi+' anos'}`;
/* "homens, 21 a 25 anos" → sexo e faixa em que o resultado foi classificado no dia do teste */
function leGrupo(g){const m=/^(homens|meninos|mulheres|meninas), (\d+)(?: a (\d+))? anos/.exec(g||'');return m?{sx:/^(homens|meninos)$/.test(m[1])?'M':'F',id:+m[2],pal:m[1]}:null}
const tipoDe=r=>{const v=r.values||{};
  if(r.test==='salto'){if(v.tipo==='uma perna'||+v.direita_cm>0&&+v.esquerda_cm>0)return'uni';
    if(!(+v.media_cm>0))return'solto';return/alcance/.test(v.medida||'')||/Arkinstall|Davis|Beashel/.test(v.norma||'')?'sa':'cmj'}
  return{sprint:'sprint',leger:'vo2',ir1:'vo2',ir2:'vo2',medidas:'med'}[r.test]||'solto'};
const COR={sa:'salto',solto:'salto',cmj:'chao',uni:'chao',sprint:'sprint',vo2:'vv',med:'med'};
const noChao=r=>(r.values||{}).metodo==='chão';

/* Onde o resultado fica na tabela. Devolve null quando não há tabela para a idade, o sexo ou a distância.
   cortes = começo de cada faixa, do pior para o melhor (no sprint, tempo que cai); pct = percentil, só quando a tabela permite */
function posicao(r,a){const v=r.values||{},t=tipoDe(r),K=root.KN&&root.KN.NORM,g=leGrupo(v.grupo),sx=g?g.sx:a&&a.sexo,id=g?g.id:idadeDe(a);
  if(sx!=='M'&&sx!=='F'||!id)return null;
  const porPct=(x,X,Z,o)=>{const z=reta(X,Z,x),i=ZC.filter(c=>z>=c).length,inv=o.inv?-1:1;return{...o,x:x*inv,z,pct:lim(Math.round(Phi(z)*100),1,99),nota:lim(Math.round(Phi(z)*100),1,99),i,n:CLP,cortes:ZC.map(c=>inv*reta(Z,X,c)),meio:inv*reta(Z,X,0)}};
  const porFaixa=(x,C,o)=>{const i=C.filter(c=>x>=c).length,E=[C[0]-(C[1]-C[0]),...C,C[3]+(C[3]-C[2])],inv=o.inv?-1:1;return{...o,x:x*inv,i,n:CLF,nota:lim(Math.round(reta(E,[0,20,40,60,80,100],x)),2,99),cortes:C.map(c=>c*inv)}};
  if(t==='sa'&&K){const S=K.SARGENT.find(q=>id>=q[0]&&id<=q[1]);if(!S)return null;return porFaixa(Math.round(+v.media_cm),(sx==='M'?S[3]:S[4]).map(Math.ceil),{fonte:S[2],grupo:quem(sx,S[0],S[1],g&&g.pal),un:'cm',casas:0})}
  if(t==='cmj'&&K){const R=K.CMJ_REF.find(q=>id>=q[0]&&id<=q[1]);if(!R)return null;const mu=sx==='M'?R[2]:R[4],sd=sx==='M'?R[3]:R[5];
    return{...porPct(Math.round(+v.media_cm*10)/10,[mu-sd,mu+sd],[-1,1],{fonte:'Koivunen et al., 2026',grupo:quem(sx,R[0],R[1],g&&g.pal),un:'cm',casas:1}),mu,sd}}
  if(t==='vo2'){const x=+v.vo2max;if(!(x>0))return null;let X,P,lo,hi,fonte;
    if(id<18){const L=TOMK[sx][Math.max(9,id)];if(!L||id<8)return null;X=L;P=TOMK.P;lo=hi=Math.max(9,id);fonte='Tomkinson et al., 2017'}
    else{const L=FRIEND[sx].find(q=>id<=q[1])||FRIEND[sx].at(-1);X=L.slice(2);P=FRIEND.P;lo=L[0];hi=L[1];fonte='Kaminsky et al., 2015'}
    return porPct(x,X,P.map(zP),{fonte,grupo:quem(sx,lo,hi),un:'ml/kg/min',casas:1})}
  if(t==='sprint'){const d=+v.distancia_m,x=+v.tempo_s-BIPE;if(!(x>0))return null;
    if(id>=6&&id<=17&&Math.abs(d-20)<.5){const L=PROESP[sx][id],Z=PROESP.P.map(zP),z=reta([...L].reverse().map(q=>-q).sort((p,q)=>p-q),[...Z].sort((p,q)=>p-q),-x),i=[...L].reverse().filter(c=>x<=c).length;
      return{fonte:'PROESP-Br, Gaya et al., 2021',grupo:quem(sx,id,id),un:'s',casas:2,inv:true,x,z,pct:lim(Math.round(Phi(z)*100),1,99),nota:lim(Math.round(Phi(z)*100),1,99),i,n:CLP,cortes:[...L].reverse(),corr:BIPE}}
    const T=TIRO[Math.round(d)];if(!T||Math.abs(d-Math.round(d))>.5||id<T.id)return null;// a tabela de 30 m não separa por idade
    return porFaixa(-x,[...T[sx]].reverse().map(q=>-q),{fonte:T.fonte,grupo:id<18?quem(sx,16,17):sx==='M'?'homens adultos':'mulheres adultas',un:'s',casas:2,inv:true,corr:BIPE})}
  return null}
/* equilíbrio entre as pernas: 0% de diferença = 100; faixas de Read et al. (2021) */
const notaUni=as=>lim(Math.round(reta([0,3.35,8.75,14.95,25],[100,80,50,20,2],as)),2,100);
const NIVU=['Pequena','Moderada','Grande','Muito grande'],iUni=as=>[3.35,8.75,14.95].filter(c=>as>=c).length;

/* resultado pronto para ler: valor, unidade, nível, frase */
function ler(r,a){const v=r.values||{},t=tipoDe(r),p=posicao(r,a),o={r,a,t,v,p,cor:COR[t]};
  if(t==='sa')Object.assign(o,{nome:'Salto e alcance',x:Math.round(+v.media_cm),txt:f1(v.media_cm,0),un:'cm',nivel:p?p.n[p.i]:v.classificacao||'',nota:p&&p.nota,rota:'salto'});
  else if(t==='cmj')Object.assign(o,{nome:noChao(r)?'Salto no chão':'Salto, mãos no quadril',x:+v.media_cm,txt:f1(v.media_cm),un:'cm',nivel:p?p.n[p.i]:v.classificacao||'',nota:p&&p.nota,rota:noChao(r)?'chao':'salto',cor:noChao(r)?'chao':'salto'});
  else if(t==='uni'){const D=+v.direita_cm,E=+v.esquerda_cm,as=Number.isFinite(+v.assimetria_pct)&&v.assimetria_pct!==''?+v.assimetria_pct:Math.abs(D-E)/Math.max(D,E)*100,cv=Math.max(+v.variacao_dir_pct||0,+v.variacao_esq_pct||0),real=v.assimetria_real?v.assimetria_real==='sim':as>cv;
    Object.assign(o,{nome:'Uma perna de cada vez',x:as,txt:f1(as),un:'% de diferença',D,E,as,cv,real,i:iUni(as),nivel:'Diferença '+NIVU[iUni(as)].toLowerCase(),nota:notaUni(as),fraca:D===E?'':D>E?'esquerda':'direita',rota:'chao'})}
  else if(t==='sprint')Object.assign(o,{nome:'Sprint'+(+v.distancia_m>0?` de ${f1(v.distancia_m,+v.distancia_m%1?1:0)} m`:''),x:+v.tempo_s,txt:+v.tempo_s>0?f1(v.tempo_s,2):'—',un:'s',d:+v.distancia_m,kmh:+v.tempo_s>0&&+v.distancia_m>0?v.distancia_m/v.tempo_s*3.6:NaN,nivel:p?p.n[p.i]:'',nota:p&&p.nota,rota:'sprint'});
  else if(t==='vo2')Object.assign(o,{nome:{leger:'Vai e vem de 20 m',ir1:'Yo-Yo nível 1',ir2:'Yo-Yo nível 2'}[r.test],x:+v.vo2max,txt:+v.vo2max>0?f1(v.vo2max):'—',un:'ml/kg/min',est:/^\d+\.\d+$/.test(v.nivel||'')?v.nivel.split('.').map(Number):null,dist:+v.distancia_m||0,nivel:p?p.n[p.i]:'',nota:p&&p.nota,rota:'intermitente'});
  else if(t==='med'){const h=+v.altura_cm,e=+v.envergadura_cm,al=+v.alcance_em_pe_cm||+v.alcance_cm;Object.assign(o,{nome:'Altura e envergadura',h,e,al,x:h||e||al,txt:f1(h||e||al,h||e?1:0),un:'cm',nivel:'',rota:'medidas'})}
  else{const s=+v.salto_alcance_cm||+v.salto_cm||0;Object.assign(o,{nome:'Um salto',x:s,txt:s?f1(s,+v.salto_alcance_cm?0:1):'—',un:'cm',nivel:'',rota:'salto'})}
  o.dia=/^\d{4}-\d\d-\d\d/.test(r.date)?r.date.slice(8,10)+'/'+r.date.slice(5,7):'';return o}
/* resultados que dá para comparar com este: mesma medida, mesma distância, mesmo protocolo */
const chave=r=>{const v=r.values||{},t=tipoDe(r);return[r.test,t,t==='cmj'?noChao(r):'',t==='sprint'?Math.round(+v.distancia_m||0):''].join('|')};
const serie=(r,L)=>{const k=chave(r);return L.filter(q=>q.aid===r.aid&&chave(q)===k&&tipoDe(q)!=='solto')};

/* as quatro qualidades do atleta, com a medida mais recente de cada uma */
const QUAL=[['pot','Potência','salto','salto'],['vel','Velocidade','sprint','sprint'],['res','Resistência','vv','intermitente'],['equ','Equilíbrio','chao','chao']];
function qualidades(a,L){const R=L.filter(r=>r.aid===a.id).map(r=>ler(r,a)),ult=f=>{const Q=R.filter(f);return Q.filter(o=>o.nota>0).at(-1)||Q.at(-1)||null};
  const m={pot:ult(o=>o.t==='sa'||o.t==='cmj'),vel:ult(o=>o.t==='sprint'&&o.x>0),res:ult(o=>o.t==='vo2'&&o.x>0),equ:ult(o=>o.t==='uni')};
  const Q=QUAL.map(([k,nome,cor,rota])=>({k,nome,cor,rota,o:m[k],nota:m[k]&&m[k].nota||null})),C=Q.filter(q=>q.nota),geral=C.length>1?Math.round(C.reduce((s,q)=>s+q.nota,0)/C.length):null;
  const ord=[...C].sort((x,y)=>y.nota-x.nota),dif=ord.length>1&&ord[0].nota-ord.at(-1).nota>=8;
  return{Q,geral,n:C.length,forte:dif?ord[0]:null,fraca:dif?ord.at(-1):null,falta:Q.filter(q=>!q.o)}}

/* meta: a próxima faixa e o que o treino costuma render em 8 semanas, nos estudos */
function meta(o){const id=idadeDe(o.a),g=(id>=12&&id<18?GANHO.jo:id<=45?GANHO.ad:{})[o.t]||(GANHO.ad[o.t]?{f:[0,0,0]}:null),p=o.p,sem=!g||!g.fonte||id<12;if(!g||!(o.x>0))return null;const inv=o.t==='sprint',c=o.t==='sa'?0:o.t==='sprint'?2:1,val=k=>g.f?o.x*(1+g.f[k]):o.x+g.s[k];
  const M={g,c,sem,lo:val(0),med:val(1),hi:val(2),inv,un:o.un,prox:null};
  if(p&&p.i<4){const alvo=p.cortes[p.i]+(p.corr||0),falta=inv?o.x-alvo:alvo-o.x;M.prox={nome:p.n[p.i+1],v:alvo,falta:Math.max(inv?.01:o.t==='sa'?1:.1,falta),alcanca:inv?val(2)<=alvo:val(2)>=alvo}}return M}
const soma=(d,n)=>{const x=new Date(d.slice(0,10)+'T12:00');x.setDate(x.getDate()+n);return isNaN(x)?null:x};

/* o que um treino para este atleta deve trabalhar (prévia; quem decide é o personal) */
function focos(o,q,a){const id=idadeDe(a),F=[],poe=(k,t,d,cor)=>{if(!F.some(x=>x.k===k))F.push({k,t,d,cor})},P=k=>q.Q.find(x=>x.k===k),uni=P('equ').o;
  const perna=uni&&uni.real&&uni.i>=2&&uni.fraca,kid=id&&id<12,vet=id>=50;
  const pot=()=>{const n=P('pot').nota;if(kid)return poe('kid','Saltar, correr e cair bem','Força com o peso do corpo e saltos em forma de brincadeira, com técnica.','salto');
    if(!n||n<60)poe('base','Força de pernas','Agachamento, levantamento terra e panturrilha, com a carga subindo aos poucos.','salto');
    poe('pot',vet?'Potência sem impacto':'Saltos no máximo',vet?'Subidas rápidas no caixote e saltos baixos, com mais descanso.':'Poucos saltos por série, todos com esforço total e descanso completo.','salto')};
  const vel=()=>poe('vel','Arrancada','Tiros de 10 a 30 m com descanso completo e força para empurrar o chão para trás.','sprint');
  const res=()=>{const e=P('res').o,V=e&&e.est?(e.r.test==='leger'?8+.5*e.est[0]:VYY(e.r.test,e.est[0])):0;poe('hiit','Tiros longos',V?`Intervalos de 3 a 4 min perto de ${f1(Math.round(V*.9*2)/2)} km/h, com trote no meio.`:'Intervalos de 3 a 4 min em ritmo forte, com trote no meio.','vv');poe('cont','Corrida leve','Ritmo de conversa, para montar a base do fôlego.','vv')};
  if(perna)poe('uni',`Perna ${uni.fraca} primeiro`,`Exercícios em uma perna começando pela ${uni.fraca}, com 1 série a mais nela.`,'chao');
  if(o){if(o.t==='sprint')vel();else if(o.t==='vo2')res();else if(o.t!=='med')pot()}
  if(q.fraca)({pot,vel,res,equ:()=>{}})[q.fraca.k]();
  if(F.length<3)pot();if(F.length<3)vel();if(F.length<3)res();return F.slice(0,3)}
const YYV={ir1:{5:10,9:12,11:13,12:13.5,13:14,14:14.5,15:15,16:15.5,17:16,18:16.5,19:17,20:17.5,21:18,22:18.5,23:19},ir2:{11:13,15:15,17:16,18:16.5,19:17,20:17.5,21:18,22:18.5,23:19,24:19.5,25:20,26:20.5,27:21}},VYY=(t,n)=>(YYV[t]||{})[n]||0;
/* tempo do Bolt numa distância (interpolado entre as parciais da final de 2009) */
const bolt=d=>d>0&&d<=100?reta(BOLT.map(q=>q[0]),BOLT.map(q=>q[1]),d):NaN;

const NUCLEO={posicao,ler,qualidades,meta,focos,serie,tipoDe,chave,bolt,notaUni,Phi,zP,reta,f1,quem,leGrupo,VYY,OMS,MARCOS,BIPE,SEMANAS,GANHO,CLP,CLF,soma,idadeDe};
if(!root.document){root.RES=NUCLEO;return}

/* ================= 3. TELAS ================= */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const S=()=>KN.S(),cur=()=>KN.curA(),prim=a=>a?(a.nome.trim().split(/\s+/)[0]||a.nome):'';
const HEX={salto:'#ff7a3d',chao:'#ffc53d',sprint:'#4da3ff',vv:'#2fd6a0',med:'#b39bff'};
const calmo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const perso=()=>!!(root.TREINO&&TREINO.papel&&TREINO.papel()==='personal'),PERSONAL=()=>root.TREINO&&TREINO.SERV.personal||'o personal';
const SETA='<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
/* nível em barrinhas: quantas das 5 faixas o atleta já passou */
const barras=i=>`<svg class="nb" viewBox="0 0 22 16" aria-hidden="true">${[0,1,2,3,4].map(k=>`<rect x="${k*4.6}" y="${12-k*3}" width="3.4" height="${4+k*3}" rx="1"${k<=i?'':' opacity=".28"'}/>`).join('')}</svg>`;

/* anel com um arco por qualidade; o risco no meio de cada arco é a nota 50, a média da idade */
function anel(Q){const R=52,a0=18,P=(g,r)=>[60+r*Math.sin(g*Math.PI/180),60-r*Math.cos(g*Math.PI/180)].map(v=>v.toFixed(2)).join(' ');
  return`<svg viewBox="0 0 120 120" aria-hidden="true">${Q.map((q,i)=>{const d=`M${P(i*90+a0/2,R)}A${R} ${R} 0 0 1 ${P(i*90+90-a0/2,R)}`;
    return q.nota?`<path class="t" d="${d}"/><path class="v" d="${d}" pathLength="100" stroke-dasharray="100 200" stroke-dashoffset="100" data-v="${q.nota}" style="stroke:var(--c-${q.cor})"/><path class="m" d="M${P(i*90+45,R-5.5)}L${P(i*90+45,R+5.5)}"/>`
      :`<path class="t f" d="${d}"/>`}).join('')}</svg>`}
/* liga as animações de entrada: números que contam, arcos e barras que enchem quando aparecem na tela */
const ver=root.IntersectionObserver?new IntersectionObserver(E=>{for(const e of E)if(e.isIntersecting){ver.unobserve(e.target);acende(e.target)}},{threshold:.25}):null;
function acende(el){el.classList.add('vivo');if(el.matches('.anel'))$$('.v',el).forEach(p=>p.style.strokeDashoffset=100-p.dataset.v);
  for(const n of el.matches('[data-n]')?[el]:$$('[data-n]',el))conta(n)}
function conta(n){const v=+n.dataset.n,c=+(n.dataset.c||0),fim=n.dataset.t||f1(v,c);if(n._c||calmo()||!Number.isFinite(v)){n.textContent=fim;return}n._c=true;const t0=performance.now(),D=+n.dataset.d||950;
  const q=t=>{const u=lim((t-t0)/D,0,1);if(!n.isConnected)return;if(u>=1){n.textContent=fim;return}n.textContent=f1(v*(1-Math.pow(1-u,3)),c);requestAnimationFrame(q)};requestAnimationFrame(q)}
const liga=r=>{for(const el of $$('.anel,[data-ap]',r)){if(ver&&!calmo())ver.observe(el);else acende(el)}};

/* linha dos cartazes: número e nível do último resultado */
function ultimo(r,a){const o=ler(r,a);if(o.t==='med')return o.e&&o.h?`<b>${f1(o.h,0)} × ${f1(o.e,0)}</b>cm`:`<b>${o.txt}</b>cm`;if(o.t==='uni')return`<b>${o.txt}%</b>de diferença`;
  if(o.t==='vo2')return`<b>${o.est?esc(o.v.nivel):o.txt}</b>${esc(o.nivel||(o.est?'nível':'VO₂máx'))}`;
  return o.txt==='—'?'':`<b>${o.txt} ${o.un}</b>${esc(o.nivel.replace(' (acima da média)',''))}`}

/* ---------- tela inicial ---------- */
const PROX={pot:['salto','Fazer o teste de salto'],vel:['sprint','Fazer o teste de sprint'],res:['intermitente','Fazer o vai e vem'],equ:['chao','Medir uma perna de cada vez']};
function inicio(){const a=cur(),h=new Date().getHours(),ola=h>=5&&h<12?'Bom dia':h>=12&&h<18?'Boa tarde':'Boa noite',pe=S().papel==='personal',nome=pe?PERSONAL():prim(a);
  $('#oiH').textContent=nome?ola+', ':ola;$('#hName').textContent=nome;
  const q=a?qualidades(a,S().results):{Q:QUAL.map(([k,n,cor,rota])=>({k,nome:n,cor,rota,o:null,nota:null})),geral:null,n:0,falta:[]},med=q.Q.filter(x=>x.o).length,semCad=a&&(!idadeDe(a)||!a.sexo);
  $('#oiP').innerHTML=!a?'Cadastre-se e faça o primeiro teste. Leva uns 5 minutos.':pe?`Em avaliação: <b>${esc(a.nome)}</b>`:!med?'Faça o primeiro teste e veja onde você está.':med<4?`Falta${4-med>1?'m':''} ${4-med} medida${4-med>1?'s':''} para a sua nota completa.`:'Suas quatro medidas estão prontas.';
  $('#hTit').textContent=q.geral?(q.n<4?'Nota parcial':'Nota geral'):pe&&a?'Nota do atleta':'Sua nota';
  $('#hAnel').innerHTML=anel(q.Q)+(med?'<a href="#resultados" aria-label="Ver todos os resultados"></a>':'')+(q.geral?`<div><b data-n="${q.geral}">${q.geral}</b><span>${q.n<4?`${q.n} de 4 medidas`:'de 0 a 100'}</span></div>`:`<div><b>${med}/4</b><span>medidas feitas</span></div>`);
  $('#hQual').innerHTML=q.Q.map(x=>x.o?`<a href="#resultado/${encodeURIComponent(x.o.r.id)}" style="--c:var(--c-${x.cor})"><i></i><span>${x.nome}</span><b>${x.nota||x.o.txt}</b></a>`:`<a class="vz" href="#${x.rota}" style="--c:var(--c-${x.cor})"><i></i><span>${x.nome}</span><em>medir</em></a>`).join('');
  const m=$('#hMsg'),txt=semCad&&med?'Complete idade e sexo no cadastro para ver a sua nota.':q.forte?`Forte em <b>${q.forte.nome.toLowerCase()}</b>. Para subir: <b>${q.fraca.nome.toLowerCase()}</b>.`:'';m.hidden=!txt;m.innerHTML=txt;
  const c=$('#hCta'),f=q.Q.find(x=>!x.o);c.hidden=!!a&&!semCad&&!f;c.onclick=null;
  const[vai,rot]=!a?['atletas','Fazer meu cadastro']:semCad?['atletas','Completar o cadastro']:f?PROX[f.k]:['resultados','Ver todos os resultados'];
  c.href='#'+vai;c.innerHTML=`<span>${rot}</span>${SETA}`;if(semCad)c.onclick=e=>{e.preventDefault();KN.editar(a.id)};
  liga($('#hero'))}

root.RES=Object.assign(NUCLEO,{inicio,ultimo,anel,liga});
})(typeof window!=='undefined'?window:globalThis);
