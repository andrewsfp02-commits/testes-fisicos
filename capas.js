/* Kinetra · capas dos testes (versão 41)
   Só visual, por cima das telas que já existem no index.html:
   - a capa de cada teste: a cor, o atleta em movimento, o último resultado e a próxima meta;
   - o que precisa aparecer na câmera, desenhado antes de ela abrir;
   - a pista do vai e vem, com o atleta correndo no ritmo dos bipes (CAPA.pista, chamada pelo relógio do teste);
   - as barras dos saltos da série (CAPA.trio) e o número que salta quando muda.
   Sem este arquivo as telas funcionam do mesmo jeito, só que sem os desenhos. */
(function(root){'use strict';
const doc=root.document;if(!doc)return;
const $=(s,r=doc)=>r.querySelector(s),$$=(s,r=doc)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HEX={salto:'#ff7a3d',chao:'#ffc53d',sprint:'#4da3ff',vv:'#2fd6a0',med:'#b39bff'},PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6v14.8L19 12z"/></svg>';
const calmo=()=>!!root.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAPAS={
  salto:{cor:'salto',fig:'salto',tit:'3 saltos',diz:'Mede a potência das pernas: quanto a mão sobe além do alcance em pé.'},
  chao:{cor:'chao',fig:'chao',tit:'3 saltos',diz:'Mede quanto os pés sobem do chão. O celular fica no chão e filma só as pernas.'},
  sprint:{cor:'sprint',fig:'sprint',tit:'1 tiro',diz:'Mede a velocidade. O relógio para quando o corpo cruza a linha.'},
  intermitente:{cor:'vv',fig:'vaivem',tit:'Até o limite',diz:'Mede o fôlego: corra com os bipes até não chegar a tempo.'},
  cooper:{cor:'vv',fig:'rua',tit:'12 minutos',diz:'Mede o fôlego: corra o mais longe que conseguir. O GPS mede a distância.'},
  medidas:{cor:'med',fig:'medidas',tit:'1 foto',diz:'Mede altura, envergadura e alcance em pé.'}};
const umaPerna=()=>{const b=$('#cTipo [aria-pressed=true]');return!!b&&b.dataset.v!=='bi'};

/* ---------- capa ---------- */
/* a cena ocupa a direita; o chão atravessa a capa inteira */
const aoLado=(C,q=.41)=>({...C,des(g,w,h,t,o){const x=w*(w>560?.5:w<330?q+.06:q);root.FIG.chao(g,w,h-(o.pe??18));g.save();g.translate(x,0);C.des(g,w-x,h,t,o);g.restore()}});
function ultimo(k){const R=root.RES,a=root.KN&&KN.curA();if(!a||!R||!R.ler)return null;const L=KN.S().results;
  for(let i=L.length-1;i>=0;i--){if(L[i].aid!==a.id)continue;const o=R.ler(L[i],a);if(o.rota===k&&o.t!=='solto'&&(o.t!=='med'||o.h||o.e||o.al)&&(k!=='chao'||(o.t==='uni')===umaPerna()))return o}return null}
function texto(k){const C=CAPAS[k],B=$('#'+k+' .capa .cx');if(!B)return;const o=ultimo(k),R=root.RES;
  if(!o||!R.curto){const t=k==='chao'&&umaPerna()?['Uma perna','3 saltos com cada perna. O app compara as duas.']:[C.tit,C.diz];B.innerHTML=`<strong class="p">${t[0]}</strong><span>${t[1]}</span>`;return}
  const med=o.t==='med',[n,un]=med?[String(Math.round(o.h||o.e||o.al)),'cm']:R.curto(o),alvo=med?'':R.alvo(o),nivel=med?o.h&&o.e?`Envergadura ${Math.round(o.e)} cm`:o.h?'Altura':o.e?'Envergadura':'Alcance em pé':o.nivel,quem=root.TREINO&&TREINO.papel()==='personal'?esc(String(o.a.nome).trim().split(/\s+/)[0]):'Último';
  B.innerHTML=`<a href="#resultado/${encodeURIComponent(o.r.id)}"><small>${quem}${o.dia?', '+o.dia:''}</small><strong${n.length>5?' class="q"':''}>${esc(n)}<i>${esc(un)}</i></strong>${nivel?`<b>${esc(nivel.replace(' (acima da média)',''))}</b>`:''}</a>${alvo?`<em>Meta: ${esc(alvo)}</em>`:med&&o.al&&(o.h||o.e)?`<em>Alcance em pé ${(o.al/100).toFixed(2).replace('.',',')} m</em>`:''}`}
function capas(){for(const k in CAPAS){const s=doc.getElementById(k);if(!s||$('.capa',s))continue;const C=CAPAS[k],d=doc.createElement('div');d.className='capa';
    s.style.setProperty('--c',`var(--c-${C.cor})`);s.style.setProperty('--g',`var(--g-${C.cor})`);
    d.innerHTML=`<canvas aria-hidden="true"></canvas><div class="cx"></div><button type="button">${k==='chao'?'Passo a passo':PLAY+'Como fazer'}</button>`;
    $('button',d).onclick=()=>{if(k==='chao'){const p=$('#cSteps');if(p)p.closest('.card').previousElementSibling.scrollIntoView({behavior:calmo()?'auto':'smooth',block:'start'})}else if(root.Assistente&&Assistente.como)Assistente.como(k)};
    s.insertBefore(d,s.firstChild);texto(k)}}
// câmera aberta ou vídeo em análise: a capa fica parada para o celular usar toda a força na medida
const medindo=()=>{if(root.CORRIDA&&CORRIDA.correndo&&CORRIDA.correndo())return true;/* a corrida cobre a tela: 12 min de capa animada só gastariam bateria */const e=$('section.on .cam .empty');return!!e&&e.hidden};
function cenas(){const F=root.FIG;if(!F)return;const k=KN.tela(),C=CAPAS[k];if(!C)return;const c=$('#'+k+' .capa canvas'),o=ultimo(k),v=o&&(o.t==='sa'||o.t==='cmj')?o.x:0,op={c:HEX[C.cor],pe:15,topo:18,rot:false,v,para:medindo,perna:k==='chao'&&umaPerna()};
  if(c._v)c._v.muda(op);else c._v=F.vivo(c,aoLado(F.CENA[C.fig],k==='medidas'?.48:.41),op)}

/* o cartaz tocado na tela inicial cresce até virar a capa do teste */
let de=null;doc.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('a.tt');de=t?{k:(t.getAttribute('href')||'').slice(1),r:t.getBoundingClientRect(),t:performance.now()}:de},true);
function cresce(k){const s=doc.getElementById(k),c=s&&$('.capa',s),d=de;de=null;for(const x of $$('main>section'))if(x!==s)x.style.animation='';
  if(!d||!c||d.k!==k||performance.now()-d.t>900||calmo()||!c.animate)return;s.style.animation='none';const b=c.getBoundingClientRect(),a=d.r,ez='cubic-bezier(.2,.85,.25,1)';if(!b.width||!a.width)return;
  c.animate([{transform:`translate(${a.left-b.left}px,${a.top-b.top}px) scale(${a.width/b.width},${a.height/b.height})`},{transform:'none'}],{duration:430,easing:ez});
  for(const x of[$('.cx',c),$('button',c)])x.animate([{opacity:0},{opacity:0,offset:.45},{opacity:1}],{duration:520});
  [...s.children].forEach((x,i)=>{if(x!==c)x.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:420,delay:110+Math.min(i,5)*40,easing:ez,fill:'backwards'})})}

/* ---------- o que precisa aparecer na câmera ---------- */
const CLARO={cor:'#ededed',longe:'#8a8a8a',pano:'#3d3d3d',pano2:'#2c2c2c'},FRACO='#b5b5b5';
const legenda=(g,s,x,y,al='center',cor=FRACO)=>{g.font='600 13px Archivo,system-ui,sans-serif';g.textAlign=al;g.textBaseline='alphabetic';g.fillStyle=cor;g.fillText(s,x,y)};
const piso=(g,w,y)=>{g.fillStyle='#5a5a5a';g.fillRect(34,y,w-68,2)};
const OLHO={
  // de frente, corpo inteiro e espaço acima da mão; "Pronto" aparece quando o app reconhece a posição
  salto:{dur:4.6,fim:4.6,des(g,w,h,t,o){const F=root.FIG,y0=h-14,S=(y0-20)/1.36,x=w/2,u=t>4.1?1-F.entra(t,4.1,.4):F.entra(t,.2,.8),z=t>=4.6?1:u,v=t>=4.6?1:F.entra(t,1.35,.3)*(1-F.entra(t,4.1,.3));piso(g,w,y0);
    F.frente(g,F.mapa(S,x,y0),0,0,10,{cor:CLARO.cor,pano:CLARO.pano,pontos:v>.5?o.c:'#6d6d6d',ab2:F.mix(10,176,z)});
    if(v>0){g.globalAlpha=v;const yt=y0-1.27*S;g.setLineDash([4,4]);g.strokeStyle=o.c;g.lineWidth=1.5;g.beginPath();g.moveTo(x-S*.42,yt);g.lineTo(x+S*.42,yt);g.stroke();g.setLineDash([]);g.fillStyle=o.c;g.beginPath();g.roundRect?g.roundRect(x+S*.42+8,yt-13,64,26,13):g.rect(x+S*.42+8,yt-13,64,26);g.fill();legenda(g,'Pronto',x+S*.42+40,yt+4.5,'center','#0a0a0a');g.globalAlpha=1}}},
  // o celular deitado vê só as pernas: os pés inteiros precisam caber
  chao:{dur:3.4,fim:3.4,des(g,w,h,t,o){const F=root.FIG,y0=h-26,S=h*1.62,x=w/2,q=F.lim((t-.7)/.62,0,1),alt=.13*4*q*(1-q);g.save();g.beginPath();g.rect(0,26,w,h);g.clip();F.frente(g,F.mapa(S,x,y0),0,alt,4,{cor:CLARO.cor,pano:CLARO.pano});g.restore();piso(g,w,y0);
    g.strokeStyle=o.c;g.lineWidth=2;g.setLineDash([5,4]);g.beginPath();g.moveTo(x-S*.17,y0-alt*S);g.lineTo(x+S*.17,y0-alt*S);g.stroke();g.setLineDash([]);if(q>.05&&q<.95||q>=1)F.cota(g,x+S*.23,y0-1,x+S*.23,y0-(q>=1?.13:alt)*S,o.c,2,5)}},
  // a linha fica onde o atleta cruza
  sprint:{dur:3.2,fim:3.2,des(g,w,h,t,o){const F=root.FIG,y0=h-18,S=(y0-26)/1.03,xl=w*.56,V=(w+S)/1.5,X=u=>-S*.4+V*u,tc=(xl-S*.13+S*.4)/V,z=Math.min(t,tc),fa=X(z)/(S*2.35);piso(g,w,y0);const b=t>tc?1-F.lim((t-tc)/.45,0,1):0;
    g.fillStyle='#e0115f';g.fillRect(xl-2,14,4,y0-14);if(b>0){g.globalAlpha=b*.5;g.fillRect(xl-12,14,24,y0-14);g.globalAlpha=1}
    for(let i=4;i>0;i--){const u=z-i*.11;if(u>0)F.atleta(g,F.mapa(S,X(u),y0),F.corre(X(u)/(S*2.35),11),0,.02,{cor:F.tinta('#0b0b0b','#ffffff',.07+.05*(5-i))})}F.atleta(g,F.mapa(S,X(z),y0),F.corre(fa,11),0,.02,{...CLARO,pontos:'#0a0a0a'})}},
  // a referência ao lado do corpo, encostada na parede; toca-se nas duas pontas
  medidas:{dur:4.4,fim:4.4,des(g,w,h,t,o){const F=root.FIG,y0=h-18,S=(y0-18)/1.03,x=w*.54,xb=x-S*.72,R=S*.56,u=t>=4.4?1:F.entra(t,1.9,.7);piso(g,w,y0);F.frente(g,F.mapa(S,x,y0),0,0,F.mix(8,90,u),{cor:CLARO.cor,pano:CLARO.pano,pontos:'#0a0a0a'});
    g.fillStyle=o.c;g.fillRect(xb-3,y0-R,6,R);legenda(g,'1 m',xb-12,y0-R/2+5,'right',o.c);[[0,.3],[R,1]].forEach(([d,a])=>{const q=(t-a)/.7;if(q>0&&q<1){g.globalAlpha=1-q;g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.arc(xb,y0-d,6+q*16,0,7);g.stroke();g.globalAlpha=1}if(q>.15||t>=4.4){g.fillStyle='#fff';g.beginPath();g.arc(xb,y0-d,5,0,7);g.fill()}});
    if(u>.6){g.globalAlpha=(u-.6)/.4;F.cota(g,x-S*.505,y0-S*.93,x+S*.505,y0-S*.93,o.c,2,5);g.globalAlpha=1}}}};
function guias(){const F=root.FIG;if(!F)return;for(const[id,k]of[['jEmpty','salto'],['cEmpty','chao'],['sEmpty','sprint'],['mEmpty','medidas']]){const e=doc.getElementById(id),b=e&&e.closest('.cam');if(!b||$('.mont',b))continue;const c=doc.createElement('canvas');c.className='mont';c.setAttribute('aria-hidden','true');b.classList.add('cm');b.insertBefore(c,e);F.vivo(c,OLHO[k],{c:HEX[k==='medidas'?'med':k]})}}

/* ---------- pista do vai e vem ---------- */
let pt=null;function pistaCria(){const b=$('.beep .bar');if(!b||!root.FIG||calmo())return;const c=doc.createElement('canvas');c.className='pista';c.setAttribute('aria-hidden','true');b.parentNode.insertBefore(c,b);b.parentNode.classList.add('cp');pt={c,g:c.getContext('2d'),h:[]};if(root.ResizeObserver)new ResizeObserver(()=>pista()).observe(c)}
/* p = parte do trecho já corrida (0 a 1); ida = da linha de saída para a outra; modo = corre, descansa (trote de 2×5 m do Yo-Yo) ou parado */
function pista(p=pt?pt.p:0,ida=pt?pt.ida:true,modo=pt?pt.modo:'parado',yo=pt?pt.yo:false){if(!pt)return;Object.assign(pt,{p:p||0,ida:ida!==false,modo:modo||'parado',yo:!!yo});const F=root.FIG,c=pt.c,g=pt.g,w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const d=Math.min(root.devicePixelRatio||1,2.5);if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
  g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);const y0=h-10,S=(y0-6)/1.04,xr=12,xa=pt.yo?xr+(w-24)*.2:xr+S*.16,xb=w-12-S*.16,cone=(x,cor,k=1)=>{g.fillStyle=cor;g.beginPath();g.moveTo(x-S*.1*k,y0);g.lineTo(x-S*.02,y0-S*.3*k);g.lineTo(x+S*.02,y0-S*.3*k);g.lineTo(x+S*.1*k,y0);g.fill()};
  g.fillStyle='#6a6a6a';g.fillRect(0,y0,w,2);cone(xa-S*.16,HEX.vv);cone(xb+S*.16,HEX.vv);if(pt.yo)cone(xr,'#8a8a8a',.7);
  const q=F.lim(pt.p,0,1),corre=pt.modo==='corre',des=pt.modo==='descansa',A=xa+S*.12,B=xb-S*.12;let x=A,dir=1,passo=0;
  if(corre){x=pt.ida?F.mix(A,B,q):F.mix(B,A,q);dir=pt.ida?1:-1;passo=8.6*q}else if(des){const r=q<.5?q*2:2-q*2;x=F.mix(A,xr+S*.16,r);dir=q<.5?-1:1;passo=4*r}
  const boneco=(xx,ps,e)=>{const amp=des?.4:F.lim(q*(1-q)*14,.16,1);g.save();g.translate(xx,0);g.scale(dir,1);F.atleta(g,F.mapa(S,0,y0),corre||des?F.corre(ps+.1,8*amp,amp):F.POSE.pe,0,0,e);g.restore()};
  if(corre)for(let i=3;i>0;i--){const k=q-i*.03;if(k>0)boneco(pt.ida?F.mix(A,B,k):F.mix(B,A,k),8.6*k,{cor:F.tinta('#0c0c0c',HEX.vv,.1+.09*(4-i))})}
  boneco(x,passo,{cor:'#f5f5f5',longe:'#9a9a9a',pano:'#444',pano2:'#333'})}

/* ---------- barras dos saltos da série ---------- */
/* L = [{v: altura, t: texto, fora: não entra na média}]; os que faltam aparecem vazios até completar 3 */
function trio(L,un='cm'){const n=Math.max(3,L.length),mx=Math.max(...L.map(x=>x.v>0?x.v:0),1),A=Array.from({length:n},(_,i)=>L[i]);
  return`<div class="trio" role="img" aria-label="Saltos da série: ${A.map((x,i)=>`${i+1}º ${x&&x.v>0?x.t+' '+un:'falta'}`).join(', ')}">${A.map((x,i)=>x&&x.v>0?`<div class="${x.fora?'fo':''}${i===L.length-1?' nv':''}"><b>${esc(x.t)}</b><i style="--h:${(x.v/mx).toFixed(3)}"></i><span>${i+1}º</span></div>`:`<div class="vz"><b></b><i></i><span>${i+1}º</span></div>`).join('')}</div>`}

/* ---------- número grande: apagado enquanto não há medida e com um salto quando muda ---------- */
function numeros(){const olha=el=>{const n=el.firstChild,tx=(n&&n.nodeType===3?n.nodeValue:el.textContent).trim(),v=!tx||/^[—–…]/.test(tx);el.classList.toggle('vz',v);if(!v&&el._t!==undefined&&el._t!==tx&&el.animate&&!calmo())el.animate([{transform:'scale(.88)',opacity:.3},{transform:'scale(1.035)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:360,easing:'ease-out'});el._t=tx;if(el.id==='iLvl')el.dataset.i={ir1:'5.1',ir2:'11.1'}[($('#iProto')||{}).value]||'1.1'};
  for(const el of $$('.res>.big,#iLvl')){olha(el);new MutationObserver(()=>olha(el)).observe(el,{childList:true,characterData:true,subtree:true})}}

const CSS=`
/* capa do teste */
.capa{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:12px;min-height:214px;padding:16px 16px 28px;border-radius:26px;background:var(--c);color:#0a0a0a;transform-origin:0 0;z-index:1;box-shadow:0 10px 26px color-mix(in srgb,var(--c) 26%,transparent)}
.capa canvas{position:absolute;inset:0;width:100%;height:100%}
.capa .cx{position:relative;width:46%;max-width:300px;display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.capa .cx a{display:flex;flex-direction:column;align-items:flex-start;color:inherit;text-decoration:none}
.capa small{font-size:13.5px;font-weight:600;line-height:1.3}
.capa strong{font:800 clamp(46px,14.6vw,64px)/.92 var(--fd);font-stretch:75%;letter-spacing:-.015em;font-variant-numeric:tabular-nums;white-space:nowrap}
.capa strong.q{font-size:clamp(34px,10.4vw,46px);line-height:1.05}
.capa strong i{margin-left:5px;font:700 16px/1 var(--ff);font-stretch:100%;letter-spacing:0}
.capa strong.p{font-size:clamp(31px,9.2vw,42px);line-height:.95;text-transform:uppercase;white-space:normal}
.capa a b{font-size:17px;line-height:1.25;font-weight:700;white-space:nowrap}
.capa .cx>span{font-size:14.5px;line-height:1.36;font-weight:500}
.capa em{font-style:normal;font-weight:700;font-size:13.5px;line-height:1.2;padding:6px 11px;border-radius:999px;background:#0a0a0a;color:#fff;white-space:nowrap}
.capa button{position:relative;min-height:46px;padding:0 16px 0 13px;border-radius:999px;border:0;background:#fff;color:#0a0a0a;font-size:15px;box-shadow:0 2px 8px #0000001f}
.capa button svg{width:17px;height:17px;fill:currentColor}
.capa+.step{margin-top:22px}
/* a cor do teste nos passos, na escolha marcada e no botão principal */
section:has(>.capa) .step i{background:var(--c);color:#0a0a0a}
section:has(>.capa) button.go:not(:disabled),section:has(>.capa) :is(#jFileBtn,#cFileBtn){background:var(--c);border-color:var(--c);color:#0a0a0a}
section:has(>.capa) .beep button.go:not(:disabled){background:#fff;border-color:#fff}
section:has(>.capa) .res>.lbl:first-child::before{background:var(--g)}
section:has(>.capa) .pe.done .peh>i{background:var(--c);color:#0a0a0a}
/* câmera fechada: o que deve aparecer nela */
.cam .mont{display:none}
.cam.cm:has(.empty:not([hidden])) .mont{display:block;position:absolute;left:0;right:0;top:20px;width:100%;height:196px;max-height:none;object-fit:fill}
.cam.cm .empty{justify-content:flex-start;min-height:0;padding:232px 30px 40px}.cam.cm .empty::before{display:none}
/* pista */
.beep .pista{display:block;width:100%;height:78px;margin:10px 0 12px}.beep.cp .bar{display:none}
/* barras da série */
.trio{display:flex;align-items:flex-end;gap:10px;height:132px;margin:14px 0 6px}
.trio>div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}
.trio b{font:800 23px/1 var(--fd);font-stretch:80%;font-variant-numeric:tabular-nums;margin-bottom:5px}
.trio i{display:block;width:100%;max-width:92px;height:calc(var(--h,.5)*76px);border-radius:8px 8px 0 0;background:var(--c,var(--acc));transform-origin:bottom}
.trio span{font-size:13px;font-weight:600;color:var(--mut);margin-top:6px}
.trio .fo b{color:var(--mut)}.trio .fo i{background:var(--line2)}
.trio .vz i{height:52px;background:transparent;border:1.5px dashed var(--line2);border-bottom:0}
.trio .nv i{animation:cresce .5s cubic-bezier(.2,.9,.3,1.1)}@keyframes cresce{from{transform:scaleY(.05)}to{transform:none}}
.res>.big{transform-origin:left center}.res>.big.vz{color:var(--line2)}.beep .big.vz{position:relative;color:transparent}.beep .big.vz::after{content:attr(data-i);position:absolute;inset:0;color:#484848}
@media(max-width:340px){.capa em{font-size:12px;padding:5px 9px}}
@media(min-width:620px){.capa{min-height:250px;padding:22px 24px 32px}}
@media(prefers-reduced-motion:reduce){.trio .nv i{animation:none}}
`;
function tudo(){for(const k in CAPAS)texto(k);cenas()}
doc.addEventListener('DOMContentLoaded',()=>{if(!root.KN)return;const s=doc.createElement('style');s.textContent=CSS;doc.head.appendChild(s);capas();guias();pistaCria();numeros();cenas();
  root.addEventListener('hashchange',()=>{const k=KN.tela();cresce(k);if(CAPAS[k]){texto(k);cenas();if(k==='intermitente')pista()}});
  for(const e of['kinetra:resultado','kinetra:atleta'])root.addEventListener(e,tudo);
  const pr=$('#iProto');if(pr)pr.addEventListener('change',()=>{const l=$('#iLvl');if(l)l.dataset.i={ir1:'5.1',ir2:'11.1'}[pr.value]||'1.1'});
  const t=$('#cTipo');if(t)t.addEventListener('click',()=>setTimeout(()=>{texto('chao');cenas()}))});
root.CAPA={trio,pista};
})(window);
