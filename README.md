# Central de Materiais Internos

Ferramenta interna da **Refrigerantes do Triângulo** para gerar materiais padronizados em segundos: assinatura de e-mail, comunicados, foto de perfil do WhatsApp e o controle de saída de equipamentos.

É um site **estático** (HTML, CSS e JavaScript puro). Não precisa de instalação, servidor nem banco de dados: basta abrir o `index.html` no navegador com duplo clique.

> **Privacidade:** tudo o que é digitado ou escolhido fica apenas no navegador de quem usa. Nenhum dado é enviado a servidor algum.

## Telas

| Tela | Arquivo | O que faz | Resultado |
|---|---|---|---|
| Assinatura de E-mail | `index.html` | Preenche nome, setor/cargo, WhatsApp e e-mail e monta a assinatura com o logo da empresa. | Imagem PNG (533×133 px de proporção) para usar no Outlook |
| Comunicado | `comunicado.html` | Cabeçalho (ex.: AVISO), título, corpo do texto com negrito, vermelho, centralização e listas, e departamento. | Imagem PNG |
| Foto do WhatsApp | `foto-whatsapp.html` | Enquadra uma foto (arrastar e zoom) dentro do template circular da empresa. | Imagem PNG quadrada de 1080×1080 px |
| Saída de Equipamentos | `controle-saida.html` | Preenche nome, data, serviço e lista de equipamentos e gera o *Controle de Saída de Equipamentos/Ferramentas – Uso Externo*. | Documento A4 pronto para **imprimir** ou salvar em PDF |

### Dicas de uso

- **Assinatura no Outlook:** em Arquivo → Opções → E-mail → Assinaturas, insira a imagem baixada e redimensione para 533×133 px.
- **Foto do WhatsApp:** abra seu perfil, toque na foto e escolha a imagem baixada na galeria.
- **Saída de equipamentos:**
  - O nome do funcionário fica salvo no navegador; a data já vem com o dia de hoje.
  - A tabela tem no mínimo 9 linhas e aceita até 20 itens (para caber em uma página A4).
  - Na janela de impressão, escolha papel A4, retrato. Para gerar PDF, selecione "Salvar como PDF" como impressora. Se aparecerem cabeçalho e rodapé do navegador, desmarque "Cabeçalhos e rodapés".

## Requisitos

- Navegador atual (Chrome, Edge ou Firefox).
- **Internet** nas telas de Assinatura e Comunicado: elas carregam a biblioteca [html2canvas](https://html2canvas.hertzen.com/) por CDN (com um segundo CDN de reserva) para gerar a imagem. As telas de Foto do WhatsApp e Saída de Equipamentos funcionam sem internet.

## Estrutura do projeto

```
index.html            tela: Assinatura de E-mail
comunicado.html       tela: Comunicado
foto-whatsapp.html    tela: Foto do WhatsApp
controle-saida.html   tela: Controle de Saída de Equipamentos/Ferramentas
css/
  base.css            variáveis, header, abas, painéis, formulário, botões, toast
  assinatura.css      só da tela de assinatura
  comunicado.css      só da tela de comunicado
  foto-whatsapp.css   só da tela de foto
  controle-saida.css  só da tela de saída (documento A4 + regras de impressão)
js/
  assets.js           imagens em base64 (logo, ícones e template da foto)
  shared.js           toast, validação, exportação PNG (window.App)
  assinatura.js       lógica da tela de assinatura
  comunicado.js       lógica da tela de comunicado
  foto-whatsapp.js    lógica da tela de foto (canvas, arrastar, zoom)
  controle-saida.js   lógica da tela de saída (itens, data, impressão)
img/
  favicon.ico, icon-192.png, apple-touch-icon.png   ícone da aba
  logo-guarana-mineiro.png                          logo do documento de saída
```

Cada tela tem o seu trio `.html` + `css/<tela>.css` + `js/<tela>.js`. O que é comum a todas fica em `base.css` e `shared.js`.

## Como criar uma nova tela

1. Copie `comunicado.html` para `nova.html` e troque o conteúdo do `.tab-grid`.
2. Crie `css/nova.css` e `js/nova.js`. Use as funções compartilhadas de `shared.js`, como `App.showToast` e `App.saveCanvasAsPng`.
3. Adicione `<a class="tab-link" href="nova.html">` no `<nav>` de **todas** as páginas.
4. Registre a tela na tabela e na estrutura deste README.

## Como trocar o template da foto do WhatsApp

O template é um PNG quadrado com um círculo **transparente** no meio (a foto aparece por trás). Se o novo template tiver outro tamanho ou o círculo estiver em outra posição:

1. Substitua `template` em `js/assets.js` pelo novo PNG em base64.
2. Ajuste, no topo de `js/foto-whatsapp.js`, `TEMPLATE_SIZE` e `HOLE` (centro e raio do círculo, em pixels do PNG original).

## Como trocar o logo do documento de saída

Substitua `img/logo-guarana-mineiro.png` por outro arquivo com o **mesmo nome**. Prefira uma imagem de boa resolução (pelo menos 400 px de largura) para a impressão sair nítida.

## Como atualizar o repositório

```bash
git status
git add .
git commit -m "Descreva a mudança"
git push
```

Depois de publicar, use **Ctrl + F5** no navegador para não carregar arquivos antigos do cache.
