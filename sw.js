/* Network-first service worker for this portfolio only. */
const CACHE_NAME='sdooley-portfolio-20261220-v6';
const CORE=['./','./index.html','./content.html','./contents.html','./steve-dooley-web-resume-1220.pdf','./llms.txt','./cards-display.html','./css/docs.css','./css/contents.css','./css/style.css','./css/content.css','./css/fontawesome.min.css',
  './data/seo-pages.js','./data/portfolio-local.js','./data/layout-local.js','./content/header.html','./content/footer.html','./vendor/xlsx.full.min.js','./js/model.js','./js/data-source.js',
  './js/navigation.js','./js/typing.js','./js/cards.js','./js/detail.js','./js/app.js','./js/docs.js','./js/seo-page.js','./js/static-page.js',
  './chatbot.html','./presentation/1-ai-future-of-productivity.html',
  './webfonts/fa-solid-900.woff2','./webfonts/fa-regular-400.woff2','./webfonts/fa-brands-400.woff2',
  './img/profile-steve-dooley-v2.jfif',
  './img/logo/dark/booz-allen-hamilton.svg',
  './img/logo/dark/accenture.svg',
  './img/logo/dark/aws.svg',
  './img/logo/dark/databricks-long.svg',
  './img/logo/dark/databricks-short.svg',
  './img/logo/dark/ibm.svg',
  './img/logo/dark/lockheed-martin.svg',
  './img/logo/dark/department-of-defense.svg',
  './img/logo/dark/palantir.svg',
  './img/logo/dark/salesforce.svg', './img/logo/dark/servicenow.svg', './img/logo/dark/moveworks.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(k=>(k.startsWith('sdooley-portfolio-')&&k!==CACHE_NAME)||k==='sdooley-site-v2').map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url),scope=new URL(self.registration.scope);
  if(req.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  const relative=url.pathname.slice(scope.pathname.length);
  if(req.headers.has('range'))return;
  const ownPage=['','index.html','content.html','contents.html','cards-display.html','chatbot.html','presentation/1-ai-future-of-productivity.html'].includes(relative);
  const ownAsset=['content/header.html','content/footer.html','steve-dooley-web-resume-1220.pdf','llms.txt'].includes(relative)||/^(css|js|data|vendor|webfonts|content\/items|img\/logo|img\/cards|posts)\//.test(relative)||/^img\/profile-/.test(relative);
  if(!ownPage&&!ownAsset)return;
  if(url.searchParams.has('nocache')||req.cache==='no-store')return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    try{const response=await fetch(req);if(response.ok)await cache.put(req,response.clone());return response;}
    catch(error){
      const cached=await cache.match(req);
      if(cached)return cached;
      // Only homepage requests may fall back to the homepage HTML.
      if(ownPage&&(relative===''||relative==='index.html'||relative==='cards-display.html')){const fallback=await cache.match(new URL(relative==='cards-display.html'?'cards-display.html':'index.html',scope));if(fallback)return fallback;}
      throw error;
    }
  })());
});
