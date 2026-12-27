/* Kinetra · Treino individual (versão 40)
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
const VAL=['media_cm','medida','classificacao','grupo','metodo','tipo','variacao_pct','direita_cm','esquerda_cm','assimetria_pct','assimetria_nivel','assimetria_real','variacao_dir_pct','variacao_esq_pct'];
const TESTES=['salto','medidas','sprint','leger','ir1','ir2'];
const limpaVals=v=>{const o={};if(v&&typeof v==='object')for(const k of VAL)if(v[k]!==undefined&&v[k]!=='')o[k]=typeof v[k]==='number'&&Number.isFinite(v[k])?v[k]:st(v[k],80);return o};
const limpaRes=r=>({id:st(r.id,40),test:TESTES.includes(r.test)?r.test:'',date:st(r.date,16),summary:st(r.summary,300),values:limpaVals(r.values)});
const limpaPed=p=>p&&typeof p==='object'?{d:st(p.d,16),obj:st(p.obj,80),dias:st(p.dias,20),local:st(p.local,80),dor:st(p.dor,400),obs:st(p.obs,400),tel:st(p.tel,20).replace(/\D/g,'')}:null;
const limpaLog=l=>({id:st(l.id,40),d:st(l.d,16),n:st(l.n,60),f:nu(l.f,0,99)||0,t:nu(l.t,0,99)||0,c:st(l.c,600),esf:nu(l.esf,0,10),o:st(l.o,400)});
const limpaTr=t=>({id:st(t.id,40),nome:st(t.nome,80),obj:st(t.obj,200),sem:nu(t.sem,1,52),dias:st(t.dias,40),ini:st(t.ini,10),obs:st(t.obs,1500),d:st(t.d,16),de:st(t.de,60),
  ses:li(t.ses,10).map(s=>({n:st(s.n,60),it:li(s.it,30).map(i=>({e:st(i.e,80),s:st(i.s,10),r:st(i.r,40),c:st(i.c,40),d:st(i.d,40),o:st(i.o,300)}))}))});

/* ---------- mensagens ---------- */
// os 3 últimos resultados de cada teste (o salto separa por tipo e método), para a mensagem não ficar grande
const grupo=r=>[r.test,(r.values||{}).tipo||'',(r.values||{}).medida||''].join('|');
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
const vazio=`<div class="card"><p style="margin:0 0 4px"><b>Comece pelo seu cadastro</b></p><p class="note" style="margin:0">Cadastre seu nome, idade, sexo e estatura. Depois faça os testes e peça seu treino.</p><div class="row"><a class="btn tpri" href="#atletas">Fazer cadastro</a></div></div>`;
const colar=(tit,nota,bt)=>`<div class="card"><p class="lbl">${tit}</p><p class="note" style="margin:0 0 10px">${nota}</p><textarea id="tCola" rows="3" placeholder="Cole a mensagem aqui" aria-label="${tit}"></textarea><div class="row"><button class="pri" data-t="cola">${bt}</button></div></div>`;
function resultados(a){const G=porTeste(a);if(!G.length)return'<p class="note" style="margin:0">Nenhum resultado ainda.</p>';
  return`<table><tbody>${G.map(L=>{const r=L.at(-1),p=L.at(-2),v=r.values||{},w=p&&p.values||{};let ev='';
    if(+v.media_cm>0&&+w.media_cm>0){const d=v.media_cm-w.media_cm;ev=`${d>=0?'+':'−'}${f1(Math.abs(d))} cm desde ${dm(p.date)}`}
    return`<tr><td class="note" style="width:56px">${esc(dm(r.date))}</td><td><b>${esc(KN.TN[r.test]||r.test)}</b><br>${esc(r.summary)}${ev?`<br><span class="note">${esc(ev)}</span>`:''}</td></tr>`}).join('')}</tbody></table>`}
const feitos=(a,n=10)=>{const L=(a.log||[]).slice(-n).reverse();return L.length?`<table><tbody>${L.map(l=>`<tr><td class="note" style="width:56px">${esc(dm(l.d))}</td><td><b>${esc(l.n)}</b> · ${l.f} de ${l.t} exercícios${l.esf!==''?` · esforço ${l.esf}/10`:''}${l.c?`<br><span class="note">Cargas: ${esc(l.c)}</span>`:''}${l.o?`<br><span class="note">“${esc(l.o)}”</span>`:''}</td></tr>`).join('')}</tbody></table>`:'<p class="note" style="margin:0">Nenhum treino marcado ainda.</p>'};
const trocaPapel=p=>`<div class="row" style="justify-content:center"><button data-t="papel" data-v="${p==='personal'?'aluno':'personal'}" class="tlink">${p==='personal'?'Este celular é de um aluno':'Sou o personal'}</button></div>`;

/* ---------- aluno ---------- */
let form=false,ses=0;
const OBJ=['Saltar mais alto','Ganhar velocidade','Ganhar força e massa muscular','Melhorar o fôlego','Emagrecer','Melhorar no meu esporte','Saúde e condicionamento'];
const LOC=['academia completa','em casa, com pesos','em casa, sem equipamento','quadra ou campo'];
function oferta(a){const n=doAtleta(a).length;
  return`<div class="hero tof"><p class="eyebrow">Treino individual</p><h2>Um treino feito para os seus resultados</h2>
    <p>${esc(SERV.personal)} olha seus testes, monta seu treino exercício por exercício e envia para este app.</p>
    <ul><li>Montado por um personal, só para você</li><li>Séries, repetições, cargas e descanso no app</li><li>Refaça os testes e veja o quanto evoluiu</li></ul>
    <p class="tpreco">${SERV.preco?esc(SERV.preco):'Valor combinado direto com o personal'}</p>
    <button class="go" data-t="form">Quero meu treino</button></div>
    ${n?'':'<p class="note">Faça pelo menos um teste antes: é com ele que o personal monta o treino.</p>'}`}
function pedido(a){const p=a.ped||{};return`<form class="card tform" id="tPed"><p class="lbl">Pedido de treino · ${esc(a.nome)}</p>
    ${campo('Objetivo',`<select name="obj">${opt(OBJ,p.obj)}</select>`)}
    ${campo('Quantos dias por semana',`<select name="dias">${opt(['2 dias','3 dias','4 dias','5 dias','6 dias'],p.dias||'3 dias')}</select>`)}
    ${campo('Onde vai treinar',`<select name="local">${opt(LOC,p.local)}</select>`)}
    ${campo('Dor, lesão ou problema de saúde',`<textarea name="dor" rows="2" maxlength="400" placeholder="Se não tiver, deixe em branco">${esc(p.dor)}</textarea>`)}
    ${campo('Mais alguma coisa',`<textarea name="obs" rows="2" maxlength="400" placeholder="Esporte, horário, experiência com treino">${esc(p.obs)}</textarea>`)}
    ${campo('Seu WhatsApp com DDD',`<input name="tel" type="tel" inputmode="tel" autocomplete="tel" value="${esc(p.tel)}">`)}
    <label class="tck"><input type="checkbox" name="ok" required><span>Autorizo o envio dos meus dados, resultados e respostas ao personal, só para montar meu treino. Se tenho menos de 18 anos, meu responsável autorizou.</span></label>
    <div class="row"><button class="go" type="submit">Enviar pelo WhatsApp</button></div><div class="row"><button type="button" data-t="formx">Cancelar</button></div></form>`}
function treinoAluno(a){const t=a.tr;ses=Math.min(ses,Math.max(0,t.ses.length-1));const s=t.ses[ses];if(!s)return'<div class="card"><p class="note">Este treino veio sem exercícios. Avise o personal.</p></div>';
  const an=a.and&&a.and.tr===t.id&&a.and.i===ses?a.and:{ok:{},c:{}};let sem='';
  if(t.sem&&/^\d{4}-\d\d-\d\d$/.test(t.ini)){const w=Math.floor((new Date(hoje()+'T12:00')-new Date(t.ini+'T12:00'))/6048e5)+1;sem=w<1?`começa em ${dm(t.ini)}`:w>t.sem?`${t.sem} semanas concluídas: hora do reteste`:`semana ${w} de ${t.sem}`}else if(t.sem)sem=`${t.sem} semanas`;
  return`<div class="hero tof"><p class="eyebrow">Meu treino${t.de?' · por '+esc(t.de):''}</p><h2>${esc(t.nome||'Treino individual')}</h2><p>${[t.obj,t.dias,sem].filter(Boolean).map(esc).join(' · ')}</p></div>
    ${t.obs?`<div class="card"><p class="lbl">Recado do personal</p><p style="margin:0;white-space:pre-line">${esc(t.obs)}</p></div>`:''}
    <div class="seg tses">${t.ses.map((x,i)=>`<button data-t="ses" data-i="${i}" aria-pressed="${i===ses}">${esc(x.n||'Treino '+(i+1))}</button>`).join('')}</div>
    <div class="card" id="tFaz">${s.it.map((x,i)=>`<div class="tex"><label class="tck"><input type="checkbox" data-ok="${i}"${an.ok[i]?' checked':''}><span><b>${esc(x.e)}</b><span class="tsr">${[x.s&&x.r?`${x.s} × ${x.r}`:x.s||x.r,x.c&&'carga '+x.c,x.d&&'descanso '+x.d].filter(Boolean).map(esc).join(' · ')}</span>${x.o?`<span class="note">${esc(x.o)}</span>`:''}</span></label><input data-cg="${i}" value="${esc(an.c[i])}" maxlength="20" placeholder="carga usada" aria-label="Carga usada em ${esc(x.e)}"></div>`).join('')||'<p class="note">Sem exercícios neste treino.</p>'}
      <div class="tform" style="margin-top:14px">${campo('Esforço de 0 a 10',`<select id="tEsf"><option value="">—</option>${Array.from({length:11},(_,i)=>`<option${an.esf===String(i)?' selected':''}>${i}</option>`).join('')}</select>`)}${campo('Comentário para o personal',`<textarea id="tCom" rows="2" maxlength="400" placeholder="Dor, dificuldade, o que sentiu">${esc(an.o)}</textarea>`)}</div>
      <div class="row"><button class="go" data-t="fim">Concluir treino</button></div></div>`}
function telaAluno(){const a=cur();if(!a)return vazio+colar('Recebi meu treino','Copie a mensagem inteira que o personal mandou e cole aqui.','Abrir treino')+trocaPapel('aluno');
  if(form)return pedido(a);
  const receb=colar(a.tr?'Recebi um treino novo':'Recebi meu treino','Copie a mensagem inteira que o personal mandou no WhatsApp e cole aqui.','Abrir treino');
  if(a.tr)return treinoAluno(a)+`<div class="card"><p class="lbl">Treinos feitos · ${(a.log||[]).length}</p>${feitos(a,5)}</div>
    <div class="card"><p class="lbl">Meus resultados</p>${resultados(a)}<div class="row"><button class="pri" data-t="manda">Enviar resultados ao personal</button></div><div class="row"><button data-t="form">Pedir um novo treino</button></div></div>`+receb+trocaPapel('aluno');
  return(a.ped?`<div class="card"><p style="margin:0"><b>Pedido feito em ${dm(a.ped.d)}</b></p><p class="note" style="margin:4px 0 0">Quando o personal mandar o treino, cole a mensagem dele aqui embaixo. Se a mensagem não foi enviada, mande de novo.</p><div class="row"><button class="pri" data-t="manda">Enviar de novo</button><button data-t="form">Mudar o pedido</button></div></div>`+receb:oferta(a))+
    `<div class="card"><p class="lbl">Meus resultados</p>${resultados(a)}</div>`+(a.ped?'':receb)+trocaPapel('aluno')}

/* ---------- personal ---------- */
const situ=a=>a.ped&&(!a.env||a.ped.d>a.env)?['Pedido novo',0]:a.tr&&!a.env?['Rascunho',1]:a.mod?['Mudou, falta enviar',1]:a.env?['Treino enviado '+dm(a.env),3]:['Sem treino',2];
function telaPersonal(){const L=S().athletes.map(a=>({a,s:situ(a)})).sort((x,y)=>x.s[1]-y.s[1]);
  return(espera?`<div class="card tav"><b>Já existe ${esc(espera.a.nome)} neste celular.</b><p class="note" style="margin:4px 0 0">É a mesma pessoa? Se for, os resultados entram no histórico dela.</p><div class="row"><button class="pri" data-t="junta">É a mesma pessoa</button><button data-t="separa">Cadastrar separado</button></div></div>`:'')+
    colar('Receber resultados de um aluno','Copie a mensagem inteira que o aluno mandou no WhatsApp e cole aqui.','Abrir resultados')+
    `<div class="sh"><h3>Alunos</h3><span>${L.length}</span></div>`+
    (L.length?`<div class="card tlist">${L.map(({a,s})=>`<button data-t="abre" data-id="${esc(a.id)}"><i class="av" aria-hidden="true">${esc((a.nome.trim()[0]||'?').toUpperCase())}</i><span><b>${esc(a.nome)}</b><small>${[`${doAtleta(a).length} resultados`,(a.log||[]).length?`${a.log.length} treinos feitos`:'',a.pago?'pago em '+dm(a.pago):''].filter(Boolean).map(esc).join(' · ')}</small></span><em class="${s[1]===0?'n':''}">${esc(s[0])}</em></button>`).join('')}</div>`
      :'<div class="card"><p class="note" style="margin:0">Cole aqui em cima a mensagem de um aluno ou cadastre alguém em Atletas.</p></div>')+trocaPapel('personal')}
const novoTr=()=>({id:KN.uid(),nome:'',obj:'',sem:4,dias:'',ini:'',obs:'',de:SERV.personal,ses:[{n:'Treino A',it:[item()]}]});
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
    <div class="card"><p class="note" id="tSit" style="margin:0">${textoSit(a)}</p><div class="row"><button class="go" data-t="envia">Enviar pelo WhatsApp</button></div><div class="row"><button data-t="copia">Copiar a mensagem</button></div></div>`}
const textoSit=a=>a.mod&&a.env?`Você mudou o treino depois do envio de ${dm(a.env)}. Envie de novo para o aluno receber.`:a.env?`Enviado em ${dm(a.env)}.`:'O rascunho fica salvo neste celular. O aluno só recebe quando você enviar.';
function telaDoAluno(){const a=cur();if(!a)return'<div class="card"><p class="note" style="margin:0">Escolha o aluno no topo ou em Treino.</p></div>';const p=a.ped;
  return`<h2>${esc(a.nome)}</h2><p class="lead">${[a.idade&&a.idade+' anos',a.sexo,a.est&&a.est+' cm',a.massa&&a.massa+' kg'].filter(Boolean).map(esc).join(' · ')||'Cadastro sem dados'}</p>
    ${p?`<div class="card"><p class="lbl">Pedido de ${dm(p.d)}</p><table><tbody>${[['Objetivo',p.obj],['Dias',p.dias],['Onde',p.local],['Dor ou lesão',p.dor||'Nenhuma informada'],['Observação',p.obs],['WhatsApp',p.tel]].filter(x=>x[1]).map(([k,v])=>`<tr><td class="note" style="width:34%">${k}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>`:''}
    <div class="card"><label class="tck"><input type="checkbox" id="tPago"${a.pago?' checked':''}><span><b>${a.pago?'Pago em '+dm(a.pago):'Pagamento recebido'}</b><span class="note">Só um lembrete seu. O aluno não vê.</span></span></label></div>
    <div class="sh"><h3>Resultados</h3></div><div class="card">${resultados(a)}<div class="row"><a class="btn" href="#atletas">Ver histórico completo</a></div></div>
    <div class="sh"><h3>Treinos feitos</h3><span>${(a.log||[]).length}</span></div><div class="card">${feitos(a)}</div>
    <div class="sh"><h3>Treino de ${esc(a.nome)}</h3></div>${editor(a)}`}

/* ---------- desenho ---------- */
function render(){const e1=$('#tBox'),e2=$('#uBox');if(!e1||!window.KN)return;const pe=papel()==='personal',b=document.body.dataset.scr;
  e1.innerHTML=b==='treino'?(pe?telaPersonal():telaAluno()):'';e2.innerHTML=b==='aluno'?telaDoAluno():'';
  const n=S().athletes.filter(a=>situ(a)[1]===0).length,a=cur();
  $('#tTile').textContent=pe?'Meus alunos':'Meu treino';
  $('#tTileS').textContent=pe?'Ver resultados e montar o treino de cada um':a&&a.tr?'Abrir o treino de hoje':'Treino individual montado por um personal';
  $('#tTileE').textContent=pe?(n?`${n} pedido${n>1?'s':''} para responder`:''):a&&a.tr?a.tr.nome:a&&a.ped?'Pedido feito em '+dm(a.ped.d):''}
const mexeu=a=>{a.mod=true;KN.save();const s=$('#tSit');if(s)s.innerHTML=textoSit(a)};
const conf=b=>{if(b.dataset.c==='1')return true;b.dataset.c='1';b.textContent='Confirmar';return false};// 1º toque pergunta, 2º apaga
function tratoPronto(a){const t=a.tr;if(!t.nome.trim()){KN.toast('Dê um nome ao treino');return null}
  const c=limpaTr({...t,d:KN.now(),de:SERV.personal});c.ses.forEach(s=>s.it=s.it.filter(i=>i.e.trim()));c.ses=c.ses.filter(s=>s.it.length);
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
    delete a.and;ses=(ses+1)%t.ses.length;if(KN.save())KN.toast('Treino concluído');render();scrollTo(0,0)},
  junta:()=>guardaAluno(espera.o,espera.a),separa:()=>guardaAluno(espera.o,null),
  abre:b=>{S().cur=b.dataset.id;KN.save();KN.sync();location.hash='aluno'},
  novo:()=>{const a=cur();a.tr=novoTr();if(a.ped)a.tr.obj=a.ped.obj;mexeu(a);render()},
  sug:()=>{const a=cur();a.tr=sugestao();mexeu(a);render()},
  dup:b=>{const a=cur(),i=+b.dataset.i,c=JSON.parse(JSON.stringify(a.tr.ses[i]));c.n=(c.n+' (cópia)').slice(0,60);a.tr.ses.splice(i+1,0,c);mexeu(a);render()},
  delS:b=>{if(!conf(b))return;const a=cur();a.tr.ses.splice(+b.dataset.i,1);mexeu(a);render()},
  delI:b=>{const a=cur();a.tr.ses[+b.dataset.i].it.splice(+b.dataset.j,1);mexeu(a);render()},
  sobe:b=>{const a=cur(),L=a.tr.ses[+b.dataset.i].it,j=+b.dataset.j;L.splice(j-1,0,...L.splice(j,1));mexeu(a);render()},
  maisI:b=>{const a=cur();a.tr.ses[+b.dataset.i].it.push(item());mexeu(a);render()},
  maisS:()=>{const a=cur();a.tr.ses.push({n:'Treino '+String.fromCharCode(65+a.tr.ses.length),it:[item()]});mexeu(a);render()},
  limpa:b=>{if(!conf(b))return;const a=cur();delete a.tr;delete a.mod;delete a.env;KN.save();render()},
  envia:async()=>{const a=cur(),t=tratoPronto(a);if(!t)return;const m=await msgPersonal(a,t);enviado(a);whats(a.ped&&a.ped.tel,m)},
  copia:async()=>{const a=cur(),t=tratoPronto(a);if(!t)return;KN.copyText(await msgPersonal(a,t),()=>{enviado(a);KN.toast('Copiado: cole na conversa com o aluno')})},
  ofsim:()=>{fecha();const a=cur();form=!!a&&!a.ped&&!a.tr;if(location.hash==='#treino')render();else location.hash='treino'},ofnao:()=>fecha()};
// treino em andamento: guardado a cada toque, para não se perder se o app fechar no meio
function and(a){if(!a.and||a.and.tr!==a.tr.id||a.and.i!==ses)a.and={tr:a.tr.id,i:ses,ok:{},c:{},esf:'',o:''};return a.and}

/* ---------- oferta depois de salvar um resultado ---------- */
function fecha(){const o=$('#tOf');if(o)o.remove()}
function oferece(ev){const a=cur(),r=ev.detail;if(papel()==='personal'||!a||r.aid!==a.id||S().ofd===hoje())return;
  S().ofd=hoje();KN.save();fecha();const v=r.values||{},d=document.createElement('div');d.id='tOf';d.setAttribute('role','dialog');d.setAttribute('aria-label','Resultado salvo');
  d.innerHTML=`<div class="tofc"><p class="lbl">Resultado salvo</p><h3>${esc(KN.TN[r.test]||r.test)}</h3><p style="margin:6px 0 14px">${esc(r.summary)}</p>${v.classificacao?`<p style="margin:0 0 14px">Classificação: <b>${esc(v.classificacao)}</b></p>`:''}
    <p style="margin:0 0 14px"><b>${a.tr?'Quer mandar este resultado ao personal?':'Quer melhorar este resultado?'}</b> <span class="note">${a.tr?'Ele ajusta seu treino pela sua evolução.':`${esc(SERV.personal)} monta um treino só para você a partir dos seus testes.`}</span></p>
    <button class="go" data-t="ofsim">${a.tr?'Ver meu treino':'Quero meu treino'}</button><button data-t="ofnao">Agora não</button></div>`;
  document.body.appendChild(d);$('#toast').style.display='none';d.querySelector('.go').focus({focusVisible:false})}

const CSS=`
#tBox textarea,#uBox textarea{font:500 16px/1.4 var(--ff);padding:12px 14px;border-radius:14px;border:1px solid var(--line2);background:var(--field);color:var(--ink);width:100%;resize:vertical;letter-spacing:0;text-transform:none}
#tBox textarea:focus,#uBox textarea:focus{border-color:var(--acc);outline:none}
.btn.tpri{background:var(--acc);color:var(--on-acc);border-color:var(--acc);text-decoration:none}#uBox a.btn{text-decoration:none}
.tlink{border:0;background:transparent;color:var(--mut);text-decoration:underline;font-size:14px;min-height:44px}
.tof{padding:22px 18px;margin:0 0 12px}.tof h2{color:#fff;margin:0 0 10px;font-size:clamp(28px,7.6vw,38px);overflow-wrap:anywhere}.tof p:not(.eyebrow){margin:0;color:#d4d4d4}.tof ul{margin:14px 0;padding:0;list-style:none;color:#fff}.tof li{padding:8px 0 8px 26px;position:relative;border-top:1px solid #ffffff1f}.tof li::before{content:"✓";position:absolute;left:2px;font-weight:800}
.tof .tpreco{font-weight:700;color:#fff!important;margin:0 0 14px!important}.tof button.go{width:100%;background:#fff;color:#0a0a0a;border-color:#fff}
.tform{display:grid;gap:14px}.tform .f{margin:0!important}.tform>.lbl,.tform>.row{margin:0}
.t2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.t4 .f,.t2 .f{margin:0!important}#tBox td,#uBox td{vertical-align:top}.tini button{flex:1 1 100%}.t4{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}@media(min-width:620px){.t4{grid-template-columns:repeat(4,1fr)}}
.tck{display:flex;gap:12px;align-items:flex-start;cursor:pointer;flex:1}.tck>input{flex:none;width:26px;height:26px;min-height:0;padding:0;margin:0;accent-color:var(--acc)}.tck>span{display:flex;flex-direction:column;gap:2px;font-size:15px;line-height:1.4}
.tex{display:flex;gap:10px;align-items:flex-start;padding:14px 0;border-bottom:1px solid var(--line)}.tex:first-child{padding-top:0}.tex b{font-size:17px}.tex>input{flex:none;width:104px;min-height:44px;font-size:14px;padding:0 8px;text-align:center}.tsr{font-weight:600}
.tses{margin:0 0 12px}.tses button{min-height:44px;border-radius:999px;font-size:15px}.tses button[aria-pressed=true]{background:var(--acc);color:var(--on-acc);border-color:var(--acc)}
.tsh{display:flex;gap:8px}.tsh input{flex:1;font-weight:700}.tsh button{flex:none;padding:0 14px;font-size:14px}
.tit{border-top:1px solid var(--line);padding:14px 0;margin-top:14px}
.tlist{padding:6px}.tlist button{display:flex;width:100%;gap:12px;text-align:left;justify-content:flex-start;border:0;background:transparent;padding:10px;min-height:68px}.tlist button+button{border-top:1px solid var(--line);border-radius:0}.tlist span{flex:1;display:flex;flex-direction:column;gap:3px;overflow-wrap:anywhere}.tlist small{font:400 13.5px var(--ff);color:var(--mut)}.tlist em{flex:none;max-width:38%;font:700 12px/1.3 var(--ff);padding:5px 10px;border-radius:12px;background:var(--pan2);text-align:center}.tlist em.n{background:var(--acc);color:var(--on-acc)}
.tav{border:2px solid var(--acc)}
#tOf{position:fixed;inset:0;z-index:8;background:#0009;display:flex;align-items:flex-end;justify-content:center}.tofc{width:100%;max-width:560px;background:var(--pan);border-radius:26px 26px 0 0;padding:22px 18px calc(18px + var(--sb));max-height:88dvh;overflow:auto}.tofc h3{font-size:28px}.tofc button{width:100%;margin-top:8px}
`;
const eAluno=()=>papel()!=='personal';
document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);
  const dl=document.createElement('datalist');dl.id='tEx';dl.innerHTML=[...new Set([...(typeof RS!=='undefined'?Object.values(RS.EX).map(x=>x[0]):[]),'Supino reto','Supino inclinado','Desenvolvimento de ombros','Remada curvada','Remada baixa','Puxada na frente','Barra fixa','Flexão de braço','Rosca direta','Tríceps na polia','Elevação lateral','Leg press','Cadeira extensora','Mesa flexora','Levantamento terra','Tiros de 20 m','Tiros de 40 m','Corrida leve','Bicicleta','Mobilidade de quadril'])].map(x=>`<option value="${esc(x)}">`).join('');document.body.appendChild(dl);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b&&!b.disabled&&AC[b.dataset.t]){const r=AC[b.dataset.t](b);if(r&&r.catch)r.catch(x=>{console.error(x);KN.toast('Não deu certo. Tente de novo.')})}else if(e.target.id==='tOf')fecha()});
  $('#tBox').addEventListener('submit',async e=>{e.preventDefault();const a=cur(),d=Object.fromEntries(new FormData(e.target));if(!a)return;
    const tel=String(d.tel||'').replace(/\D/g,'');if(tel&&tel.length<10)return KN.toast('Confira o WhatsApp: DDD e número');
    a.ped=limpaPed({...d,tel,d:KN.now()});form=false;KN.save();const m=await msgAluno(a);render();whats(SERV.whats,m)});
  const guarda=e=>{const a=cur(),el=e.target;if(!a)return;
    if(el.id==='tPago'){a.pago=el.checked?KN.now():'';KN.save();render();return}
    if(el.id==='tCopia'){const o=S().athletes.find(x=>x.id===el.value);if(o&&o.tr&&e.type==='change'){a.tr={...JSON.parse(JSON.stringify(o.tr)),id:KN.uid(),ini:''};mexeu(a);render()}return}
    if(el.dataset.p&&a.tr){const p=el.dataset.p.split('.'),k=p.pop();let o=a.tr;for(const x of p)o=o[x];o[k]=k==='sem'?(+el.value||''):el.value;mexeu(a);return}
    if(!eAluno()||!a.tr)return;const n=and(a);if(el.dataset.ok!==undefined)n.ok[el.dataset.ok]=el.checked;else if(el.dataset.cg!==undefined)n.c[el.dataset.cg]=el.value;else if(el.id==='tEsf')n.esf=el.value;else if(el.id==='tCom')n.o=el.value;else return;KN.save()};
  for(const id of['#tBox','#uBox'])for(const t of['input','change'])$(id).addEventListener(t,guarda);
  addEventListener('hashchange',()=>{if(location.hash!=='#treino'){form=false;espera=null}fecha();render()});
  addEventListener('kinetra:atleta',()=>{form=false;ses=0;render()});
  addEventListener('kinetra:resultado',e=>{render();oferece(e)});
  render()});
window.TREINO={codifica,decodifica,msgAluno,msgPersonal,render,papel,SERV};// usado nos testes
})();
