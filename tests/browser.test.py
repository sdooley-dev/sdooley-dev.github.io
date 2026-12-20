"""Regression checks using real Chromium. Install: pip install playwright; playwright install chromium
Run: python tests/browser.test.py. Optional CHROMIUM_PATH points to a local executable."""
import functools
import os
from pathlib import Path
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect
from records import records, featured, selected, tag_count
ROOT=Path(__file__).resolve().parents[1]
ROWS=records(ROOT)
TOTAL=len(ROWS)
TOTAL_DISPLAY=TOTAL+featured(ROWS)

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def run(browser, url, source, width=1440):
    context=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce')
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    # A preview must not depend on any external embed, analytics or network-hosted asset.
    page.route('**/*',lambda route:route.abort() if route.request.url.startswith('http') and not route.request.url.startswith('http://127.0.0.1:') else route.continue_())
    page.goto(url,wait_until='domcontentloaded')
    expect(page.locator('#results-count')).to_have_text(f'{TOTAL} portfolio items')
    assert page.locator('.portfolio-card').count()==TOTAL_DISPLAY,'Featured duplicates + regular listing'
    assert page.locator('#status').get_attribute('data-source')==source
    expect(page.locator('.organization-logo img')).to_have_count(9)
    page.wait_for_function("Array.from(document.querySelectorAll('.organization-logo img')).every(i=>i.complete && i.naturalWidth>0)")
    # All logo slots use the dedicated assets; white badge backgrounds must not return.
    logos=page.locator('.organization-logo img, .sponsor-logo img')
    assert logos.count() > 9
    assert page.evaluate("""async()=> {
      const images=[...document.querySelectorAll('.organization-logo img, .sponsor-logo img')];
      return images.every(i=>i.getAttribute('src').startsWith('img/logo/dark/'))
        && images.every(i=>getComputedStyle(i.parentElement).backgroundColor==='rgba(0, 0, 0, 0)')
        && (await Promise.all([...new Set(images.map(i=>i.src))].map(src=>new Promise(resolve=>{
          const image=new Image();image.onload=()=>resolve(image.naturalWidth>0);
          image.onerror=()=>resolve(false);image.src=src;
        })))).every(Boolean);
    }"""), 'Dark logo reference, transparency, or image load failed'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),'Unexpected horizontal overflow'
    audit=page.evaluate('''async()=> {
      const result=await Promise.all(Portfolio.records.map(async item=>{
        try {const html=await Portfolio.detail.resolveContent(item);return {id:item.e_id,ok:!!html&&!html.includes('content-warning')}}
        catch(error){return {id:item.e_id,ok:false,error:String(error)}}
      }));
      return result.filter(row=>!row.ok);
    }''')
    assert not audit,audit
    if width<600:
        page.get_by_role('button',name='Menu').click()
        expect(page.locator('#mobile-menu')).to_be_visible()
        page.locator('#mobile-menu').get_by_role('link',name='Endorsements').click()
        expect(page.locator('#detail-dialog')).to_be_visible()
        expect(page.locator('#detail-title')).to_contain_text('Endorsements')
        expect(page.locator('#mobile-menu')).not_to_be_visible()
        page.get_by_role('button',name='Close details').click()
    # Direct modal links, nested includes, previous/next, keyboard close, image lightbox.
    page.goto(url+'#item/64')
    expect(page.locator('#detail-title')).to_have_text('Palantir Experience')
    page.wait_for_function("document.querySelectorAll('#detail-content img').length >= 2")
    expect(page.locator('#detail-content')).to_contain_text('Palantir')
    img=page.locator('#detail-content img').first
    img.scroll_into_view_if_needed()
    img.click()
    expect(page.locator('#image-dialog')).to_be_visible()
    page.get_by_role('button',name='Close expanded image').click()
    expect(page.locator('#image-dialog')).not_to_be_visible()
    page.get_by_role('link',name='Next item').click()
    expect(page.locator('#detail-title')).not_to_have_text('Palantir Experience')
    page.keyboard.press('Escape')
    expect(page.locator('#detail-dialog')).not_to_be_visible()
    page.goto(url+'#Salesforce')
    expect(page.locator('#results-title')).to_contain_text('salesforce')
    filtered=page.locator('#results-count').inner_text()
    assert int(filtered.split()[0])==tag_count(ROWS,'salesforce')
    card=page.locator('.portfolio-card .card-main').first
    card.click()
    expect(page.locator('#detail-dialog')).to_be_visible()
    expect(page.locator('.detail-tags')).to_be_visible()
    page.get_by_role('button',name='Close details').click()
    expect(page.locator('#results-title')).to_contain_text('salesforce')
    page.goto(url+'#item/64')
    expect(page.locator('#detail-title')).to_have_text('Palantir Experience')
    tag=page.locator('.detail-tags .tag').first
    expect(tag).to_be_visible()
    tag.click()
    expect(page.locator('#detail-dialog')).not_to_be_visible()
    assert 'skills & experience' in page.locator('#results-title').inner_text()
    page.goto(url+'?ids=47,46,34#nonexistent')
    expect(page.locator('#results-count')).to_have_text(f"{selected(ROWS,{'47','46','34'})} portfolio items")
    page.goto(url+'#item/999999')
    expect(page.locator('#detail-title')).to_have_text('Item not found')
    page.get_by_role('button',name='Close details').click()
    page.goto(url+'#no-tag-exists')
    expect(page.locator('.empty-state')).to_be_visible()
    assert not errors,errors
    if os.getenv('SCREENSHOT_DIR'):
        page.goto(url)
        expect(page.locator('#results-count')).to_have_text(f'{TOTAL} portfolio items')
        output=Path(os.environ['SCREENSHOT_DIR']);output.mkdir(exist_ok=True)
        page.screenshot(path=str(output/f'home-{source}-{width}.png'))
        page.goto(url+'#item/64')
        page.wait_for_function("document.querySelectorAll('#detail-content img').length >= 2")
        page.screenshot(path=str(output/f'detail-{source}-{width}.png'))
    context.close()
    print(f'PASS: {source}, {width}px — list, filtering, routes, image expansion, navigation, asset loading')

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(QuietHandler,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            opts={'args':['--no-sandbox']}
            if os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
            browser=p.chromium.launch(**opts)
            file_url=(ROOT/'cards-display.html').as_uri()
            http_url=f'http://127.0.0.1:{server.server_port}/cards-display.html'
            run(browser,file_url,'snapshot')
            run(browser,http_url,'workbook')
            run(browser,file_url,'snapshot',390)
            browser.close()
    finally:server.shutdown()
if __name__=='__main__':main()
