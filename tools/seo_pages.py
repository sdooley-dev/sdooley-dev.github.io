"""Generate a crawlable static page for every published workbook record."""
from collections import defaultdict, Counter
from datetime import date
from html import escape, unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, urlsplit
from xml.etree import ElementTree as ET
import json
import re
import unicodedata

CATEGORIES={
    '01':('Featured','fa-solid fa-bullseye','featured'),
    '02':('Work Experience','fa-solid fa-id-badge','experience'),
    '03':('Courses & Certificates','fa-solid fa-university','courses'),
    '04':('x','fa-solid fa-certificate','category-04'),
    '05':('Feedback','fa-regular fa-comments','feedback'),
    '06':('Presentations & Workshops','fa-solid fa-chalkboard-user','presentations'),
    '07':('Case Studies','fa-solid fa-file-lines','case-studies'),
    '08':('Awards','fa-solid fa-trophy','awards'),
    '09':('Summary','fa-regular fa-rectangle-list','summary'),
}
SPONSORS={
    'Booz Allen':('booz-allen-hamilton.svg','Booz Allen Hamilton'),
    'Palantir':('palantir.svg','Palantir'), 'Salesforce':('salesforce.svg','Salesforce'),
    'Lockheed Martin Information Services':('lockheed-martin.svg','Lockheed Martin'),
    'Amazon Web Services (AWS)':('aws.svg','Amazon Web Services'), 'Databricks':('databricks-long.svg','Databricks'),
    'IBM':('ibm.svg','IBM'), 'Accenture':('accenture.svg','Accenture'),
}
DARK_BADGES = {str(i)+'.png' for i in (14,16,27,28,31,32,33,34,35,38,49)}

def value(v):
    return '' if v is None or str(v).strip() in ('','N/A') else str(v).strip()

def category(row):
    return CATEGORIES.get(str(row.get('e_type',''))[:2],(value(row.get('e_type')) or 'Uncategorized','fa-solid fa-folder','uncategorized'))

def tags(row):
    return [value(row.get(f'tag{i}')) for i in range(1,6) if value(row.get(f'tag{i}'))]

def sort_key(row):
    try: order=float(value(row.get('sort_order')))
    except ValueError: order=float('inf')
    return (0,order,int(row['e_id'])) if order!=float('inf') else (1,value(row.get('e_title')).casefold(),int(row['e_id']))

def image_path(file):
    if file in DARK_BADGES:
        return 'img/cards/dark/'+file.replace('.png','.svg')
    return 'img/cards/'+file

def icon(name):
    return f'<i class="{escape(name)}" aria-hidden="true"></i>'

def link_for(row, manifest, base='../'):
    eid=str(row['e_id'])
    return base+manifest.get(eid,'index.html#item/'+quote(eid,safe=''))

def safe_url(s):
    s=value(s)
    if not s or re.match(r'^(javascript|data|vbscript):',s,re.I) or re.search(r'[\x00-\x1f]',s):
        return ''
    return s

class Markup(HTMLParser):
    """Preserve article markup, remove executable elements; rebase local paths."""
    DROP={'script','style','object','embed','link'}
    VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts=[]; self.drop=[]
    def handle_starttag(self,tag,attrs):
        if self.drop:
            if tag in self.DROP and tag not in self.VOID: self.drop.append(tag)
            return
        if tag in self.DROP:
            if tag not in self.VOID: self.drop.append(tag)
            return
        clean=[]
        for name,val in attrs:
            if name.startswith('on') or name=='style': continue
            if val is None:
                clean.append(name); continue
            if name in ('href','src','poster'):
                val=safe_url(val)
                if not val: continue
                if val.startswith('#item/'): val='../index.html'+val
                elif val.startswith('https://sdooley-dev.github.io/#'): val='../index.html'+val.split('/',3)[-1]
                elif not urlsplit(val).scheme and not val.startswith(('#','/','../','//')):
                    val='../'+val.lstrip('./')
            if name=='rel' and dict(attrs).get('target')=='_blank': continue
            clean.append(f'{name}="{escape(val,quote=True)}"')
        if tag=='a' and dict(attrs).get('target')=='_blank': clean.append('rel="noopener noreferrer"')
        attr=(' '+' '.join(clean)) if clean else ''
        self.parts.append(f'<{tag}{attr}>')
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in self.VOID:self.handle_endtag(tag)
    def handle_endtag(self,tag):
        if self.drop:
            if tag==self.drop[-1]:self.drop.pop()
        elif tag not in self.DROP and tag not in self.VOID:self.parts.append(f'</{tag}>')
    def handle_data(self,data):
        if not self.drop:self.parts.append(escape(data,quote=False))
    def handle_entityref(self,name):
        if not self.drop:self.parts.append('&'+name+';')
    def handle_charref(self,name):
        if not self.drop:self.parts.append('&#'+name+';')

def resolve_body(row, contents, by_id, stack=()):
    eid=str(row['e_id'])
    body=value(row.get('e_desc'))
    if body=='[inc]':
        if eid not in contents: raise ValueError(f'No content for SEO post {eid}')
        body=contents[eid]
    # Plain-text workbook descriptions are wrapped rather than left as bare text.
    if not re.search(r'<[a-zA-Z!/]|\[(?:image(?:-[^\]]+)?|\d+\.html)\]',body):
        body=escape(body,quote=False)
        body=f'<p>{body}</p>'
    body=body.replace('[e_title]',escape(value(row.get('e_title'))))
    def image(match):
        file=match.group(1) or eid+'.png'
        if not re.fullmatch(r'[\w .-]+',file): return ''
        return f'<p class="article-image"><img src="{escape(image_path(file))}" alt="{escape(value(row.get("e_title")))}"></p>'
    body=re.sub(r'\[image(?:-([^\]]+))?\]',image,body)
    def nested(match):
        child=match.group(1)
        if child==eid or child in stack or child not in contents: raise ValueError(f'Invalid nested include {eid} -> {child}')
        sub={**row,**by_id.get(child,{}),'e_id':child,'e_desc':contents[child]}
        return resolve_body(sub,contents,by_id,stack+(eid,))
    return re.sub(r'\[(\d+)\.html\]',nested,body)

def sidebar(rows, active_id, manifest, base="../"):
    featured=sorted([r for r in rows if value(r.get('featured_top')).lower()=='yes'],key=sort_key)
    cats=defaultdict(list)
    for row in rows:cats[str(row.get('e_type',''))[:2]].append(row)
    groups=[]
    if featured:groups.append((CATEGORIES['01'],featured,True))
    groups.extend((category(cats[k][0]),sorted(cats[k],key=sort_key),False) for k in sorted(cats))
    html=[f'<a class="docs-nav-home" href="{base}index.html">'+icon('fa-solid fa-house')+' Overview</a>']
    for (title,ico,anchor),items,feat in groups:
        current=any(str(r['e_id'])==active_id for r in items)
        opened=' open' if current or anchor in ('case-studies','summary') else ''
        html.append(f'<details class="docs-group" data-group="{escape(anchor)}"{opened}><summary><i class="docs-group-icon {escape(ico)}" aria-hidden="true"></i><span>{escape(title)}</span><span class="docs-group-count">{len(items)}</span><i class="fa-solid fa-chevron-right docs-group-caret" aria-hidden="true"></i></summary><div class="docs-group-list">')
        for row in items:
            eid=str(row['e_id']);active=eid==active_id
            search=' '.join([value(row.get('e_title')),value(row.get('e_sponsoring')),category(row)[0],*tags(row)])
            current_attr=' aria-current="page"' if active and not feat else ''
            cls='docs-nav-link active' if active else 'docs-nav-link'
            html.append(f'<a class="{cls}" href="{escape(link_for(row,manifest,base))}" data-item-id="{escape(eid)}" data-search="{escape(search)}"{current_attr}>{escape(value(row.get("e_title")))}</a>')
        html.append('</div></details>')
    return '\n'.join(html)

def metadata(row):
    name=value(row.get('e_sponsoring'))
    sponsor=''
    if name in SPONSORS:
        file,alt=SPONSORS[name]
        sponsor=f'<span class="sponsor-logo"><img src="../img/logo/dark/{file}" alt="{escape(alt)}" title="{escape(name)}"></span>'
    elif name:sponsor=f'<span class="sponsor-text">{escape(name)}</span>'
    url=safe_url(row.get('e_url'))
    if url:sponsor+=f'<a class="verify-link" href="{escape(url)}" target="_blank" rel="noopener noreferrer">Verify {icon("fa-solid fa-arrow-up-right-from-square")}</a>'
    return sponsor

def neighbors(row,rows,manifest):
    peers=sorted([r for r in rows if str(r.get('e_type',''))[:2]==str(row.get('e_type',''))[:2]],key=sort_key)
    pos=next(i for i,r in enumerate(peers) if r['e_id']==row['e_id'])
    links=[]
    if pos:
        r=peers[pos-1];links.append(f'<a rel="prev" href="{escape(link_for(r,manifest))}"><small>{icon("fa-solid fa-arrow-left")} Previous</small>{escape(value(r["e_title"]))}</a>')
    if pos+1<len(peers):
        r=peers[pos+1];links.append(f'<a rel="next" href="{escape(link_for(r,manifest))}"><small>Next {icon("fa-solid fa-arrow-right")}</small>{escape(value(r["e_title"]))}</a>')
    return '<nav class="docs-article-nav" aria-label="Previous and next articles in category">'+''.join(links)+'</nav>' if links else ''

def hide_duplicate_heading(body,title):
    match=re.search(r'<(h[123])([^>]*)>(.*?)</\1>',body,re.S)
    if match and unescape(re.sub(r'<[^>]*>','',match[3])).strip()==title:
        attrs=match[2]
        if 'class="' in attrs:
            attrs=attrs.replace('class="','class="duplicate-title ',1)
        else:
            attrs+=' class="duplicate-title"'
        body=body[:match.start()]+f'<{match[1]}{attrs}>{match[3]}</{match[1]}>'+body[match.end():]
    return body

def description(body,title):
    plain=re.sub(r'\s+',' ',unescape(re.sub(r'<[^>]*>',' ',body))).strip()
    text=plain or title
    if len(text)>160: text=text[:157].rsplit(' ',1)[0]+'…'
    return text

def build(root, published, contents, layout):
    cfg=json.loads((root/'data/seo-pilot.json').read_text(encoding='utf-8'))
    site=cfg['site_url'].rstrip('/')+'/'
    by_id={str(r['e_id']):r for r in published}
    # Retain previously assigned slugs forever; future published rows receive a
    # deterministic ID-prefixed slug automatically. Unpublished rows remain out
    # of the current manifest and sitemap, but their reserved slug stays in the registry.
    registry=cfg['posts']
    for eid,row in by_id.items():
        if eid not in registry:
            slug=unicodedata.normalize('NFKD',value(row['e_title'])).encode('ascii','ignore').decode().lower()
            slug=re.sub(r'[^a-z0-9]+','-',slug).strip('-')[:105].rstrip('-') or 'article'
            registry[eid]=f'{eid}-{slug}.html'
    for eid,filename in registry.items():
        if not re.fullmatch(r'\d+-[a-z0-9-]+\.html',filename) or not filename.startswith(eid+'-'):
            raise ValueError(f'Invalid SEO filename for {eid}: {filename}')
    manifest={eid:'posts/'+registry[eid] for eid in by_id}
    titles=Counter(value(row['e_title']).casefold() for row in published)
    descriptions={}
    template=(root/'tools/seo-post-template.html').read_text(encoding='utf-8')
    outputs={}
    for eid,rel in manifest.items():
        row=by_id[eid]
        title=value(row['e_title'])
        parsed=Markup();parsed.feed(resolve_body(row,contents,by_id));parsed.close()
        body=hide_duplicate_heading(''.join(parsed.parts),title)
        desc=description(body,title)
        if len(desc)<30:
            desc=' — '.join(part for part in (title, category(row)[0], value(row.get('e_sponsoring'))) if part)
        descriptions[eid]=desc
        page_title=title if titles[title.casefold()]==1 else f'{title} (item {eid})'
        tag_html=''.join(f'<a class="tag" href="../index.html#{quote(re.sub(r" +", "-", tag),safe="")}">{escape(tag)}</a>' for tag in tags(row))
        img=value(row.get('e_image'))
        replacements={
            'TITLE':escape(title),'PAGE_TITLE':escape(page_title),'DESCRIPTION':escape(desc),
            'CANONICAL':escape(site+rel),
            'HEADER':layout['header'].replace('{{root}}','../').replace('{{year}}',str(date.today().year)),
            'FOOTER':layout['footer'].replace('{{root}}','../').replace('{{year}}',str(date.today().year)),
            'SIDEBAR':sidebar(published,eid,manifest),'CATEGORY':escape(category(row)[0]),
            'META':metadata(row),'IMAGE':f'<div class="detail-media"><img src="../{escape(image_path(img))}" alt="{escape(title)}"></div>' if img else '',
            'BODY':body,'TAGS':f'<div class="detail-tags" aria-label="Related skills">{tag_html}</div>' if tag_html else '',
            'NEIGHBORS':neighbors(row,published,manifest)
        }
        outputs[rel]=re.sub(r'\{\{([A-Z_]+)\}\}',lambda m:replacements[m.group(1)],template)
    ns='http://www.sitemaps.org/schemas/sitemap/0.9'
    ET.register_namespace('',ns)
    urlset=ET.Element('{'+ns+'}urlset')
    for url in [site,*[site+rel for rel in manifest.values()]]:
        node=ET.SubElement(urlset,'{'+ns+'}url')
        ET.SubElement(node,'{'+ns+'}loc').text=url
    outputs['sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?>\n'+ET.tostring(urlset,encoding='unicode')+'\n'
    outputs['robots.txt']='User-agent: *\nAllow: /\n\nSitemap: '+site+'sitemap.xml\n'
    outputs['data/seo-pages.js']='/* Generated by tools/update-local-data.py. */\nwindow.PORTFOLIO_SEO_PAGES = '+json.dumps(manifest,ensure_ascii=True,separators=(',',':'))+';\n'
    outputs['data/seo-pilot.json']=json.dumps(cfg,ensure_ascii=False,indent=2)+'\n'
    def md(s):
        return re.sub(r'([\\[\]])',r'\\\1',re.sub(r'\s+',' ',s)).strip()
    agent=['# Steve Dooley, MBA','',
           '> Professional knowledge repository documenting work experience, case studies, technical certifications, presentations and awards in data engineering, AI and cloud technology.','',
           'The linked articles contain the published portfolio content in static HTML. Each post has a permanent, ID-prefixed canonical URL.','',
           '## Overview','',f'- [Portfolio homepage]({site}): Browse the full knowledge repository.']
    if (root/'steve-dooley-web-resume-1220.pdf').is_file():
        agent.append(f'- [Resume (PDF)]({site}steve-dooley-web-resume-1220.pdf): Professional resume.')
    agent.append(f'- [Sitemap]({site}sitemap.xml): Canonical article URLs.')
    cats=defaultdict(list)
    for row in published:cats[str(row.get('e_type',''))[:2]].append(row)
    for key,rows in sorted(cats.items()):
        agent.extend(['',f'## {category(rows[0])[0]}',''])
        for row in sorted(rows,key=sort_key):
            eid=str(row['e_id'])
            agent.append(f'- [{md(value(row["e_title"]))}]({site+manifest[eid]}): {md(descriptions[eid])}')
    outputs['llms.txt']='\n'.join(agent)+'\n'
    return manifest,outputs
