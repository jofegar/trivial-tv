import os,sys,pathlib,json,collections,urllib.parse,urllib.request,concurrent.futures,time
root=pathlib.Path.cwd(); cache=root/'data/audit-cache'; bank=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'data/questions.json'))
groups={'media':{'director','filmanio','serie'},'art':{'libro','cuadro','escultura'},'countries':{'capital','moneda','ciudad','montana','isla','futbol','futbolista','tenista','piloto','serie'}}
jobs=[]
for typ,topics in groups.items():
 if typ=='countries':
  ids=set()
  for f in (root/'data/cache').glob('*.json'):
   for x in json.load(open(f)):
    if f.stem in topics:
     if f.stem in ('capital','moneda'):ids.add(x['item']['value'].split('/')[-1]); 
     if f.stem not in ('capital',): 
      val=x['value']['value']
      if val.startswith('http://www.wikidata.org/entity/'):ids.add(val.split('/')[-1])
  ids=sorted(ids)
 else: ids=sorted({q['src'] for qs in bank.values() for q in qs if q['topic'] in topics})
 for n in range(0,len(ids),300):jobs.append((typ,n//300,ids[n:n+300]))
def do(job):
 typ,num,ids=job;out=cache/f'meta-{typ}-{num}.json'
 if out.exists():return True
 # one row per metadata property to avoid cross products
 if typ=='countries':props='wdt:P297 wdt:P298 wdt:P498 wdt:P1566'
 elif typ=='media':props='wdt:P577 wdt:P580 wdt:P571 wdt:P57'
 else:props='wdt:P577 wdt:P571 wdt:P276 wdt:P195'
 q=f'''SELECT DISTINCT ?item ?prop ?val ?es ?en WHERE {{
 VALUES ?item {{ {' '.join('wd:'+x for x in ids)} }}
 VALUES ?prop {{ {props} }}
 ?item ?prop ?val.
 OPTIONAL {{ ?val rdfs:label ?es. FILTER(LANG(?es)="es") }}
 OPTIONAL {{ ?val rdfs:label ?en. FILTER(LANG(?en)="en") }}
 }}'''
 url='https://query.wikidata.org/sparql?'+urllib.parse.urlencode(dict(query=q,format='json'))
 for i in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'Accept':'application/sparql-results+json','User-Agent':'TrivialTV/2.2 quiz audit (github.com/jofegar/trivial-tv)'}),timeout=70) as r:rows=json.load(r)['results']['bindings']
   out.write_text(json.dumps(rows,ensure_ascii=False));print(typ,num,len(ids),len(rows),flush=True);return True
  except Exception as e: print(typ,num,e,flush=True);time.sleep(3*(i+1))
 return False
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:print('FIN',sum(ex.map(do,jobs)),len(jobs))
