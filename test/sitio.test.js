'use strict';
// Reglas del sitio (specs/002-interes-compuesto/contracts/sitio.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const PUBLIC = path.join(__dirname, '..', 'public');
const leer = (p) => fs.readFileSync(path.join(PUBLIC, p), 'utf8');
const PAGINAS = ['index.html', 'credito/index.html', 'interes-compuesto/index.html'];

test('cada página tiene beacon, aviso no oficial, versión, og:image y navegación', () => {
  for (const p of PAGINAS) {
    const h = leer(p);
    assert.match(h, /static\.cloudflareinsights\.com\/beacon\.min\.js[^>]*05f1e13089164a0b824bb84ea67449e1/, p);
    assert.ok(h.indexOf('cloudflareinsights') < h.indexOf('</body>'), p);
    assert.match(h, /No es oficial ni asesoría financiera/, p);
    assert.match(h, /<span class="ver">dev<\/span>/, p);
    assert.match(h, /<meta property="og:image" content="https:\/\/calculadoras\.tocaltepetl\.org\/og\.png">/, p);
    assert.match(h, /Cómo cuidamos tu privacidad/, p);
  }
  for (const p of PAGINAS.slice(1)) {
    const h = leer(p);
    assert.match(h, /class="navegacion"/, p);
    assert.match(h, /href="\.\.\/index\.html"/, p);
  }
});

test('canonical, og:url y sitemap con el dominio principal', () => {
  const mapa = leer('sitemap.xml');
  for (const p of PAGINAS) {
    const url = 'https://calculadoras.tocaltepetl.org/' + p.replace(/index\.html$/, '');
    const h = leer(p);
    assert.ok(h.includes(`<link rel="canonical" href="${url}">`), p);
    assert.ok(h.includes(`<meta property="og:url" content="${url}">`), p);
    assert.ok(mapa.includes(`<loc>${url}</loc>`), p);
  }
  assert.match(leer('robots.txt'), /^Sitemap: https:\/\/calculadoras\.tocaltepetl\.org\/sitemap\.xml$/m);
});

test('404 con beacon, aviso y enlaces a las tres páginas', () => {
  const h = leer('404.html');
  assert.match(h, /cloudflareinsights/);
  assert.match(h, /no es oficial/i);
  for (const r of ['/credito/', '/interes-compuesto/']) assert.ok(h.includes(`href="${r}"`), r);
});

test('los scripts de las páginas existen', () => {
  for (const p of PAGINAS) {
    for (const m of leer(p).matchAll(/<script src="([^"]+)"/g)) {
      assert.ok(fs.existsSync(path.join(PUBLIC, path.dirname(p), m[1])), `${p}: ${m[1]}`);
    }
  }
});

test('ningún script hace solicitudes de red (FR-114)', () => {
  for (const f of fs.readdirSync(path.join(PUBLIC, 'js'))) {
    const js = fs.readFileSync(path.join(PUBLIC, 'js', f), 'utf8');
    for (const prohibido of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'import(']) {
      assert.ok(!js.includes(prohibido), `${f} usa ${prohibido}`);
    }
  }
});

// La portada redirige los enlaces viejos antes de dibujar. Se ejecuta su script con una
// ubicación simulada.
function redirige(href, protocolo) {
  const h = leer('index.html');
  const m = /<script id="redireccion">([\s\S]*?)<\/script>/.exec(h);
  assert.ok(m, 'falta el script de redirección');
  let destino = null;
  const hash = href.includes('#') ? href.slice(href.indexOf('#')) : '';
  const location = { hash, protocol: protocolo || 'https:', replace: (u) => { destino = u; } };
  vm.runInNewContext(m[1], { location, window: { location } });
  return destino;
}

test('portada: enlaces viejos de crédito y de interés compuesto', () => {
  assert.equal(redirige('/#v=1&m=76000&t=84'), 'credito/#v=1&m=76000&t=84');
  assert.equal(redirige('/#c=1&i=10000'), 'interes-compuesto/#c=1&i=10000');
  assert.equal(redirige('/index.html#v=1&m=5', 'file:'), 'credito/index.html#v=1&m=5');
  assert.equal(redirige('/'), null);
  assert.equal(redirige('/#otra=1'), null);
});
