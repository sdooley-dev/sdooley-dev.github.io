(function(P){
  'use strict';
  const m=P.model;
  const ico=cls=>'<i class="'+m.escape(cls)+'" aria-hidden="true"></i>';
  function sponsor(item){
    const name=m.value(item.e_sponsoring);if(!name)return '';
    const data=m.sponsors[name];
    return data?'<span class="sponsor-logo"><img src="'+m.escape(m.logoPath(data[0]))+'" alt="'+m.escape(data[1])+'" title="'+m.escape(name)+'" loading="lazy"></span>':'<span class="sponsor-text">'+m.escape(name)+'</span>';
  }
  function card(item,back){
    const title=m.escape(item.e_title),type=m.typeInfo(item.e_type);
    const href=m.escape(m.detailHash(item.e_id,back)),date=m.dateLabel(item.e_date);
    return '<article class="portfolio-card" data-item-id="'+m.escape(item.e_id)+'"><a class="card-main" href="'+href+'" aria-label="Open '+title+'"><span class="card-icon">'+ico(m.icon(item))+'</span><h3>'+title+'</h3></a><div class="card-meta"><div class="meta-info">'+sponsor(item)+'<span class="meta-type">'+ico(type.icon)+' '+m.escape(type.title)+'</span></div><a class="open-card icon-button" href="'+href+'" aria-label="More information on '+title+'">'+ico('fa-solid fa-chevron-right')+'</a></div><div class="card-date">'+m.escape(date)+'</div></article>';
  }
  function render(groups,back){
    const container=document.getElementById('results');
    container.innerHTML=groups.map(g=>'<section class="panel portfolio-section" id="'+m.escape(g.anchor)+'"><div class="section-head"><h2>'+ico(g.icon)+' '+m.escape(g.title)+'</h2><span class="section-count">'+g.items.length+' '+(g.items.length===1?'item':'items')+'</span></div><div class="card-grid">'+g.items.map(i=>card(i,back)).join('')+'</div></section>').join('');
  }
  P.cards={render,card,sponsor,ico};
})(window.Portfolio);
