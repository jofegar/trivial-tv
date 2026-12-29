import sys,json,csv,urllib.error,pathlib,urllib.request,urllib.parse,concurrent.futures,collections,time
cache=pathlib.Path('data/audit-cache');out=cache/'articles';out.mkdir(exist_ok=True)
titles={r['item']['value'].split('/')[-1]:r['name']['value'] for f in cache.glob('titles-*.json') for r in json.load(open(f))}
selected={a['id'].rsplit('-',1)[-1] for a in csv.DictReader(open(cache/'preliminary.csv',encoding='utf-8-sig')) if a['referencias']=='Wikidata sin referencia externa enlazada' and a['estado']!='retirada'}
# Include every sports question without a linked source, and other similarly weak claims.
ids=sorted(selected & titles.keys());jobs=[ids[i:i+20] for i in range(0,len(ids),20)]
def fetch(ids):
 ids=[i for i in ids if not (out/(i+'.json')).exists()]
 if not ids:return 0
 u='https://es.wikipedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',prop='extracts',exintro=1,explaintext=1,exlimit=20,titles='|'.join(titles[i] for i in ids),format='json',formatversion=2))
 for n in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'TrivialTV/2.2 quiz audit (github.com/jofegar/trivial-tv)'}),timeout=30) as f:d=json.load(f)
   pages={p['title']:p.get('extract','') for p in d.get('query',{}).get('pages',[])}
   for id in ids:(out/(id+'.json')).write_text(json.dumps({'title':titles[id],'text':pages.get(titles[id],'')},ensure_ascii=False))
   time.sleep(3);print('articles',len(ids),sum(bool(pages.get(titles[i])) for i in ids),flush=True);return len(ids)
  except urllib.error.HTTPError as e:
   if e.code==429:
    print('Límite del servicio: detener consultas y conservar lo comprobado.',flush=True);raise SystemExit(75)
   print(e,flush=True);time.sleep(20*(n+1))
  except Exception as e:print(e,flush=True);time.sleep(20*(n+1))
 return 0
with concurrent.futures.ThreadPoolExecutor(max_workers=1) as ex:print('FIN',sum(ex.map(fetch,jobs)),len(ids),len(selected))
