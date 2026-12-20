"""Expected published records from the generated local workbook snapshot."""
import json
from pathlib import Path

def records(root):
    text=(Path(root)/'data/portfolio-local.js').read_text(encoding='utf-8')
    snapshot=json.loads(text.split('window.PORTFOLIO_SNAPSHOT = ',1)[1].strip().removesuffix(';'))
    return [r for r in snapshot['records']
            if str(r.get('e_id','')).strip() not in ('','N/A','999')
            and str(r.get('hide','')).lower()!='yes']

def featured(rows):
    return sum(str(r.get('featured_top','')).lower()=='yes' for r in rows)

def selected(rows, ids):
    return sum(str(r['e_id']) in ids for r in rows)

def tag_count(rows, term):
    return sum(any(term.lower() in str(r.get('tag'+str(i),'')).lower() for i in range(1,6)) for r in rows)
