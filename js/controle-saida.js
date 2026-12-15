/* ============================================================
   controle-saida.js — tela "Saída de Equipamentos"
   Depende de: assets.js, shared.js (window.App)
   Gera o documento "Controle de Saída de Equipamentos/Ferramentas"
   e imprime (window.print) só o documento, em A4.
   ============================================================ */
(function(){
  "use strict";

  var showToast = App.showToast;
  var setFieldState = App.setFieldState;

  /* ============ Configurações ============ */
  var MAX_ITENS = 20;        // acima disso o documento não cabe mais em 1 página A4
  var MIN_LINHAS = 9;        // linhas da tabela (iguais ao documento original)
  var DOC_WIDTH = 718;       // largura do documento em px (19 cm)
  var STORAGE_NOME = 'saida.nome';
  var MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

  /* ============ Referências ============ */
  var elNome = document.getElementById('input-saida-nome');
  var elData = document.getElementById('input-saida-data');
  var elServico = document.getElementById('input-saida-servico');
  var elItensList = document.getElementById('itens-list');
  var elItensHint = document.getElementById('itens-hint');
  var btnAdd = document.getElementById('btn-add-item');
  var btnImprimir = document.getElementById('btn-imprimir');

  var docNome = document.getElementById('doc-nome');
  var docData = document.getElementById('doc-data');
  var docServico = document.getElementById('doc-servico');
  var docLocal = document.getElementById('doc-local');
  var docItens = document.getElementById('doc-itens');
  var docFrame = document.getElementById('doc-frame');
  var scaleOuter = document.getElementById('doc-scale-outer');

  /* ============ Estado ============ */
  var itens = [{ desc: '', qtd: 1 }];

  /* ============ Utilidades ============ */
  function pad2(n){ n = parseInt(n, 10) || 0; return (n < 10 ? '0' : '') + n; }

  function todayISO(){
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  // "2026-12-14" -> { curta: "14/12/2026", longa: "14 de Dezembro de 2026" }
  // (sem usar new Date(string), para o fuso horário não mudar o dia)
  function formatarData(iso){
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return null;
    var mes = parseInt(m[2], 10);
    if (mes < 1 || mes > 12) return null;
    return {
      curta: m[3] + '/' + m[2] + '/' + m[1],
      longa: parseInt(m[3], 10) + ' de ' + MESES[mes - 1] + ' de ' + m[1],
      slug: m[1] + m[2] + m[3]
    };
  }

  function lerNomeSalvo(){
    try { return localStorage.getItem(STORAGE_NOME) || ''; } catch (e) { return ''; }
  }
  function salvarNome(v){
    try { localStorage.setItem(STORAGE_NOME, v); } catch (e) { /* ignora */ }
  }

  function limparQtd(v){
    var n = parseInt(String(v).replace(/\D/g, ''), 10);
    if (!n || n < 1) n = 1;
    return Math.min(n, 99);
  }

  /* ============ Formulário: lista de itens ============ */
  var ICONE_LIXEIRA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';

  function renderItensForm(focusLast){
    elItensList.innerHTML = '';
    itens.forEach(function(item, i){
      var row = document.createElement('div');
      row.className = 'item-row';

      var n = document.createElement('span');
      n.className = 'item-row__n';
      n.textContent = pad2(i + 1);

      var desc = document.createElement('input');
      desc.type = 'text';
      desc.maxLength = 50;
      desc.placeholder = 'Ex.: CPU';
      desc.value = item.desc;
      desc.setAttribute('aria-label', 'Equipamento ' + (i + 1));
      desc.addEventListener('input', function(){
        item.desc = desc.value;
        atualizarPreview();
        if (elItensList.classList.contains('invalid')) validar(true);
      });

      var qtd = document.createElement('input');
      qtd.type = 'text';
      qtd.inputMode = 'numeric';
      qtd.className = 'qtd';
      qtd.maxLength = 2;
      qtd.value = item.qtd;
      qtd.setAttribute('aria-label', 'Quantidade do item ' + (i + 1));
      qtd.addEventListener('input', function(){
        qtd.value = qtd.value.replace(/\D/g, '');
        item.qtd = qtd.value;
        atualizarPreview();
      });
      qtd.addEventListener('blur', function(){
        item.qtd = limparQtd(qtd.value);
        qtd.value = item.qtd;
        atualizarPreview();
      });

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'item-row__del';
      del.title = 'Remover item';
      del.setAttribute('aria-label', 'Remover item ' + (i + 1));
      del.innerHTML = ICONE_LIXEIRA;
      del.addEventListener('click', function(){
        if (itens.length === 1){        // sempre fica 1 linha; só limpa
          itens[0] = { desc: '', qtd: 1 };
        } else {
          itens.splice(i, 1);
        }
        renderItensForm(false);
        atualizarPreview();
      });

      row.appendChild(n);
      row.appendChild(desc);
      row.appendChild(qtd);
      row.appendChild(del);
      elItensList.appendChild(row);
    });

    var cheio = itens.length >= MAX_ITENS;
    btnAdd.disabled = cheio;
    elItensHint.textContent = cheio
      ? 'Limite de ' + MAX_ITENS + ' itens por documento (para caber em uma página A4).'
      : 'Equipamento e quantidade. Linhas vazias ficam em branco no documento.';
    elItensHint.classList.toggle('warn', cheio);

    if (focusLast){
      var inputs = elItensList.querySelectorAll('input:not(.qtd)');
      if (inputs.length) inputs[inputs.length - 1].focus();
    }
  }

  /* ============ Documento: preview ============ */
  function itensPreenchidos(){
    return itens.filter(function(it){ return it.desc.trim().length > 0; });
  }

  function atualizarPreview(){
    var nome = elNome.value.trim();
    var servico = elServico.value.trim();
    var data = formatarData(elData.value);

    docNome.textContent = (nome || 'NOME DO FUNCIONÁRIO').toUpperCase();
    docServico.textContent = servico || 'SERVIÇO';
    docData.textContent = data ? data.curta : 'DD/MM/AAAA';
    docLocal.textContent = 'Uberlândia, ' + (data ? data.longa : 'DD de Mês de AAAA');

    var preenchidos = itensPreenchidos();
    var total = Math.max(MIN_LINHAS, preenchidos.length);
    var html = '';
    for (var i = 0; i < total; i++){
      var it = preenchidos[i];
      html += '<tr>' +
        '<td>' + (it ? pad2(i + 1) : '') + '</td>' +
        '<td class="t-left">' + (it ? escapeHtml(it.desc.trim()) : '') + '</td>' +
        '<td>' + (it ? pad2(limparQtd(it.qtd)) : '') + '</td>' +
        '<td></td><td></td></tr>';
    }
    docItens.innerHTML = html;
    ajustarEscala();
  }

  function escapeHtml(s){
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Encolhe o documento (visual) para caber na largura do painel.
  function ajustarEscala(){
    var disponivel = scaleOuter.clientWidth;
    var escala = Math.min(1, disponivel / DOC_WIDTH);
    docFrame.style.transform = 'scale(' + escala + ')';
    scaleOuter.style.height = Math.ceil(docFrame.offsetHeight * escala) + 'px';
  }

  /* ============ Validação ============ */
  function validar(mostrarErros){
    var nomeOk = elNome.value.trim().length >= 3;
    var dataOk = !!formatarData(elData.value);
    var servicoOk = elServico.value.trim().length >= 2;
    var itensOk = itensPreenchidos().length >= 1;

    if (mostrarErros){
      setFieldState(elNome, document.getElementById('error-saida-nome'), nomeOk);
      setFieldState(elData, document.getElementById('error-saida-data'), dataOk);
      setFieldState(elServico, document.getElementById('error-saida-servico'), servicoOk);
      document.getElementById('error-saida-itens').classList.toggle('show', !itensOk);
      elItensList.classList.toggle('invalid', !itensOk);
    }
    return nomeOk && dataOk && servicoOk && itensOk;
  }

  /* ============ Impressão ============ */
  var tituloOriginal = document.title;
  function restaurarTitulo(){ document.title = tituloOriginal; }

  function handleImprimir(){
    if (!validar(true)){
      showToast('Preencha todos os campos obrigatórios.', true);
      return;
    }
    var data = formatarData(elData.value);
    // O título da página vira o nome sugerido ao "Salvar como PDF".
    document.title = 'saida-equipamentos-' + App.slugify(elNome.value) + '-' + data.slug;
    window.print();
  }
  window.addEventListener('afterprint', restaurarTitulo);

  /* ============ Eventos ============ */
  elNome.addEventListener('input', function(){
    salvarNome(elNome.value);
    atualizarPreview();
    if (elNome.classList.contains('invalid')) validar(true);
  });
  elData.addEventListener('input', function(){
    atualizarPreview();
    if (elData.classList.contains('invalid')) validar(true);
  });
  elServico.addEventListener('input', function(){
    atualizarPreview();
    if (elServico.classList.contains('invalid')) validar(true);
  });
  btnAdd.addEventListener('click', function(){
    if (itens.length >= MAX_ITENS) return;
    itens.push({ desc: '', qtd: 1 });
    renderItensForm(true);
    atualizarPreview();
  });
  btnImprimir.addEventListener('click', handleImprimir);
  document.getElementById('saida-form').addEventListener('submit', function(e){ e.preventDefault(); });
  window.addEventListener('resize', ajustarEscala);

  /* ============ Início ============ */
  var nomeSalvo = lerNomeSalvo();
  if (nomeSalvo) elNome.value = nomeSalvo;
  elData.value = todayISO();
  renderItensForm(false);
  atualizarPreview();
})();
