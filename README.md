# Laboratório de testes físicos

App de celular para testes físicos: salto e alcance com câmera ao vivo (MediaPipe Pose), sprint com linha de chegada pela câmera, shuttle run 20 m e Yo-Yo IR1/IR2 com bipes, altura e envergadura por foto, histórico de atletas.

- O APK Android baixa `index.html` deste repositório (branch main, via raw.githubusercontent.com) quando há internet e usa a cópia guardada quando está offline. Para atualizar o app, basta enviar um commit para main.
- `mp/` contém o MediaPipe Tasks Vision 0.10.21 (Apache 2.0) e o modelo pose_landmarker_lite.
- `assistente.js` é o assistente do app (ícone de balão no topo): tira dúvidas sem internet, mostra demonstrações animadas de cada teste antes de aplicar, registra erros e confere câmera, detector e dados, e abre um pedido no GitHub (issue com título `[App] ...`) para o Claude corrigir e publicar em main.
