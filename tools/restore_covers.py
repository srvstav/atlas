"""Reuse verified WebP pairs from a previous private build when a source is offline."""
from pathlib import Path
import hashlib,json,shutil,sys

def restore(target,previous):
    page=target/'index.html'
    html=page.read_text()
    start=html.index('const coverData = ')+len('const coverData = ')
    rows,end=json.JSONDecoder().raw_decode(html[start:])
    for row in rows:
        if row[3].startswith('photos/'):continue
        candidates=sorted((previous/'photos').glob(row[0]+'-320.webp')) or sorted((previous/'photos').glob(row[0]+'-*-320.webp'))
        if not candidates:continue
        small=candidates[0];large=small.with_name(small.name.replace('-320.webp','-640.webp'))
        if not large.is_file():continue
        stem=row[0]+'-'+hashlib.sha256(small.read_bytes()+large.read_bytes()).hexdigest()[:10]
        for width,src in [(320,small),(640,large)]:shutil.copy2(src,target/'photos'/f'{stem}-{width}.webp')
        row[3]=f'photos/{stem}-320.webp'
    page.write_text(html[:start]+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+html[start+end:])
    print(sum(x[3].startswith('photos/') for x in rows),'local covers')
if __name__=='__main__':restore(Path(sys.argv[1]),Path(sys.argv[2]))
