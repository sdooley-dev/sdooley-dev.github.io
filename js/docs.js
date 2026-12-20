/* Documentation homepage controller. Shares the original data, routes and article
   parser with cards-display.html, but renders articles inline instead of cards/modals. */
(function(P){
  'use strict';
  const m=P.model,c=P.cards;
  const $=id=>document.getElementById(id),esc=m.escape;
  const page='index.html';
  const groupsOpen=new Map();
  let records=[],generation=0,state={mode:'list',term:''},query='';
  const ids=()=>new URLSearchParams(location.search).get('ids');
  const filterHash=()=>state.mode==='detail'?state.back||'':location.hash.slice(1);
  const filterTerm=()=>state.mode==='detail'?m.route(state.back).term||'':state.term||'';
  const selected=()=>state.mode==='detail'?String(state.id):'';
  const filtered=()=>m.filtered(records,filterTerm(),ids());
  const homeUrl=()=>page;
  // Clean URLs for the all published posts in the unfiltered index. Filtered routes
  // keep the established hash URL (and its related-list context).
  const articleHref=(item,back=filterHash())=>
    !back&&!ids()&&!query.trim()&&window.PORTFOLIO_SEO_PAGES?.[String(item.e_id)] || m.detailHash(item.e_id,back);
  const selectHash=item=>articleHref(item);
  const groupStateKey=g=>g.anchor;
  function logoBanner(){
    // Dark-theme marks; work and training distinctions retained.
    const logos=[
      ['lockheed-martin.svg','Lockheed Martin','Experience'],
      ['salesforce.svg','Salesforce','Experience'],
      ['department-of-defense.svg','Department of Defense','Experience'],
      ['booz-allen-hamilton.svg','Booz Allen Hamilton','Experience'],
      ['servicenow.svg','ServiceNow','Experience'],
      ['palantir.svg','Palantir','Training'],['ibm.svg','IBM','Training'],
      ['aws.svg','Amazon Web Services','Training'],['databricks-long.svg','Databricks','Training'],
      ['moveworks.svg','Moveworks','Experience'],
      ['accenture.svg','Accenture','Training']
    ];
    const set=logos.map(([file,name,type])=>'<img src="'+esc(m.logoPath(file))+'" alt="'+esc(name)+'" title="'+esc(name+' — '+type)+'" data-logo="'+esc(file)+'">').join('');
    $('logo-track').innerHTML='<div class="logo-set">'+set+'</div><div class="logo-set" aria-hidden="true">'+set+'</div>';
    const button=$('logo-pause'),banner=button.closest('.logo-banner');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('logo-marquee').tabIndex=0;
    button.addEventListener('click',()=>{
      const paused=banner.classList.toggle('paused');
      button.setAttribute('aria-pressed',String(paused));
      button.setAttribute('aria-label',paused?'Resume scrolling logos':'Pause scrolling logos');
      button.innerHTML=c.ico(paused?'fa-solid fa-play':'fa-solid fa-pause');
    });
  }
  function setMenu(open){
    const sidebar=$('docs-sidebar'),toggle=$('docs-menu-toggle');
    sidebar.classList.toggle('is-open',open);toggle.setAttribute('aria-expanded',String(open));
  }
  function matchesSearch(item){
    const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const haystack=[item.e_title,item.e_sponsoring,m.typeInfo(item.e_type).title,...m.tags(item)].join(' ').toLowerCase();
    return words.every(word=>haystack.includes(word));
  }
  function navLink(item,isFeatured){
    const active=String(item.e_id)===selected();
    return '<a class="docs-nav-link'+(active?' active':'')+'" href="'+esc(selectHash(item))+'" data-item-id="'+esc(item.e_id)+'"'+(active&&!isFeatured?' aria-current="page"':'')+'>'+esc(item.e_title)+'</a>';
  }
  function renderNav(){
    const term=filterTerm(),selection=ids(),current=selected(),menu=$('docs-navigation');
    const rows=filtered(),matched=rows.filter(matchesSearch),groups=m.groups(matched);
    const isHome=state.mode==='list'&&!term&&!selection;
    $('docs-filter').hidden=!term&&!selection;
    $('docs-filter').innerHTML=(term||selection)?'<span>'+esc(term?'Tag: '+term:'Selected items')+' · '+rows.length+'</span><a href="'+homeUrl()+'">Clear</a>':'';
    const home='<a class="docs-nav-home'+(isHome?' active':'')+'" href="'+homeUrl()+'"'+(isHome?' aria-current="page"':'')+'>'+c.ico('fa-solid fa-house')+' Overview</a>';
    const nav=groups.map(g=>{
      const featured=g.anchor==='featured',containsActive=g.items.some(x=>String(x.e_id)===current);
      const open=Boolean(query.trim())||containsActive||Boolean(term||selection)|| (groupsOpen.has(groupStateKey(g))?groupsOpen.get(groupStateKey(g)):['case-studies','summary'].includes(g.anchor));
      return '<details class="docs-group" data-group="'+esc(groupStateKey(g))+'"'+(open?' open':'')+'><summary>'+c.ico(g.icon).replace('class="','class="docs-group-icon ')+'<span>'+esc(g.title)+'</span><span class="docs-group-count">'+g.items.length+'</span><i class="fa-solid fa-chevron-right docs-group-caret" aria-hidden="true"></i></summary><div class="docs-group-list">'+g.items.map(item=>navLink(item,featured)).join('')+'</div></details>';
    }).join('');
    menu.innerHTML=home+(nav||'<p class="docs-nav-empty">No matching topics.</p>');
    menu.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{if(!query.trim()&&!term&&!selection)groupsOpen.set(d.dataset.group,d.open)}));
    if(current&&!query.trim()){
      // Keep the selected item in view, but don't scroll the main article.
      const active=menu.querySelector('[aria-current="page"].docs-nav-link'),sidebar=menu;
      if(active&&sidebar.clientHeight){
        const a=active.getBoundingClientRect(),b=sidebar.getBoundingClientRect();
        if(a.top<b.top+8||a.bottom>b.bottom-8)sidebar.scrollTop+=a.top-b.top-sidebar.clientHeight/3;
      }
    }
  }
  function toggleViews(view){
    $('docs-home').hidden=view!=='home';
    $('docs-article').hidden=view!=='article';
    $('docs-matches').hidden=view!=='matches';
  }
  function breadcrumb(crumb){
    return '<nav class="docs-breadcrumb" aria-label="Breadcrumb"><a href="'+homeUrl()+'">Overview</a>'+c.ico('fa-solid fa-chevron-right')+'<span>'+esc(crumb)+'</span></nav>';
  }
  function renderMatches(){
    const term=filterTerm(),selection=ids(),rows=filtered();
    const title=term?term+' skills & experience':selection?'Selected portfolio items':'Portfolio topics';
    const heading=breadcrumb('Topics')+'<h1>'+esc(title)+'</h1><p class="docs-result-note">'+rows.length+' '+(rows.length===1?'portfolio item':'portfolio items')+'</p>';
    // A tag landing page is a plain linked article index, not a card grid.
    const groups=m.groups(rows.map(item=>({...item,featured_top:'N/A'})));
    const content=groups.map(g=>'<section class="docs-result-group"><h2>'+esc(g.title)+'</h2>'+g.items.map(item=>'<a href="'+esc(selectHash(item))+'"><span>'+esc(item.e_title)+'</span>'+c.ico('fa-solid fa-chevron-right')+'</a>').join('')+'</section>').join('');
    $('docs-matches').innerHTML=heading+(content||'<p class="docs-result-note">No matching topics. <a href="'+homeUrl()+'">View all topics</a>.</p>');
    toggleViews('matches');
    document.title=title+' - Steve Dooley, MBA';
    $('mobile-current').textContent=title;
  }
  function closeImage(){
    const light=$('image-dialog');if(light.open)light.close();
  }
  function articleNav(data){
    const previous=data.previous?'<a href="'+esc(articleHref(data.previous,state.back))+'" rel="prev"><small>'+c.ico('fa-solid fa-arrow-left')+' Previous</small>'+esc(data.previous.e_title)+'</a>':'';
    const next=data.next?'<a href="'+esc(articleHref(data.next,state.back))+'" rel="next"><small>Next '+c.ico('fa-solid fa-arrow-right')+'</small>'+esc(data.next.e_title)+'</a>':'';
    return previous||next?'<nav class="docs-article-nav" aria-label="Previous and next articles in category">'+previous+next+'</nav>':'';
  }
  async function renderArticle(route,token){
    toggleViews('article');
    const target=$('docs-article'),data=m.categoryNeighbors(records,route.id,filtered());
    if(!data){
      target.innerHTML=breadcrumb('Not found')+'<h1>Item not found</h1><p>The requested portfolio item is unavailable. <a href="'+homeUrl()+'">Return to all topics</a>.</p>';
      document.title='Item not found - Steve Dooley, MBA';$('mobile-current').textContent='Item not found';return;
    }
    const item=data.item,title=m.value(item.e_title),type=m.typeInfo(item.e_type),url=m.safeUrl(item.e_url);
    const tags=m.tags(item);
    const image=m.valid(item.e_image)?'<div class="detail-media"><img tabindex="0" role="button" aria-label="Expand '+esc(title)+'" src="'+esc(m.cardImagePath(item.e_image))+'" alt="'+esc(title)+'"></div>':'';
    const tagHtml=tags.map(tag=>'<a class="tag" data-tag="'+esc(tag)+'" href="#'+esc(encodeURIComponent(m.formatForUrl(tag)))+'">'+esc(tag)+'</a>').join('');
    target.innerHTML=breadcrumb(type.title)+'<h1 id="article-title">'+esc(title)+'</h1><div class="docs-meta">'+c.sponsor(item)+(url?'<a class="verify-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Verify '+c.ico('fa-solid fa-arrow-up-right-from-square')+'</a>':'')+'</div>'+image+
      '<div id="article-content" class="article-content"><p class="status">Loading content…</p></div>'+
      (tags.length?'<div class="detail-tags" aria-label="Related skills">'+tagHtml+'</div>':'')+articleNav(data);
    document.title=title+' - Steve Dooley, MBA';$('mobile-current').textContent=title;
    try{
      const html=await P.detail.resolveContent(item);
      if(token!==generation)return;
      const content=$('article-content');
      content.replaceChildren(P.detail.prepareMarkup(html));
      const first=content.querySelector('h1,h2,h3');
      if(first?.textContent.trim()===title.trim())first.classList.add('duplicate-title');
    }catch(error){if(token===generation)$('article-content').textContent='Unable to load content: '+error.message}
  }
  function handleRoute(scroll=true){
    // The skip link is handled separately, not treated as a portfolio tag.
    if(location.hash==='#main-content')return;
    if(scroll)window.scrollTo({top:0,behavior:'instant'});
    closeImage();setMenu(false);
    state=m.route(location.hash);
    if(query&&state.mode==='detail'){
      const current=records.find(item=>String(item.e_id)===String(state.id));
      if(current&&!matchesSearch(current)){query='';$('docs-search').value='';}
    }
    const token=++generation;
    renderNav();
    if(state.mode==='detail'){renderArticle(state,token);return;}
    if(state.term||ids()){renderMatches();return;}
    toggleViews('home');
    document.title='Steve Dooley, MBA';$('mobile-current').textContent='Portfolio overview';
  }
  function attach(){
    $('docs-menu-toggle').onclick=()=>setMenu(!$('docs-sidebar').classList.contains('is-open'));
    $('docs-search').addEventListener('input',e=>{query=e.target.value;renderNav()});
    $('docs-navigation').addEventListener('click',e=>{
      if(e.target.closest('a')){
        setMenu(false);
        const link=e.target.closest('a');
        if(link.hash&&link.hash===location.hash)window.scrollTo({top:0,behavior:'instant'});
      }
    });
    document.querySelector('.docs-skip').addEventListener('click',e=>{
      e.preventDefault();$('main-content').focus({preventScroll:false});
    });
    const article=$('docs-article'),light=$('image-dialog');
    article.addEventListener('click',e=>{
      const tag=e.target.closest('[data-tag]');
      if(tag&&ids()){
        e.preventDefault();
        const url=new URL(location.href);url.searchParams.delete('ids');url.hash=tag.hash;location.href=url.href;return;
      }
      if(e.target.matches('.article-content img,.detail-media img'))P.detail.expand(e.target);
    });
    article.addEventListener('keydown',e=>{
      if(e.target.matches('.article-content img,.detail-media img')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();P.detail.expand(e.target)}
    });
    light.addEventListener('click',e=>{if(e.target===light||e.target.closest('.close-image'))light.close()});
    light.addEventListener('close',()=>$('expanded-image').removeAttribute('src'));
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!light.open)setMenu(false)});
  }
  async function init(){
    await P.navigation.init();logoBanner();P.typing.start();attach();
    try{
      const data=await P.data.loadRecords();records=data.records;P.records=records;
      $('status').dataset.source=data.source;
      $('status').hidden=data.source!=='snapshot-fallback';
      if(data.source==='snapshot-fallback')$('status').textContent='Using the bundled portfolio snapshot because the workbook is unavailable.';
      window.addEventListener('hashchange',()=>handleRoute(true));
      handleRoute(false);
    }catch(error){$('status').textContent='Unable to load portfolio data: '+error.message;$('status').setAttribute('role','alert')}
    if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Service worker unavailable',error));
    if(location.hostname==='sdooley-dev.github.io'){
      const script=document.createElement('script');script.async=true;script.src='https://scripts.simpleanalyticscdn.com/latest.js';document.head.appendChild(script);
    }
  }
  init();
})(window.Portfolio);
