(function(P){
  'use strict';
  const m=P.model,c=P.cards;
  const dialog=()=>document.getElementById('detail-dialog');
  const lightbox=()=>document.getElementById('image-dialog');
  let lastFocus=null;
  let closeRoute=null;
  let generation=0;
  const close=()=>{if(closeRoute!==null)location.hash=closeRoute?'#'+closeRoute:'#'};
  function expand(img){
    const modal=lightbox(), target=document.getElementById('expanded-image');
    if(!modal||!img.src)return;
    target.src=img.src;target.alt=img.alt||'Portfolio image';
    if(!modal.open)modal.showModal();
  }
  window.expandImage=expand; // compatibility with existing article markup and existing integrations
  function attach(){
    const d=dialog(), light=lightbox();
    d.addEventListener('cancel',e=>{e.preventDefault();close()});
    d.addEventListener('click',e=>{
      if(e.target===d||e.target.closest('[data-close-detail]'))close();
      else if(e.target.matches('.detail-content img,.detail-media img'))expand(e.target);
    });
    d.addEventListener('keydown',e=>{
      if(e.target.matches('.detail-content img,.detail-media img')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();expand(e.target)}
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        if(/^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(e.target.tagName))return;
        const link=d.querySelector(e.key==='ArrowLeft'?'#arrow-left':'#arrow-right');
        if(link){e.preventDefault();location.hash=link.hash}
      }
    });
    light.addEventListener('click',e=>{if(e.target===light||e.target.closest('.close-image'))light.close()});
    light.addEventListener('close',()=>{document.getElementById('expanded-image').removeAttribute('src')});
  }
  function dismiss(){
    generation++;
    if(lightbox()?.open)lightbox().close();
    if(dialog()?.open){dialog().close();document.body.classList.remove('dialog-open');lastFocus?.focus({preventScroll:true})}
    closeRoute=null;
  }
  function prepareMarkup(html){
    const template=document.createElement('template');template.innerHTML=html;
    template.content.querySelectorAll('script,style,link[rel="stylesheet"],object,embed').forEach(el=>el.remove());
    template.content.querySelectorAll('*').forEach(el=>{
      for(const attr of [...el.attributes]){
        if(/^on/i.test(attr.name)||attr.name==='style')el.removeAttribute(attr.name);
        if(/^(href|src)$/i.test(attr.name)&&!m.safeUrl(attr.value))el.removeAttribute(attr.name);
      }
      if(el.tagName==='A'){
        const url=el.getAttribute('href')||'';
        if(/^https?:\/\/sdooley-dev\.github\.io\/?#/.test(url))el.setAttribute('href',url.slice(url.indexOf('#')));
        if(el.target==='_blank')el.rel='noopener noreferrer';
      }
      if(el.tagName==='IMG'){
        el.loading='lazy';el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label','Expand '+(el.alt||'image'));
        el.classList.add('expandable-image');
        el.addEventListener('error',()=>{el.classList.add('missing-image');el.alt=(el.alt||'Image')+' (unavailable)'},{once:true});
      }
      if(el.tagName==='IFRAME')el.loading='lazy';
    });
    return template.content;
  }
  async function resolveContent(item,stack=[]){
    const id=String(item.e_id);
    let html=m.value(item.e_desc);
    if(html==='[inc]'){
      html=await P.data.loadContent(id);
      if(html===null)return '<p class="content-warning">Content is not available for item '+m.escape(id)+'.</p>';
    }
    html=html.replace(/\[e_title\]/g,m.escape(item.e_title));
    html=html.replace(/\[image(?:-([^\]]+))?\]/g,(_,filename)=>{
      const file=filename||id+'.png';
      if(!/^[\w .-]+$/.test(file))return '';
      return '<p class="article-image"><img src="'+m.escape(m.cardImagePath(file))+'" alt="'+m.escape(item.e_title)+'"></p>';
    });
    const matches=[...html.matchAll(/\[(\d+)\.html\]/g)];
    const replacements=await Promise.all(matches.map(async match=>{
      const child=match[1];
      if(stack.includes(child)||child===id)return '<p class="content-warning">Circular include '+m.escape(child)+'</p>';
      const html=await P.data.loadContent(child);
      if(html===null)return '<p class="content-warning">Content not found: '+m.escape(child)+'.html</p>';
      const childItem=P.records?.find(record=>String(record.e_id)===child);
      return resolveContent({...item,...childItem,e_id:child,e_desc:html},[...stack,id]);
    }));
    let i=0;
    return html.replace(/\[(\d+)\.html\]/g,()=>replacements[i++]);
  }
  function heading(route,data){
    const d=dialog();closeRoute=route.back;
    if(!d.open){lastFocus=document.activeElement;d.showModal();document.body.classList.add('dialog-open')}
    if(!data){
      d.innerHTML='<div class="detail-top"><h2 id="detail-title">Item not found</h2><button class="icon-button" data-close-detail aria-label="Close details"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div><div class="detail-body"><p>The requested portfolio item is unavailable.</p><a href="'+m.escape(route.back?'#'+route.back:'#')+'">Back to portfolio</a></div>';
      return null;
    }
    const item=data.item, type=m.typeInfo(item.e_type),url=m.safeUrl(item.e_url);
    const title=m.escape(item.e_title), image=m.valid(item.e_image)?'<img tabindex="0" role="button" src="'+m.escape(m.cardImagePath(item.e_image))+'" alt="'+title+'">':'';
    const tags=m.tags(item).map(tag=>'<a class="tag" data-tag="'+m.escape(tag)+'" href="#'+m.escape(encodeURIComponent(m.formatForUrl(tag)))+'">'+m.escape(tag)+'</a>').join('');
    d.innerHTML='<div class="detail-top"><div><div class="detail-category">'+c.ico(type.icon)+' '+m.escape(type.title)+'</div><h2 id="detail-title">'+title+'</h2></div><div class="detail-controls"><a class="icon-button" id="arrow-left" href="'+m.escape(m.detailHash(data.previous.e_id,route.back))+'" aria-label="Previous item">'+c.ico('fa-solid fa-chevron-left')+'</a><a class="icon-button" id="arrow-right" href="'+m.escape(m.detailHash(data.next.e_id,route.back))+'" aria-label="Next item">'+c.ico('fa-solid fa-chevron-right')+'</a><button type="button" class="icon-button" id="close-lightbox" data-close-detail aria-label="Close details">'+c.ico('fa-solid fa-xmark')+'</button></div></div><div class="detail-meta">'+c.sponsor(item)+(url?'<a class="verify-link" href="'+m.escape(url)+'" target="_blank" rel="noopener noreferrer">Verify '+c.ico('fa-solid fa-arrow-up-right-from-square')+'</a>':'')+'<span class="detail-id">Item '+m.escape(item.e_id)+'</span></div><div id="detail-scroll" class="detail-body">'+(image?'<div class="detail-media">'+image+'</div>':'')+'<div class="detail-content" id="detail-content"><p class="status">Loading content…</p></div></div>'+(tags?'<div class="detail-tags" aria-label="Related skills">'+tags+'</div>':'');
    d.querySelector('.detail-tags')?.addEventListener('click',e=>{
      const a=e.target.closest('[data-tag]');if(!a)return;
      e.preventDefault();
      const locationUrl=new URL(location.href);locationUrl.searchParams.delete('ids');locationUrl.hash=a.hash;
      if(locationUrl.search!==location.search){location.href=locationUrl.href}
      else location.hash=a.hash;
    });
    d.querySelector('[data-close-detail]')?.focus({preventScroll:true});
    return item;
  }
  async function render(route,records){
    const token=++generation;
    if(lightbox()?.open)lightbox().close();
    const data=m.neighbors(records,route.id),item=heading(route,data);
    if(!item)return;
    try{
      const html=await resolveContent(item);
      if(token!==generation||!dialog().open)return;
      const content=document.getElementById('detail-content');content.replaceChildren(prepareMarkup(html));
      content.querySelectorAll('h1,h2,h3').forEach(h=>{
        if(h.textContent.trim()===item.e_title.trim()&&h===content.querySelector('h1,h2,h3'))h.classList.add('duplicate-title');
      });
    }catch(error){
      if(token===generation&&dialog().open)document.getElementById('detail-content').textContent='Unable to load content: '+error.message;
    }
  }
  P.detail={attach,dismiss,render,resolveContent,prepareMarkup,expand};
})(window.Portfolio);
