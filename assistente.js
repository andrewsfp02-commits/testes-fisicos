/* Assistente do Kinetra (app de testes físicos)
   - Dúvidas: base de respostas que funciona sem internet e sem custo
   - Vídeos: demonstrações animadas de cada teste, antes de aplicar
   - Verificar: registra erros do app e confere câmera, detector, dados e armazenamento
   - Claude: monta o relato (erro, melhoria ou pergunta) e abre o GitHub já preenchido,
     onde o Claude pega o pedido, corrige e publica em main (o app se atualiza sozinho)
*/
(function(){
'use strict';
const REPO='andrewsfp02-commits/testes-fisicos';
const EKEY='ftlab.assist.err',EVIS='ftlab.assist.errv',SEEN='ftlab.assist.seen',SND='ftlab.assist.som';
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const screen=()=>location.hash.slice(1).split('/')[0]||'inicio';

/* ---------- 1. Registro de erros (começa antes do app carregar) ---------- */
const ERR=ls.get(EKEY,[]);let onNewErr=null;
const IGN=/^(INFO:|W0000|I0000)|XNNPACK|ResizeObserver loop|fonts\.g(oogleapis|static)/;
function logErr(kind,msg,extra={}){
  msg=String(msg||'Erro sem mensagem').slice(0,500);if(IGN.test(msg)||IGN.test(extra.src||''))return;
  const k=kind+'|'+msg,old=ERR.find(e=>e.k===k);
  const v=((document.getElementById('ver')||{}).textContent||'').match(/\((\d+)\)/);
  if(old){old.n++;old.t=Date.now();old.screen=screen();if(v)old.v=+v[1]}
  else{ERR.push({k,kind,msg,src:extra.src||'',line:extra.line||'',stack:String(extra.stack||'').slice(0,800),screen:screen(),t:Date.now(),n:1,ok:false,...(v?{v:+v[1]}:{})});while(ERR.length>30)ERR.shift()}
  ls.set(EKEY,ERR);if(kind!=='aviso'&&onNewErr)onNewErr();
}
window.addEventListener('error',e=>{
  if(e.target&&e.target!==window){const s=e.target.src||e.target.href||'';
    /* Vídeo/foto escolhido no aparelho (blob:) que o celular não consegue abrir: o app já mostra a orientação (gravar em H.264), então fica só como aviso. */
    if(/^blob:/.test(s)&&/^(VIDEO|AUDIO|IMG|SOURCE)$/.test(e.target.tagName)){logErr('aviso','Um vídeo ou foto escolhido no aparelho não abriu (formato não suportado pelo celular). O app pediu para gravar de novo em H.264.',{src:'arquivo local'});return}
    logErr('recurso','Não carregou: '+(s.split('/').pop()||e.target.tagName),{src:s});return}
  logErr('erro',e.message,{src:(e.filename||'').split('/').pop(),line:e.lineno+':'+e.colno,stack:e.error&&e.error.stack});
},true);
window.addEventListener('unhandledrejection',e=>{const r=e.reason;logErr('erro',(r&&r.message)||String(r),{stack:r&&r.stack})});
const cerr=console.error;console.error=function(...a){try{logErr('aviso',a.map(x=>x&&x.message||String(x)).join(' '))}catch(e){}return cerr.apply(console,a)};

/* ---------- 2. Base de dúvidas ---------- */
const KB=[
 {id:'salto',k:['salto','como','fazer','pular','cmj','sargent'],q:'Como fazer o Salto e alcance?',a:'O protocolo é fixo, sempre nesta ordem e no mesmo dia: <b>1) altura</b> (na parede com trena, ou em Medir o ambiente), <b>2) envergadura</b> e <b>3) ponto mais alto</b> (alcance em pé), pela câmera ou na parede, e só então <b>4) os 3 saltos</b>. Cada etapa libera a próxima. Para os saltos: deixe o celular parado a 3 ou 4 m, na altura do quadril, com o atleta <b>de frente</b> para a câmera e o corpo inteiro na imagem. Toque em <b>Abrir câmera</b>. Antes de cada salto o atleta fica 1 a 2 s parado com um braço esticado para cima até aparecer <b>Pronto</b>; aí agacha e salta com os braços livres, alcançando o mais alto possível. Conta a ponta dos dedos desse braço no topo. São 3 saltos com uns 30 s de pausa e depois <b>Salvar e ver o resultado</b>.',demo:'salto',go:'salto'},
 {id:'posicao',k:['posicao','posicionar','distancia','onde','colocar','celular','altura','camera','apoiar'],q:'Onde coloco o celular no salto?',a:'Parado num tripé ou apoio, a 3 ou 4 m, na altura do quadril, com o atleta <b>de frente</b> para a câmera (de lado o resultado varia mais). O corpo inteiro e o espaço acima da mão erguida precisam aparecer na imagem.',demo:'salto'},
 {id:'pronto',k:['pronto','aparece','parado','espera','nao','detecta','reconhece'],q:'O “Pronto” não aparece. E agora?',a:'O app só fica pronto quando vê o corpo inteiro parado. Confira: pés e mão erguida dentro da imagem, atleta parado uns 2 s, boa luz e fundo sem outras pessoas. Se o atleta estiver muito perto, afaste o celular.'},
 {id:'kid',k:['menor','crianca','15','anos','quadril','maos','infantil','jovem'],q:'Por que menores de 15 anos saltam com as mãos no quadril?',a:'Abaixo de 15 anos não há norma de salto e alcance. Por isso o app classifica pelo salto com contramovimento (CMJ, Koivunen et al., 2026), que é feito com as <b>mãos no quadril</b> do início ao fim. O app mostra a instrução sozinho quando o atleta tem menos de 15 anos.',demo:'salto-kid'},
 {id:'voo',k:['voo','diferenca','alcance','numero','dois','parede','comparar'],q:'Qual a diferença entre o salto pelo voo e o salto e alcance?',a:'São testes diferentes. O <b>salto e alcance</b> é o mesmo da parede (alcance no salto menos alcance em pé) e costuma dar mais, porque inclui o braço. O salto pelo <b>tempo de voo</b> mede só quanto o quadril subiu. O número em destaque é o salto e alcance.'},
 {k:['conferir','aviso','confiavel','preciso','precisao','real','parede','alcance','pe','referencia','errado'],q:'O que significa "Conferir" no salto?',a:'O app compara o salto e alcance com a altura pelo tempo de voo. No ar o atleta está na ponta dos pés, então o salto e alcance costuma ficar de 0 a 20 cm acima da altura de voo. Fora disso, a medida do ponto mais alto da mão provavelmente errou, e o app avisa <b>Conferir</b>. Para mais precisão, informe o <b>alcance em pé real</b> (medido na parede, braço bem esticado, pés no chão) no cadastro ou na tela do Salto: o app usa esse valor para corrigir a escala da câmera. E grave em vídeo a 60 q/s: ao vivo o celular analisa poucos quadros.'},
 {k:['tres','3','saltos','variacao','cv','mais','outro','quarto','repetir'],q:'Por que 3 saltos? Por que pediu mais um?',a:'O resultado é a média de 3 saltos. Se eles variarem mais de 10%, o app pede mais um e usa os 3 mais parecidos.'},
 {k:['classificacao','nivel','norma','media','bom','excelente','abaixo','tabela','percentil'],q:'Como o app classifica o salto?',a:'Pela média do salto e alcance, conforme idade e sexo do atleta: 15 anos (Beashel 1997), 16 a 19 (Davis 2000) e 20 ou mais (Arkinstall 2010). Abaixo de 15 anos usa o CMJ pelo voo (Koivunen 2026). Os níveis vão de Abaixo da média a Excelente. Por isso idade e sexo são obrigatórios no cadastro.'},
 {id:'estatura',k:['estatura','cadastro','cadastrar','atleta','novo','adicionar','etapa','etapas','protocolo','envergadura','parede'],q:'Por que o salto começa medindo altura, envergadura e alcance?',a:'A câmera converte pixels em centímetros usando a altura do atleta, então ela é a etapa 1: quanto mais exata (parede e trena), mais real o salto. A envergadura e o alcance em pé conferem a escala: o app avisa <b>Conferir</b> se saírem fora do normal para a altura (envergadura 0,95 a 1,10 × altura; alcance em pé 1,22 a 1,40 × altura). O alcance em pé também é a base do salto e alcance. Na parede é o jeito mais exato; pela câmera, fique parado até o bipe.',go:'salto'},
 {k:['fps','q/s','quadros','lento','camera','lenta','precisao','preciso','60','120','240'],q:'O que é q/s e quanto preciso?',a:'Quadros por segundo. Quanto mais, mais preciso o tempo de voo. Com 60 q/s ou mais o erro fica perto de ±35 ms. Abaixo de 60 q/s, grave em câmera lenta e use o modo <b>Vídeo</b>.'},
 {id:'video',k:['video','gravar','gravacao','galeria','arquivo','analisar'],q:'Como uso o modo Vídeo?',a:'Em Salto, escolha <b>Vídeo</b>. Grave com o celular parado a 3 ou 4 m, na altura do quadril, com o atleta de frente, o corpo inteiro e espaço acima da mão; antes de cada salto fique 1 a 2 s parado com um braço erguido; faça os 3 saltos no mesmo vídeo, com uns 30 s de pausa. Depois toque em <b>Escolher vídeo</b>: o app analisa o vídeo em poucos segundos (quadro a quadro na hora do salto). Grave em 1080p (Full HD): em 4K a leitura demora mais e o resultado é o mesmo. Em câmera lenta, escolha 4× ou 8× em Gravação.',demo:'salto-video'},
 {k:['quadril','acelerometro','sensor','cinto','preso','modo'],q:'Como funciona o modo Quadril?',a:'O celular fica preso no quadril e mede o tempo de voo pelo sensor de movimento. Toque em Começar, prenda o celular no cós com cinto (tela virada para o corpo), fique parado até o bipe agudo e salte. Não mede o alcance.',demo:'salto-quadril'},
 {k:['perdeu','perdido','contou','errado','estranho','alto','baixo','absurdo','descartado'],q:'O salto saiu estranho ou não foi contado.',a:'Causas comuns: parte do corpo saiu da imagem, outra pessoa passou na frente, pouca luz, celular mexeu ou o atleta não ficou parado antes do salto. Se a ponta dos dedos sair da imagem, o alcance é descartado. Repita o salto e, se continuar, use <b>Verificar</b> no assistente e mande ao Claude.'},
 {id:'sprint',k:['sprint','corrida','velocidade','tempo','chegada','linha','cronometro'],q:'Como fazer o sprint?',a:'Escolha a distância (o app avisa qual tem tabela para a sua idade) e toque em <b>Abrir câmera</b>. Deixe o celular parado ao lado da linha de chegada, de lado para a pista, e toque na imagem para pôr a linha magenta onde o atleta cruza. Com o atleta na saída, toque em <b>Iniciar</b>: dois bipes graves e um agudo. O tempo para quando o corpo cruza a linha.',demo:'sprint',go:'sprint'},
 {id:'reacao',k:['reacao','reage','conta','inclui','bipe','saida','largada','partida'],q:'O tempo do sprint inclui a reação?',a:'Sim. O cronômetro parte no bipe agudo, então inclui o tempo de reação. Para comparar atletas, use o mesmo celular e a mesma posição.'},
 {id:'cooper',k:['cooper','corrida','correr','rua','doze','12','minutos','vo2','vo2max','aerobio','resistencia','folego','gps','distancia'],q:'Como fazer o teste de Cooper?',a:'Escolha um lugar plano e aberto, aqueça e abra o teste: o GPS liga sozinho e, na primeira vez, o celular pergunta se pode usar a localização (escolha <b>Precisa</b> e <b>Durante o uso do app</b>). Com o sinal bom, toque em <b>Começar</b>, toque em <b>Tela preta para o bolso</b> e guarde o celular. A largada é 10 segundos depois do Começar: corra o mais longe que conseguir em 12 minutos. A voz avisa cada minuto. No fim, o app salva e abre o resultado: distância, VO₂máx, ritmo de cada minuto, percurso e ritmos de treino. Sem GPS, use o modo <b>Pista, por voltas</b>.',demo:'cooper',go:'cooper'},
 {id:'gps',k:['gps','sinal','localizacao','satelite','distancia','errada','errado','precisao','certo','internet'],q:'O GPS mede certo?',a:'Em lugar aberto o erro costuma ser de poucos por cento. Prédio alto, árvore fechada e túnel atrapalham; quando o sinal falha por muito tempo, o resultado avisa. Não precisa de internet: o GPS vem dos satélites. Sem internet, a primeira busca pode levar alguns minutos; fique parado num lugar aberto.',go:'cooper'},
 {id:'bolso',k:['tela','apagar','apago','apagada','apaga','bolso','preta','escura','bateria','economia','gps','parou','para','voz','repete','mesma','distancia','passos'],q:'Posso apagar a tela durante a corrida?',a:'Em alguns celulares, como o Galaxy S24, o GPS para quando a tela apaga. O jeito mais seguro é tocar em <b>Tela preta para o bolso</b> depois da largada: o celular fica aceso, mas escuro e sem aceitar toque. Com o Kinetra 10 ou mais novo, também dá para apagar a tela: se o GPS parar, o app religa e segue contando pelos seus passos; se ele não voltar, o app acende a tela. Se o celular fechar o app no meio da corrida, ele abre de novo sozinho e continua. Com o Kinetra 9 ou mais antigo, não apague a tela. No navegador, ela precisa ficar acesa. Antes de correr, desligue a <b>economia de energia</b> do celular: ela pode parar o GPS.',go:'cooper'},
 {id:'shuttle',k:['shuttle','beep','vai','vem','leger','20'],q:'Como fazer o shuttle run 20 m?',a:'Marque duas linhas a 20 m. Escolha o protocolo e os atletas e toque em <b>Iniciar</b>. Os atletas vão e voltam no ritmo dos bipes; três bipes seguidos = novo nível (+0,5 km/h). Na 1ª vez que não chegar à linha, toque em <b>Advertir</b>; na 2ª, em <b>Parou</b>. No fim, <b>Salvar e ver o resultado</b> (nível, distância e VO₂máx).',demo:'shuttle',go:'intermitente'},
 {id:'yoyo',k:['yoyo','yo-yo','ir1','ir2','intermitente','recuperacao'],q:'Como fazer o Yo-Yo IR1 e IR2?',a:'A cada bipe, 2×20 m (ida e volta), depois 10 s de recuperação trotando 5 m e voltando. IR1 começa a 10 km/h e IR2 a 13 km/h. Advertência na 1ª falha, para na 2ª.',demo:'yoyo',go:'intermitente'},
 {id:'advertir',k:['advertir','advertencia','parou','falha','falhou','eliminar'],q:'Quando toco em Advertir e em Parou?',a:'Advertir na 1ª vez que o atleta não chega à linha no bipe. Parou na 2ª falha (ou se ele desistir). O percurso da 2ª falha não conta.'},
 {k:['som','audio','bipe','volume','ouvir'],q:'Não ouço os bipes.',a:'Aumente o volume de mídia do celular e tire do modo silencioso. Se o app disser “Áudio indisponível”, feche e abra o app de novo.'},
 {id:'medidas',k:['medidas','envergadura','altura','foto','referencia','a4','bastao','tamanho'],q:'Como medir altura e envergadura?',a:'Atleta encostado na parede com um objeto de tamanho conhecido ao lado (bastão de 1 m ou folha A4 em pé = 29,7 cm). Celular nivelado na altura do umbigo, a 3 a 4 m. Tire a foto, toque nas duas pontas da referência e depois nos dois pontos de cada medida.',demo:'medidas',go:'medidas'},
 {id:'historico',k:['historico','resultados','csv','exportar','planilha','excel','copiar','compartilhar'],q:'Onde vejo e exporto os resultados?',a:'Em <b>Resultados</b>: a nota geral, as quatro qualidades e o histórico do atleta escolhido no topo. Toque num resultado para abrir a tela completa dele. <b>Copiar tudo (CSV)</b>, no fim da página, copia todos os resultados para colar numa planilha.',go:'resultados'},
 {id:'nota',k:['nota','geral','0','100','significa','qualidade','qualidades','potencia','velocidade','resistencia','equilibrio','comparacao','calcula'],q:'O que é a nota de 0 a 100?',a:'É o lugar do seu resultado entre pessoas da mesma idade e do mesmo sexo: <b>50 é a média</b>. No Cooper, por exemplo, nota 30 fica à frente de 16 em cada 100 pessoas e nota 70, à frente de 84. Embaixo da tabela de níveis, cada resultado mostra quanto falta para ganhar 1 ponto. Cada teste usa uma tabela publicada; abra <b>Como calculamos</b>, no fim do resultado, para ver qual é. A nota geral é a média das qualidades já medidas: Potência (salto), Velocidade (sprint), Resistência (Cooper) e Equilíbrio (uma perna de cada vez). Quando não existe tabela para a idade ou a distância, o app mostra só a medida, sem nota.',go:'resultados'},
 {id:'meta',k:['meta','proxima','evolucao','evoluir','melhorar','subir','semanas','ganho','quanto','treino','treinar'],q:'De onde vem a minha próxima meta?',a:'O gráfico do resultado mostra seus testes anteriores e a faixa a que se costuma chegar em cerca de 8 semanas de treino. Esse ganho é a média publicada em estudos, com a fonte logo abaixo do gráfico. Não é promessa: depende do treino, do sono e do ponto de partida.',go:'resultados'},
 {id:'cartao',k:['cartao','postar','story','stories','instagram','compartilhar','foto','imagem','print','mostrar'],q:'Como posto o meu resultado?',a:'Abra o resultado e toque em <b>Cartão para postar</b>. A imagem abre em tela cheia, no tamanho do story: tire um print do celular e poste.',go:'resultados'},
 {id:'editar',k:['editar','edito','corrigir','corrijo','mudar','alterar','atualizar','idade','sexo','massa','peso','aniversario','dados','atleta'],q:'Como mudo a idade, o sexo ou a massa de um atleta?',a:'Em <b>Atletas</b>, toque em <b>Editar</b> no atleta, mude o que precisar e toque em <b>Salvar alterações</b>. O histórico continua: os resultados já salvos ficam com a classificação do dia do teste, e os dados novos valem para os próximos. Se mudar a estatura ou o alcance em pé, meça essa etapa de novo antes do próximo salto.',go:'atletas'},
 {k:['apagar','excluir','remover','deletar','limpar'],q:'Como apago um resultado ou atleta?',a:'Para apagar um resultado, abra-o em <b>Resultados</b> e toque em <b>Apagar este resultado</b>, no fim da tela. Para apagar um atleta, toque em <b>Remover</b> em <b>Atletas</b>.',go:'resultados'},
 {id:'dados',k:['salvar','salvo','guardar','dados','perder','backup','onde','ficam','privacidade'],q:'Onde ficam salvos os dados?',a:'Só neste celular, dentro do app. Nada é enviado para a internet sozinho: seus dados só saem quando você toca em enviar pelo WhatsApp, em <b>Treino</b>. Se desinstalar o app ou limpar os dados dele, perde o histórico; copie o CSV de vez em quando como cópia de segurança.'},
 {k:['camera','abre','abrir','permissao','preta','tela','funciona'],q:'A câmera não abre.',a:'Libere a permissão de câmera para o app (Configurações do Android > Apps > Kinetra (ou Testes físicos, nas versões antigas) > Permissões). Feche outros apps que usam a câmera e tente de novo. Use <b>Verificar</b> no assistente para conferir.'},
 {k:['atualizar','atualizacao','versao','nova','update','internet','offline'],q:'Como o app se atualiza?',a:'O app abre sempre pelo que já está no celular, sem precisar de internet. Quando há internet, ele baixa a versão nova por trás e avisa na tela inicial: toque em <b>Atualizar agora</b> ou abra o app de novo. O número da versão aparece no fim da tela inicial.<br><br>Do Kinetra 11 em diante, o aplicativo inteiro também se instala sozinho: toque uma vez em <b>Permitir</b> no aviso do início. Ele baixa no Wi-Fi e entra alguns minutos depois que você sai do app, nunca no meio de um teste. Os resultados continuam no celular.'},
 {id:'erro',k:['erro','bug','problema','travou','trava','fechou','defeito','consertar','arrumar','corrigir'],q:'Achei um erro. O que faço?',a:'Abra <b>Verificar</b>: o assistente mostra os erros que registrou e confere câmera, detector e dados. Toque em <b>Mandar ao Claude</b> para ele corrigir; a correção chega sozinha no app.',tab:'diag'},
 {id:'claude',k:['claude','melhoria','sugestao','pedido','pedir','mudar','mudo','muda','mudanca','alterar','trocar','novo','recurso','funcao'],q:'Como peço uma mudança ao Claude?',a:'Na aba <b>Claude</b>, escreva o que quer, toque em <b>Enviar ao Claude</b> e confirme no GitHub. Ele faz a mudança e publica; o app se atualiza sozinho.',tab:'claude'},
 {id:'ambiente',k:['ambiente','objeto','objetos','distancia','longe','largura','tamanho','proporcao','escala','ensinar','aprender','ia','inteligencia'],q:'Como funciona o Medir o ambiente?',a:'A IA reconhece os objetos na câmera (pessoa, cadeira, mesa, geladeira, bola…) e usa o tamanho real conhecido deles para descobrir a altura do celular até o chão. Com isso e o sensor de inclinação, mede altura, largura e distância de cada coisa. Para ficar mais precisa: toque num objeto e digite a medida real (Ensinar), ou digite a altura do celular. Para porta, parede ou trave, use <b>Altura</b> e toque no pé e no topo. Com fotos da galeria, ajuste a inclinação até a grade ficar deitada no piso. Para altura e estatura, ligue o <b>Protocolo de distância</b>: celular parado na altura da cintura, pessoa com os calcanhares numa marca a 2 ou 3 m (medida com fita), de frente e parada 2 s. Calibre a lente 1 vez digitando uma altura real conhecida.'},
 {id:'treino',k:['treino','individual','personal','contratar','comprar','preco','valor','servico','plano','aluno'],q:'Como contrato um treino individual?',a:'Faça os testes e toque em <b>Treino</b> > <b>Quero meu treino</b>. Responda as perguntas e envie pelo WhatsApp: o personal recebe seus resultados, combina o valor e monta o treino. Quando ele mandar o treino, copie a mensagem inteira e cole em <b>Recebi meu treino</b>.',go:'treino'},
 {id:'conta',k:['conta','login','entrar','senha','cadastro','convite','link','professor','sair'],q:'Como ligo o aluno ao professor?',a:'O professor abre <b>Turmas</b>, entra na turma e toca em <b>Convidar alunos</b>. O aluno abre o link e cria a conta. Os testes dele chegam sozinhos ao professor, e o treino volta para ele. Sem internet, tudo fica guardado e sobe depois.',go:'conta'},
 {id:'turmas',k:['turma','turmas','grupo','grupos','escola','time','separar','sub'],q:'Como separo os alunos em turmas?',a:'Em <b>Turmas</b>, toque em <b>Criar turma</b> (a escola ou o time). Dentro dela, <b>Grupos e nome</b> cria os grupos, como Sub-17 feminino. <b>Adicionar do celular</b> coloca quem já está cadastrado.',go:'treino'},
 {id:'alunos',k:['aluno','alunos','personal','montar','enviar','treino','receber','resultados'],q:'Sou o personal. Como monto o treino de um aluno?',a:'Em <b>Treino</b>, toque em <b>Sou o personal</b>. Cole a mensagem que o aluno mandou no WhatsApp: os resultados entram no histórico dele. Abra o aluno, monte as sessões e toque em <b>Enviar pelo WhatsApp</b>.',go:'treino'},
 {id:'chao',k:['chao','salto','vertical','joelho','celular','tapete','contato','encostado','deitado','rente'],q:'Como fazer o Salto vertical (celular no chão)?',a:'O celular vira um tapete de contato: fica <b>deitado de lado no chão, encostado na parede</b>, com a câmera do lado de baixo, bem rente ao chão. Ele filma <b>só do joelho para baixo</b>: não precisa do corpo inteiro nem do ponto mais alto. O atleta fica de frente, a 1,5 m, com os pés inteiros na imagem e as <b>mãos no quadril</b>. Fique 2 s parado, salte <b>para cima</b> e caia no mesmo lugar, <b>na ponta dos pés e com as pernas estendidas</b>, e fique 2 s parado de novo. São 3 saltos. Câmera lenta (120 ou 240 q/s) é o mais preciso. Evite luz forte atrás do atleta.',go:'chao'},
 {id:'perna',k:['perna','pernas','unilateral','assimetria','direita','esquerda','treino','analise','relatorio','semanas'],q:'Como medir uma perna só e ver a assimetria e o treino?',a:'Em <b>Salto vertical</b>, escolha o Apoio <b>Direita</b> e faça 3 saltos; depois <b>Esquerda</b> e mais 3. O app mostra a assimetria e diz se ela passa da variação entre os saltos. Toque em <b>Salvar e ver o resultado</b>: ele compara as pernas, mostra a faixa e o que trabalhar primeiro. No celular do personal, a seção Análise e treino traz também um plano de 6 semanas para usar de base.',go:'chao'}
];
const STOP=new Set('a o e de da do das dos em no na nos nas um uma uns umas para pra por com que se eu meu minha como qual quais quando onde porque por que e o ao os as isso esse essa este esta tem ter faz fazer faco ja mais menos muito ele ela app aplicativo'.split(' '));
const KEEP=new Set(['como','onde','fazer','nao','mais']);
function toks(s){return norm(s).replace(/[^a-z0-9/\- ]/g,' ').split(/\s+/).filter(w=>w&&(!STOP.has(w)||KEEP.has(w)))}
function answer(q){const t=toks(q);if(!t.length)return null;let best=null,bs=0;
  for(const e of KB){let s=0;for(const w of t)for(const k of e.k){if(w===k){s+=KEEP.has(w)?.3:2;break}if(w.length>3&&k.length>3&&(w.startsWith(k)||k.startsWith(w))){s+=1.2;break}}
    s+=toks(e.q).filter(w=>t.includes(w)&&!KEEP.has(w)).length*.5;if(s>bs){bs=s;best=e}}
  return bs>=2?best:null}
// pelo id, não pela posição: uma dúvida nova no meio da lista trocava as sugestões de todas as telas
const CTX={inicio:['chao','erro','claude','dados'],salto:['salto','pronto','kid','voo','video'],chao:['chao','perna'],sprint:['sprint','reacao'],intermitente:['shuttle','yoyo','advertir'],cooper:['cooper','bolso','gps','meta'],medidas:['medidas'],ambiente:['ambiente'],atletas:['editar','estatura','dados'],resultados:['nota','historico','cartao'],resultado:['nota','meta','cartao'],treino:['treino','alunos'],aluno:['alunos']};

/* ---------- 3. Demonstrações animadas ---------- */
const D2R=Math.PI/180;
const P0={tr:0,lh:0,lk:0,rh:0,rk:0,ls:0,le:10,rs:0,re:10};
const P=(o)=>Object.assign({},P0,o);
const ST=P({}),REACH=P({rs:178,re:0}),SQ=P({tr:42,lh:72,lk:105,rh:72,rk:105,ls:-55,le:8,rs:-55,re:8}),
  AIR=P({tr:4,lh:4,lk:12,rh:8,rk:16,ls:30,le:10,rs:178,re:0}),LAND=P({tr:28,lh:48,lk:75,rh:48,rk:75,ls:35,le:30,rs:35,re:30});
const hip=p=>Object.assign({},p,{ls:-35,le:69,rs:-35,re:69});
const RA=P({tr:14,lh:55,lk:75,rh:-28,rk:35,ls:-45,le:85,rs:45,re:80}),RB=P({tr:14,lh:-28,lk:35,rh:55,rk:75,ls:45,le:80,rs:-45,re:85});
function mix(a,b,u){const o={};for(const k in P0)o[k]=a[k]+(b[k]-a[k])*u;return o}
const ease=u=>u<.5?2*u*u:1-2*(1-u)*(1-u);
function poseAt(K,t){// K: [{t,p,x,y,dir,run}]
  let i=0;while(i<K.length-1&&K[i+1].t<=t)i++;const a=K[i],b=K[Math.min(i+1,K.length-1)];
  const u=b.t>a.t?Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))):0,e=a.run?u:ease(u);
  const rp=(k,tt)=>k.run?mix(RA,RB,(Math.sin(tt*Math.PI*2/(k.per||.5))+1)/2):k.p;
  const p=a.run?rp(a,t):mix(rp(a,a.t),rp(b,b.t),e);
  return{p,x:a.x+(b.x-a.x)*e,y:(a.y||0)+((b.y||0)-(a.y||0))*e,dir:a.dir||1,front:a.front}}
const L={tor:.55,th:.45,sh:.45,ua:.3,fa:.3,hd:.12};
function fk(p,front){const s=d=>Math.sin(d*D2R),c=d=>Math.cos(d*D2R);
  const sh={x:L.tor*s(p.tr),y:L.tor*c(p.tr)},J={hip:{x:0,y:0},sh,head:{x:sh.x+L.hd*1.4*s(p.tr),y:sh.y+L.hd*1.4*c(p.tr)}};
  const leg=(h,k,off)=>{const kn={x:off+L.th*s(h),y:-L.th*c(h)},a=h-k;return[{x:off,y:0},kn,{x:kn.x+L.sh*s(a),y:kn.y-L.sh*c(a)}]};
  const arm=(sa,e,sg)=>{const o={x:sh.x,y:sh.y},el={x:o.x+sg*L.ua*s(sa),y:o.y-L.ua*c(sa)},a=sa+e;return[o,el,{x:el.x+sg*L.fa*s(a),y:el.y-L.fa*c(a)}]};
  if(front){J.L=leg(-6,0,-.1);J.R=leg(6,0,.1);J.LA=arm(p.ls,0,-1);J.RA=arm(p.rs,0,1);J.LA[0].x-=.18;J.RA[0].x+=.18;
    for(const q of[J.LA,J.RA]){const sg=q===J.LA?-1:1;q[1]={x:q[0].x+sg*L.ua*s(q===J.LA?p.ls:p.rs),y:q[0].y-L.ua*c(q===J.LA?p.ls:p.rs)};q[2]={x:q[1].x+sg*L.fa*s(q===J.LA?p.ls:p.rs),y:q[1].y-L.fa*c(q===J.LA?p.ls:p.rs)}}}
  else{J.L=leg(p.lh,p.lk,0);J.R=leg(p.rh,p.rk,0);J.LA=arm(p.ls,p.le,1);J.RA=arm(p.rs,p.re,1)}
  return J}
const COL={ink:'#d6d6d6',mut:'#a3a3a3',acc:'#ffffff',band:'#111111',far:'#8a8a8a',ok:'#3ddc97'};
function drawMan(g,m,st,opt={}){const J=fk(st.p,st.front),d=st.dir||1,fs=opt.fs||1;
  const all=[...J.L,...J.R].map(v=>v.y);const lo=Math.min(...all);
  const X=v=>m.x(st.x+d*v.x*fs),Y=v=>m.y(st.y+(v.y-lo)*fs);
  g.lineCap='round';g.lineJoin='round';const lw=Math.max(3,m.s*.07*fs);
  const line=(pts,col,w=lw)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();pts.forEach((v,i)=>i?g.lineTo(X(v),Y(v)):g.moveTo(X(v),Y(v)));g.stroke()};
  const fc=st.front?COL.ink:COL.far;line(J.L,fc);line(J.LA,fc);line([J.hip,J.sh],COL.ink,lw*1.25);line(J.R,COL.ink);line(J.RA,COL.ink);
  g.fillStyle=COL.ink;g.beginPath();g.arc(X(J.head),Y(J.head),L.hd*m.s*fs,0,7);g.fill();
  if(opt.phoneHip){g.fillStyle=COL.acc;const w=.07*m.s*fs,h=.14*m.s*fs;g.fillRect(X(J.hip)-w/2,Y(J.hip)-h*.2,w,h)}
  return{hand:{x:X(J.RA[2]),y:Y(J.RA[2])},head:{x:X(J.head),y:Y(J.head)-L.hd*m.s*fs},hip:{x:X(J.hip),y:Y(J.hip)},LA:{x:X(J.LA[2]),y:Y(J.LA[2])},foot:{y:Y({y:lo})}}}
function mapper(W,H,x0,x1,gy){const s=W/(x1-x0);return{s,x:v=>(v-x0)*s,y:v=>gy-v*s}}
function phone(g,x,y,w,h,txt){g.fillStyle='#262626';g.strokeStyle=COL.mut;g.lineWidth=2;g.beginPath();g.roundRect?g.roundRect(x-w/2,y-h,w,h,5):g.rect(x-w/2,y-h,w,h);g.fill();g.stroke();
  if(txt){g.fillStyle=COL.ok;g.font='700 11px system-ui';g.textAlign='center';g.fillText(txt,x,y-h/2+4)}}
function label(g,t,x,y,col=COL.mut,sz=14,al='center'){g.fillStyle=col;g.font=`700 ${sz}px "Archivo",system-ui`;g.textAlign=al;g.fillText(t,x,y)}
function dim(g,x1,x2,y,t){g.strokeStyle=COL.mut;g.lineWidth=1.5;g.setLineDash([6,5]);g.beginPath();g.moveTo(x1,y);g.lineTo(x2,y);g.stroke();g.setLineDash([]);label(g,t,(x1+x2)/2,y-6)}
function ground(g,m,W,gy){g.fillStyle='#1f1f1f';g.fillRect(0,gy,W,999);g.strokeStyle='#3a3a3a';g.lineWidth=2;g.beginPath();g.moveTo(0,gy);g.lineTo(W,gy);g.stroke()}
function vline(g,x,gy,h,col){g.strokeStyle=col;g.lineWidth=4;g.beginPath();g.moveTo(x,gy+8);g.lineTo(x,gy-h);g.stroke()}
function beepMark(g,x,y,t,at,txt='bip'){if(t>=at&&t<at+.6){label(g,'♪ '+txt,x,y-(t-at)*30,COL.acc,16)}}

function jumpKeys(kid,t0,n=3){const pre=kid?hip(ST):REACH,s=kid?hip(SQ):SQ,a=kid?hip(AIR):AIR,l=kid?hip(LAND):LAND,K=[{t:0,p:ST,x:0}];
  K.push({t:t0-3.2,p:ST,x:0},{t:t0-2.4,p:pre,x:0});
  const js=[];for(let i=0;i<n;i++){const b=t0+i*4.4;js.push(b+.75);
    K.push({t:b,p:pre,x:0},{t:b+.45,p:s,x:0},{t:b+.75,p:a,x:0},{t:b+1.0,p:a,x:0,y:.42},{t:b+1.25,p:a,x:0},{t:b+1.55,p:l,x:0},{t:b+2.3,p:ST,x:0},{t:b+3.4,p:pre,x:0})}
  K.push({t:99,p:ST,x:0});return{K,js}}
function jumpScene(kind){const kid=kind==='salto-kid',vid=kind==='salto-video',acc=kind==='salto-quadril';
  const t0=acc?10.5:10.5,n=acc?1:3,{K,js}=jumpKeys(kid||acc,t0,n);
  const C=acc?[[0,'Em Salto, escolha Quadril e toque em Começar. Você tem 5 s (bipes curtos).'],[3.5,'Prenda o celular firme no quadril (cós + cinto), com a tela virada para o corpo.'],[7,'Fique parado, mãos no quadril, até o bipe agudo: o app está pronto.'],[10.3,'Agache e salte. Um bipe confirma o salto e a medição para sozinha.'],[13.5,'O modo Quadril mede o salto pelo tempo de voo. Ele não mede o alcance.']]
   :vid?[[0,'Em Salto, escolha Vídeo. Se o celular tiver, grave em câmera lenta.'],[3.2,'Celular parado a 3 ou 4 m, na altura do quadril. Atleta de frente, corpo inteiro na imagem.'],[7,kid?'Antes de cada salto, fique 1 a 2 s parado com as mãos no quadril.':'Antes de cada salto, fique 1 a 2 s parado com um braço erguido.'],[10.3,'Agache e salte o mais alto possível. 3 saltos no mesmo vídeo, uns 30 s de pausa.'],[19.5,'Toque em Escolher vídeo: o app analisa quadro a quadro.'],[23.5,'Confira os 3 saltos e toque em Salvar e ver o resultado.']]
   :[[0,'Cadastre o atleta (idade, sexo e estatura) e escolha-o no topo.'],[3.2,'Celular parado a 3 ou 4 m, na altura do quadril. Atleta de frente, corpo inteiro na imagem.'],[7,kid?'Fique parado com as MÃOS NO QUADRIL até aparecer “Pronto”.':'Fique 1 a 2 s parado com um braço esticado para cima até aparecer “Pronto”.'],[10.3,kid?'Agache rápido e salte o mais alto possível, sem tirar as mãos do quadril.':'Agache e salte com os braços livres. Conta a ponta dos dedos desse braço no topo.'],[14.5,'Aterrisse no mesmo lugar. São 3 saltos, com uns 30 s de pausa entre eles.'],[19.5,'Se os saltos variarem muito, o app pede mais um.'],[23.5,'Toque em Salvar e ver o resultado: média dos 3 e classificação.']];
  const dur=acc?17.5:27.5;
  return{dur,C,draw(g,W,H,t){const gy=H*.84,m=mapper(W,H,-2.4,5,gy);ground(g,m,W,gy);
    if(!acc){const px=m.x(3.1),py=m.y(.75);// celular num tripé, na altura do quadril, a 3–4 m, atleta de frente
      g.strokeStyle=COL.mut;g.lineWidth=2;g.beginPath();g.moveTo(px,py);g.lineTo(px-10,gy);g.moveTo(px,py);g.lineTo(px+10,gy);g.stroke();
      phone(g,px,py+12,22,40,t>9.2&&t<dur?(vid?'● REC':'Pronto'):'');if(t>3.2&&t<7.2)dim(g,m.x(0),px-14,gy+24,'3 a 4 m');
      g.strokeStyle='#ffffff22';g.lineWidth=1;g.beginPath();g.moveTo(px-8,py-8);g.lineTo(m.x(-1.2),m.y(2.6));g.moveTo(px-8,py-8);g.lineTo(m.x(-1.2),gy);g.stroke()}
    const st=poseAt(K,t),r=drawMan(g,m,st,{phoneHip:acc});
    if(!acc&&!kid&&t>t0+.25){const top=r.hand.y<(this.ry??1e9)?(this.ry=r.hand.y):this.ry;g.strokeStyle=COL.acc;g.lineWidth=2;g.setLineDash([4,4]);g.beginPath();g.moveTo(m.x(-.9),top);g.lineTo(m.x(.9),top);g.stroke();g.setLineDash([]);
      label(g,'alcance máximo',m.x(.95),top+5,COL.acc,13,'left')}else if(t<=t0+.25)this.ry=null;
    if(acc){beepMark(g,r.hip.x+30,r.hip.y,t,1,'bip');beepMark(g,r.hip.x+30,r.hip.y,t,2,'bip');beepMark(g,r.hip.x+30,r.hip.y,t,9.5,'BIP agudo');beepMark(g,r.hip.x+30,r.hip.y,t,t0+1.6,'bip: salto medido')}
    if(n>1){const c=js.filter(x=>x<=t).length;if(c)label(g,`Salto ${Math.min(c,n)} de ${n}`,W-14,26,COL.ink,16,'right')}
  }}}
function runK(K,t,x0,x1,v,dir,per=.42){const d=Math.abs(x1-x0)/v;K.push({t,p:ST,x:x0,dir,run:true,per},{t:t+d,p:ST,x:x1,dir});return t+d}
function sprintScene(){const K=[{t:0,p:ST,x:-4.5,dir:1},{t:9.5,p:ST,x:-3.4,dir:1},{t:10.2,p:P({tr:38,lh:60,lk:90,rh:-10,rk:20,ls:40,le:20,rs:-30,re:20}),x:-3.4,dir:1},{t:12.6,p:P({tr:38,lh:60,lk:90,rh:-10,rk:20,ls:40,le:20,rs:-30,re:20}),x:-3.4,dir:1}];
  const tEnd=runK(K,12.75,-3.4,9,7.2,1,.36);K.push({t:99,p:ST,x:9,dir:1});const tCross=12.75+(4+3.4)/7.2;
  return{dur:20,C:[[0,'Escolha a distância (ex.: 30 m) e toque em Abrir câmera.'],[3,'Deixe o celular parado ao lado da linha de chegada, de lado para a pista.'],[6.3,'Toque na imagem para pôr a linha magenta onde o atleta cruza.'],[9.3,'Atleta na saída. Toque em Iniciar: dois bipes graves e um agudo.'],[12.6,'Saia no bipe agudo. O tempo inclui a reação.'],[15.2,'O tempo para quando o corpo cruza a linha. Toque em Salvar.']],
  draw(g,W,H,t){const gy=H*.8,m=mapper(W,H,-5,9,gy);ground(g,m,W,gy);const lx=m.x(4);
    if(t>6.3){vline(g,lx,gy,m.s*2.4,COL.acc)}else{g.setLineDash([6,6]);vline(g,lx,gy,m.s*2.4,'#ffffff55');g.setLineDash([])}
    label(g,'chegada',lx,gy+22,COL.acc,13);phone(g,lx,gy+48,16,28,t>2.5?'●':'');if(t>3&&t<6.3)label(g,'celular aqui, parado',lx+14,gy+40,COL.mut,13,'left');
    label(g,'← saída (a 20 m)',8,gy+22,COL.mut,13,'left');
    beepMark(g,m.x(-3.4),m.y(2.4),t,10.4,'bip');beepMark(g,m.x(-3.4),m.y(2.4),t,11.5,'bip');beepMark(g,m.x(-3.4),m.y(2.4),t,12.6,'BIP!');
    drawMan(g,m,poseAt(K,t));
    if(t>12.6){const el=Math.min(t,tCross)-12.6+.0;label(g,(t<tCross?(el+.11).toFixed(2):'2,94').replace('.',',')+' s',W-14,30,t<tCross?COL.ink:COL.acc,26,'right')}
  }}}
function shuttleScene(){const K=[{t:0,p:ST,x:0,dir:1},{t:4.3,p:ST,x:0,dir:1}];let t=4.5;const arr=[];
  t=runK(K,t,0,20,5.2,1);arr.push([t,20]);K.push({t:t+.15,p:ST,x:20,dir:-1});t=runK(K,t+.3,20,0,5.2,-1);arr.push([t,0]);K.push({t:t+.15,p:ST,x:0,dir:1});
  t=runK(K,t+.3,0,16.5,4.7,1);const miss=t+.2;K.push({t:t+.5,p:ST,x:16.5,dir:1},{t:99,p:ST,x:16.5,dir:1});
  return{dur:22,C:[[0,'Marque duas linhas a 20 m. Escolha o protocolo e os atletas.'],[3.8,'Toque em Iniciar. Corra até a outra linha no ritmo dos bipes.'],[8.8,'Pise na linha a cada bipe e volte. Três bipes = novo nível.'],[13.5,'Não chegou à linha no bipe? Toque em Advertir. Na 2ª vez, toque em Parou.'],[18.3,'No fim, toque em Salvar e ver o resultado: nível, distância e VO₂máx.']],
  draw(g,W,H,tt){const gy=H*.8,m=mapper(W,H,-2,22,gy);ground(g,m,W,gy);vline(g,m.x(0),gy,m.s*.8,COL.ok);vline(g,m.x(20),gy,m.s*.8,COL.ok);dim(g,m.x(0),m.x(20),gy+26,'20 m');
    for(const[at]of arr)beepMark(g,W/2,H*.2,tt,at,'bip');beepMark(g,W/2,H*.2,tt,miss,'bip');
    const r=drawMan(g,m,poseAt(K,tt),{fs:2.2});if(tt>miss&&tt<miss+4)label(g,'✕ não chegou: Advertir',r.head.x,r.head.y-10,COL.acc,15)}}}
function yoyoScene(){const K=[{t:0,p:ST,x:0,dir:1},{t:3.8,p:ST,x:0,dir:1}];let t=4;const arr=[];
  t=runK(K,t,0,20,4.6,1);K.push({t:t+.15,p:ST,x:20,dir:-1});t=runK(K,t+.3,20,0,4.6,-1);arr.push(t);
  K.push({t:t+.3,p:ST,x:0,dir:-1});let r0=t+.4;t=runK(K,r0,0,-5,1.8,-1,.6);K.push({t:t+.2,p:ST,x:-5,dir:1});t=runK(K,t+.4,-5,0,1.8,1,.6);K.push({t:t+.5,p:ST,x:0,dir:1});const nb=r0+10;
  K.push({t:nb,p:ST,x:0,dir:1});t=runK(K,nb+.1,0,20,4.8,1);K.push({t:t+.15,p:ST,x:20,dir:-1});t=runK(K,t+.3,20,0,4.8,-1);K.push({t:99,p:ST,x:0,dir:1});
  return{dur:Math.ceil(t+2),C:[[0,'Escolha Yo-Yo IR1 (começa a 10 km/h) ou IR2 (13 km/h) e toque em Iniciar.'],[3.8,'A cada bipe: ida e volta de 20 m (2×20 m).'],[r0,'Depois, 10 s de recuperação: trote 5 m e volte.'],[nb-.3,'No bipe, comece o próximo percurso. Advertência na 1ª falha, para na 2ª.']],
  draw(g,W,H,tt){const gy=H*.8,m=mapper(W,H,-7,22,gy);ground(g,m,W,gy);g.fillStyle='#ffffff22';g.fillRect(m.x(-5),gy-m.s*.8,m.x(0)-m.x(-5),m.s*.8);label(g,'recuperação 5 m',m.x(-2.5),gy+22,COL.mut,12);
    vline(g,m.x(0),gy,m.s*.8,COL.ok);vline(g,m.x(20),gy,m.s*.8,COL.ok);dim(g,m.x(0),m.x(20),gy+26,'20 m');
    beepMark(g,W/2,H*.2,tt,3.9,'bip');for(const at of arr)beepMark(g,W/2,H*.2,tt,at,'bip');beepMark(g,W/2,H*.2,tt,nb,'bip');
    if(tt>r0&&tt<nb)label(g,(nb-tt).toFixed(0)+' s',m.x(-2.5),H*.3,COL.ink,22);drawMan(g,m,poseAt(K,tt),{fs:2})}}}
function cooperScene(){return{dur:20,C:[[0,'Lugar plano e aberto, sem semáforo. Aqueça de 5 a 10 minutos.'],[4,'O GPS liga sozinho. Permita a localização e espere aparecer Sinal bom.'],[7.5,'Toque em Começar e guarde o celular. A largada é 10 s depois.'],[10.5,'Corra o mais longe que conseguir em 12 minutos. A voz avisa tempo e distância.'],[16.5,'No apito final, caminhe. O resultado abre sozinho.']],
  draw(g,W,H,t){const gy=H*.8,m=mapper(W,H,-3,9,gy),cor=t>10.5&&t<16.5,u=Math.max(0,Math.min(6,t-10.5)),an=u*5;
    g.fillStyle='#1c1c1c';for(let k=-1;k<9;k++){const x=((k*1.9-an*.35)%15.2+15.2)%15.2-4,a=1.3+((k*37+80)%5)*.42;g.fillRect(m.x(x),m.y(a),m.s*1.35,m.s*a)}
    ground(g,m,W,gy);g.fillStyle='#5a5a5a';for(let k=0;k<9;k++){const x=((k*1.7-an)%15.3+15.3)%15.3-4;g.fillRect(m.x(x),gy+16,m.s*.8,4)}
    const K=[{t:0,p:ST,x:1.6,dir:1},{t:10.5,p:ST,x:1.6,dir:1,run:true,per:.62},{t:16.5,p:ST,x:1.62,dir:1},{t:99,p:ST,x:1.62,dir:1}],r=drawMan(g,m,poseAt(K,t));
    if(t>4&&t<10.5){phone(g,m.x(4.6),m.y(.7),44,80,'');label(g,t<6?'Procurando…':t<7.5?'Sinal bom':Math.ceil(10.5-t)+'…',m.x(4.6),m.y(.7)-92,t<6?COL.mut:COL.ok,17)}
    if(t>10.5){const s=Math.round(u/6*720);label(g,Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),W-14,34,COL.ink,26,'right');label(g,Math.round(u/6*264)*10+' m',14,34,COL.ok,26,'left')}
    if(t>16.5)label(g,'VO₂máx 47,7',W/2,H*.3,COL.acc,24)}}}
function medidasScene(){const F=(o)=>Object.assign(P({}),o),K=[{t:0,p:F({ls:8,rs:8}),x:0,front:true},{t:13,p:F({ls:8,rs:8}),x:0,front:true},{t:13.8,p:F({ls:90,rs:90}),x:0,front:true},{t:16.6,p:F({ls:90,rs:90}),x:0,front:true},{t:17.4,p:F({ls:8,rs:178}),x:0,front:true},{t:99,p:F({ls:8,rs:178}),x:0,front:true}];
  return{dur:24,C:[[0,'Atleta encostado na parede, de frente, com uma referência ao lado (bastão de 1 m ou folha A4 em pé = 29,7 cm).'],[4.5,'Celular nivelado na altura do umbigo, a 3 a 4 m. Tire a foto.'],[7.5,'1. Referência: toque nas duas pontas do objeto e digite o tamanho.'],[10.5,'Altura: toque no chão e no topo da cabeça.'],[13.5,'Envergadura: braços abertos na horizontal; toque na ponta de cada mão.'],[17.2,'Alcance em pé: braço esticado para cima; toque no chão e na ponta dos dedos.'],[20.8,'Confira os valores e toque em Salvar.']],
  draw(g,W,H,t){const gy=H*.88,m=mapper(W,H,-2.2,2.2,gy);g.fillStyle='#232323';g.fillRect(0,0,W,gy);ground(g,m,W,gy);
    const sx=m.x(1.25);g.strokeStyle='#f5c542';g.lineWidth=6;g.beginPath();g.moveTo(sx,m.y(0));g.lineTo(sx,m.y(1));g.stroke();label(g,'1 m',sx+12,m.y(.5),'#f5c542',13,'left');
    if(t>6.8&&t<7.3){g.fillStyle='#ffffffaa';g.fillRect(0,0,W,H)}if(t>4.5&&t<7.5)label(g,'📱 a 3–4 m, na altura do umbigo',W/2,24,COL.ink,15);
    const r=drawMan(g,m,poseAt(K,t));const dot=(x,y)=>{g.fillStyle=COL.acc;g.beginPath();g.arc(x,y,6,0,7);g.fill()},seg=(a,b)=>{g.strokeStyle=COL.acc;g.lineWidth=3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();dot(...a);dot(...b)};
    if(t>8&&t<10.5)seg([sx,m.y(0)],[sx,m.y(1)]);
    if(t>11&&t<13.5)seg([m.x(-.55),gy],[m.x(-.55),r.head.y]);
    if(t>14.2&&t<17.2)seg([r.LA.x,r.LA.y],[r.hand.x,r.hand.y]);
    if(t>18.2&&t<21)seg([r.hand.x+14,gy],[r.hand.x+14,r.hand.y])}}}
const DEMOS={salto:{n:'Salto e alcance',f:()=>jumpScene('salto')},'salto-kid':{n:'Salto (menores de 15: mãos no quadril)',f:()=>jumpScene('salto-kid')},'salto-video':{n:'Salto pelo vídeo',f:()=>jumpScene('salto-video')},'salto-quadril':{n:'Salto com celular no quadril',f:()=>jumpScene('salto-quadril')},
  sprint:{n:'Sprint',f:sprintScene},shuttle:{n:'Shuttle run 20 m',f:shuttleScene},yoyo:{n:'Yo-Yo IR1 / IR2',f:yoyoScene},cooper:{n:'Teste de Cooper',f:cooperScene},medidas:{n:'Altura e envergadura',f:medidasScene}};

/* ---------- 4. Interface ---------- */
const css=`
#axBtn{width:44px;height:44px;min-width:44px;min-height:44px;padding:0;position:relative;border-radius:14px;border:1px solid var(--line);background:var(--pan);color:var(--ink);flex:none}
#axBtn svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#axBtn i{position:absolute;top:7px;right:7px;width:10px;height:10px;border-radius:50%;background:#e5484d;border:2px solid var(--pan);display:none}#axBtn.err i{display:block}
#ax{position:fixed;inset:0;z-index:40;background:var(--bg);display:flex;flex-direction:column}
#ax header{position:static;flex-wrap:nowrap}#ax header h1{letter-spacing:.04em}
#axX{width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border-radius:14px;border:1px solid var(--line);background:var(--pan);color:var(--ink);font-size:18px}
#ax .tabs{display:flex;gap:4px;margin:12px calc(12px + var(--sr,0px)) 0 calc(12px + var(--sl,0px));padding:4px;overflow-x:auto;background:var(--pan2);border-radius:18px;flex:none;scrollbar-width:none}
#ax .tabs button{flex:1 1 0;min-height:44px;padding:0 4px;border:0;background:transparent;border-radius:14px;font-size:14px;white-space:nowrap;color:var(--mut)}
#ax .tabs button[aria-pressed=true]{background:var(--segon);color:var(--ink);box-shadow:0 1px 3px #0000001f,0 4px 10px #00000010}
#ax .body{flex:1;overflow:auto;padding:16px calc(16px + var(--sr,0px)) calc(24px + var(--sb,0px)) calc(16px + var(--sl,0px));max-width:900px;width:100%;margin:0 auto}
.axq{display:flex;gap:8px}.axq input{flex:1;border-radius:999px;padding:0 18px}.axq button{border-radius:999px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.chips button{min-height:42px;font-size:14px;padding:8px 14px;font-weight:600;text-align:left;border-radius:999px;background:var(--pan);border-color:var(--line)}
.chips button[aria-pressed=true]{background:var(--acc);color:var(--on-acc);border-color:var(--acc)}
.bub{border-radius:20px;padding:12px 16px;margin:10px 0;max-width:92%;line-height:1.5}.bub.me{background:var(--acc);color:var(--on-acc);margin-left:auto;border-bottom-right-radius:6px}.bub.ai{background:var(--pan);border:1px solid var(--line);border-bottom-left-radius:6px}
.bub .row{margin:10px 0 0}.bub .row button{min-height:44px;font-size:14px}
.axv{background:#0a0a0a;border-radius:22px;overflow:hidden;position:relative;border:1px solid var(--heroline,#0a0a0a)}.axv canvas{display:block;width:100%;aspect-ratio:16/9}
.axv .cap{padding:14px 16px;color:#fff;font:800 19px/1.3 var(--fd);font-stretch:88%;min-height:76px;background:#0a0a0a}
.axv .pg{height:4px;background:#2a2a2a}.axv .pg i{display:block;height:100%;width:0;background:#fff}
.axsteps{margin:12px 0;padding-left:22px}.axsteps li{margin:6px 0;color:var(--mut)}.axsteps li.on{color:var(--ink);font-weight:700}
.dg{display:grid;grid-template-columns:auto 1fr;gap:10px 12px;align-items:start;background:var(--pan);border:1px solid var(--line);border-radius:20px;padding:14px}.dg b{font-size:18px;line-height:1.3}
.er{border-left:3px solid var(--acc);padding:10px 12px;margin:8px 0;background:var(--pan);border-radius:12px;font-size:14px;word-break:break-word}.er small{color:var(--mut);display:block}
#ax h3{font-size:18px}
.axhow{display:flex;align-items:center;gap:10px;background:var(--pan);border:1px solid var(--line);border-radius:18px;padding:6px 6px 6px 16px;margin:0 0 4px;box-shadow:var(--sh)}.axhow span{flex:1;font-size:14px;line-height:1.35;color:var(--mut)}
.axhow button{min-height:44px;font-size:14px;padding:0 14px;border-radius:14px;background:var(--pan2);color:var(--ink);border-color:transparent;white-space:nowrap}
#axAlert{position:fixed;left:50%;bottom:calc(96px + var(--sb,0px));transform:translateX(-50%);z-index:35;background:var(--acc);color:var(--on-acc);border:0;border-radius:999px;padding:12px 18px 12px 34px;font:700 15px var(--ff);max-width:92vw;display:none;box-shadow:0 12px 30px #00000040}
#axAlert::before{content:"";position:absolute;left:15px;top:50%;width:9px;height:9px;margin-top:-4.5px;border-radius:50%;background:#e5484d}
#ax .seg .btn{flex:1;min-height:46px;font-size:15px;background:var(--pan);border-color:var(--line)}#ax input[type=radio],#ax input[type=checkbox]{-webkit-appearance:auto;appearance:auto;width:20px;height:20px;min-height:0;padding:0;margin:0;border:0;background:none;flex:none;accent-color:var(--acc)}
#ax button.go{font:700 16px/1.15 var(--ff);letter-spacing:0;text-transform:none;min-height:52px}
textarea.axt{width:100%;min-height:120px;font:16px/1.5 var(--ff);border-radius:16px;border:1px solid var(--line2);background:var(--field);color:var(--ink);padding:12px 14px}`;
const ICON='<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M9 9.5h6M9 12.5h4"/></svg>';
let ui=null,tab='duvidas',demo=null;

function mount(){
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const hd=document.querySelector('header'),sel=document.getElementById('athSel');
  const b=document.createElement('button');b.id='axBtn';b.setAttribute('aria-label','Assistente');b.innerHTML=ICON+'<i></i>';hd.insertBefore(b,sel);b.onclick=()=>open(ERR.some(e=>!e.ok&&e.kind!=='aviso'&&e.t>ls.get(EVIS,0))?'diag':undefined);// ponto vermelho novo: abre direto no erro
  const al=document.createElement('button');al.id='axAlert';document.body.appendChild(al);al.onclick=()=>{al.style.display='none';open('diag')};
  onNewErr=()=>{badge();if(ui&&!ui.hidden&&tab==='diag'){renderTab();return}al.textContent='O assistente encontrou um erro. Toque para ver.';al.style.display='block';clearTimeout(al.h);al.h=setTimeout(()=>al.style.display='none',7000)};badge();
  for(const id of['salto','sprint','intermitente','cooper','medidas']){const s=document.getElementById(id);if(!s||s.querySelector('.capa'))continue;const h=document.createElement('div');h.className='axhow';h.innerHTML='<span>Primeira vez? Veja o passo a passo.</span><button>▶ Como fazer</button>';h.querySelector('button').onclick=()=>open('videos',demoFor(id));s.insertBefore(h,s.firstChild)}
  addEventListener('hashchange',firstVisit);firstVisit();
}
function badge(){const b=document.getElementById('axBtn');if(b)b.classList.toggle('err',ERR.some(e=>!e.ok&&e.kind!=='aviso'))}
function curAth(){try{const S=JSON.parse(localStorage.getItem('ftlab.v1'));return S&&S.athletes.find(a=>a.id===S.cur)}catch(e){return null}}
function demoFor(id){if(id==='salto'){const m=(document.querySelector('#jMode [aria-pressed=true]')||{}).dataset||{},a=curAth(),kid=a&&+a.idade>0&&+a.idade<15;return m.v==='acc'?'salto-quadril':m.v==='vid'?'salto-video':kid?'salto-kid':'salto'}
  if(id==='intermitente'){const v=(document.getElementById('iProto')||{}).value;return v==='leger'?'shuttle':'yoyo'}return id}
function firstVisit(){const id=screen(),seen=ls.get(SEEN,{});if(!['salto','sprint','intermitente','cooper','medidas'].includes(id)||seen[id])return;seen[id]=1;ls.set(SEEN,seen);setTimeout(()=>{if(screen()===id)open('videos',demoFor(id))},300)}

function open(t,d){if(!ui){ui=document.createElement('div');ui.id='ax';ui.setAttribute('role','dialog');ui.setAttribute('aria-label','Assistente');
    ui.innerHTML=`<header><h1>Assistente</h1><button id="axX" aria-label="Fechar">✕</button></header><div class="tabs" role="tablist"><button data-t="duvidas">Dúvidas</button><button data-t="videos">Como fazer</button><button data-t="diag">Verificar</button><button data-t="claude">Claude</button></div><div class="body" id="axB"></div>`;
    document.body.appendChild(ui);ui.querySelector('#axX').onclick=()=>close();ui.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;renderTab()});
    addEventListener('popstate',()=>{if(ui&&!ui.hidden&&history.state!=='ax')hide();const f=pend;pend=null;if(f)f()})}
  if(ui.hidden||!ui.isConnected||!ui.dataset.on){history.pushState('ax','');ui.dataset.on=1}
  ui.hidden=false;document.documentElement.style.overflow='hidden';if(t)tab=t;if(d)demo=d;else if(t==='videos'||!demo)demo=demoFor(screen())in DEMOS?demoFor(screen()):'salto';renderTab()}
let pend=null;
function hide(){stopDemo();ui.hidden=true;ui.dataset.on='';document.documentElement.style.overflow=''}
function close(then){if(!ui)return;then=typeof then==='function'?then:null;if(history.state==='ax'){pend=then;history.back()}else{hide();if(then)then()}}
function renderTab(){stopDemo();ui.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===tab));const B=ui.querySelector('#axB');B.scrollTop=0;
  ({duvidas:tDuv,videos:tVid,diag:tDiag,claude:tClaude})[tab](B)}

/* Dúvidas */
let chat=[];
function tDuv(B){const sug=(CTX[screen()]||CTX.inicio).map(i=>KB.find(e=>e.id===i));
  B.innerHTML=`<form class="axq" id="axF"><input id="axI" placeholder="Escreva sua dúvida" autocomplete="off" aria-label="Sua dúvida"><button class="pri">Perguntar</button></form>
  <div class="chips" id="axS">${sug.map(e=>`<button data-q="${esc(e.q)}">${esc(e.q)}</button>`).join('')}</div><div id="axC"></div>
  <details><summary>Todas as dúvidas</summary><div class="chips">${KB.map(e=>`<button data-q="${esc(e.q)}">${esc(e.q)}</button>`).join('')}</div></details>`;
  const ask=q=>{q=q.trim();if(!q)return;const e=answer(q);chat.push({me:q},e?{e}:{none:q});drawChat()};
  B.querySelector('#axF').onsubmit=ev=>{ev.preventDefault();const i=B.querySelector('#axI');ask(i.value);i.value=''};
  B.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>ask(b.dataset.q));drawChat()}
function drawChat(){const C=ui.querySelector('#axC');if(!C)return;C.innerHTML=chat.slice(-12).map((m,i)=>m.me?`<div class="bub me">${esc(m.me)}</div>`:m.e?`<div class="bub ai"><b>${esc(m.e.q)}</b><br>${m.e.a}<div class="row">${m.e.demo?`<button data-d="${m.e.demo}">▶ Ver demonstração</button>`:''}${m.e.go?`<button data-g="${m.e.go}">Abrir o teste</button>`:''}${m.e.tab?`<button data-tb="${m.e.tab}">Abrir</button>`:''}</div></div>`
  :`<div class="bub ai">Ainda não sei responder essa. Posso mandar sua pergunta ao Claude: ele responde e ensina o assistente para a próxima vez.<div class="row"><button data-ask="${esc(m.none)}">Mandar ao Claude</button></div></div>`).join('');
  C.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{tab='videos';demo=b.dataset.d;renderTab()});
  C.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>close(()=>{location.hash=b.dataset.g}));
  C.querySelectorAll('[data-tb]').forEach(b=>b.onclick=()=>{tab=b.dataset.tb;renderTab()});
  C.querySelectorAll('[data-ask]').forEach(b=>b.onclick=()=>{tab='claude';renderTab();const r=ui.querySelector('input[value=pergunta]');if(r)r.checked=true;ui.querySelector('#axTx').value=b.dataset.ask});
  const last=C.lastElementChild;if(last)last.scrollIntoView({block:'nearest'})}

/* Como fazer (vídeos) */
let seekFn=null,raf=0,playing=false,t0=0,tcur=0,lastCap=-1;
function stopDemo(){cancelAnimationFrame(raf);raf=0;playing=false;try{speechSynthesis.cancel()}catch(e){}}
function tVid(B){const sc=DEMOS[demo].f(),hasTTS='speechSynthesis'in window;
  B.innerHTML=`<div class="chips" id="axDl">${Object.entries(DEMOS).filter(([k])=>!/^(shuttle|yoyo)$/.test(k)||screen()==='intermitente').map(([k,v])=>`<button data-k="${k}" aria-pressed="${k===demo}" >${esc(v.n)}</button>`).join('')}</div>
  <div class="axv"><canvas id="axCv" width="640" height="360" aria-label="Demonstração animada: ${esc(DEMOS[demo].n)}"></canvas><div class="pg"><i id="axPg"></i></div><div class="cap" id="axCap" aria-live="polite"></div></div>
  <div class="row"><button class="go" id="axPl">❚❚ Pausar</button><button id="axRe">↺ Do início</button>${hasTTS?`<button id="axSnd" aria-pressed="${ls.get(SND,true)}">🔊 Narração</button>`:''}</div>
  <ol class="axsteps" id="axSt">${sc.C.map(c=>`<li>${esc(c[1])}</li>`).join('')}</ol>
  <div class="row"><button class="pri" id="axGo">Fazer o teste agora</button></div>`;
  B.querySelectorAll('#axDl button').forEach(b=>b.onclick=()=>{demo=b.dataset.k;renderTab()});
  const cv=B.querySelector('#axCv'),g=cv.getContext('2d'),pg=B.querySelector('#axPg'),cap=B.querySelector('#axCap'),pl=B.querySelector('#axPl'),lis=[...B.querySelectorAll('#axSt li')];
  const fit=()=>{const w=Math.round(cv.clientWidth*(devicePixelRatio||1));if(w&&cv.width!==w){cv.width=w;cv.height=Math.round(w*9/16)}};
  const frame=t=>{fit();const W=cv.width,H=cv.height;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.fillStyle='#0a0a0a';g.fillRect(0,0,W,H);
    const k=W/640;g.setTransform(k,0,0,k,0,0);try{sc.draw(g,640,360,t)}catch(e){logErr('erro','Demonstração '+demo+': '+e.message,{stack:e.stack})}
    let ci=0;sc.C.forEach((c,i)=>{if(t>=c[0])ci=i});cap.textContent=sc.C[ci][1];lis.forEach((l,i)=>l.classList.toggle('on',i===ci));pg.style.width=Math.min(100,t/sc.dur*100)+'%';
    if(ci!==lastCap){lastCap=ci;if(playing&&hasTTS&&ls.get(SND,true))say(sc.C[ci][1])}};
  const loop=now=>{tcur=(now-t0)/1000;if(tcur>=sc.dur){tcur=sc.dur;frame(tcur);playing=false;pl.textContent='▶ Ver de novo';return}frame(tcur);raf=requestAnimationFrame(loop)};
  const play=()=>{if(tcur>=sc.dur)tcur=0;lastCap=-1;playing=true;t0=performance.now()-tcur*1000;pl.textContent='❚❚ Pausar';raf=requestAnimationFrame(loop)};
  pl.onclick=()=>{if(playing){stopDemo();pl.textContent='▶ Continuar'}else play()};
  B.querySelector('#axRe').onclick=()=>{stopDemo();tcur=0;play()};
  const sb=B.querySelector('#axSnd');if(sb)sb.onclick=()=>{const v=!ls.get(SND,true);ls.set(SND,v);sb.setAttribute('aria-pressed',v);if(!v)speechSynthesis.cancel()};
  B.querySelector('#axGo').onclick=()=>{const tgt={'salto-kid':'salto','salto-video':'salto','salto-quadril':'salto',shuttle:'intermitente',yoyo:'intermitente'}[demo]||demo;close(()=>{location.hash=tgt;
    if(tgt==='salto'){const m={'salto-video':'vid','salto-quadril':'acc'}[demo]||'cam',b=document.querySelector(`#jMode [data-v=${m}]`);if(b&&b.getAttribute('aria-pressed')!=='true')b.click()}
    if(tgt==='intermitente'){const s=document.getElementById('iProto');if(s&&demo==='shuttle'&&s.value!=='leger'){s.value='leger';s.dispatchEvent(new Event('change'))}if(s&&demo==='yoyo'&&s.value==='leger'){s.value='ir1';s.dispatchEvent(new Event('change'))}}})};
  seekFn=t=>{stopDemo();tcur=t;lastCap=-2;frame(t)};
  tcur=0;if(matchMedia('(prefers-reduced-motion: reduce)').matches){frame(0);pl.textContent='▶ Assistir'}else play()}
function say(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';u.rate=1.05;const v=speechSynthesis.getVoices().find(v=>/^pt(-|_)BR/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}

/* Verificar app */
async function checks(){const R=[],add=(ok,n,d,x='')=>R.push({ok,n,d,x});
  const ver=(document.getElementById('ver')||{}).textContent||'?';add(null,'Versão',ver.replace(/ ·.*/,''));
  add(navigator.onLine?true:null,'Internet',navigator.onLine?'Conectado: o app baixa atualizações.':'Sem internet: o app funciona com o que está no celular.');
  let S=null;try{localStorage.setItem('ftlab.t','1');localStorage.removeItem('ftlab.t');S=JSON.parse(localStorage.getItem('ftlab.v1')||'null');const kb=Math.round((localStorage.getItem('ftlab.v1')||'').length/1024);add(true,'Armazenamento',`Funcionando (${kb} KB de dados).`)}catch(e){add(false,'Armazenamento','O celular não deixa o app salvar dados: '+e.message)}
  if(S){const A=S.athletes||[],Rs=S.results||[],ids=new Set(A.map(a=>a.id));
    const noEst=A.filter(a=>!a.est).map(a=>a.nome),noCls=A.filter(a=>!a.idade||!a.sexo).map(a=>a.nome),orf=Rs.filter(r=>r.aid&&!ids.has(r.aid)).length,sem=Rs.filter(r=>!r.aid).length;
    add(A.length?true:null,'Atletas',`${A.length} cadastrado(s), ${Rs.length} resultado(s).`);
    if(noEst.length)add(false,'Estatura faltando',`${noEst.length} atleta(s) sem estatura: o salto sai errado.`,noEst.join(', '));
    if(noCls.length)add(false,'Idade ou sexo faltando',`${noCls.length} atleta(s) sem idade ou sexo: sem classificação.`,noCls.join(', '));
    if(orf)add(null,'Resultados de atletas removidos',`${orf} resultado(s) de atleta que não existe mais (aparecem no CSV).`);
    if(sem)add(null,'Resultados sem atleta',`${sem} resultado(s) salvos sem atleta escolhido.`)}
  const cam=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);let perm='';
  try{if(navigator.permissions){const p=await navigator.permissions.query({name:'camera'});perm=p.state}}catch(e){}
  add(cam?(perm==='denied'?false:true):false,'Câmera',!cam?'Este navegador não dá acesso à câmera.':perm==='denied'?'Permissão negada: libere a câmera nas configurações do Android.':perm==='granted'?'Permitida.':'Disponível (a permissão é pedida ao abrir).');
  add(typeof WebAssembly==='object',`Detector de corpo (WebAssembly)`,typeof WebAssembly==='object'?'Suportado.':'Não suportado: a câmera não detecta o corpo.');
  for(const f of['mp/vision_bundle.mjs','mp/pose_landmarker_lite.task']){try{const c=new AbortController(),r=await Promise.race([fetch(f,{signal:c.signal,cache:'no-store'}),new Promise((_,j)=>setTimeout(()=>j(new Error('demorou demais')),8000))]);c.abort();add(r.ok,'Arquivo '+f.split('/').pop(),r.ok?'OK.':'Faltando (HTTP '+r.status+').')}catch(e){if(e.name!=='AbortError')add(false,'Arquivo '+f.split('/').pop(),'Não carregou: '+e.message);else add(true,'Arquivo '+f.split('/').pop(),'OK.')}}
  add(!!(window.AudioContext||window.webkitAudioContext),'Som dos bipes',(window.AudioContext||window.webkitAudioContext)?'Disponível.':'Indisponível.');
  const ap=+((navigator.userAgent.match(/TFApp\/(\d+)/)||[])[1]||0),C=window.CORRIDA,en=C&&C.energia?C.energia():null;
  add(window.KinetraGPS?ap>=10||null:/TFApp\//.test(navigator.userAgent)?false:null,'GPS para o teste de Cooper',!window.KinetraGPS?/TFApp\//.test(navigator.userAgent)?'Este app instalado não lê o GPS: instale o Kinetra 11, pelo botão do início.':'Pelo navegador, só com a tela acesa.':ap>=10?'Disponível. Se o GPS parar com a tela apagada, o app religa e segue pelos passos.':'Disponível, mas sem apagar a tela: o Kinetra 11 também mede com ela apagada.');
  if(en){add(en.livre?true:null,'Bateria do Kinetra',en.livre?'Sem limite do Android.':'O Android pode limitar o app e cortar o GPS com a tela apagada. Toque em Permitir na tela do Cooper.');if(en.eco)add(null,'Economia de energia',`Está ligada e pode parar o GPS com a tela apagada: desligue antes de correr. Modo de localização do Android: ${en.modo}.`)}
  const cu=S&&(S.results||[]).filter(r=>r.test==='cooper'&&r.values&&r.values.metodo==='gps').at(-1);
  if(cu){const v=cu.values,d=C&&C.diario?C.diario(cu.diario):'';add(v.conferir?null:true,'GPS no último Cooper',`${String(cu.date||'').slice(8,10)}/${String(cu.date||'').slice(5,7)}: ${v.distancia_m} m, precisão de ${v.precisao_gps_m||'?'} m por ponto.${v.conferir?` Conferir: ${v.conferir}.`:''}${v.passos_s?` ${v.passos_s} s medidos pelos passos.`:''} Metros por minuto: ${v.parciais_m||'?'}.${d?` O que aconteceu: ${d}.`:''}`)}
  add('DeviceMotionEvent'in window?true:null,'Sensor de movimento (modo Quadril)','DeviceMotionEvent'in window?'Disponível.':'Indisponível neste aparelho.');
  const cv=(navigator.userAgent.match(/Chrome\/(\d+)/)||[])[1];add(cv&&+cv<90?false:true,'Navegador do sistema',cv?`Chrome/WebView ${cv}${+cv<90?': antigo, atualize o “Android System WebView” na Play Store.':'.'}`:navigator.userAgent.slice(0,80));
  return R}
let lastChecks=null;
const quando=e=>new Date(e.t).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})+(e.v?', versão '+e.v:'');
function errList(){const E=ERR.filter(e=>!e.ok).slice().reverse();return E.length?E.map(e=>`<div class="er"><b>${esc(e.kind==='erro'?'Erro':e.kind==='recurso'?'Arquivo não carregou':'Aviso')}${e.n>1?` (${e.n}×)`:''}</b>: ${esc(e.msg)}<small>${esc(quando(e))} · tela ${esc(e.screen)}${e.src?' · '+esc(e.src)+(e.line?':'+esc(e.line):''):''}</small></div>`).join(''):'<p class="note">Nenhum erro registrado. 👍</p>'}
async function tDiag(B){ls.set(EVIS,Date.now());B.innerHTML=`<h3 style="margin:0 0 6px">Erros registrados</h3><div id="axE">${errList()}</div>
  <div class="row"><button class="go" id="axSend">Mandar ao Claude</button><button id="axClr">Marcar como vistos</button></div>
  <h3 style="margin:16px 0 6px">Verificação do app</h3><div class="dg" id="axK"><span class="note">Conferindo…</span></div>
  <div class="row"><button id="axAgain">Verificar de novo</button><button id="axCopy">Copiar relatório</button></div>`;
  B.querySelector('#axClr').onclick=()=>{ERR.forEach(e=>e.ok=true);ls.set(EKEY,ERR);badge();B.querySelector('#axE').innerHTML=errList()};
  B.querySelector('#axSend').onclick=()=>{tab='claude';renderTab();const r=ui.querySelector('input[value=erro]');if(r)r.checked=true;const E=ERR.filter(e=>!e.ok&&e.kind!=='aviso');ui.querySelector('#axTx').value=E.length?'O assistente registrou '+E.length+' erro(s). ':'';ui.querySelector('#axTx').focus()};
  B.querySelector('#axCopy').onclick=async()=>{copy(await report(true))};
  const run=async()=>{const K=B.querySelector('#axK');K.innerHTML='<span class="note">Conferindo…</span>';lastChecks=await checks();if(!K.isConnected)return;
    K.innerHTML=lastChecks.map(c=>`<b aria-hidden="true">${c.ok===true?'✅':c.ok===false?'⚠️':'ℹ️'}</b><div><b style="font-size:15px">${esc(c.n)}</b><br><span class="note">${esc(c.d)}${c.x?' ('+esc(c.x)+')':''}</span></div>`).join('')};
  B.querySelector('#axAgain').onclick=run;run()}
async function report(full){const c=lastChecks||await checks(),E=ERR.filter(e=>!e.ok);
  return['Tela: '+screen(),'Data: '+new Date().toLocaleString('pt-BR'),'Aparelho: '+navigator.userAgent,'',
   'Verificação:',...c.map(x=>`- ${x.ok===true?'OK':x.ok===false?'PROBLEMA':'info'} · ${x.n}: ${x.d}`),'',
   'Erros registrados ('+E.length+'):',...E.map(e=>`- [${e.kind}${e.n>1?' '+e.n+'x':''}] ${e.msg} (${quando(e)}, tela ${e.screen}${e.src?', '+e.src+':'+e.line:''})${full&&e.stack?'\n    '+e.stack.split('\n').slice(0,4).join('\n    '):''}`)].join('\n')}
function copy(t){const done=()=>{const x=document.getElementById('toast');if(x){x.textContent='Copiado';x.style.display='block';setTimeout(()=>x.style.display='none',2000)}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,()=>fb());else fb();
  function fb(){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');done()}catch(e){}a.remove()}}

/* Pedir ao Claude */
function tClaude(B){B.innerHTML=`<p class="lead" style="margin:0 0 10px">Escreva o que aconteceu ou o que você quer. O Claude recebe pelo GitHub, corrige e publica; o app se atualiza sozinho quando houver internet.</p>
  <div class="seg" role="radiogroup" style="margin-bottom:10px">${[['erro','Erro'],['melhoria','Melhoria'],['pergunta','Pergunta']].map(([v,n],i)=>`<label class="btn"><input type="radio" name="axK" value="${v}" ${i?'':'checked'}> ${n}</label>`).join('')}</div>
  <textarea class="axt" id="axTx" placeholder="Ex.: no salto ao vivo, depois do 2º salto a tela travou."></textarea>
  <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="axRep" checked style="min-height:auto"> Incluir relatório técnico (erros e verificação, sem nomes de atletas)</label>
  <div class="row"><button class="go" id="axGh">Enviar ao Claude</button><button id="axCp">Copiar texto</button></div>
  <p class="note">“Enviar ao Claude” abre o GitHub já preenchido: confira e toque em <b>Submit new issue</b> (precisa estar logado no GitHub). Sem GitHub, use “Copiar texto” e cole numa conversa com o Claude.</p>`;
  const build=async()=>{const k=(B.querySelector('input[name=axK]:checked')||{}).value||'erro',tx=B.querySelector('#axTx').value.trim();
    const ttl='[App] '+({erro:'Erro',melhoria:'Melhoria',pergunta:'Pergunta'}[k])+': '+(tx.split('\n')[0].slice(0,70)||'(sem descrição)');
    let body=(tx||'(sem descrição)')+'\n\n';if(B.querySelector('#axRep').checked){let r=await report(k==='erro');if(r.length>3500)r=r.slice(0,3500)+'\n…(cortado)';body+='<details><summary>Relatório do app</summary>\n\n```\n'+r+'\n```\n</details>\n'}
    body+='\n_Enviado pelo assistente do app._';return{ttl,body,k}};
  B.querySelector('#axGh').onclick=async()=>{const{ttl,body,k}=await build();const u=`https://github.com/${REPO}/issues/new?title=${encodeURIComponent(ttl)}&labels=${encodeURIComponent('app-'+k)}&body=${encodeURIComponent(body)}`;
    const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()};
  B.querySelector('#axCp').onclick=async()=>{const{ttl,body}=await build();copy(ttl+'\n\n'+body)}}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
window.Assistente={open,como:id=>open('videos',demoFor(id)),log:logErr,seek:t=>seekFn&&seekFn(t)};
})();
