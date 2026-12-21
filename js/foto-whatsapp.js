/* ============================================================
   foto-whatsapp.js — tela "Foto do WhatsApp"
   Dois modos:
   - Foto de pessoa: coloca a foto dentro do template da empresa.
   - Só texto (setor): gera a foto do WhatsApp geral de um setor
     (fundo amarelo, círculo vermelho, texto e logo).
   Depende de: assets.js (template), shared.js (window.App)
   ============================================================ */
(function(){
  "use strict";

  var showToast = App.showToast;

  /* ============ Medidas ============ */
  var OUTPUT_SIZE = 1080;      // lado da foto final, em px (quadrada)
  var TEMPLATE_SIZE = 1667;    // lado do template original
  // Círculo transparente do template, medido no PNG original (1667px)
  var HOLE = { cx: 833.5, cy: 833.5, r: 649.5 };
  var BLEED = 3;               // a foto passa 3px do círculo (evita fresta na borda)
  var ZOOM_MIN = 1, ZOOM_MAX = 4;

  /* ---- Modo "só texto" (medidas para o canvas de 1080px) ---- */
  var COR_FUNDO = '#F8E123';   // amarelo
  var COR_CIRCULO = '#CE0034'; // vermelho
  var FONT_TEXTO = 'Arial, "Helvetica Neue", Helvetica, sans-serif';
  var TXT = {
    cx: 540, cy: 540, r: 503,  // círculo vermelho
    centroY: 488,              // centro vertical do texto de 1 linha
    centroYMulti: 466,         // centro vertical com 2 ou 3 linhas (afasta do logo)
    maxW: 800,                 // largura máxima de uma linha
    maxBlocoH: 300,            // altura máxima do bloco de texto
    fonteMax: 135, fonteMin: 40,
    entrelinha: 1.12, capH: 0.716
  };
  var LOGO = { largura: 233, base: 981, moldura: 6, raio: 26, raioInterno: 20 };

  var K = OUTPUT_SIZE / TEMPLATE_SIZE;   // template original -> canvas
  var holeX = HOLE.cx * K, holeY = HOLE.cy * K;
  var holeR = HOLE.r * K;
  var coverR = (HOLE.r + BLEED) * K;     // raio que a foto precisa cobrir

  /* ============ Elementos ============ */
  var canvas = document.getElementById('foto-canvas');
  var ctx = canvas.getContext('2d');
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;

  var shell = document.getElementById('foto-shell');
  var inputFoto = document.getElementById('input-foto');
  var btnEscolher = document.getElementById('btn-escolher');
  var btnEscolherText = document.getElementById('btn-escolher-text');
  var btnRemover = document.getElementById('btn-remover');
  var btnBaixar = document.getElementById('btn-baixar-foto');
  var zoomWrap = document.getElementById('zoom-wrap');
  var inputZoom = document.getElementById('input-zoom');
  var zoomValue = document.getElementById('zoom-value');
  var segBtns = document.querySelectorAll('.seg__btn');
  var painelPessoa = document.getElementById('modo-pessoa');
  var painelTexto = document.getElementById('modo-texto');
  var inputTexto = document.getElementById('input-foto-texto');
  var errTexto = document.getElementById('error-foto-texto');

  /* ============ Estado ============ */
  // x, y = quanto o centro da foto está deslocado do centro do círculo (px do canvas)
  var state = { img: null, fileName: '', zoom: 1, x: 0, y: 0 };
  var modo = 'pessoa';   // 'pessoa' ou 'texto'

  var logoImg = new Image();
  var logoReady = false;
  logoImg.onload = function(){ logoReady = true; if (modo === 'texto') draw(); };
  logoImg.src = window.ASSETS.logo;

  var templateImg = new Image();
  var templateReady = false;
  templateImg.onload = function(){ templateReady = true; draw(); };
  templateImg.src = window.ASSETS.template;

  /* ============ Desenho ============ */
  function coverScale(){
    // escala em que a foto cobre exatamente o círculo (zoom = 100%)
    var d = coverR * 2;
    return Math.max(d / state.img.naturalWidth, d / state.img.naturalHeight);
  }

  // Impede de arrastar a foto até aparecer fundo dentro do círculo
  function clampPan(){
    var s = coverScale() * state.zoom;
    var maxX = Math.max(0, state.img.naturalWidth * s / 2 - coverR);
    var maxY = Math.max(0, state.img.naturalHeight * s / 2 - coverR);
    state.x = Math.min(maxX, Math.max(-maxX, state.x));
    state.y = Math.min(maxY, Math.max(-maxY, state.y));
  }

  function drawPlaceholder(){
    ctx.fillStyle = '#ece8e3';
    ctx.beginPath();
    ctx.arc(holeX, holeY, holeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b6764';
    ctx.textAlign = 'center';
    ctx.font = '600 34px -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
    ctx.fillText('Arraste uma foto aqui', holeX, holeY - 6);
    ctx.fillStyle = '#9c9894';
    ctx.font = '400 26px -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
    ctx.fillText('ou clique para escolher', holeX, holeY + 36);
  }

  /* ============ Desenho: modo só texto ============ */
  function caminhoArredondado(x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Quebra o texto em linhas (por palavras) que cabem em TXT.maxW
  function quebrarLinhas(texto, fonte){
    ctx.font = 'bold ' + fonte + 'px ' + FONT_TEXTO;
    var palavras = texto.split(/\s+/);
    var linhas = [], atual = '';
    palavras.forEach(function(p){
      var teste = atual ? atual + ' ' + p : p;
      if (!atual || ctx.measureText(teste).width <= TXT.maxW){
        atual = teste;
      } else {
        linhas.push(atual);
        atual = p;
      }
    });
    if (atual) linhas.push(atual);
    return linhas;
  }

  // Procura a maior fonte em que o texto cabe em até 3 linhas
  function ajustarTexto(texto){
    for (var f = TXT.fonteMax; f >= TXT.fonteMin; f -= 2){
      var linhas = quebrarLinhas(texto, f);
      var maior = 0;
      linhas.forEach(function(l){ maior = Math.max(maior, ctx.measureText(l).width); });
      if (linhas.length <= 3 && maior <= TXT.maxW &&
          linhas.length * f * TXT.entrelinha <= TXT.maxBlocoH){
        return { fonte: f, linhas: linhas };
      }
    }
    return { fonte: TXT.fonteMin, linhas: quebrarLinhas(texto, TXT.fonteMin).slice(0, 3) };
  }

  function drawTexto(){
    ctx.fillStyle = COR_FUNDO;
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    ctx.fillStyle = COR_CIRCULO;
    ctx.beginPath();
    ctx.arc(TXT.cx, TXT.cy, TXT.r, 0, Math.PI * 2);
    ctx.fill();

    var digitado = inputTexto.value.trim().replace(/\s+/g, ' ');
    var vazio = digitado.length === 0;
    var texto = (vazio ? 'Nome do setor' : digitado).toLocaleUpperCase('pt-BR');
    var ajuste = ajustarTexto(texto);
    var altLinha = ajuste.fonte * TXT.entrelinha;
    var altMaiuscula = ajuste.fonte * TXT.capH;

    ctx.save();
    if (vazio) ctx.globalAlpha = 0.55;      // exemplo em tom mais claro
    ctx.fillStyle = COR_FUNDO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold ' + ajuste.fonte + 'px ' + FONT_TEXTO;
    ajuste.linhas.forEach(function(linha, i){
      var base = ajuste.linhas.length === 1 ? TXT.centroY : TXT.centroYMulti;
      var centro = base + (i - (ajuste.linhas.length - 1) / 2) * altLinha;
      ctx.fillText(linha, OUTPUT_SIZE / 2, centro + altMaiuscula / 2);
    });
    ctx.restore();

    // Logo com moldura branca, embaixo do círculo
    if (logoReady){
      var lw = LOGO.largura;
      var lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      var lx = (OUTPUT_SIZE - lw) / 2;
      var ly = LOGO.base - lh;
      var m = LOGO.moldura;
      ctx.fillStyle = '#ffffff';
      caminhoArredondado(lx - m, ly - m, lw + m * 2, lh + m * 2, LOGO.raio);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,30,30,0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      caminhoArredondado(lx, ly, lw, lh, LOGO.raioInterno);
      ctx.clip();
      ctx.drawImage(logoImg, lx, ly, lw, lh);
      ctx.restore();
    }
  }

  function draw(){
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (modo === 'texto'){ drawTexto(); return; }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    if (state.img){
      var s = coverScale() * state.zoom;
      var w = state.img.naturalWidth * s;
      var h = state.img.naturalHeight * s;
      ctx.drawImage(state.img, holeX + state.x - w / 2, holeY + state.y - h / 2, w, h);
    } else {
      drawPlaceholder();
    }

    // O template vai por cima: o círculo dele é transparente e mostra a foto
    if (templateReady) ctx.drawImage(templateImg, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  }

  // Durante o arraste, desenha no máximo uma vez por quadro
  var rafId = 0;
  function requestDraw(){
    if (rafId) return;
    rafId = requestAnimationFrame(function(){ rafId = 0; draw(); });
  }

  /* ============ Interface ============ */
  function updateUI(){
    var has = !!state.img;
    var pessoa = modo === 'pessoa';
    canvas.classList.toggle('has-photo', has && pessoa);
    canvas.classList.toggle('modo-texto', !pessoa);
    canvas.setAttribute('role', (has || !pessoa) ? 'img' : 'button');
    canvas.setAttribute('aria-label', !pessoa
      ? 'Prévia da foto com o texto do setor.'
      : has
        ? 'Foto dentro do template. Arraste ou use as setas para enquadrar, mais e menos para o zoom.'
        : 'Escolher uma foto');
    canvas.tabIndex = pessoa ? 0 : -1;
    btnEscolherText.textContent = has ? 'Trocar foto' : 'Escolher foto';
    btnRemover.hidden = !has;
    inputZoom.disabled = !has;
    zoomWrap.classList.toggle('is-disabled', !has);
    inputZoom.value = Math.round(state.zoom * 100);
    zoomValue.textContent = Math.round(state.zoom * 100) + '%';
  }

  function setZoom(value){
    if (!state.img) return;
    var next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value));
    var ratio = next / state.zoom;
    // mantém o ponto que está no centro do círculo parado enquanto dá zoom
    state.x *= ratio;
    state.y *= ratio;
    state.zoom = next;
    clampPan();
    updateUI();
    requestDraw();
  }

  /* ============ Carregar foto ============ */
  function loadFile(file){
    if (!file) return;
    if (!/^image\//.test(file.type)){
      showToast('Escolha um arquivo de imagem (JPG ou PNG).', true);
      return;
    }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function(){
      URL.revokeObjectURL(url);
      state.img = img;
      state.fileName = file.name;
      state.zoom = 1;
      state.x = 0;
      state.y = 0;
      updateUI();
      draw();
    };
    img.onerror = function(){
      URL.revokeObjectURL(url);
      // ex.: HEIC do iPhone, que o navegador não abre
      showToast('Não foi possível abrir essa imagem. Tente um arquivo JPG ou PNG.', true);
    };
    img.src = url;
  }

  function removePhoto(){
    state.img = null;
    state.fileName = '';
    state.zoom = 1;
    state.x = 0;
    state.y = 0;
    updateUI();
    draw();
  }

  btnEscolher.addEventListener('click', function(){ inputFoto.click(); });
  btnRemover.addEventListener('click', removePhoto);
  inputFoto.addEventListener('change', function(){
    loadFile(inputFoto.files[0]);
    inputFoto.value = ''; // permite escolher o mesmo arquivo de novo
  });

  /* ============ Arrastar e soltar um arquivo na pré-visualização ============ */
  ['dragenter', 'dragover'].forEach(function(type){
    shell.addEventListener(type, function(e){
      e.preventDefault();
      if (modo !== 'pessoa') return;
      shell.classList.add('is-dragover');
    });
  });
  shell.addEventListener('dragleave', function(e){
    if (!shell.contains(e.relatedTarget)) shell.classList.remove('is-dragover');
  });
  shell.addEventListener('drop', function(e){
    e.preventDefault();
    shell.classList.remove('is-dragover');
    if (modo !== 'pessoa') return;
    loadFile(e.dataTransfer.files[0]);
  });

  /* ============ Enquadrar: arrastar, roda do mouse, teclado, slider ============ */
  var drag = null;
  canvas.addEventListener('pointerdown', function(e){
    if (modo !== 'pessoa' || !state.img) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', function(e){
    if (!drag || e.pointerId !== drag.id) return;
    var toCanvas = canvas.width / canvas.getBoundingClientRect().width;
    state.x += (e.clientX - drag.x) * toCanvas;
    state.y += (e.clientY - drag.y) * toCanvas;
    drag.x = e.clientX;
    drag.y = e.clientY;
    clampPan();
    requestDraw();
  });
  function endDrag(e){
    if (drag && e.pointerId === drag.id){
      drag = null;
      canvas.classList.remove('dragging');
    }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('click', function(){
    if (modo === 'pessoa' && !state.img) inputFoto.click();
  });

  canvas.addEventListener('wheel', function(e){
    if (modo !== 'pessoa' || !state.img) return;
    e.preventDefault();
    setZoom(state.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08));
  }, { passive: false });

  canvas.addEventListener('keydown', function(e){
    if (modo !== 'pessoa') return;
    if (!state.img){
      if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); inputFoto.click(); }
      return;
    }
    var step = 14;
    var handled = true;
    if (e.key === 'ArrowLeft') state.x -= step;
    else if (e.key === 'ArrowRight') state.x += step;
    else if (e.key === 'ArrowUp') state.y -= step;
    else if (e.key === 'ArrowDown') state.y += step;
    else if (e.key === '+' || e.key === '=') setZoom(state.zoom + 0.1);
    else if (e.key === '-') setZoom(state.zoom - 0.1);
    else handled = false;
    if (!handled) return;
    e.preventDefault();
    clampPan();
    requestDraw();
  });

  inputZoom.addEventListener('input', function(){
    setZoom(inputZoom.value / 100);
  });

  /* ============ Baixar ============ */
  // "IMG_2034.JPG" -> "foto-whatsapp-img-2034.png"
  function suggestedFileName(){
    var base = state.fileName.replace(/\.[^.]+$/, '');
    var slug = App.slugify(base);
    return 'foto-whatsapp' + (slug ? '-' + slug : '') + '.png';
  }

  btnBaixar.addEventListener('click', function(){
    var nome, sucessoCopia, sucessoBaixar;

    if (modo === 'texto'){
      if (inputTexto.value.trim().length < 2){
        App.setFieldState(inputTexto, errTexto, false);
        showToast('Informe o texto da foto antes de baixar.', true);
        return;
      }
      nome = 'foto-whatsapp-' + App.slugify(inputTexto.value) + '.png';
      sucessoCopia = 'Foto salva com sucesso!';
      sucessoBaixar = 'Foto baixada com sucesso!';
    } else {
      if (!state.img){
        showToast('Escolha uma foto antes de baixar.', true);
        return;
      }
      nome = suggestedFileName();
      sucessoCopia = 'Foto salva com sucesso!';
      sucessoBaixar = 'Foto baixada com sucesso!';
    }

    btnBaixar.disabled = true;
    draw(); // garante o quadro mais recente antes de exportar
    App.saveCanvasAsPng(canvas, nome, sucessoCopia, sucessoBaixar)
      .catch(App.showExportError).finally(function(){
        btnBaixar.disabled = false;
      });
  });

  /* ============ Escolha do modo (pessoa / só texto) ============ */
  function setModo(novo){
    modo = novo;
    segBtns.forEach(function(b){
      var ativo = b.getAttribute('data-modo') === novo;
      b.classList.toggle('is-active', ativo);
      b.setAttribute('aria-checked', ativo ? 'true' : 'false');
    });
    painelPessoa.hidden = novo !== 'pessoa';
    painelTexto.hidden = novo !== 'texto';
    shell.classList.remove('is-dragover');
    updateUI();
    draw();
  }
  segBtns.forEach(function(b){
    b.addEventListener('click', function(){ setModo(b.getAttribute('data-modo')); });
  });

  inputTexto.addEventListener('input', function(){
    if (inputTexto.classList.contains('invalid')){
      App.setFieldState(inputTexto, errTexto, inputTexto.value.trim().length >= 2);
    }
    requestDraw();
  });

  /* initial paint */
  updateUI();
  draw();
})();