/* =========================================================================
   PIZARRA IA · CUMPLIMIENTO LEGAL v5 (bloque completo, autosuficiente)

   Uso: UNA linea antes de </body>:
     <script src="https://sergiomanzano1809-afk.github.io/privacidad/cumplimiento.js"></script>

   Sirve para CUALQUIER version del index.html:
   - Si la app ya tiene la ventana #cxConsent, la parchea (no la duplica).
   - Si no la tiene, la crea entera: consentimiento, reportar, enlaces
     legales, borrar cuenta y ocultado del microfono en WebView.
   Y siempre:
   - moderacion (bloqueo de peticiones + safetySettings) en Gemini
   - reportes enviados al Google Form

   UNICO SITIO DE CONFIGURACION DE REPORTES: bloque 1 de este archivo.
   ========================================================================= */
(function(){
  'use strict';
  if (window.__pzV5) return;
  window.__pzV5 = true;

  /* ===================== 1) CONFIGURACION ===================== */
  var REPORT_FORM = '';  /* https://docs.google.com/forms/d/e/ID/formResponse */
  var F_TEXT      = '';  /* entry.XXXXXXXXXX  -> Contenido reportado */
  var F_ANSWER    = '';  /* entry.XXXXXXXXXX  -> Respuesta de la IA */
  var F_WHEN      = '';  /* entry.XXXXXXXXXX  -> Cuando y usuario */

  var PRIV_URL    = 'https://sergiomanzano1809-afk.github.io/privacidad/';
  var TERMS_URL   = 'https://sergiomanzano1809-afk.github.io/privacidad/terminos.html';
  var REPORTE_URL = 'https://sergiomanzano1809-afk.github.io/privacidad/reporte.html';
  var SUPPORT     = 'sergio.manzano1809@gmail.com';

  var LS_CONSENT = 'pizarra.pzConsent';

  /* ===================== 2) UTILIDADES ===================== */
  function $(id){ return document.getElementById(id); }
  function ls(k,d){ try{ var v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } }
  function lset(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function ldel(k){ try{ localStorage.removeItem(k); }catch(e){} }
  function user(){
    var p=$('userPill');
    var t=(p?p.textContent:'').replace(/[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ._-]/g,'').trim();
    return t||'anon';
  }
  function toast(t){
    var el=$('toast');
    if(el){ el.textContent=t; el.classList.add('on'); setTimeout(function(){ el.classList.remove('on'); },3600); return; }
    try{ console.log('[pizarra] '+t); }catch(e){}
  }
  function enlace(href,texto){
    var a=document.createElement('a');
    a.href=href; a.textContent=texto; a.target='_blank'; a.rel='noopener';
    return a;
  }
  function consentido(){ return ls(LS_CONSENT,'')==='1'; }

  /* ===================== 3) VENTANA DE CONSENTIMIENTO ===================== */
  var capaConsent=null;

  function crearConsentimiento(){
    if(capaConsent) return capaConsent;
    capaConsent=document.createElement('div');
    capaConsent.id='pzConsent';
    capaConsent.setAttribute('role','dialog');
    capaConsent.style.cssText='position:fixed;inset:0;z-index:2147482000;background:rgba(8,12,20,.72);display:flex;align-items:center;justify-content:center;padding:18px;font:15px/1.5 system-ui,-apple-system,Roboto,sans-serif';
    var caja=document.createElement('div');
    caja.style.cssText='background:#fffdf7;color:#2b3a33;max-width:460px;width:100%;border-radius:16px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.35);max-height:86vh;overflow:auto';
    caja.innerHTML=
      '<h3 style="margin:0 0 10px;font-size:19px">Antes de empezar</h3>'+
      '<p style="margin:0 0 10px;background:#eef4ef;border:1px solid #cfe2d6;border-radius:12px;padding:11px 13px;font-size:13.5px">'+
        'Para explicarte el tema, <b>tu pregunta, las fotos y los PDF se envían a la API de Gemini de Google</b>. '+
        'No se guardan en ningún servidor nuestro: la explicación se queda en tu dispositivo.</p>'+
      '<p style="margin:0 0 8px;font-size:14px">Necesitas <b>tu propia clave de API</b> de Google Gemini: se guarda solo aquí y su uso '+
        '<b>puede tener coste</b> en tu cuenta de Google. Las respuestas de la IA <b>pueden contener errores</b>: verifica lo importante.</p>'+
      '<p style="margin:0 0 8px;font-size:13.5px">Tu cuenta, tus planes y tu clave se guardan solo en este dispositivo. Si desinstalas la app, se borran.</p>'+
      '<p style="margin:0 0 12px;font-size:13px" id="pzConsentLinks"></p>'+
      '<p style="margin:0 0 12px;font-size:12.5px;color:#6b7a72">Al continuar confirmas que tienes al menos 13 años.</p>';
    var fila=document.createElement('div');
    fila.style.cssText='display:flex;gap:10px;align-items:center';
    var ok=document.createElement('button');
    ok.type='button'; ok.textContent='Acepto y continuar';
    ok.style.cssText='flex:1;padding:13px;border:0;border-radius:10px;background:#2e5c4b;color:#fff;font:600 15px system-ui,sans-serif;cursor:pointer';
    ok.onclick=function(){ lset(LS_CONSENT,'1'); fechar(); };
    var no=document.createElement('button');
    no.type='button'; no.textContent='No acepto';
    no.style.cssText='padding:13px;border:1px solid #cfe2d6;border-radius:10px;background:#fff;color:#2b3a33;font:600 15px system-ui,sans-serif;cursor:pointer';
    no.onclick=function(){ fechar(); toast('Sin aceptar el aviso no puedo enviar tus preguntas a Google.'); };
    fila.appendChild(ok); fila.appendChild(no);
    caja.appendChild(fila);
    capaConsent.appendChild(caja);

    var lks=$('pzConsentLinks');
    if(lks){
      lks.appendChild(enlace(PRIV_URL,'política de privacidad'));
      lks.appendChild(document.createTextNode(' · '));
      lks.appendChild(enlace(TERMS_URL,'términos de uso'));
      lks.appendChild(document.createTextNode(' · '));
      lks.appendChild(enlace(REPORTE_URL,'reportar contenido'));
    }
    return capaConsent;
  }

  function abrirConsentimiento(){
    if(consentido()) return;
    var c=crearConsentimiento();
    if(!c.parentNode && document.body) document.body.appendChild(c);
  }
  function fechar(){
    if(capaConsent && capaConsent.parentNode) capaConsent.parentNode.removeChild(capaConsent);
    capaConsent=null;
  }

  /* ===================== 4) REPORTES ===================== */
  function enviarReporte(){
    var q=(($('ask')&&$('ask').value)||'').slice(0,300);
    var a=(($('explain')&&$('explain').textContent)||'').slice(0,900);
    var when=new Date().toISOString();
    var u=user();
    if(REPORT_FORM && F_TEXT){
      try{
        var b=new URLSearchParams();
        b.append(F_TEXT,q||'(sin pregunta)');
        if(F_ANSWER) b.append(F_ANSWER,a||'(sin respuesta)');
        if(F_WHEN)   b.append(F_WHEN,when+' · '+u);
        b.append('fvv','1'); b.append('pageHistory','0');
        fetch(REPORT_FORM,{method:'POST',mode:'no-cors',body:b});
        toast('Gracias. Reviso ese contenido.');
      }catch(e){ toast('No se pudo enviar el reporte. Inténtalo más tarde.'); }
      return;
    }
    toast('Reporte guardado en este dispositivo. También puedes enviarlo desde la página de reportes.');
    try{
      var lista=JSON.parse(ls('pizarra.reports','[]'))||[];
      lista.unshift({q:q,a:a,when:when,user:u});
      lset('pizarra.reports',JSON.stringify(lista.slice(0,50)));
    }catch(e){}
  }

  function ponerBotonReporte(){
    var viejo=$('cxReport');
    if(viejo) viejo.style.display='none';
    if($('pzReport')) return;
    var ref=$('listenBtn');
    var host=ref&&ref.parentNode?ref.parentNode:(document.querySelector('.tools')||document.body);
    var b=document.createElement('button');
    b.type='button'; b.className='btn'; b.id='pzReport';
    b.textContent='⚠️ Reportar';
    b.title='Reportar una explicación inapropiada';
    b.addEventListener('click',function(){
      if(!confirm('¿Reportar como inapropiada la última explicación?')) return;
      enviarReporte();
    });
    if(ref&&ref.parentNode) ref.parentNode.insertBefore(b,ref);
    else host.appendChild(b);
  }

  /* ===================== 5) ENLACES Y BORRADO ===================== */
  function ponerEnlacesCuenta(){
    var modal=$('accModal');
    if(!modal || $('pzCuenta')) return;
    var rows=modal.querySelectorAll('.row');
    var host=rows.length?rows[rows.length-1]:modal.querySelector('.sheet');
    if(!host) return;
    var caja=document.createElement('div');
    caja.id='pzCuenta';
    caja.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:10px';
    var p=enlace(PRIV_URL,'📄 Privacidad'); p.className='btn'; p.style.textDecoration='none';
    var t=enlace(TERMS_URL,'🧾 Términos'); t.className='btn'; t.style.textDecoration='none';
    var r=enlace(REPORTE_URL,'🚩 Reportes'); r.className='btn'; r.style.textDecoration='none';
    var s=enlace('mailto:'+SUPPORT,'✉️ Soporte'); s.className='btn'; s.style.textDecoration='none';
    caja.appendChild(p); caja.appendChild(t); caja.appendChild(r); caja.appendChild(s);

    var del=document.createElement('button');
    del.type='button'; del.className='btn'; del.textContent='🗑 Borrar mi cuenta';
    del.style.cssText='color:#8c2f28;margin-top:8px';
    del.addEventListener('click',borrarCuenta);
    caja.appendChild(del);
    host.appendChild(caja);
  }

  function borrarCuenta(){
    var u=user();
    if(!u||u==='anon'){ toast('Entra con tu cuenta primero'); return; }
    if(!confirm('¿Borrar tu cuenta y TODOS tus planes, apuntes y la clave de API guardados en este dispositivo?\n\nNo se puede deshacer.')) return;
    var pref='pizarra.u.'+u+'.';
    try{
      Object.keys(localStorage).forEach(function(k){ if(k.indexOf(pref)===0) ldel(k); });
      var us=JSON.parse(ls('pizarra.users','{}'))||{};
      delete us[u];
      lset('pizarra.users',JSON.stringify(us));
      ldel('pizarra.session');
    }catch(e){}
    location.reload();
  }

  /* ===================== 6) MICRÓFONO EN WEBVIEW ===================== */
  function ocultarMicro(){
    if(window.SpeechRecognition||window.webkitSpeechRecognition) return;
    ['micBtn','convBtn'].forEach(function(id){ var b=$(id); if(b) b.style.display='none'; });
  }

  /* ===================== 7) MODERACIÓN ===================== */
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
    try{
      for(var i=0;i<contents.length;i++){
        var ps=contents[i].parts||[];
        for(var j=0;j<ps.length;j++){ if(typeof ps[j].text==='string') t+=' '+ps[j].text; }
      }
    }catch(e){}
    return t;
  }
  function esVoz(c){
    var gc=c.generationConfig||{};
    if(c.speechConfig||gc.speechConfig) return true;
    var m=gc.responseModalities;
    if(Array.isArray(m)){ for(var i=0;i<m.length;i++){ if(String(m[i]).toUpperCase().indexOf('AUDIO')!==-1) return true; } }
    return false;
  }
  function respuestaBloqueo(){
    var cuerpo={ candidates:[{ content:{ role:'model', parts:[{ text:AVISO_BLOQUEO }] }, finishReason:'SAFETY' }],
                 promptFeedback:{ blockReason:'SAFETY' } };
    try{ return new Response(JSON.stringify(cuerpo),{status:200,headers:{'Content-Type':'application/json'}}); }
    catch(e){ return Promise.reject(new Error('bloqueado')); }
  }

  if(window.fetch){
    var _fetch=window.fetch;
    window.fetch=function(u,o){
      try{
        var url=(typeof u==='string')?u:((u&&u.url)||'');
        if(/generativelanguage\.googleapis\.com/i.test(url)){
          if(!consentido()){ abrirConsentimiento(); return Promise.reject(new Error('Primero acepta el aviso de datos.')); }
          if(o&&typeof o.body==='string'){
            var c=JSON.parse(o.body);
            if(c&&c.contents&&!esVoz(c)){
              var t=textoContenido(c.contents);
              for(var i=0;i<REGLAS.length;i++){
                if(REGLAS[i].test(t)){
                  try{
                    var bk=JSON.parse(ls('pizarra.bloqueos','[]'))||[];
                    bk.push({fecha:new Date().toISOString(),texto:t.slice(0,300)});
                    lset('pizarra.bloqueos',JSON.stringify(bk.slice(-50)));
                  }catch(e){}
                  return Promise.resolve(respuestaBloqueo());
                }
              }
              c.safetySettings=SAFETY;
              o=Object.assign({},o,{body:JSON.stringify(c)});
            }
          }
        }
      }catch(e){}
      return _fetch.call(this,u,o);
    };
  }

  /* ===================== 8) ARRANQUE ===================== */
  function parchearConsentExistente(){
    var sheet=document.querySelector('#cxConsent .sheet');
    if(!sheet) return false;
    var nota=sheet.querySelector('.authNote');
    if(nota&&/14/.test(nota.textContent)) nota.textContent='Al continuar confirmas que tienes al menos 13 años.';
    if(!$('pzAvisoClave')){
      var av=document.createElement('p');
      av.id='pzAvisoClave'; av.style.margin='0 0 10px';
      av.innerHTML='Necesitas <b>tu propia clave de API</b> de Google Gemini: se guarda solo aquí y su uso <b>puede tener coste</b> en tu cuenta de Google. Las respuestas de la IA <b>pueden contener errores</b>: verifica lo importante.';
      var ancla=sheet.querySelector('#cxConsentPriv');
      if(ancla&&ancla.parentNode) ancla.parentNode.insertBefore(av,ancla);
      else sheet.appendChild(av);
    }
    if(!$('pzLinks')){
      var f=document.createElement('p');
      f.id='pzLinks'; f.style.cssText='margin:0 0 12px;font-size:12.5px';
      f.appendChild(enlace(TERMS_URL,'Términos de uso'));
      f.appendChild(document.createTextNode(' · '));
      f.appendChild(enlace(REPORTE_URL,'Reportar contenido'));
      var a2=sheet.querySelector('#cxConsentPriv');
      if(a2&&a2.parentNode) a2.parentNode.insertBefore(f,a2.nextSibling);
      else sheet.appendChild(f);
    }
    return true;
  }

  var intentos=0;
  function iniciar(){
    intentos++;
    var tieneBloque=parchearConsentExistente();
    ponerBotonReporte();
    ponerEnlacesCuenta();
    ocultarMicro();
    if(!tieneBloque && !consentido() && document.body && !document.body.classList.contains('locked')){
      abrirConsentimiento();
    }
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
  setTimeout(iniciar,1200);
  setTimeout(iniciar,3000);
  setTimeout(iniciar,6000);
})();
