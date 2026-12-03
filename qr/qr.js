/* Pagina /qr/ — comportament. Fără librării externe.
   (Redirecționarea „o singură dată” de la deschidere e în <head>, în index.html.) */
(function () {
  'use strict';
  var KEY = 'alx_qr_used', SITE = 'https://alexnatcons.md/';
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

  /* ---- butonul site: marchează „folosit” (localStorage + cookie) și deschide prima pagină ---- */
  function markUsed() {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    try {
      document.cookie = KEY + '=1; max-age=31536000; path=/qr/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    } catch (e) {}
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-site]'), function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      markUsed();
      location.replace(SITE);                    // replace: „Înapoi” nu se mai întoarce la /qr/
    });
  });
  /* Telefonul și omul de zăpadă NU pun marcajul: cine doar a sunat sau a deschis harta poate reveni. */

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
