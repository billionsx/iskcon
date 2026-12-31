/** Самопроверка SEO-аудита без сети: node tools/seo/check.test.mjs */
import http from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const SITE='https://mahabhava.com';
const links=(bad)=>`<xhtml:link rel="alternate" hreflang="en" href="${SITE}/a"/><xhtml:link rel="alternate" hreflang="ru" href="${SITE}/ru/a"/><xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/a"/>${bad?`<xhtml:link rel="alternate" hreflang="bn" href="${SITE}/bn/missing"/>`:''}`;
let bad=false;
const srv=http.createServer((req,res)=>{const path=req.url;
 if(path==='/robots.txt'){res.end(`User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);return}
 if(path==='/sitemap.xml'){res.end(`<sitemapindex><sitemap><loc>${SITE}/sitemap-pages.xml</loc></sitemap></sitemapindex>`);return}
 if(path==='/sitemap-pages.xml'){const items=[['/a',links(bad)],['/ru/a',links(bad)],['/b',''],...(bad?[['/a',links(bad)]]:[])];res.end(`<urlset>${items.map(([p,l])=>`<url><loc>${SITE}${p}</loc>${l}</url>`).join('')}</urlset>`);return}
 if(['/a','/ru/a','/b'].includes(path)){
 const name=bad&&path==='/b'?'Title /a':`Title ${path}`,desc=bad&&path==='/b'?'Description /a':`Description ${path}`,lang=path.startsWith('/ru')?'ru':'en',alternates=path==='/b'?'':links(bad).replaceAll('xhtml:link','link');const alt=bad&&path==='/b'?'':'alt=""';
 res.end(`<html lang="${lang}"><head><title>${name}</title><meta name="description" content="${desc}"><meta name="robots" content="index, follow"><link rel="canonical" href="${SITE}${path}">${alternates}<meta property="og:image" content="${SITE}/share.jpg"><meta property="og:title" content="${name}"><meta property="og:description" content="${desc}">${bad&&path==='/b'?'':`<meta property="og:image:alt" content="${name}">`}<script type="application/ld+json">{"@type":"WebPage"}</script></head><body><h1>${name}</h1><img ${alt} src="/share.jpg">${'This is useful text on the page. '.repeat(9)}</body></html>`);return
 }
 res.statusCode=404;res.setHeader('X-Robots-Tag','noindex');res.end('Not indexed')
});
srv.listen(0,'127.0.0.1');await once(srv,'listening');
const run=async()=>{const child=spawn(process.execPath,[new URL('./check.mjs', import.meta.url).pathname,`http://localhost:${srv.address().port}`,'all']);let out='';child.stdout.on('data',v=>out+=v);child.stderr.on('data',v=>out+=v);const [code]=await once(child,'exit');return {code,out}};
try{let clean=await run();console.log('CLEAN',clean.code,clean.out.slice(-550));if(clean.code!==0)throw new Error('clean fixture failed');bad=true;let broken=await run();console.log('BAD',broken.code,broken.out.slice(-1800));for(const s of ['повторный адрес','вне карты','заголовок как у','описание как у','og:image:alt','изображений без alt'])if(!broken.out.includes(s))throw Error('did not flag '+s);if(broken.code!==1)throw Error('broken fixture passed');console.log('All fixture assertions passed');}finally{srv.close()}
