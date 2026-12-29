#!/usr/bin/env python3
"""Build a Spanish, reproducible quiz bank from CC0 Wikidata facts.
Source/reference QIDs are stored on every generated question.
See SOURCES.md. Requires Python 3; no dependencies.
"""
import json, random, re, time, urllib.request, urllib.parse, pathlib, concurrent.futures, collections, unicodedata, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
CACHE=ROOT/'data'/'cache'; CACHE.mkdir(exist_ok=True)
RNG=random.Random(8265)
# class/occupation IDs and factual property; limit and min sitelinks keep recognisable topics.
def spec(cat,slug,entity,prop,question,kind='entity',minlinks=8,limit=900,extra='',quota=300):
 return dict(cat=cat,slug=slug,entity=entity,prop=prop,question=question,kind=kind,minlinks=minlinks,limit=limit,extra=extra,quota=quota)
S=[
spec('geo','capital','?item wdt:P31 wd:Q6256.','P36','¿Cuál es la capital de {item}?',minlinks=20,quota=210),
spec('geo','ciudad','?item wdt:P31 wd:Q515.','P17','¿En qué país se encuentra la ciudad de {item}?',minlinks=18,quota=450),
spec('geo','montana','?item wdt:P31 wd:Q8502.','P17','¿En qué país está la montaña {item}?',minlinks=6,quota=350),
spec('geo','isla','?item wdt:P31 wd:Q23442.','P17','¿A qué país pertenece la isla de {item}?',minlinks=6,quota=350),
spec('geo','moneda','?item wdt:P31 wd:Q6256.','P38','¿Cuál es la moneda oficial de {item}?',minlinks=20,quota=150),
spec('his','politico','?item wdt:P31 wd:Q5; wdt:P106 wd:Q82955.','P569','¿En qué año nació la figura política {item}?','year',30,1000,'FILTER(?value >= 1500 && ?value <= 1930)',450),
spec('his','monarca','?item wdt:P31 wd:Q5; wdt:P106 wd:Q116.','P569','¿En qué año nació {item}?','year',15,850,'FILTER(?value >= 1000 && ?value <= 1900)',300),
spec('his','tratado','?item wdt:P31 wd:Q131569.','P585','¿En qué año se firmó o fechó «{item}»?','year',4,600,'FILTER(?value >= 1000 && ?value <= 2000)',250),
spec('his','politicomuerte','?item wdt:P31 wd:Q5; wdt:P106 wd:Q82955.','P570','¿En qué año falleció la figura política {item}?','year',25,1500,'FILTER(?value >= 1400 && ?value <= 1990)',400),
spec('his','explorador','?item wdt:P31 wd:Q5; wdt:P106 wd:Q11900058.','P569','¿En qué año nació el explorador o exploradora {item}?','year',5,700,'FILTER(?value >= 1400 && ?value <= 1900)',250),
spec('art','cuadro','?item wdt:P31 wd:Q3305213.','P170','¿Quién pintó «{item}»?',minlinks=7,limit=1200,quota=400),
spec('art','escultura','?item wdt:P31 wd:Q860861.','P170','¿Quién creó la escultura «{item}»?',minlinks=5,limit=700,quota=250),
spec('art','libro','?item wdt:P31 wd:Q7725634.','P50','¿Quién escribió «{item}»?',minlinks=9,limit=1000,quota=320),
spec('art','escritor','?item wdt:P31 wd:Q5; wdt:P106 wd:Q36180.','P19','¿En qué localidad nació el escritor o escritora {item}?',minlinks=15,limit=1200,quota=350),
spec('sci','simbolo','?item wdt:P31 wd:Q11344.','P246','¿Cuál es el símbolo químico de {item}?','literal',1,200,'',118),
spec('sci','atomico','?item wdt:P31 wd:Q11344.','P1086','¿Cuál es el número atómico de {item}?','number',1,200,'',118),
spec('sci','especie','?item wdt:P31 wd:Q16521; wdt:P105 wd:Q7432.','P225','¿Cuál es el nombre científico de {item}?','literal',22,1600,'',500),
spec('sci','cientifico','?item wdt:P31 wd:Q5; wdt:P106 wd:Q901.','P19','¿En qué localidad nació la figura científica {item}?',minlinks=15,limit=1000,quota=360),
spec('sci','fisico','?item wdt:P31 wd:Q5; wdt:P106 wd:Q169470.','P569','¿En qué año nació el físico o física {item}?','year',18,1000,'FILTER(?value >= 1500 && ?value <= 1995)',350),
spec('ent','director','?item wdt:P31 wd:Q11424.','P57','¿Quién dirigió la película «{item}»?',minlinks=25,limit=1600,quota=550),
spec('ent','serie','?item wdt:P31 wd:Q5398426.','P495','¿De qué país es originaria la serie «{item}»?',minlinks=12,limit=1000,quota=400),
spec('ent','filmanio','?item wdt:P31 wd:Q11424.','P577','¿En qué año se estrenó la película «{item}»?','year',25,1600,'FILTER(?value >= 1920 && ?value <= 2025)',450),
spec('dep','deportista','?item wdt:P31 wd:Q5; wdt:P106 wd:Q2066131.','P641','¿Qué deporte está asociado a {item}?',minlinks=8,limit=1400,quota=500),
spec('dep','futbol','?item wdt:P31 wd:Q476028.','P17','¿De qué país es el club de fútbol {item}?',minlinks=12,limit=1200,quota=500),
spec('dep','futbolista','?item wdt:P31 wd:Q5; wdt:P106 wd:Q937857.','P27','¿Cuál es el país de ciudadanía del futbolista {item}?',minlinks=20,limit=1400,quota=450),
spec('dep','tenista','?item wdt:P31 wd:Q5; wdt:P106 wd:Q10833314.','P27','¿Cuál es el país de ciudadanía del tenista {item}?',minlinks=10,limit=1200,quota=350),
spec('dep','piloto','?item wdt:P31 wd:Q5; wdt:P106 wd:Q10841764.','P27','¿Cuál es el país de ciudadanía del piloto de automovilismo {item}?',minlinks=8,limit=800,quota=150),
]
# Use exact classes, direct best-ranked values and es labels on subjects; no claim guessing.
def fetch(s):
 p=CACHE/(s['slug']+'.json')
 if p.exists():
  try: return s,json.loads(p.read_text())
  except: pass
 prop=s['prop']; kind=s['kind']; bind=f'?item wdt:{prop} ?raw. BIND(YEAR(?raw) AS ?value)' if kind=='year' else f'?item wdt:{prop} ?value.'
 label='SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". }' if kind=='entity' else ''
 vlabel='?valueLabel' if kind=='entity' else ''
 # Require exactly one direct entity value (no ambiguity in alternatives); number/year multivalues removed client-side.
 single=f'FILTER NOT EXISTS {{ ?item wdt:{prop} ?other. FILTER(?other != ?value) }}' if kind=='entity' else ''
 q=f'''SELECT DISTINCT ?item ?itemLabel ?value {vlabel} ?links WHERE {{
 {{ SELECT ?item ?itemLabel ?value ?links WHERE {{
 {s['entity']} {bind} ?item wikibase:sitelinks ?links.
 FILTER(?links >= {s['minlinks']}) ?item rdfs:label ?itemLabel.
 FILTER(LANG(?itemLabel)="es") {s['extra']}
 }} LIMIT {s['limit']*2} }}
 {single} {label}
 }} LIMIT {s['limit']}'''
 u='https://query.wikidata.org/sparql?'+urllib.parse.urlencode({'query':q,'format':'json'})
 for attempt in range(2):
  try:
   with urllib.request.urlopen(urllib.request.Request(u,headers={'Accept':'application/sparql-results+json','User-Agent':'TrivialTV/1.0 (Spanish educational quiz, CC0 Wikidata)'}),timeout=80) as r:
    rows=json.load(r)['results']['bindings']
   p.write_text(json.dumps(rows,ensure_ascii=False));print(s['slug'], len(rows),flush=True);return s,rows
  except Exception as e:
   print(s['slug'],str(e),flush=True);time.sleep(3)
 return s,[]
def norm(s): return re.sub(r'\W+',' ',unicodedata.normalize('NFKC',s).casefold()).strip()
def make(s, rows):
 grouped=collections.defaultdict(list)
 for r in rows:
  try:
   item=r['itemLabel']['value'].strip();qid=r['item']['value'].rsplit('/',1)[1]
   val=r.get('valueLabel',r['value'])['value'].strip()
   if re.fullmatch(r'Q\d+',val) or val.startswith(('http://','https://','_:', 'Q:')) or norm(val) in {'varios autores','desconocido','unknown','anónimo','anónimo o desconocido'} or not item or not val or len(item)>100 or len(val)>85:continue
   if s['kind']=='year' or s['kind']=='number':val=str(int(float(val)))
   if s['slug']=='atomico' and not 1<=int(val)<=118:continue
   if s['kind']=='year' and re.search(r'(?<!\d)'+re.escape(val)+r'(?!\d)',item):continue
   if norm(item)==norm(val):continue
   grouped[qid].append((item,val,int(r['links']['value'])))
  except (KeyError,ValueError):pass
 clean=[]
 for qid,entries in grouped.items():
  values={norm(e[1]) for e in entries}
  if len(values)!=1:continue
  item,val,links=entries[0];clean.append((qid,item,val,links))
 # Exclude hypothetical elements; the atomic-number snapshot is the allowlist.
 if s['slug']=='simbolo':
  atomrows=json.loads((CACHE/'atomico.json').read_text())
  real={x['item']['value'].rsplit('/',1)[1] for x in atomrows if 1<=int(float(x['value']['value']))<=118}
  clean=[x for x in clean if x[0] in real]
 clean.sort(key=lambda x:(-x[-1],x[0]))
 # Favor notable facts, but don't restrict to one geographic area or subject.
 pool=list(dict.fromkeys(x[2] for x in clean)); pool_norm=[(v,norm(v)) for v in pool]
 result=[];seen=set()
 for qid,item,val,links in clean:
  question=s['question'].format(item=item)
  k=norm(question)
  if k in seen:continue
  if s['kind'] in ('year','number'):
   n=int(val)
   if s['kind']=='year':
    delta=RNG.sample([3,5,7,9,13,16,19,23,27],3)
    opts=[str(n+d*RNG.choice([-1,1])) for d in delta]
   else:opts=[str(v) for v in range(max(1,n-12), min(n+13,119)) if v!=n]
  else:
   nv,ni=norm(val),norm(item); opts=[x for x,nx in pool_norm if nx!=nv and nx!=ni]
  opts=list(dict.fromkeys(opts))
  if len(opts)<3:continue
  distract=RNG.sample(opts,3); options=[val]+distract;RNG.shuffle(options)
  result.append({'id':s['slug']+'-'+qid,'q':question,'o':options,'a':options.index(val),'src':qid,'topic':s['slug'],'pop':links})
  seen.add(k)
 return result
def main():
 if '--refresh' in sys.argv:
  with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex: results=list(ex.map(fetch,S))
 else:
  results=[(s,json.loads((CACHE/(s['slug']+'.json')).read_text())) for s in S if (CACHE/(s['slug']+'.json')).exists()]
 bank={c:[] for c in ['geo','his','art','sci','ent','dep']}; backups={c:[] for c in bank}
 for s,rows in results:
  questions=make(s,rows); print('usable',s['slug'],len(questions),flush=True)
  bank[s['cat']].extend(questions[:s['quota']]);backups[s['cat']].extend(questions[s['quota']:])
 # Inverse element questions: distinct factual prompts, limited to recognised elements.
 atoms=make(next(s for s in S if s['slug']=='atomico'),json.loads((CACHE/'atomico.json').read_text()))
 symbols=make(next(s for s in S if s['slug']=='simbolo'),json.loads((CACHE/'simbolo.json').read_text()))
 for src,pattern in [(atoms,'¿Qué elemento químico tiene el número atómico {v}?'),(symbols,'¿Qué elemento químico corresponde al símbolo {v}?')]:
  names={q['id']:q['q'].split(' de ',1)[1][:-1] for q in src}
  for q in src:
   correct=names[q['id']]; options=[correct]+RNG.sample(sorted(x for x in set(names.values()) if x!=correct),3); RNG.shuffle(options)
   bank['sci'].append(dict(id='inversa-'+q['id'],q=pattern.format(v=q['o'][q['a']]),o=options,a=options.index(correct),src=q['src'],topic='elementos',pop=q['pop']))
 for cat,questions in bank.items():
  unique={norm(x['q']):x for x in questions}
  if len(unique)<1100:
   for q in backups[cat]:
    unique.setdefault(norm(q['q']),q)
    if len(unique)>=1100:break
  bank[cat]=list(unique.values());RNG.shuffle(bank[cat]);print('TOTAL',cat,len(bank[cat]),flush=True)
 (ROOT/'data'/'questions.json').write_text(json.dumps(bank,ensure_ascii=False,separators=(',',':')))
 (ROOT/'data'/'questions.js').write_text('window.TRIVIA_BANK='+json.dumps(bank,ensure_ascii=False,separators=(',',':'))+';\n')
 if any(len(x)<=1000 for x in bank.values()):sys.exit(2)
if __name__=='__main__':main()
