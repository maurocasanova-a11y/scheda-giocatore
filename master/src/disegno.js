'use strict';
// Ridisegna un pezzo di pagina tenendo le immagini che c'erano già: mappe e ritratti stanno nei dati come testo lungo anche qualche MB,
// e rifare l'elemento a ogni ridisegno vuol dire rileggerlo e decodificarlo da capo.
window.disegnaTenendo = function disegnaTenendo(el, html) {
  const vecchie = typeof document.createElement('template').content === 'undefined' ? [] : [...el.querySelectorAll('img')].filter((i) => (i.getAttribute('src') || '').length > 2000);
  if (!vecchie.length) { el.innerHTML = html; return 0; }
  const t = document.createElement('template');
  t.innerHTML = html;
  const coppie = [];
  for (const nuova of t.content.querySelectorAll('img')) {
    const src = nuova.getAttribute('src') || '';
    const k = src.length > 2000 ? vecchie.findIndex((v) => v.getAttribute('src') === src) : -1;
    if (k < 0) continue;
    nuova.removeAttribute('src');
    coppie.push([nuova, vecchie.splice(k, 1)[0]]);
  }
  el.replaceChildren(t.content);
  for (const [nuova, v] of coppie) {
    for (const a of [...v.attributes]) if (a.name !== 'src' && !nuova.hasAttribute(a.name)) v.removeAttribute(a.name);
    for (const a of nuova.attributes) if (v.getAttribute(a.name) !== a.value) v.setAttribute(a.name, a.value);
    nuova.replaceWith(v);
  }
  return coppie.length;
};
