import { createServer } from 'node:http';
import { readFile, writeFile, stat, rm } from 'node:fs/promises';
import { resolve, extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const root = resolve('dist');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.xml':'application/xml'};
const server = createServer(async (req,res) => {
  try {
    let file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if (file !== root && !file.startsWith(root+'/')) throw Error('bad path');
    try { if ((await stat(file)).isDirectory()) file=join(file,'index.html'); } catch { if (!extname(file)) file=join(root,'index.html'); }
    const body=await readFile(file); res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}); res.end(body);
  } catch {res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try {
 const isLinux=process.platform==='linux';
 browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||(isLinux?await chromium.executablePath():'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),args:isLinux?chromium.args:['--no-sandbox'],headless:true});
 const xml=await readFile(join(root,'sitemap.xml'),'utf8');
 const urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
 const paths=[...new Set([...urls, ...["","/ru","/es","/ar"].map(l=>l+"/landing/quote")])].filter(p=>!process.env.GEO_ENGLISH_ONLY||!/^\/(ru|es|ar)(\/|$)/.test(p));
 let cursor=0; const results=[];
 const worker=async()=>{
  const page=await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request',r=>{if(!r.url().startsWith(origin)||['image','media','font'].includes(r.resourceType()))r.abort();else r.continue();});
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  while(cursor<paths.length){
    const path=paths[cursor++];
    await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForFunction(()=>document.querySelector('#root main')?.textContent.trim().length>150 && document.querySelector('#schema-organization'),{timeout:15000}).catch(async()=>{await page.waitForFunction(()=>document.querySelector('#root')?.textContent.trim().length>150 && document.querySelector('#schema-organization'),{timeout:10000})});
    const snap=await page.evaluate(()=>({body:document.querySelector('#root').innerHTML,head:[...document.querySelectorAll('head title,head meta[name="description"],head meta[name="robots"],head meta[property^="og:"],head meta[name^="twitter:"],head link[rel="canonical"],head link[rel="alternate"],head script[type="application/ld+json"]')].map(x=>x.outerHTML).join('\n'),text:document.querySelector('#root').innerText.length,schemas:document.querySelectorAll('script[type="application/ld+json"]').length}));
    if(snap.text<150||!snap.schemas)throw Error('incomplete snapshot '+path);
    const file=join(root,path.replace(/^\//,''),'index.html');
    let html=await readFile(file,'utf8');
    html=html.replace(/<title>[\s\S]*?<\/title>/gi,'').replace(/<meta\b[^>]*(?:name="(?:description|robots|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/gi,'').replace(/<link\b[^>]*rel="(?:canonical|alternate)"[^>]*>/gi,'').replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi,'').replace('</head>',()=>snap.head+'\n</head>').replace('<div id="root"></div>',()=>'<div id="root">'+snap.body+'</div>');
    if(html.includes('<div id="root"></div>'))throw Error('empty root '+path);
    await writeFile(file,html);
    results.push({path,text:snap.text,schemas:snap.schemas}); console.log('GEO snapshot',path,snap.text,snap.schemas);
  }
  await page.close();
 };
 await Promise.all(Array.from({length:6},worker));
 await writeFile('geo-snapshot-results.json',JSON.stringify(results,null,2));
 await Promise.all(['index.html.gz','index.html.br'].map(f=>rm(join(root,f),{force:true})));
 console.log('GEO snapshots verified',results.length,'/',paths.length);
} finally {
 const child=browser?.process();
 if(browser) await Promise.race([browser.close().catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);
 if(child && child.exitCode===null) child.kill('SIGTERM');
 server.closeAllConnections();
 server.close();
}
// Explicitly exit only after successful completion and bounded cleanup.
process.exit(0);
