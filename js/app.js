(function(P){
  'use strict';
  const m=P.model;
  let records=[],lastListKey=null;
  const $=id=>document.getElementById(id);
  const page=location.pathname.endsWith('/cards-display.html')?'cards-display.html':'index.html';
  function logos(){
    const rows=[
      ['Experience with the organizations above',[['lockheed-martin.svg','Lockheed Martin'],['salesforce.svg','Salesforce'],['department-of-defense.svg','Department of Defense'],['booz-allen-hamilton.svg','Booz Allen Hamilton']]],
      ['Training with the organizations above',[['palantir.svg','Palantir'],['ibm.svg','IBM'],['aws.svg','AWS'],['databricks-short.svg','Databricks'],['accenture.svg','Accenture']]]
    ];
    $('organization-logos').innerHTML=rows.map(([label,items])=>'<div class="logo-group"><div class="logo-row">'+items.map(([src,name])=>'<span class="organization-logo"><img src="'+m.escape(m.logoPath(src))+'" alt="'+m.escape(name)+'"></span>').join('')+'</div><p>'+label+'</p></div>').join('');
  }
  function list(term,ids,back){
    const key=term+'|'+(ids||'');
    if(lastListKey===key)return;
    lastListKey=key;
    const found=m.filtered(records,term,ids),groups=m.groups(found);
    $('hero').hidden=Boolean(term);
    $('results-title').textContent=term?term.toLowerCase()+' skills & experience':ids?'Selected skills & experience':'Skills & experience';
    $('results-count').textContent=found.length+' '+(found.length===1?'portfolio item':'portfolio items');
    $('clear-filter').hidden=!(term||ids);
    $('clear-filter').href=page;
    P.navigation.sectionNav(groups);
    P.cards.render(groups,back);
    if(!found.length)$('results').innerHTML='<div class="panel empty-state">No results found. <a href="'+page+'">View all items</a></div>';
  }
  function handleRoute(){
    const hash=location.hash.slice(1),route=m.route(hash),ids=new URLSearchParams(location.search).get('ids');
    if(route.mode==='detail'){
      const back=m.route(route.back);
      list(back.term||'',ids,route.back);
      const current=m.neighbors(records,route.id);
      document.title=(current?current.item.e_title:'Item not found')+' - Steve Dooley, MBA';
      P.detail.render(route,records);
    }else{
      P.detail.dismiss();
      list(route.term,ids,hash);
      document.title=route.term?route.term.toLowerCase()+' skills & experience - Steve Dooley, MBA':'Steve Dooley, MBA';
    }
  }
  async function init(){
    await P.navigation.init();logos();P.typing.start();P.detail.attach();
    try{
      const data=await P.data.loadRecords();records=data.records;P.records=records;
      $('status').hidden=data.source!=='snapshot-fallback';
      if(data.source==='snapshot-fallback')$('status').textContent='Using the bundled portfolio snapshot because the workbook is unavailable.';
      $('status').dataset.source=data.source;
      window.addEventListener('hashchange',handleRoute);
      handleRoute();
    }catch(error){$('status').textContent='Unable to load portfolio data: '+error.message;$('status').setAttribute('role','alert')}
    if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
      navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Service worker unavailable',error));
    }
    // Preserve the deployed site's analytics, but do not track offline or local previews.
    if(location.hostname==='sdooley-dev.github.io'){
      const script=document.createElement('script');script.async=true;script.src='https://scripts.simpleanalyticscdn.com/latest.js';document.head.appendChild(script);
    }
  }
  init();
})(window.Portfolio);
