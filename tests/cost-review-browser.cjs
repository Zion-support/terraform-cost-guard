const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const translations = require('../scripts/cost-review-locales.json');
const root = 'https://ziontechgroup.com/terraform-cost-guard/';
const file = l => 'cost-review'+l[0]+'.html';
const guide = l => root+file(l);
const discovery = lang => 'https://ziontechgroup.com/'+(lang==='pt-BR'?'pt':lang)+'/discovery/#dq';
const estimator = (lang,copy) => 'https://ziontechgroup.com/cloud-cost-estimator/'+(lang==='en'?'':'index'+copy[0]+'.html')+'#estimator-title';
const urls = Object.fromEntries([[root, 'index.html'], ...Object.values(translations).map(l => [guide(l), file(l)])]);
const fixtures = Object.fromEntries(Object.entries(urls).map(([u,f])=>[u,fs.readFileSync(path.join(__dirname,'..',f),'utf8')]));
for(const lang of Object.keys(translations)){
 const canonical = estimator(lang,translations[lang]).split('#')[0];
 fixtures[canonical] = '<html lang="'+lang+'"><head><link rel="canonical" href="'+canonical+'"></head><h1 id="estimator-title" tabindex="-1">Estimate fixture</h1><input id="v" value="8"><input id="m" value="32"><input id="h" value="730"><select id="c"><option value="1">On demand</option></select><div id="res" role="status" aria-live="polite"></div></html>';
 fixtures[discovery(lang).split('#')[0]]='<html lang="'+lang+'"><main id="dq">Discovery fixture</main></html>';
}
(async()=>{
 const browser=await chromium.launch();
 try {
  for (const width of [390,1366]) {
   const page=await browser.newPage({viewport:{width,height:844}});
   const bad=[];
   await page.route('**/*', r=>{
    const req = r.request(), u = req.url();
    if(req.method()==='GET'&&Object.hasOwn(fixtures,u))
     return r.fulfill({contentType:'text/html; charset=utf-8',body:fixtures[u]});
    bad.push([req.method(),u]);
    return r.abort();
   });
   await page.goto(root);
   // The root landing page must describe the actual read-only guide, not unimplemented automation.
   assert.equal(await page.locator('h1 + p').innerText(),"Review fictional Terraform cost changes with a worked example and checklist before considering changes to real infrastructure. This is a read-only guide: it does not calculate live costs, monitor drift, post to pull requests, enforce policies or run Terraform.");
   assert.equal(await page.locator('meta[name=description]').getAttribute('content'),"Read-only Terraform cost review guide with a fictional monthly cost comparison and manual checklist. No live calculation, drift monitoring, automated policy enforcement or Terraform execution.");
   assert.equal(await page.locator('form,script,input,select,textarea,button,iframe').count(),0);
   assert.equal(await page.locator('a#cost-review-guide').getAttribute('href'),'./cost-review.html#cost-example');
   // Direct native guide entry from the English landing page. The original guide and every translation remain read-only.
   const menu=page.getByRole('navigation',{name:'Worked example in your language'});
   assert.equal(await menu.count(),1);
   assert.equal(await menu.locator('a').count(),5);
   assert.equal(await page.locator('a').count(),18);
   for(const [lang,copy] of Object.entries(translations)){
    const a=menu.locator('a[hreflang="'+lang+'"]');
    assert.equal(await a.count(),1);
    assert.equal(await a.getAttribute('lang'),lang);
    assert.equal(await a.getAttribute('href'),'./'+file(copy)+'#cost-example');
    if(lang!=='en') assert.equal(await a.innerText(),copy[1]);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth),true);
   for(const [lang,copy] of Object.entries(translations)){
    const a=menu.locator('a[hreflang="'+lang+'"]');
    await a.press('Enter');
    await page.waitForURL(guide(copy)+'#cost-example');
    await page.waitForFunction(()=>document.activeElement?.id==='cost-example');
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.deepEqual(await page.locator('tbody td').allTextContents(),['4','25','100','5','25','125']);
    assert.equal(await page.locator('form,script,input,select,textarea,button,iframe').count(),0);
    await page.locator('#return-app').press('Enter');
    await page.waitForURL(root);
    assert.equal(await menu.count(),1);
    console.log(lang+' '+width+' px: direct native landing link, focus and guide return');
   }
   const readme=fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8');
   assert.match(readme,/read-only planning guide/);
   assert.match(readme,/No calculator, Terraform plan parsing or execution/);
   assert.doesNotMatch(readme,/Cost delta on every terraform plan|block applies over budget|Feeds savings evidence/);
   for(const l of Object.values(translations)) assert.ok(readme.includes(guide(l)+'#cost-example'));
   assert.ok(readme.includes(discovery('en')));
   const cta=page.locator('a.cta');
   assert.equal(await cta.getAttribute('href'),discovery('en'));
   assert.equal(await cta.getAttribute('lang'),'en');
   assert.equal(await cta.getAttribute('hreflang'),'en');
   await cta.press('Enter');
   await page.waitForURL(discovery('en'));
   assert.equal(await page.locator('html').getAttribute('lang'),'en');
   assert.equal(await page.locator('#dq').isVisible(),true);
   await page.goBack();
   await page.waitForURL(root);
   await cta.press('Tab');
   assert.equal(await page.locator(':focus').getAttribute('id'),'cost-review-guide');
   await page.keyboard.press('Enter');
   await page.waitForURL(guide(translations.en)+'#cost-example');
   for (const [i,[lang, copy]] of Object.entries(translations).entries()) {
    const expected=guide(copy)+'#cost-example';
    await page.waitForURL(expected);
    await page.waitForFunction(()=>document.activeElement?.id==='cost-example');
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),guide(copy));
    assert.equal(await page.locator('form, script, input, iframe, textarea').count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth),true);
    assert.deepEqual(await page.locator('tbody td').allTextContents(),['4','25','100','5','25','125']);
    assert.equal(await page.locator('#cost-example').innerText(),copy[5]);
    assert.equal(await page.locator('#free-discovery').getAttribute('href'),discovery(lang));
    assert.equal(await page.locator('#free-discovery').getAttribute('lang'),lang);
    assert.equal(await page.locator('#free-discovery').getAttribute('hreflang'),lang);
    assert.equal(await page.locator('#return-app').getAttribute('href'),root);
    assert.equal(await page.locator('#return-app').getAttribute('hreflang'),'en');
    const nav=page.getByRole('navigation',{name:copy[19]});
    assert.equal(await nav.count(),1);
    assert.equal(await page.locator('#annualized-example').innerText(),copy[22]);
    assert.equal((125-100)*12,300);
    assert.equal(await page.locator('#annualized-example').count(),1);
    const estimatorLink=page.locator('#cost-estimator-link');
    assert.equal(await estimatorLink.count(),1);
    assert.equal(await estimatorLink.getAttribute('href'),estimator(lang,copy));
    assert.equal(await estimatorLink.getAttribute('lang'),lang);
    assert.equal(await estimatorLink.getAttribute('hreflang'),lang);
    assert.equal(await estimatorLink.getAttribute('aria-describedby'),'estimator-note');
    assert.equal(await estimatorLink.innerText(),copy[23]);
    assert.equal(await page.locator('#estimator-note').innerText(),copy[24]);
    assert.equal(await page.locator('a').count(),9);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('id'),'cost-estimator-link');
    assert.equal(await estimatorLink.evaluate(a=>getComputedStyle(a).outlineStyle),'solid');
    await page.keyboard.press('Enter');
    await page.waitForURL(estimator(lang,copy));
    await page.waitForFunction(()=>document.activeElement?.id==='estimator-title');
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),estimator(lang,copy).split('#')[0]);
    assert.deepEqual(await page.locator('input,select').evaluateAll(els=>els.map(e=>e.value)),['8','32','730','1']);
    assert.equal(await page.locator('#res').innerText(),'');
    assert.equal(await page.locator('form').count(),0);
    await page.goBack();
    await page.waitForURL(expected);
    assert.deepEqual(await page.locator('tbody td').allTextContents(),['4','25','100','5','25','125']);
    assert.equal(await page.locator('form,script,input,select,textarea,button,iframe').count(),0);
    console.log(lang+' '+width+' px: annualized scenario and native estimator roundtrip');
    await estimatorLink.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('hreflang'),'en');
    for(const [key,l] of Object.entries(translations)){
     assert.equal(await nav.locator('a[hreflang="'+key+'"]').evaluate(a=>a.href),guide(l)+'#cost-example');
    }
    await page.locator('#return-app').press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('id'),'free-discovery');
    await page.keyboard.press('Enter');
    await page.waitForURL(discovery(lang));
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('#dq').isVisible(),true);
    await page.goBack();
    await page.waitForURL(expected);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.deepEqual(await page.locator('tbody td').allTextContents(),['4','25','100','5','25','125']);
    const next=Object.entries(translations)[i+1];
    if(next){
     await nav.locator('a[hreflang="'+next[0]+'"]').press('Enter');
    }else{
     await page.locator('#return-app').press('Enter');
     await page.waitForURL(root);
     assert.equal(await page.locator('html').getAttribute('lang'),'en');
    }
    console.log(lang+' '+width+' px: static example, local links, keyboard focus and English app return contract');
   }
   assert.deepEqual(bad,[]);
   await page.close();
  }
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
