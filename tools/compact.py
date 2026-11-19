"""Prepare the first-screen contact prints and render the current gallery shell."""
import json, sys
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
site=Path(sys.argv[1]);page=site/'index.html'
text=page.read_text().split('const coverData = ',1)[1]
rows,_=json.JSONDecoder().raw_decode(text)
for _,_,_,src in rows:
    small=site/src
    with Image.open(small) as im:
        im.thumbnail((208,208))
        im.save(str(small).replace('-320.webp','-208.webp'),'WEBP',quality=73,method=5)
script='const compactCovers=true;\n'+(root/'earth.js').read_text().replace('/*COVERS*/[]',json.dumps(rows,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'))
html=(root/'index.html').read_text().replace('<link rel="stylesheet" href="earth.css">','<style>'+(root/'earth.css').read_text()+'</style>').replace('<script defer src="earth.js"></script>','')
page.write_text(html.replace('</body>','<script>'+script+'</script></body>'))
