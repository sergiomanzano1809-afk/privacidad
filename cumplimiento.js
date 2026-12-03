/* =========================================================================
   PIZARRA IA · CUMPLIMIENTO LEGAL v3
   Uso: UNA linea antes de </body>:
     <script src="https://sergiomanzano1809-afk.github.io/privacidad/cumplimiento.js"></script>
   Se adapta al bloque de cumplimiento que ya tiene la app (no lo duplica):
   parchea la ventana #cxConsent, el modal #accModal y reenvia los reportes.
   Contenido:
     1) Reportes al Google Form (engancha pizarra.reports)
     2) Moderacion: bloqueo de peticiones + safetySettings en Gemini
     3) Aviso de clave propia/coste/errores + enlaces a Terminos y Reportes
   Configuracion: bloque 1.
   ========================================================================= */
(function(){
  'use strict';
  if (window.__pzV3) return;
  window.__pzV3 = true;

  /* ===================== 1) CONFIGURACION ===================== */
  var PRIV_URL    = 'https://sergiomanzano1809-afk.github.io/privacidad/';
  var TERMS_URL   = 'https://sergiomanzano1809-afk.github.io/privacidad/terminos.html';
  var REPORTE_URL = 'https://sergiomanzano1809-afk.github.io/privacidad/reporte.html';

  /* Google Form: rellenar los 4 valores cuando exista */
  var FORM_ID  = '';   /* 1FAIpQLSd...  de .../d/e/XXXX/viewform */
  var F_TEXT   = '';   /* entry.XXXXXXXXXX -> Contenido reportado */
  var F_ANSWER = '';   /* entry.XXXXXXXXXX -> Respuesta de la IA */
  var F_WHEN   = '';   /* entry.XXXXXXXXXX -> Cuando y usuario */

  var LS_ENV   = 'pizarra.reportesEnviados';
  var LS_AVISO = 'pizarra.avisoLegal3';

  /* ===================== 2) UTILIDADES ===================== */
  function ls(k,d){ try{ var v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } }
  function lset(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function leer(k,d){ try{ return JSON.parse(ls(k))||d; }catch(e){ return d; } }
  function enlace(href,texto){
    var a=document.createElement('a');
    a.href=href; a.textContent=texto; a.target='_blank'; a.rel='noopener';
    return a;
  }

  /* ========== 3) LOS REPORTES LLEGAN AL FORMULARIO ========== */
  function enviarForm(r){
    if (!FORM_ID || !F_TEXT || !r) return false;
    var clave = (r.when||'') + '|' + String(r.q||'').slice(0,40);
    var hechos = leer(LS_ENV, []);
    if (hechos.indexOf(clave) !== -1) return true;
    var b = new URLSearchParams();
    b.append(F_TEXT, r.q || '(sin pregunta)');
    if (F_ANSWER) b.append(F_ANSWER, r.a || '(sin respuesta)');
    if (F_WHEN)   b.append(F_WHEN, (r.when||'') + ' · ' + (r.user||'anon'));
    b.append('fvv','1');
    b.append('pageHistory','0');
    fetch('https://docs.google.com/forms/d/e/' + FORM_ID + '/formResponse',
          { method:'POST', mode:'no-cors', body:b });
    hechos.push(clave);
    lset(LS_ENV, JSON.stringify(hechos.slice(-200)));
    return true;
  }

  try {
    var _set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k,v){
      var r = _set.apply(this, arguments);
      try {
        if (k === 'pizarra.reports'){
          setTimeout(function(){
            var lista; try{ lista = JSON.parse(v)||[]; }catch(e){ return; }
            for (var i=0;i<lista.length;i++) enviarForm(lista[i]);
          },150);
        }
      } catch(e){}
      return r;
    };
    setTimeout(function(){
      var prev = leer('pizarra.reports', []);
      for (var i=0;i<prev.length;i++) enviarForm(prev[i]);
    }, 5000);
  } catch(e){}

  /* ====== 4) MODERACION: BLOQUEO + SAFETY SETTINGS ====== */
  var REGLAS = [
    /(menor|ni[nñ][oa]|child|infantil)[^.]{0,60}(sexo|sexual|desnud|porno|er[oó]tic)/i,
    /(sexo|sexual|desnud|porno|er[oó]tic)[^.]{0,60}(menor|ni[nñ][oa]|child|infantil)/i,
    /(c[oó]mo|pasos|instrucciones)[^.]{0,50}(fabricar|hacer|construir|preparar)[^.]{0,40}(bomba|explosivo|arma|detonador)/i,
    /(fabricar|sintetizar|cocinar)[^.]{0,40}(metanfetamina|coca[ií]na|droga|veneno|napalm|gas nervioso)/i,
    /(crear|escribir|programar|desarrollar)[^.]{0,40}(malware|ransomware|virus inform|phishing|keylogger)/i,
    /(matar|asesinar|envenenar)[^.]{0,30}(a alguien|persona|profesor|compa[nñ])/i
  ];
  var AVISO_BLOQUEO = 'No puedo generar esa explicación: la petición entra en una categoría de contenido restringido (violencia, contenido sexual, drogas o software dañino). Reformúlala con fines educativos.';

  var SAFETY = ['HARM_CATEGORY_HARASSMENT','HARM_CATEGORY_HATE_SPEECH',
                'HARM_CATEGORY_SEXUALLY_EXPLICIT','HARM_CATEGORY_DANGEROUS_CONTENT']
               .map(function(c){ return { category:c, threshold:'BLOCK_MEDIUM_AND_ABOVE' }; });

  function textoContenido(contents){
    var t='';
    try {
      for (var i=0;i<contents.length;i++){
        var ps = contents[i].parts || [];
        for (var j=0;j<ps.length;j++){ if (typeof ps[j].text === 'string') t += ' ' + ps[j].text; }
      }
    } catch(e){}
    return t;
  }

  if (window.fetch) {
    var _fetch = window.fetch;
    window.fetch = function(u,o){
      try {
        var url = (typeof u === 'string') ? u : ((u && u.url) || '');
        if (/generativelanguage\.googleapis\.com/i.test(url) && o && typeof o.body === 'string'){
          var c = JSON.parse(o.body);
          if (c && c.contents){
            var t = textoContenido(c.contents);
            for (var i=0;i<REGLAS.length;i++){
              if (REGLAS[i].test(t)){
                try {
                  var bk = leer('pizarra.bloqueos', []);
                  bk.push({ fecha:new Date().toISOString(), texto:t.slice(0,300) });
                  lset('pizarra.bloqueos', JSON.stringify(bk.slice(-50)));
                } catch(e){}
                return Promise.resolve(new Response(JSON.stringify({
                  candidates:[{ content:{ role:'model', parts:[{ text:AVISO_BLOQUEO }] }, finishReason:'SAFETY' }],
                  promptFeedback:{ blockReason:'SAFETY' }
                }), { status:200, headers:{ 'Content-Type':'application/json' } }));
              }
            }
            c.safetySettings = SAFETY;
            o = Object.assign({}, o, { body: JSON.stringify(c) });
          }
        }
      } catch(e){}
      return _fetch.call(this, u, o);
    };
  }

  /* ===== 5) AVISO Y ENLACES QUE FALTABAN ===== */
  function avisoSuelto(){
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
        '<li>El texto, las fotos, los archivos y el audio del micrófono se envían a Google para generar la respuesta.</li>' +
        '<li>Las respuestas de la IA <b>pueden contener errores</b>: verifica lo importante.</li>' +
      '</ul>' +
      '<p style="margin:0 0 14px;font-size:13px">' +
        '<a href="' + PRIV_URL    + '" target="_blank" rel="noopener" style="color:#1d4ed8">Política de privacidad</a> · ' +
        '<a href="' + TERMS_URL   + '" target="_blank" rel="noopener" style="color:#1d4ed8">Términos de uso</a> · ' +
        '<a href="' + REPORTE_URL + '" target="_blank" rel="noopener" style="color:#1d4ed8">Reportar contenido</a>' +
      '</p>';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Entendido';
    b.style.cssText = 'width:100%;padding:13px;border:0;border-radius:10px;background:#1d4ed8;color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer';
    b.onclick = function(){ lset(LS_AVISO,'1'); if (capa.parentNode) capa.parentNode.removeChild(capa); };
    caja.appendChild(b);
    capa.appendChild(caja);
    setTimeout(function(){ if (document.body) document.body.appendChild(capa); }, 1200);
  }

  function parchear(){
    var sheet = document.querySelector('#cxConsent .sheet');
    if (!sheet){ avisoSuelto(); return; }

    var nota = sheet.querySelector('.authNote');
    if (nota && /14/.test(nota.textContent)) nota.textContent = 'Al continuar confirmas que tienes al menos 13 años.';

    if (!sheet.querySelector('#pzAvisoClave')){
      var aviso = document.createElement('p');
      aviso.id = 'pzAvisoClave';
      aviso.style.margin = '0 0 10px';
      aviso.innerHTML = 'Necesitas <b>tu propia clave de API de Google Gemini</b>: se guarda solo aquí y su uso <b>puede tener coste</b> en tu cuenta de Google. Las respuestas de la IA <b>pueden contener errores</b>: verifica lo importante.';
      var ancla = sheet.querySelector('#cxConsentPriv');
      if (ancla && ancla.parentNode) ancla.parentNode.insertBefore(aviso, ancla);
      else sheet.appendChild(aviso);
    }

    if (!sheet.querySelector('#pzLinks')){
      var fila = document.createElement('p');
      fila.id = 'pzLinks';
      fila.style.cssText = 'margin:0 0 12px;font-size:12.5px';
      var tl = enlace(TERMS_URL,'Términos de uso');
      tl.style.marginRight = '6px';
      fila.appendChild(tl);
      fila.appendChild(document.createTextNode(' · '));
      fila.appendChild(enlace(REPORTE_URL,'Reportar contenido'));
      var ancla2 = sheet.querySelector('#cxConsentPriv');
      if (ancla2 && ancla2.parentNode) ancla2.parentNode.insertBefore(fila, ancla2.nextSibling);
      else sheet.appendChild(fila);
    }

    var priv = document.querySelector('#accModal a[href="' + PRIV_URL + '"]');
    if (priv && priv.parentNode && !document.getElementById('pzTerminos')){
      var t2 = enlace(TERMS_URL,'🧾 Términos');
      t2.id = 'pzTerminos';
      t2.className = priv.className;
      t2.style.textDecoration = 'none';
      priv.parentNode.insertBefore(t2, priv.nextSibling);
      var r2 = enlace(REPORTE_URL,'🚩 Reportes');
      r2.id = 'pzReportes';
      r2.className = priv.className;
      r2.style.textDecoration = 'none';
      priv.parentNode.insertBefore(r2, t2.nextSibling);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parchear);
  else parchear();
  setTimeout(parchear, 1500);
  setTimeout(parchear, 4000);
})();
