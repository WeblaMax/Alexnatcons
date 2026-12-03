/* Pagina /qr/ — comportament. Fără librării externe.
   (Limita de 10 deschideri și redirecționarea la site sunt în <head>, în index.html.) */
(function () {
  'use strict';
  var wrap = document.getElementById('sheet-wrap'), sheet = document.getElementById('sheet');
  var phone = document.getElementById('hs-phone'), save = document.getElementById('save-link');
  var lastFocus = null;

  /* ---- butonul de telefon: deschide fereastra de jos (fără JS rămâne un link simplu tel:) ---- */
  function openSheet() {
    lastFocus = document.activeElement;
    wrap.hidden = false;
    void wrap.offsetWidth;                       // pornește tranziția
    wrap.classList.add('open');
    setTimeout(function () { try { sheet.focus({ preventScroll: true }); } catch (e) {} }, 50);
  }
  function closeSheet() {
    wrap.classList.remove('open');
    setTimeout(function () { if (!wrap.classList.contains('open')) wrap.hidden = true; }, 360);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  phone.addEventListener('click', function (e) { e.preventDefault(); openSheet(); });
  wrap.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeSheet(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && wrap.classList.contains('open')) { closeSheet(); return; }
    if (e.key === 'Tab' && wrap.classList.contains('open')) {          // focus rămâne în fereastră
      var f = sheet.querySelectorAll('a[href],button');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---- butonul site și „alexnatcons.md”: linkuri normale spre prima pagină (nu blochează pagina /qr/) ---- */

  /* ---- „Salvează în contacte”: fișierul vCard cu tipul corect, indiferent de serverul de găzduire ----
     GitHub Pages nu permite .htaccess / antete proprii, așa că pregătim din timp o copie cu
     tipul text/vcard; charset=utf-8 (Blob). Dacă ceva eșuează, rămâne linkul simplu către .vcf. */
  if (save && window.fetch && window.Blob && window.URL && URL.createObjectURL) {
    fetch(save.getAttribute('href'), { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (buf) {
        var blob = new Blob([buf], { type: 'text/vcard;charset=utf-8' });
        save.setAttribute('href', URL.createObjectURL(blob));
      })
      .catch(function () { /* rămâne href-ul static */ });
  }
})();
