# Arquivo de situação

Coordenadas em metros. X para a esquerda dela, Y para cima, Z para a frente dela (o monitor fica em z = 0,48). Ela está sentada em (0,04, 0, -0,27), com a cabeça perto de y = 1,2. O tampo da mesa fica em y = 0,74. Tempo em segundos.

| Campo | O que faz |
|---|---|
| `duracao` | 12 por padrão. Múltiplo de 6 |
| `letreiro` | Texto da placa na estrada |
| `cenario(ctx)` | Constrói um lugar novo. Substitui a estrada |
| `ceu`, `chao` | Só no realista com cenário próprio. `ceu: false` para interior ou noite; `chao: 'terra'` |
| `luz` | `sol: { dir: [x,y,z], cor, forca }`, `ceu: { cor, chao, forca }`, `rosto` (luz do close) |
| `camera` | Plano geral: `{ p0, p1, l, f }` (de, para, alvo, lente em graus) |
| `planos` | Substitui todos os planos (abaixo) |
| `olhar` | Quando ela olha para a câmera: `[[5.2, 7]]`. `[]` para nunca |
| `cores` | `{ pintado: {...}, realista: {...} }`, com as chaves de `motor/estilos.js` (`desk`, `chair`, `can`, `beige`, `denim`, `art`...) |
| `personagem` | Realista: `sorriso`, `franja`, `mechas`, `compr`, `camisa`, `boca`, `roupa: { cor, cor2, jeans, lista... }`, `oculos: { cor, lente, w, h... }`. Pintado: `goggles` |
| `esconder` | `mesa monitor cacto adesivo gabinete teclado mouse pad cabo revistas lata cadeira lanche fone oculos` |
| `tela(g, t, { w, h, ST })` | Desenha outra coisa na tela do computador (canvas 2D, 256×200) |
| `maos(t, m, ctx)` | Muda `m.direita` e `m.esquerda` (posição do pulso no mundo). Alcance de 0,48 m do ombro |
| `cabeca(t, rot)` | Ajusta a rotação da cabeça |
| `animar(t, ctx)` | Move objetos. Guarde referências em `ctx.mem` dentro de `cenario` |
| `eventos` | `{ teclas: [[t, dedo, 0 ou 1]], cliques: [t], cadeira: [t, t] }`. Sem ele, é criado sozinho |
| `sons` | `teclado`, `cliques`, `cadeira`, `ventoinha` (false desliga), `ambiente` |

## Planos

```js
planos: [
  { inicio: 0, fim: 4.5, camera: [[3.45,1.95,2.95],[3.15,1.88,3.2]], alvo: [[.03,1.06,.16]], lente: 34 },
  { inicio: 4.5, fim: 7.5, camera: [[1.62,1.42,1.15],[1.42,1.38,1.3]], alvo: [[.05,1.17,-.17]], lente: 22, rosto: true },
  { inicio: 7.5, fim: 12, camera: [[.98,1.7,-.92],[.9,1.62,-.82]], alvo: [[.1,1,.36]], lente: 40, atras: true },
]
```

`rosto` liga a luz do close. `atras` troca `ctx.fundo` por `ctx.frente` (o que se vê atrás do monitor). Os planos cobrem toda a duração, sem buracos. Para loop suave, a câmera do último plano termina onde a do primeiro começa.

## O que vem em `ctx`

`THREE, scene, fundo, frente, add(pai, geometria, material, pos, rot, escala), box, loft, ring, mat, M, tex(l, a, desenhar, repetir), noise, blotch, V, rnd, domo(desenhar), feixe, moitas, OBJ, DT, RL (true no realista), estilo, mem`

- Use `rnd()`, nunca `Math.random()`: cada quadro é feito em navegadores diferentes e precisa sair igual.
- `animar`, `maos` e `cabeca` recebem só o tempo. Calcule tudo a partir de `t`, sem acumular estado.
- Interior no realista: construa como estúdio, sem teto nem parede do lado da câmera. Com a sala fechada, a luz do céu não entra e tudo fica preto.
- Muitas luzes pontuais deixam o render lento. Prefira material que brilha mais uma ou duas luzes.

## Filme com vários lugares e corpo livre

Exemplo completo: `situacoes/refri.js` (quarto, rua, loja, geladeira, caixa e carro, 11 planos em 27 s).

| Campo | O que faz |
|---|---|
| `corpo(t, ctx)` | Assume o corpo inteiro e devolve a pose (abaixo). Desliga `maos`, `cabeca` e o olhar automático |
| `antes(t, plano, ctx)` | Roda antes de cada quadro. Use para mostrar só o grupo do lugar e trocar a luz |
| no plano: `foco`, `raio` | Ponto nítido `[x,y,z]` e quanto o fundo desfoca |
| no plano: `sombra` | Metade da área com sombra, em metros. Uns 3 no quarto, 4 para carro, 6 para fachada |
| no plano: `amostras` | Qualidade só daquele plano |
| `luz.entardecer` | 0 a 1: céu laranja, rosa e azul-escuro |

Pose de `corpo`:

```js
{ pos: [x, y, z], giro, alt,          // alt: 0 sentada, .235 em pé, -.21 no carro
  tomba, oculta,                       // inclina o tronco; esconde a personagem
  cabeca: [cima/baixo, lado, inclina], rabo: [lado, balanço],
  pes: [direito, esquerdo],            // { p: tornozelo, toe: ponta do pé }
  maos: [direita, esquerda] }          // { p: Vector3 do pulso, q: Quaternion, curva: dedos, cotovelo }
```

- As posições de mãos e pés são **relativas ao corpo**: para uma altura no mundo, subtraia `alt`.
- Objeto na mão: não o coloque dentro da mão (ela é refeita a cada quadro). Posicione com `ctx.maoD.matrixWorld`, como a função `naMao`.
- Reaproveite de `refri.js`: `passo` (andar), `pega` (segurar lata), `solta` (mão livre), `misto` (transição), `amassa`, `fazCarro`, `gondola`, `geladeiras`, `letreiro`, `palmeira`, `predioTex`.
- Carro andando: o carro fica parado e a rua passa, repetindo a cada quarteirão.
- `ctx` extra: `maoD, maoE, sol, SUN, ceuM, luzCeu, telaTex` e `malha(f, min, max, passo, cor)`, que transforma uma fórmula de distância em objeto liso (carroceria, almofadas).
- Loja e quarto aceitam teto se ele não fizer sombra (`castShadow = false`).
- `personagem: { couro: true }` fecha a falha de cabelo na têmpora. Use em cenas novas.
- Com `corpo`, a duração pode ser qualquer uma. Confira que a pose e a câmera do último quadro são as do primeiro.

### Sons de filme

A pessoa pediu sons **normais, nada agudos**. Use `sons: { teclado: false, cliques: false, cadeira: false, ventoinha: false, corte: 2200, efeitos: [[tipo, segundo, ...]] }`. `corte` abafa tudo acima dessa frequência.

`gole t` · `amassa t dur` · `lata t vol` · `baque t vol` · `passo t pé` · `pano t dur` · `porta t` · `bip t` · `abre t` · `cadeira t` · `sala ini fim` · `loja ini fim` · `motor ini fim graveInicial graveFinal`
