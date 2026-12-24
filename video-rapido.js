/* Leitura rápida de vídeo para o salto (versão 23).
   Lê o arquivo MP4 do celular em sequência com o decodificador do aparelho (WebCodecs), sem pular de quadro em quadro
   pelo <video> (cada pulo decodifica de novo desde o último quadro-chave, que no celular pode estar a 4 s de distância).
   Cada quadro sai já reduzido (lado maior até VR.MAX px) num canvas, que é o que o detector de corpo recebe.
   Se o aparelho não tiver WebCodecs ou não decodificar o formato, VR.open falha e o app usa a leitura antiga. */
(function(){'use strict';
const MAX=1024;// 512 px encurtava o voo em ~15 ms nos testes; 1024 px dá o mesmo que a leitura antiga
const str=(v,o)=>String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3));
async function dv(file,off,len){return new DataView(await file.slice(off,off+len).arrayBuffer())}
async function findMoov(file){let off=0;const n=file.size;
  while(off+8<=n){const h=await dv(file,off,16);let size=h.getUint32(0),type=str(h,4);
    if(size===1)size=Number(h.getBigUint64(8));else if(size===0)size=n-off;if(size<8)break;
    if(type==='moov')return dv(file,off,size);off+=size}
  throw new Error('moov não encontrado')}
// filhos de uma caixa: [{type,s(início do conteúdo),e(fim)}]
function kids(v,s,e){const out=[];while(s+8<=e){let size=v.getUint32(s),h=8;const type=str(v,s+4);if(size===1){size=Number(v.getBigUint64(s+8));h=16}else if(size===0)size=e-s;if(size<8)break;out.push({type,s:s+h,e:s+size,b:s});s+=size}return out}
const one=(v,b,t)=>kids(v,b.s,b.e).find(k=>k.type===t);
function hex(n){return n.toString(16).toUpperCase()}
function hevcCodec(v,c,fourcc){const b1=v.getUint8(c+1),sp=b1>>6,tier=(b1>>5)&1,prof=b1&31,comp=v.getUint32(c+2);let r=0;for(let i=0;i<32;i++)r|=((comp>>>i)&1)<<(31-i);
  const cons=[];for(let i=0;i<6;i++)cons.push(v.getUint8(c+6+i));while(cons.length&&!cons[cons.length-1])cons.pop();
  return `${fourcc}.${['','A','B','C'][sp]}${prof}.${hex(r>>>0)}.${tier?'H':'L'}${v.getUint8(c+12)}${cons.map(x=>'.'+hex(x)).join('')}`}
function parse(v){
  const moov={s:8,e:v.byteLength};
  for(const tr of kids(v,moov.s,moov.e).filter(k=>k.type==='trak')){
    const mdia=one(v,tr,'mdia');if(!mdia)continue;const hd=one(v,mdia,'hdlr');if(!hd||str(v,hd.s+8)!=='vide')continue;
    const tk=one(v,tr,'tkhd'),mx=tk.s+(v.getUint8(tk.s)===1?52:40),a=v.getInt32(mx),b=v.getInt32(mx+4);
    const rot=a===0&&b>0?90:a===0&&b<0?270:a<0?180:0;
    const md=one(v,mdia,'mdhd'),scale=v.getUint32(md.s+(v.getUint8(md.s)===1?20:12));
    const st=one(v,one(v,mdia,'minf'),'stbl');
    const box=t=>one(v,st,t);
    const sd=box('stsd'),ent=kids(v,sd.s+8,sd.e)[0],fourcc=ent.type,w=v.getUint16(ent.s+24),h=v.getUint16(ent.s+26);
    const cfgs=kids(v,ent.s+78,ent.e);let codec,desc;const avcC=cfgs.find(k=>k.type==='avcC'),hvcC=cfgs.find(k=>k.type==='hvcC');
    if(avcC){codec=`avc1.${[1,2,3].map(i=>v.getUint8(avcC.s+i).toString(16).padStart(2,'0')).join('')}`;desc=new Uint8Array(v.buffer,v.byteOffset+avcC.s,avcC.e-avcC.s).slice()}
    else if(hvcC){codec=hevcCodec(v,hvcC.s,fourcc==='hev1'?'hev1':'hvc1');desc=new Uint8Array(v.buffer,v.byteOffset+hvcC.s,hvcC.e-hvcC.s).slice()}
    else throw new Error('formato de vídeo '+fourcc);
    // tabelas de amostras
    const sz=box('stsz'),fixed=v.getUint32(sz.s+4),n=v.getUint32(sz.s+8);if(!n)throw new Error('vídeo em fragmentos');const size=new Array(n);for(let i=0;i<n;i++)size[i]=fixed||v.getUint32(sz.s+12+4*i);
    const co=box('stco')||box('co64'),c64=co.type==='co64',nc=v.getUint32(co.s+4),chunk=new Array(nc);for(let i=0;i<nc;i++)chunk[i]=c64?Number(v.getBigUint64(co.s+8+8*i)):v.getUint32(co.s+8+4*i);
    const sc=box('stsc'),nsc=v.getUint32(sc.s+4),offs=new Array(n);let si=0;
    for(let e=0;e<nsc;e++){const f=v.getUint32(sc.s+8+12*e)-1,per=v.getUint32(sc.s+12+12*e),l=e+1<nsc?v.getUint32(sc.s+8+12*(e+1))-1:nc;
      for(let c=f;c<l&&si<n;c++){let o=chunk[c];for(let k=0;k<per&&si<n;k++){offs[si]=o;o+=size[si];si++}}}
    const tt=box('stts'),dts=new Array(n);{let t=0,k=0;const ne=v.getUint32(tt.s+4);for(let e=0;e<ne;e++){const cnt=v.getUint32(tt.s+8+8*e),d=v.getUint32(tt.s+12+8*e);for(let j=0;j<cnt&&k<n;j++){dts[k++]=t;t+=d}}while(k<n)dts[k++]=t}
    const ct=box('ctts'),pts=dts.slice();if(ct){let k=0;const ne=v.getUint32(ct.s+4);for(let e=0;e<ne;e++){const cnt=v.getUint32(ct.s+8+8*e),o=v.getInt32(ct.s+12+8*e);for(let j=0;j<cnt&&k<n;j++){pts[k]+=o;k++}}}
    const ss=box('stss'),key=new Array(n).fill(!ss);if(ss){const ne=v.getUint32(ss.s+4);for(let e=0;e<ne;e++)key[v.getUint32(ss.s+8+4*e)-1]=true}
    return {codec,desc,w,h,rot,scale,n,size,offs,pts,key}}
  throw new Error('sem trilha de vídeo')}

async function open(file,opt={}){
  if(typeof VideoDecoder==='undefined')throw new Error('sem WebCodecs');
  const T=parse(await findMoov(file));
  const cfg={codec:T.codec,codedWidth:T.w,codedHeight:T.h,description:T.desc};
  const sup=await VideoDecoder.isConfigSupported(cfg).catch(()=>({supported:false}));if(!sup.supported)throw new Error('formato não suportado: '+T.codec);
  // ordem de exibição
  const ord=[...Array(T.n).keys()].sort((x,y)=>T.pts[x]-T.pts[y]),p0=T.pts[ord[0]],us=k=>Math.round((T.pts[k]-p0)/T.scale*1e6);
  const pidx=new Map();ord.forEach((k,i)=>pidx.set(us(k),i));
  const tms=ord.map(k=>(T.pts[k]-p0)/T.scale*1000),d=[];for(let i=1;i<tms.length;i++)d.push(tms[i]-tms[i-1]);d.sort((x,y)=>x-y);
  const fps=d.length?1000/d[d.length>>1]:30;
  // rotação: confere com o que o <video> mostra (opt.vw/vh), que já aplica a rotação do arquivo
  let rot=T.rot;if(opt.vw&&opt.vh){const swap=rot===90||rot===270,ww=swap?T.h:T.w,hh=swap?T.w:T.h;if((ww>hh)!==(opt.vw>opt.vh))rot=swap?0:90}
  const swap=rot===90||rot===270,W=swap?T.h:T.w,H=swap?T.w:T.h,k=Math.min(1,(opt.max||MAX)/Math.max(W,H)),cw=Math.round(W*k),ch=Math.round(H*k);
  // anel de quadros prontos: do quadro mais antigo que ainda pode ser pedido (low) até cap quadros à frente.
  // O decodificador trabalha em paralelo com o detector, sempre adiantado (feeder).
  const ring=new Map(),pool=[],waiters=[];let low=0,cap=24,err=null,outs=0,next=0,done=false,closed=false;
  const sig=()=>{while(waiters.length)waiters.shift()()};
  const wait=ms=>new Promise(r=>{waiters.push(r);setTimeout(r,ms)});
  const dec=new VideoDecoder({output:f=>{try{const i=pidx.get(f.timestamp);if(i!=null&&i>=low&&!closed){const c=pool.pop()||Object.assign(document.createElement('canvas'),{width:cw,height:ch}),x=c.getContext('2d');
        x.setTransform(1,0,0,1,0,0);if(rot===90){x.translate(cw,0);x.rotate(Math.PI/2)}else if(rot===180){x.translate(cw,ch);x.rotate(Math.PI)}else if(rot===270){x.translate(0,ch);x.rotate(-Math.PI/2)}
        x.drawImage(f,0,0,swap?ch:cw,swap?cw:ch);ring.set(i,{img:c,t:tms[i],i})}}finally{f.close();outs++;sig()}},
    error:e=>{err=e;sig()}});
  dec.configure(cfg);
  let buf=null,bs=0;
  async function bytes(k){const o=T.offs[k],l=T.size[k];if(!buf||o<bs||o+l>bs+buf.byteLength){bs=o;buf=new Uint8Array(await file.slice(o,o+Math.max(l,4<<20)).arrayBuffer())}return buf.subarray(o-bs,o-bs+l)}
  (async()=>{try{
      while(!closed&&!err&&next<T.n){
        if(ring.size+(next-outs)>=cap||dec.decodeQueueSize>=8){await wait(30);continue}
        const k=next++,data=await bytes(k);if(closed)break;dec.decode(new EncodedVideoChunk({type:T.key[k]?'key':'delta',timestamp:us(k),data}))}
      if(!closed&&!err)await dec.flush()}
    catch(e){if(!closed)err=err||e}finally{done=true;sig()}})();
  function release(i){if(i<=low)return;for(const [j,r] of ring)if(j<i){ring.delete(j);pool.push(r.img)}low=i;sig()}
  async function get(i){
    if(i<0||i>=T.n)return null;
    if(i<low)throw new Error('quadro já descartado');
    for(;;){
      if(ring.has(i))return ring.get(i);
      if(err)throw err;
      // o quadro i não veio (o decodificador pulou): usa o seguinte que já está pronto
      let nx=null;for(const [j,r] of ring)if(j>i&&(!nx||j<nx.i))nx=r;
      if(nx&&(done||ring.size+(next-outs)>=cap))return{img:nx.img,t:tms[i],i};
      if(done)return nx?{img:nx.img,t:tms[i],i}:null;
      await wait(50)}}
  return {fps,n:T.n,W,H,cw,ch,codec:T.codec,rot,get,release,t:i=>tms[i],setKeep(k){cap=Math.max(8,k)+16;sig()},close(){closed=true;try{dec.close()}catch(e){}ring.clear();pool.length=0;sig()}}}

window.VR={open,MAX}})();
