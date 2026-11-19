"""Package the fast cover index and Worker for the owner-authenticated Sites origin."""
from pathlib import Path
import base64,hashlib,json,sys
root=Path(__file__).resolve().parents[1]; site=root/'_site'
rows=json.loads((root/'places.json').read_text())
covers={r['id']:r['photos'][0]['img'] for r in rows}
assets={}
def register(name,data,kind):
    if isinstance(data,str):data=data.encode()
    digest=hashlib.sha256(data).hexdigest()[:16]
    url='/'+digest+'/'+name
    assets[url]=[kind,base64.b64encode(data).decode()]
    return url
font=register('kalam.woff',(site/'assets/kalam.woff').read_bytes(),'font/woff')
metadata=register('places.json',(site/'places.json').read_bytes(),'application/json')
css=register('earth.css',(site/'earth.css').read_text().replace('assets/kalam.woff',font),'text/css')
version=hashlib.sha256(json.dumps(covers,sort_keys=True).encode()).hexdigest()[:12]
payload=[[r['id'],r['name'],r['group']] for r in rows]
js=(root/'earth.js').read_text().replace('/*COVERS*/[]',json.dumps(payload,ensure_ascii=False,separators=(',',':'))).replace("'places.json'",repr(metadata)).replace('const collection = shuffle(coverData);',f"for(const c of coverData)c[3]='/thumb/{version}/'+c[0];\nconst collection = shuffle(coverData);")
js=register('earth.js',js,'text/javascript')
html=(site/'index.html').read_text().replace('assets/kalam.woff',font).replace('earth.css',css).replace('earth.js',js)
assets['/']=['text/html;charset=utf-8',base64.b64encode(html.encode()).decode()]
template=(root/'tools/worker-template.js').read_text()
out=Path(sys.argv[1]);out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(template.replace('/*assets*/{}',json.dumps(assets)).replace('/*covers*/{}',json.dumps(covers)).replace("'COVER_VERSION'",repr(version)))
