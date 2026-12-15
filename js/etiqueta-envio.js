/* ============================================================
   etiqueta-envio.js — tela "Etiqueta de Envio"
   Depende de: assets.js, shared.js (window.App)
   Gera a etiqueta (aviso, PARA, cidade, DE) em tamanho real, em cm,
   ajusta o texto para caber e imprime só a etiqueta em folha A4.
   ============================================================ */
(function(){
  "use strict";

  var showToast = App.showToast;
  var setFieldState = App.setFieldState;

  /* ============ Configurações ============ */
  var PX_POR_CM = 96 / 2.54;        // 1 cm em px CSS (também vale na impressão)
  var AREA_LONGA = 27.7;            // A4 (29,7 cm) menos 1 cm de margem de cada lado
  var AREA_CURTA = 19;              // A4 (21 cm) menos 1 cm de margem de cada lado
  var MIN_LADO = 3;                 // menor lado aceito no tamanho personalizado, em cm
  var LINE_HEIGHT = 1.3;
  var FONT_STACK = 'Calibri, Carlito, "Segoe UI", Arial, sans-serif';
  var STORAGE_DE = 'etiqueta.de';

  // Tamanhos prontos, em cm, na posição "paisagem" (largura >= altura)
  var PRESETS = {
    grande:  { w: AREA_LONGA, h: AREA_CURTA, borda: false },
    media:   { w: 19,         h: 13.5,       borda: true  },
    pequena: { w: 10,         h: 7,          borda: true  }
  };

  /* ============ Referências ============ */
  var elAviso = document.getElementById('input-etq-aviso');
  var elPara = document.getElementById('input-etq-para');
  var elCidade = document.getElementById('input-etq-cidade');
  var elDe = document.getElementById('input-etq-de');
  var elTamanho = document.getElementById('select-etq-tamanho');
  var elOrientacao = document.getElementById('select-etq-orientacao');
  var fieldOrientacao = document.getElementById('field-orientacao');
  var boxCustom = document.getElementById('etq-custom');
  var elW = document.getElementById('input-etq-w');
  var elH = document.getElementById('input-etq-h');
  var errTamanho = document.getElementById('error-etq-tamanho');
  var elFonte = document.getElementById('range-etq-fonte');
  var outFonte = document.getElementById('out-etq-fonte');
  var elBorda = document.getElementById('check-etq-borda');
  var btnImprimir = document.getElementById('btn-etq-imprimir');

  var label = document.getElementById('etq-label');
  var textBox = document.getElementById('etq-text');
  var scaleOuter = document.getElementById('etq-scale-outer');
  var caption = document.getElementById('etq-size-caption');
  var pageStyle = document.getElementById('page-style');

  var measureCtx = document.createElement('canvas').getContext('2d');

  /* ============ Utilidades ============ */
  function upper(s){ return s.trim().toLocaleUpperCase('pt-BR'); }

  function fmtCm(n){
    return (Math.round(n * 10) / 10).toString().replace('.', ',');
  }

  function parseCm(v){
    var n = parseFloat(String(v).replace(',', '.'));
    return isNaN(n) ? null : n;
  }

  function lerDeSalvo(){
    try { return localStorage.getItem(STORAGE_DE) || ''; } catch (e) { return ''; }
  }
  function salvarDe(v){
    try { localStorage.setItem(STORAGE_DE, v); } catch (e) { /* ignora */ }
  }

  /* ============ Tamanho da etiqueta ============ */
  // Devolve { ok, w, h, paisagem (da folha), msg }
  function lerTamanho(){
    var w, h;
    if (elTamanho.value === 'custom'){
      w = parseCm(elW.value);
      h = parseCm(elH.value);
      if (w === null || h === null){
        return { ok: false, msg: 'Informe largura e altura em centímetros.' };
      }
      if (w < MIN_LADO || h < MIN_LADO){
        return { ok: false, msg: 'Cada lado precisa ter pelo menos ' + MIN_LADO + ' cm.' };
      }
    } else {
      var p = PRESETS[elTamanho.value];
      w = p.w; h = p.h;
      if (elOrientacao.value === 'retrato'){ var t = w; w = h; h = t; }
    }

    var cabeRetrato = w <= AREA_CURTA + 0.001 && h <= AREA_LONGA + 0.001;
    var cabePaisagem = w <= AREA_LONGA + 0.001 && h <= AREA_CURTA + 0.001;
    if (!cabeRetrato && !cabePaisagem){
      return { ok: false, msg: 'Esse tamanho não cabe na folha A4 com margem de 1 cm (máximo 27,7 × 19 cm ou 19 × 27,7 cm).' };
    }
    return { ok: true, w: w, h: h, paisagem: !cabeRetrato };
  }

  /* ============ Texto da etiqueta ============ */
  function montarLinhas(){
    var linhas = [];
    var aviso = elAviso.value.trim();
    var para = elPara.value.trim();
    var cidade = elCidade.value.trim();
    var de = elDe.value.trim();

    if (aviso) linhas.push(upper(aviso));
    linhas.push('PARA: ' + (para ? upper(para) : 'NOME DO DESTINATÁRIO'));
    linhas.push(cidade ? upper(cidade) : 'CIDADE / UNIDADE');
    linhas.push('DE: ' + (de ? upper(de) : 'REMETENTE'));
    return linhas;
  }

  // Preenche a caixa de texto e devolve o tamanho de fonte (px) ideal.
  // 1) Preferência: cada linha inteira em UMA linha (como no documento original).
  // 2) Se isso deixar a letra muito pequena (nome comprido), permite quebrar a linha
  //    e procura a maior fonte em que tudo cabe.
  function ajustarTexto(linhas, larguraPx, alturaPx){
    textBox.innerHTML = '';
    linhas.forEach(function(l){
      var d = document.createElement('div');
      d.textContent = l;
      textBox.appendChild(d);
    });

    var disponivelW = larguraPx * 0.92;
    var disponivelH = alturaPx * 0.88;

    measureCtx.font = 'bold 100px ' + FONT_STACK;
    var maior = 0;
    linhas.forEach(function(l){
      var w = measureCtx.measureText(l).width;
      if (w > maior) maior = w;
    });
    var porLargura = maior > 0 ? (100 * disponivelW / maior) : disponivelH;
    var porAltura = disponivelH / (linhas.length * LINE_HEIGHT);

    if (porLargura >= porAltura * 0.55){
      textBox.classList.remove('wrap');
      textBox.style.width = '';
      return Math.max(6, Math.min(porLargura, porAltura));
    }

    // Modo com quebra de linha: busca binária da maior fonte que cabe.
    textBox.classList.add('wrap');
    textBox.style.width = disponivelW + 'px';
    var lo = 6, hi = porAltura, melhor = lo;
    for (var i = 0; i < 14; i++){
      var mid = (lo + hi) / 2;
      textBox.style.fontSize = mid + 'px';
      var cabe = textBox.scrollHeight <= disponivelH && textBox.scrollWidth <= textBox.clientWidth + 1;
      if (cabe){ melhor = mid; lo = mid; } else { hi = mid; }
    }
    return melhor;
  }

  /* ============ Render ============ */
  function render(){
    var tam = lerTamanho();
    errTamanho.textContent = tam.ok ? '' : tam.msg;
    errTamanho.classList.toggle('show', !tam.ok);
    if (!tam.ok){ return tam; }

    var larguraPx = tam.w * PX_POR_CM;
    var alturaPx = tam.h * PX_POR_CM;

    label.style.width = tam.w + 'cm';
    label.style.height = tam.h + 'cm';
    label.classList.toggle('com-borda', elBorda.checked);

    var linhas = montarLinhas();
    var fonte = ajustarTexto(linhas, larguraPx, alturaPx) * (parseInt(elFonte.value, 10) / 100);
    textBox.style.fontSize = Math.max(4, fonte).toFixed(2) + 'px';

    // Tamanho da folha na impressão (a etiqueta vai no canto superior, com 1 cm de margem)
    pageStyle.textContent = '@page{ size: A4 ' + (tam.paisagem ? 'landscape' : 'portrait') + '; }';

    caption.textContent = 'Tamanho real: ' + fmtCm(tam.w) + ' × ' + fmtCm(tam.h) +
      ' cm · folha A4 ' + (tam.paisagem ? 'paisagem' : 'retrato');

    ajustarEscala(larguraPx, alturaPx);
    return tam;
  }

  // Encolhe só a visualização para caber no painel (a impressão é sempre em tamanho real).
  function ajustarEscala(larguraPx, alturaPx){
    var disponivel = scaleOuter.parentElement.clientWidth - 32;
    var escala = Math.min(1, disponivel / larguraPx);
    if (escala <= 0) escala = 1;
    label.style.transform = 'scale(' + escala + ')';
    scaleOuter.style.width = Math.round(larguraPx * escala) + 'px';
    scaleOuter.style.height = Math.round(alturaPx * escala) + 'px';
  }

  /* ============ Validação e impressão ============ */
  function validar(){
    var paraOk = elPara.value.trim().length >= 2;
    var cidadeOk = elCidade.value.trim().length >= 2;
    var deOk = elDe.value.trim().length >= 2;
    setFieldState(elPara, document.getElementById('error-etq-para'), paraOk);
    setFieldState(elCidade, document.getElementById('error-etq-cidade'), cidadeOk);
    setFieldState(elDe, document.getElementById('error-etq-de'), deOk);
    var tam = lerTamanho();
    return paraOk && cidadeOk && deOk && tam.ok;
  }

  var tituloOriginal = document.title;
  window.addEventListener('afterprint', function(){ document.title = tituloOriginal; });

  function handleImprimir(){
    if (!validar()){
      showToast('Revise os campos destacados antes de imprimir.', true);
      return;
    }
    render();
    // O título da página vira o nome sugerido ao "Salvar como PDF".
    document.title = 'etiqueta-' + App.slugify(elPara.value);
    window.print();
  }

  /* ============ Eventos ============ */
  function aoDigitar(campo, erroId){
    campo.addEventListener('input', function(){
      if (campo.classList.contains('invalid')){
        setFieldState(campo, document.getElementById(erroId), campo.value.trim().length >= 2);
      }
      render();
    });
  }
  aoDigitar(elPara, 'error-etq-para');
  aoDigitar(elCidade, 'error-etq-cidade');
  aoDigitar(elDe, 'error-etq-de');
  elDe.addEventListener('input', function(){ salvarDe(elDe.value); });
  elAviso.addEventListener('input', render);

  elTamanho.addEventListener('change', function(){
    var custom = elTamanho.value === 'custom';
    boxCustom.hidden = !custom;
    fieldOrientacao.hidden = custom;
    // Etiqueta pequena precisa de borda para recortar; a grande ocupa a folha toda.
    if (!custom) elBorda.checked = PRESETS[elTamanho.value].borda;
    else elBorda.checked = true;
    render();
  });
  elOrientacao.addEventListener('change', render);
  elW.addEventListener('input', render);
  elH.addEventListener('input', render);
  elBorda.addEventListener('change', render);
  elFonte.addEventListener('input', function(){
    outFonte.textContent = elFonte.value + '%';
    render();
  });
  btnImprimir.addEventListener('click', handleImprimir);
  document.getElementById('etq-form').addEventListener('submit', function(e){ e.preventDefault(); });
  window.addEventListener('resize', render);

  /* ============ Início ============ */
  var deSalvo = lerDeSalvo();
  if (deSalvo) elDe.value = deSalvo;
  elBorda.checked = PRESETS.grande.borda;
  render();
  window.addEventListener('load', render);   // refaz a medida quando as fontes terminarem de carregar
})();