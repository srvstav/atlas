"""Build a portable static gallery with cropped, size-limited thumbnail files."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import argparse
import json
import shutil
from PIL import Image, ImageChops, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '_site'

def trim_frame(image):
    # Accept only nearly uniform neutral white edge strips. Keep irregular skies and snow.
    probe = image.copy()
    probe.thumbnail((512, 512))
    w,h = probe.size
    def depth(length, cross, pixel):
        for d in range(max(1,int(length*.22))):
            line=[pixel(d,k) for k in range(2,cross-2)]
            if not line or sum(min(v)>=244 and max(v)-min(v)<9 for v in line)<len(line)*.99:
                return d
        return 0
    px=probe.load()
    left=depth(w,h,lambda d,k:px[d,k]);right=depth(w,h,lambda d,k:px[w-1-d,k])
    top=depth(h,w,lambda d,k:px[k,d]);bottom=depth(h,w,lambda d,k:px[k,h-1-d])
    # A matching pair of margins distinguishes a print border from a white sky.
    if min(left,right)<2:left=right=0
    if min(top,bottom)<2:top=bottom=0
    return image.crop((round(left*image.width/w),round(top*image.height/h),image.width-round(right*image.width/w),image.height-round(bottom*image.height/h)))

def cover(row):
    target=OUT/'photos'/row['id']
    for photo in row['photos']:
        try:
            req=Request(photo['img'],headers={'User-Agent':'EarthPhotoGallery/1.0','Accept':'image/*'})
            with urlopen(req,timeout=15) as response:
                data=response.read(18_000_001)
            if len(data)>18_000_000:continue
            with Image.open(BytesIO(data)) as original:
                original.draft('RGB',(1600,1600))
                im=trim_frame(ImageOps.exif_transpose(original).convert('RGB'))
                for width in (320,640):
                    tile=ImageOps.fit(im,(width,width*4//5),method=Image.Resampling.LANCZOS)
                    tile.save(str(target)+f'-{width}.webp','WEBP',quality=80,method=4)
            return 'photos/'+row['id']+'-320.webp'
        except (ValueError,OSError,Image.DecompressionBombError):
            continue
    return row['photos'][0]['img']

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--linked',action='store_true');opts=ap.parse_args()
    rows=json.loads((ROOT/'places.json').read_text())
    OUT.mkdir(exist_ok=True);(OUT/'photos').mkdir(exist_ok=True)
    for filename in ('earth.css','index.html','places.json'):shutil.copy2(ROOT/filename,OUT/filename)
    shutil.copytree(ROOT/'assets',OUT/'assets',dirs_exist_ok=True)
    if opts.linked: covers=[r['photos'][0]['img'] for r in rows]
    else:
        with ThreadPoolExecutor(max_workers=10) as pool:covers=list(pool.map(cover,rows))
    payload=[[r['id'],r['name'],r['group'],url] for r,url in zip(rows,covers)]
    js=(ROOT/'earth.js').read_text().replace('/*COVERS*/[]',json.dumps(payload,ensure_ascii=False,separators=(',',':')))
    (OUT/'earth.js').write_text(js)
    if not opts.linked:
        from finish import finish
        finish(OUT,rows,covers)
    print(f'{len(rows)} places, {sum(u.startswith("photos/") for u in covers)} locally optimized covers.')
if __name__=='__main__':main()
