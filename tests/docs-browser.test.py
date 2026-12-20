"""End-to-end checks for the documentation homepage. 
Run: python tests/docs-browser.test.py
Optional CHROMIUM_PATH and SCREENSHOT_DIR.
"""
import functools, os, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect
from records import records, featured, selected, tag_count
ROOT=Path(__file__).resolve().parents[1]
ROWS=records(ROOT)
TOTAL=len(ROWS)
TOTAL_DISPLAY=TOTAL+featured(ROWS)
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def run(browser,url,source,width=1440):
    context=browser.new_context(viewport={'width':width,'height':920},reduced_motion='no-preference')
    page=context.new_page(); errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.abort() if r.request.url.startswith('http') and not r.request.url.startswith('http://127.0.0.1:') else r.continue_())
    page.goto(url)
    expect(page.locator('#status')).to_have_attribute('data-source',source)
    expect(page.locator('#docs-home')).to_be_visible()
    expect(page.locator('.portfolio-card')).to_have_count(0)
    expect(page.locator('.docs-card-link')).to_have_count(0)
    expect(page.locator('#footer-container').get_by_role('link',name='Chatbot')).to_have_count(0)
    if width<=900:
        page.get_by_role('button',name='Menu').click()
        nav=page.locator('#mobile-menu')
    else:
        nav=page.locator('.desktop-nav')
    nav.locator('.contact-dropdown summary').click()
    expect(nav.locator('.contact-dropdown p')).to_contain_text('best way to contact me')
    contact=nav.get_by_role('link',name='Connect on LinkedIn')
    expect(contact).to_have_attribute('href','https://www.linkedin.com/in/stevedooley/')
    expect(contact).to_have_attribute('target','_blank')
    expect(contact).to_have_attribute('rel','noopener noreferrer')
    page.keyboard.press('Escape')
    resume=nav.locator('a[href$="steve-dooley-web-resume-1220.pdf"]')
    assert resume.count()==1
    assert resume.get_attribute('target') is None
    expect(resume).to_have_text('Resume in pdf')
    footer_resume=page.locator('#footer-container').get_by_role('link',name='Resume in pdf')
    expect(footer_resume).to_have_attribute('href','steve-dooley-web-resume-1220.pdf')
    assert footer_resume.get_attribute('target') is None
    page.goto(url+'#item/50')
    expect(page.locator('#article-title')).to_have_text('Professional Overview')
    expect(page.locator('.profile-facts tbody tr')).to_have_count(10)
    expect(page.locator('.profile-facts caption')).to_have_text('Steve Dooley, MBA')
    expect(page.locator('.profile-facts thead')).to_have_count(0)
    expect(page.locator('.profile-facts')).to_contain_text('Associate')
    expect(page.locator('.profile-facts')).not_to_contain_text('Senior Consultant')
    expect(page.locator('.profile-facts')).not_to_contain_text('###-###-###')
    for name,eid in [('Awards','77'),('Certifications','71'),('Tech Skills','70')]:
        shortcut=page.locator('.profile-quick-links').get_by_role('link',name=name)
        expect(shortcut).to_have_attribute('href','index.html#item/'+eid)
        assert shortcut.get_attribute('target') is None
    expect(page.locator('.brand')).to_contain_text('Steve Dooley, MBA')
    expect(page.locator('.profile-facts')).to_contain_text('DoD Secret (Active)')
    expect(page.locator('#article-content img[src$="50.png"]')).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if os.getenv('SCREENSHOT_DIR'):
        out=Path(os.environ['SCREENSHOT_DIR']);out.mkdir(exist_ok=True)
        page.screenshot(path=str(out/f'overview-{source}-{width}.png'))
    page.goto(url+'#item/83')
    expect(page.locator('#article-title')).to_contain_text('Claude Code')
    expect(page.locator('.docs-meta')).not_to_contain_text('2026')
    page.goto(url+'#item/34')
    expect(page.locator('#article-content img[src$="dark/34.svg"]')).to_be_visible()
    badge=page.locator('#article-content img[src$="dark/34.svg"]')
    page.wait_for_function("document.querySelector('#article-content img[src$=\"dark/34.svg\"]').naturalWidth>0")
    assert badge.evaluate("(e)=>getComputedStyle(e).backgroundColor")=='rgba(0, 0, 0, 0)'
    if os.getenv('SCREENSHOT_DIR'):
        page.screenshot(path=str(out/f'badge-{source}-{width}.png'))
    badge.click()
    expect(page.locator('#image-dialog')).to_be_visible()
    expect(page.locator('#expanded-image')).to_have_attribute('src',badge.evaluate('(e)=>e.src'))
    page.get_by_role('button',name='Close expanded image').click()
    page.goto(url)
    expect(page.locator('#docs-home')).to_be_visible()
    assert page.locator('.docs-nav-link').count()==TOTAL_DISPLAY
    assert page.locator('.logo-set:not([aria-hidden]) img').count()==11
    logos=page.locator('.logo-set:not([aria-hidden]) img').evaluate_all('(items)=>items.map(x=>x.alt)')
    gap=abs(logos.index('ServiceNow')-logos.index('Moveworks'))
    assert 1<gap<len(logos)-1
    page.wait_for_function("Array.from(document.querySelectorAll('.logo-track img')).every(i=>i.complete&&i.naturalWidth>0)")
    assert page.evaluate("getComputedStyle(document.querySelector('.logo-track')).animationName")=='docs-logo-scroll'
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator('#logo-pause').click()
    expect(page.locator('#logo-pause')).to_have_attribute('aria-pressed','true')
    assert page.evaluate("getComputedStyle(document.querySelector('.logo-track')).animationPlayState")=='paused'
    page.locator('#logo-pause').click()
    expect(page.locator('#logo-pause')).to_have_attribute('aria-pressed','false')
    page.mouse.move(5,5)
    if os.getenv('SCREENSHOT_DIR'):
        out=Path(os.environ['SCREENSHOT_DIR']);out.mkdir(exist_ok=True)
        page.screenshot(path=str(out/f'docs-home-{source}-{width}.png'))
    if width<901:
        page.locator('#docs-menu-toggle').click()
        expect(page.locator('#docs-sidebar')).to_be_visible()
    page.locator('#docs-search').fill('palantir')
    assert page.locator('.docs-nav-link').count()<TOTAL_DISPLAY
    page.locator('.docs-nav-link[data-item-id="64"]').first.click()
    expect(page.locator('#article-title')).to_have_text('Palantir Experience')
    expect(page.locator('#docs-home')).not_to_be_visible()
    expect(page.locator('#article-content')).to_contain_text('Palantir')
    assert page.locator('.portfolio-card').count()==0
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if width<901:
        expect(page.locator('#docs-sidebar')).not_to_be_visible()
    if os.getenv('SCREENSHOT_DIR'):
        page.wait_for_function("document.querySelectorAll('#article-content img').length>=2")
        page.screenshot(path=str(out/f'docs-article-{source}-{width}.png'))
    page.locator('#article-content img').first.scroll_into_view_if_needed()
    page.locator('#article-content img').first.click()
    expect(page.locator('#image-dialog')).to_be_visible()
    page.get_by_role('button',name='Close expanded image').click()
    expect(page.locator('#image-dialog')).not_to_be_visible()
    page.locator('.docs-article-nav a[rel=next]').click()
    expect(page.locator('#article-title')).not_to_have_text('Palantir Experience')
    page.goto(url+'#Salesforce')
    expect(page.locator('#docs-matches h1')).to_contain_text('Salesforce',ignore_case=True)
    assert page.locator('.docs-result-group a').count()>0
    assert page.locator('.docs-result-group a').count()==tag_count(ROWS,'salesforce')
    page.locator('.docs-result-group a').first.click()
    expect(page.locator('#docs-article')).to_be_visible()
    assert '/Salesforce' in page.url
    page.goto(url+'#item/64')
    expect(page.locator('#article-title')).to_have_text('Palantir Experience')
    page.locator('.detail-tags .tag').first.click()
    expect(page.locator('#docs-matches')).to_be_visible()
    page.goto(url+'?ids=47,46,34#nonexistent')
    expect(page.locator('.docs-result-note')).to_have_text(f"{selected(ROWS,{'47','46','34'})} portfolio items")
    page.goto(url+'#item/999999')
    expect(page.locator('#docs-article h1')).to_have_text('Item not found')
    page.goto(url+'#no-tag-exists')
    expect(page.locator('#docs-matches')).to_contain_text('No matching topics')
    assert not errors,errors
    context.close()
    print(f'PASS: documentation {source}, {width}px — sidebar, search, inline reading, logo marquee, deep links, tags, IDs, image expansion')
def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(QuietHandler,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            opts={'args':['--no-sandbox']}
            if os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
            browser=p.chromium.launch(**opts)
            run(browser,(ROOT/'index.html').as_uri(),'snapshot')
            run(browser,f'http://127.0.0.1:{server.server_port}/index.html','workbook')
            run(browser,(ROOT/'index.html').as_uri(),'snapshot',390)
            reduced=browser.new_page(viewport={'width':900,'height':900},reduced_motion='reduce')
            reduced.goto((ROOT/'index.html').as_uri())
            expect(reduced.locator('#docs-home')).to_be_visible()
            assert reduced.evaluate("getComputedStyle(document.querySelector('.logo-track')).animationName")=='none'
            expect(reduced.locator('#logo-pause')).not_to_be_visible()
            print('PASS: reduced motion renders static, scrollable logos')
            browser.close()
    finally:server.shutdown()
if __name__=='__main__':main()
