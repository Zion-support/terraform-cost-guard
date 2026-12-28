import { readFileSync, writeFileSync } from 'node:fs';
const locales = JSON.parse(readFileSync(new URL('./cost-review-locales.json', import.meta.url), 'utf8'));
const app = 'https://ziontechgroup.com/terraform-cost-guard/';
const site = 'https://ziontechgroup.com';
const file = l => 'cost-review'+l[0]+'.html';
const esc = value => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css = 'body{margin:0;background:#0b1020;color:#e8ecf8;font:1rem/1.6 system-ui,sans-serif;overflow-wrap:anywhere}header,main,footer{width:min(48rem,calc(100% - 2rem));margin:1.25rem auto}a{color:#a8bfff}a:focus-visible,[tabindex]:focus-visible{outline:3px solid #ffe186;outline-offset:3px}section{padding:1rem;margin-block:1rem;background:#131b30;border:1px solid #58668c;border-radius:.75rem}h1,h2{line-height:1.2}table{width:100%;table-layout:fixed;border-collapse:collapse}caption{text-align:left;font-weight:700;margin-block:.4rem}th,td{padding:.38rem;border:1px solid #647096;text-align:left;vertical-align:top}nav ul{display:flex;flex-wrap:wrap;gap:.45rem 1rem;padding:0;list-style:none}nav a{display:inline-block;padding:.25rem 0}nav a[aria-current]{font-weight:700}footer{border-top:1px solid #58668c;padding-top:1rem}';
for (const [code, l] of Object.entries(locales)) {
  const [, , skip,title,intro,example,assumptions,caption,scenario,units,rate,total,before,after,delta,review,unitCheck,chargeCheck,decisionCheck,languageLabel,returnLabel,discoverLabel,annual,estimatorLabel,estimatorNote] = l.map(esc);
  const estimator = site + '/cloud-cost-estimator/' + (code === 'en' ? '' : 'index'+l[0]+'.html') + '#estimator-title';
  const discovery = site + '/' + (code === 'pt-BR' ? 'pt' : code) + '/discovery/#dq';
  const alternatives = Object.entries(locales).map(([key, entry]) => '<link rel="alternate" hreflang="'+key+'" href="'+app+file(entry)+'">');
  const links = Object.entries(locales).map(([key, entry]) => '<li><a lang="'+key+'" hreflang="'+key+'" href="./'+file(entry)+'#cost-example"'+(key===code?' aria-current="page"':'')+'>'+esc(entry[1])+'</a></li>');
  const html = ['<!doctype html>','<html lang="'+code+'"><head>','<meta charset="utf-8">','<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>'+title+' | Zion Tech Group</title>', '<meta name="description" content="'+intro+'">',
    '<link rel="canonical" href="'+app+file(l)+'">',...alternatives,'<link rel="alternate" hreflang="x-default" href="'+app+file(locales.en)+'">','<style>'+css+'</style>','</head><body>',
    '<header><a href="#main">'+skip+'</a></header>','<main id="main" tabindex="-1"><h1>'+title+'</h1><p>'+intro+'</p>',
    '<section aria-labelledby="cost-example"><h2 id="cost-example" tabindex="-1">'+example+'</h2><p>'+assumptions+'</p>',
    '<table><caption>'+caption+'</caption><thead><tr>'+[scenario,units,rate,total].map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>',
    '<tr><th scope="row">'+before+'</th><td>4</td><td>25</td><td>100</td></tr>',
    '<tr><th scope="row">'+after+'</th><td>5</td><td>25</td><td>125</td></tr>',
    '</tbody></table><p>'+delta+'</p><p id="annualized-example">'+annual+'</p><p><a id="cost-estimator-link" href="'+estimator+'" lang="'+code+'" hreflang="'+code+'" aria-describedby="estimator-note">'+estimatorLabel+'</a></p><p id="estimator-note">'+estimatorNote+'</p></section>',
    '<section aria-labelledby="review"><h2 id="review">'+review+'</h2><ul>'+[unitCheck,chargeCheck,decisionCheck].map(x=>'<li>'+x+'</li>').join('')+'</ul></section>',
    '<h2 id="example-languages">'+languageLabel+'</h2><nav aria-labelledby="example-languages"><ul>'+links.join('')+'</ul></nav>',
    '</main><footer><p><a id="return-app" href="'+app+'" hreflang="en">'+returnLabel+'</a></p><p><a id="free-discovery" href="'+discovery+'" lang="'+code+'" hreflang="'+code+'">'+discoverLabel+'</a></p></footer>',
    '</body></html>',''].join('\n');
  const path = new URL('../'+file(l), import.meta.url);
  if (process.argv.includes('--check')) {
    if (readFileSync(path, 'utf8') !== html) throw Error('Stale guide: '+path.pathname);
  } else {
    writeFileSync(path, html);
  }
}
