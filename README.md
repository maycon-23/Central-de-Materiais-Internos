# Central de Materiais Internos

Ferramenta interna da **Refrigerantes do Triângulo** para gerar materiais padronizados em segundos: assinatura de e-mail, comunicados, foto de perfil do WhatsApp, controle de saída de equipamentos, etiqueta de envio para as unidades e passe de portaria.

É um site **estático** (HTML, CSS e JavaScript puro). Não precisa de instalação, servidor nem banco de dados: basta abrir o `index.html` (página inicial, com os módulos) no navegador com duplo clique.

> **Privacidade:** tudo o que é digitado ou escolhido fica apenas no navegador de quem usa. Nenhum dado é enviado a servidor algum.

## Telas

| Tela | Arquivo | O que faz | Resultado |
|---|---|---|---|
| Início | `index.html` | Página inicial com os módulos: um card para cada tela, para escolher o documento que quer criar. | — |
| Assinatura de E-mail | `assinatura-email.html` | Preenche nome, setor/cargo, WhatsApp e e-mail e monta a assinatura com o logo da empresa. | Imagem PNG (533×133 px de proporção) para usar no Outlook |
| Comunicado | `comunicado.html` | Cabeçalho (ex.: AVISO), título, corpo do texto com negrito, vermelho, centralização e listas, e departamento. | Imagem PNG |
| Foto do WhatsApp | `foto-whatsapp.html` | Dois modos: **Foto de pessoa** (enquadra uma foto, com arrastar e zoom, dentro do template circular da empresa) e **Só texto (setor)** (foto para WhatsApp geral de setores: fundo amarelo, círculo vermelho, texto e logo). | Imagem PNG quadrada de 1080×1080 px |
| Saída de Equipamentos | `controle-saida.html` | Preenche nome, data, serviço e lista de equipamentos e gera o *Controle de Saída de Equipamentos/Ferramentas – Uso Externo*. | Documento A4 pronto para **imprimir** ou salvar em PDF |
| Etiqueta de Envio | `etiqueta-envio.html` | Monta a etiqueta para caixas enviadas a outras unidades (aviso, PARA, cidade e DE) em tamanho grande, médio, pequeno ou personalizado. O texto se ajusta sozinho ao tamanho. | Etiqueta em tamanho real para **imprimir** ou salvar em PDF |
| Passe de Portaria | `passe-portaria.html` | Preenche colaborador, data, período da autorização (início e fim), escolhe uma opção do que está saindo (equipamentos de TI, produtos da empresa ou patrimônio), preenche o campo dela, informa o nome e o cargo de quem autoriza e gera o *Formulário de Passe de Portaria (Permanente ou provisório)*. | Documento A4 pronto para **imprimir** ou salvar em PDF |

### Dicas de uso

- **Assinatura no Outlook:** em Arquivo → Opções → E-mail → Assinaturas, insira a imagem baixada e redimensione para 533×133 px.
- **Foto do WhatsApp:** abra seu perfil, toque na foto e escolha a imagem baixada na galeria.
  - No modo **Só texto (setor)**, digite o nome do setor (ex.: "Processos"). O texto sai em maiúsculas, em negrito e centralizado, e nomes compridos quebram em até 3 linhas.
- **Etiqueta de envio:**
  - O remetente ("De") fica salvo no navegador; o aviso é opcional (há sugestões como "Cuidado frágil").
  - Tamanhos: **Grande** (folha A4 inteira, para caixa grande), **Média** (meia folha, 19 × 13,5 cm), **Pequena** (10 × 7 cm, caixa de celular) ou **Personalizado** (largura e altura em cm, até 27,7 × 19 cm).
  - A etiqueta sai no canto superior da folha A4, com 1 cm de margem. Nos tamanhos menores, use a borda tracejada para recortar.
  - O controle "Tamanho do texto" reduz a letra se quiser mais espaço em volta. Nomes muito compridos quebram em duas linhas automaticamente.
  - Na impressão, escolha papel A4 e escala 100% ("Tamanho real").
- **Passe de portaria:**
  - O nome e o cargo de quem autoriza ficam salvos no navegador e saem em dois lugares: no texto "Eu, NOME," e na assinatura.
  - O período tem os atalhos "Só hoje (provisório)" e "6 meses (permanente)". A data final nunca pode ser anterior à inicial.
  - Em "O que está saindo" há 3 opções, e só **uma** pode ser escolhida por vez (Equipamentos TI, Produtos fabricados da empresa ou Equipamentos ou objetos de patrimônio). Ao escolher, aparece o campo dela (em Equipamentos TI: tipo de aparelho e Nº de série), e o preenchimento é obrigatório. O item escolhido sai com `( X )` e o texto padrão é substituído pelo que foi escrito; os outros ficam com o texto padrão e o `( )` vazio. É preciso escolher uma opção.
  - Na impressão, escolha papel A4, retrato, escala 100%. Se aparecerem cabeçalho e rodapé do navegador, desmarque "Cabeçalhos e rodapés".
- **Saída de equipamentos:**
  - O nome do funcionário fica salvo no navegador; a data já vem com o dia de hoje.
  - A tabela tem no mínimo 9 linhas e aceita até 20 itens (para caber em uma página A4).
  - Na janela de impressão, escolha papel A4, retrato. Para gerar PDF, selecione "Salvar como PDF" como impressora. Se aparecerem cabeçalho e rodapé do navegador, desmarque "Cabeçalhos e rodapés".

## Requisitos

- Navegador atual (Chrome, Edge ou Firefox).
- **Internet** nas telas de Assinatura e Comunicado: elas carregam a biblioteca [html2canvas](https://html2canvas.hertzen.com/) por CDN (com um segundo CDN de reserva) para gerar a imagem. As telas de Foto do WhatsApp, Saída de Equipamentos, Etiqueta de Envio e Passe de Portaria funcionam sem internet.

## Estrutura do projeto

```
index.html            página inicial (cards dos módulos)
assinatura-email.html tela: Assinatura de E-mail
comunicado.html       tela: Comunicado
foto-whatsapp.html    tela: Foto do WhatsApp
controle-saida.html   tela: Controle de Saída de Equipamentos/Ferramentas
etiqueta-envio.html   tela: Etiqueta de Envio
passe-portaria.html   tela: Passe de Portaria
css/
  base.css            variáveis e cores de destaque, header, abas, painéis, formulário, botões, toast
  inicio.css          só da página inicial (banner e cards dos módulos)
  assinatura.css      só da tela de assinatura
  comunicado.css      só da tela de comunicado
  foto-whatsapp.css   só da tela de foto
  controle-saida.css  só da tela de saída (documento A4 + regras de impressão)
  etiqueta-envio.css  só da tela de etiqueta (etiqueta em cm + regras de impressão)
  passe-portaria.css  só da tela de passe (documento A4 + regras de impressão)
js/
  assets.js           imagens em base64 (logo, ícones e template da foto)
  shared.js           toast, validação, exportação PNG (window.App)
  assinatura.js       lógica da tela de assinatura
  comunicado.js       lógica da tela de comunicado
  foto-whatsapp.js    lógica da tela de foto (canvas, arrastar, zoom, modo só texto)
  controle-saida.js   lógica da tela de saída (itens, data, impressão)
  etiqueta-envio.js   lógica da tela de etiqueta (tamanhos, ajuste do texto, impressão)
  passe-portaria.js   lógica da tela de passe (datas, itens, validação, impressão)
img/
  favicon.ico, icon-192.png, apple-touch-icon.png   ícone da aba
  logo-guarana-mineiro.png                          logo do documento de saída
  logo-triangulo.png                                selo da logo (fundo transparente): cabeçalho de todas as telas, banner da inicial e do passe de portaria
```

Cada tela tem o seu trio `.html` + `css/<tela>.css` + `js/<tela>.js`. O que é comum a todas fica em `base.css` e `shared.js`.

## Cores e identidade visual

- O cabeçalho mostra o selo da logo e uma faixa com as cores da marca (vermelho, amarelo e azul).
- Cada grupo de módulos tem a sua cor de destaque (abas, botão principal, campos em foco e cards): **vermelho** em *Comunicação* e **azul** em *Portaria e logística*.
- As telas azuis usam `<body class="tema-azul">`. A cor vem das variáveis `--accent`, `--accent-dark`, `--accent-soft` e `--accent-bg`, definidas em `css/base.css` (valor padrão = vermelho). Na página inicial, o segundo grupo usa a classe `mod-section--azul`.
- **Erros e campos obrigatórios continuam sempre em vermelho** (`--red`), em qualquer tela.

## Como criar uma nova tela

1. Copie `comunicado.html` para `nova.html` e troque o conteúdo do `.tab-grid`.
2. Crie `css/nova.css` e `js/nova.js`. Use as funções compartilhadas de `shared.js`, como `App.showToast` e `App.saveCanvasAsPng`.
3. Adicione `<a class="tab-link" href="nova.html">` no `<nav>` de **todas** as páginas, menos a inicial (que não tem menu).
4. Adicione um card da nova tela em `index.html`, dentro do grupo certo (copie um bloco `<a class="mod-card">`).
5. Se a tela for de portaria ou logística, use `<body class="tema-azul">`.
6. Registre a tela na tabela e na estrutura deste README.

## Como trocar o template da foto do WhatsApp

O template é um PNG quadrado com um círculo **transparente** no meio (a foto aparece por trás). Se o novo template tiver outro tamanho ou o círculo estiver em outra posição:

1. Substitua `template` em `js/assets.js` pelo novo PNG em base64.
2. Ajuste, no topo de `js/foto-whatsapp.js`, `TEMPLATE_SIZE` e `HOLE` (centro e raio do círculo, em pixels do PNG original).

O modo **Só texto (setor)** não usa esse template: ele é desenhado direto no canvas. Cores, posição do texto e tamanho do logo ficam nas constantes `COR_FUNDO`, `COR_CIRCULO`, `TXT` e `LOGO`, no topo de `js/foto-whatsapp.js`.

## Como trocar as logos dos documentos

Substitua o arquivo da pasta `img/` por outro com o **mesmo nome**, de preferência em boa resolução (pelo menos 400 px de largura) para a impressão sair nítida:

- `img/logo-guarana-mineiro.png`: documento de Saída de Equipamentos.
- `img/logo-triangulo.png`: banner amarelo do Passe de Portaria (PNG com fundo transparente).

## Como atualizar o repositório

```bash
git status
git add .
git commit -m "Descreva a mudança"
git push
```

Depois de publicar, use **Ctrl + F5** no navegador para não carregar arquivos antigos do cache.
