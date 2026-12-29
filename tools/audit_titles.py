import sys
import pathlib,urllib.request,urllib.parse,json,concurrent.futures,time
bank=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'data/questions.json'));ids=sorted({q['src'] for qs in bank.values() for q in qs}|{r['val']['value'].split('/')[-1] for f in pathlib.Path('data/audit-cache').glob('*.json') if not f.name.startswith(('meta-','titles-')) for r in json.load(open(f)) if r['val']['value'].startswith('http://www.wikidata.org/entity/Q')})
cache=pathlib.Path('data/audit-cache')
jobs=[(i//350,ids[i:i+350]) for i in range(0,len(ids),350)]
def fetch(job):
 n,ids=job;p=cache/f'titles-{n}.json'
 if p.exists():return True
 q=f'''SELECT DISTINCT ?item ?article ?name WHERE {{ VALUES ?item {{ {' '.join('wd:'+x for x in ids)} }} ?article schema:about ?item; schema:isPartOf <https://es.wikipedia.org/>; schema:name ?name. }}'''
 url='https://query.wikidata.org/sparql?'+urllib.parse.urlencode(dict(query=q,format='json'))
 for i in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'Accept':'application/sparql-results+json','User-Agent':'TrivialTV/2.2 quiz audit (github.com/jofegar/trivial-tv)'}),timeout=70) as r:rows=json.load(r)['results']['bindings']
   p.write_text(json.dumps(rows,ensure_ascii=False));print(n,len(ids),len(rows),flush=True);return True
  except Exception as e: print(n,e,flush=True);time.sleep(3*(i+1))
 return False
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:print('FIN',sum(ex.map(fetch,jobs)),len(jobs))
