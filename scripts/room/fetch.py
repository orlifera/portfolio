import json,sys,os,hashlib,urllib.request,concurrent.futures as cf
UA={'User-Agent':'asset-fetch/1.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=120).read()
jobs=[]
for a in "vintage_suitcase Lantern_01 modern_wooden_cabinet decorative_book_set_01 potted_plant_01 potted_plant_02 potted_plant_04 mid_century_lounge_chair ceramic_vase_02 wicker_basket_01".split():
    f=json.loads(get(f'https://api.polyhaven.com/files/{a}'))['blend']['2k']['blend']
    jobs.append((f['url'],f'assets/{a}/{a}.blend',f['md5']))
    for p,i in f.get('include',{}).items():
        assert '..' not in p and not p.startswith('/')
        jobs.append((i['url'],f'assets/{a}/{p}',i['md5']))
for t,r in {'oak_veneer_01':'2k','white_plaster_02':'2k','herringbone_parquet':'4k','painted_plaster_wall':'4k','beige_wall_001':'2k','wood_table_001':'2k','rosewood_veneer1':'2k','terrazzo_tiles':'2k','wood_peeling_paint_weathered':'2k','quatrefoil_jacquard_fabric':'2k'}.items():
    f=json.loads(get(f'https://api.polyhaven.com/files/{t}'))
    for k in ('Diffuse','Rough','nor_gl','AO'):
        if k in f and r in f[k]:
            x=f[k][r].get('jpg') or f[k][r]['png']; jobs.append((x['url'],f'tex/{t}/{k}.'+x['url'].rsplit('.',1)[1],x['md5']))
for h in ('kloofendal_48d_partly_cloudy_puresky',):
    x=json.loads(get(f'https://api.polyhaven.com/files/{h}'))['hdri']['2k']['hdr']; jobs.append((x['url'],f'hdri/{h}.hdr',x['md5']))
def dl(j):
    u,p,m=j; os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): open(p,'wb').write(get(u))
    ok=hashlib.md5(open(p,'rb').read()).hexdigest()==m
    return None if ok else p
with cf.ThreadPoolExecutor(8) as e: print('bad',[r for r in e.map(dl,jobs) if r],'files',len(jobs))
