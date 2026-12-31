/* Kinetra · Medir o ambiente (versão 29: protocolo de distância 1, 2 ou 3 m)
   IA no próprio celular que mede altura, largura e distância das coisas na imagem.
   - Detector de objetos: MediaPipe EfficientDet-Lite2 (treinado com ~118 mil fotos da internet, COCO, 80 tipos de objeto).
   - Escala: geometria da câmera (sensor de gravidade dá a inclinação) + tamanhos reais conhecidos de objetos
     (base em BASE abaixo). Cada objeto conhecido "vota" na altura do celular até o chão; a votação é robusta
     (descarta quem destoa) e tudo o mais é medido a partir dela.
   - Aprendizado: cada medida real que o usuário ensina recalibra a lente do aparelho, os tamanhos típicos de cada
     tipo de objeto no ambiente dele e o histórico de erro (que mostra a IA ficando mais precisa).
   - Protocolo de distância (v29): a pessoa ou o objeto fica numa marca a 1, 2 ou 3 m do celular. Com a distância
     conhecida, a altura sai direto dos ângulos (sensor de gravidade + lente), sem depender de tamanhos típicos.
     Pessoa: topo da cabeça pela silhueta (MediaPipe), calcanhares na marca, média de ~1,5 s parada.
     Uma medida real (fita/estadiômetro) calibra a lente deste celular de uma vez.
   Sem internet depois do primeiro uso, sem chave de API, sem custo. */
(function(root){
'use strict';

/* ---------- base de tamanhos (metros): altura típica [média, desvio], chão = apoiado no chão ----------
   Fontes: antropometria brasileira (POF/IBGE: homens 1,73 m, mulheres 1,61 m), NBR (porta 2,10 m),
   ergonomia de mobiliário (mesa 0,75 m, assento 0,45 m, encosto ~0,85 m), fichas técnicas de fabricantes
   (geladeiras, carros, vasos sanitários), regras oficiais de esportes (bolas). */
const BASE={
  person:{pt:'Pessoa',h:[1.67,.09],chao:1},
  bicycle:{pt:'Bicicleta',h:[1.05,.08],chao:1},
  car:{pt:'Carro',h:[1.50,.12],chao:1},
  motorcycle:{pt:'Moto',h:[1.15,.12],chao:1},
  bus:{pt:'Ônibus',h:[3.10,.20],chao:1},
  truck:{pt:'Caminhão',h:[2.9,.6],chao:1},
  'fire hydrant':{pt:'Hidrante',h:[.80,.12],chao:1},
  'parking meter':{pt:'Parquímetro',h:[1.30,.15],chao:1},
  bench:{pt:'Banco',h:[.80,.15],chao:1},
  cat:{pt:'Gato',h:[.27,.07],chao:1},
  dog:{pt:'Cachorro',h:[.50,.18],chao:1},
  horse:{pt:'Cavalo',h:[1.60,.12],chao:1},
  cow:{pt:'Vaca',h:[1.40,.15],chao:1},
  suitcase:{pt:'Mala',h:[.65,.12],chao:1},
  chair:{pt:'Cadeira',h:[.88,.08],chao:1},
  couch:{pt:'Sofá',h:[.85,.10],chao:1},
  'potted plant':{pt:'Planta',h:[.6,.35],chao:1},
  bed:{pt:'Cama',h:[.80,.25],chao:1},
  'dining table':{pt:'Mesa',h:[.75,.03],chao:1},
  toilet:{pt:'Vaso sanitário',h:[.78,.05],chao:1},
  oven:{pt:'Fogão/forno',h:[.88,.05],chao:1},
  refrigerator:{pt:'Geladeira',h:[1.75,.15],chao:1},
  'sports ball':{pt:'Bola',h:[.22,.04],chao:0},
  'baseball bat':{pt:'Taco',h:[.84,.05],chao:0},
  'tennis racket':{pt:'Raquete',h:[.68,.03],chao:0},
  skateboard:{pt:'Skate',w:[.80,.05],chao:0},
  frisbee:{pt:'Frisbee',w:[.27,.02],chao:0},
  backpack:{pt:'Mochila',h:[.45,.07],chao:0},
  handbag:{pt:'Bolsa',h:[.28,.08],chao:0},
  umbrella:{pt:'Guarda-chuva',chao:0},
  bottle:{pt:'Garrafa',h:[.25,.07],chao:0},
  'wine glass':{pt:'Taça',h:[.20,.03],chao:0},
  cup:{pt:'Copo/xícara',h:[.10,.025],chao:0},
  bowl:{pt:'Tigela',w:[.16,.05],chao:0},
  banana:{pt:'Banana',w:[.19,.03],chao:0},
  apple:{pt:'Maçã',w:[.08,.01],chao:0},
  orange:{pt:'Laranja',w:[.08,.01],chao:0},
  tv:{pt:'TV/monitor',h:[.56,.15],chao:0},
  laptop:{pt:'Notebook',w:[.33,.03],chao:0},
  mouse:{pt:'Mouse',w:[.065,.01],chao:0},
  remote:{pt:'Controle remoto',h:[.18,.03],chao:0},
  keyboard:{pt:'Teclado',w:[.44,.04],chao:0},
  'cell phone':{pt:'Celular',h:[.155,.01],chao:0},
  microwave:{pt:'Micro-ondas',h:[.30,.04],chao:0},
  book:{pt:'Livro',h:[.23,.04],chao:0},
  clock:{pt:'Relógio',w:[.30,.08],chao:0},
  vase:{pt:'Vaso',h:[.30,.12],chao:0},
  'teddy bear':{pt:'Bicho de pelúcia',h:[.35,.15],chao:0},
  scissors:{pt:'Tesoura',h:[.20,.03],chao:0},
  toothbrush:{pt:'Escova de dente',h:[.19,.01],chao:0},
  sheep:{pt:'Ovelha',h:[.80,.12],chao:1},elephant:{pt:'Elefante',h:[3,.4],chao:1},bear:{pt:'Urso',h:[1.2,.4],chao:1},zebra:{pt:'Zebra',h:[1.4,.1],chao:1},giraffe:{pt:'Girafa',h:[4.8,.6],chao:1},
  bird:{pt:'Pássaro',chao:0},airplane:{pt:'Avião',chao:0},train:{pt:'Trem',chao:1},boat:{pt:'Barco',chao:0},'traffic light':{pt:'Semáforo',chao:0},'stop sign':{pt:'Placa',w:[.65,.1],chao:0},
  tie:{pt:'Gravata',chao:0},skis:{pt:'Esquis',chao:0},snowboard:{pt:'Snowboard',chao:0},kite:{pt:'Pipa',chao:0},'baseball glove':{pt:'Luva',chao:0},surfboard:{pt:'Prancha',chao:0},
  fork:{pt:'Garfo',h:[.19,.02],chao:0},knife:{pt:'Faca',h:[.22,.03],chao:0},spoon:{pt:'Colher',h:[.17,.02],chao:0},sandwich:{pt:'Sanduíche',chao:0},broccoli:{pt:'Brócolis',chao:0},carrot:{pt:'Cenoura',chao:0},
  'hot dog':{pt:'Cachorro-quente',chao:0},pizza:{pt:'Pizza',w:[.30,.06],chao:0},donut:{pt:'Rosquinha',w:[.09,.01],chao:0},cake:{pt:'Bolo',chao:0},toaster:{pt:'Torradeira',h:[.20,.03],chao:0},
  sink:{pt:'Pia',chao:0},'hair drier':{pt:'Secador',h:[.25,.04],chao:0}
};
const ptName=c=>(BASE[c]&&BASE[c].pt)||c;

/* ---------- geometria da câmera ----------
   Coordenadas da câmera: x direita, y para baixo, z para frente. U = vetor "para cima" do mundo nessas coordenadas.
   Tudo é calculado com a câmera a 1 m do chão (Hc=1); altura, largura e distância crescem em proporção direta
   com a altura real do celular, que a fusão abaixo estima. */
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sc=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>sc(a,1/(len(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const Geo={
  /* foco em pixels: lente principal típica de celular = 26 mm equivalentes (diagonal de 43,27 mm).
     Vídeo 16:9 é recortado do sensor 4:3 mantendo o lado maior, por isso a conta usa o lado maior × 0,752. */
  focal(w,h,f35){return f35?Math.hypot(w,h)*f35/43.27:Math.max(w,h)*0.752},
  /* gravidade do acelerômetro (aparelho, Android: aponta para cima) → U na câmera traseira */
  upFromGravity(g,ang=0){let x=g[0],y=g[1];const z=g[2];
    if(ang===90){[x,y]=[-y,x]}else if(ang===180){x=-x;y=-y}else if(ang===270){[x,y]=[y,-x]}
    return norm([x,-y,-z])},
  /* inclinação para baixo (graus) e giro → U */
  upFromAngles(pitchDeg,rollDeg=0){const p=pitchDeg*Math.PI/180,r=rollDeg*Math.PI/180;
    const u=[0,-Math.cos(p),-Math.sin(p)];return norm([u[0]*Math.cos(r)-u[1]*Math.sin(r),u[0]*Math.sin(r)+u[1]*Math.cos(r),u[2]])},
  pitchOf(U){return Math.asin(Math.max(-1,Math.min(1,-U[2])))*180/Math.PI},
  ray(px,py,K){return[(px-K.cx)/K.f,(py-K.cy)/K.f,1]},
  floor(r,U,Hc=1){const d=dot(r,U);if(d>-1e-3)return null;return sc(r,-Hc/d)},
  horiz(v,U){return sub(v,sc(U,dot(v,U)))},
  /* topo na mesma vertical da base B (B no chão) */
  heightAbove(B,rTop,U,Hc=1){const bh=len(Geo.horiz(B,U)),th=len(Geo.horiz(rTop,U));if(th<1e-6)return NaN;const t=bh/th;return t*dot(rTop,U)+Hc},
  project(P,K){if(P[2]<0.05)return null;return[K.cx+K.f*P[0]/P[2],K.cy+K.f*P[1]/P[2]]},
  /* mede uma caixa (x,y,w,h em pixels) com a base apoiada no chão; Hc=1 */
  box(b,K,U,imgH){
    const cortada=b.y+b.h>=imgH-2;const rB=Geo.ray(b.x+b.w/2,b.y+b.h,K),B=Geo.floor(rB,U,1);
    if(!B)return{chao:false,cortada};
    const h=Geo.heightAbove(B,Geo.ray(b.x+b.w/2,b.y,K),U,1);
    const wL=Geo.ray(b.x,b.y+b.h,K),wR=Geo.ray(b.x+b.w,b.y+b.h,K);
    const z=B[2],w=b.w*z/K.f;return{chao:true,cortada,B,h,w,dist:len(Geo.horiz(B,U)),z,a:wL,b:wR}},
  horizonY(x,K,U){if(Math.abs(U[1])<1e-6)return null;return K.cy-(U[2]*K.f+U[0]*(x-K.cx))/U[1]},
  /* base do mundo no chão: F = frente, R = direita */
  frame(U){let F=Geo.horiz([0,0,1],U);if(len(F)<1e-3)F=Geo.horiz([0,-1,0],U);F=norm(F);const R=norm(cross(U,F));return{F,R:sc(R,-1)}},
  /* protocolo de distância: ponto do raio r a D metros (no chão, medidos do celular) → altura relativa à câmera */
  vAt(r,U,D){const hr=len(Geo.horiz(r,U));return hr<1e-6?NaN:dot(r,U)*D/hr},
  /* altura de algo a D metros: topo (px) e base no chão (px). Não depende da altura do celular.
     Devolve também a altura do celular até o chão (Hc), que vira a escala de toda a cena. */
  atDist(top,bot,K,U,D){const vt=Geo.vAt(Geo.ray(top[0],top[1],K),U,D),vb=Geo.vAt(Geo.ray(bot[0],bot[1],K),U,D);return{h:vt-vb,Hc:-vb}}
};

/* ---------- calibração da lente pelo protocolo ----------
   Cada amostra guarda os pixels do topo e da base, a inclinação, a distância do protocolo e a altura real.
   Procura o fator de lente (foco) que deixa todas as medidas iguais às reais (erro em log, mínimos quadrados). */
function fitLens(cal){if(!cal||!cal.length)return 1;let best=1,bv=Infinity;
  for(let k=.8;k<=1.25;k+=.001){let v=0,n=0;for(const c of cal){const K={f:c.f0*k,cx:c.W/2,cy:c.H/2};const h=Geo.atDist(c.t,c.b,K,c.U,c.D).h;if(h>0){v+=Math.log(h/c.real)**2;n++}}
    if(n&&v/n<bv){bv=v/n;best=k}}
  return best}
const med=a=>{const b=a.filter(Number.isFinite).sort((x,y)=>x-y),n=b.length;return n?(n%2?b[n>>1]:(b[n/2-1]+b[n/2])/2):NaN};

/* ---------- fusão robusta da escala (altura do celular até o chão) ---------- */
function fuse(cues,prior){
  // cues: {v (m), s (desvio em log), tag}; prior: {v,s}
  let use=cues.filter(c=>c.v>0.05&&c.v<20&&isFinite(c.v)),out=[];
  const calc=arr=>{let sw=0,sx=0;const all=prior?arr.concat([prior]):arr;for(const c of all){const w=1/(c.s*c.s);sw+=w;sx+=w*Math.log(c.v)}return{m:sx/sw,s:Math.sqrt(1/sw)}};
  for(let it=0;it<4&&use.length>1;it++){const r=calc(use);let worst=-1,wz=2.5;
    use.forEach((c,i)=>{const z=Math.abs(Math.log(c.v)-r.m)/Math.hypot(c.s,r.s*0.5);if(z>wz){wz=z;worst=i}});
    if(worst<0)break;out.push(use[worst]);use.splice(worst,1)}
  const r=calc(use);return{Hc:Math.exp(r.m),rel:Math.exp(r.s)-1,used:use,out}}

/* ---------- memória de aprendizado ---------- */
const MKEY='kinetra.ambiente.v1';
const Mem={d:{fk:1,fn:0,cls:{},corr:[],auto:0},
  load(){try{const s=JSON.parse(localStorage.getItem(MKEY));if(s&&s.cls)Mem.d=Object.assign(Mem.d,s)}catch(e){}},
  save(){try{localStorage.setItem(MKEY,JSON.stringify(Mem.d))}catch(e){}},
  /* tamanho típico efetivo: base da internet (peso de 6 exemplos) + o que foi aprendido neste ambiente */
  prior(c,dim){const b=BASE[c];const base=b&&b[dim];const L=Mem.d.cls[c+'|'+dim];
    if(!base&&!L)return null;if(!L||!L.n)return{m:base[0],s:base[1],n:0};
    const k0=base?6:0,m0=base?base[0]:L.m,s0=base?base[1]:L.m*.2,n=L.n;
    const m=(k0*m0+n*L.m)/(k0+n),v=(k0*(s0*s0+(m0-m)**2)+L.m2+n*(L.m-m)**2)/(k0+n);
    return{m,s:Math.max(Math.sqrt(v),m*0.02),n}},
  learn(c,dim,v,w=1){const k=c+'|'+dim,L=Mem.d.cls[k]||(Mem.d.cls[k]={n:0,m:0,m2:0});
    const n2=L.n+w,d=v-L.m;L.m+=d*w/n2;L.m2+=w*d*(v-L.m);L.n=n2;Mem.save()}
};
Mem.load();

if(typeof module!=='undefined'&&module.exports){module.exports={Geo,fuse,BASE,Mem,fitLens,med};return}
root.AMB={Geo,fuse,BASE,Mem,fitLens};

/* =================================================================== interface =================================================================== */
const $=s=>document.querySelector(s);
const f2=(x,d=2)=>Number.isFinite(x)?x.toFixed(d).replace('.',','):'—';
const m2=x=>!Number.isFinite(x)?'—':x<1?Math.round(x*100)+' cm':f2(x)+' m';
const MODEL_URL='https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite2/int8/1/efficientdet_lite2.tflite';
const st={stream:null,raf:0,det:null,detBusy:false,lastDet:0,dets:[],g:null,gT:0,frozen:null,mode:'auto',taps:[],manual:[],anchors:[],
  hcUser:NaN,pitchMan:null,K:null,U:null,fus:null,sel:-1,objs:[],running:false,loading:null,smooth:null,
  protoD:0,pr:{buf:[],lock:null,last:null,hint:'',t:0,busy:false,poseT:0}};
root.AMB.st=st;
let cv,cx,vid;

function css(){if($('#ambCss'))return;const s=document.createElement('style');s.id='ambCss';s.textContent=`
#ambiente .amb-st{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 0}#ambiente .amb-st span{background:var(--chip,#0000000d);border-radius:99px;padding:6px 11px;font-size:13px;font-weight:700}
#ambiente .amb-tb{width:100%;border-collapse:collapse;font-size:14px}#ambiente .amb-tb td,#ambiente .amb-tb th{padding:8px 4px;border-bottom:1px solid var(--line,#0001);text-align:left}
#ambiente .amb-tb th{font-size:11px;text-transform:uppercase;letter-spacing:.06em;opacity:.6}#ambiente .amb-tb tr.sel{background:#0000000d}#ambiente .amb-tb td.n{text-align:right;font-variant-numeric:tabular-nums}
#ambiente .amb-teach{display:flex;gap:8px;align-items:end;margin-top:12px}#ambiente .amb-teach label{flex:1}
#ambiente .amb-small{font-size:13px;opacity:.72;line-height:1.45;margin:8px 0 0}#ambiente input[type=range]{width:100%}
#ambiente .amb-bar{height:8px;border-radius:9px;background:#0000001a;overflow:hidden;margin-top:6px}#ambiente .amb-bar i{display:block;height:100%;background:var(--acc,#111)}`;document.head.appendChild(s)}

/* ---------- modelo ---------- */
async function modelBytes(msg){let c=null;try{c=await caches.open('kinetra-modelos')}catch(e){}
  if(c){const r=await c.match(MODEL_URL);if(r)return new Uint8Array(await r.arrayBuffer())}
  try{const l=await fetch('mp/efficientdet_lite2.tflite');if(l.ok)return new Uint8Array(await l.arrayBuffer())}catch(e){}// vem dentro do app Android 9: funciona sem internet
  msg('Baixando a IA de objetos (7,5 MB, só na primeira vez)…');
  const r=await fetch(MODEL_URL);if(!r.ok)throw new Error('modelo '+r.status);
  if(c)try{await c.put(MODEL_URL,r.clone())}catch(e){}
  return new Uint8Array(await r.arrayBuffer())}
function loadDet(msg){if(st.loading)return st.loading;
  st.loading=(async()=>{const SRC=[{js:new URL('mp/vision_bundle.mjs',location.href).href,wasm:new URL('mp/wasm',location.href).href},
    {js:'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs',wasm:'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm'}];
    const buf=await modelBytes(msg);let err;
    for(const s of SRC){try{const m=await import(s.js);const fs=await m.FilesetResolver.forVisionTasks(s.wasm);
      /* CPU: o delegado GPU devolve lista vazia em alguns aparelhos/drivers sem dar erro */
      try{st.det=await m.ObjectDetector.createFromOptions(fs,{baseOptions:{modelAssetBuffer:buf,delegate:'CPU'},runningMode:'VIDEO',scoreThreshold:.4,maxResults:25});return st.det}catch(e){err=e}}catch(e){err=e}}
    throw err||new Error('detector')})();
  st.loading.catch(()=>{st.loading=null});return st.loading}

/* ---------- sensores ---------- */
function onMotion(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;const g=[a.x,a.y,a.z],k=.15;
  st.g=st.g?st.g.map((v,i)=>v+(g[i]-v)*k):g;st.gT=performance.now()}
function curU(){if(st.pitchMan!=null||!st.g||performance.now()-st.gT>1500)return Geo.upFromAngles(st.pitchMan??0,0);
  const ang=(screen.orientation&&screen.orientation.angle)||window.orientation||0;return Geo.upFromGravity(st.g,((ang%360)+360)%360)}

/* ---------- análise de uma cena ---------- */
function ath(){try{const S=JSON.parse(localStorage.getItem('ftlab.v1'));const a=S&&S.athletes.find(x=>x.id===S.cur);return a&&+a.est>100?a:null}catch(e){return null}}
function analyze(dets,K,U,W,H){
  const objs=dets.filter(d=>{const c=d.categories[0],b=BASE[c.categoryName];return c.score>=.6||(b&&(b.h||b.w))}).map(d=>{const c=d.categories[0],cls=c.categoryName,b=d.boundingBox;
    const box={x:b.originX,y:b.originY,w:b.width,h:b.height};
    // pessoa com esqueleto (MediaPipe Pose): topo da cabeça = pés − (pés − olhos)/0,936, o que ignora braços erguidos
    const gb=d.fix?{x:box.x,y:d.fix.top,w:box.w,h:d.fix.bottom-d.fix.top}:box;
    return{cls,score:c.score,box,pose:!!d.fix,g:Geo.box(gb,K,U,H)}});
  const pessoas=objs.filter(o=>o.cls==='person').length,A=ath();
  const cues=[];
  for(const o of objs){const b=BASE[o.cls];if(!o.g.chao||o.g.cortada||!b||!b.chao||!(o.g.h>0.03))continue;
    let p=Mem.prior(o.cls,'h');if(o.cls==='person'&&A&&pessoas===1)p={m:A.est/100,s:.015,n:0,ath:A.nome};
    if(!p)continue;const touchTop=o.box.y<=2;if(touchTop)continue;
    if(o.cls==='person'&&!o.pose)p={...p,s:Math.max(p.s,.15)};// sem esqueleto: braços erguidos/agachado deixam a caixa incerta
    cues.push({v:p.m/o.g.h,s:Math.hypot(p.s/p.m,.05+(1-o.score)*.1),tag:o.cls,o,ath:p.ath})}
  for(const a of st.anchors)cues.push({v:a.v,s:.03,tag:'ancora',a});
  // protocolo de distância: a pessoa (ou o objeto) na marca dá a altura do celular direto, sem chute
  const pm=protoMeasure(objs,K,U,W,H);if(pm){for(let i=cues.length-1;i>=0;i--)if(cues[i].tag!=='ancora')cues.splice(i,1);cues.push({v:pm.Hc,s:.012,tag:'protocolo',pm})}// medida direta vale mais que tamanho típico
  const prior=Number.isFinite(st.hcUser)?{v:st.hcUser,s:.025,tag:'usuario'}:{v:1.35,s:.35,tag:'padrao'};
  const fus=fuse(cues,prior);const Hc=fus.Hc;
  // medidas finais
  for(const o of objs){o.hc=Hc;o.inl=fus.used.some(c=>c.o===o);o.outl=fus.out.some(c=>c.o===o);
    if(o.g.chao&&!o.g.cortada&&(BASE[o.cls]?BASE[o.cls].chao!==0:true)){o.H=o.g.h*Hc;o.W=o.g.w*Hc;o.D=o.g.dist*Hc;o.Z=o.g.z*Hc;o.via='chão'}}
  // objetos apoiados: base dentro de um objeto de chão (ex.: notebook na mesa) → mesma profundidade
  for(const o of objs){if(o.via)continue;const bx=o.box.x+o.box.w/2,by=o.box.y+o.box.h;
    const sup=objs.filter(s=>s!==o&&s.via==='chão'&&bx>=s.box.x&&bx<=s.box.x+s.box.w&&by>=s.box.y-4&&by<=s.box.y+s.box.h).sort((a,b)=>a.box.y-b.box.y)[0];
    if(sup){o.Z=sup.Z;o.H=o.box.h*o.Z/K.f;o.W=o.box.w*o.Z/K.f;o.D=sup.D;o.via='sobre '+ptName(sup.cls).toLowerCase();continue}
    const ph=Mem.prior(o.cls,'h'),pw=Mem.prior(o.cls,'w');
    if(ph&&o.box.h>4&&o.box.y>2&&o.box.y+o.box.h<H-2){o.Z=K.f*ph.m/o.box.h;o.D=o.Z;o.H=ph.m;o.W=o.box.w*o.Z/K.f;o.via='tamanho típico'}
    else if(pw&&o.box.w>4&&o.box.x>2&&o.box.x+o.box.w<W-2){o.Z=K.f*pw.m/o.box.w;o.D=o.Z;o.W=pw.m;o.H=o.box.h*o.Z/K.f;o.via='tamanho típico'}}
  if(pm&&pm.o){pm.o.H=pm.h;pm.o.D=st.protoD;pm.o.via='na marca de '+f2(st.protoD,st.protoD%1?1:0)+' m'}
  return{objs,fus,Hc,pm}}

/* ---------- protocolo de distância (1, 2 ou 3 m) ----------
   Pessoa: média robusta das últimas leituras do esqueleto + silhueta (topo da cabeça real, calcanhares na marca).
   Sem pessoa: o objeto apoiado no chão mais ao centro da imagem é o que está na marca. */
function protoMeasure(objs,K,U,W,H){const D=st.protoD;if(!D)return null;
  const L=st.pr.lock||(st.pr.last&&performance.now()-st.pr.last.t<1500?st.pr.last:null);if(L){
    const o=objs.filter(o=>o.cls==='person').sort((a,b)=>Math.abs(a.box.x+a.box.w/2-L.x)-Math.abs(b.box.x+b.box.w/2-L.x))[0];
    const r=Geo.atDist([L.x,L.yt],[L.xb,L.yb],K,U,D);return{h:r.h,Hc:r.Hc,o,person:1,top:[L.x,L.yt],bot:[L.xb,L.yb]}}
  const c=objs.filter(o=>o.cls!=='person'&&BASE[o.cls]&&BASE[o.cls].chao&&o.box.y+o.box.h<H-2&&o.box.y>2).sort((a,b)=>Math.abs(a.box.x+a.box.w/2-W/2)-Math.abs(b.box.x+b.box.w/2-W/2))[0];
  if(!c)return null;const b=c.box,r=Geo.atDist([b.x+b.w/2,b.y],[b.x+b.w/2,b.y+b.h],K,U,D);
  return r.h>0?{h:r.h,Hc:r.Hc,o:c,top:[b.x+b.w/2,b.y],bot:[b.x+b.w/2,b.y+b.h]}:null}

/* uma leitura do corpo: topo da cabeça pela silhueta (cabelo incluso), base = calcanhares (o que fica na marca) */
function readBody(lm,mask,W,H){const P=i=>({x:lm[i].x*W,y:lm[i].y*H,v:lm[i].visibility??1});
  const heels=[29,30].map(P),toes=[31,32].map(P),sh=[11,12].map(P),wr=[15,16].map(P),hip=[23,24].map(P);
  if(heels.some(p=>p.y>H-3||p.y<0)||toes.some(p=>p.y>H-2))return{hint:'Pés fora da imagem: afaste o celular ou incline um pouco para baixo'};
  const ey=(P(2).y+P(5).y)/2;if(ey<H*.02)return{hint:'Cabeça cortada: afaste o celular ou incline para cima'};
  if(wr.some((w,i)=>w.y<sh[i].y))return{hint:'Braços para baixo, ao lado do corpo'};
  const fy=(heels[0].y+heels[1].y)/2,hy=(hip[0].y+hip[1].y)/2;if((fy-hy)/(fy-ey)<.42)return{hint:'Fique em pé, reto'};
  const ex=[P(7).x,P(8).x,P(2).x,P(5).x],x0=Math.min(...ex),x1=Math.max(...ex),hw=Math.max(8,x1-x0),cx0=(x0+x1)/2;
  let yt=ey-(fy-ey)*(1/.936-1),viaMask=false;// sem silhueta: proporção olhos/estatura
  if(mask){const mw=mask.width,mh=mask.height,sx=mw/W,sy=mh/H,a=mask.getAsFloat32Array();
    const c0=Math.max(0,Math.floor((cx0-hw*.6)*sx)),c1=Math.min(mw-1,Math.ceil((cx0+hw*.6)*sx));
    let row=Math.floor(ey*sy),gap=0,top=-1;
    for(;row>=0;row--){let on=false;for(let c=c0;c<=c1;c++)if(a[row*mw+c]>.5){on=true;break}if(on){top=row;gap=0}else if(++gap>3&&top>=0)break}
    if(top>0){// subpixel: onde a máscara cruza 0,5 na coluna central do topo
      let bc=c0,bv=0;for(let c=c0;c<=c1;c++)if(a[top*mw+c]>bv){bv=a[top*mw+c];bc=c}
      const up=top>0?a[(top-1)*mw+bc]:0,fr=(bv-.5)/Math.max(1e-3,bv-up);yt=(top-Math.min(1,Math.max(0,fr))+.5)/sy;viaMask=true}
    else if(top===0)return{hint:'Cabeça cortada: afaste o celular ou incline para cima'}}
  const xb=(heels[0].x+heels[1].x)/2;return{x:cx0,yt,xb,yb:fy,viaMask}}

function poseTick(t){const pr=st.pr;if(pr.busy||t-pr.t<110)return;pr.t=t;
  loadPoseAmb().then(pl=>{if(!st.running||st.frozen||!st.protoD)return;pr.busy=true;let r;
    try{r=pl.detectForVideo(vid,poseTs())}catch(e){pr.busy=false;return}
    const W=vid.videoWidth,H=vid.videoHeight;let best=null,bi=-1;
    (r.landmarks||[]).forEach((lm,i)=>{const ys=lm.map(p=>p.y),sz=Math.max(...ys)-Math.min(...ys);if(!best||sz>best)best=sz,bi=i});
    const lm=bi>=0?r.landmarks[bi]:null,mask=r.segmentationMasks&&r.segmentationMasks[bi];
    const s=lm?readBody(lm,mask,W,H):{hint:'Ninguém na marca ainda'};(r.segmentationMasks||[]).forEach(m=>{try{m.close()}catch(e){}});pr.busy=false;
    protoAdd(s,W,H)}).catch(()=>{})}

/* junta leituras: quando ficam estáveis por ~1,5 s, trava o resultado (mediana) */
function protoAdd(s,W,H){const pr=st.pr,now=performance.now();pr.hint=s.hint||'';
  if(!s.yt){if(pr.lock&&now-pr.lock.t>2500)pr.lock=null;return}
  const D=st.protoD,K=st.K,U=st.U,h=Geo.atDist([s.x,s.yt],[s.xb,s.yb],K,U,D).h;
  pr.buf.push({...s,h,t:now,U:U.slice()});pr.buf=pr.buf.filter(b=>now-b.t<1800);
  const hs=pr.buf.map(b=>b.h),m=med(hs),mad=med(hs.map(v=>Math.abs(v-m)));
  const pick=k=>med(pr.buf.map(b=>b[k]));
  pr.last={x:pick('x'),yt:pick('yt'),xb:pick('xb'),yb:pick('yb'),t:now,h:m,n:pr.buf.length,mad,viaMask:s.viaMask};
  if(pr.lock&&Math.abs(m-pr.lock.h)>.03&&mad<.01)pr.lock=null;// outra pessoa / mudou de lugar
  if(pr.buf.length>=10&&mad<.006){pr.lock={...pr.last,U:st.U.slice(),K:{...st.K},D,W,H,live:1};protoPanel()}
  else if(pr.lock)pr.lock.t=now}

function protoPanel(){const box=$('#ambProtoRes');if(!box)return;const pr=st.pr,L=pr.lock,A=ath();
  if(!st.protoD){box.hidden=true;return}box.hidden=false;
  const R=st.res,pm=R&&R.pm;
  if(L){$('#ambProtoH').textContent=m2(L.h);$('#ambProtoS').textContent=`${L.n>1?`Estável · ${L.n} leituras · variação ±${Math.max(1,Math.round(L.mad*100*1.5))} cm`:'Medido na foto'}${L.viaMask?'':' · topo estimado pelos olhos'}`}
  else if(pm&&!pm.person){$('#ambProtoH').textContent=m2(pm.h);$('#ambProtoS').textContent=ptName(pm.o.cls)+' na marca de '+f2(st.protoD,st.protoD%1?1:0)+' m'}
  else{$('#ambProtoH').textContent='—';$('#ambProtoS').textContent=pr.hint||'Aguardando ficar parado na marca…'}
  const cal=Mem.d.cal||[];$('#ambProtoCal').textContent=cal.length?`Lente calibrada com ${cal.length} medida${cal.length>1?'s':''} real${cal.length>1?'is':''} (fator ${f2(Mem.d.fk,3)}).`:'Lente ainda não calibrada: faça 1 vez com uma altura conhecida (abaixo) para ficar no centímetro.';
  $('#ambProtoReal').placeholder=A?String(A.est):'ex.: 178';const a=appAth();$('#ambProtoSave').hidden=!(L&&a);
  if(L&&a)$('#ambProtoSave').textContent='Salvar como estatura de '+a.nome}
const appAth=()=>root.KN?root.KN.curA():null;// atleta em avaliação no app (index.html)

/* altura real conhecida (fita/estadiômetro) → amostra de calibração da lente deste celular */
function protoCalibrate(real){const L=st.pr.lock||(st.frozen&&st.pr.last);const pm=st.res&&st.res.pm;
  let c=null;if(L&&L.yt)c={t:[L.x,L.yt],b:[L.xb,L.yb],U:(L.U||st.U).slice(),W:(L.W||st.K.W),H:(L.H||st.K.H),D:L.D||st.protoD,f0:(L.K||st.K).f/Mem.d.fk,real};
  else if(pm)c={t:pm.top,b:pm.bot,U:st.U.slice(),W:st.K.W,H:st.K.H,D:st.protoD,f0:st.K.f/Mem.d.fk,real};
  if(!c)return false;const est=Geo.atDist(c.t,c.b,{f:c.f0*Mem.d.fk,cx:c.W/2,cy:c.H/2},c.U,c.D).h;
  Mem.d.corr.push({t:Date.now(),cls:'protocolo',est,real,err:(est-real)/real});
  const cal=Mem.d.cal||(Mem.d.cal=[]);cal.push(c);if(cal.length>20)cal.shift();
  const k=fitLens(cal),old=Mem.d.fk;Mem.d.fk=k;Mem.d.fn=cal.length;Mem.save();if(st.K)st.K.f*=k/old;if(st.pr.lock&&st.pr.lock.K)st.pr.lock.K.f*=k/old;
  if(st.pr.lock)st.pr.lock.h=Geo.atDist([st.pr.lock.x,st.pr.lock.yt],[st.pr.lock.xb,st.pr.lock.yb],st.pr.lock.K,st.pr.lock.U,st.pr.lock.D).h;
  return true}

/* ---------- desenho ---------- */
function draw(src,W,H){
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  cx.drawImage(src,0,0,W,H);const K=st.K,U=st.U,R=st.res;if(!K||!U)return;const s=Math.max(W,H)/640;
  // grade do chão (quadrados de 1 m) e horizonte
  if(R){const{F,R:Rt}=Geo.frame(U),Hc=R.Hc,base=sc(U,-Hc);cx.lineWidth=1.2*s;cx.strokeStyle='rgba(255,255,255,.28)';
    const seg=(p,q)=>{const a=Geo.project(p,K),b=Geo.project(q,K);if(a&&b){cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.stroke()}};
    let lastLab=1e9;for(let d=1;d<=12;d++){const pts=[];for(let x=-6;x<=6;x+=.5)pts.push(add(base,add(sc(F,d),sc(Rt,x))));for(let i=1;i<pts.length;i++)seg(pts[i-1],pts[i]);
      const lab=Geo.project(add(base,sc(F,d)),K);if(lab&&lab[1]<H&&lab[1]>0&&(lastLab-lab[1])>16*s){lastLab=lab[1];cx.fillStyle='rgba(255,255,255,.75)';cx.font=`700 ${11*s}px system-ui`;cx.fillText(d+' m',lab[0]+4*s,lab[1]-3*s)}}
    for(let x=-6;x<=6;x++){for(let d=1;d<12;d+=.5)seg(add(base,add(sc(F,d),sc(Rt,x))),add(base,add(sc(F,d+.5),sc(Rt,x))))}}
  const y0=Geo.horizonY(0,K,U),y1=Geo.horizonY(W,K,U);
  if(y0!=null&&Math.abs(y0)<H*3){cx.setLineDash([8*s,6*s]);cx.strokeStyle='rgba(255,214,10,.85)';cx.lineWidth=1.6*s;cx.beginPath();cx.moveTo(0,y0);cx.lineTo(W,y1);cx.stroke();cx.setLineDash([])}
  // objetos
  if(R)R.objs.forEach((o,i)=>{const b=o.box,sel=i===st.sel;cx.lineWidth=(sel?3.2:2)*s;
    cx.strokeStyle=o.outl?'rgba(255,90,90,.95)':o.inl?'rgba(80,220,140,.95)':'rgba(255,255,255,.9)';cx.strokeRect(b.x,b.y,b.w,b.h);
    const t1=ptName(o.cls)+(o.outl?' (fora do padrão)':''),t2=[o.H?'alt '+m2(o.H):'',o.D?m2(o.D)+' longe':''].filter(Boolean).join(' · ');
    cx.font=`800 ${13*s}px system-ui`;const tw=Math.max(cx.measureText(t1).width,cx.measureText(t2).width)+12*s,ty=Math.max(0,b.y-36*s);
    cx.fillStyle='rgba(0,0,0,.68)';cx.fillRect(b.x,ty,tw,34*s);cx.fillStyle='#fff';cx.fillText(t1,b.x+6*s,ty+14*s);cx.font=`600 ${12*s}px system-ui`;cx.fillText(t2,b.x+6*s,ty+29*s)});
  // protocolo: marca no chão a D m e a altura medida
  if(R&&st.protoD){const{F,R:Rt}=Geo.frame(U),base=sc(U,-R.Hc),D=st.protoD;cx.strokeStyle='rgba(255,214,10,.9)';cx.lineWidth=2.4*s;cx.beginPath();let on=false;
    for(let a=-50;a<=50;a+=2){const r=a*Math.PI/180,p=Geo.project(add(base,add(sc(F,D*Math.cos(r)),sc(Rt,D*Math.sin(r)))),K);if(!p){on=false;continue}on?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]);on=true}cx.stroke();
    const pm=R.pm;if(pm){cx.strokeStyle='#ffd60a';cx.lineWidth=3*s;cx.beginPath();cx.moveTo(pm.bot[0],pm.bot[1]);cx.lineTo(pm.top[0],pm.top[1]);cx.stroke();
      [pm.top,pm.bot].forEach(p=>{cx.beginPath();cx.moveTo(p[0]-14*s,p[1]);cx.lineTo(p[0]+14*s,p[1]);cx.stroke()});
      const t=m2(pm.h)+(st.pr.lock&&pm.person?' ✓':'');cx.font=`800 ${18*s}px system-ui`;const tw=cx.measureText(t).width+14*s,lx=Math.min(W-tw,pm.top[0]+10*s),ly=(pm.top[1]+pm.bot[1])/2;
      cx.fillStyle='rgba(0,0,0,.78)';cx.fillRect(lx,ly-16*s,tw,30*s);cx.fillStyle='#ffd60a';cx.fillText(t,lx+7*s,ly+6*s)}}
  // medições manuais
  const all=st.manual.concat(st.taps.length?[{taps:st.taps,tmp:1}]:[]);
  for(const m of all){cx.strokeStyle='#ffd60a';cx.fillStyle='#ffd60a';cx.lineWidth=2.6*s;
    m.taps.forEach(p=>{cx.beginPath();cx.arc(p[0],p[1],6*s,0,7);cx.fill()});
    if(m.taps.length===2){cx.beginPath();cx.moveTo(m.taps[0][0],m.taps[0][1]);cx.lineTo(m.taps[1][0],m.taps[1][1]);cx.stroke();
      const v=manualVal(m);if(v){const mx=(m.taps[0][0]+m.taps[1][0])/2,my=(m.taps[0][1]+m.taps[1][1])/2,t=m2(v);cx.font=`800 ${15*s}px system-ui`;
        const tw=cx.measureText(t).width+12*s,lx=mx+8*s+tw>W?mx-8*s-tw:mx+8*s;cx.fillStyle='rgba(0,0,0,.75)';cx.fillRect(lx,my-12*s,tw,24*s);cx.fillStyle='#ffd60a';cx.fillText(t,lx+6*s,my+5*s)}}}}

function manualVal(m){const K=st.K,U=st.U,Hc=st.res?st.res.Hc:NaN;if(!K||!U||!(Hc>0)||m.taps.length<2)return NaN;
  const[a,b]=m.taps,A=Geo.floor(Geo.ray(a[0],a[1],K),U,Hc);if(!A)return NaN;
  if((m.k||st.mode)==='altura')return Geo.heightAbove(A,Geo.ray(b[0],b[1],K),U,Hc);
  const B=Geo.floor(Geo.ray(b[0],b[1],K),U,Hc);return B?len(sub(A,B)):NaN}

/* ---------- painéis ---------- */
function panel(){const R=st.res;if(!R)return;const f=R.fus,A=ath();
  const fonte=f.used.length?f.used.map(c=>c.tag==='ancora'?'medida que você ensinou':c.tag==='protocolo'?'protocolo de '+f2(st.protoD,st.protoD%1?1:0)+' m':c.ath?c.ath+' ('+(A?A.est:'')+' cm)':ptName(c.tag).toLowerCase()).filter((v,i,a)=>a.indexOf(v)===i).join(', '):Number.isFinite(st.hcUser)?'altura digitada':'chute padrão (1,35 m)';
  $('#ambHc').innerHTML=`<span>Celular a ${m2(R.Hc)} do chão</span><span>Precisão ±${Math.round(Math.min(R.fus.rel,.99)*100)}%</span><span>Inclinação ${Math.round(Geo.pitchOf(st.U))}°</span>`;
  $('#ambFonte').textContent='Escala tirada de: '+fonte+(f.out.length?'. Ignorados por destoar: '+f.out.map(c=>ptName(c.tag).toLowerCase()).join(', '):'')+'.';
  const ref=R.objs.find(o=>o.cls==='person'&&o.H)||R.objs.filter(o=>o.H).sort((a,b)=>b.H-a.H)[0];
  const rows=R.objs.map((o,i)=>`<tr data-i="${i}" class="${i===st.sel?'sel':''}"><td><b>${ptName(o.cls)}</b><br><small style="opacity:.6">${o.via||'sem apoio visível'} · ${Math.round(o.score*100)}%</small></td><td class="n">${m2(o.H)}</td><td class="n">${m2(o.W)}</td><td class="n">${m2(o.D)}</td><td class="n">${o.H&&ref&&ref!==o?f2(o.H/ref.H,2).replace(/,?0+$/,'')+'×':'—'}</td></tr>`).join('');
  $('#ambTb').innerHTML=R.objs.length?`<tr><th>Objeto</th><th class="n">Altura</th><th class="n">Largura</th><th class="n">Distância</th><th class="n">vs ${ref?ptName(ref.cls).toLowerCase():'—'}</th></tr>`+rows:'<tr><td>Nenhum objeto reconhecido. Use as medidas por toque.</td></tr>';
  const man=st.manual.map((m,i)=>`<tr><td>${m.k==='altura'?'Altura (toque)':'Distância no chão'} ${i+1}</td><td class="n">${m2(manualVal(m))}</td></tr>`).join('');
  $('#ambMan').innerHTML=man;$('#ambManC').hidden=!man;teachBox();protoPanel()}
function teachBox(){const R=st.res,o=R&&R.objs[st.sel];$('#ambTeach').hidden=!o;if(!o)return;
  $('#ambTeachL').textContent=`${ptName(o.cls)}: a IA mediu ${m2(o.H)} de altura. Sabe a medida real?`}
function learnPanel(){const d=Mem.d,c=d.corr,n=c.length;
  const errs=c.map(x=>Math.abs(x.err));const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:NaN;
  const ini=avg(errs.slice(0,5)),fim=avg(errs.slice(-5));const kinds=Object.keys(d.cls).length;
  $('#ambLearn').innerHTML=`<div class="kv"><div><span>Medidas reais ensinadas</span><b>${n}</b></div><div><span>Erro médio nas 5 primeiras</span><b>${n?Math.round(ini*100)+'%':'—'}</b></div><div><span>Erro médio nas 5 últimas</span><b>${n>5?Math.round(fim*100)+'%':'—'}</b></div><div><span>Lente calibrada</span><b>${d.fn?f2(d.fk,3)+'× ('+d.fn+' cenas)':'padrão'}</b></div><div><span>Tipos de objeto aprendidos</span><b>${kinds}</b></div><div><span>Observações automáticas</span><b>${d.auto||0}</b></div></div>`}

/* ---------- ciclo ---------- */
function setK(W,H,f35){st.K={f:Geo.focal(W,H,f35)*Mem.d.fk,cx:W/2,cy:H/2,W,H}}
function recompute(){if(!st.K)return;const fr=st.frozen;st.res=analyze(fr?fr.dets:st.dets,st.K,st.U,st.K.W,st.K.H);panel()}
function loop(){if(!st.running)return;st.raf=requestAnimationFrame(loop);
  const W=vid.videoWidth,H=vid.videoHeight;if(!W||st.frozen)return;
  if(!st.K||st.K.W!==W||st.K.H!==H)setK(W,H);st.U=curU();
  const t=performance.now();
  if(st.det&&!st.detBusy&&t-st.lastDet>Math.max(380,(st.detMs||0)*2.5)){st.detBusy=true;st.lastDet=t;try{st.dets=st.det.detectForVideo(vid,t).detections||[]}catch(e){}st.detMs=performance.now()-t;st.detBusy=false;
    st.res=analyze(st.dets,st.K,st.U,W,H);
    // suaviza a altura do celular entre quadros
    st.smooth=st.smooth?st.smooth+(st.res.Hc-st.smooth)*.25:st.res.Hc;if(!Number.isFinite(st.hcUser)&&!st.anchors.length){const k=st.smooth/st.res.Hc;st.res.Hc=st.smooth;st.res.objs.forEach(o=>{if(o.via==='chão'){o.H*=k;o.W*=k;o.D*=k;o.Z*=k}})}
    if(t-(st.lp||0)>700){st.lp=t;panel()}}
  if(st.protoD){poseTick(t);if(t-(st.pp||0)>400){st.pp=t;protoPanel()}}
  draw(vid,W,H)}
function msg(t){$('#ambMsg').textContent=t||''}
let camReq=0;// pedido de câmera que responde depois de sair da tela (ou de um toque duplo) é desligado
async function openCam(){if(st.stream){stop();return}
  const my=++camReq;css();msg('Abrindo câmera…');unfreeze();
  let s;try{s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}})}catch(e){if(my===camReq)msg('Sem acesso à câmera. Use "Da galeria".');return}
  if(my!==camReq){s.getTracks().forEach(t=>t.stop());return}st.stream=s;
  vid.srcObject=st.stream;await vid.play().catch(()=>{});if(my!==camReq)return;$('#ambEmpty').hidden=true;$('#ambGo').textContent='Fechar câmera';$('#ambFreeze').disabled=false;
  addEventListener('devicemotion',onMotion);st.running=true;loop();
  msg('Carregando a IA…');loadDet(msg).then(()=>msg('')).catch(()=>msg('IA de objetos indisponível agora (sem internet na 1ª vez). As medidas por toque funcionam.'))}
function stop(){camReq++;if(/^Abrindo/.test($('#ambMsg')?.textContent||''))msg('');st.running=false;cancelAnimationFrame(st.raf);removeEventListener('devicemotion',onMotion);
  if(st.stream){st.stream.getTracks().forEach(t=>t.stop());st.stream=null}if(vid)vid.srcObject=null;
  const g=$('#ambGo');if(g)g.textContent='Abrir câmera';const fz=$('#ambFreeze');if(fz)fz.disabled=true}
function freezeFrom(src,W,H,f35,manualPitch){const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(src,0,0,W,H);
  setK(W,H,f35);if(manualPitch!=null){st.pitchMan=manualPitch;}st.U=curU();
  const fr=st.frozen={c,dets:[],W,H};st.sel=-1;st.manual=[];st.taps=[];$('#ambEmpty').hidden=true;$('#ambPitchRow').hidden=false;
  $('#ambPitch').value=Math.round(Geo.pitchOf(st.U));$('#ambPitchV').textContent=Math.round(Geo.pitchOf(st.U))+'°';
  recompute();draw(c,W,H);
  msg('Analisando…');loadDet(msg).then(det=>{if(st.frozen!==fr)return;try{fr.dets=det.detectForVideo(c,performance.now()+1).detections||[]}catch(e){}
    recompute();draw(c,W,H);return refinePeople(fr)}).then(()=>{if(st.frozen!==fr)return;recompute();autoLearn();draw(c,W,H);msg(st.res.objs.length?'Toque num objeto para ensinar a medida real':'Nenhum objeto reconhecido: meça por toque')}).catch(()=>{if(st.frozen===fr)msg('IA indisponível: meça por toque')})}
/* esqueleto das pessoas na cena congelada (o modelo de pose já vem no app) */
let poseP=null;
function poseTs(){return st.pr.poseT=Math.max(st.pr.poseT+1,performance.now())}// modo VIDEO exige tempo sempre crescente
function loadPoseAmb(){if(poseP)return poseP;poseP=(async()=>{const m=await import(new URL('mp/vision_bundle.mjs',location.href).href);
  const fs=await m.FilesetResolver.forVisionTasks(new URL('mp/wasm',location.href).href);
  return m.PoseLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:new URL('mp/pose_landmarker_lite.task',location.href).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:4,outputSegmentationMasks:true})})();
  poseP.catch(()=>{poseP=null});return poseP}
async function refinePeople(fr){const ps=fr.dets.filter(d=>d.categories[0].categoryName==='person'&&!d.fix);if(!ps.length&&!st.protoD)return false;
  let pl,r;try{pl=await loadPoseAmb();r=pl.detectForVideo(fr.c,poseTs())}catch(e){return false}let k=0;
  // protocolo numa foto/cena congelada: uma leitura da maior pessoa
  if(st.protoD&&!(st.pr.lock&&st.pr.lock.live&&st.pr.lock.c===fr.c)){let bi=-1,bs=0;(r.landmarks||[]).forEach((lm,i)=>{const ys=lm.map(p=>p.y),z=Math.max(...ys)-Math.min(...ys);if(z>bs){bs=z;bi=i}});
    const b=bi>=0?readBody(r.landmarks[bi],r.segmentationMasks&&r.segmentationMasks[bi],fr.W,fr.H):{hint:'Nenhuma pessoa na foto'};st.pr.hint=b.hint||'';
    if(b.yt){const h=Geo.atDist([b.x,b.yt],[b.xb,b.yb],st.K,st.U,st.protoD).h;st.pr.lock={...b,h,n:1,mad:0,t:performance.now(),U:st.U.slice(),K:{...st.K},D:st.protoD,W:fr.W,H:fr.H,c:fr.c}}}
  (r.segmentationMasks||[]).forEach(m=>{try{m.close()}catch(e){}});
  for(const lm of r.landmarks||[]){const y=i=>lm[i].y*fr.H,x=i=>lm[i].x*fr.W;const feet=[29,30,31,32].filter(i=>lm[i].visibility==null||lm[i].visibility>.3);if(feet.length<2)continue;
    const fy=Math.max(...feet.map(y)),ey=(y(2)+y(5))/2,hy=(y(23)+y(24))/2,hx=(x(23)+x(24))/2;if(fy-ey<20||(fy-hy)/(fy-ey)<.45)continue;// só em pé
    const d=ps.find(d=>{const b=d.boundingBox;return hx>=b.originX&&hx<=b.originX+b.width&&hy>=b.originY&&hy<=b.originY+b.height});
    if(d){d.fix={top:fy-(fy-ey)/0.936,bottom:fy};k++}}
  return k>0}
function unfreeze(){st.frozen=null;$('#ambFreeze').textContent='Congelar';st.pitchMan=null;$('#ambPitchRow').hidden=true}
/* aprendizado automático: quando a escala está bem amarrada (altura digitada ou medida ensinada), cada objeto
   coerente vira uma observação de peso pequeno para o tipo dele neste ambiente. */
function autoLearn(){const R=st.res;if(!R||R.fus.rel>.04)return;let k=0;
  for(const o of R.objs){if(o.via!=='chão'||!o.H||o.outl||o.score<.55||o.cls==='person')continue;Mem.learn(o.cls,'h',o.H,.25);k++}
  if(k){Mem.d.auto=(Mem.d.auto||0)+k;Mem.save();learnPanel()}}

/* ensinar: a medida real vira âncora da escala, atualiza o tipo de objeto e calibra a lente */
function teach(real){const R=st.res,o=R&&R.objs[st.sel];if(!o||!(real>0))return;
  const est=o.H;if(Number.isFinite(est))Mem.d.corr.push({t:Date.now(),cls:o.cls,est,real,err:(est-real)/real});if(Mem.d.corr.length>300)Mem.d.corr.shift();
  Mem.learn(o.cls,'h',real,1);
  if(o.via==='chão'&&o.g.h>0)st.anchors.push({v:real/o.g.h,box:o.box,real,K:{...st.K},U:st.U.slice()});
  calibLens();Mem.save();recompute();learnPanel();if(st.frozen)draw(st.frozen.c,st.frozen.W,st.frozen.H)}
/* com 2+ medidas reais na mesma cena, acha o fator de lente que deixa todas coerentes entre si */
function calibLens(){const A=st.anchors;if(A.length<2)return;let best=1,bv=Infinity;
  for(let k=.7;k<=1.4;k+=.005){const v=A.map(a=>{const K={...a.K,f:a.K.f*k};const g=Geo.box(a.box,K,a.U,a.K.H);return g.chao&&g.h>0?Math.log(a.real/g.h):NaN}).filter(Number.isFinite);
    if(v.length<2)continue;const m=v.reduce((s,x)=>s+x,0)/v.length,va=v.reduce((s,x)=>s+(x-m)**2,0);if(va<bv){bv=va;best=k}}
  const span=Math.max(...A.map(a=>a.box.y+a.box.h))-Math.min(...A.map(a=>a.box.y+a.box.h));if(span<A[0].K.H*.08)return;// precisa de bases em alturas diferentes da imagem
  const d=Mem.d,w=1/(d.fn+1);d.fk=d.fk*(1-w)+d.fk*best*w;d.fn++;st.K.f*=best;A.forEach(a=>{a.K.f*=best;a.v=a.real/Geo.box(a.box,a.K,a.U,a.K.H).h});Mem.save()}

/* EXIF: lente equivalente a 35 mm (tag A405) */
function exif35(buf){try{const v=new DataView(buf);if(v.getUint16(0)!==0xFFD8)return 0;let o=2;
  while(o<v.byteLength-4){const m=v.getUint16(o),l=v.getUint16(o+2);if(m===0xFFE1&&v.getUint32(o+4)===0x45786966){const t=o+10,le=v.getUint16(t)===0x4949;
    const u16=p=>v.getUint16(t+p,le),u32=p=>v.getUint32(t+p,le);const ifd=(p,cb)=>{const n=u16(p);for(let i=0;i<n;i++)cb(p+2+i*12)};
    let ex=0,f=0;ifd(u32(4),e=>{if(u16(e)===0x8769)ex=u32(e+8)});if(ex)ifd(ex,e=>{if(u16(e)===0xA405)f=u16(e+8)});return f}o+=2+l}}catch(e){}return 0}

function tap(ev){if(!st.K)return;const r=cv.getBoundingClientRect(),k=Math.min(r.width/cv.width,r.height/cv.height);// canvas usa object-fit: contain
  const x=(ev.clientX-r.left-(r.width-cv.width*k)/2)/k,y=(ev.clientY-r.top-(r.height-cv.height*k)/2)/k;if(x<0||y<0||x>cv.width||y>cv.height)return;
  if(st.mode==='auto'){const R=st.res;if(!R)return;let best=-1,ba=Infinity;R.objs.forEach((o,i)=>{const b=o.box;if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h&&b.w*b.h<ba){ba=b.w*b.h;best=i}});
    st.sel=best;if(!st.frozen&&best>=0){freezeFromVideo(best);return}panel()}
  else{st.taps.push([x,y]);if(st.taps.length===2){st.manual.push({k:st.mode,taps:st.taps});st.taps=[];panel()}}
  if(st.frozen)draw(st.frozen.c,st.frozen.W,st.frozen.H)}
function freezeFromVideo(sel){if(!vid.videoWidth)return;const keep=st.dets,W=vid.videoWidth,H=vid.videoHeight;
  const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(vid,0,0,W,H);st.U=curU();
  const fr=st.frozen={c,dets:keep.map(d=>({...d})),W,H};st.manual=[];st.taps=[];recompute();st.sel=sel==null?-1:sel;panel();draw(c,W,H);
  refinePeople(fr).then(()=>{if(st.frozen!==fr)return;recompute();draw(c,W,H);autoLearn()});
  $('#ambPitchRow').hidden=true;$('#ambFreeze').textContent='Voltar ao vivo';msg(sel!=null&&sel>=0?'Cena congelada: digite a medida real':'Cena congelada')}

function build(){const sec=$('#ambiente');if(!sec||sec.dataset.ok)return;sec.dataset.ok=1;css();cv=$('#ambCv');cx=cv.getContext('2d');vid=$('#ambV');
  $('#ambGo').onclick=openCam;
  $('#ambFreeze').onclick=()=>{if(st.frozen){unfreeze();$('#ambFreeze').textContent='Congelar';st.sel=-1;st.manual=[];msg('');return}freezeFromVideo(null)};
  $('#ambFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;stop();const buf=await f.arrayBuffer(),f35=exif35(buf);
    const img=new Image();img.onload=()=>{const W=img.naturalWidth,H=img.naturalHeight,k=Math.min(1,1600/Math.max(W,H));
      freezeFromFile(img,Math.round(W*k),Math.round(H*k),f35)};img.onerror=()=>msg('Esta foto não abriu. Use JPG ou PNG.');img.src=URL.createObjectURL(f);e.target.value=''};
  cv.addEventListener('pointerdown',tap);
  sec.querySelectorAll('#ambModes button').forEach(b=>b.onclick=()=>{st.mode=b.dataset.k;st.taps=[];sec.querySelectorAll('#ambModes button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    msg(st.mode==='altura'?'Toque no pé da coisa (no chão) e depois no topo':st.mode==='dist'?'Toque em 2 pontos do chão':'Toque num objeto para ensinar a medida real')});
  $('#ambUndo').onclick=()=>{if(st.taps.length)st.taps=[];else st.manual.pop();panel();if(st.frozen)draw(st.frozen.c,st.frozen.W,st.frozen.H)};
  $('#ambHcIn').oninput=e=>{const v=parseFloat(String(e.target.value).replace(',','.'));st.hcUser=v>20?v/100:NaN;recompute();if(st.frozen)draw(st.frozen.c,st.frozen.W,st.frozen.H)};
  $('#ambPitch').oninput=e=>{st.pitchMan=+e.target.value;$('#ambPitchV').textContent=e.target.value+'°';st.U=curU();recompute();if(st.frozen)draw(st.frozen.c,st.frozen.W,st.frozen.H)};
  $('#ambTb').onclick=e=>{const tr=e.target.closest('tr[data-i]');if(!tr)return;st.sel=+tr.dataset.i;if(!st.frozen&&st.running){freezeFromVideo(st.sel);return}panel();if(st.frozen)draw(st.frozen.c,st.frozen.W,st.frozen.H)};
  $('#ambTeachGo').onclick=()=>{const v=parseFloat(String($('#ambTeachIn').value).replace(',','.'));if(!(v>0))return;teach(v>10?v/100:v);$('#ambTeachIn').value='';msg('Aprendido. A escala da cena foi recalculada.')};
  $('#ambNova').onclick=()=>{st.anchors=[];st.smooth=null;recompute();msg('Nova cena: medidas ensinadas desta cena foram soltas (o aprendizado fica)')};
  $('#ambReset').onclick=()=>{if(!confirmReset())return;Mem.d={fk:1,fn:0,cls:{},corr:[],auto:0,cal:[]};Mem.save();learnPanel();recompute()};
  sec.querySelectorAll('#ambProtoD button').forEach(b=>b.onclick=()=>{st.protoD=+b.dataset.d;st.pr.buf=[];st.pr.lock=null;st.pr.last=null;
    sec.querySelectorAll('#ambProtoD button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#ambProtoHow').hidden=!st.protoD;
    if(st.protoD)loadPoseAmb().catch(()=>{});if(st.frozen){const fr=st.frozen;refinePeople(fr).then(()=>{if(st.frozen!==fr)return;recompute();draw(fr.c,fr.W,fr.H)})}else recompute();protoPanel();
    msg(st.protoD?'Marca de '+st.protoD+' m: calcanhares na linha amarela, de frente, braços ao lado do corpo':'')});
  $('#ambProtoCalGo').onclick=()=>{const v=parseFloat(String($('#ambProtoReal').value||$('#ambProtoReal').placeholder).replace(',','.'));if(!(v>0))return;
    if(protoCalibrate(v>10?v/100:v)){$('#ambProtoReal').value='';recompute();learnPanel();protoPanel();if(st.frozen)draw(st.frozen.c,st.frozen.W,st.frozen.H);msg('Lente calibrada. As próximas medidas já saem corrigidas.')}else msg('Espere a medida travar (fique parado na marca) antes de calibrar')};
  $('#ambProtoSave').onclick=()=>{const L=st.pr.lock,a=appAth();if(!L||!a)return;const cm=+(L.h*100).toFixed(1),[lo,hi]=root.KN.PLIM.alt;
    if(!(cm>=lo&&cm<=hi)){msg('Altura fora do possível para uma pessoa: confira a distância da marca');return}
    root.KN.addResult('medidas','altura '+String(cm).replace('.',',')+' cm (câmera a '+st.protoD+' m)',{altura_cm:cm,distancia_m:st.protoD,metodo:'protocolo de distância'});root.KN.ambSaved(cm);msg('Estatura salva: '+m2(L.h))};
  learnPanel()}
let resetArm=0;function confirmReset(){const b=$('#ambReset');if(Date.now()-resetArm<4000){b.textContent='Apagar aprendizado';return true}resetArm=Date.now();b.textContent='Toque de novo para apagar';setTimeout(()=>b.textContent='Apagar aprendizado',4000);return false}
function freezeFromFile(img,W,H,f35){freezeFrom(img,W,H,f35,st.pitchMan??0);$('#ambFreeze').textContent='Congelar';$('#ambFreeze').disabled=true}

function onRoute(){if(location.hash==='#ambiente'){build()}else stop()}
addEventListener('hashchange',onRoute);addEventListener('kinetra:atleta',()=>{if(cv)protoPanel()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',onRoute);else onRoute();
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})(typeof window!=='undefined'?window:globalThis);
