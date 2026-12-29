# Técnicas e erros já resolvidos

## O que dá realismo
Peça a técnica pelo nome; "deixa mais realista" não funciona. Aplique nesta ordem, uma por vez: forma (high-poly, ruído procedural) → materiais (PBR, roughness, clearcoat) → luz e sombra (directional shadows, ambient occlusion) → reflexos → neblina, feixe volumétrico, partículas → bloom, motion blur, profundidade de campo → som.

## Arquivos do motor
- `cena.js`: texturas, objetos, personagem, animação, planos.
- `corpo.js`: corpo e roupa do realista como campo de distância convertido em malha, refeito a cada quadro.
- `real.js`: rosto, olhos, céu, chão e o renderizador que soma amostras.
- `estilos.js`: cores e ajustes. O pintado é o 6 e o realista é o 9; os outros são testes antigos.
- `eventos.js` e `sons.js`: ritmo da digitação e trilha sincronizada.

## Erros já resolvidos
| Sintoma | Causa e solução |
|---|---|
| Corpo de "boneco inflado" | Tubos separados. Use a superfície contínua de `corpo.js` |
| Pintado sem brilhos | Ajuste de shader do realista vazou. `ligarLuzRealista()` só roda no realista |
| Céu preto no realista | Alcance da câmera curto. Precisa de 200 |
| Pontinhos brilhando no cabelo | Reflexo forte demais. Limite por amostra em 3,5 e `specularIntensity` baixo |
| Cabeça tapando a tela por trás | Câmera ao lado, não atrás |
| Só um núcleo trabalhando | Um navegador por processo, não várias abas |
| Quadros diferentes entre si | `Math.random()`. Use `rnd()` |

## Limitações conhecidas
- No começo do close, aparece um pouco de pele na têmpora, entre a franja e o cabelo preso.
- Na virada rápida, há um leve granulado no cabelo.
