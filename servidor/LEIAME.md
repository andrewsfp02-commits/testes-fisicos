# Servidor do Kinetra (Firebase, plano gratuito Spark)

O app fala direto com o Firebase: Authentication (e-mail e senha) e Firestore (banco). Não há código rodando em servidor. Quem vê o quê está em `firestore.rules`.

## Criar (uma vez, na conta Google do Andrews)
1. https://console.firebase.google.com > Criar projeto > nome `kinetra`. Google Analytics: desligado. Continuar no plano Spark (sem cartão).
2. Authentication > Começar > E-mail/senha > ativar só a primeira opção > Salvar. Em Modelos, idioma português.
3. Firestore Database > Criar banco > edição Standard > local `southamerica-east1` (São Paulo; não dá para mudar depois) > modo de produção.
4. Firestore > Regras > apagar tudo, colar `firestore.rules` inteiro > Publicar.
5. Configurações do projeto > Geral > Seus apps > ícone `</>` > nome `Kinetra` > Registrar. Copiar `apiKey` e `projectId` para `CFG` em `nuvem.js` (`chave` e `projeto`).
6. Configurações do repositório no GitHub > Pages > Deploy from a branch > `main` / root. É onde o link do convite abre.

`apiKey` e `projectId` não são secretos: vão em qualquer app que usa Firebase. Nunca pôr no repositório a chave de conta de serviço (arquivo .json).

## Dados
| Documento | Quem lê | Quem escreve |
|---|---|---|
| `prof/{uid}` | ele e os alunos dele | ele |
| `convites/{código}` | quem tem o código (só nome do professor e da turma) | o professor |
| `turmas/{id}` | o professor e os alunos da turma | o professor |
| `alunos/{uid}` | o aluno e o professor atual | o aluno; o professor só cadastro, turma e confirmação do responsável |
| `alunos/{uid}/res` | os dois | o aluno; o professor só o que ele mediu |
| `alunos/{uid}/log`, `dia` | os dois | o aluno |
| `alunos/{uid}/tr/atual` | os dois | o professor |

## Limites do plano gratuito
50 mil leituras e 20 mil escritas por dia, 1 GB. Cada consulta do professor lê um documento por aluno; os resultados só são lidos quando algo mudou.
Passou do limite: o envio para até o dia seguinte e nada se perde, porque tudo fica no celular.

## Testar
Precisa de Java 21 e `firebase-tools@14`. Nesta pasta:
- `firebase emulators:exec --project demo-kinetra "node regras.test.js"`: 74 conferências de quem pode e quem não pode.
- `firebase emulators:start --project demo-kinetra` e, em outro terminal, `node ida-e-volta.test.js` (Playwright): professor e aluna em celulares simulados, sem internet, celular novo, sair e apagar. `FOTOS=pasta` guarda as telas.
- `REAL=1 node ida-e-volta.test.js`: o mesmo caminho no servidor de verdade, com contas inventadas que o teste apaga no fim. Última vez: 02/01/2027, 38 certos, 0 errados.

## Estado
Criado em 02/01/2027: projeto `kinetra-a5b3b`, plano Spark, banco em `southamerica-east1`. Mudou `firestore.rules`? Publicar de novo no console: o arquivo daqui não vai sozinho.
