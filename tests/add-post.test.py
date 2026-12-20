"""Exercise the documented workflow without changing the live workbook.
Run: python tests/add-post.test.py
"""
import os, json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect
from records import records
ROOT=Path(__file__).resolve().parents[1]

def main():
    rows=records(ROOT)
    with tempfile.TemporaryDirectory(prefix='portfolio-post-test-') as tmp:
        folder=Path(tmp)/'site'
        shutil.copytree(ROOT,folder,ignore=shutil.ignore_patterns('__pycache__'))
        workbook=folder/'data/040625-skills.xlsx'
        wb=load_workbook(workbook)
        sheet=wb.worksheets[0]
        headers=[c.value for c in sheet[1]]
        examples={str(c.value) for c in sheet['A'][1:] if c.value is not None}
        eid=max(int(r['e_id']) for r in rows)+1
        while str(eid) in examples or eid==999:
            eid+=1
        new={'e_id':eid, 'e_title':'Temporary workflow verification post',
             'e_type':'07 Case Study','e_desc':'[inc]','e_date':'2026-12-19',
             'tag1':'workflow verification','tag2':'artificial intelligence','e_sponsoring':'Booz Allen'}
        sheet.append([new.get(header) for header in headers])
        wb.save(workbook)
        wb.close()
        marker='This temporary test article verifies the complete new-post workflow.'
        (folder/'content/items'/f'{eid}.html').write_text(f'<p>{marker}</p>',encoding='utf-8')
        subprocess.run([sys.executable,str(folder/'tools/update-local-data.py')],cwd=folder,check=True,capture_output=True,text=True)
        assert len(records(folder))==len(rows)+1
        with sync_playwright() as p:
            opts={'args':['--no-sandbox']}
            if os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
            browser=p.chromium.launch(**opts)
            page=browser.new_page(viewport={'width':1440,'height':920},reduced_motion='reduce')
            page.goto((folder/'content.html').as_uri())
            expect(page.locator('.contents-table tbody tr')).to_have_count(len(rows)+1)
            registry=json.loads((folder/'data/seo-pilot.json').read_text())['posts']
            path='posts/'+registry[str(eid)]
            assert (folder/path).is_file()
            assert path in (folder/'sitemap.xml').read_text() and path in (folder/'llms.txt').read_text()
            post=page.locator(f'.post-title[href="{path}"]')
            expect(post).to_have_text(new['e_title'])
            post.click()
            expect(page.locator('#article-title')).to_have_text(new['e_title'])
            expect(page.locator('#article-content')).to_contain_text(marker)
            expect(page.locator('.docs-nav-link[data-item-id="'+str(eid)+'"][aria-current="page"]')).to_be_visible()
            page.locator('.detail-tags').get_by_role('link',name='workflow verification').click()
            expect(page.locator('.docs-result-note')).to_have_text('1 portfolio item')
            expect(page.locator('.docs-result-group a')).to_contain_text(new['e_title'])
            browser.close()
        print(f'PASS: temporary post {eid} appears in content.html, sidebar, inline reader and tag results; actual workbook unchanged')
if __name__=='__main__':main()
