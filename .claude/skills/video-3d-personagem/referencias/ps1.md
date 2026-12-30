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
- História completa em 11 cenas: `situacoes/ps1-refri.js` (quarto, rua em movimento, geladeira por dentro, caixa). Reaproveita cenários de `ps1-role.js`.
- Climas de luz (em teste): variável `CLIMA=neon|flash|infra|eclipse|acido` antes do comando; sem ela, vale o pôr do sol. Definidos em `CLIMAS` no `motor/ps1.js` (luz, céu, pontos, paleta). Sombra dura vem do `sol`; interiores fechados usam `sombra: 0`.
- Corpo, roupa e rosto são facetados: `facetas(geometria, centro)` grava um tom por triângulo.
- **Luz aprovada: neon duplo** (`neon`, ciano de um lado e rosa do outro). É a favorita; use como padrão com `clima: 'neon'` na situação. Os outros climas são só opções.
- Vídeo pronto: `ps1-refri.js` (27 s, 15 quadros por segundo, cerca de 1 min de render): `node motor/gerar.js situacoes/ps1-refri.js ps1 video`. Sons em `sons.efeitos`, com `corte: 2200` para não ter agudos.
- Conferir antes de entregar: nenhuma cena parada demais (toda cena precisa de um gesto claro) e lata/mão sem entrar no rosto.
