"""Rebuild the game elevation data from EPSG 3301 GeoTIFFs.
Usage: python tools/elevation.py /path/to/rasters
Requires NumPy, SciPy, pyproj and Pillow. Download the sheets from the
Maa- ja Ruumiamet portal linked in public/credits.txt. Use grid.tif for
the 1 m DTM 63843 and 586541.tif, 586542.tif, 587542.tif for the 1 m DSM.
"""
from pathlib import Path
import sys
src = Path(sys.argv[1])
pub = Path(__file__).resolve().parents[1] / 'public'
import numpy as np, json
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import map_coordinates,gaussian_filter1d
t=Transformer.from_crs(4326,3301,always_xy=True)
tracks=json.load(open(pub/'tracks.json'))
def trans(xy):
 return np.column_stack(t.transform(*(xy/np.array(tracks['scale'])+tracks['origin']).T))
def track(name):return trans(np.reshape(tracks[name],(-1,2)))
im=np.array(Image.open(src/'grid.tif'))
def pix(p):return [6590000-p[:,1]-.5,p[:,0]-540000-.5]
def profile(p,arr=im):return map_coordinates(arr,pix(p),order=1,mode='nearest')
tiles=[Image.open(src/f'{i}542.tif') for i in (587,586)]
dsm=np.concatenate([np.asarray(v)for v in tiles])
def deck(path):
 d=np.gradient(path,axis=0)
 samples=np.stack([path+np.array([d[:,1],-d[:,0]]).T*i for i in np.arange(-11,8.9,.5)],axis=1)
 return map_coordinates(dsm,[6588000-samples[:,:,1]-.5,samples[:,:,0]-542000-.5],order=1,mode='nearest')

from scipy.ndimage import gaussian_filter,median_filter
from scipy.spatial import cKDTree


def blend(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
raw=gaussian_filter(im,5.5)
def heights(key):
 p=track(key);s=np.arange(len(p))-48
 d=np.gradient(p,axis=0)
 bands=np.stack([profile(p+np.array([d[:,1],-d[:,0]]).T*i) for i in (-.8,0,.8)],axis=1)
 land=np.median(bands,axis=1)
 # The direction-sensitive bounds of the viaduct are found by projecting its
 # centre line onto each mapped track. Ignore outliers above rail level.
 ends=cKDTree(p).query(track('line')[[48+1138,48+1641]])[1]
 u,v=sorted(ends)
 j=deck(p[u:v] if key=='line' else p[v-1:u-1:-1])
 if key=='back':j=j[::-1]
 # Middle band across tram tracks, away from parked vehicles.
 measured=median_filter(np.percentile(j[:,8:36],52,axis=1),size=9)
 k=blend(np.minimum(np.arange(v-u),np.arange(v-u)[::-1])/18)
 land[u:v]=measured*k+land[u:v]*(1-k)
 if key=='back':
  # The Tondi loop also spans a lowered road. The DSM follows the
  # running surface here, while the bare-earth raster dips below it.
  tile=np.asarray(Image.open(src/'586541.tif'))
  trackz=np.stack([map_coordinates(tile,[6587000-p[:,1]+d[:,0]*x-.5,p[:,0]+d[:,1]*x-541000-.5],order=1,mode='nearest')for x in [-1,0,1]],axis=1)
  z=median_filter(np.median(trackz,axis=1),size=11)
  w=blend((s-5150)/37)*blend((5310-s)/20)
  land+=w*(z-land)
 rail=gaussian_filter1d(land,7.2)
 ground=rail.copy()
 ground[u+28:v-18]=profile(p[u+28:v-18],raw)
 ground=gaussian_filter1d(ground,4.)
 print(key,'ends',s[u],s[v],'maximum',np.max(rail),'max grade',np.max(np.abs(np.diff(rail))),'at',s[np.argmax(np.abs(np.diff(rail)))])
 print('track vs unsmoothed median p50,p95,peak (m)',np.percentile(np.abs(rail-land),[50,95,100]))
 return rail,ground
a,b=heights('line'),heights('back')
f=np.vstack([np.reshape(tracks[k],(-1,2)) for k in ['line','back']])
fg=np.concatenate([a[1],b[1]])
tree=cKDTree(f)
# 64 m tiles along the right of way with 4 m samples, smoothly join the
# existing 20 m regional DEM. Exclude all empty squares beyond the corridor.
nodes=np.array([[i,j] for i in range(-24,41)for j in range(-44,31)])
nodes=nodes[tree.query(nodes*64+32)[0]<232]
grid=np.indices((16,16))[::-1].reshape(2,-1).T*4
xy=(nodes[:,None,:]*64+grid).reshape(-1,2)
d,idx=tree.query(xy)
h=profile(trans(xy),raw)
# Mitigate cross-track slope/camber without flattening the rest of the street.
h=h+(fg[idx]-h)*blend((10.5-d)/8.)
coarse=json.load(open(pub/'terrain.json'))
old=map_coordinates(np.array(coarse['cm'],float).reshape(coarse['height'],coarse['width'])/100,[(xy[:,1]-coarse['y'])/20,(xy[:,0]-coarse['x'])/20],order=1,mode='nearest')
h=old+blend((180-d)/55)*(h-old)
tiles={f'{i},{j}':v for (i,j),v in zip(nodes,np.rint(h.reshape(-1,256)*1000).astype(int).tolist())}
out=dict(tiles=tiles,forward=np.rint(a[0]*1000).astype(int).tolist(),reverse=np.rint(b[0]*1000).astype(int).tolist())
(pub/'street/relief.json').write_text(json.dumps(out,separators=(',',':')))
for name,s in tracks['stops']:print(name,round(float(a[0][s+48]),2))
print('tiles',len(tiles))
