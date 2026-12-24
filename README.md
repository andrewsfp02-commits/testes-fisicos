# Laboratório de testes físicos

App de celular para testes físicos: salto e alcance com câmera ao vivo (MediaPipe Pose), salto no chão (celular no chão como tapete de contato; dois pés ou uma perna, com a assimetria entre as pernas), sprint com linha de chegada pela câmera, shuttle run 20 m e Yo-Yo IR1/IR2 com bipes, altura e envergadura por foto, histórico de atletas.

- O APK Android baixa `index.html` deste repositório (branch main, via raw.githubusercontent.com) quando há internet e usa a cópia guardada quando está offline. Para atualizar o app, basta enviar um commit para main.
- `mp/` contém o MediaPipe Tasks Vision 0.10.21 (Apache 2.0) e o modelo pose_landmarker_lite.
- `assistente.js` é o assistente do app (ícone de balão no topo): tira dúvidas sem internet, mostra demonstrações animadas de cada teste antes de aplicar, registra erros e confere câmera, detector e dados, e abre um pedido no GitHub (issue com título `[App] ...`) para o Claude corrigir e publicar em main.
- `video-rapido.js` lê o vídeo do salto em sequência com o decodificador do celular (WebCodecs) e entrega cada quadro reduzido (lado maior 1024 px). O app analisa ~12 quadros/s com o atleta parado e todos os quadros perto de cada salto. Se o celular não tiver WebCodecs ou não ler o formato, o app usa a leitura compatível (pula de quadro em quadro no vídeo).
- `salto-chao.js` mede o salto com o celular no chão, encostado na parede (tela Salto no chão). Sem MediaPipe: compara quadros em tons de cinza, acha a linha do chão embaixo dos pés, o trecho em que o tênis some dela (voo) e ajusta uma parábola à sola perto da decolagem e do pouso. Altura = g·t²/8. Sem parábola confiável, não dá número. Testado em vídeos 3D simulados (de frente e de lado, 30 a 240 q/s).
