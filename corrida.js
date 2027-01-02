/* Kinetra · teste de Cooper: 12 minutos de corrida (versão 48)
   Primeira parte (CORRIDA.NUCLEO): contas, sem tela, testáveis no Node.
   - medir(): transforma os pontos do GPS em distância. O ponto solto do GPS treme alguns metros; somar ponto a ponto aumenta a
     distância. Aqui o percurso passa por um filtro de Kalman com volta (RTS), que usa a posição e a velocidade que o próprio GPS
     mede pelo efeito Doppler, e só então é somado. Em alguns celulares o GPS para, ou repete a mesma posição, quando a tela apaga
     (Galaxy S24, 30/12/2026): esses pontos não contam, e o trecho vale pela contagem de passos que o app Android 10 manda.
   - vo2(): Cooper, JAMA 1968: VO2máx = 22,351 × km − 11,288.
   Segunda parte: a tela do teste. Fontes de pontos: o app Android (window.KinetraGPS, funciona sem internet e com a tela apagada) ou o
   navegador (navigator.geolocation, só com a tela acesa). Sem GPS, o modo pista usa voltas + metros. */
(function(root){'use strict';
const lim=(v,a,b)=>Math.max(a,Math.min(b,v)),DUR=720;

/* ================= 1. CONTAS ================= */
const vo2=m=>22.351*m/1000-11.288,metros=v=>(v+11.288)/22.351*1000;

/* pontos = [{t (s), lat, lon, acc (m), v (m/s ou null), dir (graus ou null)}], em qualquer ordem. T = duração em segundos.
   passos = [[t, passos por minuto, força (m/s²)]…], do acelerômetro; reserva = pontos de outra fonte, usados só onde o GPS falha; est = estatura (cm).
   Devolve {m, parciais (m por minuto), acum(t), xy [[t,x,y,furo]], acc, n, ult (hora do último ponto que serve),
   falha (maior trecho sem medida nenhuma, s), sem (total sem medida, s), est (s medidos pelos passos), mest (m medidos pelos passos), cad (passos por minuto na corrida)} */
function medir(pontos,T,{passos=[],reserva=[],est=0}={}){
  const limpa=L=>{const P=[];for(const p of[...L].filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&!(p.acc>35)).sort((a,b)=>a.t-b.t))if(!P.length||p.t-P[P.length-1].t>.2)P.push(p);return P};
  const C=cadencia(passos),P0=limpa(pontos),P=reforca(descola(P0,C),limpa(reserva),T,C,est);
  const nada={m:0,parciais:[],acum:()=>0,xy:[],falha:T,sem:T,acc:NaN,n:P.length,ult:P.length?P[P.length-1].t:-1e9,est:0,mest:0,cad:0};if(P.length<2)return nada;
  const la0=P[0].lat*Math.PI/180,kx=111320*Math.cos(la0),ky=110574+1118*Math.sin(la0)**2,X=P.map(p=>(p.lon-P[0].lon)*kx),Y=P.map(p=>(p.lat-P[0].lat)*ky);
  // salto impossível: mais de 12 m/s em relação ao último ponto aceito, descontada a incerteza dos dois
  const Q=[];let fora=0;P.forEach((p,i)=>{const u=Q[Q.length-1];if(u){const d=Math.hypot(X[i]-u.x,Y[i]-u.y),dt=p.t-u.t;if(d>12*dt+(p.acc||8)+(u.r||8)&&fora<5){fora++;return}}fora=0;
    let vx=null,vy=null;if(p.v!=null&&p.v>=0&&p.v<12&&p.dir!=null&&p.v>.5){const a=p.dir*Math.PI/180;vx=p.v*Math.sin(a);vy=p.v*Math.cos(a)}Q.push({t:p.t,x:X[i],y:Y[i],r:lim(p.acc||8,3,35),v:p.v!=null&&p.v>=0&&p.v<12?p.v:null,vx,vy,fixo:p.fixo})});
  const n=Q.length;if(n<2)return nada;
  // x e y são independentes: o mesmo filtro (posição, velocidade) roda duas vezes. q = variação de aceleração de quem corre em curva
  const q=1.2,eixo=(k,kv)=>{const F=[];let s=[Q[0][k],Q[0][kv]||0],C=[Q[0].r**2,0,9];
    for(let i=0;i<n;i++){const z=Q[i];let sp=s,Cp=C,dt=0;if(i){dt=z.t-Q[i-1].t;sp=[s[0]+s[1]*dt,s[1]];Cp=[C[0]+2*dt*C[1]+dt*dt*C[2]+q*dt**3/3,C[1]+dt*C[2]+q*dt*dt/2,C[2]+q*dt]}
      s=sp;C=Cp;
      {const R=z.r**2,S=C[0]+R,a=C[0]/S,b=C[1]/S,e=z[k]-s[0];s=[s[0]+a*e,s[1]+b*e];C=[C[0]*(1-a),C[1]*(1-a),C[2]-b*C[1]]}
      if(z[kv]!=null){const R=.25,S=C[2]+R,a=C[1]/S,b=C[2]/S,e=z[kv]-s[1];s=[s[0]+a*e,s[1]+b*e];C=[C[0]-a*C[1],C[1]*(1-b),C[2]*(1-b)]}
      F.push({s,C,sp,Cp,dt})}
    const O=Array(n);O[n-1]=F[n-1].s;for(let i=n-2;i>=0;i--){const f=F[i],g=F[i+1],[a,b,c]=f.C,dt=g.dt,A=[a+dt*b,b,b+dt*c,c],[p,o,w]=g.Cp,D=p*w-o*o||1e-9,G=[(A[0]*w-A[1]*o)/D,(A[1]*p-A[0]*o)/D,(A[2]*w-A[3]*o)/D,(A[3]*p-A[2]*o)/D],e=[O[i+1][0]-g.sp[0],O[i+1][1]-g.sp[1]];
      O[i]=[f.s[0]+G[0]*e[0]+G[1]*e[1],f.s[1]+G[2]*e[0]+G[3]*e[1]]}
    return O};
  const ox=eixo('x','vx'),oy=eixo('y','vy');
  // distância: integra a rapidez do percurso filtrado. Com a velocidade Doppler no ponto, vale a média das duas
  const V=Q.map((z,i)=>{const s=Math.hypot(ox[i][1],oy[i][1]);const v=z.v!=null?(s+z.v)/2:s;return v<.5?0:v});// abaixo de 0,5 m/s é tremor do GPS com a pessoa parada
  /* furo no sinal (mais de 4 s sem ponto que sirva): vale a contagem de passos, com o tamanho do passo tirado da própria corrida, e nunca
     menos que a linha reta entre as duas pontas. Sem passos, só a linha reta. nós = [hora, metros] */
  const pe=passada(C,Q,V,est),t0=Q[0].t,tz=Q[n-1].t,N=[[t0,0]];let sem=0,falha=0,estS=0,estM=0;
  const semMedida=s=>{sem+=s;falha=Math.max(falha,s)};
  if(t0>0)semMedida(t0);
  for(let i=1;i<n;i++){const a=Q[i-1],b=Q[i],dt=b.t-a.t,A=N[N.length-1][1];if(dt<=4){N.push([b.t,A+(V[i]+V[i-1])/2*dt]);continue}
    const reta=Math.hypot(ox[i][0]-ox[i-1][0],oy[i][0]-oy[i-1][0]),p=pe&&pe.trecho(a.t,b.t);
    if(!p){N.push([b.t,A+reta]);semMedida(dt);continue}
    // o GPS repetiu a posição por pouco tempo e voltou no mesmo lugar: a pessoa não saiu dali (trotando parada no semáforo)
    const m=a.fixo&&dt<100&&reta<10?reta:Math.max(reta,p.m),k=p.m>0?m/p.m:0;
    for(const[t,x]of p.nos)N.push([t,A+(k?x*k:m*(t-a.t)/dt)]);N.push([b.t,A+m]);if(p.anda){estS+=p.anda;estM+=m}}
  {const p=T-tz>4&&pe&&pe.trecho(tz,T),A=N[N.length-1][1];
    if(p){for(const[t,x]of p.nos)N.push([t,A+x]);N.push([T,A+p.m]);if(p.anda){estS+=p.anda;estM+=p.m}}
    else{const u=lim(T-tz,0,5);if(u>0)N.push([tz+u,A+(T-tz>4&&Q[n-1].fixo?0:V[n-1]*u)]);if(T-tz>4)semMedida(T-tz)}}
  const bruto=t=>{if(t<=t0)return V[0]*(t-t0);const z=N.length-1;if(t>=N[z][0])return N[z][1];let a=0,b=z;while(b-a>1){const m=(a+b)>>1;N[m][0]<=t?a=m:b=m}return N[a][1]+(N[b][1]-N[a][1])*(t-N[a][0])/(N[b][0]-N[a][0]||1)};
  const b0=bruto(Math.max(0,t0-5)),acum=t=>Math.max(0,bruto(t)-b0),parciais=[];for(let k=0;k*60<T-.5;k++)parciais.push(acum(Math.min(T,(k+1)*60))-acum(k*60));
  const R=Q.map(z=>z.r).sort((a,b)=>a-b);
  return{m:acum(T),parciais,acum,xy:Q.map((z,i)=>[z.t,ox[i][0],oy[i][0],i&&z.t-Q[i-1].t>4?1:0]).filter(z=>z[0]>=-1&&z[0]<=T+1),falha,sem,acc:R[n>>1],n,ult:tz,est:estS,mest:estM,cad:pe?pe.cad(0,T):0}}

/* --- passos --- */
/* leituras por segundo do acelerômetro → [{t, c (passos por segundo), f (força)}]. A conta do sensor às vezes pega um passo a cada dois:
   compara com o ritmo normal da própria corrida */
function cadencia(L){const C=(Array.isArray(L)?L:[]).filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&p[1]>=0).sort((a,b)=>a[0]-b[0]).map(p=>({t:p[0],c:p[1]/60,f:p[2]||0}));if(!C.length)return C;
  const med=A=>A.sort((a,b)=>a-b)[A.length>>1],K=C.filter(p=>p.c>=CORRE).map(p=>p.c),cr=K.length>=10?med(K):0;
  if(cr)for(const p of C)if(p.c<CORRE&&p.f>5.5&&Math.abs(2*p.c/cr-1)<.12)p.c*=2;
  // um valor solto no meio dos outros é erro de leitura
  return C.map((p,i)=>i>1&&i<C.length-2&&p.c?{...p,c:med([C[i-2].c,C[i-1].c,p.c,C[i+1].c,C[i+2].c])}:p)}
const CORRE=2.25;// passos por segundo (135 por minuto): abaixo disso é caminhada
/* quantos segundos entre a e b a pessoa andou (null = sem leitura do sensor em boa parte do trecho) */
function anda(C,a,b){let i=0,n=0,k=0;for(const p of C)if(p.t>=a-1&&p.t<=b+1){n++;if(p.c>1)k++}const s=b-a;return n<Math.max(1,s*.5)?null:k/n*s}
/* GPS travado: o celular repete a mesma posição (às vezes por minutos, com a tela apagada). Fica só o primeiro ponto de cada repetição, marcado.
   Com os passos dá para separar de quem parou de verdade; sem eles, quem estava parado continua no mesmo lugar quando a posição volta a mudar */
const mesmo=(a,b)=>Math.abs(a.lat-b.lat)<3e-7&&Math.abs(a.lon-b.lon)<3e-7;
const longe=(a,b)=>Math.hypot((a.lat-b.lat)*110900,(a.lon-b.lon)*111320*Math.cos(a.lat*Math.PI/180));
function descola(P,C){const F=[];for(let i=0;i<P.length;i++){let j=i;while(j+1<P.length&&mesmo(P[i],P[j+1]))j++;const d=P[j].t-P[i].t,z=P[j+1];
    if(d<3){F.push(P[i]);i=j;continue}
    const s=anda(C,P[i].t,P[j].t),travou=s!=null?s>d*.5:z?longe(P[j],z)>Math.max(12,8*(z.t-P[j].t)):d>8;
    if(travou)F.push({...P[i],fixo:true});else for(let k=i;k<=j;k++)F.push(P[k]);i=j}
  // posição que quase não sai do lugar com a pessoa em movimento: também travou (6 s andando são pelo menos 5 m)
  if(!C.length)return F;return F.filter((p,i)=>{if(p.fixo)return true;let a=i,b=i;while(a>0&&p.t-F[a-1].t<=3.2)a--;while(b<F.length-1&&F[b+1].t-p.t<=3.2)b++;if(F[b].t-F[a].t<5)return true;
    for(let k=a;k<=b;k++)if(longe(F[k],p)>1.2)return true;const s=anda(C,F[a].t,F[b].t);return!(s!=null&&s>4.5)})}
/* onde o GPS falhou, entram os pontos da outra fonte, se ela estava mesmo acompanhando a pessoa */
function reforca(P,R,T,C,est){if(R.length<3)return P;R=descola(R.filter(p=>p.v!=null&&!(p.acc>25)),C);const F=[],poe=(a,b)=>{const L=R.filter(p=>p.t>a+1&&p.t<b-1&&!p.fixo);if(L.length<3||L[L.length-1].t-L[0].t<(b-a)*.4)return;
    let d=0,u=L[0];for(const p of L)if(p.t-u.t>=5){d+=longe(u,p);u=p}const s=anda(C,L[0].t,L[L.length-1].t),v=d/Math.max(1,u.t-L[0].t);if(v<.5||v>8||s!=null&&s<(b-a)*.3)return;F.push(...L)};
  if(!P.length)poe(-1e9,1e9);else{for(let i=1;i<P.length;i++)if(P[i].t-P[i-1].t>4)poe(P[i-1].t,P[i].t);if(T-P[P.length-1].t>4)poe(P[P.length-1].t,T+1)}
  return F.length?[...P,...F].sort((a,b)=>a.t-b.t):P}
/* tamanho do passo tirado dos trechos com GPS bom desta corrida, separado entre correr e caminhar; sem trecho bom, sai da estatura */
function passada(C,Q,V,est){if(!C.length)return null;const H=est>=120&&est<=230?est/100:1.7,PADRAO=[.41*H,.58*H],perto=(t,s)=>{let a=0,b=C.length-1;while(b-a>1){const m=(a+b)>>1;C[m].t<=t?a=m:b=m}const p=Math.abs(C[a].t-t)<=Math.abs(C[b].t-t)?C[a]:C[b];return Math.abs(p.t-t)<=s?p:null};
  const B=[[],[]];for(let i=1;i<Q.length;i++){const dt=Q[i].t-Q[i-1].t;if(dt>2.5||Q[i].fixo||Q[i-1].fixo)continue;const t=(Q[i].t+Q[i-1].t)/2,v=(V[i]+V[i-1])/2,p=perto(t,1.5);if(p&&p.c>1&&v>.5){const L=v/p.c;if(L>.3&&L<2.4)B[p.c>=CORRE?1:0].push([t,L])}}
  const med=A=>A.sort((a,b)=>a-b)[A.length>>1],geral=B.map(b=>b.length>=20?med(b.map(x=>x[1])):0),
    passo=(k,t)=>{if(!geral[k]){const o=geral[1-k];return PADRAO[k]*(o?lim(o/PADRAO[1-k],.85,1.15):1)}const L=B[k];return L.length<=90?geral[k]:med([...L].sort((a,b)=>Math.abs(a[0]-t)-Math.abs(b[0]-t)).slice(0,90).map(x=>x[1]))};
  return{trecho(a,b){if(anda(C,a,b)==null)return null;const L=[0,1].map(k=>passo(k,(a+b)/2)),nos=[];let m=0,s=0;for(let t=a;t<b-1e-6;){const u=Math.min(b,t+1),p=perto((t+u)/2,4);if(p&&p.c>1){m+=p.c*L[p.c>=CORRE?1:0]*(u-t);s+=u-t}if(u<b)nos.push([u,m]);t=u}return{m,nos,anda:s}},
    cad(a,b){const K=C.filter(p=>p.t>=a&&p.t<=b&&p.c>=CORRE).map(p=>p.c*60);return K.length>30?Math.round(med(K)):0}}}

/* percurso guardado: até 120 pontos em metros a partir da largada (sem latitude e longitude, para não guardar onde a pessoa mora) */
function trilha(xy,N=120){if(xy.length<2)return[];const k=Math.max(1,(xy.length-1)/(N-1)),L=[],[,x0,y0]=xy[0];let u=0;for(let i=0;i<xy.length-1+1e-6;i+=k){const j=Math.min(xy.length-1,Math.round(i)),p=xy[j],q=[Math.round(p[1]-x0),Math.round(p[2]-y0)];if(xy.slice(u+1,j+1).some(z=>z[3]))q.push(1);u=j;L.push(q)}return L}

/* motivo para desconfiar da medida ('' = tudo certo). fechado = o celular fechou o app no meio do teste */
function duvida(r,T=DUR,fechado=false){if(r.falha>30)return fechado?`o celular fechou o app e a medida parou por ${Math.round(r.falha)} s`:`o GPS ficou ${Math.round(r.falha)} s sem sinal`;if(r.sem>60)return`o GPS ficou ${Math.round(r.sem)} s sem sinal no total`;if(r.est>T*.35)return`o GPS parou e ${Math.round(r.est/T*100)}% do tempo foi medido pelos seus passos`;if(r.acc>15)return`o sinal do GPS estava fraco (precisão de ${Math.round(r.acc)} m)`;
  const V=r.parciais;if(V.some(m=>m>430))return'houve trecho rápido demais para uma corrida a pé';if(r.m/T*60>400)return'a distância passa do que os melhores do mundo fazem';return''}

/* mesmo fôlego em outra distância: Riegel, 1981 (tempo cresce com a distância elevada a 1,06; vale de 3,5 a 230 minutos) */
const prova=(m,d)=>DUR*Math.pow(d/m,1.06);
/* idade em que a média da tabela (Kaminsky et al., 2022, metade de cada faixa de 10 anos, a partir dos 20) é igual a este VO2máx */
const MEIO={M:[46.5,39.7,35.3,29.2,24.6,20.6,17.6],F:[36.6,28.3,25.7,22.9,19.6,17.2,15.4]};
function idadeFolego(v,sx){const M=MEIO[sx];if(!M||!(v>0))return null;const z=M.length-1;if(v>=M[0])return 25;if(v<=M[z])return 25+10*z;let i=0;while(v<M[i+1])i++;return Math.round(25+10*(i+(M[i]-v)/(M[i]-M[i+1])))}
/* como a pessoa dividiu o esforço: últimos 3 minutos contra os 3 primeiros */
function ritmo(P){if(!P||P.length<12)return null;const s=(a,b)=>P.slice(a,b).reduce((x,y)=>x+y,0)/(b-a),a=s(0,3),z=s(9,12);return a>0?{ini:a,fim:z,dif:(z/a-1)*100}:null}
const parciais=v=>{const P=String(v&&v.parciais_m||'').split('/').map(x=>+x.trim());return P.length===12&&P.every(x=>Number.isFinite(x)&&x>=0&&x<1000)?P:null};
const mil=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g,'.'),ms=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
const porKm=v=>v>0?ms(1000/v):'—';// v em m/s
/* zonas de treino a partir da velocidade média do teste */
function zonas(m,id){const v=m/DUR,fc=id?208-.7*id:0,b=(a,z)=>fc?`${Math.round(fc*a)} a ${Math.round(fc*z)} bpm`:'';
  return[['Leve','Dá para conversar. É a base do fôlego.',.65,.75,b(.64,.76)],['Forte e constante','O ritmo que você seguraria por cerca de 1 hora.',.88,.92,b(.77,.95)],['Tiros de 3 a 4 min','O ritmo do teste, com trote entre um tiro e outro.',1,1.05,''],['Tiros de 30 s','Rápido e solto, com descanso igual ou maior.',1.1,1.2,'']].map(([n,d,a,z,h])=>({n,d,de:v*a,ate:v*z,h}))}

const NUCLEO={DUR,vo2,metros,medir,cadencia,descola,trilha,duvida,prova,idadeFolego,ritmo,parciais,zonas,mil,ms,porKm};
if(!root.document){root.CORRIDA={NUCLEO};return}

/* ================= 2. PEDAÇOS DO RESULTADO (chamados por resultado.js) ================= */
const doc=root.document,$=(s,r=doc)=>r.querySelector(s),$$=(s,r=doc)=>[...r.querySelectorAll(s)];
const f1=(x,d=1)=>Number.isFinite(+x)?(+x).toFixed(d).replace('.',','):'—';
const sec=(t,x='')=>`<div class="sh"><h3>${t}</h3>${x}</div>`;
/* o = resultado lido por RES.ler; alvo = metros da próxima faixa (ou 0); V = "Você" ou o nome do atleta */
function extra(o,{alvo=0,nome='',V='Você',idade=0}={}){const P=parciais(o.v),m=o.x,R=ritmo(P),T=o.r.trilha;let h='';if(!(m>0))return h;
  if(P){const mx=Math.max(...P),mn=Math.min(...P),md=m/12,W=324,H=150,b=118,Y=v=>12+(b-12)*(1-(v-mn*.7)/(mx-mn*.7||1)),lw=W/12;
    const txt=!R?'':R.dif<-12?`<b>${V} largou rápido demais.</b> Os 3 últimos minutos foram ${f1(-R.dif,0)}% mais lentos que os 3 primeiros. Começar perto de ${mil(md)} m por minuto costuma render mais distância no fim.`
      :R.dif<-5?`<b>O ritmo caiu um pouco no fim.</b> Os 3 últimos minutos foram ${f1(-R.dif,0)}% mais lentos que os 3 primeiros. É comum em quem está forçando de verdade.`
      :R.dif<=5?'<b>Esforço muito bem dividido.</b> O começo e o fim saíram quase no mesmo ritmo, que é o jeito que mais rende neste teste.':`<b>Sobrou fôlego.</b> Os 3 últimos minutos foram ${f1(R.dif,0)}% mais rápidos que os 3 primeiros. No próximo, dá para sair um pouco mais forte.`;
    h+=sec('Minuto a minuto','<span>metros por minuto</span>')+`<div class="card"><svg class="kbar" viewBox="0 0 ${W} ${H}" role="img" aria-label="${P.map((v,i)=>`minuto ${i+1}: ${v} metros`).join('; ')}">${P.map((v,i)=>`<rect x="${i*lw+2.5}" y="${Y(v)}" width="${lw-5}" height="${Math.max(2,b-Y(v))}" rx="4"/><text class="v" x="${(i+.5)*lw}" y="${b-7}">${v}</text><text x="${(i+.5)*lw}" y="${H-14}">${i+1}</text>`).join('')}<line x1="0" x2="${W}" y1="${Y(md)}" y2="${Y(md)}"/></svg><p class="note">A linha é a média: ${mil(md)} m por minuto.${+o.v.cadencia_ppm>0?` Cadência: ${o.v.cadencia_ppm} passos por minuto.`:''}</p>${+o.v.passos_s>=10?`<p class="note">O GPS parou por ${ms(+o.v.passos_s)} no total. Nesse tempo, a distância veio da contagem de passos.</p>`:''}<p class="mtx">${txt}</p></div>`}
  if(Array.isArray(T)&&T.length>5&&T.every(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]))){
    const xs=T.map(p=>p[0]),ys=T.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),W=324,k=Math.min((W-36)/Math.max(1,x1-x0),220/Math.max(1,y1-y0),4),H=Math.max(70,(y1-y0)*k+36),X=x=>W/2+(x-(x0+x1)/2)*k,Y=y=>H/2-(y-(y0+y1)/2)*k;
    const D=T.slice(1).map((p,i)=>Math.hypot(p[0]-T[i][0],p[1]-T[i][1])),F=T.slice(1).map(p=>!!p[2]),B=D.filter((d,i)=>!F[i]),S=(B.length?B:D).sort((a,b)=>a-b),a=S[Math.floor(S.length*.1)],b=S[Math.floor(S.length*.9)],bar=[50,100,200,500].find(q=>q*k>50)||500;
    h+=sec('Percurso',`<span>${esc(o.dia)}</span>`)+`<div class="card"><svg class="kmap" viewBox="0 0 ${W} ${H.toFixed(0)}" role="img" aria-label="Desenho do percurso visto de cima">${D.map((d,i)=>`<line${F[i]?' class="f"':''} x1="${X(T[i][0]).toFixed(1)}" y1="${Y(T[i][1]).toFixed(1)}" x2="${X(T[i+1][0]).toFixed(1)}" y2="${Y(T[i+1][1]).toFixed(1)}" stroke-opacity="${(.3+.7*lim((d-a)/(b-a||1),0,1)).toFixed(2)}"/>`).join('')}<circle class="ini" cx="${X(T[0][0]).toFixed(1)}" cy="${Y(T[0][1]).toFixed(1)}" r="6"/><circle class="fim" cx="${X(T.at(-1)[0]).toFixed(1)}" cy="${Y(T.at(-1)[1]).toFixed(1)}" r="6"/></svg>${bar*k<W-60?`<p class="note" style="margin:4px 0 8px"><i class="kesc" style="width:${(bar*k/W*100).toFixed(1)}%"></i>${bar} m</p>`:''}<p class="note">Círculo vazado: largada. Círculo cheio: chegada. Traço mais forte: trecho mais rápido.${F.some(x=>x)?' Pontilhado: o GPS parou, então não dá para saber o caminho.':''} O desenho fica só neste celular, sem endereço.</p></div>`}
  if(m<1000)return h;// caminhada leve: ritmo de treino e tempo de prova não fariam sentido
  const Z=zonas(m,idade);
  h+=sec('Ritmos de treino','<span>minutos por km</span>')+`<div class="card kz">${Z.map((z,i)=>`<div><i style="--k:${i}"></i><span><b>${z.n}</b><small>${z.d}${z.h?` ${z.h}.`:''}</small></span><strong>${porKm(z.ate)}<small>a ${porKm(z.de)}</small></strong></div>`).join('')}</div>`;
  const pv=[5000,10000].map(d=>[d,prova(m,d)]).filter(([d,t])=>d>m&&t<=230*60);
  h+=sec('O que este fôlego vale')+`<div class="card kp">${pv.map(([d,t])=>`<div><small>${d/1000} km em</small><b>${ms(t)}</b></div>`).join('')}${alvo?`<div><small>Próximo nível, volta de 400 m em</small><b>${ms(400/(alvo/DUR))}</b></div>`:''}<p class="note">As provas são estimativas para quem também treina a distância.${alvo?` Para o próximo nível, segure ${mil(alvo/12)} m por minuto (${porKm(alvo/DUR)} por km) nos 12 minutos.`:''}</p></div>`;
  return h}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ================= 3. O TESTE ================= */
/* app Android 8 em diante (NV = número do app, só a partir do 9): serviço de localização com notificação, que continua com a tela apagada e no bolso.
   Do 10 em diante ele também conta os passos, religa o GPS que travou e, em último caso, acende a tela */
const NG=root.KinetraGPS||null,NV=NG&&NG.versao?NG.versao():NG?8:0,NOAPP=/TFApp\//.test(navigator.userAgent),TEMGPS=!!NG||!NOAPP&&!!navigator.geolocation&&root.isSecureContext;
const GUARDA='ftlab.cooper',VOZ='ftlab.cooper.voz',TRAVA='ftlab.cooper.trava',BAT='ftlab.cooper.bat';
const E={modo:TEMGPS?'gps':'pista',st:'pronto',pts:[],alt:[],pas:[],acd:0,preta:false,tela:null,toque:0,diario:[],t0:0,t:-1e9,voltas:0,aid:'',iv:0,w:0,wl:null,acc:NaN,ult:0,falha:'',sat:null,voz:true,eco:false,desde:0,ajuste:false};// st: pronto, sinal, conta, corre, fim
const toast=m=>KN.toast(m),agora=()=>NG&&E.modo==='gps'?E.base+(performance.now()-E.perf)/1000:Date.now()/1000;
const ler=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},grava=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let AC=null;const som=()=>{try{AC=AC||new(root.AudioContext||root.webkitAudioContext)();AC.resume()}catch(e){}};
function bipe(f=880,d=.15){if(NG)return NG.bipe(f,Math.round(d*1000));try{const c=AC,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+.01;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.01);g.gain.setValueAtTime(.35,t+d);g.gain.linearRampToValueAtTime(0,t+d+.03);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.05)}catch(e){}}
const comVoz=()=>ler(VOZ)!==false;
function fala(t){if(!comVoz())return;if(NG)return NG.fala(t);try{const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';const v=speechSynthesis.getVoices().find(v=>/^pt(-|_)BR/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}
async function telaAcesa(q){try{if(q)E.wl=await navigator.wakeLock.request('screen');else if(E.wl){const w=E.wl;E.wl=null;await w.release()}}catch(e){}}

function ath(){const a=KN.curA(),s=$('#kAth');if(!s)return;s.innerHTML=!a?'<b>Escolha o atleta no topo</b> para o resultado ficar no nome dele.':!(+a.idade)||!a.sexo?`<b>${esc(a.nome)}</b>. Falta idade ou sexo no cadastro: sem isso o resultado não mostra o nível.`:`Resultado de <b>${esc(a.nome)}</b>, ${esc(a.idade)} anos.`}
const PASSOS={gps:['Escolha um lugar plano e aberto, sem semáforo: parque, orla, pista ou quadra comprida. Prédio alto e árvore fechada atrapalham o GPS.','Aqueça de 5 a 10 minutos.',NV>=9?'O GPS liga sozinho ao abrir esta tela. Na primeira vez, permita a localização: escolha Precisa e Durante o uso do app.':'Ligue o GPS e permita a localização.','Espere o sinal ficar bom e toque em Começar. Não precisa de internet.',()=>!NG?'Leve o celular na mão ou no braço, com a tela acesa.':semApagar()?'Guarde o celular no bolso, no braço ou na mão, sem apagar a tela: ela fica preta sozinha.':'Guarde o celular no bolso, no braço ou na mão. A tela pode apagar: se o GPS parar, o app religa e segue pelos seus passos.','Corra o mais longe que conseguir em 12 minutos. Pode caminhar se precisar.','No apito final, caminhe alguns minutos antes de parar.'],
  pista:['Use uma pista de atletismo (400 m na raia de dentro) ou um circuito medido.','Aqueça de 5 a 10 minutos.','Toque em Começar. Quem acompanha marca cada volta na tela.','Corra o mais longe que conseguir em 12 minutos. Pode caminhar se precisar.','No apito final, veja onde parou e some os metros da última volta.']};
function pinta(){const g=E.modo==='gps';$$('#kMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===E.modo));$('#kSteps').innerHTML=PASSOS[E.modo].map(x=>`<li>${typeof x==='function'?x():x}</li>`).join('');
  $('#kPista').hidden=g;$('#kGpsRes').hidden=!g;$('#kSemGps').hidden=!(g&&!TEMGPS);$('#kDig').hidden=!g||E.st!=='pronto';
  const B=$('#kGo'),L=$('#kLbl'),N=$('#kBig'),S=$('#kSt');B.disabled=false;N.innerHTML='12:00';L.textContent=g?'GPS':'Cronômetro';
  if(!g){B.textContent='Começar';S.textContent='Conte as voltas'}
  else if(!TEMGPS){B.disabled=true;B.textContent='Sem GPS';S.textContent='Use o modo Pista'}
  else if(E.st!=='sinal'){B.textContent=E.falha==='negado'||E.falha==='aproximada'?'Permitir localização':'Ligar GPS';S.textContent=FALHA[E.falha]||'Desligado'}
  else{const a=E.acc,ok=a<=12,md=a<=25;B.disabled=!md;B.textContent=md?'Começar':'Aguarde';S.textContent=!md?(E.sat&&E.sat[1]?`Procurando sinal: ${E.sat[1]} satélite${E.sat[1]>1?'s':''} à vista`:'Procurando satélites…'):ok?'Sinal bom':'Sinal médio: espere mais um pouco';L.textContent=md?'A corrida larga 10 s depois do toque':'GPS';N.innerHTML=Number.isFinite(a)?`±${Math.round(a)}<small>m</small>`:'···'}
  $('#kOff').hidden=!(g&&E.st==='sinal');dica();limite();total()}
const FALHA={negado:'Localização não permitida',aproximada:'Falta a localização precisa',desligado:'Localização do celular desligada'};
function dica(){const D=$('#kDica'),t=E.modo!=='gps'?'':E.st==='sinal'?(!(E.acc<=25)&&Date.now()-E.desde>12e3?'Fique parado num lugar aberto, longe de prédios. Sem internet, a primeira busca pode levar alguns minutos.':E.eco&&!energia()?'A economia de energia do celular está ligada e pode parar o GPS com a tela apagada. Desligue antes de correr.':E.voz?'':'Este celular não tem voz em português guardada: cada minuto será marcado por um apito.')
    :E.falha==='negado'?'O app só usa a localização durante o teste, para medir a corrida. Se o pedido não aparecer, abra os ajustes: Permissões, Localização, Durante o uso do app.':E.falha==='aproximada'?'Com a localização aproximada não dá para medir a corrida. Toque de novo e escolha Precisa.':E.falha==='desligado'?'Ligue a localização nos ajustes do celular e volte: o GPS liga sozinho.':'';
  D.hidden=!t;D.textContent=t}
/* economia de energia ligada: o app Android avisa (E.eco) quando ela corta o GPS com a tela apagada. Num Samsung vale sempre: a ajuda da
   Samsung diz que ela pode limitar a localização, seja qual for o modo que o Android informa */
const econ=()=>{if(E.eco)return true;const e=energia();return!!e&&!!e.eco&&/samsung/i.test(e.marca)};
/* um pedido por vez antes de correr: desligar a economia de energia ou, sem ela, deixar o Kinetra fora do limite de bateria do Android, que
   também pode cortar o GPS com a tela apagada (no máximo 3 vezes) */
const energia=()=>{try{return NG&&NG.energia?JSON.parse(NG.energia()):null}catch(e){return null}};
function limite(){const B=$('#kBat'),e=E.modo==='gps'&&E.st==='sinal'?energia():null,q=!e?'':econ()?'economia':!e.livre&&(ler(BAT)||0)<3?'bateria':'';B.hidden=!q;if(!q||q===B.dataset.q)return;B.dataset.q=q;
  $('p',B).innerHTML=q==='economia'?'<b>A economia de energia do celular está ligada.</b> Ela pode parar o GPS quando a tela apaga. Desligue antes de correr.':'<b>Falta um ajuste para correr com a tela apagada.</b> Deixe o Android não limitar a bateria do Kinetra. Sem isso, ele pode cortar o GPS no meio do teste.';$('#kBatGo').textContent=q==='economia'?'Abrir ajustes':'Permitir'}
function total(){const L=+$('#kTam').value||0,m=(+$('#kVol').value||0)*L+(+$('#kMais').value||0),ok=m>=300&&m<=5200;$('#kTot').textContent=m>0?`${mil(m)} m${ok?`, VO₂máx ${m>506?f1(vo2(m)):'—'}`:''}`:'—';$('#kSave').disabled=!ok;return ok?m:0}

/* --- pontos --- */
function ponto(p){E.pts.push(p);E.acc=p.acc;E.ult=p.t}
const cru=p=>({t:p[0],lat:p[1],lon:p[2],acc:p[3],v:p[4]<0?null:p[4],dir:p[5]<0?null:p[5]});
/* distância com tudo o que chegou: GPS, a outra fonte de localização e os passos. T = duração; ate = último instante que entra na conta */
function conta(T,ate){const z=p=>({...p,t:p.t-E.t0}),vale=t=>t>-6&&t<=ate,a=KN.S().athletes.find(a=>a.id===E.aid);
  return medir(E.pts.map(z).filter(p=>vale(p.t)),T,{reserva:E.alt.map(z).filter(p=>vale(p.t)),passos:E.pas.map(p=>[p[0]-E.t0,p[1],p[2]]).filter(p=>vale(p[0])),est:+(a&&a.est)||0})}
function ligaGps(){E.falha='';E.ajuste=false;E.desde=Date.now();E.sat=null;$('#kAjuste').hidden=true;E.alt=[];E.pas=[];if(NG){E.st='sinal';E.pts=[];E.acc=NaN;pinta();NG.pedir();return}som();
  E.st='sinal';E.pts=[];E.acc=NaN;pinta();telaAcesa(true);
  E.w=navigator.geolocation.watchPosition(p=>{const c=p.coords;ponto({t:p.timestamp/1000,lat:c.latitude,lon:c.longitude,acc:c.accuracy,v:c.speed,dir:c.heading!=null&&!Number.isNaN(c.heading)?c.heading:null});if(E.st==='sinal')pinta()},
    e=>{if(E.st!=='sinal')return;if(e.code===1){E.falha='negado';desliga();toast('A localização não foi permitida. Libere nas configurações do navegador ou use o modo Pista.')}},{enableHighAccuracy:true,maximumAge:0,timeout:30000})}
/* fim = texto da notificação que fica quando o teste terminou com o app fora da tela */
function desliga(fim){preta(false);if(NG){if(typeof fim==='string'&&NV>=9)NG.fim(fim);else{NG.parar();NG.limpar()}NG.tela(true)}if(E.w){navigator.geolocation.clearWatch(E.w);E.w=0}clearInterval(E.iv);telaAcesa(false);grava(GUARDA,null);E.st='pronto';E.t=-1e9;$('#kRun').hidden=true;doc.body.style.overflow='';pinta()}
/* chamado pelo app Android a cada segundo: {agora, t0, pts:[[t,lat,lon,acc,v,dir]…]} ou {e:'negado'|'desligado'}. Do app 10 em diante também vêm
   alt (outra fonte de localização), pas ([t, passos por minuto, força]), tela (acesa) e acd (vezes que o app acendeu a tela para o GPS voltar) */
function nativo(d){if(d.e==='cancelado'){if(E.st==='sinal')desliga();return}
  if(d.e){if(E.st!=='sinal')return;E.falha=d.e;desliga();$('#kAjuste').hidden=d.e==='aproximada';$('#kAjuste').dataset.q=d.e==='desligado'?'gps':'app';return}
  if(E.st==='pronto'||E.st==='fim')return;if(d.sat)E.sat=d.sat;if(d.voz!=null)E.voz=d.voz;if(d.eco!=null&&d.eco!==E.eco){E.eco=d.eco;if(E.st!=='sinal')rodape()}E.base=d.agora;E.perf=performance.now();for(const p of d.pts||[])ponto(cru(p));for(const p of d.alt||[])E.alt.push(cru(p));for(const p of d.pas||[])E.pas.push(p);
  if(d.tela!=null)E.tela=d.tela;if(d.acd>E.acd){E.acd=d.acd;grava(TRAVA,Date.now());preta(true)}// o app acendeu a tela no bolso: fica preta e não aceita toque
  if(E.st==='sinal')pinta();else passo()}

/* --- corrida --- */
function comeca(){const a=KN.curA();if(!a){toast('Escolha ou cadastre o atleta antes de correr');return}
  som();const g=E.modo==='gps',em=g?10:5;E.aid=a.id;E.pts=E.pts.slice(-30);E.alt=E.alt.slice(-30);E.pas=[];E.acd=0;E.diario=[];E.voltas=0;E.marca=[];E.t=-1e9;E.res=null;E.med=null;
  if(g&&NG){E.base=E.base||0;E.t0=agora()+em;NG.largar(em,DUR);const s=estado();if(s&&s.t0)E.t0=s.t0}else{E.t0=Date.now()/1000+em;telaAcesa(true);clearInterval(E.iv);E.iv=setInterval(passo,250)}
  E.dia=Date.now();if(NV>=9)NG.comVoz(comVoz());grava(GUARDA,{aid:E.aid,t0:E.t0,modo:E.modo,dia:E.dia});E.st='conta';abre();passo()}
const estado=()=>{try{return JSON.parse(NG.estado())}catch(e){return null}};
function abre(){const R=$('#kRun');R.hidden=false;R.dataset.m=E.modo;$('#rL').textContent=E.modo==='gps'?'Ritmo agora':'Distância';$('#rMb').hidden=$('#rMap').hidden=E.modo!=='gps';$('#rMap').innerHTML='';doc.body.style.overflow='hidden';$('#rVolta').hidden=E.modo==='gps';$('#rPreta').hidden=E.modo!=='gps';E.toque=performance.now();rodape()}
/* celular em que o GPS para com a tela apagada: economia de bateria ligada, app antigo (até o 9 não religa o GPS), linha Galaxy S24 com
   Android 16 ou mais novo (relatos na comunidade da Samsung) ou, nos últimos 60 dias, o GPS só voltou quando o app acendeu a tela.
   Aí a tela não apaga: fica preta sozinha depois de 25 s sem toque */
const S24=(()=>{const e=energia();return!!e&&/samsung/i.test(e.marca)&&/^SM-S92\d/i.test(e.modelo)&&e.android>=36})();
const semApagar=()=>!!NG&&E.modo==='gps'&&(econ()||NV<10||S24||Date.now()-(+ler(TRAVA)||0)<60*864e5);
function rodape(){const g=E.modo==='gps',s=semApagar();$('#rDica').textContent=!g?'Toque a cada volta completa.':!NG?'Deixe a tela acesa até o fim.':(s?'Guarde o celular sem apagar a tela: ela fica preta sozinha e o GPS não para.':'Pode apagar a tela e guardar o celular.')+' Aos 12 minutos o teste encerra sozinho.';if(g&&NG)NG.tela(s||E.preta)}
/* tela preta: o celular fica aceso (o GPS não para), mas escuro e sem aceitar toque. Para guardar no bolso */
function calma(){const P=$('#kPreta');P.classList.remove('calma');clearTimeout(E.calma);E.calma=setTimeout(()=>P.classList.add('calma'),7000)}
function preta(q){q=!!q;if(E.preta===q)return;E.preta=q;E.toque=performance.now();$('#kPreta').hidden=!q;if(q)calma();if(NG&&NG.bolso)NG.bolso(q);if(E.st==='conta'||E.st==='corre')rodape()}
const passou=x=>E.ant<x&&E.t>=x&&E.t-x<4;// voltando de um tempo parado, não fala de uma vez todos os minutos que passaram
function passo(){if(E.st!=='conta'&&E.st!=='corre')return;E.ant=E.t;E.t=agora()-E.t0;const t=E.t,g=E.modo==='gps';
  if(t<0){const n=Math.ceil(-t);$('#rTop').textContent='Prepare-se';$('#rBig').textContent=n;$('#rSub').textContent='Pronto para largar';$('#pM').textContent=n;$('#pT').textContent='Prepare-se';$('#rT').textContent=ms(DUR);$('#rR').textContent='—';barras([]);
    if(E.ant===-1e9)fala(g?'O teste começa em dez segundos.':'O teste começa em cinco segundos.');for(const k of[3,2,1])if(passou(-k))bipe(440,.12);return}
  if(E.st==='conta'){E.st='corre';if(!NG||!g)bipe(1320,.5);if(t<5)fala('Valendo!')}
  const T=Math.min(t,DUR);let m=0,P=[];
  if(g){E.med=conta(Math.max(1,T),t+1);m=E.med.m;P=E.med.parciais}else m=E.voltas*(+$('#kTam').value||0);
  // sem = o GPS não diz onde a pessoa está; pes = os passos seguem medindo no lugar dele
  const sem=g&&t>6&&Math.min(t,DUR)-E.med.ult>8,pes=sem&&E.med.est>0,cerca=g&&E.med.est>Math.max(15,T*.08);
  if(!E.preta&&t>5&&performance.now()-E.toque>25e3&&semApagar())preta(true);
  $('#rTop').textContent=t>=DUR?'Fim':'Faltam '+ms(DUR-T);$('#rBig').innerHTML=g?`${mil(Math.floor(m/10)*10)}<small>m</small>`:`${E.voltas}<small>${E.voltas===1?'volta':'voltas'}</small>`;$('#rT').textContent=ms(T);
  const rec=g&&E.med.acum&&T>20?E.med.acum(T)-E.med.acum(T-20):0;$('#rR').textContent=g?rec>8?porKm(rec/20):'—':m?mil(m)+' m':'—';
  if(g){const md=m>30&&T>15?porKm(m/T):'—';$('#rM').textContent=md;mapa(E.med.xy);
    if(NV>=9&&Math.floor(t/3)!==E.av){E.av=Math.floor(t/3);const x=econ();if(x!==E.ecoU){E.ecoU=x;rodape()}NG.aviso(sem&&!pes?'Sem sinal do GPS. Continue correndo.':`${mil(Math.floor(m/10)*10)} m${md!=='—'?` · ${md} por km`:''}`)}}
  $('#pT').textContent=ms(T);$('#pM').textContent=g?mil(Math.floor(m/10)*10)+' m':'';
  $('#rSub').textContent=pes?'O GPS parou. A distância segue pelos seus passos.':sem?'Sem sinal do GPS. Continue correndo.':t>60&&m>100?`Neste ritmo: ${mil(Math.round(m/T*DUR/10)*10)} m`:'Encontre um ritmo que dê para segurar';barras(P,T);
  for(let k=1;k<12;k++)if(passou(k*60)){const x=!g?'':sem&&!pes?E.tela===false||doc.hidden?'O GPS parou. Acenda a tela do celular. ':'Sem sinal do GPS. ':`${cerca?'Cerca de ':''}${mil(Math.round(m/10)*10).replace('.','')} metros. `;bipe(880,.12);
    fala(k===11?`Último minuto. ${x}Dê tudo.`:k===6?`Metade do teste. ${x}`:`${k} ${k===1?'minuto':'minutos'}. ${x}${k%3===0&&g&&(!sem||pes)?`Neste ritmo, você chega a ${Math.round(m/T*DUR/10)*10} metros.`:''}`)}
  if(passou(DUR-10))fala('Dez segundos.');for(const k of[3,2,1])if(passou(DUR-k))bipe(440,.12);
  if(passou(DUR)&&(!NG||!g))bipe(1320,1);
  if(t>=DUR+(g?2.5:0))acaba()}
function barras(P,T=0){const mx=Math.max(120,...P);$('#rBars').innerHTML=Array.from({length:12},(_,i)=>{const v=P[i]||0,p=T?lim((T-i*60)/60,0,1):0,h=E.modo==='gps'?(p>0&&p<1&&p>.1?v/p:v)/mx:p;return`<i${p>0?' class="on"':''} style="--h:${lim(h,p>0?.12:0,1).toFixed(3)}"></i>`}).join('')}
/* percurso ao vivo, visto de cima: só o desenho, porque mapa de ruas precisaria de internet */
function mapa(xy){const M=$('#rMap');let L=(xy||[]).filter(p=>p[0]>=0);if(L.length<2){M.innerHTML='';return}
  const k=Math.ceil(L.length/200);L=L.filter((p,i)=>i%k===0||i===L.length-1);const X=L.map(p=>p[1]),Y=L.map(p=>p[2]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),e=Math.min(292/Math.max(x1-x0,40),122/Math.max(y1-y0,40)),
    P=L.map(p=>[160+(p[1]-(x0+x1)/2)*e,75-(p[2]-(y0+y1)/2)*e].map(v=>v.toFixed(1))),a=P[0],z=P.at?P.at(-1):P[P.length-1];
  M.innerHTML=`<polyline points="${P.map(p=>p.join()).join(' ')}"/><circle class="a" cx="${a[0]}" cy="${a[1]}" r="5"/><circle class="z" cx="${z[0]}" cy="${z[1]}" r="7"/>`}
const dataHora=d=>{const p=x=>String(x).padStart(2,'0');return`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`};
function acaba(){const g=E.modo==='gps',aid=E.aid,v=E.voltas;let R=null;if(g){if(NG)repoe();R=conta(DUR,DUR+4)}
  E.st='fim';fala(g&&R.m>=300?`Fim do teste. Você correu ${Math.round(R.m/10)*10} metros. Continue caminhando.`:'Fim do teste. Continue caminhando.');
  const tr=g?trilha(R.xy):[];const ok=g&&R.m>=300;
  if(ok){const cf=duvida(R,DUR,E.diario.some(x=>x[1]===9)),novo=salva(Math.round(R.m/10)*10,'gps',aid,{parciais_m:R.parciais.map(x=>Math.round(x)).join(' / '),precisao_gps_m:Math.round(R.acc),...(R.cad?{cadencia_ppm:R.cad}:{}),...(R.est>=10?{passos_s:Math.round(R.est)}:{}),...(cf?{conferir:cf}:{})},tr);if(E.diario.length){novo.diario=E.diario.map(x=>x.join(':')).join(' ');KN.save()}if(E.dia&&Date.now()-E.dia>30*60e3){novo.date=dataHora(new Date(E.dia+DUR*1000));KN.save()}// aberto só bem depois: vale a hora da corrida
    desliga(`Você correu ${mil(novo.values.distancia_m)} m. Toque para ver o resultado.`);KN.verRes(novo);return}
  desliga('O GPS não mediu a corrida. Toque para abrir o app.');E.modo='pista';if(!g)$('#kVol').value=v;pinta();$('#kForm').scrollIntoView({block:'center'});if(g)toast('O GPS não mediu a corrida. Se souber a distância, digite aqui.')}
/* diário do GPS em palavras, para o relatório do assistente (sem lugar nem nome): "62:1:0 70:3:0" → "1:02 tela apagou, 1:10 GPS parou" */
const DIARIO={1:()=>'tela apagou',2:()=>'tela acendeu',3:v=>v===1?'GPS repetiu a posição':v===2?'céu fechado, sem sinal':'GPS parou',4:v=>`religou o GPS (${v})`,5:v=>`GPS voltou depois de ${v} s`,6:()=>'app acendeu a tela',7:v=>v?'economia de energia ligou':'economia de energia desligou',8:v=>`posições chegaram ${v} s atrasadas`,9:v=>`celular fechou o app (${v} s sem medir)`};
const diario=t=>String(t||'').split(' ').map(x=>x.split(':').map(Number)).filter(x=>x.length===3&&DIARIO[x[1]]).map(([t,c,v])=>`${t<0?'-':''}${ms(Math.abs(t))} ${DIARIO[c](v)}`).join(', ');
function salva(m,metodo,aid,mais={},tr=[]){const x=vo2(m),r=KN.addResult('cooper',`${mil(m)} m em 12 min${x>0?` · VO₂máx ${f1(x)}`:''}`,{distancia_m:m,vo2max:x>0?+x.toFixed(1):'',metodo,...mais},aid);if(tr.length>5){r.trilha=tr;KN.save()}return r}
function cancela(){const t=Math.max(0,Math.min(DUR,E.t)),g=E.modo==='gps',m=g&&E.med?E.med.m:0;desliga();toast(t>30?`Teste encerrado com ${ms(t)}${m>50?` e ${mil(m)} m`:''}. O Cooper só vale com os 12 minutos, então não foi salvo.`:'Teste cancelado')}

/* encerrar pede dedo parado por 1,5 s: no bolso, a tela recebe toques sem querer */
function segura(b,f){let h=0;const s=()=>{clearTimeout(h);h=0;b.classList.remove('seg1')};b.onpointerdown=e=>{e.preventDefault();s();b.classList.add('seg1');h=setTimeout(()=>{s();f()},1500)};for(const k of['pointerup','pointerleave','pointercancel'])b.addEventListener(k,s);b.oncontextmenu=e=>e.preventDefault();b.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){s();h=setTimeout(()=>{s();f()},1500)}};b.onkeyup=s}
/* sair da tela preta pede arrastar o botão até o fim: no bolso, toque parado acontece sozinho */
function desliza(b,f){const k=$('i',b);let id=null,x0=0,L=1;const s=()=>{id=null;k.style.transform=''};
  k.onpointerdown=e=>{if(id!=null)return;id=e.pointerId;x0=e.clientX;L=Math.max(60,b.clientWidth-k.offsetWidth-8);try{k.setPointerCapture(id)}catch(e){}};k.onpointermove=e=>{if(e.pointerId!==id)return;const d=lim(e.clientX-x0,0,L);k.style.transform=`translateX(${d}px)`;if(d>=L*.9){s();f()}};
  for(const n of['pointerup','pointercancel','lostpointercapture'])k.addEventListener(n,s);b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}};b.onclick=e=>{if(!e.detail)f()}}// detail 0 = leitor de tela

const CSS=`
#kRun{position:fixed;inset:0;z-index:20;background:#070707;color:#fff;display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;gap:10px;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none;padding:calc(26px + var(--st)) calc(20px + var(--sr)) calc(22px + var(--sb)) calc(20px + var(--sl));overflow:auto}
#kRun>div{width:100%;max-width:520px;margin:0 auto}
#rTop{font:800 22px/1.2 var(--fd);font-stretch:85%;letter-spacing:.05em;text-transform:uppercase;color:#2fd6a0}
#rBig{font:800 clamp(84px,29vw,150px)/.92 var(--fd);font-stretch:75%;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin:6px 0}
#rBig small{font:700 20px/1 var(--ff);margin-left:8px;letter-spacing:0}
#rSub{font-size:16px;line-height:1.35;color:#d6d6d6;min-height:44px}
#rBars{display:flex;align-items:flex-end;gap:5px;height:84px}
#rBars i{flex:1;height:calc(6px + var(--h,0)*78px);border-radius:5px;background:#2a2a2a}#rBars i.on{background:#2fd6a0}
#kRun .bst{grid-template-columns:repeat(2,1fr);margin:16px 0 0}#kRun[data-m=gps] .bst{grid-template-columns:repeat(3,1fr)}#kRun .bst [hidden],#rMap[hidden]{display:none}
#rMap{display:block;width:100%;height:clamp(0px,calc(100dvh - 660px),190px);margin:0 0 12px}#rMap polyline{fill:none;stroke:#2fd6a0;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}#rMap .a{fill:#070707;stroke:#fff;stroke-width:2.5}#rMap .z{fill:#fff;stroke:#070707;stroke-width:2}
#kDica{margin:14px auto 0;max-width:36ch;font-size:14px;line-height:1.4;color:#d0d0d0}
#rVolta{width:100%;min-height:76px;background:#2fd6a0;border-color:#2fd6a0;color:#0a0a0a;font:800 24px/1 var(--fd);text-transform:uppercase;margin-bottom:10px}
#rStop{position:relative;overflow:hidden;width:100%;min-height:58px;background:transparent;color:#fff;border:1.5px solid #ffffff59;touch-action:none}
#rStop::before{content:"";position:absolute;inset:0;background:#ffffff33;transform:scaleX(0);transform-origin:left}
#rStop.seg1::before{transform:none;transition:transform 1.5s linear}#rStop span{position:relative}
#rDica{margin:10px 0 0;font-size:14px;color:#a8a8a8}
#rPreta{width:100%;min-height:58px;margin-bottom:10px;background:#1d1d1d;border-color:#1d1d1d;color:#fff}
#kPreta{position:fixed;inset:0;z-index:30;background:#000;color:#8f8f8f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:40px 28px;text-align:center;touch-action:none;user-select:none;-webkit-user-select:none}#kPreta[hidden]{display:none}
#kPreta b{font:800 clamp(56px,19vw,96px)/1 var(--fd);font-stretch:75%;font-variant-numeric:tabular-nums;color:#7d7d7d}#kPreta>span{font:700 26px/1 var(--fd);font-variant-numeric:tabular-nums;color:#6a6a6a}
#kPreta p{margin:22px 0 0;max-width:30ch;font-size:16px;line-height:1.4}#kPreta p,#pDes{transition:opacity 1s}#kPreta.calma p,#kPreta.calma #pDes{opacity:0}
#pDes{position:relative;width:min(100%,300px);height:64px;margin-top:26px;border-radius:32px;background:#161616;display:flex;align-items:center;justify-content:center;padding-left:44px;font:600 16px/1 var(--ff);color:#9a9a9a}
#pDes i{position:absolute;left:4px;top:4px;width:56px;height:56px;border-radius:50%;background:#8a8a8a;touch-action:none;display:grid;place-items:center}#pDes i::before{content:"";width:12px;height:12px;border:solid #000;border-width:3px 3px 0 0;transform:translateX(-3px) rotate(45deg)}
#kBat{margin:16px auto 0;max-width:40ch;padding:14px 16px;border-radius:18px;background:#1b1b1b;text-align:left}#kBat[hidden]{display:none}#kBat p{margin:0 0 10px;font-size:14.5px;line-height:1.4;color:#e6e6e6}#kBat button{width:100%;min-height:48px;background:#fff;color:#0a0a0a;border-color:#fff}
#kBig{font-size:clamp(72px,24vw,118px)}#kBig small{color:#fff}
.beep #kOff{background:transparent;color:#fff;border:1.5px solid #ffffff66;min-height:64px}
#kForm .f3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#kForm .f3 label{margin:0;justify-content:flex-end}#kForm input{text-align:center;font-weight:700;padding:0 6px}
#kTot{margin:14px 0 0;font:800 24px/1.1 var(--fd);font-stretch:80%}
#kMode{display:flex;flex-wrap:nowrap;gap:4px;padding:4px;background:var(--pan2);border-radius:18px}#kMode button{flex:1;min-height:46px;border:0;background:transparent;border-radius:14px;font-size:15px;color:var(--mut);padding:0 8px}#kMode button[aria-pressed=true]{background:var(--segon);color:var(--ink);box-shadow:0 1px 3px #0000001f}
label.kv1{display:flex;align-items:center;gap:10px;margin-top:14px;font-size:15px}label.kv1 input{width:22px;min-height:22px;height:22px;flex:none;accent-color:var(--acc)}
.kbar,.kmap{display:block;width:100%;height:auto}.kbar rect{fill:var(--c-vv)}.kbar text{font:600 11.5px var(--ff);fill:var(--mut);text-anchor:middle}.kbar .v{fill:#0a0a0a;font-weight:700;font-size:11px}.kbar line{stroke:var(--ink);stroke-width:1.6;stroke-dasharray:5 4}
.kmap line{stroke:var(--g-vv);stroke-width:5;stroke-linecap:round}.kmap line.f{stroke:var(--mut);stroke-width:3;stroke-dasharray:1 7;stroke-opacity:1}.kmap circle{stroke:var(--ink);stroke-width:3}.kmap .ini{fill:var(--pan)}.kmap .fim{fill:var(--ink)}
.kesc{display:inline-block;height:6px;border:solid var(--mut);border-width:0 1.5px 1.5px;margin:0 5px 1px 0;min-width:20px}
.kz>div{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}.kz>div:first-child{padding-top:2px}.kz>div:last-child{border:0;padding-bottom:2px}
.kz i{flex:none;width:8px;height:44px;border-radius:4px;background:var(--c-vv);opacity:calc(.4 + var(--k)*.2)}.kz span{flex:1}.kz span b{display:block;font-size:16px;line-height:1.25}.kz span small{display:block;font-size:13.5px;line-height:1.35;color:var(--mut)}
.kz strong{text-align:right;font:800 25px/1 var(--fd);font-stretch:78%;font-variant-numeric:tabular-nums;white-space:nowrap}.kz strong small{display:block;margin-top:4px;font:600 13px/1 var(--ff);color:var(--mut)}
.kp{display:grid;grid-template-columns:1fr 1fr;gap:14px 12px}.kp small{display:block;font-size:13.5px;line-height:1.3;color:var(--mut)}.kp b{font:800 34px/1.05 var(--fd);font-stretch:78%;font-variant-numeric:tabular-nums}.kp .note{grid-column:1/-1;margin:0}.kp div:nth-child(3){grid-column:1/-1}
`;
function monta(){if(!root.KN||!$('#cooper'))return;const s=doc.createElement('style');s.textContent=CSS;doc.head.appendChild(s);
  $('#kMode').onclick=e=>{const v=e.target.dataset.v;if(!v||v===E.modo)return;if(E.st==='sinal')desliga();E.modo=v;pinta()};
  $('#kGo').onclick=()=>{if(E.modo==='gps'&&E.st!=='sinal')ligaGps();else comeca()};$('#kOff').onclick=()=>{E.falha='';desliga()};
  $('#kAjuste').onclick=e=>{E.ajuste=true;if(NG)NG.ajustes(e.currentTarget.dataset.q||'app')};
  $('#kDig').onclick=()=>{E.modo='pista';pinta();$('#kForm').scrollIntoView({behavior:'smooth',block:'center'});$('#kVol').focus({preventScroll:true})};
  for(const k of['#kTam','#kVol','#kMais'])$(k).oninput=total;
  $('#kSave').onclick=()=>{const m=total();if(!m)return;if(!KN.curA())return toast('Escolha ou cadastre o atleta antes de salvar');const r=salva(Math.round(m),'pista',KN.curA().id);$('#kVol').value=$('#kMais').value='';total();KN.verRes(r)};
  $('#rVolta').onclick=()=>{if(E.st!=='corre'||E.t-(E.uv||-9)<8&&E.voltas)return;E.uv=E.t;E.voltas++;bipe(660,.1);passo()};segura($('#rStop'),cancela);
  $('#rPreta').onclick=()=>preta(true);desliza($('#pDes'),()=>preta(false));$('#kPreta').addEventListener('pointerdown',calma);$('#kRun').addEventListener('pointerdown',()=>{E.toque=performance.now()});
  $('#kBatGo').onclick=()=>{const q=$('#kBat').dataset.q;if(q==='bateria')grava(BAT,(ler(BAT)||0)+1);NG.ajustes(q)};
  const vz=$('#kVoz');vz.checked=comVoz();vz.onchange=()=>{grava(VOZ,vz.checked?null:false);if(NV>=9)NG.comVoz(vz.checked)};
  const cor=()=>E.st==='conta'||E.st==='corre';
  root.addEventListener('hashchange',()=>{if(cor()){if(KN.tela()!=='cooper')location.hash='cooper';return}if(KN.tela()!=='cooper'){if(E.st==='sinal')desliga()}else{ath();pinta();entra()}});// correndo, a tela não sai do teste
  root.addEventListener('kinetra:atleta',ath);
  const entra=()=>{if(NV>=9&&E.modo==='gps'&&E.st==='pronto'&&KN.tela()==='cooper')ligaGps()};// como nos apps de corrida: abriu a tela, o GPS já procura sinal
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)return;E.toque=performance.now();limite();if(E.ajuste){E.ajuste=false;entra()}if(NG&&E.modo==='gps'&&(cor()||E.st==='sinal'))repoe();else if(cor()||E.st==='sinal')telaAcesa(true);passo()});
  // o app foi fechado ou recarregou no meio da corrida: o serviço continuou medindo; retoma de onde está
  if(NG){const q=ler(GUARDA),x=estado();if(q&&q.modo==='gps'&&x&&x.t0&&x.pts&&KN.S().athletes.some(a=>a.id===q.aid)){E.modo='gps';E.aid=q.aid;E.st='corre';E.dia=q.dia;E.t0=x.t0;E.ant=E.t=x.agora-x.t0;abre();location.hash='cooper';if(NV>=9&&!x.on&&E.t<DUR)NG.retomar();repoe();passo()}else{if(q)grava(GUARDA,null);if(x&&x.on)NG.parar()}}
  ath();pinta();entra()}
/* a tela pode ter perdido avisos enquanto estava apagada: pede a lista inteira de pontos */
function repoe(){const x=estado();if(!x)return;E.base=x.agora;E.perf=performance.now();if(x.pts&&x.pts.length>=E.pts.length){E.pts=[];for(const p of x.pts)ponto(cru(p))}
  if(x.alt&&x.alt.length>=E.alt.length)E.alt=x.alt.map(cru);if(x.pas&&x.pas.length>=E.pas.length)E.pas=x.pas;if(x.dia&&x.dia.length>=E.diario.length)E.diario=x.dia}
root.CORRIDA={NUCLEO,extra,nativo,diario,energia,correndo:()=>E.st==='conta'||E.st==='corre'};
doc.addEventListener('DOMContentLoaded',monta);
})(typeof window==='undefined'?globalThis:window);
