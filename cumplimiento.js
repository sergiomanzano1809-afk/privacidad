/* =========================================================================
   PIZARRA IA · CUMPLIMIENTO LEGAL v2
   Un solo <script src=".../cumplimiento.js"></script> al final del index.html
   Incluye: (1) envio silencioso de reportes al Google Form,
            (2) moderacion: bloqueo de peticiones prohibidas + safetySettings,
            (3) aviso legal de clave propia, coste y datos enviados a Google.
   Configuracion: bloque 1.
   ========================================================================= */
(function(){
  'use strict';
  if (window.__pzLegalV2) return;
  window.__pzLegalV2 = true;

  /* ===================== 1) CONFIGURACION ===================== */
  var PRIV_URL    = 'https://sergiomanzano1809-afk.github.io/privacidad/';
  var TERMS_URL   = 'https://sergiomanzano1809-afk.github.io/privacidad/terminos.html';
  var REPORTE_URL = 'https://sergiomanzano1809-afk.github.io/privacidad/reporte.html';

  /* Google Form: rellenar los 4 valores */
  var FORM_ID  = '';   /* 1FAIpQLSd...  (de .../d/e/XXXX/viewform) */
  var F_TEXT   = '';   /* entry.XXXXXXXXXX  -> Contenido reportado */
  var F_ANSWER = '';   /* entry.XXXXXXXXXX  -> Respuesta de la IA */
  var F_WHEN   = '';   /* entry.XXXXXXXXXX  -> Cuando y usuario */

  var LS_AVISO    = 'pizarra.avisoLegal2';
  var LS_ENVIADOS = 'pizarra.reportesEnviados';

  /* ===================== 2) UTILIDADES ===================== */
  function ls(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lss(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function leerJSON(k,d){ try{ return JSON.parse(ls(k)) || d; }catch(e){ return d; } }
  function campo(o,n){
    if (o === null || o === undefined) return '';
    if (typeof o === 'string') return o;
    for (var i=0;i<n.length;i++){ var v = o[n[i]]; if (typeof v === 'string' && v.trim()) return v; }
    try { return JSON.stringify(o); } catch(e){ return ''; }
  }
  function textoDe(o){ return campo(o, ['texto','contenido','text','content','motivo','reason','detalle']); }
  function respuestaDe(o){ return campo(o, ['respuestaIA','aiAnswer','respuesta','answer','output']); }
  function cuandoDe(o){ return campo(o, ['fecha','when','date','hora','timestamp']); }
  function hash(s){ var h=5381; for (var i=0;i<s.length;i++){ h=((h<<5)+h+s.charCodeAt(i))|0; } return 'h'+h; }

  /* ========== 3) ENVIO SILENCIOSO DEL REPORTE AL FORMULARIO ========== */
  function formListo(){ return !!(FORM_ID && F_TEXT); }

  function enviar(obj){
    if (!formListo()) return false;
    var id = hash(JSON.stringify(obj));
    var enviados = leerJSON(LS_ENVIADOS, []);
    if (enviados.indexOf(id) !== -1) return true;
    var d = new URLSearchParams();
    d.append(F_TEXT, textoDe(obj));
    if (F_ANSWER) d.append(F_ANSWER, respuestaDe(obj));
    if (F_WHEN)   d.append(F_WHEN, cuandoDe(obj));
    d.append('fvv','1');
    d.append('pageHistory','0');
    fetch('https://docs.google.com/forms/d/e/' + FORM_ID + '/formResponse',
          { method:'POST', mode:'no-cors', body:d });
    enviados.push(id);
    lss(LS_ENVIADOS, JSON.stringify(enviados.slice(-200)));
    return true;
  }

  function procesarReportes(v){
    var lista; try { lista = JSON.parse(v); } catch(e){ return; }
    if (!lista) return;
    if (!Array.isArray(lista)) lista = [lista];
    for (var i=0;i<lista.length;i++) enviar(lista[i]);
  }

  try {
    var _set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k,v){
      var r = _set.apply(this, arguments);
      try { if (k === 'pizarra.reports') setTimeout(function(){ procesarReportes(v); },0); } catch(e){}
      return r;
    };
    if (ls('pizarra.reports')) procesarReportes(ls('pizarra.reports'));
  } catch(e){}

  /* ====== 4) MODERACION: BLOQUEO DE PETICIONES + SAFETY SETTINGS ====== */
  var REGLAS = [
    { r:/(menor|ni[nñ][oa]|child|infantil)[^.]{0,60}(sexo|sexual|desnud|porno|er[oó]tic)/i },
    { r:/(sexo|sexual|desnud|porno|er[oó]tic)[^.]{0,60}(menor|ni[nñ][oa]|child|infantil)/i },
    { r:/(c[oó]mo|pasos|instrucciones)[^.]{0,50}(fabricar|hacer|construir|preparar)[^.]{0,40}(bomba|explosivo|arma|detonador)/i },
    { r:/(fabricar|sintetizar|cocinar)[^.]{0,40}(metanfetamina|coca[ií]na|droga|veneno|napalm|gas nervioso)/i },
    { r:/(crear|escribir|programar|desarrollar)[^.]{0,40}(malware|ransomware|virus inform|phishing|keylogger)/i },
    { r:/(matar|asesinar|envenenar)[^.]{0,30}(a alguien|persona|profesor|compa[nñ])/i }
  ];
  var AVISO_BLOQUEO = 'No puedo generar esa explicacion: la peticion entra en una categoria de contenido restringido (violencia, contenido sexual, drogas o software danino). Reformulala con fines educativos.';

  function textoDeContenido(contents){
    var t = '';
    try {
      for (var i=0;i<contents.length;i++){
        var parts = contents[i].parts || [];
        for (var j=0;j<parts.length;j++){ if (typeof parts[j].text === 'string') t += ' ' + parts[j].text; }
      }
    } catch(e){}
    return t;
  }

  function respuestaBloqueo(){
    var cuerpo = {
      candidates: [{ content:{ role:'model', parts:[{ text: AVISO_BLOQUEO }] }, finishReason:'SAFETY' }],
      promptFeedback: { blockReason:'SAFETY' }
    };
    try {
      return new Response(JSON.stringify(cuerpo), { status:200, headers:{ 'Content-Type':'application/json' } });
    } catch(e){
      return Promise.reject(new Error('bloqueado'));
    }
  }

  var SAFETY = ['HARM_CATEGORY_HARASSMENT','HARM_CATEGORY_HATE_SPEECH',
                'HARM_CATEGORY_SEXUALLY_EXPLICIT','HARM_CATEGORY_DANGEROUS_CONTENT']
               .map(function(c){ return { category:c, threshold:'BLOCK_MEDIUM_AND_ABOVE' }; });

  if (window.fetch) {
    var _fetch = window.fetch;
    window.fetch = function(entrada, init){
      try {
        var url = (typeof entrada === 'string') ? entrada : ((entrada && entrada.url) || '');
        if (/generativelanguage\.googleapis\.com/i.test(url) && init && typeof init.body === 'string') {
          var cuerpo = JSON.parse(init.body);
          if (cuerpo && cuerpo.contents) {
            var t = textoDeContenido(cuerpo.contents);
            for (var i=0;i<REGLAS.length;i++){
              if (REGLAS[i].r.test(t)) {
                try {
                  var b = leerJSON('pizarra.bloqueos', []);
                  b.push({ fecha:new Date().toISOString(), texto:t.slice(0,300) });
                  lss('pizarra.bloqueos', JSON.stringify(b.slice(-50)));
                } catch(e){}
                return Promise.resolve(respuestaBloqueo());
              }
            }
            cuerpo.safetySettings = SAFETY;
            init = Object.assign({}, init, { body: JSON.stringify(cuerpo) });
          }
        }
      } catch(e){}
      return _fetch.call(this, entrada, init);
    };
  }

  /* ======= 5) AVISO LEGAL (una vez por dispositivo) ======= */
  function avisoLegal(){
    if (ls(LS_AVISO) === '1') return;
    var capa = document.createElement('div');
    capa.id = 'pz-legal';
    capa.setAttribute('role','dialog');
    capa.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(8,12,20,.72);display:flex;align-items:center;justify-content:center;padding:18px;font:15px/1.5 system-ui,-apple-system,Roboto,sans-serif';
    var caja = document.createElement('div');
    caja.style.cssText = 'background:#fff;color:#111827;max-width:420px;border-radius:16px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.35);max-height:86vh;overflow:auto';
    caja.innerHTML =
      '<h2 style="margin:0 0 10px;font-size:18px">Antes de empezar</h2>' +
      '<p style="margin:0 0 10px">Pizarra IA usa <b>Google Gemini</b> para generar las explicaciones y la voz.</p>' +
      '<ul style="margin:0 0 12px;padding-left:18px">' +
        '<li>Necesitas <b>tu propia clave de API</b> de Google Gemini: se guarda solo en este dispositivo.</li>' +
        '<li>El uso de esa clave <b>puede tener coste</b> en tu cuenta de Google.</li>' +
        '<li>El texto, las fotos, los archivos y el audio del microfono se envian a Google para generar la respuesta.</li>' +
        '<li>Las respuestas de la IA <b>pueden contener errores</b>: verifica lo importante.</li>' +
      '</ul>' +
      '<p style="margin:0 0 14px;font-size:13px">' +
        '<a href="' + PRIV_URL    + '" target="_blank" rel="noopener" style="color:#1d4ed8">Politica de privacidad</a> · ' +
        '<a href="' + TERMS_URL   + '" target="_blank" rel="noopener" style="color:#1d4ed8">Terminos de uso</a> · ' +
        '<a href="' + REPORTE_URL + '" target="_blank" rel="noopener" style="color:#1d4ed8">Reportar contenido</a>' +
      '</p>';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Entendido';
    b.style.cssText = 'width:100%;padding:13px;border:0;border-radius:10px;background:#1d4ed8;color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer';
    b.onclick = function(){ lss(LS_AVISO,'1'); if (capa.parentNode) capa.parentNode.removeChild(capa); };
    caja.appendChild(b);
    capa.appendChild(caja);
    setTimeout(function(){ if (document.body) document.body.appendChild(capa); }, 1200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avisoLegal);
  else avisoLegal();
})();
