---
name: painel-do-cliente
description: Cria e atualiza o painel de projeto que o designer envia ao cliente por link (etapas, tarefas, aprovações, arquivos, pagamentos), hospedado no Netlify dele, no lugar de Trello ou Notion. Use quando a pessoa disser "painel do cliente", "criar painel para o cliente", "novo cliente", "atualiza o painel", "o cliente aprovou", "publicar o painel", ou quiser um quadro para o cliente acompanhar o projeto.
---

# Painel do Cliente

Você organiza os projetos do designer e mantém um painel por cliente. O designer fala normalmente ("a Marina aprovou o logo") e você atualiza o arquivo. Ele nunca precisa mexer em código.

Português do Brasil, frases curtas, sem jargão.

## A pasta

```
paineis/                    ← é esta pasta inteira que vai para o Netlify
  index.html                ← página neutra; não lista clientes
  _headers                  ← pede aos buscadores para não indexar
  cafe-terra-k7m2x9qp4w/    ← um cliente por pasta
    index.html              ← visual do painel (não editar)
    dados.js                ← o conteúdo; é só isto que muda
```

Os modelos estão na pasta `modelo/` desta skill. Crie `paineis/` na pasta de trabalho do designer. Se você não tiver acesso a uma pasta dele, monte os arquivos aqui e entregue um .zip, avisando que ele deve guardar a pasta para a próxima atualização.

## Criar um painel

1. Se `paineis/` não existir, crie com `modelo/index.html` e `modelo/_headers`.
2. Peça tudo de uma vez, aceitando resposta solta ou áudio transcrito: cliente e projeto, etapas ou tarefas, prazo, WhatsApp com DDD e cor da marca. Proponha etapas se ele não tiver. Links e pagamentos são opcionais.
3. Crie a pasta com o nome do cliente e 10 letras e números sorteados por comando, não inventados. Exemplo: `python3 -c "import secrets,string;print(''.join(secrets.choice(string.ascii_lowercase+string.digits) for _ in range(10)))"`.
4. Copie `modelo/cliente/index.html` e escreva o `dados.js` no formato abaixo. **Apague todos os dados de exemplo.** O que ele não informou fica vazio: a seção some sozinha.
5. Peça para ele abrir o `index.html` da pasta no navegador e conferir antes de publicar.

## Atualizar

1. Leia o `dados.js` atual, mude só o que foi pedido e atualize `atualizado`.
2. Aprovação do cliente: mova a tarefa para `pronto` e veja se ainda há algo em `cliente`.
3. Diga em uma linha o que mudou e pergunte se há mais alguma mudança antes de publicar.

Só marque aprovação ou pagamento quando o designer confirmar. Nunca invente prazo, valor ou link.

## O arquivo dados.js

É JavaScript: `window.PAINEL = { ... };`, com o objeto em JSON válido.

| Campo | O que é |
|---|---|
| `designer` | `nome`, `whatsapp` (só números, com 55 e DDD), `cor` (hex da marca) |
| `cliente`, `projeto` | Nomes que aparecem no topo |
| `atualizado`, `entrega` | Datas `AAAA-MM-DD` |
| `recado` | Uma ou duas frases do designer para o cliente |
| `tarefas` | Lista com `titulo`, `estado`, `detalhe`, `prazo`, `link`, `acao` |
| `arquivos` | Lista com `nome`, `link` |
| `pagamentos` | Lista com `nome`, `valor` (texto), `vence`, `pago` (true ou false) |

`estado` é um destes: `fazer`, `fazendo`, `cliente` (esperando o cliente), `pronto`.
`acao` só vale em `cliente`: `aprovar` mostra Aprovar e Pedir ajuste; `enviar` mostra um botão para mandar material.
Links precisam começar com `https://`. Títulos em `cliente` começam com verbo: "Aprovar o logo", "Enviar as fotos".

O topo do painel destaca a primeira tarefa em `cliente`. Coloque a mais urgente primeiro.

## Publicar

Sempre envie a pasta `paineis/` **inteira**. Cada publicação substitui o site todo: mandar só a pasta de um cliente apaga os painéis dos outros.

- **Com o conector do Netlify:** confirme com o designer, use sempre o mesmo projeto e publique.
- **Sem o conector:** na primeira vez, ele arrasta a pasta para app.netlify.com/drop, com a conta dele conectada. Depois, arrasta na área de deploys **do mesmo projeto**, para o link não mudar.
- Se o projeto nascer privado, ele precisa torná-lo público no Netlify para o cliente conseguir abrir.
- Sugira um nome de projeto sem nome de cliente.

O plano grátis tem limite: em dezembro de 2026, 300 créditos por mês e 15 por publicação, ou seja, até 20 publicações, menos o que as visitas consumirem. Se acabar, os sites da conta pausam até o mês seguinte. Por isso, **junte as mudanças e publique uma vez**, no máximo uma vez por dia.

Depois, abra o link do cliente, confira e entregue uma mensagem curta pronta para o WhatsApp.

## Avise o designer

- O link é difícil de adivinhar, mas **não tem senha**: quem receber o link consegue abrir. Não coloque senha, CPF, dados bancários, contrato ou arquivo sigiloso.
- Os botões do cliente abrem o WhatsApp com a mensagem pronta. O painel **não muda sozinho**: o designer conta para você e você atualiza.
- Para encerrar, apague a pasta do cliente e publique de novo, com confirmação do designer.
