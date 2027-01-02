/* Kinetra · Conta e envio entre aluno e professor (versão 53)
   Fala direto com o Firebase (login e banco Firestore) pela internet, sem biblioteca. As regras de quem vê o quê ficam no servidor:
   servidor/firestore.rules. A chave abaixo NÃO é secreta: só diz qual é o projeto. Quem protege os dados são o login e as regras.
   O celular continua sendo o dono do trabalho: tudo é salvo nele primeiro e sobe quando há internet.
   No atleta (S.athletes): uid = conta do aluno; at = até onde já baixei; pe/xe/ve = o que já subiu do cadastro, da ficha e da turma;
   nos resultados e treinos feitos: nu = já está no servidor. S.conta = quem está usando este celular. */
(function(root){'use strict';
/* ===== dados do projeto: trocar aqui. Vazios = o app funciona como antes, sem login ===== */
const CFG=Object.assign({chave:'AIzaSyBWgQJsPJfg-2gC4FW7gnTx5A5QQEmEXrg',projeto:'kinetra-a5b3b',site:'https://andrewsfp02-commits.github.io/testes-fisicos/',
  auth:'https://identitytoolkit.googleapis.com/v1',token:'https://securetoken.googleapis.com/v1',banco:'https://firestore.googleapis.com/v1'},root.NUVEM_TESTE||{});
const TERMO='2027-01';// versão do texto de autorização que a pessoa aceitou
const SESS='ftlab.sessao',S=()=>KN.S(),conta=()=>S().conta||null,pronta=()=>!!(CFG.chave&&CFG.projeto);
const le=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},J=x=>JSON.stringify(x),P=s=>{try{return JSON.parse(s)||null}catch(e){return null}};
class Erro extends Error{constructor(m,c){super(m);this.codigo=c||''}}

/* ---------- internet ---------- */
async function pede(url,corpo,tk,metodo){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);let r,d;
  try{r=await fetch(url,{method:metodo||(corpo?'POST':'GET'),headers:{...(corpo?{'content-type':'application/json'}:{}),...(tk?{authorization:'Bearer '+tk}:{})},body:corpo?J(corpo):undefined,signal:ctl.signal,cache:'no-store'});d=await r.json().catch(()=>null)}
  catch(e){throw new Erro('Sem internet agora.','REDE')}finally{clearTimeout(t)}
  if(r.ok)return d;const e=(Array.isArray(d)?d[0]||{}:d||{}).error||{},m=String(e.message||'');
  throw new Erro(m||'Erro '+r.status,r.status===404?'NADA':r.status===429||r.status>=500?'REDE':r.status===403&&!/^[A-Z_]+( :|$)/.test(m)?'NEGADO':m.split(' ')[0]||'HTTP'+r.status)}
const DIZ={EMAIL_EXISTS:'Este e-mail já tem conta. Toque em Já tenho conta.',INVALID_LOGIN_CREDENTIALS:'E-mail ou senha não confere.',EMAIL_NOT_FOUND:'E-mail ou senha não confere.',INVALID_PASSWORD:'E-mail ou senha não confere.',
  INVALID_EMAIL:'Confira o e-mail.',MISSING_EMAIL:'Escreva o e-mail.',WEAK_PASSWORD:'Use uma senha com 8 letras ou números, no mínimo.',USER_DISABLED:'Esta conta foi desativada.',TOO_MANY_ATTEMPTS_TRY_LATER:'Muitas tentativas. Espere alguns minutos.',
  REDE:'Sem internet agora. Tente de novo quando a conexão voltar.',NEGADO:'O servidor não permitiu. Feche o app, abra de novo e tente outra vez.'};
const diz=e=>DIZ[e&&e.codigo]||(e&&e.diz)||'Não deu certo. Tente de novo.';

/* ---------- login ---------- */
const idt=(a,c)=>pede(`${CFG.auth}/accounts:${a}?key=${CFG.chave}`,c);
const guardaS=(uid,rt,it,s)=>{const o={uid,rt,it,ate:Date.now()+(+s||3600)*1000-120000};localStorage.setItem(SESS,J(o));return o};
let renova=null;
async function chave(){const s=le(SESS);if(!s)throw new Erro('','SAIU');if(Date.now()<s.ate)return s.it;
  return renova||(renova=(async()=>{try{const d=await pede(`${CFG.token}/token?key=${CFG.chave}`,{grant_type:'refresh_token',refresh_token:s.rt});return guardaS(d.user_id,d.refresh_token,d.id_token,d.expires_in).it}
    catch(e){if(/TOKEN_EXPIRED|INVALID_REFRESH_TOKEN|USER_NOT_FOUND|USER_DISABLED/.test(e.codigo)){localStorage.removeItem(SESS);throw new Erro('','SAIU')}throw e}finally{renova=null}})())}
const limpaEmail=e=>String(e||'').trim().toLowerCase();
async function criar(email,senha){const d=await idt('signUp',{email:limpaEmail(email),password:senha,returnSecureToken:true});guardaS(d.localId,d.refreshToken,d.idToken,d.expiresIn);return d.localId}
async function entrar(email,senha){const d=await idt('signInWithPassword',{email:limpaEmail(email),password:senha,returnSecureToken:true});guardaS(d.localId,d.refreshToken,d.idToken,d.expiresIn);return d.localId}
const esqueci=email=>idt('sendOobCode',{requestType:'PASSWORD_RESET',email:limpaEmail(email)});
const logado=()=>{const s=le(SESS);return s?s.uid:''};

/* ---------- banco ---------- */
const BASE=()=>`projects/${CFG.projeto}/databases/(default)/documents`,nome=p=>`${BASE()}/${p}`;
const sobe=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{stringValue:String(v??'')}]));
const desce=d=>{const o={_id:d.name.split('/').pop()};for(const k in d.fields||{}){const v=d.fields[k];o[k]=v.stringValue??v.timestampValue??''}return o};
async function pega(p,livre){try{return desce(await pede(`${CFG.banco}/${nome(p)}${livre?'?key='+CFG.chave:''}`,null,livre?null:await chave()))}catch(e){if(e.codigo==='NADA')return null;throw e}}
// põe: campos listados são trocados, os outros ficam como estão; a hora é a do servidor
const poe=(p,o,novo)=>({update:{name:nome(p),fields:sobe(o)},...(novo?{}:{updateMask:{fieldPaths:Object.keys(o)}}),updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]});
const toca=p=>({...poe(p,{}),currentDocument:{exists:true}}),tira=p=>({delete:nome(p)});
const grava=async w=>w.length?pede(`${CFG.banco}/${BASE()}:commit`,{writes:w},await chave()):null;
async function busca(pai,col,campo,op,val,ordem){const t=campo==='at'?{timestampValue:val}:{stringValue:val},q={from:[{collectionId:col}],limit:400,...(campo?{where:{fieldFilter:{field:{fieldPath:campo},op,value:t}}}:{}),...(ordem?{orderBy:[{field:{fieldPath:ordem}}]}:{})};
  const L=await pede(`${CFG.banco}/${BASE()}${pai?'/'+pai:''}:runQuery`,{structuredQuery:q},await chave());return(L||[]).filter(x=>x.document).map(x=>desce(x.document))}
// tudo o que mudou depois de "de"; páginas de 400, e cada envio tem no máximo 150, então nunca fica preso na mesma hora
async function desde(u,col,de){const out=new Map();let op='GREATER_THAN',at=de||'1970-01-01T00:00:00Z';
  for(;;){const L=await busca('alunos/'+u,col,'at',op,at,'at');const n=out.size;for(const d of L)out.set(d._id,d);if(L.length<400||out.size===n)return[...out.values()];at=L.at(-1).at;op='GREATER_THAN_OR_EQUAL'}}
// todos os alunos do professor, mesmo com mais de 400
async function todosDe(col){const q=c=>({structuredQuery:{from:[{collectionId:col}],where:{fieldFilter:{field:{fieldPath:'prof'},op:'EQUAL',value:{stringValue:conta().uid}}},orderBy:[{field:{fieldPath:'__name__'}}],limit:300,...(c?{startAt:{before:false,values:[{referenceValue:c}]}}:{})}}),out=[];let c='';
  for(;;){const L=((await pede(`${CFG.banco}/${BASE()}:runQuery`,q(c),await chave()))||[]).filter(x=>x.document);out.push(...L.map(x=>desce(x.document)));if(L.length<300)return out;c=L.at(-1).document.name}}

/* ---------- o que sobe de cada aluno ---------- */
const LT=()=>root.TREINO.limpa,did=s=>String(s).replace(/[^\w-]/g,'_').slice(0,60);
const idadeEm=(nasc,hoje)=>{if(!/^\d{4}-\d\d-\d\d$/.test(nasc||''))return'';const[a,m,d]=nasc.split('-').map(Number),[A,M,D]=hoje.split('-').map(Number);return A-a-(M<m||M===m&&D<d?1:0)};
const hoje=()=>KN.now().slice(0,10);
const perfil=a=>J({id:a.rid||a.id,nome:a.nome,nasc:a.nasc||'',idade:a.idade||'',sexo:a.sexo||'',est:a.est||'',massa:a.massa||'',alc:a.alc||'',esp:a.esp||''});
const ficha=a=>J({anam:a.anam||null,ped:a.ped||null,resp:a.resp||null});
const lugar=a=>J([a.turma||'',a.grupo||'']);
const meu=()=>{const c=conta();return c&&c.papel==='aluno'?S().athletes.find(a=>a.uid===c.uid):null};
const doA=a=>S().results.filter(r=>r.aid===a.id);
function pendentes(a){const prof=conta().papel==='personal';return doA(a).filter(r=>!r.nu).length+(prof?0:(a.log||[]).filter(l=>!l.nu).length+Object.values(a.dia||{}).filter(d=>!d.nu).length+(ficha(a)!==a.xe?1:0))+(perfil(a)!==a.pe?1:0)+(a.trP?1:0)+(prof&&lugar(a)!==a.ve?1:0)}
// fila: o que ainda não subiu, contando alunos ligados e turmas
function fila(){const c=conta();if(!c)return 0;const L=c.papel==='aluno'?[meu()].filter(Boolean):S().athletes.filter(a=>a.uid&&!a.saiu);return L.reduce((n,a)=>n+pendentes(a),0)+(S().apagados||[]).length+(c.papel==='personal'?(S().turmas||[]).filter(t=>jTurma(t)!==t.nu).length+(S().turmasX||[]).length:0)}

async function envia(a){const c=conta(),prof=c.papel==='personal',u=a.uid,base='alunos/'+u,w=[],feito=[];
  const cab={};{const p=perfil(a);if(p!==a.pe){cab.p=p;feito.push(()=>{a.pe=p})}}
  if(prof){const v=lugar(a);if(v!==a.ve){cab.turma=a.turma||'';cab.grupo=a.grupo||'';feito.push(()=>{a.ve=v})}if(a.confP){cab.conf=a.conf;feito.push(()=>{delete a.confP})}}
  else{const x=ficha(a);if(x!==a.xe){cab.x=x;feito.push(()=>{a.xe=x})}}
  for(const r of doA(a))if(!r.nu)w.push([poe(`${base}/res/${did(r.id)}`,{j:J({id:r.id,test:r.test,date:r.date,summary:r.summary,values:LT().vals(r.values)}),por:c.uid},true),()=>{r.nu=1;if(prof)r.prof=1}]);
  for(const x of(S().apagados||[]).filter(x=>x.uid===u))w.push([poe(`${base}/res/${did(x.id)}`,{j:'',por:c.uid},true),()=>{S().apagados=S().apagados.filter(y=>y!==x)}]);
  if(!prof){for(const l of a.log||[])if(!l.nu)w.push([poe(`${base}/log/${did(l.id)}`,{j:J(LT().log(l))},true),()=>{l.nu=1}]);
    for(const d in a.dia||{}){const x=a.dia[d];if(!x.nu){const t=J({...x,nu:undefined});w.push([poe(`${base}/dia/${d}`,{j:t},true),()=>{if(J({...x,nu:undefined})===t)x.nu=1}])}}}
  if(prof&&a.trP&&a.trE){const id=a.trP;w.push([poe(`${base}/tr/atual`,{j:J(a.trE)},true),()=>{if(a.trP===id){delete a.trP;delete a.trE}}])}
  if(!w.length&&!Object.keys(cab).length&&!a.confP)return 0;
  for(let i=0;i===0||i<w.length;i+=150){const L=w.slice(i,i+150);
    await grava([i===0&&Object.keys(cab).length?{...poe(base,cab),currentDocument:{exists:true}}:toca(base),...L.map(x=>x[0])]);
    L.forEach(x=>x[1]());if(i===0)feito.forEach(f=>f());KN.save()}
  return w.length||1}

function aplicaPerfil(a,s){const p=P(s);if(!p)return;const L=LT(),d={nome:L.st(p.nome,80)||a.nome||'Sem nome',idade:L.nu(p.idade,3,110),sexo:['F','M'].includes(p.sexo)?p.sexo:'',est:L.nu(p.est,80,230),massa:L.nu(p.massa,10,300),alc:L.nu(p.alc,100,320)};
  KN.aUpdate(a,d);a.esp=L.st(p.esp,60);a.nasc=/^\d{4}-\d\d-\d\d$/.test(p.nasc||'')?p.nasc:'';a.pe=perfil(a)}
const limpaResp=r=>r&&typeof r==='object'?{nome:LT().st(r.nome,80),par:LT().st(r.par,30),tel:LT().st(r.tel,20).replace(/\D/g,'')}:null;
function limpaAnam(x){if(!x||typeof x!=='object')return null;const L=LT(),o={d:L.st(x.d,16),q:{}};for(const k in x.q||{})if(/^[a-z]{2,8}$/.test(k)&&Object.keys(o.q).length<12)o.q[k]=x.q[k]==='s'?'s':'n';for(const k of['les','med','cir','freq','obj','obs','emn','emt'])o[k]=L.st(x[k],400);return o}
const limpaDia=x=>{const o={d:LT().st(x.d,16)};for(const k of['sono','can','dor','animo'])o[k]=LT().nu(x[k],1,5);o.o=LT().st(x.o,200);return o};
/* d = o documento do aluno no servidor. Se a hora dele não mudou, não há nada novo e nada mais é lido */
async function recebe(a,d){if(a.at&&d.at<=a.at)return 0;const c=conta(),prof=c.papel==='personal',L=LT(),u=a.uid;let n=0;
  const[R,G,D,T]=await Promise.all([desde(u,'res',a.at),desde(u,'log',a.at),desde(u,'dia',a.at),pega(`alunos/${u}/tr/atual`)]);
  if(!S().athletes.includes(a))return 0;// saiu ou removeu enquanto baixava
  if(a.pe===undefined||perfil(a)===a.pe)aplicaPerfil(a,d.p);
  const x=P(d.x)||{};if(prof||a.xe===undefined||ficha(a)===a.xe){a.anam=limpaAnam(x.anam);const p=L.ped(x.ped);if(p)a.ped=p;else delete a.ped;a.resp=limpaResp(x.resp);a.xe=ficha(a)}
  if(!prof||a.ve===undefined||lugar(a)===a.ve){a.turma=L.st(d.turma,40);a.grupo=L.st(d.grupo,40);a.ve=lugar(a)}
  if(!a.confP)a.conf=L.st(d.conf,40);a.ok=L.st(d.ok,2000);a.desde=a.desde||d.at;
  const ids=new Map(doA(a).map(r=>[r.id,r])),fora=new Set((S().apagados||[]).map(x=>x.id));
  for(const r of R){if(!r.j){const v=[...ids.values()].find(y=>did(y.id)===r._id);if(v){S().results=S().results.filter(y=>y!==v);n++}continue}
    const o=L.res(P(r.j)||{});if(!o.id||!o.test||fora.has(o.id))continue;const ja=ids.get(o.id);if(ja){ja.nu=1;continue}
    const q={...o,aid:a.id,nu:1};if(r.por!==c.uid)q.novo=1;if(prof?r.por===c.uid:r.por!==c.uid)q.prof=1;S().results.push(q);ids.set(o.id,q);n++}
  S().results.sort((p,q)=>p.date<q.date?-1:p.date>q.date?1:0);
  const lg=new Map((a.log||[]).map(l=>[l.id,l]));for(const r of G){const o=L.log(P(r.j)||{});if(!o.id)continue;if(lg.has(o.id))lg.get(o.id).nu=1;else{lg.set(o.id,{...o,nu:1,...(prof?{novo:1}:{})});n++}}a.log=[...lg.values()].sort((p,q)=>p.d<q.d?-1:p.d>q.d?1:0);
  for(const r of D){const o=P(r.j);if(!o||!/^\d{4}-\d\d-\d\d$/.test(r._id))continue;a.dia=a.dia||{};if(a.dia[r._id]&&!a.dia[r._id].nu)continue;a.dia[r._id]={...limpaDia(o),nu:1};n++}
  if(a.dia)for(const k of Object.keys(a.dia).sort().slice(0,-90))delete a.dia[k];
  // o aluno recebe o treino; no celular do professor, só quando ele entra num celular novo (não troca o rascunho)
  if(T&&T.j&&(!prof||!a.tr)){const t=L.tr(P(T.j)||{});if(!a.tr||a.tr.id!==t.id||a.tr.d!==t.d){a.tr=t;if(prof)a.env=t.d;else{delete a.and;a.trNovo=1}n++}}
  a.at=d.at;return n}

/* ---------- turmas ---------- */
const jTurma=t=>J({nome:t.nome,grupos:t.grupos||[],mis:t.mis||null,cods:t.cods||{}});
const limpaTurma=(id,j)=>{const o=P(j)||{},L=LT(),t={id:L.st(id,40),nome:L.st(o.nome,60)||'Turma',grupos:L.li(o.grupos,30).map(g=>({id:L.st(g.id,40),nome:L.st(g.nome,60)})).filter(g=>g.id),mis:null,cods:{}},m=o.mis;
  if(m&&typeof m==='object')t.mis={id:L.st(m.id,40),d:L.st(m.d,16),ate:L.st(m.ate,10),g:L.st(m.g,40),obs:L.st(m.obs,300),t:(Array.isArray(m.t)?m.t:[]).filter(x=>['chao','salto','sprint','cooper','medidas'].includes(x))};
  for(const k in o.cods||{})if(/^[A-Z2-9]{8}$/.test(o.cods[k]))t.cods[L.st(k,40)]=o.cods[k];return t};
async function sincTurmas(){const s=S(),T=s.turmas=s.turmas||[];let n=0;const L=await todosDe('turmas'),ids=new Set(L.map(x=>x._id));
  for(const d of L){if((s.turmasX||[]).includes(d._id))continue;const t=T.find(x=>x.id===d._id),nova=limpaTurma(d._id,d.j);if(!t){nova.nu=jTurma(nova);T.push(nova);n++}else if(jTurma(t)===t.nu&&jTurma(nova)!==t.nu){Object.assign(t,nova);t.nu=jTurma(t);n++}}
  // apagada em outro celular: sai daqui só se não há mudança esperando para subir
  s.turmas=T.filter(t=>ids.has(t.id)||!t.nu||jTurma(t)!==t.nu||(n++,false));
  const w=[],f=[],c=conta();for(const t of s.turmas){const j=jTurma(t);if(j!==t.nu){w.push(poe('turmas/'+t.id,{prof:c.uid,j},true));f.push(()=>{t.nu=j});
    for(const k in t.cods||{}){const g=t.grupos.find(g=>g.id===k);if(!k||g)w.push(poe('convites/'+t.cods[k],conviteDe(c,t,g),true))}}}// o convite mostra o nome atual da turma
  const cx=s.convX||[];for(const k of cx)w.push(tira('convites/'+k));f.push(()=>{s.convX=[]});
  for(const id of s.turmasX||[])w.push(tira('turmas/'+id));
  if(w.length){await grava(w);f.forEach(x=>x());s.turmasX=[];KN.save()}return n}
const ALF='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',novoCod=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(x=>ALF[x%32]).join('');
// o convite é um código por turma e grupo: quem entra por ele já cai no lugar certo
const conviteDe=(c,t,g)=>({prof:c.uid,nome:c.nome,turma:t?t.id:'',grupo:g?g.id:'',tn:t?t.nome:'',gn:g?g.nome:''});
async function convite(t,g,troca){const s=S(),c=conta(),onde=t?(t.cods=t.cods||{}):(c.cods=c.cods||{}),k=g?g.id:'',velho=onde[k];if(velho&&!troca)return velho;
  const cod=novoCod(),w=[poe('convites/'+cod,conviteDe(c,t,g),true)];if(velho)w.push(tira('convites/'+velho));
  await grava(w);onde[k]=cod;s.conta=c;if(!t)await grava([poe('prof/'+c.uid,{j:jProf(c)},true)]);KN.save();logo();return cod}
const jProf=c=>J({nome:c.nome,whats:c.whats||'',cods:c.cods||{}});
const link=cod=>`${CFG.site}?c=${cod}`;
const codDe=s=>{const m=String(s||'').trim().match(/[?&#/]c=([A-Za-z2-9]{8})\b/)||String(s||'').trim().match(/^([A-Za-z2-9]{8})$/);return m?m[1].toUpperCase():''};
const verConvite=cod=>pega('convites/'+cod,true);

/* ---------- sincronizar ---------- */
let rodando=null,deNovo=false,tm=0,estado={em:0,erro:''};
async function volta(){const s=S(),c=conta();let n=0;
  if(c.papel==='aluno'){const a=meu();if(!a)return 0;const d=await pega('alunos/'+c.uid);if(!d)throw new Erro('','SEMDOC');
    n+=await recebe(a,d);if(d.prof!==(c.prof||'')){c.prof=d.prof;n++}
    if(a.nasc){const i=idadeEm(a.nasc,hoje());if(i!==''&&i!==a.idade){a.idade=i;n++}}
    KN.save();n+=await envia(a)?0:0;
    if(c.prof){const[p,t]=await Promise.all([pega('prof/'+c.prof).catch(e=>{if(e.codigo==='REDE')throw e;return null}),a.turma?pega('turmas/'+a.turma).catch(e=>{if(e.codigo==='REDE')throw e;return null}):null]),pj=p&&P(p.j)||{},L=LT(),tt=t?limpaTurma(t._id,t.j):null,novo={nome:L.st(pj.nome,80),whats:L.st(pj.whats,20).replace(/\D/g,''),turma:tt?tt.nome:'',grupo:tt?(tt.grupos.find(g=>g.id===a.grupo)||{}).nome||'':'',mis:tt&&tt.mis&&(!tt.mis.g||tt.mis.g===a.grupo)?tt.mis:null};
      if(J(novo)!==J(c.p)){c.p=novo;n++}}else if(c.p){delete c.p;n++}
    return n}
  for(const u of[...(s.soltar||[])]){try{await grava([{...poe('alunos/'+u,{prof:'',turma:'',grupo:''}),currentDocument:{exists:true}}])}catch(e){if(e.codigo==='REDE')throw e}s.soltar=s.soltar.filter(x=>x!==u);KN.save()}
  n+=await sincTurmas();const L=await todosDe('alunos'),vistos=new Set();
  for(const d of L){vistos.add(d._id);let a=s.athletes.find(x=>x.uid===d._id);
    if(!a){const p=P(d.p)||{},rid=LT().st(p.id,40);a=rid&&s.athletes.find(x=>!x.uid&&(x.id===rid||x.rid===rid));// já tinha vindo pelo WhatsApp: é a mesma pessoa
      if(a)a.uid=d._id;else{a={id:!rid||s.athletes.some(x=>x.id===rid)?KN.uid():rid,nome:LT().st(p.nome,80)||'Sem nome',uid:d._id};if(a.id!==rid&&rid)a.rid=rid;s.athletes.push(a)}a.chegou=KN.now();n++}
    if(a.saiu){delete a.saiu;n++}n+=await recebe(a,d);KN.save()}
  for(const a of s.athletes)if(a.uid&&!a.saiu&&!vistos.has(a.uid)){a.saiu=KN.now();n++}// saiu do professor: nada é apagado sozinho
  for(const a of s.athletes)if(a.uid&&!a.saiu)await envia(a);
  KN.save();return n}
function sinc(){if(!pronta()||!conta()||!root.TREINO)return Promise.resolve(false);if(rodando){deNovo=true;return rodando}
  return rodando=(async()=>{let ok=false,n=0;const antes=J(estado.erro);try{if(logado()!==conta().uid)throw new Erro('','SAIU');n=await volta();estado={em:Date.now(),erro:''};ok=true}
    catch(e){estado={...estado,erro:e.codigo||'ERRO'};if(!e.codigo||!['REDE','SAIU'].includes(e.codigo))console.warn('nuvem',e.codigo,e.message)}
    rodando=null;if(n)KN.save();dispatchEvent(new CustomEvent('kinetra:nuvem',{detail:{n,ok,mudou:n>0||antes!==J(estado.erro)}}));if(deNovo){deNovo=false;logo()}return ok})()}
const logo=(ms=1200)=>{clearTimeout(tm);tm=setTimeout(sinc,ms)};

/* ---------- conta neste celular ---------- */
const GUARDA=u=>'ftlab.conta.'+u;
// junta o que já estava no celular com o que a conta tinha guardado aqui: nada se perde
function assume(uid,c){const s=S(),g=le(GUARDA(uid));if(g&&Array.isArray(g.athletes)){const A=new Set(s.athletes.map(a=>a.id)),R=new Set(s.results.map(r=>r.id)),T=new Set((s.turmas||[]).map(t=>t.id));
    const u=new Set(s.athletes.map(a=>a.uid).filter(Boolean));s.athletes.push(...g.athletes.filter(a=>!A.has(a.id)&&!u.has(a.uid)));s.results.push(...(g.results||[]).filter(r=>!R.has(r.id)));s.turmas=[...(s.turmas||[]),...(g.turmas||[]).filter(t=>!T.has(t.id))];s.turmasX=g.turmasX||[];s.apagados=g.apagados||[];
    s.results.sort((p,q)=>p.date<q.date?-1:p.date>q.date?1:0);if(!s.cur)s.cur=g.cur||'';c={...(g.conta||{}),...c}}
  s.conta=c;s.papel=c.papel;if(!KN.save()){delete s.conta;throw Object.assign(new Erro(''),{diz:'A memória do app está cheia. Apague resultados antigos e tente de novo.'})}localStorage.removeItem(GUARDA(uid))}
// sair guarda tudo desta conta à parte; volta inteiro quando a mesma pessoa entrar de novo neste celular
function sair(){const s=S(),c=conta();if(!c)return;localStorage.setItem(GUARDA(c.uid),J(s));localStorage.setItem('ftlab.v1',J({athletes:[],results:[],cur:''}));localStorage.removeItem(SESS)}
async function quemSou(uid){const[a,p]=await Promise.all([pega('alunos/'+uid),pega('prof/'+uid)]);return p?{papel:'personal',d:p}:a?{papel:'aluno',d:a}:null}
async function criaProf(nome,whats){const uid=logado(),c={uid,papel:'personal',nome,whats,cods:{}};await grava([poe('prof/'+uid,{j:jProf(c)},true)]);return c}
/* ok = o que foi autorizado, por quem e quando; fica com o cadastro */
async function criaAluno(a,conv,ok){const uid=logado(),d={p:perfil(a),x:ficha(a),ok:J(ok),prof:conv?conv.prof:'',turma:conv?conv.turma:'',grupo:conv?conv.grupo:'',conv:conv?conv._id:''};await grava([poe('alunos/'+uid,d,true)]);
  return{uid,papel:'aluno',nome:a.nome,prof:d.prof,p:conv?{nome:conv.nome,whats:'',turma:conv.tn,grupo:conv.gn,mis:null}:undefined}}
function ligaAluno(a,uid){a.uid=uid;a.pe=perfil(a);a.xe=ficha(a);a.ve=lugar(a)}
async function entraProf(conv){const c=conta(),d=await pega('alunos/'+c.uid);// outro professor: a confirmação do anterior não vale
  const o={p:d.p,x:d.x,ok:d.ok,prof:conv?conv.prof:'',turma:conv?conv.turma:'',grupo:conv?conv.grupo:'',conv:conv?conv._id:''};await grava([poe('alunos/'+c.uid,o,true)]);
  const a=meu();c.prof=o.prof;c.p=conv?{nome:conv.nome,whats:'',turma:conv.tn,grupo:conv.gn,mis:null}:undefined;if(a){a.turma=o.turma;a.grupo=o.grupo;a.ve=lugar(a);delete a.conf}KN.save();logo(100)}
async function apagaConta(senha,email){const c=conta();await entrar(email,senha);if(logado()!==c.uid)throw Object.assign(new Erro(''),{diz:'Este e-mail é de outra conta.'});const w=[];
  if(c.papel==='aluno'){for(const col of['res','log','dia'])for(const d of await desde(c.uid,col,''))w.push(tira(`alunos/${c.uid}/${col}/${d._id}`));w.push(tira(`alunos/${c.uid}/tr/atual`));for(let i=0;i<w.length;i+=150)await grava(w.slice(i,i+150));await grava([tira('alunos/'+c.uid)])}
  else{for(const t of await todosDe('turmas')){w.push(tira('turmas/'+t._id));const x=limpaTurma(t._id,t.j);for(const k in x.cods)w.push(tira('convites/'+x.cods[k]))}for(const k in c.cods||{})w.push(tira('convites/'+c.cods[k]));for(let i=0;i<w.length;i+=150)await grava(w.slice(i,i+150));await grava([tira('prof/'+c.uid)])}
  await idt('delete',{idToken:await chave()});localStorage.removeItem(SESS);
  for(const a of S().athletes)for(const k of['uid','at','pe','xe','ve','saiu','conf','confP'])delete a[k];for(const r of S().results)delete r.nu;delete S().conta;S().apagados=[];KN.save()}
// o que está no celular também é apagado no servidor e no outro celular
function apagou(r){const a=S().athletes.find(x=>x.id===r.aid),c=conta();if(!a||!a.uid||!c||c.papel==='personal'&&!r.prof&&r.nu)return;if(r.nu)(S().apagados=S().apagados||[]).push({uid:a.uid,id:r.id});KN.save();logo()}

// tirar um atleta da lista: o professor deixa de receber dele; o aluno não pode tirar a própria conta por aqui
function removeu(id){const a=S().athletes.find(x=>x.id===id),c=conta();if(!a||!a.uid||!c)return true;if(c.papel==='aluno'){if(a.uid!==c.uid)return true;KN.toast('Este é o cadastro da sua conta. Para apagar, abra Conta');return false}
  if(!a.saiu)(S().soltar=S().soltar||[]).push(a.uid);logo();return true}

root.NUVEM={CFG,TERMO,pronta,conta,logado,criar,entrar,esqueci,diz,quemSou,criaProf,criaAluno,ligaAluno,entraProf,assume,sair,apagaConta,apagou,removeu,sinc,logo,fila,meu,estado:()=>estado,convite,link,codDe,verConvite,idadeEm,limpaTurma,P,jProf,doA,Erro};
if(root.addEventListener){addEventListener('online',()=>logo(300));addEventListener('kinetra:resultado',()=>logo());
  root.document&&document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-estado.em>20000)logo(300)});
  setInterval(()=>{if(root.document&&!document.hidden&&conta()&&Date.now()-estado.em>(conta().papel==='personal'?150000:90000))sinc()},30000);
  addEventListener('DOMContentLoaded',()=>logo(600))}
})(typeof window!=='undefined'?window:globalThis);
