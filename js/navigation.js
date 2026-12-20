(function(P){
  'use strict';
  const m=P.model;
  const base=()=>document.documentElement.dataset.root||'';
  async function fragment(name){
    const fallback=window.PORTFOLIO_LAYOUT?.[name]||'';
    let html=fallback;
    if(location.protocol!=='file:'){
      try{const response=await fetch(base()+'content/'+name+'.html',{cache:'no-cache'});if(response.ok)html=await response.text()}
      catch(error){console.warn('Using local '+name+' snapshot',error)}
    }
    const page=location.pathname.endsWith('/cards-display.html')?'cards-display.html':'index.html';
    return html.replaceAll('{{root}}index.html','{{root}}'+page).replaceAll('{{root}}',base()).replaceAll('{{year}}',String(new Date().getFullYear()));
  }
  async function init(){
    const [headerHtml,footerHtml]=await Promise.all([fragment('header'),fragment('footer')]);
    const header=document.getElementById('header-container');
    if(header){
      header.innerHTML=headerHtml;
      const toggle=header.querySelector('.mobile-menu-toggle'),menu=header.querySelector('#mobile-menu');
      const desktop=header.querySelector('.desktop-nav');
      if(toggle&&menu&&desktop){
        const close=()=>{menu.hidden=true;toggle.setAttribute('aria-expanded','false')};
        Array.from(desktop.children).reverse().forEach(link=>menu.prepend(link.cloneNode(true)));
        toggle.addEventListener('click',()=>{menu.hidden=!menu.hidden;toggle.setAttribute('aria-expanded',String(!menu.hidden))});
        menu.addEventListener('click',e=>{if(e.target.closest('a,.mobile-menu-close'))close()});
        header.addEventListener('click',e=>{if(e.target.closest('a'))header.querySelectorAll('details').forEach(d=>d.open=false)});
        document.addEventListener('click',e=>{if(!header.contains(e.target))header.querySelectorAll('details').forEach(d=>d.open=false)});
        document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();header.querySelectorAll('details').forEach(d=>d.open=false)}});
      }
    }
    const footer=document.getElementById('footer-container');
    if(footer)footer.innerHTML=footerHtml;
  }
  function sectionNav(groups){
    const el=document.getElementById('section-navigation');
    if(!el)return;
    el.hidden=!groups.length;
    el.innerHTML=groups.map(g=>'<button type="button" data-section="'+m.escape(g.anchor)+'"><i class="'+g.icon+'" aria-hidden="true"></i> '+m.escape(g.title)+'</button>').join('');
    el.onclick=e=>{const b=e.target.closest('button[data-section]');if(b)document.getElementById(b.dataset.section)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})};
  }
  P.navigation={init,sectionNav};
})(window.Portfolio);
