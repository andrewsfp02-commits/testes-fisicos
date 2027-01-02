/* Kinetra · Salto no chão
   O celular fica no chão, encostado na parede, e filma os pés do atleta de 1 a 2,5 m.
   A câmera funciona como um tapete de contato: a faixa logo acima da linha do chão mostra o tênis
   enquanto há contato e mostra o fundo durante o voo. Tempo de voo = do último quadro com contato
   até o primeiro contato de volta, com precisão abaixo de 1 quadro pela parábola da sola no ar.
   Altura = g·t²/8 (mesma conta dos tapetes de contato e do My Jump).
   Sem MediaPipe: só contas em tons de cinza, então roda em 240 q/s.
   Passo 1 (scan): quadros pequenos do vídeo todo -> trechos com movimento entre paradas e a faixa dos pés.
   Passo 2 (measure): recortes na resolução de trabalho em volta dos pés -> decolagem e pouso exatos. */
(function(root){
'use strict';
const G=9.80665;
const med=a=>{const b=Float64Array.from(a).sort();const n=b.length;return n?(n&1?b[n>>1]:(b[n/2-1]+b[n/2])/2):NaN};
const pct=(a,q)=>{const b=Float64Array.from(a).sort();return b.length?b[Math.min(b.length-1,Math.max(0,Math.round(q*(b.length-1))))]:NaN};

// reduz por um fator inteiro (média), de cinza w×h para (w/f)×(h/f)
function down(src,w,h,f,dst){const cw=Math.floor(w/f),ch=Math.floor(h/f),o=dst||new Uint8Array(cw*ch),ff=f*f;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){let s=0;for(let j=0;j<f;j++){let p=(y*f+j)*w+x*f;for(let i=0;i<f;i++)s+=src[p++]}o[y*cw+x]=s/ff+.5|0}
  return o}
// RGBA (ImageData) -> cinza
function gray(rgba,n,dst){const o=dst||new Uint8Array(n);for(let i=0,p=0;i<n;i++,p+=4)o[i]=(rgba[p]*77+rgba[p+1]*150+rgba[p+2]*29)>>8;return o}

/* ---------- brilho da câmera (versão 51) ----------
   No primeiro vídeo real (02/01/2027) a exposição automática clareou e escureceu a imagem inteira em 5 a 10 níveis durante o voo, e o app
   tomou isso por sombra no chão. Em cada linha da imagem pequena, a mediana da diferença para a referência é a mudança de brilho (os pés
   ocupam menos da metade da linha). Mudança abaixo de 3 níveis fica como está. */
function rowOff(c,R,cw,ch,out){const o=out||new Float32Array(ch),h=new Int32Array(511),half=cw*3/2;// mediana de 3 linhas vizinhas
  let mx=0;for(let y=0;y<ch;y++){h.fill(0);const a=Math.max(0,Math.min(ch-3,y-1));for(let p=a*cw;p<(a+3)*cw;p++){const d=Math.round(c[p]-R[p]);h[d+255]++}
    let s=0,k=0;while(s+h[k]<half)s+=h[k++];o[y]=k-255;if(Math.abs(o[y])>mx)mx=Math.abs(o[y])}
  if(mx<3)o.fill(0);return o}
// tira do recorte (resolução de trabalho, começa na linha Y0) a mudança de brilho achada no passo 1 para o quadro i do trecho e
function level(c,cw,ch,Y0,f,e,i){const o=e.lv&&e.lv.get(i-(e.lv0||0));if(!o)return c;
  for(let y=0;y<ch;y++){const u=(Y0+y+.5)/f-.5,a=Math.max(0,Math.min(o.length-1,Math.floor(u))),b=Math.min(o.length-1,a+1),d=o[a]+(o[b]-o[a])*Math.max(0,Math.min(1,u-a));
    if(d)for(let p=y*cw,q=p+cw;p<q;p++){const v=c[p]-d;c[p]=v<0?0:v>255?255:v+.5|0}}
  return c}

/* ---------- passo 1 ----------
   C: quadros pequenos (Uint8Array cw×ch, quadro inteiro), ts: tempo de cada quadro em segundos.
   Devolve {fps, still[], eps:[{i0,i1,r0,r1,yc,x0,x1,ok}]} em coordenadas dos quadros pequenos.
   Trecho (episódio) = movimento entre duas paradas. Referência parada (Rs) = média da parada antes.
   Pés: a linha mais baixa que muda em relação a Rs durante o trecho (no voo o tênis some de lá). */
function scan(C,ts,cw,ch,o={}){
  const n=C.length;if(n<10)return{eps:[]};
  const dts=[];for(let i=1;i<n;i++)dts.push(ts[i]-ts[i-1]);const dt=med(dts),fps=1/dt;
  const r0=Math.floor(ch*(o.top??.3)),N=(ch-r0)*cw,lag=Math.max(1,Math.round(.05*fps));
  // movimento em 50 ms (independe dos q/s): fração de pixels que mudaram
  const mo=new Float32Array(n),TM=o.tMove??12;
  for(let i=lag;i<n;i++){const a=C[i],b=C[i-lag];let c=0;for(let p=r0*cw;p<cw*ch;p++){const d=a[p]-b[p];if(d>TM||d<-TM)c++}mo[i]=c/N}
  for(let i=0;i<lag&&i<n;i++)mo[i]=mo[Math.min(n-1,lag)];
  const base=Math.max(pct(mo,.2),1e-4),thr=Math.max(o.still??.003,base*3);
  const still=new Uint8Array(n);for(let i=0;i<n;i++)still[i]=mo[i]<thr?1:0;
  // paradas de pelo menos 0,3 s
  let runs=[];for(let i=0;i<n;){if(!still[i]){i++;continue}let j=i;while(j<n&&still[j])j++;if(ts[j-1]-ts[i]>=.3-1e-9)runs.push([i,j-1]);i=j}
  // parada curta (<0,8 s) bem diferente das duas vizinhas não é o atleta em pé: é o meio do voo (pés no alto ou fora da imagem)
  // ou o fundo do agachamento. Vira parte do movimento. (Entre saltos, pés deslocados no pouso mudam ~1,5% da imagem.)
  if(runs.length>2){const NP=cw*ch,MR=runs.map(([a,b])=>{const R=new Float32Array(NP);for(let i=a;i<=b;i++){const c=C[i];for(let p=r0*cw;p<NP;p++)R[p]+=c[p]}for(let p=r0*cw;p<NP;p++)R[p]/=b-a+1;return R});
    const df=(A,B)=>{let c=0;for(let p=r0*cw;p<NP;p++){const d=A[p]-B[p];if(d>14||d<-14)c++}return c/N};
    runs=runs.filter(([a,b],k)=>!(k>0&&k<runs.length-1&&ts[b]-ts[a]<.8&&df(MR[k],MR[k-1])>(o.stillDiff??.025)&&df(MR[k],MR[k+1])>(o.stillDiff??.025)))}
  const eps=[];
  // trecho de salto tem agachamento, voo e pouso (>0,2 s); trechos menores são só um tremor entre duas paradas
  for(let k=0;k<runs.length;k++){const a=runs[k],b=runs[k+1];const i0=a[1]+1,i1=b?b[0]-1:n-1;if(i1-i0<3||ts[i1]-ts[i0]<.2)continue;
    // o movimento "de verdade" começa quando passa bem do limiar (a parada termina um pouco antes do agachamento)
    const r0s=Math.max(a[0],a[1]-Math.round(.5*fps));eps.push({i0,i1,s0:r0s,s1:a[1],n0:b?b[0]:null,n1:b?Math.min(b[1],b[0]+Math.round(.5*fps)):null})}
  // trecho antes da primeira parada: sem referência anterior, usa a parada seguinte
  if(runs.length&&runs[0][0]>Math.round(.4*fps)){const b=runs[0];eps.unshift({i0:0,i1:b[0]-1,s0:null,s1:null,n0:b[0],n1:Math.min(b[1],b[0]+Math.round(.5*fps))})}
  const TC=o.tChange??14,out=[],off=new Float32Array(ch);
  for(const e of eps){
    const ref=e.s0!=null?[e.s0,e.s1]:[e.n0,e.n1];const Rs=new Float32Array(cw*ch);let m=0;
    for(let i=ref[0];i<=ref[1];i++){const c=C[i];for(let p=0;p<Rs.length;p++)Rs[p]+=c[p];m++}for(let p=0;p<Rs.length;p++)Rs[p]/=m;
    const lv=new Map();for(let i=Math.min(ref[0],e.i0);i<=Math.max(ref[1],e.i1,e.n1??0);i++){rowOff(C[i],Rs,cw,ch,off);if(off.some(v=>v))lv.set(i,Float32Array.from(off))}e.lv=lv;
    const Z=new Float32Array(ch),low=new Int16Array(e.i1-e.i0+1).fill(-1),cols=[];
    for(let i=e.i0;i<=e.i1;i++){const c=C[i],lo=lv.get(i)||Z;let ly=-1,cs=null;
      for(let y=ch-1;y>=r0&&ly<0;y--){let run=0,best=0,xa=-1,xb=-1,sx=-1;
        for(let x=0;x<cw;x++){const d=c[y*cw+x]-Rs[y*cw+x]-lo[y];if(d>TC||d<-TC){if(run===0)sx=x;run++;if(run>best){best=run;xa=sx;xb=x}}else run=0}
        if(best>=2){ly=y;cs=[xa,xb]}}
      low[i-e.i0]=ly;cols.push(cs)}
    // linha mais baixa que muda por pelo menos 2 quadros (e 8 ms)
    const cnt=new Map();for(const v of low)if(v>=0)cnt.set(v,(cnt.get(v)||0)+1);
    const need=Math.max(2,Math.round(.008*fps));let yc=-1;for(const [v,c] of cnt)if(c>=need&&v>yc)yc=v;
    if(yc<0){out.push({...e,ok:false,why:'sem mudança perto do chão'});continue}
    // com o celular no chão, os pés ficam perto do horizonte, nunca na borda de baixo da imagem: mudança que desce até lá é
    // sombra ou reflexo no chão perto do celular (luz atrás do atleta)
    if(yc>=ch-2){out.push({...e,ok:false,yc,why:'sombra ou reflexo no chão perto do celular'});continue}
    // quadros em que a mudança chega até a linha dos pés e as colunas que mudaram nessas linhas
    let x0=cw,x1=-1,f0=-1,f1=-1;
    for(let k=0;k<low.length;k++)if(low[k]>=yc-1){const i=e.i0+k;if(f0<0)f0=i;f1=i;const c=C[i],lo=lv.get(i)||Z;
      for(let y=Math.max(r0,yc-3);y<=Math.min(ch-1,yc);y++)for(let x=0;x<cw;x++){const d=c[y*cw+x]-Rs[y*cw+x]-lo[y];if(d>TC||d<-TC){if(x<x0)x0=x;if(x>x1)x1=x}}}
    out.push({...e,ok:x1>=x0,yc,x0,x1,f0,f1,low:Array.from(low)})}
  return{fps,dt,mo:Array.from(mo),thr,still:Array.from(still),eps:separa(C,ts,cw,ch,fps,out,o)}}
/* saltos seguidos, sem 0,3 s parado entre eles (versão 51): numa perna o corpo e a perna livre não param, e vários saltos viravam um trecho só.
   Em trechos longos, procura cada voo na faixa do chão: a faixa fica igual antes e depois (o pé está lá) e diferente no meio (o pé saiu). */
function separa(C,ts,cw,ch,fps,eps,o){
  const ycs=eps.filter(e=>e.ok).map(e=>e.yc);const yf=ycs.length?Math.round(med(ycs)):-1,out=[];
  for(const e of eps){const yc=e.ok?e.yc:yf;if(ts[e.i1]-ts[e.i0]<(o.longo??2)||yc<6){out.push(e);continue}
    const b0=yc-4,NB=5*cw,a0=Math.max(0,e.i0-Math.round(.4*fps)),a1=Math.min(C.length-1,e.i1+Math.round(.4*fps)),n=a1-a0+1,w=Math.max(2,Math.round(.06*fps));
    // faixa do chão de cada quadro sem o brilho da linha (mediana), e soma acumulada para médias rápidas
    const B=new Float32Array(NB*(n+1)),h=new Int32Array(256),V=new Float32Array(NB*n);
    for(let i=0;i<n;i++){const c=C[a0+i];for(let y=0;y<5;y++){h.fill(0);const q=(b0+y)*cw;for(let x=0;x<cw;x++)h[c[q+x]]++;let s=0,k=0;while(s+h[k]<cw/2)s+=h[k++];
        for(let x=0;x<cw;x++)V[i*NB+y*cw+x]=c[q+x]-k}
      for(let p=0;p<NB;p++)B[(i+1)*NB+p]=B[i*NB+p]+V[i*NB+p]}
    const T=o.tChange??14,S=new Float32Array(n);
    for(const hs of[.17,.26,.36]){const g=Math.round(hs*fps);for(let i=g+w;i<n-g-w;i++){let c=0;
        for(let p=0;p<NB;p++){const A=(B[(i-g)*NB+p]-B[(i-g-w)*NB+p])/w,D=(B[(i+g+w)*NB+p]-B[(i+g)*NB+p])/w,m=V[i*NB+p],u=m-A,v=m-D;
          if((u>T&&v>T)||(u<-T&&v<-T))c++}
        if(c>S[i])S[i]=c}}
    const pk=pct(Array.from(S),.99),found=[];if(pk>=8)for(let i=0;i<n;){if(S[i]<.45*pk){i++;continue}let j=i;while(j<n&&S[j]>=.45*pk)j++;
      const d=(j-i)/fps;if(d>=.1&&d<=.75)found.push([i,j-1]);i=j}
    if(!found.length||(found.length<2&&e.ok)){out.push(e);continue}// um voo só num trecho bom: fica como estava
    const rs=Math.round(.3*fps),mg=Math.round(.06*fps);
    for(const[i,j]of found){const s1=Math.max(0,i-Math.round(.12*fps)),s0=Math.max(0,s1-Math.round(.12*fps));let x0=cw,x1=-1;const m=(i+j)>>1;
      for(let y=0;y<5;y++)for(let x=0;x<cw;x++){const p=y*cw+x,A=(B[(s1+1)*NB+p]-B[s0*NB+p])/(s1-s0+1),u=V[m*NB+p]-A;if(u>T||u<-T){if(x<x0)x0=x;if(x>x1)x1=x}}
      if(x1<x0)continue;// referência: o pé apoiado logo antes do voo
      const E={i0:a0+Math.max(0,i-rs),i1:a0+Math.min(n-1,j+rs),s0:a0+s0,s1:a0+s1,n0:null,n1:null,ok:true,split:true,yc,x0:Math.max(0,x0-1),x1:Math.min(cw-1,x1+1),f0:a0+Math.max(0,i-mg),f1:a0+Math.min(n-1,j+mg)};
      const R=new Float32Array(cw*ch),off=new Float32Array(ch);for(let q=E.s0;q<=E.s1;q++)for(let p=0;p<R.length;p++)R[p]+=C[q][p]/(E.s1-E.s0+1);
      E.lv=new Map();for(let q=E.i0;q<=E.i1;q++){rowOff(C[q],R,cw,ch,off);if(off.some(v=>v))E.lv.set(q,Float32Array.from(off))}
      out.push(E)}}
  return out}


/* ---------- passo 2 ----------
   E = {F:[Uint8Array cw×ch recortes], ts:[s], cw, ch, ycF (linha dos pés no recorte, estimativa do passo 1),
        Rs (média da parada antes, Float32Array) ou ref:[índices em F dessa parada], k0,k1: trecho de voo provável}
   Devolve {ok, t0, t1, tf, h, ...} (tempos em s, altura em m).
   Linha do contato = linha mais baixa em que o pé parado difere do fundo do voo e que mudou de uma vez na decolagem ou no pouso.
   Base do pé em cada quadro = linha mais baixa dos blocos grandes que (a) diferem do fundo do voo, (b) estão se mexendo e
   (c) não ficam inteiros abaixo da linha do contato (sombra ou reflexo no chão).
   Sombras no chão atrás do atleta mudam devagar e formam faixas finas: ficam de fora, menos quando o pé está bem baixo
   (abaixo da altura da câmera). Por isso a parábola usa os pontos limpos do voo e estende até onde concordam.
   Sem parábola confiável (modo 'fit'), devolve ok:false: melhor não medir do que medir errado.
   Teste em vídeos 3D simulados (celular deitado, lente a 3–5 cm do chão, 60–240 q/s): erro de −1,3 a +0,3 cm. */
function measure(E,o={}){
  const {F,ts,cw,ch}=E,n=F.length,N=cw*ch;const dts=[];for(let i=1;i<n;i++)dts.push(ts[i]-ts[i-1]);const dt=med(dts);
  const T=o.tPix??12,TM=o.tMove??10;
  const avg=ix=>{const R=new Float32Array(N);for(const i of ix){const f=F[i];for(let p=0;p<N;p++)R[p]+=f[p]}for(let p=0;p<N;p++)R[p]/=ix.length;return R};
  const Rs=E.Rs||avg(E.ref);
  // 1) núcleo do voo: faixa de baixo (perto do chão) diferente do pé parado
  const yb0=Math.max(0,E.ycF-10),yb1=Math.min(ch-1,E.ycF);
  const s=new Float32Array(n),difere=(f,R)=>{let c=0;for(let y=yb0;y<=yb1;y++)for(let x=0;x<cw;x++){const d=f[y*cw+x]-R[y*cw+x];if(d>T||d<-T)c++}return c};
  // no voo a faixa difere da parada de antes e da de depois; o pé que pousa em outro lugar difere só da de antes (versão 51)
  for(let i=0;i<n;i++){s[i]=difere(F[i],Rs);if(E.Rs2&&s[i])s[i]=Math.min(s[i],difere(F[i],E.Rs2))}
  const k0=E.k0??0,k1=E.k1??n-1;const smax=pct(Array.from(s).slice(k0,k1+1),.95);if(!(smax>8))return{ok:false,why:'sem troca na faixa do chão'};
  let best=null;for(let i=k0;i<=k1;){if(s[i]<.6*smax){i++;continue}let j=i;while(j<=k1&&s[j]>=.6*smax)j++;if(!best||j-i>best[1]-best[0])best=[i,j-1];i=j}
  if(!best||best[1]-best[0]<2)return{ok:false,why:'voo curto demais'};
  // 2) fundo do voo (Ra): mediana por pixel no meio do núcleo (pé lá em cima)
  const c0=best[0]+Math.floor((best[1]-best[0])*.3),c1=best[1]-Math.floor((best[1]-best[0])*.3);
  const Ra=new Float32Array(N),tmp=new Float64Array(c1-c0+1);
  for(let p=0;p<N;p++){for(let i=c0;i<=c1;i++)tmp[i-c0]=F[i][p];tmp.sort();const m=tmp.length;Ra[p]=m&1?tmp[m>>1]:(tmp[m/2-1]+tmp[m/2])/2}
  // 3) linha do contato: linha mais baixa em que o pé parado difere do fundo
  //    e que mudou rápido (em ~8 ms) na decolagem ou no pouso: a sola sai e volta de uma vez; sombra no chão anda devagar na imagem
  const MD=new Uint8Array(N);for(let p=0;p<N;p++){const d=Rs[p]-Ra[p];MD[p]=d>T||d<-T?1:0}
  const lagF=Math.max(1,Math.round((o.lagMs??8)/1000/dt)),wA=Math.max(2,Math.round(.05/dt)),FC=new Uint8Array(N);
  const mark=(a,b)=>{for(let k=Math.max(lagF,a);k<=Math.min(n-1,b);k++){const f=F[k],g=F[k-lagF];for(let p=0;p<N;p++){const d=f[p]-g[p];if(d>TM||d<-TM)FC[p]=1}}};
  mark(best[0]-wA,best[0]+1);mark(best[1]-1,best[1]+wA);
  const rowN=y=>{let c=0;for(let x=0;x<cw;x++){const p=y*cw+x;c+=MD[p]&FC[p]}return c};
  // a linha e pelo menos 2 das 3 de cima (o pé tem altura; borda fina de sombra não)
  let yc=-1;for(let y=Math.min(ch-1,E.ycF+(o.below??40));y>=3&&yc<0;y--){if(rowN(y)<3)continue;let k=0;for(let d=1;d<=3;d++)if(rowN(y-d)>=3)k++;if(k>=2)yc=y}
  if(yc<0)return{ok:false,why:'pegada não achada'};
  // 4) base do pé por quadro
  const MINS=o.minSize??Math.max(12,Math.round(N*.002)),MINH=o.minH??4,M=new Uint8Array(N),lab=new Int32Array(N),st=new Int32Array(N);
  const low=new Int16Array(n).fill(-1),z=new Float32Array(n).fill(NaN);
  const i0=Math.max(1,best[0]-Math.round(.12/dt)),i1=Math.min(n-2,best[1]+Math.round(.12/dt));
  const lagK=Math.max(1,Math.round((o.lagMs??8)/1000/dt)),lowX=new Array(n).fill(null);
  for(let i=i0;i<=i1;i++){const f=F[i],fa=F[Math.max(0,i-lagK)],fb=F[Math.min(n-1,i+lagK)];
    for(let p=0;p<N;p++){const d=f[p]-Ra[p];if(d<=T&&d>=-T){M[p]=0;continue}const a=f[p]-fa[p],b=fb[p]-f[p];M[p]=(a>TM||a<-TM||b>TM||b<-TM)?1:0}
    lab.fill(0);let L=0,lo=-1;
    for(let p0=0;p0<N;p0++){if(!M[p0]||lab[p0])continue;L++;let sp=0,cnt=0,ly=-1,hy=1e9;st[sp++]=p0;lab[p0]=L;
      while(sp){const p=st[--sp];cnt++;const y=(p/cw)|0,x=p-y*cw;if(y>ly)ly=y;if(y<hy)hy=y;
        for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=ch)continue;for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx<0||xx>=cw)continue;const pp=yy*cw+xx;if(M[pp]&&!lab[pp]){lab[pp]=L;st[sp++]=pp}}}}
      if(cnt>=MINS&&ly-hy+1>=MINH&&hy<yc-1&&ly>lo){lo=ly}}
    low[i]=lo;if(lo>=0){z[i]=yc-lo;// colunas dos pixels de blocos grandes na linha mais baixa (e a de cima)
      let xa=cw,xb=-1;for(let y=Math.max(0,lo-1);y<=lo;y++)for(let x=0;x<cw;x++){const p=y*cw+x;if(lab[p]&&M[p]){let L2=lab[p];if(x<xa)xa=x;if(x>xb)xb=x}}lowX[i]=[xa,xb]}}
  // 5) parábola com os pontos limpos
  let zmax=0,im=-1;for(let i=best[0];i<=best[1];i++)if(z[i]>zmax){zmax=z[i];im=i}im=Math.round((best[0]+best[1])/2);
  if(!(zmax>4))return{ok:false,why:'pé não visto no ar'};
  // só quadros do voo provável (núcleo ±1): antes e depois, a perna mexe com o pé no chão e engana
  const ia=Math.max(i0,best[0]-1),ib=Math.min(i1,best[1]+1),imid=(best[0]+best[1])/2;
  const P=[];for(let i=ia;i<=ib;i++)if(z[i]>=1)P.push({i,t:ts[i],z:z[i],side:i<imid?0:1});
  const fitP=Q=>{if(Q.length<4)return null;const tm=ts[im];let S=[0,0,0,0,0],R=[0,0,0];
    for(const q of Q){const u=q.t-tm;let pw=1;for(let k=0;k<5;k++){S[k]+=pw;pw*=u}R[0]+=q.z;R[1]+=q.z*u;R[2]+=q.z*u*u}
    const c=solve3([[S[0],S[1],S[2]],[S[1],S[2],S[3]],[S[2],S[3],S[4]]],R);if(!c||!(c[2]<0))return null;const D=c[1]*c[1]-4*c[2]*c[0];if(!(D>0))return null;
    const r1=(-c[1]+Math.sqrt(D))/(2*c[2]),r2=(-c[1]-Math.sqrt(D))/(2*c[2]);const f=u=>c[0]+c[1]*u+c[2]*u*u;
    let ss=0;for(const q of Q)ss+=(q.z-f(q.t-tm))**2;return{t0:tm+Math.min(r1,r2),t1:tm+Math.max(r1,r2),rms:Math.sqrt(ss/Q.length),f:t=>f(t-tm),n:Q.length,
      k:-2*c[2]/G,ta:tm-c[1]/(2*c[2]),za:c[0]-c[1]*c[1]/(4*c[2])}};// ta, za = ponto mais alto da sola (instante e altura em pixels acima da linha do chão)
  let lo=.45,hi=.85,Q=[];for(;lo>.15;lo-=.1){Q=P.filter(q=>q.z>=lo*zmax&&q.z<=hi*zmax);if(Q.filter(q=>!q.side).length>=2&&Q.filter(q=>q.side).length>=2)break}
  let fit=fitP(Q);
  if(fit){for(const side of[0,1]){// estende em direção ao chão enquanto os pontos concordam
      const cand=P.filter(q=>q.side===side&&q.z<lo*zmax).sort((a,b)=>side?a.i-b.i:b.i-a.i);
      for(const q of cand){const r=q.z-fit.f(q.t);if(r<-(o.tolLo??1.5)||r>(o.tolHi??4))break;Q.push(q);const g=fitP(Q);if(!g){Q.pop();break}fit=g}}}
  const nA=Q.filter(q=>!q.side).length,nB=Q.length-nA;
  // 6) trocas pela ponta do pé (colunas do ponto mais baixo no primeiro/último quadro limpo no ar), nas 2 linhas do contato.
  //    Decolagem: as linhas deixam de ser o tênis parado (Rs). Pouso: as linhas mudam de repente de um quadro para o outro
  //    (a sola chega; a sombra no chão muda devagar).
  const qA=Q.filter(q=>!q.side).sort((a,b)=>a.i-b.i)[0],qB=Q.filter(q=>q.side).sort((a,b)=>b.i-a.i)[0];
  const box=c=>c&&{xa:Math.max(0,c[0]-2),xb:Math.min(cw-1,c[1]+2),y0:Math.max(0,yc-1),y1:yc};
  const frac=(B,i,R,mode)=>{const f=F[i],g=mode==='prev'?F[i-1]:null;let c=0,m=0;
    for(let y=B.y0;y<=B.y1;y++)for(let x=B.xa;x<=B.xb;x++){const p=y*cw+x,d=f[p]-(g?g[p]:R[p]);if(d>T||d<-T)c++;m++}return c/m};
  let sw0=null,sw1=null;const BT=box(qA&&lowX[qA.i]),BL=box(qB&&lowX[qB.i]);
  if(BT){let prev=null;for(let i=Math.max(1,best[0]-Math.round(.08/dt));i<=(qA?qA.i:best[0]+2);i++){const v=frac(BT,i,Rs);
      if(prev!=null&&prev<.5&&v>=.5){const fr=(.5-prev)/(v-prev);sw0={t:ts[i-1]+fr*(ts[i]-ts[i-1]),i,u:[prev,v]};break}prev=v}}
  if(BL){for(let i=qB.i+1;i<=Math.min(n-1,qB.i+Math.round(.1/dt));i++){const v=frac(BL,i,null,'prev');if(v>=.5){sw1={t:(ts[i-1]+ts[i])/2,i,u:v};break}}}
  let a=im;while(a>i0&&z[a-1]>=1.5)a--;let b=im;while(b<i1&&z[b+1]>=1.5)b++;
  const sw={t0:sw0?sw0.t:(ts[a-1]+ts[a])/2,t1:sw1?sw1.t:(ts[b]+ts[b+1])/2,ok0:!!sw0,ok1:!!sw1};
  const use=fit&&nA>=2&&nB>=2&&fit.rms<(o.rmsMax??3)?fit:null;
  const mode=o.mode||'mix';let t0,t1;
  if(mode==='fit'&&use){t0=use.t0;t1=use.t1}else if(mode==='sw'||!use){t0=sw.t0;t1=sw.t1}
  else{t1=use.t1;t0=sw0?sw0.t:use.t0}
  const tf=t1-t0;
  const okFit=mode!=='fit'||!!use;
  function duvida(){
    if(!E.split)return null;
    // saltos seguidos: entre eles há passos. No passo a parábola passa longe do tempo em que a faixa do chão ficou vazia, ou é aberta demais para a gravidade
    if(use.t0<ts[best[0]]-.04||use.t1>ts[best[1]]+.04||(E.kMin&&use.k<E.kMin))return'passo';
    // a 60 q/s um quadro vale ~1 cm num salto de 9 cm com uma perna, tanto quanto a diferença entre as pernas que se quer ver
    if(dt>.01)return'poucos quadros por segundo para uma perna';return null}
  // 7) pouso (versão 45). Cair com o calcanhar no chão ou com o joelho dobrado deixa o corpo mais baixo no pouso que na decolagem:
  //    o pé toca o chão mais tarde, o tempo no ar cresce e o salto parece maior (Gonçalves et al., PeerJ 2024: até 18% num salto de 30 cm).
  //    Na descida a sola fica mais alta que na subida, na mesma parábola. A curvatura (a gravidade) é a mesma dos dois lados, então dá para
  //    medir esse degrau em cm sem saber a escala da imagem, e a altura pela subida (da decolagem ao ponto mais alto) não depende do pouso.
  //    Só com pontos bastantes dos dois lados e a parábola bem ajustada; nos vídeos simulados com pouso igual à decolagem, o degrau ficou entre −2 e +1 cm.
  const NP=o.nPouso??6,pouso=use&&nA>=NP&&nB>=NP&&use.rms<=(o.rmsPouso??1.2)?degrau(Q):null;
  const nao=!okFit?'pé não ficou nítido no ar':use&&mode==='fit'?duvida():null;
  return{ok:!nao&&tf>.08&&tf<1.2,why:nao||undefined,t0,t1,tf,h:G*tf*tf/8,how:use?(mode==='mix'?'misto':'parábola'):'quadros',sw,k:fit?fit.k:null,fit:fit&&{t0:fit.t0,t1:fit.t1,rms:fit.rms,n:fit.n,nA,nB},yc,zmax,core:best,
    apex:use?{t:use.ta,z:use.za}:null,pouso,
    z:Array.from(z).map(v=>isNaN(v)?null:+v.toFixed(1))}}
/* parábola da sola com um degrau d na descida: z = A·u² + B·u + C + d·(lado da descida). Mínimos quadrados em 4 incógnitas.
   A = −k·g/2 (k = pixels por metro na distância dos pés), então d/k é o degrau em metros. Devolve o degrau (m), a altura pela subida
   (hr: decolagem até o ponto mais alto, que não depende do pouso) e a altura pelo tempo no ar da mesma conta (hf), em metros. */
function degrau(Q){const tm=Q.reduce((s,q)=>s+q.t,0)/Q.length,M=[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],b=[0,0,0,0];
  for(const q of Q){const u=q.t-tm,x=[u*u,u,1,q.side?1:0];for(let i=0;i<4;i++){b[i]+=x[i]*q.z;for(let j=0;j<4;j++)M[i][j]+=x[i]*x[j]}}
  const c=solveN(M,b);if(!c)return null;const[A,B,C,D]=c;if(!(A<0))return null;const ua=-B/(2*A),kH=C-A*ua*ua;if(!(kH>0)||!(kH+D>0))return null;
  const u0=ua-Math.sqrt(kH/-A),u1=ua+Math.sqrt((kH+D)/-A),k=-2*A/G;let ss=0;for(const q of Q){const u=q.t-tm;ss+=(q.z-(A*u*u+B*u+C+(q.side?D:0)))**2}
  return{dl:D/k,hr:G/2*(ua-u0)**2,hf:G*(u1-u0)**2/8,rms:Math.sqrt(ss/Q.length)}}
function solveN(A,b){const n=b.length,m=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<n;i++){let p=i;for(let k=i+1;k<n;k++)if(Math.abs(m[k][i])>Math.abs(m[p][i]))p=k;[m[i],m[p]]=[m[p],m[i]];if(Math.abs(m[i][i])<1e-12)return null;
    for(let k=0;k<n;k++)if(k!==i){const f=m[k][i]/m[i][i];for(let j=i;j<=n;j++)m[k][j]-=f*m[i][j]}}return m.map((r,i)=>r[n]/r[i])}
function solve3(A,b){const m=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<3;i++){let p=i;for(let k=i+1;k<3;k++)if(Math.abs(m[k][i])>Math.abs(m[p][i]))p=k;[m[i],m[p]]=[m[p],m[i]];if(Math.abs(m[i][i])<1e-12)return null;
    for(let k=0;k<3;k++)if(k!==i){const f=m[k][i]/m[i][i];for(let j=i;j<4;j++)m[k][j]-=f*m[i][j]}}return[m[0][3]/m[0][0],m[1][3]/m[1][1],m[2][3]/m[2][2]]}

root.SC={G,down,gray,scan,level,measure,med,pct};
})(typeof window!=='undefined'?window:module.exports);
