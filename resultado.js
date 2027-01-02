/* Kinetra · Resultado bem elaborado (versão 48)
   Recebe os resultados salvos (S.results) e o cadastro do atleta e monta:
   - #resultado/<id>: o resultado de um teste, com figura própria, posição na tabela da idade e do sexo, o que os números
     querem dizer, evolução, meta para 8 semanas e o convite para o treino individual;
   - #resultados: o perfil do atleta, com a nota de cada qualidade, a evolução e o histórico;
   - o quadro de notas e os números dos blocos da tela inicial.
   Primeira parte: tabelas e contas (sem tela, testável fora do navegador). Segunda parte: telas.

   Tabelas (cada resultado cita a sua):
   - Salto e alcance: Beashel e Taylor 1997, Davis 2000, Arkinstall 2010 (as mesmas do index.html).
   - Salto com mãos no quadril: Koivunen et al., 2026 (a mesma do index.html).
   - VO2máx, adultos: Kaminsky et al., Mayo Clin Proc 2022 (registro FRIEND, 16.278 testes em esteira). 9 a 17 anos: Tomkinson et al., Br J Sports Med 2017.
   - Sprint 20 m, 6 a 17 anos: PROESP-Br, Gaya et al., 2021. 30 m: Davis 2000. 35 m: Arkinstall 2010.
   - Início do cronômetro: Haugen, Tønnessen e Seiler, 2012. O app conta desde o bipe; as tabelas, desde o primeiro pé no chão.
   - Assimetria: Read et al., J Athl Train 2021. Estatura 6 a 19 anos: OMS 2007.
   - Ganho com treino: Markovic 2007 (saltos), Rumpf et al. 2016 (sprint) e Milanovic et al. 2015 (VO2máx), em adultos;
     Chen et al. 2023 (saltos, 10 a 19 anos) e Costigan et al. 2015 (VO2máx, 13 a 18 anos). */
(function(root){'use strict';
/* ================= 1. TABELAS ================= */
const FRIEND={P:[10,20,30,40,50,60,70,80,90],
  M:[[20,29,28.6,35.2,40.0,43.6,46.5,49.0,51.9,54.5,58.6],[30,39,24.9,29.8,33.5,37.0,39.7,43.4,46.4,50.0,55.5],[40,49,22.1,26.7,29.7,32.4,35.3,37.9,40.9,45.2,50.8],[50,59,18.6,22.2,24.5,26.9,29.2,31.8,34.3,38.3,43.4],[60,69,15.8,18.5,20.7,22.8,24.6,26.5,28.7,32.0,37.1],[70,79,13.6,15.9,17.3,19.1,20.6,22.2,23.8,25.9,29.4],[80,89,12.9,14.8,16.1,16.6,17.6,18.4,20.0,21.4,22.8]],
  F:[[20,29,22.5,27.2,30.8,34.0,36.6,39.0,41.8,44.8,49.0],[30,39,18.6,21.9,24.2,26.4,28.3,31.0,33.6,37.0,42.1],[40,49,17.2,19.7,21.8,23.9,25.7,27.7,30.0,33.0,37.8],[50,59,16.5,18.5,20.1,21.5,22.9,24.6,26.3,28.4,32.4],[60,69,13.4,15.4,17.0,18.3,19.6,20.9,22.4,24.3,27.3],[70,79,12.3,14.0,15.2,16.2,17.2,18.3,19.6,20.8,22.8],[80,89,11.4,12.6,13.7,14.7,15.4,16.0,17.3,18.4,20.8]]};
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
const GANHO={ad:{sa:{f:[.042,.075,.108],fonte:'Markovic, 2007',que:'treino de saltos'},cmj:{f:[.07,.087,.104],fonte:'Markovic, 2007',que:'treino de saltos'},sprint:{f:[-.032,-.032,-.032],fonte:'Rumpf et al., 2016',que:'treino de sprint'},vo2:{s:[4.3,5.2,6.7],fonte:'Milanovic et al., 2015',que:'treino de corrida'},coo:{s:[4.3,5.2,6.7].map(v=>v/.022351),fonte:'Milanovic et al., 2015',que:'treino de corrida'}},
  jo:{sa:{s:[2,2.6,3.3],fonte:'Chen et al., 2023',que:'treino de saltos'},cmj:{s:[2,2.6,3.3],fonte:'Chen et al., 2023',que:'treino de saltos'},sprint:{f:[-.032,-.032,-.032],fonte:'Rumpf et al., 2016',que:'treino de sprint'},vo2:{s:[1.8,2.6,3.3],fonte:'Costigan et al., 2015',que:'treino intervalado'},coo:{s:[1.8,2.6,3.3].map(v=>v/.022351),fonte:'Costigan et al., 2015',que:'treino intervalado'}}};
const MARCOS={M:[[210,'porta comum','da porta'],[243,'rede de vôlei','da rede de vôlei'],[305,'aro de basquete','do aro de basquete']],F:[[210,'porta comum','da porta'],[224,'rede de vôlei','da rede de vôlei'],[305,'aro de basquete','do aro de basquete']]};
const SEMANAS=8;

/* ================= 2. CONTAS ================= */
/* teste de Cooper: a conta é uma reta, então a tabela de VO2máx vira tabela de metros sem mudar a posição de ninguém */
const mCoo=v=>(v+11.288)/.022351,mil=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g,'.');
const f1=(x,d=1)=>Number.isFinite(+x)?(+x).toFixed(d).replace('.',','):'—',lim=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,u)=>a+(b-a)*u;
const Phi=z=>{const t=1/(1+.3275911*Math.abs(z)/Math.SQRT2),y=1-(((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t)*Math.exp(-z*z/2);return z>=0?(1+y)/2:(1-y)/2};
const zP=p=>{let a=-4,b=4;for(let i=0;i<50;i++){const m=(a+b)/2;Phi(m)<p/100?a=m:b=m}return(a+b)/2};// z de um percentil
/* reta por partes, continuada pela inclinação da ponta (X crescente) */
function reta(X,Y,x){const n=X.length;let i=0;while(i<n-2&&x>X[i+1])i++;return Y[i]+(x-X[i])/(X[i+1]-X[i])*(Y[i+1]-Y[i])}
const CLP=['Abaixo da média','Média','Acima da média','Bom','Excelente'],ZC=[-.84,.25,.84,1.65];// cortes P20, P60, P80 e P95 (os mesmos de CLS no index.html)
const CLF=['Abaixo da média','Um pouco abaixo da média','Média','Bom (acima da média)','Excelente'];
/* Nota de 0 a 100: 50 é a média da idade e do sexo, e cada desvio-padrão vale 20 pontos (30 = à frente de 16% do grupo, 70 = de 84%, 90 = de 98%).
   Até a versão 47 a nota era o próprio percentil, que quase não anda perto das pontas: 150 m a mais no Cooper rendiam 3 pontos para um homem de 24
   anos que corre 1.600 m e 12 para um que corre 2.600 m. Assim cada metro ou centímetro vale quase o mesmo em qualquer nível, como já era nas
   tabelas de cinco faixas. No fôlego não há dado abaixo do percentil 10: dali a nota desce em linha reta até 1, que é o passo de uma caminhada
   lenta (800 m em 12 minutos). */
const notaZ=z=>lim(Math.round(50+20*z),1,99);
const idadeDe=a=>Math.floor(+(a&&a.idade))||0;
const quem=(sx,lo,hi,pal)=>`${pal||(sx==='M'?(hi<18?'meninos':'homens'):(hi<18?'meninas':'mulheres'))} de ${hi>=100?lo+' anos ou mais':lo===hi?lo+' anos':lo+' a '+hi+' anos'}`;
/* "homens, 21 a 25 anos" → sexo e faixa em que o resultado foi classificado no dia do teste */
function leGrupo(g){const m=/^(homens|meninos|mulheres|meninas), (\d+)(?: a (\d+))? anos/.exec(g||'');return m?{sx:/^(homens|meninos)$/.test(m[1])?'M':'F',id:+m[2],pal:m[1]}:null}
const tipoDe=r=>{const v=r.values||{};
  if(r.test==='salto'){if(v.tipo==='uma perna'||+v.direita_cm>0&&+v.esquerda_cm>0)return'uni';
    if(!(+v.media_cm>0))return'solto';return/alcance/.test(v.medida||'')||/Arkinstall|Davis|Beashel/.test(v.norma||'')?'sa':'cmj'}
  return{sprint:'sprint',leger:'vo2',ir1:'vo2',ir2:'vo2',cooper:'coo',medidas:'med'}[r.test]||'solto'};
const COR={sa:'salto',solto:'salto',cmj:'chao',uni:'chao',sprint:'sprint',vo2:'vv',coo:'vv',med:'med'};
const noChao=r=>(r.values||{}).metodo==='chão';

/* Onde o resultado fica na tabela. Devolve null quando não há tabela para a idade, o sexo ou a distância.
   cortes = começo de cada faixa, do pior para o melhor (no sprint, tempo que cai); pct = percentil, só quando a tabela permite */
function posicao(r,a){const v=r.values||{},t=tipoDe(r),K=root.KN&&root.KN.NORM,g=leGrupo(v.grupo),sx=g?g.sx:a&&a.sexo,id=g?g.id:idadeDe(a);
  if(sx!=='M'&&sx!=='F'||!id)return null;
  const porPct=(x,X,Z,o)=>{const z=reta(X,Z,x),i=ZC.filter(c=>z>=c-1e-9).length,inv=o.inv?-1:1;return{...o,x:x*inv,z,pct:lim(Math.round(Phi(z)*100),1,99),...(x<X[0]&&o.piso!=null?{nota:lim(Math.round(mix(1,50+20*Z[0],(x-o.piso)/(X[0]-o.piso))),1,99),pto:(X[0]-o.piso)/(49+20*Z[0])}:{nota:notaZ(z),pto:Math.abs(reta(Z,X,z+.25)-x)/5}),i,n:CLP,cortes:ZC.map(c=>inv*reta(Z,X,c)),meio:inv*reta(Z,X,0)}};
  const porFaixa=(x,C,o)=>{const i=C.filter(c=>x>=c).length,E=[C[0]-(C[1]-C[0]),...C,C[3]+(C[3]-C[2])],inv=o.inv?-1:1;return{...o,x:x*inv,i,n:CLF,nota:lim(Math.round(reta(E,[0,20,40,60,80,100],x)),2,99),pto:(E[Math.min(i,4)+1]-E[Math.min(i,4)])/20,cortes:C.map(c=>c*inv),meio:inv*(C[1]+C[2])/2}};
  if(t==='sa'&&K){const S=K.SARGENT.find(q=>id>=q[0]&&id<=q[1]);if(!S)return null;return porFaixa(Math.round(+v.media_cm),(sx==='M'?S[3]:S[4]).map(Math.ceil),{fonte:S[2],grupo:quem(sx,S[0],S[1],g&&g.pal),un:'cm',casas:0})}
  if(t==='cmj'&&K){const R=K.CMJ_REF.find(q=>id>=q[0]&&id<=q[1]);if(!R)return null;const mu=sx==='M'?R[2]:R[4],sd=sx==='M'?R[3]:R[5];
    return{...porPct(Math.round(+v.media_cm*10)/10,[mu-sd,mu+sd],[-1,1],{fonte:'Koivunen et al., 2026',grupo:quem(sx,R[0],R[1],g&&g.pal),un:'cm',casas:1}),mu,sd}}
  if(t==='vo2'||t==='coo'){const coo=t==='coo',x=coo?+v.distancia_m:+v.vo2max;if(!(x>0))return null;let X,P,lo,hi,fonte;
    if(id<18){const L=TOMK[sx][Math.max(9,id)];if(!L||id<8)return null;X=L;P=TOMK.P;lo=hi=Math.max(9,id);fonte='Tomkinson et al., 2017'}
    else{const L=FRIEND[sx].find(q=>id<=q[1])||FRIEND[sx].at(-1);X=L.slice(2);P=FRIEND.P;lo=L[0];hi=L[1];fonte='Kaminsky et al., 2022'}
    return porPct(x,coo?X.map(mCoo):X,P.map(zP),{fonte,grupo:quem(sx,lo,hi),un:coo?'m':'ml/kg/min',casas:coo?0:1,piso:coo?800:800*.022351-11.288,fora:x<X[0]?P[0]:0})}
  if(t==='sprint'){const d=+v.distancia_m,x=+((+v.tempo_s).toFixed(2)-BIPE).toFixed(4);if(!(x>0))return null;// vale o tempo como aparece na tela: 3,992 s é mostrado como 3,99 e tem de cair em "até 3,99"
    if(id>=6&&id<=17&&Math.abs(d-20)<.5){const L=PROESP[sx][id],Z=PROESP.P.map(zP),Xo=[...L].map(q=>-q).sort((p,q)=>p-q),Zo=[...Z].sort((p,q)=>p-q),z=reta(Xo,Zo,-x),i=[...L].reverse().filter(c=>x<=c).length;
      return{fonte:'PROESP-Br, Gaya et al., 2021',grupo:quem(sx,id,id),un:'s',casas:2,inv:true,x,z,pct:lim(Math.round(Phi(z)*100),1,99),nota:notaZ(z),pto:Math.abs(reta(Zo,Xo,z+.25)+x)/5,i,n:CLP,cortes:[...L].reverse(),corr:BIPE,meio:-reta(Zo,Xo,0)}}
    const T=TIRO[Math.round(d)];if(!T||Math.abs(d-Math.round(d))>.5||id<T.id)return null;// a tabela de 30 m não separa por idade
    return porFaixa(-x,[...T[sx]].reverse().map(q=>-q),{fonte:T.fonte,grupo:id<18?quem(sx,16,17):sx==='M'?'homens adultos':'mulheres adultas',un:'s',casas:2,inv:true,corr:BIPE})}
  return null}
/* equilíbrio entre as pernas: 0% de diferença = 100; faixas de Read et al. (2021) */
const notaUni=as=>lim(Math.round(reta([0,3.35,8.75,14.95,25],[100,80,50,20,2],as)),2,100);
const NIVU=['Pequena','Moderada','Grande','Muito grande'],iUni=as=>[3.35,8.75,14.95].filter(c=>as>=c).length;

/* resultado pronto para ler: valor, unidade, nível, frase */
function ler(r,a){const v=r.values||{},t=tipoDe(r),p=posicao(r,a),o={r,a,t,v,p,cor:COR[t]};
  if(t==='sa')Object.assign(o,{nome:'Salto e alcance',x:Math.round(+v.media_cm),txt:f1(v.media_cm,0),un:'cm',nivel:p?p.n[p.i]:v.classificacao||'',nota:p&&p.nota,rota:'salto'});
  else if(t==='cmj')Object.assign(o,{nome:noChao(r)?'Salto vertical':'Salto, mãos no quadril',x:+v.media_cm,txt:f1(v.media_cm),un:'cm',nivel:p?p.n[p.i]:v.classificacao||'',nota:p&&p.nota,rota:noChao(r)?'chao':'salto',cor:noChao(r)?'chao':'salto'});
  else if(t==='uni'){const D=+v.direita_cm,E=+v.esquerda_cm,as=Number.isFinite(+v.assimetria_pct)&&v.assimetria_pct!==''?+v.assimetria_pct:Math.abs(D-E)/Math.max(D,E)*100,cv=Math.max(+v.variacao_dir_pct||0,+v.variacao_esq_pct||0),real=v.assimetria_real?v.assimetria_real==='sim':as>cv;
    Object.assign(o,{nome:'Salto em uma perna',x:as,txt:f1(as),un:'% de diferença',D,E,as,cv,real,i:iUni(as),nivel:'Diferença '+NIVU[iUni(as)].toLowerCase(),nota:notaUni(as),fraca:D===E?'':D>E?'esquerda':'direita',rota:'chao'})}
  else if(t==='sprint')Object.assign(o,{nome:'Sprint'+(+v.distancia_m>0?` de ${f1(v.distancia_m,+v.distancia_m%1?1:0)} m`:''),x:+v.tempo_s,txt:+v.tempo_s>0?f1(v.tempo_s,2):'—',un:'s',d:+v.distancia_m,kmh:+v.tempo_s>0&&+v.distancia_m>0?v.distancia_m/v.tempo_s*3.6:NaN,nivel:p?p.n[p.i]:'',nota:p&&p.nota,rota:'sprint'});
  else if(t==='vo2')Object.assign(o,{nome:{leger:'Vai e vem de 20 m',ir1:'Yo-Yo nível 1',ir2:'Yo-Yo nível 2'}[r.test],x:+v.vo2max,txt:+v.vo2max>0?f1(v.vo2max):'—',un:'ml/kg/min',est:/^\d+\.\d+$/.test(v.nivel||'')?v.nivel.split('.').map(Number):null,dist:+v.distancia_m||0,nivel:p?p.n[p.i]:'',nota:p&&p.nota,rota:'intermitente'});
  else if(t==='coo'){const m=+v.distancia_m||0;Object.assign(o,{nome:'Teste de Cooper',x:m,txt:m>0?mil(m):'—',un:'m',dist:m,vo2:+v.vo2max||0,nivel:p?p.n[p.i]:'',nota:p&&p.nota,rota:'cooper'})}
  else if(t==='med'){const h=+v.altura_cm,e=+v.envergadura_cm,al=+v.alcance_em_pe_cm||+v.alcance_cm;Object.assign(o,{nome:h&&e?'Altura e envergadura':h?'Altura':e?'Envergadura':'Alcance em pé',h,e,al,x:h||e||al,txt:f1(h||e||al,h||e?1:0),un:'cm',nivel:'',rota:'medidas'})}
  else{const s=+v.salto_alcance_cm||+v.salto_cm||+v.altura_cm||+v.voo_cm||0;/* altura_cm: altura do salto nas primeiras versões */Object.assign(o,{nome:'Um salto',x:s,txt:s?f1(s,+v.salto_alcance_cm?0:1):'—',un:'cm',nivel:'',rota:'salto'})}
  o.dia=/^\d{4}-\d\d-\d\d/.test(r.date)?r.date.slice(8,10)+'/'+r.date.slice(5,7):'';return o}
/* resultados que dá para comparar com este: mesma medida, mesma distância, mesmo protocolo */
const chave=r=>{const v=r.values||{},t=tipoDe(r);return[r.test,t,t==='cmj'?noChao(r):'',t==='sprint'?Math.round(+v.distancia_m||0):''].join('|')};
const tem=r=>{const v=r.values||{},t=tipoDe(r);return t==='sprint'?+v.tempo_s>0:t==='vo2'?+v.vo2max>0:t==='coo'?+v.distancia_m>0:t!=='solto'};// parou antes do primeiro nível: sem número para comparar
const serie=(r,L)=>{const k=chave(r);return L.filter(q=>q.aid===r.aid&&chave(q)===k&&tem(q))};

/* as quatro qualidades do atleta, com a medida mais recente de cada uma */
const QUAL=[['pot','Potência','salto','chao'],['vel','Velocidade','sprint','sprint'],['res','Resistência','vv','cooper'],['equ','Equilíbrio','chao','chao']];
function qualidades(a,L){const R=L.filter(r=>r.aid===a.id).map(r=>ler(r,a)),ult=f=>{const Q=R.filter(f);return Q.filter(o=>o.nota>0).at(-1)||Q.at(-1)||null};
  const m={pot:ult(o=>o.t==='sa'||o.t==='cmj'),vel:ult(o=>o.t==='sprint'&&o.x>0),res:ult(o=>(o.t==='vo2'||o.t==='coo')&&o.x>0),equ:ult(o=>o.t==='uni')};
  const Q=QUAL.map(([k,nome,cor,rota])=>({k,nome,cor,rota,o:m[k],nota:m[k]&&m[k].nota||null})),C=Q.filter(q=>q.nota),geral=C.length>1?Math.round(C.reduce((s,q)=>s+q.nota,0)/C.length):null;
  const ord=[...C].sort((x,y)=>y.nota-x.nota),dif=ord.length>1&&ord[0].nota-ord.at(-1).nota>=8;
  return{Q,geral,n:C.length,forte:dif?ord[0]:null,fraca:dif?ord.at(-1):null,falta:Q.filter(q=>!q.o)}}

/* meta: a próxima faixa e o que o treino costuma render em 8 semanas, nos estudos */
/* M.prox.v = começo do próximo nível, arredondado como na tabela da tela; falta = a diferença entre os dois números que a pessoa vê */
function meta(o){if(o.t==='uni')return{sem:true,inv:true,c:1,un:'%',prox:null};const id=idadeDe(o.a),g=(id>=12&&id<18?GANHO.jo:id<=45?GANHO.ad:{})[o.t]||(GANHO.ad[o.t]?{f:[0,0,0]}:null),p=o.p,sem=!g||!g.fonte||id<12;if(!g||!(o.x>0))return null;const inv=o.t==='sprint',c=o.t==='sa'||o.t==='coo'?0:o.t==='sprint'?2:1,val=k=>g.f?o.x*(1+g.f[k]):o.x+g.s[k];
  const M={g,c,sem,lo:val(0),med:val(1),hi:val(2),inv,un:o.un,prox:null};
  if(p&&p.i<4){const e=Math.pow(10,-p.casas),lim0=(p.cortes[p.i]+(p.corr||0))/e,alvo=(inv?Math.floor(lim0+1e-6):Math.ceil(lim0-1e-6))*e,x=+o.x.toFixed(p.casas),falta=inv?x-alvo:alvo-x;M.prox={nome:p.n[p.i+1],v:alvo,falta:Math.max(inv?.01:o.t==='sa'||o.t==='coo'?1:.1,falta),alcanca:inv?val(2)<=alvo:val(2)>=alvo}}return M}
const soma=(d,n)=>{const x=new Date(d.slice(0,10)+'T12:00');x.setDate(x.getDate()+n);return isNaN(x)?null:x};

/* resultado em duas partes curtas (número e unidade) e a próxima meta em poucas palavras */
const curto=o=>o.t==='med'?[o.h&&o.e?f1(o.h,0)+' × '+f1(o.e,0):o.txt,'cm']:o.t==='uni'?[o.txt,'%']:o.t==='vo2'&&o.est?[o.v.nivel,'nível']:[o.txt,o.txt==='—'?'':o.un];
function alvo(o){if(o.t==='uni')return o.i>0?`até ${f1([3.3,8.7,14.9][o.i-1])}%`:'';const M=meta(o);return M&&M.prox?`${o.t==='vo2'?'VO₂máx ':''}${o.t==='coo'?mil(Math.ceil(M.prox.v)):f1(M.prox.v,o.t==='sa'?0:o.t==='sprint'?2:1)}${o.t==='vo2'?'':' '+o.un}`:''}

/* o que um treino para este atleta deve trabalhar (prévia; quem decide é o personal) */
function focos(o,q,a){const id=idadeDe(a),F=[],poe=(k,t,d,cor)=>{if(!F.some(x=>x.k===k))F.push({k,t,d,cor})},P=k=>q.Q.find(x=>x.k===k),uni=P('equ').o;
  const perna=uni&&uni.real&&uni.i>=2&&uni.fraca,kid=id&&id<12,vet=id>=50;
  const pot=()=>{const n=P('pot').nota;if(kid)return poe('kid','Saltar, correr e cair bem','Força com o peso do corpo e saltos em forma de brincadeira, com técnica.','salto');
    if(!n||n<60)poe('base','Força de pernas','Agachamento, levantamento terra e panturrilha, com a carga subindo aos poucos.','salto');
    poe('pot',vet?'Potência sem impacto':'Saltos no máximo',vet?'Subidas rápidas no caixote e saltos baixos, com mais descanso.':'Poucos saltos por série, todos com esforço total e descanso completo.','salto')};
  const vel=()=>poe('vel','Arrancada','Tiros de 10 a 30 m com descanso completo e força para empurrar o chão para trás.','sprint');
  const res=()=>{const e=o&&(o.t==='vo2'||o.t==='coo')?o:P('res').o,V=e&&e.est?(e.r.test==='leger'?8+.5*e.est[0]:VYY(e.r.test,e.est[0])):e&&e.t==='coo'?e.dist/200/.9:0;poe('hiit','Tiros longos',V?`Intervalos de 3 a 4 min perto de ${f1(Math.round(V*.9*2)/2)} km/h, com trote no meio.`:'Intervalos de 3 a 4 min em ritmo forte, com trote no meio.','vv');poe('cont','Corrida leve','Ritmo de conversa, para montar a base do fôlego.','vv')};
  const lado=()=>{if(perna)poe('uni',`Perna ${uni.fraca} primeiro`,`Exercícios em uma perna começando pela ${uni.fraca}, com 1 série a mais nela.`,'chao')};
  // primeiro o que este teste mede; depois a perna mais fraca e a qualidade com a menor nota
  if(o){if(o.t==='sprint')vel();else if(o.t==='vo2'||o.t==='coo')res();else if(o.t==='uni')lado();else if(o.t!=='med')pot()}
  if(!o&&q.fraca)({pot,vel,res,equ:lado})[q.fraca.k]();lado();
  if(q.fraca)({pot,vel,res,equ:lado})[q.fraca.k]();
  if(F.length<3)pot();if(F.length<3)vel();if(F.length<3)res();return F.slice(0,3)}
const YYV={ir1:{5:10,9:12,11:13,12:13.5,13:14,14:14.5,15:15,16:15.5,17:16,18:16.5,19:17,20:17.5,21:18,22:18.5,23:19},ir2:{11:13,15:15,17:16,18:16.5,19:17,20:17.5,21:18,22:18.5,23:19,24:19.5,25:20,26:20.5,27:21}},VYY=(t,n)=>(YYV[t]||{})[n]||0;
/* tempo do Bolt numa distância (interpolado entre as parciais da final de 2009) */
const bolt=d=>d>0&&d<=100?reta(BOLT.map(q=>q[0]),BOLT.map(q=>q[1]),d):NaN;

const NUCLEO={posicao,ler,curto,alvo,qualidades,meta,focos,serie,tipoDe,chave,bolt,notaUni,Phi,zP,reta,f1,quem,leGrupo,VYY,OMS,MARCOS,BIPE,SEMANAS,GANHO,CLP,CLF,soma,idadeDe};
if(!root.document){root.RES=NUCLEO;return}

/* ================= 3. TELAS ================= */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const S=()=>KN.S(),cur=()=>KN.curA(),prim=a=>a?(a.nome.trim().split(/\s+/)[0]||a.nome):'';
const HEX={salto:'#ff7a3d',chao:'#ffc53d',sprint:'#4da3ff',vv:'#2fd6a0',med:'#b39bff'};
const calmo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const perso=()=>!!(root.TREINO&&TREINO.papel&&TREINO.papel()==='personal'),PERSONAL=()=>root.TREINO&&TREINO.quem()||'o personal';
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
const liga=r=>{const v=ver&&!calmo();r.classList.toggle('anima',!!v);for(const el of $$('.anel,[data-ap]',r))if(!el.classList.contains('vivo')){if(v)ver.observe(el);else acende(el)}};

/* linha dos cartazes: número e nível do último resultado */
function ultimo(r,a){const o=ler(r,a);if(o.t==='med')return o.e&&o.h?`<b>${f1(o.h,0)} × ${f1(o.e,0)}</b>cm`:`<b>${o.txt}</b>cm`;if(o.t==='uni')return`<b>${o.txt}%</b>de diferença`;
  if(o.t==='vo2')return`<b>${o.est?esc(o.v.nivel):o.txt}</b>${esc(o.nivel||(o.est?'nível':'VO₂máx'))}`;
  return o.txt==='—'?'':`<b>${o.txt} ${o.un}</b>${esc(o.nivel.replace(' (acima da média)',''))}`}

/* ---------- tela inicial ---------- */
const PROX={pot:['chao','Fazer o teste de salto'],vel:['sprint','Fazer o teste de sprint'],res:['cooper','Fazer o teste de Cooper'],equ:['chao','Medir uma perna de cada vez']};
function inicio(){const a=cur(),h=new Date().getHours(),ola=h>=5&&h<12?'Bom dia':h>=12&&h<18?'Boa tarde':'Boa noite',pe=S().papel==='personal',nome=pe?PERSONAL():prim(a);
  $('#oiH').textContent=nome?ola+', ':ola;$('#hName').textContent=nome;
  const q=a?qualidades(a,S().results):{Q:QUAL.map(([k,n,cor,rota])=>({k,nome:n,cor,rota,o:null,nota:null})),geral:null,n:0,falta:[]},med=q.Q.filter(x=>x.o).length,semCad=a&&(!idadeDe(a)||!a.sexo);
  $('#oiP').innerHTML=!a?'Cadastre-se e faça o primeiro teste. Leva uns 5 minutos.':pe?`Em avaliação: <b>${esc(a.nome)}</b>`:!med?'Faça o primeiro teste e veja onde você está.':med<4?`Falta${4-med>1?'m':''} ${4-med} medida${4-med>1?'s':''} para a sua nota completa.`:'Suas quatro medidas estão prontas.';
  $('#hTit').textContent=q.geral?(q.n<4?'Nota parcial':'Nota geral'):pe&&a?'Nota do atleta':'Sua nota';
  $('#hAnel').innerHTML=anel(q.Q)+(med?'<a href="#resultados" aria-label="Ver todos os resultados"></a>':'')+(q.geral?`<div><b data-n="${q.geral}">${q.geral}</b><span>${q.n<4?`${q.n} de 4 medidas`:'de 0 a 100'}</span></div>`:`<div><b>${med}/4</b><span>medidas feitas</span></div>`);
  $('#hQual').innerHTML=q.Q.map(x=>x.o?`<a href="#resultado/${encodeURIComponent(x.o.r.id)}" style="--c:var(--c-${x.cor})"><i></i><span>${x.nome}</span><b>${x.nota||x.o.txt}</b></a>`:`<a class="vz" href="#${x.rota}" style="--c:var(--c-${x.cor})"><i></i><span>${x.nome}</span><em>medir</em></a>`).join('');
  const m=$('#hMsg'),txt=semCad&&med?`Complete idade e sexo no cadastro para ver a ${pe?'nota do atleta':'sua nota'}.`:q.forte?`Forte em <b>${q.forte.nome.toLowerCase()}</b>. Para subir: <b>${q.fraca.nome.toLowerCase()}</b>.`:'';m.hidden=!txt;m.innerHTML=txt;
  const c=$('#hCta'),f=q.Q.find(x=>!x.o);c.hidden=!!a&&!semCad&&!f;c.onclick=null;
  const[vai,rot]=!a?['atletas','Fazer meu cadastro']:semCad?['atletas','Completar o cadastro']:f?PROX[f.k]:['resultados','Ver todos os resultados'];
  c.href='#'+vai;c.innerHTML=`<span>${rot}</span>${SETA}`;if(semCad)c.onclick=e=>{e.preventDefault();KN.editar(a.id)};
  liga($('#hero'))}

/* ---------- cenas do cartaz ----------
   Cada número é desenhado na medida certa: alcance, rede e aro na mesma escala, pés na altura real, corrida no tempo real.
   O chão é a borda de baixo do desenho (a faixa preta do cartaz começa ali). O movimento para no instante que o app mede. */
const INK='#0a0a0a',LUZ='#ffffff',FG=()=>root.FIG;
const txt=(g,s,x,y,tam=12.5,al='left',cor=INK,peso=700)=>{g.font=`${peso} ${tam}px Archivo,"Arial Narrow",system-ui,sans-serif`;try{g.fontStretch=peso>=800?'condensed':'normal'}catch(e){}g.textAlign=al;g.textBaseline='alphabetic';g.fillStyle=cor;g.fillText(s,x,y)};
const traco=(g,x1,y1,x2,y2,cor=INK,lw=1.5,d=[3,4])=>{g.setLineDash(d);g.strokeStyle=cor;g.lineWidth=lw;g.lineCap='butt';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([])};
const risca=(g,P,cor=LUZ,lw=2.5)=>{g.strokeStyle=cor;g.lineWidth=lw;g.lineCap=g.lineJoin='round';g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()};
/* onde o atleta alcança: em pé (cm) e quais marcos aparecem no desenho */
const alcance=o=>+o.v.alcance_em_pe_real_cm||+o.v.alcance_em_pe_cm||+(o.a&&o.a.alc)||0;
const marcos=o=>MARCOS[o.a&&o.a.sexo==='F'?'F':'M'];

function cenaSA(o){const F=FG(),alc=alcance(o)||Math.round((+(o.a&&o.a.est)||172)*1.29),mx=alc+o.x,[,rede,aro]=marcos(o),comAro=aro[0]-mx<=45,topo=Math.max(mx+24,comAro?aro[0]+13:0,rede[0]+16),TP=1.12;
  return{dur:6.4,fim:6.4,des(g,w,h,t,p){const PX=(h-4)/topo,Y=c=>h-c*PX,S=alc/1.262*PX,x=w*(comAro?.53:.57),X=()=>x,pose=u=>F.quadros(F.SALTO,u),z=Math.min(t,TP);
    // altura do quadril no pico: a ponta dos dedos fica exatamente no alcance do salto
    const jt=F.ossos(pose(TP)),alt=mx*PX/S-(jt.d1[1]-jt.base),sobe=u=>{const q=(u-F.T0)/(F.T1-F.T0);return q<=0||q>=1?0:4*alt*q*(1-q)};
    // rede e aro vistos de lado, na mesma escala do atleta
    const xr=Math.min(x+S*.42,w-(comAro?98:86)),xt=w-15,ya=Y(aro[0]),yr=Y(rede[0]);
    risca(g,[[xr,h],[xr,yr]],LUZ,3);g.globalAlpha=.5;for(let c=rede[0]-100;c<rede[0]-3;c+=12.5)risca(g,[[xr-3.5,Y(c)],[xr+3.5,Y(c)]],LUZ,1.5);g.globalAlpha=1;risca(g,[[xr-4,yr],[xr+4,yr]],LUZ,5);
    if(comAro){const xa=xt-15*PX,xb=xa-45*PX;risca(g,[[xt,h],[xt,Y(Math.min(395,topo+20))]],LUZ,4);risca(g,[[xt,ya+3],[xa,ya]],LUZ,3);risca(g,[[xb,ya],[xa,ya]],LUZ,4);
      g.globalAlpha=.75;for(let i=0;i<=4;i++){const a=F.mix(xb+1,xa-1,i/4),b=F.mix(xb+12*PX,xa-12*PX,i/4);risca(g,[[a,ya],[b,ya+40*PX]],LUZ,1.3)}for(const k of[.36,.7])risca(g,[[F.mix(xb+1,xb+12*PX,k),ya+40*PX*k],[F.mix(xa-1,xa-12*PX,k),ya+40*PX*k]],LUZ,1.3);g.globalAlpha=1}
    const v=F.entra(t,TP+.1,.35),des=(u,e)=>F.atleta(g,F.mapa(S,X(u),h),pose(u),0,sobe(u),e);
    [.46,.8].forEach((f,i)=>{if(z>f)des(f,F.eco(p.c,.13+.05*i))});des(z,F.estilo(p.c));
    if(v>0){const J=F.ossos(pose(TP)),xd=X(TP)+J.d1[0]*S,xc=xd-S*.17,y1=Y(alc),y2=Y(mx),lr=yr+4.5,le=y1>=yr?Math.max(y1+4.5,lr+15):Math.min(y1+4.5,lr-15);g.globalAlpha=v;
      traco(g,xc-6,y1,xr+5,y1);traco(g,xc-6,y2,xd+S*.1,y2);F.cota(g,xc,y1,xc,F.mix(y1,y2,F.entra(t,TP+.1,.5)),INK,2.5,6);
      txt(g,f1(mx/100,2)+' m',xd+S*.13,y2+5,15,'left',INK,800);txt(g,`em pé ${f1(alc/100,2)}`,xr+9,le,12);
      txt(g,`rede ${f1(rede[0]/100,2)}`,xr+9,lr,12);if(comAro)txt(g,`aro ${f1(aro[0]/100,2)}`,xt-8,ya-8,12,'right');g.globalAlpha=1}}}}

/* o que a câmera no chão vê: pés na altura medida, com régua ao lado, média da idade e resultado anterior */
function cenaCMJ(o,ant){const F=FG(),TP=1.12,est=+(o.a&&o.a.est)||(idadeDe(o.a)&&idadeDe(o.a)<13?142:172),teto=Math.max(60,Math.ceil((o.x+14)/10)*10);
  return{dur:6.4,fim:6.4,des(g,w,h,t,p){const PX=h/Math.max(124,o.x+est*.5),S=est*PX,x=w*.61,Y=c=>h-c*PX,xr=w-15,z=Math.min(Math.max(t,0)*.95,TP),sobe=u=>{const q=(u-F.T0)/(F.T1-F.T0);return q<=0||q>=1?0:4*o.x/est*q*(1-q)};
    risca(g,[[xr,h],[xr,Y(teto)]],LUZ,2);for(let c=0;c<=teto;c+=5){const k=c%10===0;risca(g,[[xr,Y(c)],[xr-(k?12:6),Y(c)]],LUZ,k?2:1.3);if(k&&c)txt(g,String(c),xr-17,Y(c)+4.5,12.5,'right')}
    const des=(u,e)=>F.atleta(g,F.mapa(S,x,h),F.quadros(F.QUAD,u),0,sobe(u),e);
    if(z>.7)des(.02,F.eco(p.c,.13));if(z>.94)des(.94,F.eco(p.c,.2));des(z,F.estilo(p.c));
    // sola do pé a cada 1/30 s, da saída ao ponto mais alto
    const n=Math.max(3,Math.round(Math.sqrt(2*o.x/981)*30)),xs=x-S*.135,k=F.lim((z-F.T0)/(TP-F.T0),0,1);for(let i=0;i<=n;i++){const u=i/n;if(u>k)break;g.beginPath();g.arc(xs-13,Y(o.x*(1-(1-u)*(1-u))),2.4,0,7);g.fillStyle=LUZ;g.fill()}
    const v=F.entra(t,TP/.95+.05,.35);if(v>0){g.globalAlpha=v;F.cota(g,xs,h-1.5,xs,F.mix(h,Y(o.x),F.entra(t,TP/.95+.05,.5)),INK,2.5,6);traco(g,xs+8,Y(o.x),xr-36,Y(o.x));
      const M=[];if(o.p&&o.p.meio>0)M.push([o.p.meio,'média '+f1(o.p.meio)]);if(ant&&(!M.length||Math.abs(ant.x-M[0][0])*PX>3))M.push([ant.x,ant.dia+': '+ant.txt]);M.sort((a,b)=>b[0]-a[0]);
      M.forEach(([c,s],i)=>{traco(g,20,Y(c),xs-22,Y(c),LUZ,2,[5,4]);const y=i?Math.max(Y(c)+16,Y(M[0][0])+11):Y(c)-6;if(y<h-4)txt(g,s,20,y,12.5)});g.globalAlpha=1}}}}

/* uma perna de cada vez: as duas no ar, cada uma na sua altura */
function cenaUNI(o){const F=FG(),TP=1.12;return{dur:6.4,fim:6.4,des(g,w,h,t,p){const mx=Math.max(o.D,o.E),PX=Math.min(h/84,h*.42/mx),S=172*PX,Y=c=>h-c*PX,z=Math.min(t*.95,TP),X=[w*.6,w*.865];
    ['D','E'].forEach((k,i)=>{const alt=o[k],sobe=u=>{const q=(u-F.T0)/(F.T1-F.T0);return q<=0||q>=1?0:4*alt/172*q*(1-q)},des=(u,e)=>{g.save();g.translate(X[i],0);g.scale(-1,1);F.atleta(g,F.mapa(S,0,h),F.quadros(F.UMA,u),0,sobe(u),{...e,uma:true});g.restore()};
      if(z>.93)des(.93,F.eco(p.c,.17));des(z,F.estilo(p.c));
      const v=F.entra(t,TP/.95+.05+i*.15,.35);if(v>0){const xc=X[i]-S*.004,y=Math.min(Y(alt)+19,h-24);g.globalAlpha=v;F.cota(g,xc,h-1.5,xc,F.mix(h,Y(alt),v),INK,2.5,6);txt(g,f1(alt)+' cm',xc-10,y,16,'right',INK,800);txt(g,k==='D'?'direita':'esquerda',xc-10,y+15,12,'right');g.globalAlpha=1}});
    const v=F.entra(t,TP/.95+.5,.4);if(v>0&&Math.abs(o.D-o.E)*PX>3){g.globalAlpha=v;const y=Y(mx),a=o.D>o.E?0:1;traco(g,X[a]+(a?-S*.03:S*.03),y,X[1-a]+(a?-S*.02:S*.02),y,LUZ,2,[5,4]);g.globalAlpha=1}}}}

/* corrida no tempo real: para quando o atleta cruza a linha */
const naPista=(d,T,t)=>{// metros já corridos no instante t, com o formato da corrida do Bolt esticado para o tempo T
  const tb=t*bolt(Math.min(d,100))/T;return d<=100?reta(BOLT.map(q=>q[1]),BOLT.map(q=>q[0]),tb):d*t/T};
function raias(o,ant){const R=[{n:perso()?prim(o.a)||'Atleta':'Você',T:o.x,eu:true}],m=o.p&&o.p.meio>0?o.p.meio+(o.p.corr||0):0;if(ant)R.push({n:ant.dia,T:ant.x});if(m)R.push({n:'Média',T:m});if(o.d<=100)R.push({n:'Usain Bolt',T:bolt(o.d)});return R.sort((a,b)=>a.T-b.T)}
function cenaSPR(o,ant){const F=FG(),R=raias(o,ant),k=Math.max(1,o.x/6),ini=.7,fimT=ini+o.x/k;
  return{dur:fimT+5.2,fim:fimT+5.2,des(g,w,h,t,p){const n=R.length,y0=h*(n>3?.385:.42),al=(h-y0)/n,S=Math.min(al*.84,74),xa=20,xl=w-30,m=c=>xa+(xl-xa)*c/o.d,q=F.lim((t-ini)*k,0,o.x),fim=q>=o.x,v=F.entra(t,fimT+.15,.35);
    g.fillStyle=F.tinta(p.c,INK,.07);for(let i=0;i<n;i+=2)g.fillRect(0,y0+al*i,w,al);for(let i=0;i<n;i++)risca(g,[[0,y0+al*i],[w,y0+al*i]],LUZ,1.5);g.fillStyle=LUZ;g.fillRect(xl-1.5,y0,3,h-y0);
    R.forEach((c,i)=>{const y=y0+al*(i+1),d=q>0?naPista(o.d,c.T,q):0,x=m(d)-S*.13,des=(xx,e)=>{if(xx<w+S)F.atleta(g,F.mapa(S,xx,y-3),q>0?F.corre((xx+400)/(S*2.35)+.1,11):F.POSE.largada,0,.015,e)};
      txt(g,c.n,xa-6,y-al+16,12);txt(g,f1(c.T,2)+' s',xa-6,y-al+32,15.5,'left',INK,800);
      if(c.eu&&q>0)for(let j=3;j>0;j--)des(m(naPista(o.d,c.T,Math.max(0,q-j*.1)))-S*.13,F.eco(p.c,.08+.06*(3-j)));des(x,c.eu?F.estilo(p.c):F.eco(p.c,.45));
      if(v>0&&!c.eu){g.globalAlpha=v;if(d<o.d-.05)txt(g,f1(o.d-d)+' m atrás',Math.max(x-S*.34,104),y-9,12.5,'right');else txt(g,`chegou ${f1(o.x-c.T,2)} s antes`,xl-10,y-9,12.5,'right');g.globalAlpha=1}});
    const br=fim?1-F.lim((t-fimT)/.45,0,1):0;if(br>0){g.globalAlpha=.6*br;g.fillStyle=LUZ;g.fillRect(xl-12,y0,24,h-y0);g.globalAlpha=1}}}}

/* escada dos níveis: cada degrau é um nível do teste, na velocidade dele */
const LV={leger:Array.from({length:21},(_,i)=>i+1),ir1:Object.keys(YYV.ir1).map(Number),ir2:Object.keys(YYV.ir2).map(Number)},NV={leger:l=>Math.round((8+.5*l)*60/72),ir1:l=>({5:1,9:1,11:2,12:3,13:4})[l]||8,ir2:l=>({11:1,15:1,17:2,18:3,19:4})[l]||8};
/* nível em que o VO2máx médio da idade cairia, pela mesma conta do app */
function nivelMedio(o){const m=o.p&&o.p.meio,A=idadeDe(o.a);if(!m)return null;if(o.r.test==='leger'){const V=A&&A<18?(m-31.025+3.248*A)/(3.238+.1536*A):(m+24.4)/6;return V<8.5?null:(V-8)/.5}
  const d=(m-(o.r.test==='ir1'?36.4:45.3))/(o.r.test==='ir1'?.0084:.0136);if(d<40)return null;let s=0;for(const l of LV[o.r.test]){const n=NV[o.r.test](l)*40;if(s+n>=d)return l+(d-s)/n;s+=n}return null}
function cenaVV(o,ant){const F=FG(),T=o.r.test,L=LV[T],[l,s]=o.est||[L[0],0],k=Math.max(0,L.indexOf(l)),u=F.lim(s/NV[T](l),0,1),me=nivelMedio(o),km=me?L.indexOf(Math.floor(me)):-1,ka=ant&&ant.est?L.indexOf(ant.est[0]):-1,n=Math.min(L.length,Math.max(9,k+3,km+2,ka+2)),D=1.9;
  return{dur:D+4.8,fim:D+4.8,des(g,w,h,t,p){const lw=w/n,h0=h*.12,dh=(h*.6-h0)/(n-1),S=Math.min(h*.3,118),top=i=>h-h0-dh*i,q=F.lim(t/D,0,1),ate=(k+u)*F.suave(q),ic=Math.min(Math.floor(ate),k);
    for(let i=0;i<n;i++){const y=top(i),f=F.lim(ate-i,0,1),xi=i*lw+1,li=lw-2,num=(x0,x1,cor)=>{if(x1-x0<.5)return;g.save();g.beginPath();g.rect(x0,y,x1-x0,h-y);g.clip();txt(g,String(L[i]),(i+.5)*lw,h-9,13,'center',cor,800);g.restore()};
      g.fillStyle=F.tinta(p.c,INK,.13);g.fillRect(xi,y,li,h-y);g.fillStyle=INK;g.fillRect(xi,y,li*f,h-y);num(xi,xi+li*f,LUZ);num(xi+li*f,xi+li,INK)}
    // referências: linha na altura do degrau, com o nome do lado livre da escada
    const v=F.entra(t,D,.4),marca=(i,s)=>{if(i<2||i>=n)return;g.globalAlpha=v;traco(g,20,top(i),i*lw-3,top(i),LUZ,2,[5,4]);txt(g,s,20,top(i)-6,12.5);g.globalAlpha=1};
    if(v>0){marca(km,'média da idade: nível '+L[km]);if(ka>=0&&ka!==km)marca(ka,`${ant.dia}: ${ant.v.nivel}`)}
    const xx=ate*lw,yy=top(ic),yb=ic&&ic===Math.floor(ate)?F.mix(top(ic-1),yy,F.lim((ate-ic)/.25,0,1)):yy;F.atleta(g,F.mapa(S,Math.max(S*.22,xx-S*.05),yb),F.corre(xx/(S*1.2)+.1,8),0,.01,F.estilo(p.c))}}}

/* teste de Cooper: a rua inteira na largura do desenho; o atleta corre até a distância que fez e as referências ficam marcadas */
function cenaCOO(o,ant){const F=FG(),me=o.p&&o.p.meio>0?o.p.meio:0,mx=Math.max(o.x,me,ant?ant.x:0)*1.1,D=2.4;return{dur:D+4.2,fim:D+4.2,des(g,w,h,t,p){const y0=h-26,S=Math.min(h*.31,122),X=m=>18+(w-34)*m/mx,u=F.suave(F.lim(t/D,0,1)),m=o.x*u,x=X(m),v=F.entra(t,D,.4);
    const fila=(L,c)=>{g.fillStyle=F.tinta(p.c,INK,c);for(const[a,l,k]of L)g.fillRect(a*w,y0-k*h,l*w,k*h)};fila([[.02,.1,.2],[.15,.07,.29],[.25,.13,.16],[.42,.08,.25],[.53,.14,.18],[.7,.07,.31],[.8,.17,.21]],.06);fila([[0,.07,.1],[.1,.12,.14],[.3,.09,.09],[.47,.1,.13],[.64,.13,.1],[.85,.1,.14]],.12);
    F.chao(g,w,y0);g.fillStyle=INK;g.fillRect(0,y0,w,h-y0);g.fillStyle=F.tinta(INK,p.c,.9);g.fillRect(0,y0+2,Math.max(0,x),4);
    for(let k=500;k<mx;k+=500){g.fillStyle=LUZ;g.fillRect(X(k)-1,y0+2,2,6);if(k%1000===0)txt(g,k/1000+' km',X(k),h-5,11.5,'center',LUZ)}
    const pose=m=>F.corre(m/(o.x/9)+.1,9),px=q=>Math.max(S*.24,q);for(let i=4;i>0;i--){const q=m-i*mx*.035;if(q>0&&u<1)F.atleta(g,F.mapa(S,px(X(q)),y0),pose(q),0,.012,F.eco(p.c,.08+.06*(5-i)))}F.atleta(g,F.mapa(S,px(x),y0),pose(m),0,.012,F.estilo(p.c));
    if(v>0){g.globalAlpha=v;const R=[];if(me)R.push([me,'média '+mil(me)+' m']);if(ant)R.push([ant.x,ant.dia+': '+ant.txt+' m']);R.sort((a,b)=>a[0]-b[0]).forEach(([k,s],i)=>{const y=y0-S*1.12-i*19;traco(g,X(k),y0,X(k),y+4,LUZ,2,[5,4]);const f=X(k)>w*.5;txt(g,s,X(k)+(f?5:-5),y,12.5,f?'right':'left')});g.globalAlpha=1}}}}

/* altura e envergadura na proporção real, dentro do quadrado do lado da altura */
function cenaMED(o){const F=FG(),R=o.h&&o.e?o.e/o.h:1,Q=Math.max(1,R);return{dur:6,fim:6,des(g,w,h,t,p){const S=Math.min(h*.54,(w-104)/Q),x=w-18-S*Q/2,u=F.entra(t,.1,1.1),m=F.mapa(S,x,h),bra=(R-.232)/.796,ab=F.mix(12,90,u),v=F.entra(t,1.1,.5);
    if(o.h){g.globalAlpha=v;g.strokeStyle=LUZ;g.lineWidth=2;g.setLineDash([5,5]);g.strokeRect(x-S/2,h-S,S,S);g.setLineDash([]);g.globalAlpha=1}
    for(const a of[14,38,64])if(ab>a)F.frente(g,m,0,0,a,{cor:F.tinta(p.c,INK,.13),bra});F.frente(g,m,0,0,ab,{cor:INK,pano:LUZ,pontos:LUZ,bra});
    if(v>0){g.globalAlpha=v;const ye=h-S-14,xa=x-S*Q/2-14;if(o.e){F.cota(g,F.mix(x,x-S*R/2,v),ye,F.mix(x,x+S*R/2,v),ye,INK,2.5,6);txt(g,f1(o.e,0)+' cm',x,ye-10,16,'center',INK,800)}
      if(o.h){F.cota(g,xa,h-1.5,xa,F.mix(h,h-S,v),INK,2.5,6);txt(g,f1(o.h,0),xa-10,h-S/2,16,'right',INK,800);txt(g,'cm',xa-10,h-S/2+15,12,'right')}g.globalAlpha=1}}}}
const cena=(o,ant)=>!FG()?null:o.t==='sa'?cenaSA(o):o.t==='cmj'?cenaCMJ(o,ant):o.t==='uni'?cenaUNI(o):o.t==='sprint'&&o.x>0&&o.d>0?cenaSPR(o,ant):o.t==='vo2'?cenaVV(o,ant):o.t==='coo'?cenaCOO(o,ant):o.t==='med'?cenaMED(o):{...FIG.CENA.salto,des:(g,w,h,t,p)=>FIG.CENA.salto.des(g,w,h,t,{...p,pe:0,topo:h*.34,v:o.x,rot:false})};

/* ---------- textos do resultado ---------- */
const DE=g=>(/^(mulheres|meninas)/.test(g)?'das ':'dos ')+g,falta=(v,s)=>(v<2?'Falta ':'Faltam ')+s,cx=s=>s?s[0].toUpperCase()+s.slice(1):s;
const nb=s=>String(s).replace(/(\d) (cm|m|s|km\/h|ml|anos|%)(?![\wà-ú])/g,'$1\u00a0$2'),lista=t=>String(t).split(' / ').join(', ').replace(/, ([^,]*)$/,' e $1');
const fmt=(o,x)=>o.t==='coo'?mil(x):f1(x,o.t==='sa'?0:o.t==='sprint'?2:1),UN={'ml/kg/min':'ml/kg/min',s:'s',cm:'cm'};
/* quem é o sujeito das frases: "você" no celular do aluno, o primeiro nome no do personal */
function voz(o){const n=perso()?prim(o.a):'';return{V:n||'Você',v:n||'você',seu:(x,f)=>n?`${f?'a':'o'} ${x} de ${n}`:`${f?'sua':'seu'} ${x}`}}
/* limites de cada faixa como o app mostra (no sprint, com o tempo do bipe até a saída já somado), da pior para a melhor */
function faixas(p){const d=p.casas,e=Math.pow(10,-d),C=p.cortes.map(c=>c+(p.corr||0)),F=x=>p.un==='m'?mil(x):f1(x,d);
  if(p.inv){const L=C.map(x=>Math.floor(x/e+1e-6)*e);return['mais de '+F(L[0]),...[1,2,3].map(i=>`${F(L[i]+e)} a ${F(L[i-1])}`),'até '+F(L[3])]}
  const L=C.map(x=>Math.ceil(x/e-1e-6)*e);return['menos de '+F(L[0]),...[1,2,3].map(i=>`${F(L[i-1])} a ${F(L[i]-e)}`),F(L[3])+' ou mais']}
/* lugar dentro da própria faixa, de 0 (começo) a 1 (fim) */
function dentro(p){const C=p.cortes,k=p.inv?-1:1,E=[C[0]-(C[1]-C[0]),...C,C[3]+(C[3]-C[2])].map(c=>c*k);return lim((p.x*k-E[p.i])/(E[p.i+1]-E[p.i]),.04,.96)}
const NOME={sa:['salta mais que','salto'],cmj:['salta mais que','salto'],vo2:['tem mais fôlego que','fôlego'],coo:['tem mais fôlego que','fôlego'],sprint:['corre mais rápido que','tiro']};
/* a frase grande do cartaz e a linha de apoio */
function frase(o){const{V,v,seu}=voz(o),p=o.p,M=meta(o);
  if(o.t==='uni'){const d=Math.abs(o.D-o.E),f=o.fraca==='esquerda'?'direita':'esquerda';return!o.fraca?[`${cx(seu('salto',0))} é igual nas duas pernas.`,'Continue medindo as duas a cada 8 semanas.']
    :o.real?[`${cx(seu('perna '+f,1))} salta ${f1(d)} cm mais que a ${o.fraca}.`,o.i>=2?'É uma diferença que vale a pena treinar.':'É uma diferença comum entre atletas.']
    :['As duas pernas saltam quase igual.',`A diferença de ${f1(d)} cm cabe na oscilação de um salto para o outro.`]}
  if(o.t==='med'){const d=Math.round(o.e-o.h);return[o.h&&o.e?d>0?`Os braços abertos passam a altura em ${d} cm.`:d<0?`Os braços abertos ficam ${-d} cm abaixo da altura.`:'Os braços abertos têm a mesma medida da altura.':'Medida salva no histórico.',o.h?'A altura é a régua da câmera em todos os saltos.':o.e?'Meça também a altura para comparar os braços com o corpo.':'O salto e alcance conta a partir daqui.']}
  if(o.t==='vo2'&&!(o.x>0)&&!o.est)return['O teste parou antes do primeiro nível.','Faça de novo e siga os bipes até onde der.'];
  if(o.t==='solto')return['Um salto só ainda não dá classificação.','Faça os 3 saltos do protocolo e salve a média.'];
  if(!p){const id=idadeDe(o.a);if(!o.a)return['Resultado salvo sem atleta.','Com nome, idade e sexo, o app mostra onde ele fica.'];if(!id||!o.a.sexo)return['Falta pouco para saber onde este resultado fica.','Complete idade e sexo no cadastro.'];
    return o.t==='sprint'?[`${V} fez uma média de ${f1(o.kmh)} km/h.`,`Não há tabela publicada para ${f1(o.d,o.d%1?1:0)} m nesta idade. Com ${id<18?20:30} m, o app classifica.`]:['Resultado salvo no histórico.','Não há tabela publicada para esta idade. Compare com os seus próprios resultados.']}
  const[mais,nome]=NOME[o.t],g=DE(p.grupo),prox=M&&M.prox,pr=prox?`${falta(prox.falta,fmt(o,prox.falta))} ${p.un} para o próximo nível: ${prox.nome.replace(' (acima da média)','')}.`:'É a faixa mais alta da tabela.';
  const med=p.pct?p.meio:p.cortes[1],fm=Math.abs(p.x-med),sub=p.pct?p.pct<36:p.i<2;
  if(sub)return[`${falta(fm,fmt(o,Math.max(fm,o.t==='sprint'?.01:o.t==='sa'||o.t==='coo'?1:.1)))} ${p.un} para ${v} chegar à média ${g}.`,prox&&prox.v!==med+(p.corr||0)&&p.i===0?pr:'É a primeira meta. Dá para treinar isso.'];
  if(p.pct)return[`${V} ${mais} ${p.pct}% ${g}.`,pr];
  if(p.i===4)return[`${cx(seu(nome,0))} está na melhor faixa ${g}.`,pr];
  return[`${falta(prox.falta,fmt(o,prox.falta))} ${p.un} para ${v} chegar ao nível ${prox.nome.replace(' (acima da média)','')}.`,`Hoje ${seu(nome,0)} está ${p.i===3?'acima da':'na'} média ${g}.`]}

/* o que os números querem dizer: número grande e uma frase */
const PROF={cmj:34.8,uni:17.4};// 203 jogadores profissionais de futebol, Read et al., 2021
function achados(o){const v=o.v,a=o.a||{},id=idadeDe(a),{V}=voz(o),A=[],ad=(n,u,t,d)=>A.push({n,u,t,d}),voo=(+v.voo_media_ms||+v.voo_ms||0)/1000,homem=a.sexo==='M'&&id>=18&&id<=35;
  const ar=()=>{if(voo>.1)ad(f1(voo,2),'s','No ar',`${V} sai do chão a ${f1(9.81*voo/2*3.6,0)} km/h.`)},cv=()=>{if(v.saltos_cm&&+v.variacao_pct>=0)ad(f1(v.variacao_pct),'%','Variação entre os saltos',`Foram ${esc(lista(v.saltos_cm).replace(/,(?=\d)/g,'\u2060,'))} cm. Quanto mais parecidos, mais confiável é a média.`)};
  if(o.t==='sa'){const al=alcance(o);if(al){const mx=Math.round(al+o.x),M=marcos(o),ab=M.filter(m=>m[0]<=mx).at(-1),ac=M.find(m=>m[0]>mx);
      ad(f1(mx/100,2),'m','Ponto mais alto',[ab&&`Passa ${mx-ab[0]} cm ${ab[2]} (${f1(ab[0]/100,2)} m).`,ac&&`${falta(ac[0]-mx,ac[0]-mx)} cm para chegar ${ac[2].replace(/^da /,'à ').replace(/^do /,'ao ')} (${f1(ac[0]/100,2)} m).`].filter(Boolean).join(' '))}ar();cv()}
  if(o.t==='solto')ar();
  if(o.t==='cmj'){ar();if(homem){const d=o.x-PROF.cmj;ad(f1(PROF.cmj),'cm','Futebol profissional',`É a média de 203 jogadores neste mesmo salto. ${Math.abs(d)<.3?`${V} está igual.`:`${V} está ${f1(Math.abs(d))} cm ${d>0?'acima':'abaixo'}.`}`)}cv()}
  if(o.t==='uni'){const b=+v.dois_pes_cm;if(b>0)ad(f1((o.D+o.E)/b*100,0),'%','As duas pernas somadas',`Direita ${f1(o.D)} e esquerda ${f1(o.E)} cm, contra ${f1(b)} cm com os dois pés juntos.`);
    if(homem)ad(f1(PROF.uni),'cm','Futebol profissional',`É a média de 203 jogadores em uma perna. ${V} faz ${f1(Math.max(o.D,o.E))} cm na perna mais forte.`);
    ad(f1(o.cv),'%','Oscilação entre os saltos',o.real?`A diferença entre as pernas é maior que isso, então ela é real.`:`A diferença entre as pernas é menor que isso. Repita em outro dia para confirmar.`)}
  if(o.t==='sprint'&&o.x>0){if(o.kmh>0)ad(f1(o.kmh),'km/h','Velocidade média',`São ${f1(o.d/o.x,2)} metros por segundo, contando a saída.`);
    if(o.d<=100&&o.x<=9.58){const m=reta(BOLT.map(q=>q[1]),BOLT.map(q=>q[0]),o.x);if(m>o.d)ad(f1(m,0),'m','No mesmo tempo, Usain Bolt',`Foi onde ele estava com ${o.txt} s no recorde mundial (Berlim, 2009).`)}
    if(o.p&&o.p.corr)ad(f1(o.x-BIPE,2),'s','Tempo que entra na tabela',`O app conta desde o bipe e as tabelas, desde o primeiro passo. Por isso saem ${f1(BIPE,2)} s.`)}
  if(o.t==='vo2'){const k=o.r.test==='leger'?20:40,vel=o.est?(k===20?8+.5*o.est[0]:VYY(o.r.test,o.est[0])):0;if(o.dist)ad(mil(o.dist),'m','Distância',k===20?`São ${o.dist/20} corridas de 20 m, uma atrás da outra.`:`São ${o.dist/40} tiros de ida e volta (2 × 20 m).`);
    if(vel){const s=Math.round(3600/vel);ad(f1(vel,vel%1?1:0),'km/h','Velocidade no fim',`É o ritmo de ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')} por quilômetro.`)}
    if(o.x>0)ad(f1(o.x),'ml/kg/min','VO₂máx estimado','É quanto oxigênio o corpo consegue usar no esforço máximo. A tabela da idade usa este número.')}
  if(o.t==='coo'){const C=root.CORRIDA&&CORRIDA.NUCLEO,ve=o.dist/720;if(o.vo2)ad(f1(o.vo2),'ml/kg/min','VO₂máx estimado',`É quanto oxigênio o corpo consegue usar no esforço máximo: ${f1(o.vo2/3.5,0)} vezes o que gasta parado.`);
    if(C&&ve>0)ad(C.porKm(ve),'por km','Ritmo médio',`São ${f1(ve*3.6)} km/h sem parar por 12 minutos.`);const fo=C&&id>=20&&o.vo2?C.idadeFolego(o.vo2,a.sexo):null;
    if(fo)ad((fo<=25?'até ':'')+fo+(fo>=85?'+':''),'anos','Idade do fôlego',`É a idade em que este VO₂máx é a média ${a.sexo==='F'?'das mulheres':'dos homens'}.${Math.abs(fo-id)>=3&&!(fo<=25&&id<=25)?fo<id?` ${V} tem ${id}: fôlego de gente mais nova.`:` ${V} tem ${id}: treinar baixa este número.`:''}`);
    if(+a.massa>0)ad(f1(a.massa*o.dist/1000,0),'kcal','Energia gasta','Perto de 1 kcal por quilo a cada quilômetro corrido.')}
  if(o.t==='med'){if(o.h&&o.e)ad(f1(o.e/o.h,2),'','Envergadura ÷ altura','Braço longo ajuda a alcançar mais alto e mais longe.');if(o.al)ad(f1(o.al/100,2),'m','Alcance em pé','É a partir dele que o app mede o salto e alcance.');
    const W=id>=6&&id<=19&&(a.sexo==='M'||a.sexo==='F')&&OMS[a.sexo][id];if(W&&o.h)ad(f1(W[1],0),'cm','Altura do meio na idade',`Aos ${id} anos, a faixa mais comum vai de ${f1(W[0],0)} a ${f1(W[2],0)} cm (OMS).`)}
  return A}

/* ---------- pedaços da tela ---------- */
const sec=(t,x='')=>`<div class="sh"><h3>${t}</h3>${x}</div>`,ini=r=>r.date.slice(8,10)+'/'+r.date.slice(5,7)+'/'+r.date.slice(0,4);
const PES='<svg viewBox="0 0 26 82" aria-hidden="true"><circle cx="13" cy="6.6" r="5.6"/><path d="M7 14.6h12a3.6 3.6 0 0 1 3.6 3.6v20a2 2 0 0 1-4 0V21h-.9v57.6a2.2 2.2 0 0 1-4.4 0V47h-.6v31.6a2.2 2.2 0 0 1-4.4 0V21h-.9v17.2a2 2 0 0 1-4 0v-20A3.6 3.6 0 0 1 7 14.6z"/></svg>';
/* número do cartaz: valor, casas para a contagem e a palavra que vai embaixo */
function placa(o){if(o.t==='coo')return[o.txt,o.x,'metros em 12 minutos'];if(o.t==='vo2'&&o.est)return[o.v.nivel,null,'nível em que parou'];if(o.t==='vo2')return[o.txt,o.x,o.x>0?'ml/kg/min':'nenhum nível completo'];if(o.t==='uni')return[o.txt,o.x,'% de diferença'];if(o.t==='sprint')return[o.txt,o.x,'segundos'];if(o.t==='med')return[f1(o.h||o.e||o.al,0),o.h||o.e||o.al,'centímetros'+(o.h&&o.e?' de altura':'')];return[o.txt,o.x,'centímetros']}
/* quanto falta correr, saltar ou baixar para a nota subir: "cada 30 m a mais valem 1 ponto" */
function ponto(o){const p=o.p,k=p&&p.pto;if(!(k>0)||!p.nota||p.nota>=99)return'';const n=x=>x===1?'vale 1 ponto':`vale ${x} pontos`,cm=1/k;
  return o.t==='coo'?`cada ${Math.max(5,Math.round(k/5)*5)} m a mais valem 1 ponto`:o.t==='vo2'?`cada ${f1(k)} de VO₂máx a mais vale 1 ponto`:o.t==='sprint'?`cada ${f1(Math.max(.01,k),2)} s a menos vale 1 ponto`:cm>=1.5?`cada 1 cm a mais ${n(Math.round(cm))}`:`cada ${Math.round(k)||1} cm a mais vale 1 ponto`}
const linhaNota=o=>{const p=o.p,t=ponto(o);return p&&p.nota?`<p class="ntl"><b>Nota ${p.nota}</b><span>A média ${DE(p.grupo)} é 50${t?`, e ${t}`:''}.</span></p>`:''};
/* escada das faixas: serve de gráfico e de tabela */
function escada(o){const p=o.p;if(o.t==='uni'){const R=[['Pequena','até 3,3%'],['Moderada','3,4 a 8,7%'],['Grande','8,8 a 14,9%'],['Muito grande','15% ou mais']],E=[0,3.35,8.75,14.95,25];
    return`<ol class="esc">${R.map(([n,f],i)=>`<li${i===o.i?` class="on" style="--p:${f1(100-lim((o.as-E[i])/(E[i+1]-E[i]),.04,.96)*100,0)}%"`:''}><span>${n}</span><b>${f}</b>${i===o.i?`<em><i></i></em>`:''}</li>`).join('')}</ol>`}
  if(!p)return'';const M=meta(o),F=faixas(p),fx=M&&M.prox?`${o.t==='sprint'?'−':'+'}${fmt(o,M.prox.falta)}${o.t==='vo2'?'':' '+p.un}`:'';
  return`<ol class="esc">${[4,3,2,1,0].map(i=>`<li${i===p.i?` class="on" style="--p:${Math.round(dentro(p)*100)}%"`:''}><span>${i===p.i?p.n[i].replace(' (acima da média)',''):p.n[i]}</span>${i===p.i+1&&fx?`<small>${fx}</small>`:''}<b>${F[i]}</b>${i===p.i?'<em><i></i></em>':''}</li>`).join('')}</ol>${linhaNota(o)}`}
/* de cada 10 pessoas do grupo, quantas ficam abaixo */
function dez(o){const p=o.p;if(!p||!p.pct||p.pct<36)return'';const k=lim(Math.round(p.pct/10),1,10),{v}=voz(o),q=o.t==='vo2'||o.t==='coo'?'têm menos fôlego que':o.t==='sprint'?'correm menos que':'saltam menos que';
  return`<div class="card dez" data-ap><div class="pess" role="img" aria-label="${k} de 10">${Array.from({length:10},(_,i)=>`<i class="${i<k?'s':''}" style="--i:${i}">${PES}</i>`).join('')}</div><p>De cada 10 ${esc(p.grupo)}, <b>${k} ${k===1?q.replace('têm','tem').replace('correm','corre').replace('saltam','salta'):q} ${esc(v)}</b>.</p></div>`}
/* evolução e meta: resultados já feitos, a próxima faixa e o que os estudos encontraram em 8 semanas */
function curva(o,W){const T=serie(o.r,S().results).filter(r=>r.date<=o.r.date).slice(-5).map(r=>ler(r,o.a)).filter(q=>q.x>0),M=meta(o),n=T.length;if(!M||!n||(M.sem&&n<2))return'';
  const H=222,x0=24,xf=W-(M.sem?24:78),slots=n-1+(M.sem?0:1),X=i=>slots?x0+(xf-x0)*i/slots:W/2,inv=M.inv?-1:1,F=x=>fmt(o,x);
  const V=[...T.map(q=>q.x),...(M.sem?[]:[M.lo,M.hi])],mi=Math.min(...V),ma=Math.max(...V),amp=Math.max(ma-mi,Math.abs(ma)*.06),pv=M.prox&&(M.prox.v<=ma+amp*1.1&&M.prox.v>=mi-amp*1.1)?M.prox.v:null,A=[mi,ma,...(pv?[pv]:[])],a=Math.min(...A)-amp*.22,b=Math.max(...A)+amp*.2,Y=v=>{const u=(v-a)/(b-a);return 18+(H-56)*(inv>0?1-u:u)};
  const xu=X(n-1),yu=Y(T[n-1].x),alvo=soma(o.r.date,SEMANAS*7),dt=d=>String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'),base=H-26,yl=Y(M.lo),yh=Y(M.hi),larg=Math.abs(yl-yh)>=30,meioL=pv&&T.some((q,i)=>X(i)<150&&Y(q.x)-Y(pv)<3&&Y(pv)-Y(q.x)<30);
  const rot=(q,i)=>{if(i&&i<n-1)return'';const y=Y(q.x),yp=pv?Y(pv):-99,sobe=!i&&n>1&&Y(T[1].x)<y-6,sob=(sobe||yp<y&&y-yp<34)&&y+30<base;return`<text class="vl" x="${X(i)}" y="${sob?y+25:y-14}" text-anchor="${i===0&&n>1?'start':'middle'}">${F(q.x)}</text>`};
  return`<svg class="cv" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${T.map(q=>`${q.dia}: ${F(q.x)} ${M.un}`).join('; ')}${M.sem?'':`; em 8 semanas, de ${F(M.lo)} a ${F(M.hi)}`}" style="--g:var(--g-${o.cor})">
    <line class="ex" x1="0" x2="${W}" y1="${base}" y2="${base}"/>
    ${pv?`<line class="mt" x1="0" x2="${W}" y1="${Y(pv)}" y2="${Y(pv)}"/><text class="mr" x="${meioL?X(n-1)/2+W*.12:0}" y="${Y(pv)-7}">${esc(M.prox.nome.replace(' (acima da média)',''))}: ${F(pv)}</text>`:''}
    ${M.sem?'':`<path class="lq" d="M${xu} ${yu}L${xf} ${Math.min(yl,yh)}V${Math.max(yl,yh,Math.min(yl,yh)+4)}Z"/><line class="md" x1="${xu}" y1="${yu}" x2="${xf}" y2="${Y(M.med)}"/><circle class="alv" cx="${xf}" cy="${Y(M.med)}" r="5"/>${larg?`<text class="vl" x="${xf+12}" y="${yh+6}">${F(M.hi)}</text><text class="vl" x="${xf+12}" y="${yl+6}">${F(M.lo)}</text>`:`<text class="vl" x="${xf+12}" y="${Y(M.med)+6}">${F(M.med)}</text>`}<text class="dx" x="${xf}" y="${H-8}" text-anchor="middle">${dt(alvo)}</text>`}
    ${n>1?`<polyline class="ln" pathLength="100" points="${T.map((q,i)=>X(i)+','+Y(q.x)).join(' ')}"/>`:''}
    ${T.map((q,i)=>`<g class="pt" data-l="${q.dia}: ${F(q.x)} ${M.un}"><circle cx="${X(i)}" cy="${Y(q.x)}" r="${i===n-1?7:5}"/>${rot(q,i)}<text class="dx" x="${X(i)}" y="${H-8}" text-anchor="${i===0&&n>1?'start':'middle'}">${q.dia}</text><rect x="${X(i)-22}" y="0" width="44" height="${base}" fill="transparent"/></g>`).join('')}</svg>`}
function metaTxt(o){const M=meta(o),T=serie(o.r,S().results).filter(r=>r.date<=o.r.date),F=x=>fmt(o,x),{v}=voz(o);if(!M)return null;const p0=T.length>1?ler(T[0],o.a):null,d=p0?o.x-p0.x:0,pos=M.inv?d<0:d>0;
  const evo=p0&&Math.abs(d)>=(o.t==='sprint'?.01:o.t==='sa'||o.t==='coo'?1:.1)?`<b>${d>0?'+':'−'}${F(Math.abs(d))}${o.t==='uni'?'%':' '+o.un}</b> desde ${p0.dia}${pos?'':'. Oscilar é normal: vale a média dos últimos testes'}.`:'';
  if(M.sem)return{evo,tit:'Sua evolução',txt:M.prox?`O próximo nível é <b>${esc(M.prox.nome)}</b>, a partir de ${F(M.prox.v)} ${o.un}.`:'',nota:o.t==='uni'?'No gráfico, mais alto é mais equilibrado.':''};
  const igual=F(M.lo)===F(M.hi);return{evo,tit:perso()?'Próxima meta':'Sua próxima meta',txt:`Com cerca de 8 semanas de ${M.g.que}, o ganho médio dos estudos leva ${esc(v)} de ${F(o.x)} para <b>${igual?'perto de '+F(M.med):`${F(M.lo)} a ${F(M.hi)}`} ${o.un}</b>.${M.prox?M.prox.alcanca?` Dá para chegar ao nível <b>${esc(M.prox.nome.replace(' (acima da média)',''))}</b>.`:` O nível ${esc(M.prox.nome.replace(' (acima da média)',''))} começa em ${F(M.prox.v)} ${o.un}.`:''}`,nota:`Fonte do ganho: ${M.g.fonte}. Não é promessa: depende do treino, do sono e da alimentação.${M.inv?' No gráfico, mais alto é mais rápido.':''}`}}
/* as quatro qualidades em barras, com a linha da média da idade no meio */
function perfil(q,o){const at=o&&{sa:'pot',cmj:'pot',sprint:'vel',vo2:'res',coo:'res',uni:'equ'}[o.t];return`<div class="card pf" data-ap>${q.Q.map(x=>`<a class="pfl${x.k===at?' eu':''}" href="#${x.o?'resultado/'+encodeURIComponent(x.o.r.id):x.rota}" style="--g:var(--g-${x.cor});--c:var(--c-${x.cor})"><span>${x.nome}</span>${x.nota?`<i><u style="--v:${x.nota}%"></u></i><b>${x.nota}</b>`:x.o?`<em>${x.o.txt} ${esc(x.o.un)}, sem tabela</em>`:'<em class="md">medir agora</em>'}</a>`).join('')}<p class="note">A linha no meio é a média da idade (50).${q.geral?` ${q.n<4?'Nota parcial':'Nota geral'}: <b>${q.geral}</b>.`:''}</p></div>`}
/* convite: o que trabalhar, em três linhas, e o botão. O treino em si é o serviço do personal */
function palco(o,q,a){const pe=perso(),M=o&&meta(o),L=focos(o,q,a),n=prim(a),T=root.TREINO,preco=T&&T.SERV.preco,pr=M&&M.prox&&M.prox.nome.replace(' (acima da média)','');
  const tit=pe?`O que trabalhar com ${esc(n)}`:o&&o.t==='uni'&&o.i?'Como igualar as pernas':pr?`Como chegar ao nível ${esc(pr)}`:o?'Como ir além':'Como subir a sua nota',tr=a&&a.tr,ped=a&&a.ped;
  const bot=!a?`<a class="btn bco" href="#atletas">Fazer meu cadastro</a>`:pe?`<a class="btn bco" href="#aluno">${tr?'Abrir o treino':'Montar o treino'} de ${esc(n)}</a>`:tr?`<a class="btn bco" href="#treino">Abrir meu treino</a><button class="cz2" data-t="manda">Enviar este resultado ao personal</button>`:ped?`<button class="btn bco" data-t="manda">Enviar resultado ao personal</button><p class="pq">Seu pedido foi feito em ${ped.d.slice(8,10)}/${ped.d.slice(5,7)}.</p>`:`<button class="btn bco" data-t="ofsim">Quero meu treino</button><p class="pq">${preco?esc(preco):`Valor combinado direto com ${esc(PERSONAL())}`}</p>`;
  return`<div class="palco of" id="rOf"><canvas data-cena="treino" aria-hidden="true"></canvas><div class="ofx"><small>Treino individual</small><h3 class="metal">${tit}</h3></div>
    <ol>${L.map(f=>`<li style="--c:var(--c-${f.cor})"><b>${esc(f.t)}</b><span>${esc(f.d)}</span></li>`).join('')}</ol>
    <p class="ofp">${pe?'São pontos de partida pelos resultados. Você decide o treino.':`${esc(PERSONAL())} monta os exercícios, as cargas e a progressão em cima dos seus números e envia para este app.`}</p>${bot}</div>`}
const FONTES={sa:'Salto e alcance é o ponto mais alto da mão no salto menos o alcance em pé (teste de Sargent). Vale a média dos 3 saltos mais parecidos.',cmj:'A altura vem do tempo no ar: gravidade × tempo² ÷ 8. Mãos no quadril. Vale a média dos 3 saltos mais parecidos.',uni:'Diferença = (perna maior − perna menor) ÷ perna maior. As faixas são os quartis de 203 jogadores profissionais de futebol (Read et al., 2021).',sprint:'O tempo vai do bipe até o corpo cruzar a linha na câmera. No desenho, as posições no meio do caminho são uma estimativa com o formato da corrida de Usain Bolt em Berlim, 2009.',vo2:'O VO₂máx é estimado pelo nível em que a pessoa parou (vai e vem: Léger, 1988 e 1989; Yo-Yo: Bangsbo, 2008).',coo:'VO₂máx = 22,351 × quilômetros − 11,288 (Cooper, 1968). A fórmula nasceu com homens adultos; em jovens e em mulheres a margem de erro é maior. Em uma revisão de vários estudos, a distância em 12 minutos acompanhou o VO₂máx de laboratório com correlação de 0,78 (Mayorga-Vega et al., 2016). Para comparar, repita no mesmo percurso, com clima parecido.',med:'Medida por foto com referência, na parede ou pelo Medir o ambiente.',solto:'Um salto isolado. A classificação usa a média de 3.'};
function fontes(o){const p=o.p,M=meta(o),L=[FONTES[o.t]];if(p)L.push(`Tabela: ${p.fonte}, ${p.grupo}.${p.corr?` Os tempos da tabela já estão somados aos ${f1(BIPE,2)} s entre o bipe e o primeiro passo (Haugen et al., 2012).`:''}`,p.pct?`Este resultado fica à frente de ${p.fora?`menos de ${p.fora}`:p.pct}% do grupo. Na nota de 0 a 100, 50 é a média e cada desvio-padrão vale 20 pontos: 30 fica à frente de 16% do grupo, 70 de 84% e 90 de 98%.`:'A nota de 0 a 100 divide as cinco faixas em partes iguais: 50 é o meio da faixa Média.');
  if(o.t==='uni')L.push('A nota de equilíbrio vai de 100 (pernas iguais) para baixo: 50 é o fim da faixa Moderada.');
  if(M&&!M.sem)L.push(`Projeção de 8 semanas: ${M.g.fonte}, média de vários estudos.`);if(o.t==='coo')L.push(`${{gps:'Distância pelo GPS do celular, com filtro para tirar o tremor do sinal'+(+o.v.precisao_gps_m>0?` (precisão informada de ${o.v.precisao_gps_m} m por ponto)`:'')+'. Em lugar aberto o erro costuma ficar em poucos por cento.',pista:'Distância contada em voltas e metros.'}[o.v.metodo]||''}`.trim(),'Os metros da tabela são o VO₂máx da tabela passado pela mesma fórmula.','Tempos em 5 e 10 km: Riegel, 1981. Ritmos de treino: partes da velocidade média do teste (65 a 75%, 88 a 92%, 100 a 105% e 110 a 120%), como ponto de partida. Batimentos: máximo de 208 − 0,7 × idade (Tanaka et al., 2001), que varia uns 10 bpm de pessoa para pessoa, com as faixas do ACSM.');if(o.t==='cmj'||o.t==='uni')L.push('Futebol profissional: Read et al., J Athl Train, 2021.');
  return`<details class="card ft"><summary>Como calculamos</summary>${L.map(x=>`<p class="note">${esc(x)}</p>`).join('')}</details>`}

/* ---------- a tela do resultado ---------- */
const dec=s=>{try{return decodeURIComponent(s||'')}catch(e){return''}};
let presos=[],largura=0;const larga=()=>{presos.forEach(x=>x&&x.solta());presos=[]};
const prende=(el,c,o)=>{const F=FG();if(!F||!el)return null;const x=F.vivo(el,c,o);presos.push(x);return x};
function cartaz(o){const[n,num,un]=placa(o),[h,s]=frase(o),c=n.length>3?' m':'',v=o.v,det=o.t==='sa'||o.t==='cmj'?v.saltos_cm?`3 saltos: ${esc(String(v.saltos_cm).replace(/ \/ /g,' · '))}`:'':o.t==='vo2'&&o.x>0?`VO₂máx ${o.txt}`:o.t==='coo'&&o.vo2?`VO₂máx ${f1(o.vo2)}`:o.t==='sprint'&&o.kmh>0?`${f1(o.kmh)} km/h`:'';
  return`<article class="cz" style="--c:var(--c-${o.cor})" data-ap><div class="cena"><canvas id="rCena" role="img" aria-label="${esc(o.nome)}: ${esc(n)} ${esc(un)}"></canvas><div class="pl"><small>${o.t==='uni'?'Uma perna':esc(o.nome)}</small><b class="${c}"${num!=null&&num>0?` data-n="${num}" data-c="${(n.split(',')[1]||'').length}" data-t="${esc(n)}" data-d="1500"`:''}>${esc(n)}</b><span>${esc(un)}</span></div></div>
    <div class="pe2">${o.nivel?`<p class="nv">${o.p?barras(o.p.i):o.t==='uni'?barras(4-o.i):''}<b>${esc(o.nivel.replace(' (acima da média)',''))}</b></p>`:''}<h2>${nb(esc(h))}</h2><p>${nb(esc(s))}</p><p class="dt">${[perso()&&o.a?esc(o.a.nome):'',ini(o.r),det].filter(Boolean).join(' · ')}</p></div></article>`}
function relatorio(){const B=$('#rBox');if(!B)return;larga();const id=dec(location.hash.split('/')[1]),r=S().results.find(x=>x.id===id);
  if(!r){B.innerHTML=`<div class="card"><p style="margin:0"><b>Este resultado não está mais aqui.</b></p><div class="row"><a class="btn pri" href="#resultados">Ver todos os resultados</a></div></div>`;return}
  const a=S().athletes.find(x=>x.id===r.aid);if(a&&S().cur!==a.id){S().cur=a.id;KN.save();KN.sync()}
  const o=ler(r,a),L=S().results,q=a?qualidades(a,L):null,ant=serie(r,L).filter(x=>x.date<r.date||x.date===r.date&&L.indexOf(x)<L.indexOf(r)).map(x=>ler(x,a)).filter(x=>x.x>0).at(-1),semCad=a&&(!idadeDe(a)||!a.sexo),cf=o.v.conferir;
  largura=B.clientWidth;const W=Math.max(240,largura-38),M=metaTxt(o),cv=curva(o,W),A=achados(o),es=escada(o);
  B.innerHTML=cartaz(o)
    +(cf?`<div class="card avs"><b>Vale conferir esta medida</b><p class="note">${esc(cx(String(cf)))}${o.t==='coo'?/fechou o app/.test(cf)?'. A distância pode estar errada. Antes do próximo teste, abra os ajustes do celular em Aplicativos, Kinetra, Bateria e escolha Sem restrições.':'. A distância pode estar errada: refaça em lugar aberto, longe de prédios altos'+(/GPS (parou|ficou)/.test(cf)?', sem apagar a tela. O botão Tela preta, durante a corrida, deixa guardar o celular no bolso.':'.'):'. A média pode estar errada: refaça em vídeo de 60 q/s, de frente, com a mão inteira na imagem.'}</p></div>`:'')
    +(!a?`<div class="card avs"><b>De quem é este resultado?</b><p class="note">Cadastre nome, idade e sexo para saber onde ele fica.</p><div class="row"><a class="btn pri" href="#atletas">Fazer cadastro</a></div></div>`:semCad?`<div class="card avs"><b>Complete o cadastro</b><p class="note">Com idade e sexo, o app mostra em que faixa este resultado fica.</p><div class="row"><button class="pri" data-r="cad">Completar agora</button></div></div>`:'')
    +(es?sec(o.t==='uni'?'Tamanho da diferença':'Onde '+(perso()?esc(prim(a)):'você')+' está',o.p?`<span>${esc(cx(o.p.grupo))}</span>`:'')+`<div class="card" style="--c:var(--c-${o.cor})">${es}</div>`:'')+(a?`<div style="--g:var(--g-${o.cor})">${dez(o)}</div>`:'')
    +(A.length?sec('O que os números dizem')+`<div class="ach">${A.map(x=>`<div data-ap><b>${x.n}${x.u?`<small${x.u.length>4?' class="q"':''}>${x.u}</small>`:''}</b><span><strong>${x.t}</strong>${nb(x.d)}</span></div>`).join('')}</div>`:'')
    +(o.t==='coo'&&root.CORRIDA&&CORRIDA.extra?`<div style="--g:var(--g-vv)">${CORRIDA.extra(o,{alvo:(meta(o)||{}).prox?Math.ceil(meta(o).prox.v):0,V:voz(o).V,idade:a?idadeDe(a):0})}</div>`:'')
    +(M&&cv?sec(M.tit)+`<div class="card mt0" data-ap>${M.evo?`<p class="evo" style="--g:var(--g-${o.cor})">${M.evo}</p>`:''}${cv}<p class="lei" id="rLei" hidden></p>${M.txt?`<p class="mtx">${nb(M.txt)}</p>`:''}${M.nota?`<p class="note">${esc(M.nota)}</p>`:''}</div>`:'')
    +(q&&o.t!=='med'?sec(q.n>1?(perso()?'Perfil de '+esc(prim(a)):'Seu perfil'):'Complete o perfil','<a href="#resultados">ver tudo</a>')+perfil(q,o):'')
    +(q&&o.t!=='med'?palco(o,q,a):'')
    +`<div class="acs"><a class="btn" href="#${o.rota}">Fazer de novo</a><button data-r="cartao">Cartão para postar</button></div>`+fontes(o)+`<div class="row" style="justify-content:center"><button class="tlink" data-r="apaga">Apagar este resultado</button></div>`;
  const c=cena(o,ant),k=HEX[o.cor];if(c)prende($('#rCena'),c,{c:k,rot:false});for(const x of $$('canvas[data-cena=treino]',B))prende(x,'treino',{c:'#0d0d0e',escuro:true,fx:.8,topo:18,pe:16});
  B._o=o;B._ant=ant;liga(B);fita(o,a)}
/* barra discreta embaixo, só para o aluno que ainda não pediu treino e enquanto o convite não está na tela */
let ofe=null;function fita(o,a){let f=$('#rFita');if(f)f.remove();if(ofe)ofe.disconnect();const alvo=$('#rOf');if(!alvo||!a||perso()||a.tr||a.ped||!root.IntersectionObserver)return;
  f=document.createElement('div');f.id='rFita';f.hidden=true;f.innerHTML=`<span>Quer subir de nível?</span><button data-r="desce">Ver o treino</button>`;$('#rBox').appendChild(f);let pas=false,per=false;const m=()=>{f.hidden=!(pas&&!per)};
  ofe=new IntersectionObserver(E=>{for(const e of E)if(e.target===alvo)per=e.isIntersecting||e.boundingClientRect.top<0;else pas=!e.isIntersecting&&e.boundingClientRect.top<0;m()});ofe.observe(alvo);const cz=$('#rBox .cz');if(cz)ofe.observe(cz)}

/* ---------- perfil do atleta (#resultados) ---------- */
const faisca=(T,inv)=>{if(T.length<2)return'';const V=T.map(q=>q.x*(inv?-1:1)),a=Math.min(...V),b=Math.max(...V),X=i=>5+110*i/(T.length-1),Y=v=>30-22*(b>a?(v-a)/(b-a):.5);return`<svg class="fa" viewBox="0 0 120 36" aria-hidden="true"><polyline pathLength="100" points="${V.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ')}"/>${V.map((v,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${i===V.length-1?4.4:2.6}"/>`).join('')}</svg>`};
function quadro(x,a){const o=x.o,cs=`--c:var(--c-${x.cor})`;if(!o)return`<a class="ql vz" href="#${x.rota}" style="${cs}"><b>${x.nome}</b><span>${{pot:'3 saltos com a câmera',vel:'Um tiro de 10 a 100 m',res:'12 minutos de corrida na rua',equ:'3 saltos em cada perna'}[x.k]}</span><em>Medir agora${SETA}</em></a>`;
  const T=serie(o.r,S().results).map(r=>ler(r,a)).filter(q=>q.x>0).slice(-8),p0=T[0],d=T.length>1?o.x-p0.x:0,z=fmt(o,Math.abs(d)),u=o.t==='uni'?'%':' '+o.un,bom=o.t==='sprint'||o.t==='uni'?d<0:d>0;
  const evo=T.length<2?'Primeiro teste':/^0(,0+)?$/.test(z)?`Igual a ${p0.dia}`:`${d>0?'+':'−'}${z}${u} desde ${p0.dia}`;
  return`<a class="ql" href="#resultado/${encodeURIComponent(o.r.id)}" style="${cs}" data-ap><b>${x.nome}</b>${x.nota?`<i class="nt"><u data-n="${x.nota}">${x.nota}</u><small>de 100</small></i>`:''}<strong>${esc(curto(o)[0])}<small>${esc(curto(o)[1])}</small></strong><span>${esc(o.nome)}${o.nivel?` · ${esc(o.nivel.replace(' (acima da média)',''))}`:''}</span>
    ${x.nota?`<div class="tr"><u style="--v:${x.nota}%"></u></div>`:''}<div class="ev">${faisca(T,o.t==='sprint'||o.t==='uni')}<em class="${bom?'up':''}">${evo}</em></div></a>`}
/* de cada resultado, o anterior que dá para comparar com ele (L em ordem de data) */
function antesDe(L){const M=new Map(),A=new Map();for(const r of L){if(tipoDe(r)==='med'||!tem(r))continue;const k=r.aid+'|'+chave(r);if(M.has(k))A.set(r,M.get(k));M.set(k,r)}return A}
const mudou=(o,r0)=>{if(!r0)return'';const d=o.x-ler(r0,o.a).x,z=fmt(o,Math.abs(d));if(!Number.isFinite(d)||/^0(,0+)?$/.test(z))return'';return`<em${(o.t==='sprint'||o.t==='uni'?d<0:d>0)?' class="up"':''}>${d>0?'+':'−'}${z}${o.t==='uni'?'%':o.t==='vo2'?' VO₂máx':' '+o.un}</em>`};
const linhaH=(r,a,ant)=>{const o=ler(r,a);return`<a class="hi" href="#resultado/${encodeURIComponent(r.id)}" style="--g:var(--g-${o.cor})"><i></i><span><b>${esc(o.nome)}</b><small>${ini(r)}${o.nivel?' · '+esc(o.nivel.replace(' (acima da média)','')):''}</small></span><strong>${o.t==='vo2'&&o.est?esc(o.v.nivel):o.t==='med'&&o.h&&o.e?f1(o.h,0)+' × '+f1(o.e,0):o.txt+(o.t==='uni'?'%':o.txt==='—'?'':' '+esc(o.un))}${mudou(o,ant)}</strong></a>`};
const linhas=(L,a)=>{const A=antesDe(S().results);return`<div class="card hl2">${L.map(r=>linhaH(r,a,A.get(r))).join('')}</div>`};
let todos=false;
function historico(L,a){const n=L.length,A=antesDe(S().results);return n?`<div class="card hl2">${(todos?L:L.slice(0,8)).map(r=>linhaH(r,a,A.get(r))).join('')}${n>8&&!todos?`<button data-r="todos">Mostrar os ${n} resultados</button>`:''}</div>`:`<div class="card"><p class="note" style="margin:0">${a?'Nenhum resultado ainda. Escolha um teste na tela Testes.':'Escolha um atleta no topo.'}</p></div>`}
function painel(){const B=$('#pfBox');if(!B)return;larga();const a=cur(),L=S().results,pe=perso();
  if(!a){B.innerHTML=`<div class="card avs"><b>Cadastre o atleta para ver a nota</b><p class="note">A nota compara cada teste com pessoas da mesma idade e do mesmo sexo.</p><div class="row"><a class="btn pri" href="#atletas">Fazer cadastro</a></div></div>`;return}
  const q=qualidades(a,L),med=q.Q.filter(x=>x.o).length,M=L.filter(r=>r.aid===a.id&&tipoDe(r)==='med').at(-1),m=M&&ler(M,a);
  B.innerHTML=topo(a,q)+`
    ${sec('As quatro qualidades')}<div class="qls">${q.Q.map(x=>quadro(x,a)).join('')}</div>
    ${m&&(m.h||m.e)?`<a class="ql co" href="#resultado/${encodeURIComponent(M.id)}" style="--c:var(--c-med)"><b>Corpo</b><strong>${f1(m.h||m.e,0)}${m.h&&m.e?` × ${f1(m.e,0)}`:''}<small>cm</small></strong><span>${m.h&&m.e?'Altura e envergadura':'Medida'}${m.al?` · alcance em pé ${f1(m.al/100,2)} m`:''}</span></a>`:''}
    ${med?`<div style="margin-top:26px">${palco(null,q,a)}</div>`:''}`;
  for(const x of $$('canvas[data-cena=treino]',B))prende(x,'treino',{c:'#0d0d0e',escuro:true,fx:.8,topo:18,pe:16});liga(B)}
/* nome, anel e nota geral */
function topo(a,q=qualidades(a,S().results)){const pe=perso(),med=q.Q.filter(x=>x.o).length,semCad=!idadeDe(a)||!a.sexo,g=q.geral,grp=(a.sexo==='F'?'das ':'dos ')+(a.sexo==='F'?idadeDe(a)<18?'meninas':'mulheres':idadeDe(a)<18?'meninos':'homens')+' da '+(pe?'mesma':'sua')+' idade';
  const diz=semCad&&med?'Complete idade e sexo no cadastro para calcular a nota.':!med?(pe?'Faça o primeiro teste com este atleta.':'Faça o primeiro teste e veja onde você está.'):!g?'Com duas medidas o app calcula a nota geral.':`50 é a média ${grp}. ${g>=58?(pe?'Está acima dela.':'Você está acima dela.'):g>=43?(pe?'Está perto dela.':'Você está perto dela.'):'Ainda dá para subir bastante.'}`;
  return`<div class="oi"><h2>${esc(a.nome)}</h2><p>${[a.idade&&a.idade+' anos',a.sexo&&(a.sexo==='F'?'feminino':'masculino'),a.est&&f1(+a.est,a.est%1?1:0)+' cm',a.massa&&f1(+a.massa,a.massa%1?1:0)+' kg'].filter(Boolean).map(esc).join(' · ')||'Cadastro sem dados'}</p></div>
    <div class="hero ph"><div class="anel">${anel(q.Q)}<div><b${g?` data-n="${g}"`:''}>${g||med+'/4'}</b><span>${g?'nota geral':'medidas feitas'}</span></div></div><div class="phx"><h3>${g?q.n<4?`Nota parcial, com ${q.n} de 4 medidas`:'Nota geral de 0 a 100':pe?'A nota ainda não saiu':'Sua nota ainda não saiu'}</h3><p>${diz}</p>${semCad?'<button class="btn bco" data-r="cad">Completar cadastro</button>':''}</div></div>`}

/* ---------- cartão para postar: imagem 9:16 feita na hora, com o mesmo desenho do cartaz ---------- */
function quebra(g,s,w){const L=[];let l='';for(const p of s.split(' ')){const t=l?l+' '+p:p;if(g.measureText(t).width>w&&l){L.push(l);l=p}else l=t}L.push(l);return L}
async function cartao(o,ant){const F=FG(),W=360,H=640,K=3,c=document.createElement('canvas'),g=c.getContext('2d'),cor=HEX[o.cor],[n,,un]=placa(o),[h]=frase(o),T0=76,HC=384,C=cena(o,ant);c.width=W*K;c.height=H*K;
  try{await Promise.all([document.fonts.load('800 90px Archivo'),document.fonts.load('700 14px Archivo')])}catch(e){}
  g.scale(K,K);g.fillStyle=cor;g.fillRect(0,0,W,H);if(C){g.save();g.translate(0,T0);C.des(g,W,HC,C.dur,{c:cor,rot:false});g.restore()}
  const nm=prim(o.a);if('letterSpacing'in g)g.letterSpacing='1.1px';if(nm)txt(g,nm.toUpperCase(),22,T0-34,13,'left',INK,700);txt(g,(o.t==='uni'?'Uma perna':o.nome).toUpperCase(),22,T0-16,13,'left',INK,700);if('letterSpacing'in g)g.letterSpacing='0px';
  const tam=n.length>3?88:108;txt(g,n,19,T0+tam*.78,tam,'left',INK,800);txt(g,un,22,T0+tam*.78+(n.includes(',')?29:23),16,'left',INK,700);
  const y=T0+HC;g.fillStyle=INK;g.fillRect(0,y,W,H-y);let yy=y+36;if(o.nivel){const i=o.p?o.p.i:o.t==='uni'?4-o.i:-1;if(i>=0){for(let k=0;k<5;k++){g.globalAlpha=k<=i?1:.28;g.fillStyle=cor;g.fillRect(22+k*6.4,yy-5-k*4,4.6,5+k*4)}g.globalAlpha=1}txt(g,o.nivel.replace(' (acima da média)','').toUpperCase(),i>=0?62:22,yy,22,'left',LUZ,800);yy+=30}
  g.font='800 23px Archivo,"Arial Narrow",sans-serif';try{g.fontStretch='condensed'}catch(e){}for(const l of quebra(g,h,W-44).slice(0,3)){txt(g,l,22,yy,23,'left',LUZ,800);yy+=25}
  // marca
  const by=H-22;g.save();g.translate(22,by-18);g.fillStyle=LUZ;g.beginPath();g.roundRect?g.roundRect(0,0,22,22,6):g.rect(0,0,22,22);g.fill();g.scale(22/32,22/32);g.strokeStyle=INK;g.lineWidth=3.3;g.lineCap=g.lineJoin='round';g.stroke(new Path2D('M10.5 7.8v16.4M20.2 10.6l-6.4 6 7.4 7.6'));g.fillStyle=INK;g.beginPath();g.arc(23.2,7.9,2.5,0,7);g.fill();g.restore();
  if('letterSpacing'in g)g.letterSpacing='2.6px';txt(g,'KINETRA',52,by-2,15,'left',LUZ,800);if('letterSpacing'in g)g.letterSpacing='0px';txt(g,ini(o.r),W-22,by-2,12.5,'right','#bdbdbd',600);return c}
let deDentro=false;
async function abreCartao(){const B=$('#rBox'),o=B&&B._o;if(!o)return;fechaCartao();const d=document.createElement('div');d.id='rCart';d.setAttribute('role','dialog');d.setAttribute('aria-label','Cartão para postar');d.innerHTML='<img alt="Cartão com o resultado"><div class="ct"><p></p><button class="btn bco" data-r="manda" hidden>Compartilhar</button><button class="btn" data-r="fecha">Fechar</button></div>';document.body.appendChild(d);
  try{const c=await cartao(o,B._ant),b=await new Promise(r=>c.toBlob(r,'image/png'));if(!d.isConnected)return;const u=URL.createObjectURL(b),f=new File([b],'kinetra.png',{type:'image/png'});d._u=u;d._f=f;$('img',d).src=u;
    let pode=false;try{pode=!!navigator.canShare&&navigator.canShare({files:[f]})}catch(e){}$('[data-r=manda]',d).hidden=!pode;$('p',d).textContent=pode?'Pronto para os stories.':'Tire um print desta tela para postar.'}catch(e){console.error(e);fechaCartao();KN.toast('Não deu para montar o cartão')}}
function fechaCartao(){const d=$('#rCart');if(d){if(d._u)URL.revokeObjectURL(d._u);d.remove()}}

const CSS=`
/* resultado: as partes entram em sequência quando aparecem na tela */
.anima [data-ap]{opacity:0;transform:translateY(18px)}.anima [data-ap].vivo{opacity:1;transform:none;transition:opacity .5s,transform .6s cubic-bezier(.2,.8,.2,1)}
/* cartaz */
.cz{border-radius:26px;overflow:hidden;background:#0a0a0a;color:#0a0a0a;border:1px solid light-dark(#0000,#2e2e2e);box-shadow:0 18px 40px color-mix(in srgb,var(--c) 26%,transparent)}
.cz .cena{position:relative;background:var(--c)}
.cz canvas{display:block;width:100%;height:clamp(330px,101vw,430px);cursor:pointer}
.pl{position:absolute;left:20px;top:17px;pointer-events:none;display:flex;flex-direction:column;align-items:flex-start}
.pl small{font:700 12px/1.3 var(--ff);letter-spacing:.09em;text-transform:uppercase}
.pl b{font:800 clamp(92px,28vw,112px)/.86 var(--fd);font-stretch:75%;letter-spacing:-.025em;margin:3px 0 0 -4px;font-variant-numeric:tabular-nums}
.pl b.m{font-size:clamp(74px,22.6vw,90px);line-height:.95}
.pl span{font:700 16px/1.2 var(--ff);margin-top:4px}
.pe2{background:#0a0a0a;color:#fff;padding:18px 20px 20px}
.pe2 h2{margin:0;color:#fff;font-size:clamp(25px,7.2vw,33px);line-height:1.04;letter-spacing:-.005em;text-transform:none;text-wrap:balance;overflow-wrap:anywhere}
.pe2 p{margin:9px 0 0;font-size:15.5px;line-height:1.42;color:#d2d2d2}
.pe2 .nv{display:flex;align-items:center;gap:10px;margin:0 0 12px;color:#fff}
.nv b{font:800 21px/1 var(--fd);font-stretch:80%;text-transform:uppercase;letter-spacing:.02em}
.nv .nb{width:30px;height:22px;fill:var(--c)}
.pe2 .dt{margin-top:14px;padding-top:12px;border-top:1px solid #ffffff24;font-size:13.5px;color:#a8a8a8}
.avs{margin-top:12px;border:2px solid var(--acc)}.avs b{font-size:16.5px}.avs .note{margin:4px 0 0}.avs .row{margin-bottom:0}.avs a{text-decoration:none}
#rBox .sh>span,#rBox .sh>a{font:600 13.5px/1.3 var(--ff);color:var(--mut);text-align:right}#rBox .sh>a{text-underline-offset:3px}
/* escada das faixas */
.esc{list-style:none;margin:-4px 0;padding:0}
.esc li{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 12px;border-bottom:1px solid var(--line);font-size:15.5px}
.esc li:last-child{border-bottom:0}.esc li:has(+.on){border-bottom:0}
.ntl{display:flex;align-items:center;gap:14px;margin:12px 0 0;padding-top:14px;border-top:1px solid var(--line)}.ntl b{flex:none;font:800 21px/1 var(--fd);font-stretch:80%;font-variant-numeric:tabular-nums}.ntl span{font-size:14px;line-height:1.4;color:var(--mut)}
.esc span{flex:1}.esc b{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--mut)}
.esc small{font:700 12.5px/1 var(--ff);padding:6px 9px;border-radius:999px;background:var(--pan2);white-space:nowrap}
.esc .on{position:relative;min-height:66px;padding-bottom:14px;border:0;border-radius:15px;background:var(--c);color:#0a0a0a}
.esc .on span{font:800 21px/1.05 var(--fd);font-stretch:82%;text-transform:uppercase}.esc .on b{color:#0a0a0a;font-weight:700}
.esc em{position:absolute;left:12px;right:12px;bottom:11px;height:4px;border-radius:4px;background:#0000002b}
.esc em i{position:absolute;left:var(--p);top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#0a0a0a;box-shadow:0 0 0 2.5px var(--c)}
/* de cada 10 */
.dez{margin-top:12px}.dez p{margin:12px 0 0;font-size:16px;line-height:1.4}
.pess{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;align-items:end}
.pess i{display:grid;justify-items:center;color:var(--line2)}.pess svg{width:100%;max-width:27px;fill:currentColor;display:block}
.pess .s{color:var(--g)}.vivo .pess .s{animation:pulo .62s calc(var(--i)*.09s + .15s) both cubic-bezier(.3,.7,.4,1)}
@keyframes pulo{0%{transform:none;color:var(--line2)}45%{transform:translateY(-13px)}100%{transform:none;color:var(--g)}}
/* números que explicam */
.ach{display:grid;gap:0;border-top:1px solid var(--line)}
.ach>div{display:grid;grid-template-columns:minmax(0,118px) minmax(0,1fr);gap:14px;align-items:center;padding:14px 2px;border-bottom:1px solid var(--line)}
.ach b{font:800 38px/.95 var(--fd);font-stretch:76%;letter-spacing:-.01em;overflow-wrap:anywhere}.ach b small{display:inline-block;margin-left:4px;font:700 14px/1 var(--ff);letter-spacing:0;color:var(--mut)}.ach b .q{display:block;margin:5px 0 0}
.ach span{font-size:14.5px;line-height:1.42;color:var(--mut)}.ach strong{display:block;font-size:16px;color:var(--ink)}
/* evolução e meta */
.cv{display:block;width:100%;height:auto;margin:2px 0 4px;overflow:visible;font-family:var(--ff)}
.cv .ex{stroke:var(--line2)}.cv .mt{stroke:var(--mut);stroke-width:1.5;stroke-dasharray:5 4}.cv .mr{font-size:12.5px;font-weight:700;fill:var(--ink)}
.cv .ln{fill:none;stroke:var(--g);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:0}
.cv .pt{cursor:pointer}.cv .pt circle{fill:var(--g);stroke:var(--pan);stroke-width:2.5}.cv .pt.on circle{stroke:var(--ink)}
.cv .lq{fill:var(--g);opacity:.2}.cv .md{stroke:var(--g);stroke-width:2.5;stroke-dasharray:2 6;stroke-linecap:round}.cv .alv{fill:var(--pan);stroke:var(--g);stroke-width:2.5}
.cv .vl{font:800 18px var(--fd);font-stretch:80%;fill:var(--ink)}.cv .vl.p{font-size:15px}.cv .dx{font-size:12px;fill:var(--mut)}
.anima .cv .ln{stroke-dashoffset:100}.anima .vivo .cv .ln{stroke-dashoffset:0;transition:stroke-dashoffset 1s .25s ease-out}
.anima .cv .lq,.anima .cv .md,.anima .cv .alv{opacity:0}.anima .vivo .cv .lq{opacity:.2;transition:opacity .6s 1.1s}.anima .vivo .cv .md,.anima .vivo .cv .alv{opacity:1;transition:opacity .6s 1.1s}
.evo{margin:0 0 10px;font-size:15px;color:var(--mut)}.evo b{display:inline-block;margin-right:3px;font:800 25px/1 var(--fd);font-stretch:80%;color:var(--ink)}
.mtx{margin:10px 0 0;font-size:16px;line-height:1.45}.mt0 .note{margin:8px 0 0}.lei{margin:0;font-weight:700;font-size:14px;text-align:center}
/* quatro qualidades em barras */
.pf{padding:8px 18px 16px}.pfl{display:grid;grid-template-columns:104px minmax(0,1fr) 38px;gap:12px;align-items:center;min-height:48px;text-decoration:none;border-bottom:1px solid var(--line);font-size:15px}
.pfl.eu span{font-weight:700}.pfl i{position:relative;height:12px;border-radius:0 6px 6px 0;background:var(--pan2)}.pfl i::after,.ql .tr::after{content:"";position:absolute;left:50%;top:-4px;bottom:-4px;width:2px;background:var(--ink);opacity:.55}
.pfl u,.ql .tr u{position:absolute;inset:0 auto 0 0;width:var(--v);background:var(--g);border-radius:0 6px 6px 0}.anima .pfl u,.anima .ql .tr u{width:0}.anima .vivo .pfl u,.anima .vivo.ql .tr u{width:var(--v);transition:width .9s .15s cubic-bezier(.2,.8,.2,1)}
.pfl b{font:800 21px/1 var(--fd);font-stretch:80%;text-align:right;font-variant-numeric:tabular-nums}.pfl em{grid-column:2/-1;font-style:normal;font-size:14px;color:var(--mut);text-align:right}.pfl .md{text-decoration:underline;text-underline-offset:3px}.pf .note{margin:12px 0 0}
/* convite no palco */
.of{margin:26px 0 12px;padding:22px 20px 20px}.of canvas{position:absolute;right:0;top:0;width:100%;height:230px;z-index:-1;-webkit-mask:linear-gradient(#000 78%,#0000);mask:linear-gradient(#000 78%,#0000)}
.ofx{width:62%;min-height:176px;display:flex;flex-direction:column;justify-content:center;gap:9px}.ofx small{font:700 11.5px var(--ff);letter-spacing:.14em;text-transform:uppercase;color:#a8abb1}
.ofx h3{font:800 clamp(29px,8.6vw,38px)/.98 var(--fd);font-stretch:78%;text-transform:uppercase;letter-spacing:0;padding-bottom:3px}
.of ol{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:0}.of li{position:relative;padding:12px 0 12px 22px;border-top:1px solid #ffffff21}.of li::before{content:"";position:absolute;left:0;top:18px;width:9px;height:9px;border-radius:50%;background:var(--c)}
.of li b{display:block;font-size:16.5px}.of li span{font-size:14.5px;line-height:1.42;color:#c4c6ca}
.ofp{margin:6px 0 16px;padding-top:14px;border-top:1px solid #ffffff21;font-size:15px;line-height:1.45;color:#e2e3e6}
.btn.bco{width:100%;min-height:58px;background:#fff;color:#0a0a0a;border-color:#fff;font-size:17.5px;text-decoration:none}.cz2{width:100%;margin-top:9px;background:transparent;color:#fff;border-color:#ffffff57}.of .pq{margin:10px 0 0;text-align:center;font-size:13.5px;color:#a8abb1}
.acs{display:grid;grid-template-columns:1fr 1.32fr;gap:10px;margin:14px 0 12px}.acs .btn{text-decoration:none}.ft{padding:4px 18px;border-top:1px solid var(--line)}.ft .note{margin:0 0 12px}
#rFita{position:fixed;left:0;right:0;bottom:0;z-index:6;display:flex;align-items:center;gap:12px;padding:10px calc(16px + var(--sr)) calc(10px + var(--sb)) calc(16px + var(--sl));background:var(--pan);border-top:1px solid var(--line);animation:sobe .3s both}#rFita span{flex:1;font-weight:700;font-size:15.5px}#rFita button{min-height:46px;background:var(--acc);color:var(--on-acc);border-color:var(--acc)}
/* perfil */
.ph{display:grid;grid-template-columns:minmax(0,138px) minmax(0,1fr);gap:18px;align-items:center}.ph .anel div b{font-size:clamp(40px,12vw,54px)}.phx h3{color:#fff;font-size:20px;line-height:1.1;text-transform:none;letter-spacing:0}.phx p{margin:7px 0 0;font-size:14.5px;line-height:1.42;color:#cfcfcf}.phx .btn{margin-top:12px;min-height:48px;font-size:15.5px}
.qls{display:grid;gap:10px}.ql{position:relative;display:block;padding:16px 18px 14px;border-radius:var(--r);background:var(--c);color:#0a0a0a;text-decoration:none;transition:transform .14s;box-shadow:0 8px 22px color-mix(in srgb,var(--c) 24%,transparent)}.ql:active{transform:scale(.985)}
.ql>b{display:block;font:800 21px/1.05 var(--fd);font-stretch:80%;text-transform:uppercase}.ql>strong{display:block;margin-top:9px;font:800 46px/.9 var(--fd);font-stretch:76%;letter-spacing:-.015em}.ql>strong small{margin-left:5px;font:700 16px var(--ff);letter-spacing:0}.ql>span{display:block;margin-top:6px;font-size:14px;line-height:1.35;color:#0a0a0ac9}
.ql .nt{position:absolute;right:18px;top:15px;font-style:normal;text-align:right}.ql .nt u{display:block;text-decoration:none;font:800 30px/1 var(--fd);font-stretch:78%;font-variant-numeric:tabular-nums}.ql .nt small{font-size:12px;font-weight:600}
.ql .tr{position:relative;height:8px;margin:14px 0 4px;border-radius:0 5px 5px 0;background:#0000001f}.ql .tr u{background:#0a0a0a;border-radius:0 5px 5px 0}.ql .tr::after{background:#fff;opacity:1}
.ql .ev{display:flex;align-items:center;gap:12px;margin-top:10px;min-height:22px}.ql em{font-style:normal;font-size:14px;font-weight:700}.fa{width:108px;height:33px;flex:none}.fa polyline{fill:none;stroke:#0a0a0a;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}.fa circle{fill:#0a0a0a}
.ql.vz{background:transparent;color:var(--ink);border:2px dashed var(--line2);box-shadow:none}.ql.vz span{color:var(--mut)}.ql.vz em{display:flex;align-items:center;gap:6px;margin-top:10px}.ql.vz svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.ql.vz::before{content:"";position:absolute;right:18px;top:19px;width:14px;height:14px;border-radius:50%;background:var(--c)}
.ql.co{margin-top:10px}
.hl2{padding:4px 6px}.hi{display:flex;align-items:center;gap:12px;min-height:62px;padding:8px 12px;text-decoration:none;border-bottom:1px solid var(--line)}.hi:last-child{border-bottom:0}.hi i{flex:none;width:11px;height:11px;border-radius:50%;background:var(--g)}.hi span{flex:1}.hi span b{display:block;font-size:16px;line-height:1.25}.hi small{font-size:13.5px;color:var(--mut)}.hi strong{font:800 22px/1 var(--fd);font-stretch:80%;white-space:nowrap;text-align:right}.hi strong em{display:block;margin-top:3px;font:500 13px/1.2 var(--ff);font-stretch:100%;letter-spacing:0;color:var(--mut)}.hi strong em.up{font-weight:700;color:var(--ink)}.hl2 button{width:100%;margin:6px 0;border:0;background:transparent;text-decoration:underline;text-underline-offset:3px}
/* cartão para postar */
#rCart{position:fixed;inset:0;z-index:30;background:#000;display:flex;flex-direction:column;align-items:center;padding:calc(10px + var(--st)) 12px calc(12px + var(--sb));gap:10px}#rCart img{flex:1;min-height:0;max-width:100%;object-fit:contain;border-radius:18px}.ct{display:flex;align-items:center;gap:10px;width:100%;max-width:460px;color:#fff}.ct p{flex:1;margin:0;font-size:14.5px;line-height:1.35}.ct .btn{width:auto;min-height:48px;font-size:15.5px;color:#fff;background:transparent;border-color:#ffffff57}.ct .btn.bco{background:#fff;color:#0a0a0a}
@media(max-width:360px){.ach>div{grid-template-columns:94px minmax(0,1fr)}.ach b{font-size:32px}.pfl{grid-template-columns:92px minmax(0,1fr) 32px}.ph{grid-template-columns:112px minmax(0,1fr);gap:14px}.pe2{padding:16px 16px 18px}.pl{left:16px}.esc li{font-size:14.5px;padding:0 9px}.of{padding:20px 16px 16px}}
@media(min-width:700px){.cz{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr)}.cz canvas{height:460px}.pe2{display:flex;flex-direction:column;justify-content:center;padding:32px}.pe2 h2{font-size:40px}.ach{grid-template-columns:1fr 1fr;column-gap:32px}.qls{grid-template-columns:1fr 1fr}.ph{grid-template-columns:210px minmax(0,1fr);gap:34px}.ofx{width:56%}.btn.bco{max-width:420px}.phx h3{font-size:26px}}
`;

/* ---------- ligações ---------- */
let feito='';
function rota(){const t=KN.tela(),[,id,sub]=location.hash.slice(1).split('/');if(t!=='resultado'||sub!=='cartao')fechaCartao();
  if(t==='resultado'){if(feito!==id||!sub&&!$('#rBox').firstChild){relatorio();feito=id}else if(!sub)liga($('#rBox'));if(sub==='cartao')abreCartao()}
  else{feito='';const B=$('#rBox');if(B&&B.firstChild){larga();if(ofe)ofe.disconnect();B.innerHTML=''}if(t==='resultados')painel();else{const P=$('#pfBox');if(P&&P.firstChild){larga();P.innerHTML=''}}}}
const AR={cartao:()=>{deDentro=true;location.hash='resultado/'+feito+'/cartao'},fecha:()=>{if(deDentro){deDentro=false;history.back()}else location.hash='resultado/'+feito},manda:async()=>{const d=$('#rCart');try{await navigator.share({files:[d._f]})}catch(e){}},
  cad:()=>{const a=cur();if(a)KN.editar(a.id)},desce:()=>{const e=$('#rOf');if(e)e.scrollIntoView({behavior:calmo()?'auto':'smooth',block:'center'})},todos:()=>{todos=true;KN.sync()},
  apaga:b=>{if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Toque de novo para apagar';return}const id=dec(feito),ap=S().results.find(r=>r.id===id);S().results=S().results.filter(r=>r.id!==id);if(ap&&root.NUVEM)NUVEM.apagou(ap);KN.save();KN.sync();KN.toast('Resultado apagado');if(KN.tela()==='resultado')location.replace('#resultados')}};
document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b&&AR[b.dataset.r])return AR[b.dataset.r](b);const p=e.target.closest('.cv .pt');if(p){const l=$('#rLei');if(l){l.hidden=false;l.textContent=p.dataset.l}$$('.cv .pt').forEach(x=>x.classList.toggle('on',x===p));return}
    if(e.target.id==='rCena'&&presos[0])presos[0].toca()});
  addEventListener('hashchange',rota);addEventListener('kinetra:atleta',()=>{const t=KN.tela();if(t==='resultados')painel();else if(t==='resultado'){/* trocou o atleta no topo: vai para os resultados dele */const id=dec(location.hash.split('/')[1]),r=S().results.find(x=>x.id===id);if(!r||r.aid!==S().cur)location.replace('#resultados')}});// replace: o voltar não cai num resultado apagado ou de outro atleta
  let tr=0;addEventListener('resize',()=>{clearTimeout(tr);tr=setTimeout(()=>{const B=$('#rBox');if(KN.tela()==='resultado'&&B&&Math.abs(B.clientWidth-largura)>8){relatorio()}},250)});rota()});

root.RES=Object.assign(NUCLEO,{inicio,ultimo,anel,liga,cena,frase,faixas,achados,relatorio,painel,topo,linhas,historico,cartao});
})(typeof window!=='undefined'?window:globalThis);
