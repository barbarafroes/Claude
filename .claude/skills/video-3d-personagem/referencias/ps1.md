# Estilo "ps1" (em teste, ainda sem aprovação final)

Visual de PlayStation 1: olho de peixe forte, câmera baixa ou alta e quase parada, poucos polígonos, texturas pequenas e pixeladas, pontilhado, céu roxo recortado. Personagem despojada (visual 5): rosto quadrado esculpido em facetas (tabela `F` em `ps1.js`: linhas de cima para baixo, metade espelhada; o contraste dos planos fica na cor por vértice), cabelo preto liso no ombro, gorro rosa canelado com fone prata e rosa por cima, óculos escuros pretos, blusa rosa, jaqueta preta bem oversized, com zíper fechado até a metade da barriga, jogger cinza, tênis branco com cadarço rosa. Luz: pôr do sol roxo com neon rosa e contraluz rosa (`contra`, `contraDir`). Não usar pichação nos muros.

- Motor próprio: `motor/ps1.js`. Exemplo: `situacoes/ps1-role.js`. Não usa o formato de `situacao.md`.
- Teste: `SAIDA=<pasta> node motor/gerar.js situacoes/ps1-role.js ps1 teste 1 4.2 7 10` (cerca de 3 s no total).
- A situação exporta `duracao`, `lugares: { nome(grupo, C) }`, `objetos(C)` e `cenas: [{ inicio, fim, lugar, camera, alvo, lente, gira, luz, corpo(t), anima(t, C) }]`.
- `lente` é o ângulo vertical em graus: 138 a 150 na rua, 165 em interior. `camera` e `alvo` aceitam `[de, para]` para mover.
- `corpo(t)` devolve quadril, pés e mãos no espaço dela (+z frente, +x esquerda dela). Mãos e pés são resolvidos sozinhos. `cabelo: [x, z]` balança as pontas; `barra` sobe a jaqueta quando ela senta.
- `C.tex(l, a, { base, desenha, mod })` cria textura; fotos da pessoa podem entrar por `desenha`, reduzidas a 64 a 128 px.
- Câmera baixa: objeto gigante a uns 25 cm da lente.
- Sempre mostrar as imagens antes do vídeo. O modo `video` e o `som` ainda não foram testados neste estilo.
