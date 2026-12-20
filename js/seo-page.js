/* Progressive enhancement for generated articles. The complete article and
 * navigation are present in HTML even when JavaScript is unavailable. */
(function(P){
  'use strict';
  const $=id=>document.getElementById(id);
  P.navigation.init();
  const sidebar=$('docs-sidebar'),toggle=$('docs-menu-toggle'),search=$('docs-search'),nav=$('docs-navigation');
  function setMenu(open){sidebar.classList.toggle('is-open',open);toggle.setAttribute('aria-expanded',String(open))}
  toggle.onclick=()=>setMenu(!sidebar.classList.contains('is-open'));
  nav.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
  const groups=[...nav.querySelectorAll('.docs-group')],initial=new Map(groups.map(g=>[g,g.open]));
  search.addEventListener('input',()=>{
    const words=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    for(const group of groups){
      let count=0;
      for(const link of group.querySelectorAll('.docs-nav-link')){
        const match=words.every(word=>link.dataset.search.toLowerCase().includes(word));
        link.hidden=!match;if(match)count++;
      }
      group.hidden=count===0;group.querySelector('.docs-group-count').textContent=count;
      group.open=words.length?count>0:initial.get(group);
    }
  });
  const article=$('docs-article'),light=$('image-dialog'),expanded=$('expanded-image');
  function expand(img){expanded.src=img.src;expanded.alt=img.alt||'';if(!light.open)light.showModal()}
  for(const image of article.querySelectorAll('.article-content img,.detail-media img')){
    image.tabIndex=0;image.role='button';image.setAttribute('aria-label','Expand '+(image.alt||'image'));image.classList.add('expandable-image');
    image.addEventListener('error',()=>{image.classList.add('missing-image');image.alt=(image.alt||'Image')+' (unavailable)'},{once:true});
    image.addEventListener('click',()=>expand(image));
    image.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();expand(image)}});
  }
  light.addEventListener('click',e=>{if(e.target===light||e.target.closest('.close-image'))light.close()});
  light.addEventListener('close',()=>expanded.removeAttribute('src'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!light.open)setMenu(false)});
  const active=nav.querySelector('[aria-current="page"]');
  if(active&&nav.clientHeight){
    const a=active.getBoundingClientRect(),b=nav.getBoundingClientRect();
    if(a.top<b.top||a.bottom>b.bottom)nav.scrollTop+=a.top-b.top-nav.clientHeight/3;
  }
  if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('../sw.js').catch(error=>console.warn('Service worker unavailable',error));
  if(location.hostname==='sdooley-dev.github.io'){
    const script=document.createElement('script');script.async=true;script.src='https://scripts.simpleanalyticscdn.com/latest.js';document.head.appendChild(script);
  }
})(window.Portfolio);
