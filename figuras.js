/* Kinetra · figuras em movimento (versão 41; saltos parados, só para cima, na 45)
   Cronofotografia: o mesmo atleta em vários instantes do teste, como a câmera do app enxerga (silhueta + pontos do corpo).
   Tudo desenhado em canvas, sem imagem para baixar. Usado nos blocos dos testes, no topo de cada teste e nos resultados.
   Poses em ângulos absolutos (graus), atleta virado para a direita: pernas e braços contados a partir da vertical para baixo
   (positivo = para a frente), tronco e cabeça a partir da vertical para cima. Medidas em fração da estatura. */
(function(root){
'use strict';
const RAD=Math.PI/180,mix=(a,b,u)=>a+(b-a)*u,lim=(v,a,b)=>Math.max(a,Math.min(b,v)),suave=u=>u*u*(3-2*u);
const L={sh:.246,th:.248,tr:.288,ua:.170,fa:.146,ha:.062,pe:.108,cal:.036};// canela, coxa, tronco, braço, antebraço, mão, pé, calcanhar
const PE={tr:1,hd:4,t1:3,s1:-3,f1:90,t2:-2,s2:-5,f2:90,u1:4,a1:14,u2:-6,a2:8};
const P=o=>Object.assign({},PE,o);

/* ---------- poses ---------- */
const POSE={
  pe:P({}),
  alcance:P({u1:178,a1:181,u2:8,a2:20,hd:-10}),
  desce:P({tr:22,hd:14,t1:38,s1:-20,t2:33,s2:-23,u1:-30,a1:-12,u2:-38,a2:-20}),
  fundo:P({tr:43,hd:20,t1:78,s1:-37,t2:72,s2:-40,u1:-62,a1:-40,u2:-72,a2:-52}),
  sobe:P({tr:26,hd:12,t1:44,s1:-26,t2:39,s2:-28,f1:88,f2:86,u1:52,a1:92,u2:40,a2:84}),
  sai:P({tr:7,hd:-8,t1:7,s1:-9,t2:2,s2:-13,f1:38,f2:36,u1:158,a1:172,u2:58,a2:96}),
  voo:P({tr:1,hd:-16,t1:5,s1:-12,t2:-6,s2:-28,f1:24,f2:14,u1:179,a1:180,u2:-14,a2:6}),
  desceVoo:P({tr:4,hd:2,t1:14,s1:-10,t2:4,s2:-16,f1:48,f2:44,u1:112,a1:134,u2:18,a2:46}),
  pousa:P({tr:27,hd:12,t1:54,s1:-26,t2:48,s2:-30,u1:34,a1:80,u2:22,a2:70}),
  quadril:P({u1:-34,a1:42,u2:-30,a2:44}),
  qFundo:P({tr:40,hd:18,t1:76,s1:-36,t2:71,s2:-39,u1:-10,a1:74,u2:-6,a2:78}),
  qSai:P({tr:6,hd:0,t1:6,s1:-8,t2:2,s2:-12,f1:38,f2:36,u1:-30,a1:48,u2:-26,a2:50}),
  qVoo:P({tr:2,hd:0,t1:3,s1:-5,t2:-3,s2:-10,f1:22,f2:18,u1:-32,a1:44,u2:-28,a2:46}),
  largada:P({tr:46,hd:26,t1:62,s1:-26,f1:88,t2:-8,s2:-46,f2:34,u1:-70,a1:-8,u2:44,a2:118})
};
const mistura=(a,b,u)=>{const o={};for(const k in PE)o[k]=mix(a[k],b[k],u);return o};
/* entre as poses-chave: curva cúbica que passa por todas sem tranco e sem passar do alvo (Fritsch e Carlson); as inclinações ficam guardadas na sequência */
function incl(K){if(K.m)return K.m;const n=K.length;K.m=K.map(()=>({}));
  for(const k in PE){const d=[];for(let i=0;i<n-1;i++)d.push((POSE[K[i+1][1]][k]-POSE[K[i][1]][k])/(K[i+1][0]-K[i][0]));
    for(let i=0;i<n;i++){const a=d[i-1],b=d[i];if(!i||i===n-1||a*b<=0){K.m[i][k]=0;continue}const h1=K[i][0]-K[i-1][0],h2=K[i+1][0]-K[i][0],w1=2*h2+h1,w2=h2+2*h1;K.m[i][k]=(w1+w2)/(w1/a+w2/b)}}return K.m}
function quadros(K,t){const M=incl(K);let i=0;while(i<K.length-2&&K[i+1][0]<=t)i++;const a=K[i],b=K[i+1],h=b[0]-a[0],u=lim((t-a[0])/h,0,1),u2=u*u,u3=u2*u,A=POSE[a[1]],B=POSE[b[1]],o={};
  for(const k in PE)o[k]=(2*u3-3*u2+1)*A[k]+(u3-2*u2+u)*h*M[i][k]+(3*u2-2*u3)*B[k]+(u3-u2)*h*M[i+1][k];return o}

/* ciclo da corrida: ângulos da coxa e do joelho por fase (0 = pé toca o chão), interpolados em curva fechada */
const COXA=[[0,30],[.12,8],[.24,-23],[.36,-14],[.5,34],[.64,70],[.78,62],[.9,42]],JOE=[[0,20],[.12,34],[.24,14],[.36,88],[.5,124],[.64,98],[.78,48],[.9,16]],
  PONTA=[[0,6],[.12,10],[.24,42],[.36,30],[.5,8],[.64,-4],[.78,0],[.9,4]];
function curva(T,f){f=((f%1)+1)%1;const n=T.length;let i=n-1;for(let k=0;k<n;k++)if(T[k][0]<=f)i=k;const g=k=>{const q=((k%n)+n)%n;return[T[q][0]+(k>=n?1:k<0?-1:0),T[q][1]]};
  const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2),u=(f-p1[0])/(p2[0]-p1[0]),m1=(p2[1]-p0[1])/(p2[0]-p0[0])*(p2[0]-p1[0]),m2=(p3[1]-p1[1])/(p3[0]-p1[0])*(p2[0]-p1[0]),u2=u*u,u3=u2*u;
  return(2*u3-3*u2+1)*p1[1]+(u3-2*u2+u)*m1+(-2*u3+3*u2)*p2[1]+(u3-u2)*m2}
function corre(f,tronco=9,amp=1){const lado=q=>{const c=curva(COXA,q)*amp,j=curva(JOE,q)*mix(.75,1,amp),s=c-j;return{t:c,s,f:s+88-curva(PONTA,q)}},a=lado(f),b=lado(f+.5),br=q=>Math.cos(q*2*Math.PI);
  const u1=-14-50*br(f+.08)*amp,u2=-14+50*br(f+.08)*amp,cot=u=>u+88+u*.12;
  return{tr:tronco,hd:tronco*.4,t1:a.t,s1:a.s,f1:a.f,t2:b.t,s2:b.s,f2:b.f,u1,a1:cot(u1),u2,a2:cot(u2)}}

/* ---------- corpo ---------- */
function ossos(p){const s=(a,l)=>[Math.sin(a*RAD)*l,-Math.cos(a*RAD)*l],som=(a,b)=>[a[0]+b[0],a[1]+b[1]],q=[0,0],J={q};
  J.o=som(q,[Math.sin(p.tr*RAD)*L.tr,Math.cos(p.tr*RAD)*L.tr]);
  J.c=som(J.o,[Math.sin(p.hd*RAD)*.108,Math.cos(p.hd*RAD)*.108]);
  for(const n of[1,2]){const j=J['j'+n]=som(q,s(p['t'+n],L.th)),t=J['t'+n]=som(j,s(p['s'+n],L.sh)),f=p['f'+n];
    J['p'+n]=som(t,s(f-6,L.pe));J['k'+n]=som(t,s(f-118,L.cal));
    const e=J['e'+n]=som(J.o,s(p['u'+n],L.ua)),m=J['m'+n]=som(e,s(p['a'+n],L.fa));J['d'+n]=som(m,s(p['a'+n],L.ha))}
  J.base=Math.min(J.p1[1]-.012,J.k1[1]-.018,J.p2[1]-.012,J.k2[1]-.018);return J}
/* contorno entre dois círculos: as tangentes de fora ligam os raios diferentes (coxa grossa, joelho fino) */
function elo(g,a,ra,b,rb){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<=Math.abs(ra-rb)+1e-6){g.moveTo(a[0]+ra,a[1]);g.arc(a[0],a[1],Math.max(ra,rb),0,7);return}
  const an=Math.atan2(dy,dx),b1=Math.acos((ra-rb)/d);
  g.moveTo(a[0]+ra*Math.cos(an+b1),a[1]+ra*Math.sin(an+b1));g.arc(a[0],a[1],ra,an+b1,an-b1+2*Math.PI);g.arc(b[0],b[1],rb,an-b1,an+b1);g.closePath()}
function cadeia(g,E,C){for(let i=0;i<C.length-1;i++)elo(g,E(C[i][0]),C[i][1]*E.s,E(C[i+1][0]),C[i+1][1]*E.s)}
const entre=(a,b,u,dx=0,dy=0)=>[mix(a[0],b[0],u)+dx,mix(a[1],b[1],u)+dy];
/* faixa de pano (calção): da cintura até a barra, com a barra reta, e não redonda */
function pano1(g,E,a,ra,b,rb,abre=1){const A=E(a),B=E(b),dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d,r1=ra*E.s,r2=rb*E.s*abre;
  g.moveTo(A[0]+nx*r1,A[1]+ny*r1);g.lineTo(B[0]+nx*r2,B[1]+ny*r2);g.lineTo(B[0]-nx*r2,B[1]-ny*r2);g.lineTo(A[0]-nx*r1,A[1]-ny*r1);g.closePath()}
/* desenha o atleta: x = quadril, y = altura do pé mais baixo acima do chão */
function atleta(g,m,p,x,y,o={}){const J=ossos(p),q=[x,y-J.base],E=v=>[m.x(q[0]+v[0]),m.y(q[1]+v[1])];E.s=m.s;
  const cor=o.cor||'#0a0a0a',longe=o.longe||cor,pano=o.pano;
  const perna=n=>{const j=J['j'+n],t=J['t'+n];g.beginPath();
    cadeia(g,E,[[[0,0],.058],[entre(J.q,j,.28,.002),.057],[entre(J.q,j,.62,.002),.045],[j,.033],[entre(j,t,.12),.0315],[entre(j,t,.34,-.009),.0365],[entre(j,t,.68,-.003),.026],[t,.0185]]);
    cadeia(g,E,[[J['k'+n],.0195],[t,.022],[entre(t,J['p'+n],.62),.0165],[J['p'+n],.0115]]);elo(g,E(J['k'+n]),.0195*m.s,E(J['p'+n]),.0115*m.s);g.fill()};
  const braco=n=>{const om=n===1?entre(J.o,J.q,.03,-.004):entre(J.o,J.q,.04,.01),e=J['e'+n],mm=J['m'+n];g.beginPath();
    cadeia(g,E,[[om,.041],[entre(om,e,.4),.0325],[entre(om,e,.75),.0265],[e,.0225],[entre(e,mm,.28),.0255],[entre(e,mm,.7),.0175],[mm,.0135]]);cadeia(g,E,[[mm,.0135],[entre(mm,J['d'+n],.5),.0175],[J['d'+n],.0115]]);g.fill()};
  const calcao=n=>{const j=J['j'+n];g.beginPath();elo(g,E([0,.004]),.0605*m.s,E(entre(J.q,j,.2,.001)),.0605*m.s);g.fill();g.beginPath();pano1(g,E,entre(J.q,j,.02),.0605,entre(J.q,j,.56,.001),.058);g.fill()};
  g.fillStyle=longe;braco(2);g.fillStyle=longe;if(!o.uma)perna(2);if(pano&&!o.uma){const a=g.globalAlpha;g.fillStyle=o.pano2||longe;calcao(2);g.globalAlpha=a}
  g.fillStyle=cor;g.beginPath();cadeia(g,E,[[J.q,.057],[entre(J.q,J.o,.3,.003),.051],[entre(J.q,J.o,.55,.008),.058],[entre(J.q,J.o,.78,.012),.066],[entre(J.q,J.o,.95,.002),.05]]);cadeia(g,E,[[entre(J.q,J.o,.98),.034],[entre(J.o,J.c,.55),.0265],[J.c,.028]]);g.fill();
  const hr=p.hd*RAD,cx=J.c[0]+Math.sin(hr)*.014,cy=J.c[1]+Math.cos(hr)*.014,h=E([cx,cy]);g.beginPath();g.ellipse(h[0],h[1],.051*m.s,.061*m.s,hr,0,7);g.fill();
  g.beginPath();elo(g,E([cx+.014*Math.cos(hr)-.028*Math.sin(hr),cy-.014*Math.sin(hr)-.028*Math.cos(hr)]),.03*m.s,E([cx+.026*Math.cos(hr)-.036*Math.sin(hr),cy-.026*Math.sin(hr)-.036*Math.cos(hr)]),.02*m.s);g.fill();
  perna(1);if(pano){g.fillStyle=pano;calcao(1);g.beginPath();pano1(g,E,entre(J.q,J.o,-.06),.0605,entre(J.q,J.o,.19,.002),.0545);g.fill();g.fillStyle=cor}braco(1);
  if(o.pontos){const V=k=>E(J[k]),linha=ks=>{g.beginPath();ks.forEach((k,i)=>{const v=V(k);i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1])});g.stroke()},a=g.globalAlpha;
    g.strokeStyle=o.pontos;g.lineWidth=lim(m.s*.0075,1,3.5);g.lineJoin='round';g.globalAlpha=a*.75;linha(['p1','t1','j1','q','o','e1','m1']);g.globalAlpha=a;
    g.fillStyle=o.pontos;for(const k of['p1','t1','j1','q','o','e1','m1']){const v=V(k);g.beginPath();g.arc(v[0],v[1],lim(m.s*.015,1.5,6.5),0,7);g.fill()}}
  return{mao:E(J.d1),quadril:E(J.q),ombro:E(J.o),cabeca:h,pe:E(J.p1),J}}

/* atleta de frente (medidas): ab = abertura dos braços em graus a partir de baixo (90 = na horizontal); o.ab2 = o outro braço, se for diferente; o.bra = braço em relação ao comum */
function frente(g,m,x,y,ab,o={}){const E=v=>[m.x(x+v[0]),m.y(y+v[1])];E.s=m.s;const c=o.cor||'#0a0a0a',q=.53,om=.812,bk=o.bra||1;g.fillStyle=c;
  for(const d of[-1,1]){g.beginPath();cadeia(g,E,[[[d*.05,q-.01],.056],[[d*.06,q-.12],.05],[[d*.064,.33],.036],[[d*.065,.286],.0325],[[d*.069,.21],.0375],[[d*.067,.12],.026],[[d*.066,.05],.0185]]);cadeia(g,E,[[[d*.069,.032],.0195],[[d*.088,.0145],.0145]]);g.fill()}
  // tronco: contorno desenhado de um lado e espelhado
  const T=[[.026,.9],[.028,.868],[.06,.85],[.112,.832],[.128,.8],[.116,.74],[.104,.69],[.088,.625],[.09,.58],[.106,.53],[.104,.49]];g.beginPath();
  const v0=E([0,.9]);g.moveTo(...v0);const liga=A=>{for(let i=1;i<A.length-1;i++){const a=E(A[i]),b=E([(A[i][0]+A[i+1][0])/2,(A[i][1]+A[i+1][1])/2]);g.quadraticCurveTo(a[0],a[1],b[0],b[1])}const z=E(A.at(-1));g.lineTo(...z)};
  liga([[0,.9],...T]);liga(T.map(v=>[-v[0],v[1]]).reverse());g.closePath();g.fill();
  const M=[];for(const d of[-1,1]){const a=(d>0?o.ab2??ab:ab)*RAD,s=l=>[d*Math.sin(a)*l,-Math.cos(a)*l],O=[d*.104,om-.012],e=[O[0]+s(L.ua*bk)[0],O[1]+s(L.ua*bk)[1]],p=[e[0]+s(L.fa*bk)[0],e[1]+s(L.fa*bk)[1]],k=[p[0]+s((L.ha+.02)*bk)[0],p[1]+s((L.ha+.02)*bk)[1]];
    g.beginPath();cadeia(g,E,[[O,.036],[entre(O,e,.45),.031],[e,.0235],[entre(e,p,.3),.026],[p,.0145]]);cadeia(g,E,[[p,.0145],[entre(p,k,.5),.0185],[k,.012]]);g.fill();M.push(E(k),E(e),E(O))}
  if(o.pano){g.fillStyle=o.pano;g.beginPath();const S=[[0,.6],[.094,.6],[.108,.53],[.122,.375],[.018,.375],[0,.47],[-.018,.375],[-.122,.375],[-.108,.53],[-.094,.6]];S.forEach((v,i)=>{const e=E(v);i?g.lineTo(e[0],e[1]):g.moveTo(e[0],e[1])});g.closePath();g.fill();g.fillStyle=c}
  const h=E([0,.937]);g.beginPath();g.ellipse(h[0],h[1],.048*m.s,.062*m.s,0,0,7);g.fill();
  if(o.pontos){g.fillStyle=g.strokeStyle=o.pontos;g.lineWidth=Math.max(1,m.s*.0075);const r=Math.max(1.5,m.s*.015),pt=v=>{g.beginPath();g.arc(v[0],v[1],r,0,7);g.fill()},a=g.globalAlpha;
    g.globalAlpha=a*.75;g.beginPath();g.moveTo(...M[0]);g.lineTo(...M[1]);g.lineTo(...M[2]);g.lineTo(...M[5]);g.lineTo(...M[4]);g.lineTo(...M[3]);g.stroke();
    for(const d of[-1,1]){g.beginPath();g.moveTo(...E([d*.05,q]));g.lineTo(...E([d*.064,.286]));g.lineTo(...E([d*.066,.05]));g.stroke()}g.globalAlpha=a;
    [M[1],M[2],M[4],M[5],...[-1,1].flatMap(d=>[E([d*.05,q]),E([d*.064,.286]),E([d*.066,.05])])].forEach(pt)}
  return{maos:[M[0],M[3]],topo:E([0,1])}}

/* ---------- movimentos ---------- */
const mapa=(s,x0,y0)=>({s,x:v=>x0+v*s,y:v=>y0-v*s});// s = estatura em pixels
/* salto com alcance: tempo em segundos, voo de 0,9 a 1,45 */
const SALTO=[[0,'pe'],[.18,'desce'],[.46,'fundo'],[.66,'sobe'],[.8,'sai'],[1.02,'voo'],[1.2,'voo'],[1.42,'desceVoo'],[1.62,'pousa'],[1.95,'pousa'],[2.4,'pe']];
const QUAD=[[0,'quadril'],[.2,'quadril'],[.5,'qFundo'],[.8,'qSai'],[1,'qVoo'],[1.25,'qVoo'],[1.46,'qSai'],[1.64,'qFundo'],[2.1,'quadril'],[2.4,'quadril']];
const T0=.8,T1=1.44;const arco=(t,h)=>{const u=(t-T0)/(T1-T0);return u<=0||u>=1?0:4*h*u*(1-u)};


/* ---------- cenas (uma por teste) ----------
   Cada cena desenha o instante t (segundos) num retângulo w × h. o.c = cor do teste; o.v = número do atleta, quando já existe.
   ini = onde o movimento começa e termina quando é um ciclo; fim = instante em que a cena descansa. */
const hex=c=>{c=c.replace('#','');return[0,2,4].map(i=>parseInt(c.slice(i,i+2),16))},tinta=(a,b,u)=>{const A=hex(a),B=hex(b);return'#'+A.map((v,i)=>Math.round(mix(v,B[i],lim(u,0,1))).toString(16).padStart(2,'0')).join('')};
const INK='#0a0a0a',LUZ='#ffffff';
const estilo=c=>({cor:INK,longe:tinta(INK,c,.24),pano:LUZ,pano2:tinta(LUZ,c,.42),pontos:LUZ}),eco=(c,k)=>({cor:tinta(c,INK,k),longe:tinta(c,INK,k*.62)});
// atleta claro sobre fundo preto (bloco do treino)
const estiloN={cor:'#f5f5f5',longe:'#8c8c8c',pano:'#3a3a3a',pano2:'#2a2a2a',pontos:'#0a0a0a'};
const chao=(g,w,y,c=INK)=>{g.fillStyle=c;g.fillRect(0,y,w,2)};
function rotulo(g,t,x,y,tam,al='left',cor=INK){g.font=`800 ${tam}px Archivo,"Arial Narrow",system-ui,sans-serif`;try{g.fontStretch='condensed'}catch(e){}g.textAlign=al;g.textBaseline='alphabetic';g.fillStyle=cor;g.fillText(t,x,y)}
/* seta de medida: linha com um traço em cada ponta */
function cota(g,x1,y1,x2,y2,cor=INK,lw=2,b=5){const a=Math.atan2(y2-y1,x2-x1),nx=-Math.sin(a)*b,ny=Math.cos(a)*b;g.strokeStyle=cor;g.lineWidth=lw;g.lineCap='round';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.moveTo(x1-nx,y1-ny);g.lineTo(x1+nx,y1+ny);g.moveTo(x2-nx,y2-ny);g.lineTo(x2+nx,y2+ny);g.stroke()}
/* linha lisa por uma lista de pontos: média com os vizinhos e curva entre os meios */
function caminho(g,Q){const n=Q.length,k=4,M=Q.map((_,i)=>{const r=Math.min(k,i,n-1-i);let x=0,y=0;for(let j=i-r;j<=i+r;j++){x+=Q[j][0];y+=Q[j][1]}return[x/(2*r+1),y/(2*r+1)]});g.beginPath();g.moveTo(...M[0]);for(let i=1;i<n-1;i++)g.quadraticCurveTo(M[i][0],M[i][1],(M[i][0]+M[i+1][0])/2,(M[i][1]+M[i+1][1])/2);if(n>1)g.lineTo(...M[n-1])}
const espelha=(g,x,f)=>{g.save();g.translate(x,0);g.scale(-1,1);f();g.restore()};
const entra=(t,a,d)=>suave(lim((t-a)/d,0,1));
const CENA={
  /* salto e alcance: salto parado, só para cima (versão 45). O atleta não sai do lugar: os ecos ficam um em cima do outro
     (agachado, saindo do chão, no alto), a mão desenha o caminho e a medida aparece no ponto mais alto */
  salto:{dur:3.2,fim:3.2,des(g,w,h,t,o){const y0=h-(o.pe??18),alt=lim((o.v||50)/175,.14,.42),S=(y0-(o.topo??14))/(1.3+alt),x=o.cx??Math.max(S*.34,w*.4);
    chao(g,w,y0);const pose=u=>quadros(SALTO,u),des=(u,est)=>atleta(g,mapa(S,x,y0),pose(u),0,arco(u,alt),est),fim=t>2.45,volta=1-lim(t/.32,0,1);
    for(const f of[.46,.8,1.12]){const d=t-f;if(volta<=0&&!fim&&d<0)continue;des(f,eco(o.c,fim?.22:volta>0?mix(.22,.1,volta):mix(.4,.22,lim(d/.5,0,1))))}
    // caminho da ponta dos dedos: é ela que o app mede
    const ate=volta>0?1.64:Math.min(t,1.64);if(ate>.46){const Q=[];for(let u=.46;u<=ate;u+=.02){const J=ossos(pose(u));Q.push([x+J.d1[0]*S,y0-(arco(u,alt)+J.d1[1]-J.base)*S])}g.globalAlpha=volta>0?volta:1;caminho(g,Q);g.strokeStyle=LUZ;g.lineWidth=2.5;g.lineCap=g.lineJoin='round';g.stroke();g.globalAlpha=1}
    const J=ossos(pose(1.12)),xp=x+J.d1[0]*S,yp=y0-(alt+J.d1[1]-J.base)*S,ya=y0-1.27*S;
    des(fim?1.12:t,estilo(o.c));
    const u=volta>0?1:t>1.12?entra(t,1.12,.4):0;if(u>0){const xc=Math.max(xp,x)+S*.3;g.globalAlpha=volta>0?volta:1;g.setLineDash([3,4]);g.strokeStyle=INK;g.lineWidth=1.5;g.beginPath();g.moveTo(xp+S*.05,yp);g.lineTo(xc+4,yp);g.moveTo(x+S*.12,ya);g.lineTo(xc+4,ya);g.stroke();g.setLineDash([]);
      cota(g,xc,ya,xc,mix(ya,yp,u));if(o.v&&o.rot!==false){g.globalAlpha*=u;rotulo(g,o.rot||Math.round(o.v)+' cm',xc+10,(ya+yp)/2+S*.055,Math.max(13,S*.17))}g.globalAlpha=1}}},
  /* salto vertical com o celular no chão (versão 45): o que a câmera deitada vê, só do joelho para baixo. Salto parado, só para cima:
     os ecos ficam no mesmo lugar e a sola, marcada em cada quadro, sobe e desce na mesma coluna (pontos longe perto do chão, onde o pé
     está rápido, e juntos lá em cima, onde ele quase para) */
  chao:{dur:3.2,fim:3.2,des(g,w,h,t,o){const y0=h-(o.pe??18),S=o.S||h*1.72,alt=lim((o.v||32)/175,.1,.26),D=.62,xw=w-6,x=o.cx??Math.max(S*.16,Math.min(w*.36,xw-S*.62)),
      QT=u=>u<.3?mix(.2,.62,u/.3):u<.3+D?mix(.8,1.44,(u-.3)/D):mix(1.44,2.1,lim((u-.3-D)/.6,0,1)),al=u=>{const q=(u-.3)/D;return q<=0||q>=1?0:4*alt*q*(1-q)};
    chao(g,w,y0);g.fillRect(xw,y0-S*.36,2,S*.36);const des=(u,e)=>atleta(g,mapa(S,x,y0),quadros(o.perna?UMA:QUAD,QT(u)),0,al(u),{...e,uma:o.perna}),fim=t>1.7,volta=1-lim(t/.3,0,1);
    // sem ecos: com o atleta parado no lugar eles ficariam um em cima do outro; a coluna de pontos da sola mostra a subida e a descida
    // celular deitado no chão, encostado na parede, e o campo de visão dele (até perto do joelho)
    const cw=S*.098,ch=S*.05,cx=xw-cw-1,vis=.55+.45*Math.sin(Math.min(t,3)*5);g.fillStyle=LUZ;g.globalAlpha=.16+.1*vis;g.beginPath();g.moveTo(cx+4,y0-ch*.4);g.lineTo(x+S*.13,y0-S*.3);g.lineTo(x+S*.13,y0);g.lineTo(cx+4,y0);g.fill();g.globalAlpha=1;
    des(fim?.61:t,estilo(o.c));g.fillStyle=INK;g.beginPath();g.roundRect?g.roundRect(cx,y0-ch,cw,ch,ch*.2):g.rect(cx,y0-ch,cw,ch);g.fill();g.fillStyle=LUZ;g.beginPath();g.arc(cx+ch*.34,y0-ch*.34,ch*.14,0,7);g.fill();
    // a sola em cada quadro do vídeo: sobe e desce na mesma coluna
    const xs=x+S*.075;g.globalAlpha=volta>0?volta:1;for(let i=0;i<=14;i++){const u=.3+D*i/14;if(u>t&&!fim&&volta<=0)break;g.beginPath();g.arc(xs,y0-al(u)*S+1,2.1,0,7);g.fillStyle=LUZ;g.fill()}
    const u=volta>0?1:t>.62?entra(t,.62,.35):0;if(u>0){const xc=x+S*.2;cota(g,xc,y0-1,xc,mix(y0-1,y0-alt*S,u));if(o.v&&o.rot!==false){g.globalAlpha*=u;rotulo(g,o.rot||Math.round(o.v)+' cm',xc+8,y0-alt*S*.5+6,Math.max(13,S*.075))}}g.globalAlpha=1}},
  /* sprint: foto de chegada. O tempo congela quando o peito cruza a linha */
  sprint:{dur:3.4,fim:3.4,des(g,w,h,t,o){const y0=h-(o.pe??18),tp=o.topo??16,S=(y0-tp)/1.03,xl=o.xl??w*.72,V=(w+S*1.3)/1.55,X=u=>-S*.65+V*u,fase=u=>X(u)/(S*2.35),tc=(xl-S*.13+S*.65)/V;
    chao(g,w,y0);const cruz=t>=tc,z=Math.min(t,tc),brilho=cruz?1-lim((t-tc)/.4,0,1):0;g.fillStyle=LUZ;g.fillRect(xl-1.5,tp-6,3,y0-tp+6);if(brilho>0){g.globalAlpha=.55*brilho;g.fillRect(xl-10,0,20,y0);g.globalAlpha=1}
    const des=(u,e)=>atleta(g,mapa(S,X(u),y0),corre(fase(u),11),0,.02+.018*Math.cos(4*Math.PI*(fase(u)-.3)),e),volta=1-lim(t/.3,0,1);
    if(volta>0){for(let i=5;i>0;i--)des(tc-i*.115,eco(o.c,(.05+.055*(6-i))*volta));des(tc,eco(o.c,volta))}
    for(let i=5;i>0;i--){const u=z-i*.115;if(u>0)des(u,eco(o.c,.05+.055*(6-i)))}des(z,estilo(o.c));
    const u=volta>0?volta:cruz?entra(t,tc,.25):0;if(o.v&&u>0&&o.rot!==false){g.globalAlpha=u;const f=Math.max(15,S*.22);rotulo(g,o.rot||o.v,Math.max(xl-10-S*.72,8),tp+f*.8,f,'left');g.globalAlpha=1}}},
  /* vai e vem: corre de uma linha à outra e o bipe solta ondas em cada ponta */
  vaivem:{dur:3.6,ini:.98,ciclo:1,des(g,w,h,t,o){t=t%3.6;const y0=h-(o.pe??18),S=(y0-(o.topo??20))/1.03,a=S*.34,b=w-S*.34,M=1.8,ida=t<M,u=(ida?t:t-M)/M,q=lim((u-.05)/.86,0,1);
    chao(g,w,y0);for(const c of[a-S*.2,b+S*.2]){g.fillStyle=LUZ;g.beginPath();g.moveTo(c-S*.07,y0);g.lineTo(c-S*.018,y0-S*.2);g.lineTo(c+S*.018,y0-S*.2);g.lineTo(c+S*.07,y0);g.fill()}
    const des=(k,e)=>{const qk=lim((u-k-.05)/.86,0,1),xk=ida?mix(a,b,qk):mix(b,a,qk),am=lim(qk*(1-qk)*9,.12,1),pr=()=>atleta(g,mapa(S,ida?xk:0,y0),corre(qk*(b-a)/(S*1.9)+.1,8*am,am),0,0,e);ida?pr():espelha(g,xk,pr)};
    for(let i=4;i>0;i--)if(u-i*.055>.02)des(i*.055,eco(o.c,.05+.06*(5-i)));des(0,estilo(o.c));
    const lado=ida?a:b,dt=(ida?t:t-M);if(dt>.02&&dt<.75)for(let i=0;i<3;i++){const r=(dt*1.5-i*.16);if(r>0&&r<.8){g.globalAlpha=(1-r/.8)*.9;g.strokeStyle=LUZ;g.lineWidth=2.5;g.beginPath();g.arc(lado+(ida?-1:1)*S*.2,y0-S*.3,r*S*.8,ida?-.9:Math.PI-.9,ida?.9:Math.PI+.9);g.stroke()}}g.globalAlpha=1}},
  /* corrida na rua (teste de Cooper): o atleta fica no meio e a cidade passa por ele */
  rua:{dur:4,ini:.4,ciclo:1,des(g,w,h,t,o){t=t%4;const y0=h-(o.pe??18),S=(y0-(o.topo??18))/1.06,x=w*(o.fx??.64),D=S*1.6,ds=(t/4)*D*2;
    // prédios em duas distâncias; cada fila anda um número inteiro de períodos por ciclo
    const fila=(L,per,anda,cor)=>{g.fillStyle=cor;for(let k=-1;k*per<w+per*2;k++)for(const[a,l,a1]of L){const px=k*per+a*per-anda%per;if(px<w&&px+l*per>0)g.fillRect(px,y0-a1*S,l*per,a1*S)}};
    fila([[0,.16,.5],[.18,.1,.72],[.3,.2,.4],[.54,.13,.62],[.7,.22,.46]],D,ds/2,tinta(o.c,INK,.07));fila([[.05,.13,.26],[.3,.18,.34],[.62,.1,.22],[.76,.16,.3]],D,ds,tinta(o.c,INK,.14));
    chao(g,w,y0);g.fillStyle=LUZ;for(let k=-1;k*S*.4<w+S;k++)g.fillRect(k*S*.4-ds%(S*.4),y0+5,S*.2,2.5);
    const n=6,f=t/4*n,des=(k,e)=>atleta(g,mapa(S,x-k*S*1.2,y0),corre(f-k,10),0,.012+.014*Math.cos(4*Math.PI*(f-k-.3)),e);for(let i=4;i>0;i--)des(i*.12,eco(o.c,.08+.07*(5-i)));des(0,estilo(o.c))}},
  /* medidas: abre os braços e as cotas de altura e envergadura crescem */
  medidas:{dur:4.4,ini:2.2,ciclo:1,des(g,w,h,t,o){t=t%4.4;const y0=h-(o.pe??18),S=Math.min((y0-(o.topo??22)),w/1.24),u=entra(t,0,1)*(1-entra(t,3.7,.7)),x=o.cx??w/2,m=mapa(S,x,y0);chao(g,w,y0);
    for(const a of[12,38,64])frente(g,m,0,0,a,{cor:tinta(o.c,INK,.1+.08*u)});const F=frente(g,m,0,0,mix(12,90,u),{cor:INK,pano:LUZ,pontos:LUZ});
    const v=entra(t,.7,.6)*(1-entra(t,3.4,.5));if(v>0){const ye=y0-S*.93;g.globalAlpha=v;cota(g,mix(x-S*.1,x-S*.505,v),ye,x-S*.1,ye);cota(g,x+S*.1,ye,mix(x+S*.1,x+S*.505,v),ye);const xa=x-S*.36;cota(g,xa,y0-1,xa,mix(y0,y0-S*.66,v));g.globalAlpha=1}}},
  /* treino: levantamento terra, da barra no chão até em pé */
  treino:{dur:3.6,ini:1.45,ciclo:1,des(g,w,h,t,o){t=t%3.6;const y0=h-(o.pe??18),S=(y0-(o.topo??16))/1.03,x=w*(o.fx??.5),N=o.escuro,est=N?estiloN:estilo(o.c),base=N?'#0f0f0f':o.c,ec=k=>N?{cor:tinta(base,LUZ,k),longe:tinta(base,LUZ,k*.6)}:eco(base,k),y=o.anel||(N?'#f5f5f5':INK);
    chao(g,w,y0,N?'#4a4a4a':INK);const des=(q,e,k)=>{const p=quadros(TERRA,q),J=ossos(p),m=mapa(S,x-J.t1[0]*S,y0),R=atleta(g,m,p,0,0,e),a=J.m1,b=J.d1,c=[m.x((a[0]+b[0])/2),m.y((a[1]+b[1])/2-J.base)],r=S*.136;c[1]=Math.min(c[1],y0-r+1);
      if(!k){g.strokeStyle=e.cor;g.lineWidth=S*.03;g.beginPath();g.arc(c[0],c[1],r-S*.015,0,7);g.stroke();return}
      g.fillStyle=N?'#0f0f0f':INK;g.globalAlpha=N?.55:.32;g.beginPath();g.arc(c[0],c[1],r,0,7);g.fill();g.globalAlpha=1;g.strokeStyle=y;g.lineWidth=S*.034;g.beginPath();g.arc(c[0],c[1],r-S*.017,0,7);g.stroke();g.lineWidth=S*.008;g.beginPath();g.arc(c[0],c[1],r*.52,0,7);g.stroke();g.fillStyle=y;g.beginPath();g.arc(c[0],c[1],S*.026,0,7);g.fill()};
    for(const q of[.1,.62,1.3])des(q,ec(.13));des(t,est,1)}}
};
Object.assign(POSE,{terra:P({tr:67,hd:42,t1:76,s1:-15,t2:72,s2:-17,u1:-4,a1:-4,u2:-4,a2:-4}),joelho:P({tr:52,hd:30,t1:44,s1:-6,t2:41,s2:-8,u1:-6,a1:-6,u2:-6,a2:-6}),coxa:P({tr:30,hd:16,t1:24,s1:-6,t2:21,s2:-8,u1:-2,a1:-2,u2:-2,a2:-2}),topo:P({tr:-1,hd:0,t1:1,s1:-1,t2:-3,s2:-5,u1:14,a1:14,u2:12,a2:12})});
const uma={u1:-34,a1:42,u2:-30,a2:44};
Object.assign(POSE,{uPe:P({...uma,tr:3,t1:5,s1:-4,t2:12,s2:-76,f2:14}),uFundo:P({...uma,tr:31,hd:14,t1:60,s1:-31,t2:26,s2:-84,f2:6,u1:-12,a1:70,u2:-8,a2:74}),uSai:P({...uma,tr:5,t1:5,s1:-7,f1:38,t2:16,s2:-72,f2:18}),uVoo:P({...uma,tr:2,t1:2,s1:-4,f1:20,t2:8,s2:-80,f2:10})});
const UMA=[[0,'uPe'],[.25,'uPe'],[.6,'uFundo'],[.86,'uSai'],[1.1,'uVoo'],[1.25,'uVoo'],[1.46,'uSai'],[1.64,'uFundo'],[2.1,'uPe'],[2.4,'uPe']];
const TERRA=[[0,'terra'],[.2,'terra'],[.72,'joelho'],[1.02,'coxa'],[1.35,'topo'],[2.0,'topo'],[2.4,'coxa'],[2.8,'joelho'],[3.35,'terra'],[3.6,'terra']];

/* ---------- vida na tela ----------
   Um relógio só para todas as figuras, a 30 quadros por segundo. Cada bloco faz o movimento quando aparece; depois, um de cada vez,
   para a tela não virar um carnaval e a bateria durar. Para quando o bloco sai da tela, quando o app vai para o fundo e quando o
   celular está com as animações desligadas (aí fica a figura parada). o.para = função que segura o desenho enquanto a câmera mede. */
const vivos=new Set(),PAUSA=1100;let raf=0,ult=0,tm=0,rodada=[];
const calmo=()=>!!root.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const olho=root.IntersectionObserver?new IntersectionObserver(E=>{for(const e of E){const q=e.target._fig;if(!q)continue;const v=e.isIntersecting&&e.intersectionRatio>.15;if(v===q.vis)continue;q.vis=v;if(v){pinta(q);if(!q.visto){q.visto=true;q.toca=!calmo();q.t=q.t0;q.espera=q.o.atraso||0}}}acorda()},{threshold:[0,.16,.5]}):null;
const regua=root.ResizeObserver?new ResizeObserver(E=>{for(const e of E){const q=e.target._fig;if(q)pinta(q)}}):null;
function pinta(q){const el=q.el,w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;const d=Math.min(root.devicePixelRatio||1,2.5);
  if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=Math.round(w*d);el.height=Math.round(h*d)}
  const g=q.g;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);g.globalAlpha=1;try{q.C.des(g,w,h,q.t,q.o)}catch(e){q.toca=false;console.error(e)}}
const preso=q=>!!q.o.para&&q.o.para();
function acorda(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tique)}
function tique(ms){raf=0;if(document.hidden||calmo())return;const dt=ult&&ms-ult<200?(ms-ult)/1000:1/30;if(ult&&ms-ult<31&&ms>ult){raf=requestAnimationFrame(tique);return}ult=ms;
  let n=0;for(const q of vivos){if(!q.el.isConnected){solta(q);continue}if(!q.vis||!q.toca||preso(q))continue;n++;if(q.espera>0){q.espera-=dt;continue}q.t+=dt;
    if(q.t>=q.t1){if(q.o.laco)q.t=q.C.ciclo?q.t-q.C.dur:0;else{q.t=q.t1;q.toca=false;q.o.aoFim&&q.o.aoFim()}}pinta(q)}
  if(n)return acorda();
  // ninguém se mexendo: depois de uma pausa, é a vez do próximo bloco à vista
  vez()}
function vez(){clearTimeout(tm);tm=setTimeout(()=>{const V=[...vivos].filter(q=>q.vis&&!q.o.uma&&q.el.isConnected);if(!V.length||document.hidden||calmo())return;const L=V.filter(q=>!preso(q));if(!L.length)return vez();rodada=rodada.filter(q=>L.includes(q));if(!rodada.length)rodada=[...L];const q=rodada.shift();q.t=q.t0;q.toca=true;acorda()},PAUSA)}
function solta(q){vivos.delete(q);olho&&olho.unobserve(q.el);regua&&regua.unobserve(q.el);if(q.el._fig===q)delete q.el._fig}
/* liga uma cena a um canvas. o.laco = repete sem parar; o.uma = faz uma vez e fica no fim; o.atraso = segundos antes de começar */
function vivo(el,tipo,o={}){if(!el||!el.getContext)return null;const C=typeof tipo==='string'?CENA[tipo]:tipo;if(!C)return null;if(el._fig)solta(el._fig);
  const t0=C.ini||0,q={el,g:el.getContext('2d'),C,o:{...o},t0,t1:C.ciclo?t0+C.dur:C.fim??C.dur,vis:false,toca:false,espera:0};q.t=o.uma&&!calmo()&&olho?t0:q.t1;el._fig=q;vivos.add(q);if(regua)regua.observe(el);if(olho)olho.observe(el);else{q.vis=true;pinta(q)}
  return{muda(n){Object.assign(q.o,n);if(q.vis)pinta(q)},toca(){q.t=q.t0;q.toca=!calmo();if(!q.toca)q.t=q.t1;pinta(q);acorda()},solta(){solta(q)}}}
if(root.document){document.addEventListener('visibilitychange',()=>{if(!document.hidden){ult=0;acorda()}});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{for(const q of vivos)if(q.vis&&!q.toca)pinta(q)})}

const API={L,POSE,CENA,vivo,calmo,atleta,frente,corre,quadros,mapa,ossos,SALTO,QUAD,UMA,T0,T1,arco,lim,mix,suave,entra,elo,tinta,cota,rotulo,caminho,estilo,estiloN,eco,chao};
root.FIG=API;
})(window);
