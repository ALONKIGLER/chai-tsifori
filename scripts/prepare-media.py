from PIL import Image,ImageFilter
from pathlib import Path
import hashlib,json
out=Path('public/media');out.mkdir(exist_ok=True)
# Crop only screenshot UI, black bars and collage frames. Vehicle proportions remain unchanged.
shots=[('accessible-entry',2,(0,507,1206,2115),[(360,1685,414,1790)]),('accessible-rear',1,(0,507,1206,2115),[(846,1364,1008,1461)]),('accessible-interior',3,(20,728,1186,1306),[]),('accessible-coast',4,(0,1095,1206,1774),[(182,1620,260,1666)])]
manifest=[]
for name,n,box,plates in shots:
 src=Path(f'media-source/accessible-minibus-{n}.jpeg');im=Image.open(src).convert('RGB')
 print(src.name,'metadata',list(Image.open(src).getexif().keys()))
 for rect in plates:
  region=im.crop(rect).filter(ImageFilter.GaussianBlur(14));im.paste(region,rect)
 im=im.crop(box)
 for width in [480,800,im.width]:
  resized=im.resize((width,round(im.height*width/im.width)),Image.Resampling.LANCZOS)
  target=out/f'{name}-{width}.webp';resized.save(target,'WEBP',quality=81,method=6)
  manifest.append({'file':str(target),'width':resized.width,'height':resized.height,'bytes':target.stat().st_size})
Path('.qa/media-manifest.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps(manifest,indent=2))
