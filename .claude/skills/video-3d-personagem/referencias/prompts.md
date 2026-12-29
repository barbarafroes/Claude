# Prompts dos dois estilos

Troque o que está entre colchetes. Nesta skill, a frase curta basta. A versão completa serve para outra conversa ou ferramenta.

## Realista

**Curto:** "No estilo realista, faz ela [ação] em [lugar], [hora do dia]."

**Completo:**
> Crie em Three.js, só com código, uma cena 3D vertical 1080×1920, 30 fps, 12 segundos em loop, com acabamento de animação 3D de cinema.
>
> **Personagem:** designer de pele clara com sardas, rosto oval, meio sorriso, cabelo preto liso em rabo de cavalo alto com franja e mechas finas. Óculos retangulares retrô de armação preta grossa e lente verde. Fone prata com rosa. Jaqueta vermelha reta com gola e botões, camiseta branca, jeans escuro, tênis vermelho. Sem logos na roupa. Corpo com proporção humana em superfície contínua, mãos com dedos e dobras de tecido nas articulações.
>
> **Situação:** [ela trabalha em um computador antigo de tubo, em uma mesa azul na beira da estrada, com placa vermelha 24H e postes].
>
> **Luz:** [sol baixo de fim de tarde], sombras suaves, oclusão do céu, luz da tela no rosto, uma lâmpada com feixe volumétrico.
>
> **Materiais:** PBR com roughness map e bump map, clearcoat nos plásticos, metal refletindo o céu em HDR.
>
> **Câmera:** média de 16 amostras por quadro para sombra suave, profundidade de campo e motion blur. Tone mapping ACES, bloom só nas luzes, vinheta e grão leves.
>
> **Planos:** geral (0 a 4,5 s), close em que ela vira e olha para a câmera (4,5 a 7,5 s), por trás mostrando a tela (7,5 a 10 s), geral fechando o loop.
>
> **Som:** só da ação, sincronizado, sem música.

## Pintado (low poly)

**Curto:** "No estilo pintado, faz ela [ação] em [lugar]."

**Completo:**
> Crie em Three.js, só com código, uma cena 3D low poly vertical 1080×1920, 12 segundos em loop, animada a 15 quadros por segundo, com acabamento de pintura.
>
> **Personagem:** designer low poly com faces planas, pele clara, cabelo preto liso em rabo de cavalo alto, óculos redondos verdes, goggles na testa, fone prata com rosa. Jaqueta vermelha, camiseta menta, jeans azul, tênis vermelho. Sem logos na roupa.
>
> **Situação:** [ela trabalha em um computador antigo de tubo na beira da estrada, com placa vermelha 24H, postes, lanche, lata e revistas na mesa].
>
> **Paleta fixa:** azul-aço #4680B4, azul-claro #8CC3D6, menta #8FF0C4, vermelho #D83A48, roxo #6A3F7E, verde dos óculos #5BE38E, contornos escuros #33203A. Chão e céu em azul-esverdeado.
>
> **Acabamento:** filtro Kuwahara de raio 4, que cria pinceladas, sombras puxadas para o roxo e luzes puxadas para o verde. Texturas pequenas sem suavização. Sem bloom nem motion blur.
>
> **Planos e som:** iguais aos do realista.

## Filme curto: o refri acabou (realista)

> No estilo realista, em loop de 27 s, no entardecer: a designer dá o último gole de refri na mesa ao lado da janela, com um notebook de alumínio. Ela amassa a lata e joga para o lado, onde já há várias. Sai de conversível vermelho pela cidade, para na loja de conveniência, anda pelo corredor, pega uma lata na geladeira e paga no caixa. Volta pela cidade, aparece já no quarto, senta e bebe. Sons normais, sem agudos. O último gole é o primeiro quadro. Mostre primeiro uma imagem de cada plano.

Modelo para outros filmes: **estilo + hora do dia + lugares com detalhes + ações em ordem + como o fim encontra o começo + "mostre as imagens primeiro"**.
