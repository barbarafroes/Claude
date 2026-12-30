---
name: video-3d-personagem
description: Cria imagens e vídeos 3D verticais em loop com a personagem designer (rabo de cavalo preto, fone prata e rosa, jaqueta vermelha), feitos só com código (Three.js), sem gerador de vídeo e sem gastar créditos. Tem dois estilos aprovados, "realista" (animação 3D de cinema) e "pintado" (low poly com pintura e cores azul, menta, vermelho e roxo). Use quando a pessoa pedir um vídeo ou cena da personagem, uma nova situação, "faz ela em tal lugar", "no estilo realista", "no estilo low poly", "no estilo pintado", ou quiser mudar roupa, cenário, luz ou câmera desses vídeos.
---

# Vídeo 3D da personagem

O motor já desenha a personagem, os objetos, a luz e a câmera. Cada vídeo novo é **um arquivo de situação** em `situacoes/`. Não reescreva a cena do zero.

| Estilo | Visual | Ritmo de render |
|---|---|---|
| `realista` | Luz de cinema, tecido com dobras, foco e desfoque de movimento. Óculos retangulares pretos, franja, jaqueta de botões. Ver `exemplos/realista.jpg` | uns 5 a 10 s por quadro em cada navegador |
| `pintado` | Low poly com pinceladas, paleta fixa. Óculos redondos verdes e goggles na testa. Ver `exemplos/pintado.jpg` | menos de 1 s por quadro |

A personagem é a mesma nos dois, com visual próprio em cada um. Mantenha essas diferenças, porque foram aprovadas assim.

## Passo a passo

1. **Entenda a situação.** Lugar, ação, estilo, hora do dia. Se faltar o estilo, faça uma imagem de teste em cada um. Não trave com perguntas que dá para resolver com um bom padrão.
2. **Veja as imagens de `exemplos/`** para saber o nível a atingir.
3. **Copie `situacoes/modelo.js`** para um nome novo e preencha. As opções estão em `referencias/situacao.md`.
4. **Teste em imagem**, um quadro de cada plano:
   ```bash
   SAIDA=<pasta temporária> node motor/gerar.js situacoes/<nome>.js realista teste 1 6.2 8.7
   ```
   Abra as imagens e olhe de verdade: mãos, objetos atravessando, rosto coberto, enquadramento, cor. Corrija e repita.
5. **Sempre entregue os quadros em imagem primeiro**, um por plano, e espere a aprovação antes de renderizar o vídeo. A pessoa pediu isso como regra.
6. **Renderize o vídeo** em segundo plano, porque demora:
   ```bash
   SAIDA=<pasta> node motor/gerar.js situacoes/<nome>.js realista video
   ```
   Se for interrompido, o mesmo comando continua de onde parou. O som sai junto.
7. **Confira** quadros de todos os planos e a duração com `ffprobe` antes de entregar.

As dependências são instaladas sozinhas na primeira vez. É preciso ter Node, ffmpeg e Playwright com Chromium.

## Regras aprovadas

- Tudo por código. Não use MCP, Higgsfield ou outro gerador, a não ser que a pessoa peça.
- Vertical 1080×1920, em loop: o último quadro encontra o primeiro.
- Sem logo na roupa. Marcas reais viram versões sem logo.
- Som só da ação (teclas, cliques, ambiente), sem música, salvo pedido.
- Sons graves e naturais, nunca agudos. Ver "Sons de filme" em `referencias/situacao.md`.
- Você não ouve o áudio. Diga isso e peça para a pessoa conferir.
- O realista parece animação 3D de cinema, não filmagem de pessoa real. Diga isso se a expectativa for outra.
- Textos para a pessoa em português simples.

## Referências

- `referencias/situacao.md`: todas as opções do arquivo de situação, inclusive filme com vários lugares (`situacoes/refri.js`), em que ela anda, dirige e segura objetos.
- `referencias/prompts.md`: os prompts prontos dos dois estilos, para usar aqui ou em outra ferramenta.
- `referencias/tecnicas.md`: técnicas de realismo e erros já resolvidos. Leia antes de mexer no motor.

Se mexer em `motor/`, renderize `situacoes/estrada.js` antes e depois nos dois estilos e compare. Ela não pode mudar.

## Terceiro estilo: "ps1" (low poly em neon duplo)

Olho de peixe e visual de PlayStation 1. Leia `referencias/ps1.md` antes de usar.
