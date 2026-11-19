"""Remove render-blocking requests from the prebuilt, private static gallery."""
import hashlib
import json
from pathlib import Path

def finish(folder, rows, covers):
    folder=Path(folder)
    payload=[]
    for row, cover in zip(rows,covers):
        if cover.startswith('photos/'):
            path=folder/cover
            small=path.read_bytes()
            large=path.with_name(path.name.replace('-320.webp','-640.webp'))
            version=hashlib.sha256(small+large.read_bytes()).hexdigest()[:10]
            stem=path.name.removesuffix('-320.webp')+'-'+version
            path.rename(path.with_name(stem+'-320.webp'))
            large.rename(large.with_name(stem+'-640.webp'))
            cover='photos/'+stem+'-320.webp'
        payload.append([row['id'],row['name'],row['group'],cover])
    root=Path(__file__).resolve().parents[1]
    js=(root/'earth.js').read_text().replace('/*COVERS*/[]',json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'))
    css=(folder/'earth.css').read_text()
    html=(folder/'index.html').read_text().replace('<link rel="stylesheet" href="earth.css">','<style>'+css+'</style>').replace('<script defer src="earth.js"></script>','')
    html=html.replace('</body>','<script>'+js+'</script></body>')
    (folder/'index.html').write_text(html)
    (folder/'earth.css').unlink()
    (folder/'earth.js').unlink()
