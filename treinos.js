/* Kinetra · Treino individual (versões 40 e 41)
   Aluno: vê o resultado, pede o treino, recebe o treino e marca o que fez.
   Personal: recebe os resultados de cada aluno, monta o treino à mão e envia.
   Sem servidor: os dados vão e voltam numa mensagem de WhatsApp que termina com um código (KNT1…).
   Tudo fica no atleta (S.athletes): ped = pedido do aluno; tr = treino; env = quando o personal enviou;
   mod = mudou depois do envio; pago = data do pagamento; log = treinos feitos; and = treino em andamento;
   rid = id do atleta no celular do aluno, quando os cadastros foram juntados. */
(function(){'use strict';
/* ===== dados do serviço: trocar aqui ===== */
const SERV={
  personal:'Andrews',
  whats:'',// número com DDD, só dígitos. Vazio: o WhatsApp abre e o aluno escolhe o contato
  preco:''};// ex.: 'R$ 100 por mês'. Vazio: o valor é combinado na conversa

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(s,r=document)=>r.querySelector(s);
const f1=x=>(+x).toFixed(1).replace('.',',');
const dm=s=>/^\d{4}-\d\d-\d\d/.test(s||'')?s.slice(8,10)+'/'+s.slice(5,7):'';
const S=()=>KN.S(),cur=()=>KN.curA(),hoje=()=>KN.now().slice(0,10);
// quem nunca escolheu: um atleta só = celular de aluno; vários = celular de quem avalia
// nome de quem monta o treino: o professor da conta, se houver
const nuv=()=>window.NUVEM&&NUVEM.conta(),quem=()=>{const c=nuv();return c?c.papel==='personal'?c.nome:c.p&&c.p.nome||'o professor':SERV.personal};
const comProf=a=>{const c=nuv();return!!(c&&c.papel==='aluno'&&c.prof&&a&&a.uid===c.uid)},ligado=a=>{const c=nuv();return!!(c&&c.papel==='personal'&&a&&a.uid&&!a.saiu)};
const papel=()=>S().papel||(S().athletes.length>1?'personal':'aluno');

/* ---------- código que viaja no WhatsApp ---------- */
const MAXB=300000;// limite do conteúdo aberto (código malfeito não trava o app)
const crc=b=>{let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xEDB88320:0)}return(~c>>>0).toString(16).padStart(8,'0')};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s).replace(/=+$/,'')};
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function passa(u,T){const rd=new Blob([u]).stream().pipeThrough(T).getReader(),out=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;n+=value.length;if(n>MAXB){rd.cancel();throw new Error('grande')}out.push(value)}
  return new Uint8Array(await new Blob(out).arrayBuffer())}
async function codifica(o){let u=new TextEncoder().encode(JSON.stringify(o)),t='p';
  if(typeof CompressionStream!=='undefined'){u=await passa(u,new CompressionStream('deflate'));t='z'}
  return`KNT1${t}.${crc(u)}.${b64(u)}`}
async function decodifica(txt){const re=/KNT1([zp])\.([0-9a-f]{8})\.([A-Za-z0-9+/]+)/,all=String(txt||'');
  if(!/KNT1/.test(all))throw new Error('Não achei o código na mensagem. Copie a mensagem inteira e cole aqui.');
  for(const s of[all,all.replace(/\s+/g,'')]){const m=re.exec(s);if(!m)continue;
    let u;try{u=un64(m[3])}catch(e){continue}
    if(crc(u)!==m[2])continue;
    if(m[1]==='z'){if(typeof DecompressionStream==='undefined')throw new Error('Este celular precisa atualizar o Android System WebView (Play Store) para abrir o código.');u=await passa(u,new DecompressionStream('deflate'))}
    return JSON.parse(new TextDecoder().decode(u))}
  throw new Error('O código veio cortado. Copie a mensagem inteira e cole de novo.')}

/* ---------- limpeza do que chega de fora: tipos certos, tamanho limitado, sem HTML ---------- */
const st=(x,n=200)=>x==null||typeof x==='object'?'':String(x).replace(/[<>]/g,'').slice(0,n);
const nu=(x,a,b)=>{const v=+x;return Number.isFinite(v)&&v>=a&&v<=b?v:''};
const li=(x,n)=>(Array.isArray(x)?x:[]).filter(y=>y&&typeof y==='object').slice(0,n);
const VAL=['media_cm','medida','classificacao','grupo','metodo','tipo','variacao_pct','direita_cm','esquerda_cm','assimetria_pct','assimetria_nivel','assimetria_real','variacao_dir_pct','variacao_esq_pct',
  'saltos_cm','saltos_direita_cm','saltos_esquerda_cm','dois_pes_cm','perna_forte','conferir','distancia_m','tempo_s','nivel','vo2max','altura_cm','envergadura_cm','alcance_em_pe_cm','alcance_cm',
  'norma','voo_media_ms','alcance_em_pe_real_cm','salto_cm','salto_alcance_cm','voo_ms','parciais_m','precisao_gps_m','cadencia_ppm','passos_s','voo_cm','saltos_pouso_baixo'];// o resultado do aluno abre inteiro no celular do personal
const TESTES=['salto','medidas','sprint','leger','ir1','ir2','cooper'];
const limpaVals=v=>{const o={};if(v&&typeof v==='object')for(const k of VAL)if(v[k]!==undefined&&v[k]!=='')o[k]=typeof v[k]==='number'&&Number.isFinite(v[k])?v[k]:st(v[k],80);return o};
const limpaRes=r=>({id:st(r.id,40),test:TESTES.includes(r.test)?r.test:'',date:st(r.date,16),summary:st(r.summary,300),values:limpaVals(r.values)});
const limpaPed=p=>p&&typeof p==='object'?{d:st(p.d,16),obj:st(p.obj,80),dias:st(p.dias,20),local:st(p.local,80),dor:st(p.dor,400),obs:st(p.obs,400),tel:st(p.tel,20).replace(/\D/g,'')}:null;
const limpaLog=l=>({id:st(l.id,40),d:st(l.d,16),n:st(l.n,60),f:nu(l.f,0,99)||0,t:nu(l.t,0,99)||0,c:st(l.c,600),esf:nu(l.esf,0,10),o:st(l.o,400)});
const limpaTr=t=>({id:st(t.id,40),nome:st(t.nome,80),obj:st(t.obj,200),sem:nu(t.sem,1,52),dias:st(t.dias,40),ini:st(t.ini,10),obs:st(t.obs,1500),d:st(t.d,16),de:st(t.de,60),
  ses:li(t.ses,10).map(s=>({n:st(s.n,60),it:li(s.it,30).map(i=>({e:st(i.e,80),s:st(i.s,10),r:st(i.r,40),c:st(i.c,40),d:st(i.d,40),o:st(i.o,300)}))}))});

/* ---------- mensagens ---------- */
// os 3 últimos resultados de cada teste (o salto separa por tipo e método; o sprint, por distância), para a mensagem não ficar grande
const grupo=r=>[r.test,(r.values||{}).tipo||'',(r.values||{}).medida||'',r.test==='sprint'?(r.values||{}).distancia_m||'':''].join('|');
const doAtleta=a=>S().results.filter(r=>r.aid===a.id);
function porTeste(a){const g=new Map();for(const r of doAtleta(a)){const k=grupo(r);if(!g.has(k))g.set(k,[]);g.get(k).push(r)}return[...g.values()]}
async function msgAluno(a){
  const rs=porTeste(a).flatMap(L=>L.slice(-3)),ult=porTeste(a).map(L=>L.at(-1));
  const cod=await codifica({t:'r',a:{id:a.id,nome:a.nome,idade:a.idade,sexo:a.sexo,est:a.est,massa:a.massa,alc:a.alc},ped:a.ped||null,
    rs:rs.map(r=>({id:r.id,test:r.test,date:r.date,summary:r.summary,values:limpaVals(r.values)})),log:(a.log||[]).slice(-20)});
  const p=a.ped;return[`KINETRA · ${a.nome}`,p?`Quero meu treino individual. Objetivo: ${p.obj}. ${p.dias} por semana, ${p.local}.`:'Meus resultados',
    '',...ult.map(r=>`${KN.TN[r.test]||r.test} (${dm(r.date)}): ${r.summary}`),...(a.log&&a.log.length?[`Treinos feitos: ${a.log.length}`]:[]),
    '','Código para o app do personal:',cod].join('\n')}
async function msgPersonal(a,t){const cod=await codifica({t:'t',aid:a.rid||a.id,nome:a.nome,tr:t});
  return[`KINETRA · Treino de ${a.nome}`,`${t.nome}${t.sem?` · ${t.sem} semanas`:''}`,'','Copie esta mensagem inteira e cole no app Kinetra, em Treino > Recebi meu treino.','',cod].join('\n')}
const fone=n=>{n=String(n||'').replace(/\D/g,'');return n.length===10||n.length===11?'55'+n:n};
function whats(num,txt){const u=`https://wa.me/${fone(num)}?text=${encodeURIComponent(txt)}`;
  // no APK a página não abre janela: o endereço de fora é entregue ao Android, que abre o WhatsApp
  if(/; wv\)|TFApp\//.test(navigator.userAgent))location.href=u;else if(!window.open(u,'_blank'))location.href=u}

/* ---------- receber ---------- */
let espera=null;// resultados de um aluno com o mesmo nome de um já cadastrado: pergunta antes de juntar
function guardaAluno(o,alvo){const d={nome:st(o.a.nome,80)||'Sem nome',idade:nu(o.a.idade,3,110),sexo:['F','M'].includes(o.a.sexo)?o.a.sexo:'',est:nu(o.a.est,80,230),massa:nu(o.a.massa,10,300),alc:nu(o.a.alc,100,320)},rid=st(o.a.id,40);
  let a=alvo;
  if(a){const n={};for(const k in d)n[k]=d[k]||a[k]||'';if(a.id!==rid)a.rid=rid;KN.aUpdate(a,n)}
  else{a={id:S().athletes.some(x=>x.id===rid)?KN.uid():rid,...d};if(a.id!==rid)a.rid=rid;S().athletes.push(a)}
  const ped=limpaPed(o.ped);if(ped)a.ped=ped;
  const tem=new Set((a.log||[]).map(l=>l.id));a.log=[...(a.log||[]),...li(o.log,60).map(limpaLog).filter(l=>l.id&&!tem.has(l.id))].sort((x,y)=>x.d<y.d?-1:1);
  const ids=new Set(S().results.map(r=>r.id)),novos=li(o.rs,60).map(limpaRes).filter(r=>r.id&&r.test&&!ids.has(r.id));
  for(const r of novos)S().results.push({...r,aid:a.id});
  S().results.sort((x,y)=>x.date<y.date?-1:x.date>y.date?1:0);
  S().papel='personal';S().cur=a.id;espera=null;const ok=KN.save();KN.sync();location.hash='aluno';render();
  if(ok)KN.toast(novos.length?`${a.nome}: ${novos.length} resultado${novos.length===1?' novo':'s novos'}`:`${a.nome}: dados atualizados`)}
function guardaTreino(o){let a=S().athletes.find(x=>x.id===st(o.aid,40)||x.rid===st(o.aid,40))||cur();
  if(!a){a={id:st(o.aid,40)||KN.uid(),nome:st(o.nome,80)||'Aluno'};S().athletes.push(a)}
  a.tr=limpaTr(o.tr);delete a.and;S().cur=a.id;const ok=KN.save();KN.sync();render();if(ok)KN.toast('Treino recebido')}
async function receber(txt){try{const o=await decodifica(txt);
    if(o&&o.t==='r'&&o.a&&o.a.id){const id=st(o.a.id,40),ja=S().athletes.find(x=>x.id===id||x.rid===id),nm=st(o.a.nome,80).trim().toLowerCase();
      const igual=!ja&&S().athletes.find(x=>x.nome.trim().toLowerCase()===nm);
      if(ja&&papel()==='aluno')throw new Error('Esta é a sua própria mensagem de resultados. Cole aqui a que o personal mandou.');
      if(igual){espera={o,a:igual};S().papel='personal';KN.save();render();scrollTo(0,0)}else guardaAluno(o,ja)}
    else if(o&&o.t==='t'&&o.tr)guardaTreino(o);
    else throw new Error('Este código não é de treino nem de resultados.')}
  catch(e){KN.toast(/^[A-ZÉ]/.test(e.message)&&!/JSON|token/i.test(e.message)?e.message:'Não consegui abrir o código. Copie a mensagem inteira e cole de novo.')}}

/* ---------- pedaços de tela ---------- */
const opt=(L,v)=>L.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
const campo=(rot,html)=>`<label class="f">${rot}${html}</label>`;
/* palco preto com o atleta em movimento, a mesma linguagem da abertura do app */
const palco=(pre,tit,dentro)=>`<div class="palco tpal"><canvas data-tf aria-hidden="true"></canvas><div class="tpt"><small>${pre}</small><h2 class="metal">${tit}</h2></div>${dentro}</div>`;
const vazio=palco('Treino individual','Comece pelo seu cadastro','<p class="tpx">Cadastre nome, idade, sexo e estatura. Depois faça os testes e peça seu treino.</p><a class="btn tb1" href="#atletas">Fazer cadastro</a>');
const colar=(tit,nota,bt,ab=true)=>`<details class="card tcol"${ab?' open':''}><summary>${tit}</summary><p class="note">${nota}</p><textarea id="tCola" rows="2" placeholder="Cole a mensagem aqui" aria-label="${tit}"></textarea><div class="row"><button class="pri" data-t="cola">${bt}</button></div></details>`;
// o último resultado de cada teste; cada linha abre o resultado completo
function resultados(a){const U=porTeste(a).map(L=>L.at(-1)).sort((x,y)=>x.date<y.date?1:-1),R=window.RES;if(!U.length)return'<div class="card"><p class="note" style="margin:0">Nenhum resultado ainda.</p></div>';
  return R&&R.linhas?R.linhas(U,a):`<div class="card">${U.map(r=>`<p><b>${esc(KN.TN[r.test]||r.test)}</b> · ${esc(dm(r.date))}<br>${esc(r.summary)}</p>`).join('')}</div>`}
const focos=a=>{const R=window.RES;return R&&R.focos&&doAtleta(a).length?R.focos(null,R.qualidades(a,S().results),a):[]};
const listaF=F=>`<ol class="tfo">${F.map(f=>`<li style="--c:var(--c-${f.cor})"><b>${esc(f.t)}</b><span>${esc(f.d)}</span></li>`).join('')}</ol>`;
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const feitos=(a,n=10)=>{const L=(a.log||[]).slice(-n).reverse();return L.length?`<div class="card tfe">${L.map(l=>`<div><i aria-hidden="true"><b>${esc(String(+l.d.slice(8,10)||''))}</b>${MES[+l.d.slice(5,7)-1]||''}</i><p><b>${esc(l.n)}</b><span>${l.f} de ${l.t} exercícios${l.esf!==''?` · esforço ${l.esf} de 10`:''}</span>${l.c?`<small>Cargas: ${esc(l.c)}</small>`:''}${l.o?`<small>“${esc(l.o)}”</small>`:''}</p></div>`).join('')}</div>`:'<div class="card"><p class="note" style="margin:0">Nenhum treino marcado ainda.</p></div>'};
const trocaPapel=p=>nuv()?'':`<div class="row" style="justify-content:center"><button data-t="papel" data-v="${p==='personal'?'aluno':'personal'}" class="tlink">${p==='personal'?'Este celular é de um aluno':'Sou o personal'}</button></div>`;

/* ---------- aluno ---------- */
let form=false,ses=0;
const OBJ=['Saltar mais alto','Ganhar velocidade','Ganhar força e massa muscular','Melhorar o fôlego','Emagrecer','Melhorar no meu esporte','Saúde e condicionamento'];
const LOC=['academia completa','em casa, com pesos','em casa, sem equipamento','quadra ou campo'];
const COMO=()=>`<div class="sh"><h3>Como funciona</h3></div><ol class="card tcomo"><li><b>Você faz os testes</b><span>O app mostra onde você está em cada qualidade.</span></li><li><b>${esc(quem())} monta o treino</b><span>Exercício por exercício, para o seu objetivo e o lugar onde você treina.</span></li><li><b>Você treina e testa de novo</b><span>Marca o que fez, anota as cargas e vê no gráfico o quanto subiu.</span></li></ol>`;
function oferta(a){const n=doAtleta(a).length,F=focos(a);
  return palco('Treino individual',n?'Feito para os seus resultados':'Primeiro o teste, depois o treino',
    (F.length?`<p class="tpx">Pelos seus testes, o treino começa por aqui:</p>${listaF(F)}`:`<p class="tpx">${n?`${esc(quem())} olha seus testes, monta cada exercício e envia para este app.`:'O personal monta cada exercício em cima dos seus números. Faça pelo menos um teste antes.'}</p>`)+
    (n?`<button class="tb1" data-t="form">Quero meu treino</button><p class="tpq">${SERV.preco?esc(SERV.preco):`Valor combinado direto com ${esc(quem())}`}</p>`:'<a class="btn tb1" href="#inicio">Escolher um teste</a>'))+COMO()}
function pedido(a){const p=a.ped||{};return`<div class="oi"><h2>Seu pedido</h2><p>${esc(quem())} recebe estas respostas junto com os seus resultados.</p></div><form class="card tform" id="tPed">
    ${campo('Objetivo',`<select name="obj">${opt(OBJ,p.obj)}</select>`)}
    ${campo('Quantos dias por semana',`<select name="dias">${opt(['2 dias','3 dias','4 dias','5 dias','6 dias'],p.dias||'3 dias')}</select>`)}
    ${campo('Onde vai treinar',`<select name="local">${opt(LOC,p.local)}</select>`)}
    ${campo('Dor, lesão ou problema de saúde',`<textarea name="dor" rows="2" maxlength="400" placeholder="Se não tiver, deixe em branco">${esc(p.dor)}</textarea>`)}
    ${campo('Mais alguma coisa',`<textarea name="obs" rows="2" maxlength="400" placeholder="Esporte, horário, experiência com treino">${esc(p.obs)}</textarea>`)}
    ${campo('Seu WhatsApp com DDD',`<input name="tel" type="tel" inputmode="tel" autocomplete="tel" value="${esc(p.tel)}">`)}
    <label class="tck"><input type="checkbox" name="ok" required><span>Autorizo o envio dos meus dados, resultados e respostas ao personal, só para montar meu treino. Se tenho menos de 18 anos, meu responsável autorizou.</span></label>
    <div class="row"><button class="go" type="submit">${comProf(a)?'Enviar o pedido':'Enviar pelo WhatsApp'}</button></div><div class="row"><button type="button" data-t="formx">Cancelar</button></div></form>`}
function treinoAluno(a){const t=a.tr;ses=Math.min(ses,Math.max(0,t.ses.length-1));const s=t.ses[ses];if(!s)return'<div class="card"><p class="note">Este treino veio sem exercícios. Avise o personal.</p></div>';
  const an=a.and&&a.and.tr===t.id&&a.and.i===ses?a.and:{ok:{},c:{}};let sem='';
  if(t.sem&&/^\d{4}-\d\d-\d\d$/.test(t.ini)){const w=Math.floor((new Date(hoje()+'T12:00')-new Date(t.ini+'T12:00'))/6048e5)+1;sem=w<1?`começa em ${dm(t.ini)}`:w>t.sem?`${t.sem} semanas concluídas: hora do reteste`:`semana ${w} de ${t.sem}`}else if(t.sem)sem=`${t.sem} semanas`;
  // semanas: uma barra por semana, até a de hoje
  const w=t.sem&&/^\d{4}-\d\d-\d\d$/.test(t.ini)?Math.floor((new Date(hoje()+'T12:00')-new Date(t.ini+'T12:00'))/6048e5)+1:0,bar=w>0&&t.sem<=26?`<div class="tsem" aria-hidden="true">${Array.from({length:t.sem},(_,i)=>`<i class="${i+1<w?'f':i+1===w?'h':''}"></i>`).join('')}</div>`:'';
  return palco(t.de?`Treino por ${esc(t.de)}`:'Meu treino',esc(t.nome||'Treino individual'),`${t.obj||t.dias?`<p class="tpx">${[t.obj,t.dias].filter(Boolean).map(esc).join(' · ')}</p>`:''}${bar}${sem?`<p class="tpq e">${esc(sem[0].toUpperCase()+sem.slice(1))}</p>`:''}`)+`
    ${t.obs?`<div class="card"><p class="lbl">Recado do personal</p><p style="margin:0;white-space:pre-line">${esc(t.obs)}</p></div>`:''}
    <div class="seg tses">${t.ses.map((x,i)=>`<button data-t="ses" data-i="${i}" aria-pressed="${i===ses}">${esc(x.n||'Treino '+(i+1))}</button>`).join('')}</div>
    <div class="card" id="tFaz">${s.it.length?`<div class="tpg"><p><b>0</b> de ${s.it.length} ${s.it.length===1?'exercício':'exercícios'}</p><div><i></i></div></div>`:''}${s.it.map((x,i)=>`<div class="tex"><label class="tck"><input type="checkbox" data-ok="${i}"${an.ok[i]?' checked':''}><span><b>${esc(x.e)}</b><span class="tsr">${[x.s&&x.r?`${x.s} × ${x.r}`:x.s||x.r,x.c&&'carga '+x.c,x.d&&'descanso '+x.d].filter(Boolean).map(esc).join(' · ')}</span>${x.o?`<span class="note">${esc(x.o)}</span>`:''}</span></label><input data-cg="${i}" value="${esc(an.c[i])}" maxlength="20" placeholder="carga usada" aria-label="Carga usada em ${esc(x.e)}"></div>`).join('')||'<p class="note">Sem exercícios neste treino.</p>'}
      <div class="tform" style="margin-top:14px">${campo('Esforço de 0 a 10',`<select id="tEsf"><option value="">—</option>${Array.from({length:11},(_,i)=>`<option${an.esf===String(i)?' selected':''}>${i}</option>`).join('')}</select>`)}${campo('Comentário para o personal',`<textarea id="tCom" rows="2" maxlength="400" placeholder="Dor, dificuldade, o que sentiu">${esc(an.o)}</textarea>`)}</div>
      <div class="row"><button class="go" data-t="fim">Concluir treino</button></div></div>`}
function telaAluno(){const a=cur();if(!a)return vazio+colar('Recebi meu treino','Copie a mensagem inteira que o personal mandou e cole aqui.','Abrir treino')+trocaPapel('aluno');
  if(form)return pedido(a);
  const cp=comProf(a),receb=ab=>cp?'':colar(a.tr?'Recebi um treino novo':'Recebi meu treino','Copie a mensagem inteira que o personal mandou no WhatsApp e cole aqui.','Abrir treino',ab);
  if(a.tr)return treinoAluno(a)+`<div class="sh"><h3>Treinos feitos</h3><span>${(a.log||[]).length}</span></div>${feitos(a,5)}
    <div class="sh"><h3>Meus resultados</h3><a href="#resultados">ver tudo</a></div>${resultados(a)}<div class="row tcheia">${cp?'':'<button class="pri" data-t="manda">Enviar resultados ao personal</button>'}<button data-t="form">Pedir um novo treino</button></div>`+receb(false)+trocaPapel('aluno');
  return(a.ped&&cp?palco('Treino individual','Pedido enviado',`<p class="tpx">Em ${dm(a.ped.d)}. O treino aparece aqui quando ${esc(quem())} mandar.</p><button class="tb2" data-t="form">Mudar o pedido</button>`):a.ped?palco('Treino individual','Pedido feito',`<p class="tpx">Em ${dm(a.ped.d)}. Quando o treino chegar no WhatsApp, copie a mensagem inteira e cole aqui embaixo. Se o pedido não foi enviado, mande de novo.</p><button class="tb1" data-t="manda">Enviar de novo</button><button class="tb2" data-t="form">Mudar o pedido</button>`)+receb(true)
    :oferta(a)+receb(false))+trocaPapel('aluno')}

/* ---------- personal ---------- */
const situ=a=>a.saiu?['Saiu',3]:a.trP?['Esperando internet',1]:a.ped&&(!a.env||a.ped.d>a.env)?['Pedido novo',0]:a.tr&&!a.env?['Rascunho',1]:a.mod?['Mudou, falta enviar',1]:a.env?['Treino enviado '+dm(a.env),3]:['Sem treino',2];
function telaPersonal(){const L=S().athletes.map(a=>({a,s:situ(a)})).sort((x,y)=>x.s[1]-y.s[1]),n=L.filter(x=>x.s[1]===0).length,R=window.RES;
  const mini=a=>{if(!R||!R.qualidades)return'';const q=R.qualidades(a,S().results);return q.Q.some(x=>x.o)?`<span class="mq" aria-hidden="true">${q.Q.map(x=>`<i style="--c:var(--c-${x.cor});--v:${x.nota||(x.o?6:0)}%"></i>`).join('')}</span>`:''};
  const C=window.CONTAS&&CONTAS.telaProf?CONTAS:null,tu=C?C.telaProf():'',lg=!!nuv();
  return`<div class="oi"><h2>Meus alunos</h2><p>${L.length?`${L.length} ${L.length===1?'aluno':'alunos'}${n?`, ${n} com pedido de treino`:''}.`:'Receba os resultados e monte o treino de cada um.'}</p></div>`+
    (espera?`<div class="card tav"><b>Já existe ${esc(espera.a.nome)} neste celular.</b><p class="note" style="margin:4px 0 0">É a mesma pessoa? Se for, os resultados entram no histórico dela.</p><div class="row"><button class="pri" data-t="junta">É a mesma pessoa</button><button data-t="separa">Cadastrar separado</button></div></div>`:'')+
    tu+(lg?'':colar('Receber resultados de um aluno','Copie a mensagem inteira que o aluno mandou no WhatsApp e cole aqui.','Abrir resultados',!C))+
    (C&&L.length?`<div class="sh"><h3>Todos os alunos</h3><span>${L.length}</span></div>`:'')+(L.length?`<div class="card tlist">${L.map(({a,s})=>`<button data-t="abre" data-id="${esc(a.id)}"><i class="av" aria-hidden="true">${esc((a.nome.trim()[0]||'?').toUpperCase())}</i><span><b>${esc(a.nome)}</b><small>${[(x=>`${x} ${x===1?'resultado':'resultados'}`)(doAtleta(a).length),(a.log||[]).length?`${a.log.length} ${a.log.length===1?'treino feito':'treinos feitos'}`:'',a.pago?'pago em '+dm(a.pago):''].filter(Boolean).map(esc).join(' · ')}</small>${mini(a)}</span><em class="${s[1]===0?'n':''}">${esc(s[0])}</em></button>`).join('')}</div>`
      :lg?'':'<div class="card"><p class="note" style="margin:0">Cole aqui em cima a mensagem de um aluno ou cadastre alguém em Atletas.</p></div>')+trocaPapel('personal')}
const novoTr=()=>({id:KN.uid(),nome:'',obj:'',sem:4,dias:'',ini:'',obs:'',de:quem(),ses:[{n:'Treino A',it:[item()]}]});
const item=()=>({e:'',s:'3',r:'10',c:'',d:'',o:''});
function sugestao(){const d=typeof RS!=='undefined'&&KN.relData();if(!d||(!d.bi&&!d.uni))return null;const p=RS.plano(d),t=novoTr();
  t.nome=p.nome;t.sem=6;t.dias='2 dias por semana';
  t.ses=p.fases.map(F=>({n:'Semanas '+F.sem,it:[...F.saltos,...F.forca].map(x=>({e:x.nome,s:String(x.s),r:`${x.r}${x.c?' cada perna':''}`,c:'',d:'',o:RS.EX[x.ex][1]+(x.f?`. 1 série a mais na perna ${p.fraca}`:'')}))}));return t}
const inp=(p,v,ph,x='')=>`<input data-p="${p}" value="${esc(v)}" placeholder="${ph}" aria-label="${ph}" ${x}>`;
function editor(a){const t=a.tr;
  if(!t){const outros=S().athletes.filter(x=>x!==a&&x.tr);
    return`<div class="card"><p class="note" style="margin:0">Escolha por onde começar. Depois você muda tudo.</p><div class="row tini"><button class="pri" data-t="novo">Começar em branco</button>${sugestao()?'<button data-t="sug">Usar a sugestão pelo salto</button>':''}</div>
      ${outros.length?campo('Ou copiar o treino de',`<select id="tCopia"><option value="">Escolha o aluno</option>${outros.map(x=>`<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select>`):''}</div>`}
  return`<div class="card tform" id="tEd">
    ${campo('Nome do treino',inp('nome',t.nome,'Ex.: Força e salto','maxlength="80"'))}
    ${campo('Objetivo',inp('obj',t.obj,'Ex.: saltar mais alto','maxlength="200"'))}
    <div class="t2">${campo('Semanas',inp('sem',t.sem,'4','type="number" inputmode="numeric" min="1" max="52"'))}${campo('Começa em',inp('ini',t.ini,'Data','type="date"'))}</div>
    ${campo('Dias',inp('dias',t.dias,'Ex.: segunda, quarta e sexta','maxlength="40"'))}
    ${campo('Recado para o aluno',`<textarea data-p="obs" rows="3" maxlength="1500" placeholder="Aquecimento, cuidados, como aumentar a carga">${esc(t.obs)}</textarea>`)}</div>
    ${t.ses.map((s,i)=>`<div class="card tses1"><div class="tsh">${inp(`ses.${i}.n`,s.n,'Nome da sessão','maxlength="60"')}<button data-t="dup" data-i="${i}"${t.ses.length>9?' disabled':''}>Duplicar</button><button data-t="delS" data-i="${i}" aria-label="Apagar ${esc(s.n)}">✕</button></div>
      ${s.it.map((x,j)=>{const p=`ses.${i}.it.${j}.`;return`<div class="tit"><div class="tsh">${inp(p+'e',x.e,'Exercício','list="tEx" maxlength="80"')}<button data-t="sobe" data-i="${i}" data-j="${j}" aria-label="Subir ${esc(x.e)}"${j?'':' disabled'}>↑</button><button data-t="delI" data-i="${i}" data-j="${j}" aria-label="Apagar ${esc(x.e)}">✕</button></div>
        <div class="t4">${campo('Séries',inp(p+'s',x.s,'3','inputmode="numeric" maxlength="10"'))}${campo('Repetições',inp(p+'r',x.r,'10','maxlength="40"'))}${campo('Carga',inp(p+'c',x.c,'20 kg','maxlength="40"'))}${campo('Descanso',inp(p+'d',x.d,'60 s','maxlength="40"'))}</div>
        ${inp(p+'o',x.o,'Observação (como fazer)','maxlength="300"')}</div>`}).join('')}
      <div class="row"><button data-t="maisI" data-i="${i}"${s.it.length>29?' disabled':''}>+ Exercício</button></div></div>`).join('')}
    <div class="row"><button data-t="maisS"${t.ses.length>9?' disabled':''}>+ Sessão de treino</button><button data-t="limpa">Apagar treino</button></div>
    <div class="card"><p class="note" id="tSit" style="margin:0">${textoSit(a)}</p><div class="row"><button class="go" data-t="envia">${ligado(a)?'Enviar para o aluno':'Enviar pelo WhatsApp'}</button></div>${ligado(a)?grupoBt(a):'<div class="row"><button data-t="copia">Copiar a mensagem</button></div>'}</div>`}
const grupoBt=a=>{const o=CONTAS.outros(a);return o?`<div class="row"><button data-t="enviaG">Enviar também para ${esc(o.nome)} (mais ${o.L.length})</button></div>${o.tem?`<p class="note" style="margin:0">${o.tem===1?'1 deles já tem treino, que será trocado':o.tem+' deles já têm treino, que será trocado'} por este.</p>`:''}`:''};
const textoSit=a=>a.trP?'Salvo. Vai para o aluno assim que houver internet.':a.mod&&a.env?`Você mudou o treino depois do envio de ${dm(a.env)}. Envie de novo para o aluno receber.`:a.env?`Enviado em ${dm(a.env)}.`:'O rascunho fica salvo neste celular. O aluno só recebe quando você enviar.';
function telaDoAluno(){const a=cur();if(!a)return'<div class="card"><p class="note" style="margin:0">Escolha o aluno no topo ou em Treino.</p></div>';const p=a.ped;
  const R=window.RES,F=focos(a);
  return(R&&R.topo?R.topo(a):`<div class="oi"><h2>${esc(a.nome)}</h2></div>`)+(window.CONTAS&&CONTAS.sobreAluno?CONTAS.sobreAluno(a):'')+
    (p?`<div class="sh"><h3>Pedido</h3><span>${dm(p.d)}</span></div><div class="card"><table><tbody>${[['Objetivo',p.obj],['Dias',p.dias],['Onde',p.local],['Dor ou lesão',p.dor||'Nenhuma informada'],['Observação',p.obs],['WhatsApp',p.tel]].filter(x=>x[1]).map(([k,v])=>`<tr><td class="note" style="width:34%">${k}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>`:'')+
    (F.length?`<div class="sh"><h3>O que trabalhar</h3></div><div class="card">${listaF(F)}<p class="note" style="margin:10px 0 0">São pontos de partida pelos resultados. Você decide o treino.</p></div>`:'')+
    `<div class="sh"><h3>Resultados</h3>${doAtleta(a).length?'<a href="#resultados">ver tudo</a>':''}</div>${resultados(a)}
    <div class="sh"><h3>Treino de ${esc(a.nome)}</h3></div>${editor(a)}
    <div class="sh"><h3>Treinos feitos</h3><span>${(a.log||[]).length}</span></div>${feitos(a)}
    <div class="card"><label class="tck"><input type="checkbox" id="tPago"${a.pago?' checked':''}><span><b>${a.pago?'Pago em '+dm(a.pago):'Pagamento recebido'}</b><span class="note">Só um lembrete seu. O aluno não vê.</span></span></label></div>`}

/* ---------- desenho ---------- */
let figs=[],antes='';
function render(){const e1=$('#tBox'),e2=$('#uBox');if(!e1||!window.KN)return;figs.forEach(x=>x&&x.solta());figs=[];const pe=papel()==='personal',b=document.body.dataset.scr;
  e1.innerHTML=b==='treino'?(pe?telaPersonal():telaAluno()):'';e2.innerHTML=b==='aluno'?telaDoAluno():'';
  if(window.FIG)figs=[...e1.querySelectorAll('canvas[data-tf]')].map(c=>FIG.vivo(c,'treino',{c:'#0d0d0e',escuro:true,fx:.8,topo:18,pe:14}));prog();
  const k=b+'|'+S().cur;if(b==='aluno'&&k!==antes&&window.RES&&RES.liga)RES.liga(e2);else e2.classList.remove('anima');antes=k;// a nota só anima ao abrir o aluno, não a cada mudança no treino
  const n=S().athletes.filter(a=>situ(a)[1]===0).length,a=cur();
  $('#tTile').textContent=pe?'Turmas e alunos':'Meu treino';if(window.CONTAS&&CONTAS.abas)CONTAS.abas();
  $('#tTileS').textContent=pe?'Ver resultados e montar o treino de cada um':a&&a.tr?'Abrir o treino de hoje':`${quem()} monta em cima dos seus resultados`;
  $('#tTileE').textContent=pe?(n?`${n} pedido${n>1?'s':''} para responder`:''):a&&a.tr?a.tr.nome:a&&a.ped?'Pedido feito em '+dm(a.ped.d):''}
const mexeu=a=>{a.mod=true;KN.save();const s=$('#tSit');if(s)s.innerHTML=textoSit(a)};
function prog(){const B=$('#tFaz .tpg');if(!B)return;const C=[...document.querySelectorAll('#tFaz [data-ok]')],n=C.filter(c=>c.checked).length;$('b',B).textContent=n;$('i',B).style.width=n/C.length*100+'%';B.classList.toggle('fim',n===C.length)}
const conf=b=>{if(b.dataset.c==='1')return true;b.dataset.c='1';b.textContent='Confirmar';return false};// 1º toque pergunta, 2º apaga
function tratoPronto(a){const t=a.tr;if(!t.nome.trim()){KN.toast('Dê um nome ao treino');return null}
  const c=limpaTr({...t,d:KN.now(),de:quem()});c.ses.forEach(s=>s.it=s.it.filter(i=>i.e.trim()));c.ses=c.ses.filter(s=>s.it.length);
  if(!c.ses.length){KN.toast('Coloque pelo menos um exercício');return null}return c}
const enviado=a=>{a.env=KN.now();a.mod=false;KN.save();render()};
const AC={
  papel:b=>{S().papel=b.dataset.v;form=false;espera=null;KN.save();render();scrollTo(0,0)},
  form:()=>{form=true;render();scrollTo(0,0)},formx:()=>{form=false;render()},
  cola:()=>{const v=$('#tCola').value;if(!v.trim())return KN.toast('Cole a mensagem primeiro');return receber(v)},
  manda:async()=>{const a=cur();if(!a.ped)return AC.form();whats(SERV.whats,await msgAluno(a))},
  ses:b=>{ses=+b.dataset.i;render()},
  fim:()=>{const a=cur(),t=a.tr,s=t.ses[ses],an=and(a),f=s.it.filter((_,i)=>an.ok[i]).length;if(!f)return KN.toast('Marque os exercícios que você fez');
    a.log=[...(a.log||[]),{id:KN.uid(),d:KN.now(),n:s.n||'Treino '+(ses+1),f,t:s.it.length,c:s.it.map((x,i)=>an.c[i]?`${x.e} ${an.c[i]}`:'').filter(Boolean).join(', '),esf:an.esf?+an.esf:'',o:an.o||''}];
    delete a.and;ses=(ses+1)%t.ses.length;if(window.NUVEM)NUVEM.logo(50);if(KN.save())KN.toast('Treino concluído');render();scrollTo(0,0)},
  junta:()=>guardaAluno(espera.o,espera.a),separa:()=>guardaAluno(espera.o,null),
  abre:b=>{S().cur=b.dataset.id;KN.save();if(window.CONTAS&&CONTAS.visto)CONTAS.visto(KN.curA());KN.sync();location.hash='aluno'},
  novo:()=>{const a=cur();a.tr=novoTr();if(a.ped)a.tr.obj=a.ped.obj;mexeu(a);render()},
  sug:()=>{const a=cur();a.tr=sugestao();mexeu(a);render()},
  dup:b=>{const a=cur(),i=+b.dataset.i,c=JSON.parse(JSON.stringify(a.tr.ses[i]));c.n=(c.n+' (cópia)').slice(0,60);a.tr.ses.splice(i+1,0,c);mexeu(a);render()},
  delS:b=>{if(!conf(b))return;const a=cur();a.tr.ses.splice(+b.dataset.i,1);mexeu(a);render()},
  delI:b=>{const a=cur();a.tr.ses[+b.dataset.i].it.splice(+b.dataset.j,1);mexeu(a);render()},
  sobe:b=>{const a=cur(),L=a.tr.ses[+b.dataset.i].it,j=+b.dataset.j;L.splice(j-1,0,...L.splice(j,1));mexeu(a);render()},
  maisI:b=>{const a=cur();a.tr.ses[+b.dataset.i].it.push(item());mexeu(a);render()},
  maisS:()=>{const a=cur();a.tr.ses.push({n:'Treino '+String.fromCharCode(65+a.tr.ses.length),it:[item()]});mexeu(a);render()},
  limpa:b=>{if(!conf(b))return;const a=cur();delete a.tr;delete a.mod;delete a.env;KN.save();render()},
  envia:async()=>{const a=cur(),t=tratoPronto(a);if(!t)return;if(ligado(a)){CONTAS.enviaTreino(a,t);render();return KN.toast(navigator.onLine?'Treino enviado para '+a.nome:'Salvo: vai quando houver internet')}const m=await msgPersonal(a,t);enviado(a);whats(a.ped&&a.ped.tel,m)},
  enviaG:b=>{const a=cur(),t=tratoPronto(a),o=CONTAS.outros(a);if(!t||!o)return;if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent=`Toque de novo: enviar para ${o.L.length+1}`;return}
    for(const x of[a,...o.L]){const c=x===a?t:{...JSON.parse(JSON.stringify(t)),id:KN.uid()};if(x!==a)x.tr=c;CONTAS.enviaTreino(x,c)}render();KN.toast(`Treino enviado para ${o.L.length+1}`)},
  copia:async()=>{const a=cur(),t=tratoPronto(a);if(!t)return;KN.copyText(await msgPersonal(a,t),()=>{enviado(a);KN.toast('Copiado: cole na conversa com o aluno')})},
  ofsim:()=>{const a=cur();form=!!a&&!a.ped&&!a.tr;if(location.hash==='#treino')render();else location.hash='treino'}};
// treino em andamento: guardado a cada toque, para não se perder se o app fechar no meio
function and(a){if(!a.and||a.and.tr!==a.tr.id||a.and.i!==ses)a.and={tr:a.tr.id,i:ses,ok:{},c:{},esf:'',o:''};return a.and}

const CSS=`
#tBox textarea,#uBox textarea{font:500 16px/1.4 var(--ff);padding:12px 14px;border-radius:14px;border:1px solid var(--line2);background:var(--field);color:var(--ink);width:100%;resize:vertical;letter-spacing:0;text-transform:none}
#tBox textarea:focus,#uBox textarea:focus{border-color:var(--acc);outline:none}
.btn.tpri{background:var(--acc);color:var(--on-acc);border-color:var(--acc);text-decoration:none}#uBox a.btn{text-decoration:none}
.tlink{border:0;background:transparent;color:var(--mut);text-decoration:underline;font-size:14px;min-height:44px}
.tpal{padding:22px 20px 20px;margin:0 0 12px}.tpal canvas{position:absolute;right:0;top:0;width:100%;height:208px;z-index:-1;-webkit-mask:linear-gradient(#000 80%,#0000);mask:linear-gradient(#000 80%,#0000)}
.tpt{width:63%;min-height:170px;display:flex;flex-direction:column;justify-content:center;gap:9px}.tpt small{font:700 11.5px/1.4 var(--ff);letter-spacing:.14em;text-transform:uppercase;color:#a8abb1}.tpt h2{margin:0;padding-bottom:3px;font-size:clamp(29px,8.6vw,38px);line-height:.98;overflow-wrap:break-word;text-wrap:balance}
.tpx{margin:18px 0 0;font-size:15.5px;line-height:1.45;color:#dcdde0}.tpq{margin:10px 0 0;text-align:center;font-size:13.5px;color:#a8abb1}.tpq.e{text-align:left;font-size:14.5px;font-weight:700;color:#fff}
.tb1,.tpal .btn.tb1{width:100%;min-height:58px;margin-top:18px;background:#fff;color:#0a0a0a;border-color:#fff;font-size:17.5px;text-decoration:none}.tb2{width:100%;margin-top:9px;background:transparent;color:#fff;border-color:#ffffff57}
.tfo{list-style:none;margin:12px 0 0;padding:0}.tfo li{position:relative;padding:12px 0 12px 22px;border-top:1px solid #ffffff21}.tfo li::before{content:"";position:absolute;left:0;top:18px;width:9px;height:9px;border-radius:50%;background:var(--c)}.tfo b{display:block;font-size:16.5px}.tfo span{font-size:14.5px;line-height:1.42;color:#c4c6ca}
.card .tfo{margin:-6px 0 0}.card .tfo li{border-color:var(--line)}.card .tfo li:first-child{border-top:0}.card .tfo span{color:var(--mut)}
.tcomo{list-style:none;margin:0 0 12px;padding:6px 18px;counter-reset:p}.tcomo li{position:relative;counter-increment:p;padding:14px 0 14px 44px;border-top:1px solid var(--line)}.tcomo li:first-child{border-top:0}.tcomo li::before{content:counter(p);position:absolute;left:0;top:14px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--acc);color:var(--on-acc);font:800 16px var(--fd)}.tcomo b{display:block;font-size:16.5px}.tcomo span{font-size:14.5px;line-height:1.42;color:var(--mut)}
.tcol{margin-top:0;padding:2px 18px}.tcol[open]{padding-bottom:18px}.tcol .note{margin:0 0 10px}.tcol .row{margin-bottom:0}.tcol .row button{flex:1}
.tsem{display:flex;gap:4px;margin-top:16px}.tsem i{flex:1;height:8px;border-radius:4px;background:#ffffff2b}.tsem .f{background:#fff}.tsem .h{background:linear-gradient(90deg,#fff 50%,#ffffff2b 50%)}
.tcheia button{flex:1 1 100%}
.tfe{padding:4px 18px}.tfe>div{display:flex;gap:14px;padding:13px 0;border-top:1px solid var(--line)}.tfe>div:first-child{border-top:0}.tfe i{flex:none;width:48px;height:52px;border-radius:12px;background:var(--pan2);display:grid;place-content:center;justify-items:center;font:600 12px/1.1 var(--ff);color:var(--mut)}.tfe i b{font:800 21px/1.05 var(--fd);font-stretch:80%;color:var(--ink)}.tfe p{margin:0;min-width:0;display:grid;gap:3px;align-content:center}.tfe p b{font-size:16px}.tfe span{font-size:14.5px}.tfe small{font-size:13.5px;line-height:1.4;color:var(--mut);overflow-wrap:anywhere}
#tBox .sh a,#uBox .sh a{font:600 13.5px var(--ff);color:var(--mut);text-underline-offset:3px}
.tpg{display:flex;align-items:center;gap:14px;margin:0 0 6px;padding-bottom:14px;border-bottom:1px solid var(--line)}.tpg p{margin:0;font-size:14.5px;color:var(--mut);white-space:nowrap}.tpg b{font:800 27px/1 var(--fd);font-stretch:80%;color:var(--ink)}.tpg div{flex:1;height:10px;border-radius:0 5px 5px 0;background:var(--pan2);overflow:hidden}.tpg i{display:block;width:0;height:100%;border-radius:0 5px 5px 0;background:var(--g-vv);transition:width .4s cubic-bezier(.2,.8,.2,1)}
.tform{display:grid;gap:14px}.tform .f{margin:0!important}.tform>.lbl,.tform>.row{margin:0}
.t2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.t4 .f,.t2 .f{margin:0!important}#tBox td,#uBox td{vertical-align:top}.tini button{flex:1 1 100%}.t4{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}@media(min-width:620px){.t4{grid-template-columns:repeat(4,1fr)}}
.tck{display:flex;gap:12px;align-items:flex-start;cursor:pointer;flex:1}.tck>input{flex:none;width:26px;height:26px;min-height:0;padding:0;margin:0;accent-color:var(--acc)}#tFaz .tck>input{appearance:none;-webkit-appearance:none;width:34px;height:34px;border-radius:50%;border:2px solid var(--line2);background:transparent center/20px no-repeat;transition:background-color .15s,border-color .15s}#tFaz .tck>input:checked{border-color:var(--c-vv);background-color:var(--c-vv);background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230a0a0a' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m5 12.5 4.6 4.6L19 7.4'/%3E%3C/svg%3E")}.tck>span{display:flex;flex-direction:column;gap:2px;font-size:15px;line-height:1.4}
.tex{display:flex;gap:10px;align-items:flex-start;padding:14px 0;border-bottom:1px solid var(--line)}.tex:first-child{padding-top:0}.tex b{font-size:17px}.tex>input{flex:none;width:104px;min-height:44px;font-size:14px;padding:0 8px;text-align:center}.tsr{font-weight:600}
.tses{margin:0 0 12px}.tses button{min-height:44px;border-radius:999px;font-size:15px}.tses button[aria-pressed=true]{background:var(--acc);color:var(--on-acc);border-color:var(--acc)}
.tsh{display:flex;gap:8px}.tsh input{flex:1;font-weight:700}.tsh button{flex:none;padding:0 14px;font-size:14px}
.tit{border-top:1px solid var(--line);padding:14px 0;margin-top:14px}
.tlist{padding:6px}.tlist button{display:flex;width:100%;gap:12px;text-align:left;justify-content:flex-start;border:0;background:transparent;padding:10px;min-height:68px}.tlist button+button{border-top:1px solid var(--line);border-radius:0}.tlist span{flex:1;display:flex;flex-direction:column;gap:3px;overflow-wrap:anywhere}.tlist small{font:400 13.5px var(--ff);color:var(--mut)}.tlist .mq{flex:none;flex-direction:row;margin-top:8px}.tlist em{flex:none;max-width:38%;font:700 12px/1.3 var(--ff);padding:5px 10px;border-radius:12px;background:var(--pan2);text-align:center}.tlist em.n{background:var(--acc);color:var(--on-acc)}
.tav{border:2px solid var(--acc)}
`;
const eAluno=()=>papel()!=='personal';
document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);
  const dl=document.createElement('datalist');dl.id='tEx';dl.innerHTML=[...new Set([...(typeof RS!=='undefined'?Object.values(RS.EX).map(x=>x[0]):[]),'Supino reto','Supino inclinado','Desenvolvimento de ombros','Remada curvada','Remada baixa','Puxada na frente','Barra fixa','Flexão de braço','Rosca direta','Tríceps na polia','Elevação lateral','Leg press','Cadeira extensora','Mesa flexora','Levantamento terra','Tiros de 20 m','Tiros de 40 m','Corrida leve','Bicicleta','Mobilidade de quadril'])].map(x=>`<option value="${esc(x)}">`).join('');document.body.appendChild(dl);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b&&!b.disabled&&AC[b.dataset.t]){const r=AC[b.dataset.t](b);if(r&&r.catch)r.catch(x=>{console.error(x);KN.toast('Não deu certo. Tente de novo.')})}});
  $('#tBox').addEventListener('submit',async e=>{if(e.target.id!=='tPed')return;e.preventDefault();const a=cur(),d=Object.fromEntries(new FormData(e.target));if(!a)return;
    const tel=String(d.tel||'').replace(/\D/g,'');if(tel&&tel.length<10)return KN.toast('Confira o WhatsApp: DDD e número');
    a.ped=limpaPed({...d,tel,d:KN.now()});form=false;KN.save();if(comProf(a)){NUVEM.logo(50);render();return KN.toast(navigator.onLine?'Pedido enviado':'Salvo: vai quando houver internet')}const m=await msgAluno(a);render();whats(SERV.whats,m)});
  const guarda=e=>{const a=cur(),el=e.target;if(!a)return;
    if(el.id==='tPago'){a.pago=el.checked?KN.now():'';KN.save();render();return}
    if(el.id==='tCopia'){const o=S().athletes.find(x=>x.id===el.value);if(o&&o.tr&&e.type==='change'){a.tr={...JSON.parse(JSON.stringify(o.tr)),id:KN.uid(),ini:''};mexeu(a);render()}return}
    if(el.dataset.p&&a.tr){const p=el.dataset.p.split('.'),k=p.pop();let o=a.tr;for(const x of p)o=o[x];o[k]=k==='sem'?(+el.value||''):el.value;mexeu(a);return}
    if(!eAluno()||!a.tr)return;const n=and(a);if(el.dataset.ok!==undefined){n.ok[el.dataset.ok]=el.checked;prog()}else if(el.dataset.cg!==undefined)n.c[el.dataset.cg]=el.value;else if(el.id==='tEsf')n.esf=el.value;else if(el.id==='tCom')n.o=el.value;else return;KN.save()};
  for(const id of['#tBox','#uBox'])for(const t of['input','change'])$(id).addEventListener(t,guarda);
  addEventListener('hashchange',()=>{if(location.hash!=='#treino'){form=false;espera=null}render()});
  addEventListener('kinetra:atleta',()=>{form=false;ses=0;render()});
  addEventListener('kinetra:resultado',render);
  render()});
window.TREINO={quem,whats,limpa:{st,nu,li,vals:limpaVals,res:limpaRes,ped:limpaPed,log:limpaLog,tr:limpaTr},codifica,decodifica,msgAluno,msgPersonal,render,papel,SERV};// usado nos testes
})();
