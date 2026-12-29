/* Kinetra · teste de Cooper: 12 minutos de corrida (versão 46)
   Primeira parte (CORRIDA.NUCLEO): contas, sem tela, testáveis no Node.
   - medir(): transforma os pontos do GPS em distância. O ponto solto do GPS treme alguns metros; somar ponto a ponto aumenta a
     distância. Aqui o percurso passa por um filtro de Kalman com volta (RTS), que usa a posição e a velocidade que o próprio GPS
     mede pelo efeito Doppler, e só então é somado.
   - vo2(): Cooper, JAMA 1968: VO2máx = 22,351 × km − 11,288.
   Segunda parte: a tela do teste. Fontes de pontos: o app Android (window.KinetraGPS, funciona sem internet e com a tela apagada) ou o
   navegador (navigator.geolocation, só com a tela acesa). Sem GPS, o modo pista usa voltas + metros. */
(function(root){'use strict';
const lim=(v,a,b)=>Math.max(a,Math.min(b,v)),DUR=720;

/* ================= 1. CONTAS ================= */
const vo2=m=>22.351*m/1000-11.288,metros=v=>(v+11.288)/22.351*1000;

/* pontos = [{t (s), lat, lon, acc (m), v (m/s ou null), dir (graus ou null)}], em qualquer ordem. T = duração em segundos.
   Devolve {m, parciais (m por minuto), acum(t), xy [[t,x,y]], falha (maior trecho sem sinal, s), sem (total sem sinal, s), acc, n} */
function medir(pontos,T){
  const P=[];for(const p of[...pontos].filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&!(p.acc>35)).sort((a,b)=>a.t-b.t))if(!P.length||p.t-P[P.length-1].t>.2)P.push(p);
  const nada={m:0,parciais:[],acum:()=>0,xy:[],falha:T,sem:T,acc:NaN,n:P.length};if(P.length<2)return nada;
  const la0=P[0].lat*Math.PI/180,kx=111320*Math.cos(la0),ky=110574+1118*Math.sin(la0)**2,X=P.map(p=>(p.lon-P[0].lon)*kx),Y=P.map(p=>(p.lat-P[0].lat)*ky);
  // salto impossível: mais de 12 m/s em relação ao último ponto aceito, descontada a incerteza dos dois
  const Q=[];let fora=0;P.forEach((p,i)=>{const u=Q[Q.length-1];if(u){const d=Math.hypot(X[i]-u.x,Y[i]-u.y),dt=p.t-u.t;if(d>12*dt+(p.acc||8)+(u.r||8)&&fora<5){fora++;return}}fora=0;
    let vx=null,vy=null;if(p.v!=null&&p.v>=0&&p.v<12&&p.dir!=null&&p.v>.5){const a=p.dir*Math.PI/180;vx=p.v*Math.sin(a);vy=p.v*Math.cos(a)}Q.push({t:p.t,x:X[i],y:Y[i],r:lim(p.acc||8,3,35),v:p.v!=null&&p.v>=0&&p.v<12?p.v:null,vx,vy})});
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
  const t0=Q[0].t,tz=Q[n-1].t,A=[0];let sem=Math.max(0,t0),falha=sem;
  for(let i=1;i<n;i++){const dt=Q[i].t-Q[i-1].t;if(dt>4){sem+=dt;falha=Math.max(falha,dt)}A.push(A[i-1]+(dt>4?Math.hypot(ox[i][0]-ox[i-1][0],oy[i][0]-oy[i-1][0]):(V[i]+V[i-1])/2*dt))}
  if(tz<T){sem+=T-tz;falha=Math.max(falha,T-tz)}
  const bruto=t=>{if(t<=t0)return V[0]*(t-t0);if(t>=tz)return A[n-1]+V[n-1]*Math.min(t-tz,5);let a=0,b=n-1;while(b-a>1){const m=(a+b)>>1;Q[m].t<=t?a=m:b=m}return A[a]+(A[b]-A[a])*(t-Q[a].t)/(Q[b].t-Q[a].t)};
  const b0=bruto(Math.max(0,t0-5)),acum=t=>Math.max(0,bruto(t)-b0),parciais=[];for(let k=0;k*60<T-.5;k++)parciais.push(acum(Math.min(T,(k+1)*60))-acum(k*60));
  const R=Q.map(z=>z.r).sort((a,b)=>a-b);
  return{m:acum(T),parciais,acum,xy:Q.map((z,i)=>[z.t,ox[i][0],oy[i][0]]).filter(z=>z[0]>=-1&&z[0]<=T+1),falha,sem,acc:R[n>>1],n}}

/* percurso guardado: até 120 pontos em metros a partir da largada (sem latitude e longitude, para não guardar onde a pessoa mora) */
function trilha(xy,N=120){if(xy.length<2)return[];const k=Math.max(1,(xy.length-1)/(N-1)),L=[],[,x0,y0]=xy[0];for(let i=0;i<xy.length-1+1e-6;i+=k){const p=xy[Math.min(xy.length-1,Math.round(i))];L.push([Math.round(p[1]-x0),Math.round(p[2]-y0)])}return L}

/* motivo para desconfiar da medida ('' = tudo certo) */
function duvida(r,T=DUR){if(r.falha>30)return`o GPS ficou ${Math.round(r.falha)} s sem sinal`;if(r.sem>60)return`o GPS ficou ${Math.round(r.sem)} s sem sinal no total`;if(r.acc>15)return`o sinal do GPS estava fraco (precisão de ${Math.round(r.acc)} m)`;
  const V=r.parciais;if(V.some(m=>m>430))return'houve trecho rápido demais para uma corrida a pé';if(r.m/T*60>400)return'a distância passa do que os melhores do mundo fazem';return''}

/* mesmo fôlego em outra distância: Riegel, 1981 (tempo cresce com a distância elevada a 1,06; vale de 3,5 a 230 minutos) */
const prova=(m,d)=>DUR*Math.pow(d/m,1.06);
/* idade em que a média da tabela (Kaminsky et al., 2015, metade de cada faixa) é igual a este VO2máx */
const MEIO={M:[48,42.4,37.8,32.6,28.2,24.4],F:[37.6,30.2,26.7,23.4,20,18.3]};
function idadeFolego(v,sx){const M=MEIO[sx];if(!M||!(v>0))return null;if(v>=M[0])return 25;if(v<=M[5])return 75;let i=0;while(v<M[i+1])i++;return Math.round(25+10*(i+(M[i]-v)/(M[i]-M[i+1])))}
/* como a pessoa dividiu o esforço: últimos 3 minutos contra os 3 primeiros */
function ritmo(P){if(!P||P.length<12)return null;const s=(a,b)=>P.slice(a,b).reduce((x,y)=>x+y,0)/(b-a),a=s(0,3),z=s(9,12);return a>0?{ini:a,fim:z,dif:(z/a-1)*100}:null}
const parciais=v=>{const P=String(v&&v.parciais_m||'').split('/').map(x=>+x.trim());return P.length===12&&P.every(x=>Number.isFinite(x)&&x>=0&&x<1000)?P:null};
const mil=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g,'.'),ms=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
const porKm=v=>v>0?ms(1000/v):'—';// v em m/s
/* zonas de treino a partir da velocidade média do teste */
function zonas(m,id){const v=m/DUR,fc=id?208-.7*id:0,b=(a,z)=>fc?`${Math.round(fc*a)} a ${Math.round(fc*z)} bpm`:'';
  return[['Leve','Dá para conversar. É a base do fôlego.',.65,.75,b(.64,.76)],['Forte e constante','O ritmo que você seguraria por cerca de 1 hora.',.88,.92,b(.77,.95)],['Tiros de 3 a 4 min','O ritmo do teste, com trote entre um tiro e outro.',1,1.05,''],['Tiros de 30 s','Rápido e solto, com descanso igual ou maior.',1.1,1.2,'']].map(([n,d,a,z,h])=>({n,d,de:v*a,ate:v*z,h}))}

const NUCLEO={DUR,vo2,metros,medir,trilha,duvida,prova,idadeFolego,ritmo,parciais,zonas,mil,ms,porKm};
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
    h+=sec('Minuto a minuto','<span>metros por minuto</span>')+`<div class="card"><svg class="kbar" viewBox="0 0 ${W} ${H}" role="img" aria-label="${P.map((v,i)=>`minuto ${i+1}: ${v} metros`).join('; ')}">${P.map((v,i)=>`<rect x="${i*lw+2.5}" y="${Y(v)}" width="${lw-5}" height="${Math.max(2,b-Y(v))}" rx="4"/><text class="v" x="${(i+.5)*lw}" y="${b-7}">${v}</text><text x="${(i+.5)*lw}" y="${H-14}">${i+1}</text>`).join('')}<line x1="0" x2="${W}" y1="${Y(md)}" y2="${Y(md)}"/></svg><p class="note">A linha é a média: ${mil(md)} m por minuto.</p><p class="mtx">${txt}</p></div>`}
  if(Array.isArray(T)&&T.length>5&&T.every(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]))){
    const xs=T.map(p=>p[0]),ys=T.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),W=324,k=Math.min((W-36)/Math.max(1,x1-x0),220/Math.max(1,y1-y0),4),H=Math.max(70,(y1-y0)*k+36),X=x=>W/2+(x-(x0+x1)/2)*k,Y=y=>H/2-(y-(y0+y1)/2)*k;
    const D=T.slice(1).map((p,i)=>Math.hypot(p[0]-T[i][0],p[1]-T[i][1])),S=[...D].sort((a,b)=>a-b),a=S[Math.floor(S.length*.1)],b=S[Math.floor(S.length*.9)],bar=[50,100,200,500].find(q=>q*k>50)||500;
    h+=sec('Percurso',`<span>${esc(o.dia)}</span>`)+`<div class="card"><svg class="kmap" viewBox="0 0 ${W} ${H.toFixed(0)}" role="img" aria-label="Desenho do percurso visto de cima">${D.map((d,i)=>`<line x1="${X(T[i][0]).toFixed(1)}" y1="${Y(T[i][1]).toFixed(1)}" x2="${X(T[i+1][0]).toFixed(1)}" y2="${Y(T[i+1][1]).toFixed(1)}" stroke-opacity="${(.3+.7*lim((d-a)/(b-a||1),0,1)).toFixed(2)}"/>`).join('')}<circle class="ini" cx="${X(T[0][0]).toFixed(1)}" cy="${Y(T[0][1]).toFixed(1)}" r="6"/><circle class="fim" cx="${X(T.at(-1)[0]).toFixed(1)}" cy="${Y(T.at(-1)[1]).toFixed(1)}" r="6"/></svg>${bar*k<W-60?`<p class="note" style="margin:4px 0 8px"><i class="kesc" style="width:${(bar*k/W*100).toFixed(1)}%"></i>${bar} m</p>`:''}<p class="note">Círculo vazado: largada. Círculo cheio: chegada. Traço mais forte: trecho mais rápido. O desenho fica só neste celular, sem endereço.</p></div>`}
  if(m<1000)return h;// caminhada leve: ritmo de treino e tempo de prova não fariam sentido
  const Z=zonas(m,idade);
  h+=sec('Ritmos de treino','<span>minutos por km</span>')+`<div class="card kz">${Z.map((z,i)=>`<div><i style="--k:${i}"></i><span><b>${z.n}</b><small>${z.d}${z.h?` ${z.h}.`:''}</small></span><strong>${porKm(z.ate)}<small>a ${porKm(z.de)}</small></strong></div>`).join('')}</div>`;
  const pv=[5000,10000].map(d=>[d,prova(m,d)]).filter(([d,t])=>d>m&&t<=230*60);
  h+=sec('O que este fôlego vale')+`<div class="card kp">${pv.map(([d,t])=>`<div><small>${d/1000} km em</small><b>${ms(t)}</b></div>`).join('')}${alvo?`<div><small>Próximo nível, volta de 400 m em</small><b>${ms(400/(alvo/DUR))}</b></div>`:''}<p class="note">As provas são estimativas para quem também treina a distância.${alvo?` Para o próximo nível, segure ${mil(alvo/12)} m por minuto (${porKm(alvo/DUR)} por km) nos 12 minutos.`:''}</p></div>`;
  return h}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ================= 3. O TESTE ================= */
/* app Android 8 em diante (NV = número do app, só a partir do 9): serviço de localização com notificação, que continua com a tela apagada e no bolso */
const NG=root.KinetraGPS||null,NV=NG&&NG.versao?NG.versao():NG?8:0,NOAPP=/TFApp\//.test(navigator.userAgent),TEMGPS=!!NG||!NOAPP&&!!navigator.geolocation&&root.isSecureContext;
const GUARDA='ftlab.cooper',VOZ='ftlab.cooper.voz';
const E={modo:TEMGPS?'gps':'pista',st:'pronto',pts:[],t0:0,t:-1e9,voltas:0,aid:'',iv:0,w:0,wl:null,acc:NaN,ult:0,falha:'',sat:null,voz:true,eco:false,desde:0,ajuste:false};// st: pronto, sinal, conta, corre, fim
const toast=m=>KN.toast(m),agora=()=>NG&&E.modo==='gps'?E.base+(performance.now()-E.perf)/1000:Date.now()/1000;
const ler=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},grava=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let AC=null;const som=()=>{try{AC=AC||new(root.AudioContext||root.webkitAudioContext)();AC.resume()}catch(e){}};
function bipe(f=880,d=.15){if(NG)return NG.bipe(f,Math.round(d*1000));try{const c=AC,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+.01;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.01);g.gain.setValueAtTime(.35,t+d);g.gain.linearRampToValueAtTime(0,t+d+.03);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.05)}catch(e){}}
const comVoz=()=>ler(VOZ)!==false;
function fala(t){if(!comVoz())return;if(NG)return NG.fala(t);try{const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';const v=speechSynthesis.getVoices().find(v=>/^pt(-|_)BR/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}
async function telaAcesa(q){try{if(q)E.wl=await navigator.wakeLock.request('screen');else if(E.wl){const w=E.wl;E.wl=null;await w.release()}}catch(e){}}

function ath(){const a=KN.curA(),s=$('#kAth');if(!s)return;s.innerHTML=!a?'<b>Escolha o atleta no topo</b> para o resultado ficar no nome dele.':!(+a.idade)||!a.sexo?`<b>${esc(a.nome)}</b>. Falta idade ou sexo no cadastro: sem isso o resultado não mostra o nível.`:`Resultado de <b>${esc(a.nome)}</b>, ${esc(a.idade)} anos.`}
const PASSOS={gps:['Escolha um lugar plano e aberto, sem semáforo: parque, orla, pista ou quadra comprida. Prédio alto e árvore fechada atrapalham o GPS.','Aqueça de 5 a 10 minutos.',NV>=9?'O GPS liga sozinho ao abrir esta tela. Na primeira vez, permita a localização: escolha Precisa e Durante o uso do app.':'Ligue o GPS e permita a localização.','Espere o sinal ficar bom e toque em Começar. Não precisa de internet.',NG?'Guarde o celular no bolso, no braço ou na mão. A tela pode apagar.':'Leve o celular na mão ou no braço, com a tela acesa.','Corra o mais longe que conseguir em 12 minutos. Pode caminhar se precisar.','No apito final, caminhe alguns minutos antes de parar.'],
  pista:['Use uma pista de atletismo (400 m na raia de dentro) ou um circuito medido.','Aqueça de 5 a 10 minutos.','Toque em Começar. Quem acompanha marca cada volta na tela.','Corra o mais longe que conseguir em 12 minutos. Pode caminhar se precisar.','No apito final, veja onde parou e some os metros da última volta.']};
function pinta(){const g=E.modo==='gps';$$('#kMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===E.modo));$('#kSteps').innerHTML=PASSOS[E.modo].map(x=>`<li>${x}</li>`).join('');
  $('#kPista').hidden=g;$('#kGpsRes').hidden=!g;$('#kSemGps').hidden=!(g&&!TEMGPS);$('#kDig').hidden=!g||E.st!=='pronto';
  const B=$('#kGo'),L=$('#kLbl'),N=$('#kBig'),S=$('#kSt');B.disabled=false;N.innerHTML='12:00';L.textContent=g?'GPS':'Cronômetro';
  if(!g){B.textContent='Começar';S.textContent='Conte as voltas'}
  else if(!TEMGPS){B.disabled=true;B.textContent='Sem GPS';S.textContent='Use o modo Pista'}
  else if(E.st!=='sinal'){B.textContent=E.falha==='negado'||E.falha==='aproximada'?'Permitir localização':'Ligar GPS';S.textContent=FALHA[E.falha]||'Desligado'}
  else{const a=E.acc,ok=a<=12,md=a<=25;B.disabled=!md;B.textContent=md?'Começar':'Aguarde';S.textContent=!md?(E.sat&&E.sat[1]?`Procurando sinal: ${E.sat[1]} satélite${E.sat[1]>1?'s':''} à vista`:'Procurando satélites…'):ok?'Sinal bom':'Sinal médio: espere mais um pouco';L.textContent=md?'A corrida larga 10 s depois do toque':'GPS';N.innerHTML=Number.isFinite(a)?`±${Math.round(a)}<small>m</small>`:'···'}
  $('#kOff').hidden=!(g&&E.st==='sinal');dica();total()}
const FALHA={negado:'Localização não permitida',aproximada:'Falta a localização precisa',desligado:'Localização do celular desligada'};
function dica(){const D=$('#kDica'),t=E.modo!=='gps'?'':E.st==='sinal'?(!(E.acc<=25)&&Date.now()-E.desde>12e3?'Fique parado num lugar aberto, longe de prédios. Sem internet, a primeira busca pode levar alguns minutos.':E.eco?'A economia de bateria do celular está ligada e pode parar o GPS com a tela apagada. Desligue a economia ou corra com a tela acesa.':E.voz?'':'Este celular não tem voz em português guardada: cada minuto será marcado por um apito.')
    :E.falha==='negado'?'O app só usa a localização durante o teste, para medir a corrida. Se o pedido não aparecer, abra os ajustes: Permissões, Localização, Durante o uso do app.':E.falha==='aproximada'?'Com a localização aproximada não dá para medir a corrida. Toque de novo e escolha Precisa.':E.falha==='desligado'?'Ligue a localização nos ajustes do celular e volte: o GPS liga sozinho.':'';
  D.hidden=!t;D.textContent=t}
function total(){const L=+$('#kTam').value||0,m=(+$('#kVol').value||0)*L+(+$('#kMais').value||0),ok=m>=300&&m<=5200;$('#kTot').textContent=m>0?`${mil(m)} m${ok?`, VO₂máx ${m>506?f1(vo2(m)):'—'}`:''}`:'—';$('#kSave').disabled=!ok;return ok?m:0}

/* --- pontos --- */
function ponto(p){E.pts.push(p);E.acc=p.acc;E.ult=p.t}
function ligaGps(){E.falha='';E.ajuste=false;E.desde=Date.now();E.sat=null;$('#kAjuste').hidden=true;if(NG){E.st='sinal';E.pts=[];E.acc=NaN;pinta();NG.pedir();return}som();
  E.st='sinal';E.pts=[];E.acc=NaN;pinta();telaAcesa(true);
  E.w=navigator.geolocation.watchPosition(p=>{const c=p.coords;ponto({t:p.timestamp/1000,lat:c.latitude,lon:c.longitude,acc:c.accuracy,v:c.speed,dir:c.heading!=null&&!Number.isNaN(c.heading)?c.heading:null});if(E.st==='sinal')pinta()},
    e=>{if(E.st!=='sinal')return;if(e.code===1){E.falha='negado';desliga();toast('A localização não foi permitida. Libere nas configurações do navegador ou use o modo Pista.')}},{enableHighAccuracy:true,maximumAge:0,timeout:30000})}
/* fim = texto da notificação que fica quando o teste terminou com o app fora da tela */
function desliga(fim){if(NG){if(typeof fim==='string'&&NV>=9)NG.fim(fim);else{NG.parar();NG.limpar()}NG.tela(true)}if(E.w){navigator.geolocation.clearWatch(E.w);E.w=0}clearInterval(E.iv);telaAcesa(false);grava(GUARDA,null);E.st='pronto';E.t=-1e9;$('#kRun').hidden=true;doc.body.style.overflow='';pinta()}
/* chamado pelo app Android a cada segundo: {agora, t0, pts:[[t,lat,lon,acc,v,dir]…]} ou {e:'negado'|'desligado'} */
function nativo(d){if(d.e==='cancelado'){if(E.st==='sinal')desliga();return}
  if(d.e){if(E.st!=='sinal')return;E.falha=d.e;desliga();$('#kAjuste').hidden=d.e==='aproximada';$('#kAjuste').dataset.q=d.e==='desligado'?'gps':'app';return}
  if(E.st==='pronto'||E.st==='fim')return;if(d.sat)E.sat=d.sat;if(d.voz!=null)E.voz=d.voz;if(d.eco!=null&&d.eco!==E.eco){E.eco=d.eco;if(E.st!=='sinal')rodape()}E.base=d.agora;E.perf=performance.now();for(const p of d.pts||[])ponto({t:p[0],lat:p[1],lon:p[2],acc:p[3],v:p[4]<0?null:p[4],dir:p[5]<0?null:p[5]});
  if(E.st==='sinal')pinta();else passo()}

/* --- corrida --- */
function comeca(){const a=KN.curA();if(!a){toast('Escolha ou cadastre o atleta antes de correr');return}
  som();const g=E.modo==='gps',em=g?10:5;E.aid=a.id;E.voltas=0;E.marca=[];E.t=-1e9;E.res=null;E.med=null;
  if(g&&NG){E.base=E.base||0;E.t0=agora()+em;NG.largar(em,DUR);const s=estado();if(s&&s.t0)E.t0=s.t0}else{E.t0=Date.now()/1000+em;telaAcesa(true);clearInterval(E.iv);E.iv=setInterval(passo,250)}
  E.dia=Date.now();if(NV>=9)NG.comVoz(comVoz());grava(GUARDA,{aid:E.aid,t0:E.t0,modo:E.modo,dia:E.dia});E.st='conta';abre();passo()}
const estado=()=>{try{return JSON.parse(NG.estado())}catch(e){return null}};
function abre(){const R=$('#kRun');R.hidden=false;R.dataset.m=E.modo;$('#rL').textContent=E.modo==='gps'?'Ritmo agora':'Distância';$('#rMb').hidden=$('#rMap').hidden=E.modo!=='gps';$('#rMap').innerHTML='';doc.body.style.overflow='hidden';$('#rVolta').hidden=E.modo==='gps';rodape()}
/* economia de bateria que para o GPS quando a tela apaga: nesse caso o app segura a tela acesa até o fim */
function rodape(){const g=E.modo==='gps';$('#rDica').textContent=!g?'Toque a cada volta completa.':!NG?'Deixe a tela acesa até o fim.':(E.eco?'Economia de bateria ligada: deixe a tela acesa.':'Pode apagar a tela e guardar o celular.')+' Aos 12 minutos o teste encerra sozinho.';if(g&&NG)NG.tela(E.eco)}
const passou=x=>E.ant<x&&E.t>=x&&E.t-x<4;// voltando de um tempo parado, não fala de uma vez todos os minutos que passaram
function passo(){if(E.st!=='conta'&&E.st!=='corre')return;E.ant=E.t;E.t=agora()-E.t0;const t=E.t,g=E.modo==='gps';
  if(t<0){const n=Math.ceil(-t);$('#rTop').textContent='Prepare-se';$('#rBig').textContent=n;$('#rSub').textContent='Pronto para largar';$('#rT').textContent=ms(DUR);$('#rR').textContent='—';barras([]);
    if(E.ant===-1e9)fala(g?'O teste começa em dez segundos.':'O teste começa em cinco segundos.');for(const k of[3,2,1])if(passou(-k))bipe(440,.12);return}
  if(E.st==='conta'){E.st='corre';if(!NG||!g)bipe(1320,.5);if(t<5)fala('Valendo!')}
  const T=Math.min(t,DUR);let m=0,P=[];
  if(g){E.med=medir(E.pts.map(p=>({...p,t:p.t-E.t0})).filter(p=>p.t>-6&&p.t<=t+1),Math.max(1,T));m=E.med.m;P=E.med.parciais}else m=E.voltas*(+$('#kTam').value||0);
  const sem=g&&t>6&&agora()-E.ult>8;$('#rTop').textContent=t>=DUR?'Fim':'Faltam '+ms(DUR-T);$('#rBig').innerHTML=g?`${mil(Math.floor(m/10)*10)}<small>m</small>`:`${E.voltas}<small>${E.voltas===1?'volta':'voltas'}</small>`;$('#rT').textContent=ms(T);
  const rec=g&&E.med.acum&&T>20?E.med.acum(T)-E.med.acum(T-20):0;$('#rR').textContent=g?rec>8?porKm(rec/20):'—':m?mil(m)+' m':'—';
  if(g){const md=m>30&&T>15?porKm(m/T):'—';$('#rM').textContent=md;mapa(E.med.xy);
    if(NV>=9&&Math.floor(t/3)!==E.av){E.av=Math.floor(t/3);NG.aviso(sem?'Sem sinal do GPS. Continue correndo.':`${mil(Math.floor(m/10)*10)} m${md!=='—'?` · ${md} por km`:''}`)}}
  $('#rSub').textContent=sem?'Sem sinal do GPS. Continue correndo.':t>60&&m>100?`Neste ritmo: ${mil(Math.round(m/T*DUR/10)*10)} m`:'Encontre um ritmo que dê para segurar';barras(P,T);
  for(let k=1;k<12;k++)if(passou(k*60)){const x=g?`${mil(Math.round(m/10)*10).replace('.','')} metros. `:'';bipe(880,.12);
    fala(k===11?`Último minuto. ${x}Dê tudo.`:k===6?`Metade do teste. ${x}`:`${k} ${k===1?'minuto':'minutos'}. ${x}${k%3===0&&g?`Neste ritmo, você chega a ${Math.round(m/T*DUR/10)*10} metros.`:''}`)}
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
function acaba(){const g=E.modo==='gps',aid=E.aid,v=E.voltas;let R=null;if(g)R=medir(E.pts.map(p=>({...p,t:p.t-E.t0})).filter(p=>p.t>-6&&p.t<=DUR+4),DUR);
  E.st='fim';fala(g&&R.m>=300?`Fim do teste. Você correu ${Math.round(R.m/10)*10} metros. Continue caminhando.`:'Fim do teste. Continue caminhando.');
  const tr=g?trilha(R.xy):[];const ok=g&&R.m>=300;
  if(ok){const novo=salva(Math.round(R.m/10)*10,'gps',aid,{parciais_m:R.parciais.map(x=>Math.round(x)).join(' / '),precisao_gps_m:Math.round(R.acc),...(duvida(R)?{conferir:duvida(R)}:{})},tr);if(E.dia&&Date.now()-E.dia>30*60e3){novo.date=dataHora(new Date(E.dia+DUR*1000));KN.save()}// aberto só bem depois: vale a hora da corrida
    desliga(`Você correu ${mil(novo.values.distancia_m)} m. Toque para ver o resultado.`);KN.verRes(novo);return}
  desliga('O GPS não mediu a corrida. Toque para abrir o app.');E.modo='pista';if(!g)$('#kVol').value=v;pinta();$('#kForm').scrollIntoView({block:'center'});if(g)toast('O GPS não mediu a corrida. Se souber a distância, digite aqui.')}
function salva(m,metodo,aid,mais={},tr=[]){const x=vo2(m),r=KN.addResult('cooper',`${mil(m)} m em 12 min${x>0?` · VO₂máx ${f1(x)}`:''}`,{distancia_m:m,vo2max:x>0?+x.toFixed(1):'',metodo,...mais},aid);if(tr.length>5){r.trilha=tr;KN.save()}return r}
function cancela(){const t=Math.max(0,Math.min(DUR,E.t)),g=E.modo==='gps',m=g&&E.med?E.med.m:0;desliga();toast(t>30?`Teste encerrado com ${ms(t)}${m>50?` e ${mil(m)} m`:''}. O Cooper só vale com os 12 minutos, então não foi salvo.`:'Teste cancelado')}

/* encerrar pede dedo parado por 1,5 s: no bolso, a tela recebe toques sem querer */
function segura(b,f){let h=0;const s=()=>{clearTimeout(h);h=0;b.classList.remove('seg1')};b.onpointerdown=e=>{e.preventDefault();s();b.classList.add('seg1');h=setTimeout(()=>{s();f()},1500)};for(const k of['pointerup','pointerleave','pointercancel'])b.addEventListener(k,s);b.oncontextmenu=e=>e.preventDefault();b.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){s();h=setTimeout(()=>{s();f()},1500)}};b.onkeyup=s}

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
#rMap{display:block;width:100%;height:clamp(0px,calc(100dvh - 590px),190px);margin:0 0 12px}#rMap polyline{fill:none;stroke:#2fd6a0;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}#rMap .a{fill:#070707;stroke:#fff;stroke-width:2.5}#rMap .z{fill:#fff;stroke:#070707;stroke-width:2}
#kDica{margin:14px auto 0;max-width:36ch;font-size:14px;line-height:1.4;color:#d0d0d0}
#rVolta{width:100%;min-height:76px;background:#2fd6a0;border-color:#2fd6a0;color:#0a0a0a;font:800 24px/1 var(--fd);text-transform:uppercase;margin-bottom:10px}
#rStop{position:relative;overflow:hidden;width:100%;min-height:58px;background:transparent;color:#fff;border:1.5px solid #ffffff59;touch-action:none}
#rStop::before{content:"";position:absolute;inset:0;background:#ffffff33;transform:scaleX(0);transform-origin:left}
#rStop.seg1::before{transform:none;transition:transform 1.5s linear}#rStop span{position:relative}
#rDica{margin:10px 0 0;font-size:14px;color:#a8a8a8}
#kBig{font-size:clamp(72px,24vw,118px)}#kBig small{color:#fff}
.beep #kOff{background:transparent;color:#fff;border:1.5px solid #ffffff66;min-height:64px}
#kForm .f3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#kForm .f3 label{margin:0;justify-content:flex-end}#kForm input{text-align:center;font-weight:700;padding:0 6px}
#kTot{margin:14px 0 0;font:800 24px/1.1 var(--fd);font-stretch:80%}
#kMode{display:flex;flex-wrap:nowrap;gap:4px;padding:4px;background:var(--pan2);border-radius:18px}#kMode button{flex:1;min-height:46px;border:0;background:transparent;border-radius:14px;font-size:15px;color:var(--mut);padding:0 8px}#kMode button[aria-pressed=true]{background:var(--segon);color:var(--ink);box-shadow:0 1px 3px #0000001f}
label.kv1{display:flex;align-items:center;gap:10px;margin-top:14px;font-size:15px}label.kv1 input{width:22px;min-height:22px;height:22px;flex:none;accent-color:var(--acc)}
.kbar,.kmap{display:block;width:100%;height:auto}.kbar rect{fill:var(--c-vv)}.kbar text{font:600 11.5px var(--ff);fill:var(--mut);text-anchor:middle}.kbar .v{fill:#0a0a0a;font-weight:700;font-size:11px}.kbar line{stroke:var(--ink);stroke-width:1.6;stroke-dasharray:5 4}
.kmap line{stroke:var(--g-vv);stroke-width:5;stroke-linecap:round}.kmap circle{stroke:var(--ink);stroke-width:3}.kmap .ini{fill:var(--pan)}.kmap .fim{fill:var(--ink)}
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
  const vz=$('#kVoz');vz.checked=comVoz();vz.onchange=()=>{grava(VOZ,vz.checked?null:false);if(NV>=9)NG.comVoz(vz.checked)};
  const cor=()=>E.st==='conta'||E.st==='corre';
  root.addEventListener('hashchange',()=>{if(cor()){if(KN.tela()!=='cooper')location.hash='cooper';return}if(KN.tela()!=='cooper'){if(E.st==='sinal')desliga()}else{ath();pinta();entra()}});// correndo, a tela não sai do teste
  root.addEventListener('kinetra:atleta',ath);
  const entra=()=>{if(NV>=9&&E.modo==='gps'&&E.st==='pronto'&&KN.tela()==='cooper')ligaGps()};// como nos apps de corrida: abriu a tela, o GPS já procura sinal
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)return;if(E.ajuste){E.ajuste=false;entra()}if(NG&&E.modo==='gps'&&(cor()||E.st==='sinal'))repoe();else if(cor()||E.st==='sinal')telaAcesa(true);passo()});
  // o app foi fechado ou recarregou no meio da corrida: o serviço continuou medindo; retoma de onde está
  if(NG){const q=ler(GUARDA),x=estado();if(q&&q.modo==='gps'&&x&&x.t0&&x.pts&&KN.S().athletes.some(a=>a.id===q.aid)){E.modo='gps';E.aid=q.aid;E.st='corre';E.dia=q.dia;E.t0=x.t0;E.ant=E.t=x.agora-x.t0;abre();location.hash='cooper';if(NV>=9&&!x.on&&E.t<DUR)NG.retomar();repoe();passo()}else{if(q)grava(GUARDA,null);if(x&&x.on)NG.parar()}}
  ath();pinta();entra()}
/* a tela pode ter perdido avisos enquanto estava apagada: pede a lista inteira de pontos */
function repoe(){const x=estado();if(!x)return;E.base=x.agora;E.perf=performance.now();if(x.pts&&x.pts.length>=E.pts.length){E.pts=[];for(const p of x.pts)ponto({t:p[0],lat:p[1],lon:p[2],acc:p[3],v:p[4]<0?null:p[4],dir:p[5]<0?null:p[5]})}}
root.CORRIDA={NUCLEO,extra,nativo,correndo:()=>E.st==='conta'||E.st==='corre'};
doc.addEventListener('DOMContentLoaded',monta);
})(typeof window==='undefined'?globalThis:window);
