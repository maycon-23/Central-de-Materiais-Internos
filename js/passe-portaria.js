/* ============================================================
   passe-portaria.js — tela "Passe de Portaria"
   Depende de: assets.js, shared.js (window.App)
   Gera o "Formulário de Passe de Portaria (Permanente ou provisório)"
   e imprime (window.print) só o documento, em A4.
   ============================================================ */
(function(){
  "use strict";

  var showToast = App.showToast;
  var setFieldState = App.setFieldState;

  /* ============ Configurações ============ */
  var DOC_WIDTH = 17.1 * 96 / 2.54;    // largura do documento em px (17,1 cm)
  var STORAGE_NOME = 'passe.autoriza.nome';
  var STORAGE_CARGO = 'passe.autoriza.cargo';

  // Textos padrão dos itens (aparecem com "( )" vazio enquanto nada é preenchido)
  var PADRAO_TI = 'Equipamentos TI – Tipo de Aparelho, Nº Serie;';
  var PADRAO_PROD = 'Produtos fabricados da empresa – Nome, quantidade, se há ou nota;';
  var PADRAO_PATR = 'Equipamentos ou objetos de patrimônio da empresa – Descrever o que o identifica como marca, cor, Nº de serie, Nº de patrimônio;';
  // Espaços finos/en: o texto justificado não estica esses espaços (o espaço comum estica)
  var MARCA_VAZIA = '(\u2002\u2009) ';
  var MARCA_X = '(\u2009X\u2009) ';

  /* ============ Referências ============ */
  var elColab = document.getElementById('input-pp-colab');
  var elData = document.getElementById('input-pp-data');
  var elInicio = document.getElementById('input-pp-inicio');
  var elFim = document.getElementById('input-pp-fim');
  var chkTi = document.getElementById('chk-pp-ti');
  var chkProd = document.getElementById('chk-pp-prod');
  var chkPatr = document.getElementById('chk-pp-patr');
  var elTiTipo = document.getElementById('input-pp-ti-tipo');
  var elTiSerie = document.getElementById('input-pp-ti-serie');
  var elProd = document.getElementById('input-pp-prod');
  var elPatr = document.getElementById('input-pp-patr');
  var elAutoriza = document.getElementById('input-pp-autoriza');
  var elCargo = document.getElementById('input-pp-cargo');
  var chipHoje = document.getElementById('chip-hoje');
  var chip6 = document.getElementById('chip-6meses');
  var btnImprimir = document.getElementById('btn-pp-imprimir');
  var errItens = document.getElementById('error-pp-itens');

  var docColab = document.getElementById('pp-colab');
  var docData = document.getElementById('pp-data');
  var docAutorizaTexto = document.getElementById('pp-autoriza-texto');
  var docPeriodo = document.getElementById('pp-periodo');
  var docItem1 = document.getElementById('pp-item1');
  var docItem2 = document.getElementById('pp-item2');
  var docItem3 = document.getElementById('pp-item3');
  var docAssinNome = document.getElementById('pp-assin-nome');
  var docAssinCargo = document.getElementById('pp-assin-cargo');
  var docFrame = document.getElementById('pp-frame');
  var scaleOuter = document.getElementById('pp-scale-outer');

  /* ============ Utilidades ============ */
  function pad2(n){ return (n < 10 ? '0' : '') + n; }

  function toISO(d){
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function todayISO(){ return toISO(new Date()); }

  // "2026-12-14" -> { curta: "14/12/2026", slug: "20261214" } (sem new Date(string): evita erro de fuso)
  function formatarData(iso){
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return null;
    var mes = parseInt(m[2], 10), dia = parseInt(m[3], 10);
    if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
    return { curta: m[3] + '/' + m[2] + '/' + m[1], slug: m[1] + m[2] + m[3] };
  }

  // Soma meses mantendo o dia (ou o último dia do mês, ex.: 31/08 + 6 meses = 28/02)
  function somarMeses(iso, n){
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return iso;
    var ano = parseInt(m[1], 10), mes = parseInt(m[2], 10) - 1 + n, dia = parseInt(m[3], 10);
    var ultimo = new Date(ano, mes + 1, 0).getDate();
    return toISO(new Date(ano, mes, Math.min(dia, ultimo)));
  }

  function esc(s){
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function upper(s){ return s.trim().toLocaleUpperCase('pt-BR'); }
  function lerSalvo(chave){
    try { return localStorage.getItem(chave) || ''; } catch (e) { return ''; }
  }
  function salvar(chave, v){
    try { localStorage.setItem(chave, v); } catch (e) { /* ignora */ }
  }

  /* ============ Itens (marcados com X quando a opção é escolhida) ============ */
  // Opção marcada sem texto ainda: mostra o texto padrão com X; com texto: ele substitui o padrão.
  function montarItem1(){
    if (!chkTi.checked) return MARCA_VAZIA + esc(PADRAO_TI);
    var tipo = elTiTipo.value.trim();
    var serie = elTiSerie.value.trim();
    if (!tipo && !serie) return MARCA_X + esc(PADRAO_TI);
    return MARCA_X + esc(tipo || 'Tipo de Aparelho') +
           ', Nº SERIE <strong>' + (serie ? esc(upper(serie)) : 'Nº Serie') + '</strong>';
  }
  function montarItemTexto(marcado, valor, padrao){
    if (!marcado) return MARCA_VAZIA + esc(padrao);
    var v = valor.trim();
    return MARCA_X + esc(v || padrao);
  }
  function temItem(){
    return chkTi.checked || chkProd.checked || chkPatr.checked;
  }

  /* ============ Preview ============ */
  function atualizarPreview(){
    var colab = elColab.value.trim();
    var autoriza = elAutoriza.value.trim();
    var cargo = elCargo.value.trim();
    var data = formatarData(elData.value);
    var ini = formatarData(elInicio.value);
    var fim = formatarData(elFim.value);

    docColab.textContent = colab || 'NOME DO COLABORADOR';
    docData.textContent = data ? data.curta : 'DD/MM/AAAA';
    docAutorizaTexto.textContent = autoriza ? upper(autoriza) : 'NOME DE QUEM AUTORIZA';
    docPeriodo.textContent = (ini ? ini.curta : 'DD/MM/AAAA') + ' a ' + (fim ? fim.curta : 'DD/MM/AAAA');

    docItem1.innerHTML = montarItem1();
    docItem2.innerHTML = montarItemTexto(chkProd.checked, elProd.value, PADRAO_PROD);
    docItem3.innerHTML = montarItemTexto(chkPatr.checked, elPatr.value, PADRAO_PATR);

    docAssinNome.textContent = autoriza || 'Nome de quem autoriza';
    docAssinCargo.textContent = cargo || 'Cargo';

    ajustarEscala();
  }

  // Encolhe só a visualização para caber no painel (a impressão é sempre em tamanho real).
  function ajustarEscala(){
    var disponivel = scaleOuter.clientWidth;
    var escala = Math.min(1, disponivel / DOC_WIDTH);
    if (escala <= 0) escala = 1;
    docFrame.style.transform = 'scale(' + escala + ')';
    scaleOuter.style.height = Math.ceil(docFrame.offsetHeight * escala) + 'px';
  }

  /* ============ Validação ============ */
  function validar(mostrarErros){
    var colabOk = elColab.value.trim().length >= 3;
    var dataOk = !!formatarData(elData.value);
    var iniOk = !!formatarData(elInicio.value);
    var fimOk = !!formatarData(elFim.value);
    var ordemOk = !(iniOk && fimOk) || elFim.value >= elInicio.value;
    var autorizaOk = elAutoriza.value.trim().length >= 3;
    var cargoOk = elCargo.value.trim().length >= 2;
    var itensOk = temItem();
    // Cada opção marcada exige o(s) seu(s) campo(s) preenchido(s)
    var tipoOk = !chkTi.checked || elTiTipo.value.trim().length >= 2;
    var serieOk = !chkTi.checked || elTiSerie.value.trim().length >= 2;
    var prodOk = !chkProd.checked || elProd.value.trim().length >= 2;
    var patrOk = !chkPatr.checked || elPatr.value.trim().length >= 2;

    if (mostrarErros){
      var errFim = document.getElementById('error-pp-fim');
      errFim.textContent = !fimOk ? 'Informe a data final.' : 'A data final não pode ser anterior à inicial.';
      setFieldState(elColab, document.getElementById('error-pp-colab'), colabOk);
      setFieldState(elData, document.getElementById('error-pp-data'), dataOk);
      setFieldState(elInicio, document.getElementById('error-pp-inicio'), iniOk);
      setFieldState(elFim, errFim, fimOk && ordemOk);
      setFieldState(elTiTipo, document.getElementById('error-pp-ti-tipo'), tipoOk);
      setFieldState(elTiSerie, document.getElementById('error-pp-ti-serie'), serieOk);
      setFieldState(elProd, document.getElementById('error-pp-prod'), prodOk);
      setFieldState(elPatr, document.getElementById('error-pp-patr'), patrOk);
      setFieldState(elAutoriza, document.getElementById('error-pp-autoriza'), autorizaOk);
      setFieldState(elCargo, document.getElementById('error-pp-cargo'), cargoOk);
      errItens.classList.toggle('show', !itensOk);
    }
    return colabOk && dataOk && iniOk && fimOk && ordemOk && autorizaOk && cargoOk &&
           itensOk && tipoOk && serieOk && prodOk && patrOk;
  }

  /* ============ Impressão ============ */
  var tituloOriginal = document.title;
  window.addEventListener('afterprint', function(){ document.title = tituloOriginal; });

  function handleImprimir(){
    if (!validar(true)){
      showToast('Revise os campos destacados antes de imprimir.', true);
      return;
    }
    var data = formatarData(elData.value);
    // O título da página vira o nome sugerido ao "Salvar como PDF".
    document.title = 'passe-portaria-' + App.slugify(elColab.value) + '-' + data.slug;
    window.print();
  }

  /* ============ Eventos ============ */
  // Ao digitar, atualiza o preview e limpa o erro do campo se ele já estava inválido
  function aoMudar(campo){
    campo.addEventListener('input', function(){
      atualizarPreview();
      if (document.querySelector('.field input.invalid')) validar(true);
    });
  }
  [elColab, elData, elFim, elTiTipo, elTiSerie, elProd, elPatr, elAutoriza, elCargo].forEach(aoMudar);

  // Só uma opção pode ficar escolhida (botões de rádio). A escolhida mostra o campo dela
  // (obrigatório); as outras escondem o seu (o texto digitado nelas fica guardado).
  var OPCOES = [
    { chk: chkTi,   opcao: document.getElementById('opc-pp-ti'),   detalhe: document.getElementById('det-pp-ti'),   primeiro: elTiTipo },
    { chk: chkProd, opcao: document.getElementById('opc-pp-prod'), detalhe: document.getElementById('det-pp-prod'), primeiro: elProd },
    { chk: chkPatr, opcao: document.getElementById('opc-pp-patr'), detalhe: document.getElementById('det-pp-patr'), primeiro: elPatr }
  ];

  function sincronizarOpcoes(){
    OPCOES.forEach(function(o){
      o.detalhe.hidden = !o.chk.checked;
      o.opcao.classList.toggle('is-on', o.chk.checked);
    });
  }

  OPCOES.forEach(function(o){
    o.chk.addEventListener('change', function(){
      sincronizarOpcoes();
      if (o.chk.checked){ o.primeiro.focus(); errItens.classList.remove('show'); }
      atualizarPreview();
      if (document.querySelector('.field input.invalid') || errItens.classList.contains('show')) validar(true);
    });
  });
  sincronizarOpcoes();   // o navegador pode restaurar a opção já escolhida ao recarregar a página

  // Se a data inicial passar da final, a final acompanha
  elInicio.addEventListener('input', function(){
    if (elInicio.value && elFim.value && elFim.value < elInicio.value) elFim.value = elInicio.value;
    atualizarPreview();
    if (document.querySelector('.field input.invalid')) validar(true);
  });

  elAutoriza.addEventListener('input', function(){ salvar(STORAGE_NOME, elAutoriza.value); });
  elCargo.addEventListener('input', function(){ salvar(STORAGE_CARGO, elCargo.value); });

  chipHoje.addEventListener('click', function(){
    elInicio.value = todayISO();
    elFim.value = elInicio.value;
    atualizarPreview();
  });
  chip6.addEventListener('click', function(){
    if (!formatarData(elInicio.value)) elInicio.value = todayISO();
    elFim.value = somarMeses(elInicio.value, 6);
    atualizarPreview();
  });

  btnImprimir.addEventListener('click', handleImprimir);
  document.getElementById('pp-form').addEventListener('submit', function(e){ e.preventDefault(); });
  window.addEventListener('resize', ajustarEscala);

  /* ============ Início ============ */
  elAutoriza.value = lerSalvo(STORAGE_NOME);
  elCargo.value = lerSalvo(STORAGE_CARGO);
  elData.value = todayISO();
  elInicio.value = todayISO();
  elFim.value = todayISO();
  atualizarPreview();
  window.addEventListener('load', ajustarEscala);
})();
