"""Validate pilot SEO pages with and without JavaScript, plus live navigation."""
import functools, json, os, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright, expect
from records import records
ROOT=Path(__file__).resolve().parents[1]
CFG=json.loads((ROOT/'data/seo-pilot.json').read_text())
MANIFEST={eid:'posts/'+file for eid,file in CFG['posts'].items()}
ROWS={str(row['e_id']):row for row in records(ROOT)}
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def href(eid):
    return '../'+MANIFEST.get(eid,'index.html#item/'+eid)

def main():
    assert set(MANIFEST)==set(ROWS)
    assert len(set(MANIFEST.values()))==len(ROWS)
    llms=(ROOT/'llms.txt').read_text()
    assert llms.startswith('# Steve Dooley, MBA\n')
    assert all(CFG['site_url']+rel in llms for rel in MANIFEST.values())
    assert CFG['site_url']+'steve-dooley-web-resume-1220.pdf' in llms
    ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
    locations=[node.text for node in ET.parse(ROOT/'sitemap.xml').findall('s:url/s:loc',ns)]
    assert locations==[CFG['site_url'],*[CFG['site_url']+rel for rel in MANIFEST.values()]]
    assert CFG['site_url']+'sitemap.xml' in (ROOT/'robots.txt').read_text()
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(QuietHandler,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            opts={'args':['--no-sandbox']}
            if os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
            browser=p.chromium.launch(**opts)
            base=f'http://127.0.0.1:{server.server_port}/'
            for prefix in [(ROOT.as_uri()+'/'),base]:
                context=browser.new_context(viewport={'width':1440,'height':920},java_script_enabled=False)
                page=context.new_page()
                page.route('**/*',lambda r:r.abort() if r.request.url.startswith('http') and not r.request.url.startswith(base) else r.continue_())
                page.goto(prefix+'index.html')
                expect(page.locator('link[rel=canonical]')).to_have_attribute('href',CFG['site_url'])
                for eid,rel in MANIFEST.items():
                    assert page.locator(f'#docs-navigation a[href="{rel}"]').count()>=1
                for eid,rel in MANIFEST.items():
                    # Every page is tested over file://; representative complex pages also over HTTP.
                    if prefix==base and eid not in {'1','7','8','34','50','62','64','72','77','83','86'}: continue
                    response=page.goto(prefix+rel,wait_until='domcontentloaded')
                    if response: assert response.ok
                    row=ROWS[eid]
                    expect(page.locator('#article-title')).to_have_text(row['e_title'].strip())
                    body=page.locator('#article-content')
                    assert body.inner_text().strip() or body.locator('img,video,iframe').count()
                    assert '[inc]' not in body.inner_text()
                    if eid in {'1','7','8'}: expect(body).to_have_text(row['e_desc'].strip())
                    if row['e_date'][:4].isdigit(): expect(page.locator('.docs-meta')).not_to_contain_text(row['e_date'][:4])
                    assert page.title().startswith(row['e_title'].strip())
                    assert len(page.locator('meta[name=description]').get_attribute('content'))>10
                    assert '{{' not in page.title()
                    for resume in page.locator('a[href$="steve-dooley-web-resume-1220.pdf"]').all():
                        assert resume.get_attribute('href')=='../steve-dooley-web-resume-1220.pdf' and resume.get_attribute('target') is None
                    expect(page.locator('link[rel=canonical]')).to_have_attribute('href',CFG['site_url']+rel)
                    assert page.locator('.docs-nav-link').count()>=len(ROWS)
                    for link in page.locator('.docs-article-nav a').all():
                        actual=link.get_attribute('href')
                        related=next(r for r in ROWS if href(r)==actual)
                        assert ROWS[related]['e_type'][:2]==row['e_type'][:2]
                    assert page.locator('html').evaluate('(e)=>e.scrollWidth<=innerWidth')
                context.close()
            context=browser.new_context(viewport={'width':1440,'height':920},reduced_motion='reduce')
            page=context.new_page();errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.route('**/*',lambda r:r.abort() if r.request.url.startswith('http') and not r.request.url.startswith(base) else r.continue_())
            page.goto(base+'index.html')
            expect(page.locator('#status')).to_have_attribute('data-source','workbook')
            # Compare the resolved legacy reader with the static article bodies, including
            # nested includes, links and images; the only difference is local path depth.
            for eid,rel in MANIFEST.items():
                expected_body=page.evaluate(r"""async eid=>{const item=Portfolio.records.find(r=>String(r.e_id)===eid);
                    const fragment=Portfolio.detail.prepareMarkup(await Portfolio.detail.resolveContent(item));
                    return {text:fragment.textContent.replace(/\s+/g,' ').trim(),
                    images:[...fragment.querySelectorAll('img')].map(i=>i.getAttribute('src')),
                    links:[...fragment.querySelectorAll('a')].map(a=>a.textContent.trim())}}""",eid)
                static_body=page.evaluate(r"""html=>{const fragment=new DOMParser().parseFromString(html,'text/html').querySelector('#article-content');
                    return {text:fragment.textContent.replace(/\s+/g,' ').trim(),
                    images:[...fragment.querySelectorAll('img')].map(i=>i.getAttribute('src').replace(/^\.\.\//,'')),
                    links:[...fragment.querySelectorAll('a')].map(a=>a.textContent.trim())}}""",(ROOT/rel).read_text(encoding='utf-8'))
                assert static_body==expected_body,f'Article body mismatch: {eid}'
            menu=page.locator('.docs-group[data-group=presentations]')
            if menu.get_attribute('open') is None:menu.locator('summary').click()
            page.locator(f'.docs-nav-link[href="{MANIFEST["1"]}"]').click()
            expect(page.locator('#article-title')).to_have_text(ROWS['1']['e_title'].strip())
            assert page.url.endswith(MANIFEST['1'])
            page.locator('#docs-search').fill('bedrock')
            assert page.locator('.docs-nav-link:visible').count()<len(ROWS)
            page.locator(f'.docs-nav-link[href="{href("8")}"]').click()
            expect(page.locator('#article-title')).to_have_text(ROWS['8']['e_title'].strip())
            if os.getenv('SCREENSHOT_DIR'):
                out=Path(os.environ['SCREENSHOT_DIR']);out.mkdir(exist_ok=True)
                page.screenshot(path=str(out/'seo-desktop.png'))
            page.locator('.detail-tags').get_by_role('link',name='aws',exact=True).click()
            expect(page.locator('#docs-matches')).to_be_visible()
            assert page.url.endswith('#aws')
            # Old hash URLs remain directly usable.
            for eid in ('1','7','8'):
                page.goto(base+'index.html#item/'+eid)
                expect(page.locator('#article-title')).to_have_text(ROWS[eid]['e_title'].strip())
                expect(page.locator('#article-content')).to_have_text(ROWS[eid]['e_desc'].strip())
            page.set_viewport_size({'width':390,'height':844})
            page.goto(base+MANIFEST['7'])
            expect(page.locator('#article-title')).to_have_text(ROWS['7']['e_title'].strip())
            page.locator('#docs-menu-toggle').click()
            expect(page.locator('#docs-sidebar')).to_be_visible()
            page.locator('#docs-search').fill('bedrock')
            page.locator(f'.docs-nav-link[href="{href("8")}"]').click()
            expect(page.locator('#article-title')).to_have_text(ROWS['8']['e_title'].strip())
            assert page.locator('html').evaluate('(e)=>e.scrollWidth<=innerWidth')
            if os.getenv('SCREENSHOT_DIR'):page.screenshot(path=str(out/'seo-mobile.png'))
            assert not errors,errors
            browser.close()
    finally:server.shutdown()
    print(f'PASS: {len(MANIFEST)} crawlable pages, sitemap, static content with JS disabled, legacy URLs, tags, sidebar, category navigation and mobile')
if __name__=='__main__':main()
