"""Check the generated reference with JavaScript disabled, and every workbook row.
Run: python tests/contents.test.py
"""
import os, json
from pathlib import Path
from collections import Counter
from playwright.sync_api import sync_playwright
from records import records

ROOT=Path(__file__).resolve().parents[1]
ROWS=sorted(records(ROOT),key=lambda row:int(row['e_id']))
SEO={eid:'posts/'+file for eid,file in json.loads((ROOT/'data/seo-pilot.json').read_text())['posts'].items()}
def meaningful(value):
    return value is not None and str(value).strip()!='' and str(value)!='N/A'
def main():
    with sync_playwright() as p:
        options={'args':['--no-sandbox']}
        if os.getenv('CHROMIUM_PATH'): options['executable_path']=os.environ['CHROMIUM_PATH']
        browser=p.chromium.launch(**options)
        page=browser.new_page(viewport={'width':1440,'height':960},java_script_enabled=False)
        page.goto((ROOT/'content.html').as_uri())
        assert page.locator('meta[name=robots]').get_attribute('content')=='noindex, follow'
        actual=page.locator('.contents-table tbody tr').all()
        assert len(actual)==len(ROWS)
        for cell,row in zip(actual,ROWS):
            cols=cell.locator('td')
            assert cols.nth(0).inner_text()==row['e_id']
            assert cols.nth(1).inner_text()==row['e_title'].strip()
            assert cols.nth(1).locator('a').get_attribute('href')==SEO.get(row['e_id'],'index.html#item/'+row['e_id'])
            assert cols.nth(2).inner_text()==(row['e_type'].strip() if meaningful(row.get('e_type')) else '—')
            assert cols.nth(3).locator('a').all_text_contents()==[row[f'tag{i}'].strip() for i in range(1,6) if meaningful(row.get(f'tag{i}'))]
            assert cols.nth(4).inner_text()==(row['e_sponsoring'].strip() if meaningful(row.get('e_sponsoring')) else '—')
        expected_tags=Counter()
        for row in ROWS:
            expected_tags.update({row[f'tag{i}'].strip().casefold() for i in range(1,6) if meaningful(row.get(f'tag{i}'))})
        actual_tags=[(li.locator('.tag').inner_text().casefold(),int(li.locator('.tag-count').inner_text())) for li in page.locator('.tag-frequency li').all()]
        assert actual_tags==sorted(expected_tags.items())
        assert dict(actual_tags)['awards']==9
        if os.getenv('SCREENSHOT_DIR'):
            out=Path(os.environ['SCREENSHOT_DIR']);out.mkdir(exist_ok=True)
            page.screenshot(path=str(out/'content-desktop.png'))
            page.locator('.contents-tags').scroll_into_view_if_needed()
            page.screenshot(path=str(out/'content-tags.png'))
        # Follow an actual HTML anchor to the existing article deep link.
        page.locator('.post-title').first.click()
        assert page.url.endswith(SEO.get(ROWS[0]['e_id'],'#item/'+ROWS[0]['e_id']))
        page.set_viewport_size({'width':390,'height':844})
        page.goto((ROOT/'content.html').as_uri())
        assert page.locator('.contents-table-wrap').is_visible()
        # The wide table scrolls inside its own container, not the whole viewport.
        assert page.locator('.contents-table-wrap').evaluate('(e)=>e.scrollWidth>e.clientWidth')
        assert page.locator('html').evaluate('(e)=>e.scrollWidth<=window.innerWidth')
        if os.getenv('SCREENSHOT_DIR'):
            page.screenshot(path=str(out/'contents-mobile.png'))
        browser.close()
    print(f'PASS: all {len(ROWS)} static reference rows match workbook metadata, ID order, links and mobile overflow')
if __name__=='__main__':main()
