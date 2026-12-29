import os,sys,pathlib,json,collections,urllib.parse,urllib.request,concurrent.futures,time
sys.path.insert(0,str(pathlib.Path.cwd()/'tools'));from build_bank import S
root=pathlib.Path.cwd(); cache=root/'data/audit-cache';cache.mkdir(exist_ok=True)
bank=json.loads((pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root/'data/questions.json').read_text())
specs={s['slug']:s for s in S}; jobs=[]
for slug,s in specs.items():
 ids=sorted({q['src'] for qs in bank.values() for q in qs if q['topic']==slug})
 # All displayed items, including inverse element questions (both types already present).
 for i in range(0,len(ids),300):jobs.append((slug,i//300,ids[i:i+300]))
def get(job):
 slug,n,ids=job;s=specs[slug];p=s['prop'];kind=s['kind'];out=cache/f'{slug}-{n}.json'
 if out.exists():return (slug,n,'cached')
 precision=f'OPTIONAL {{ ?st psv:{p} ?node. ?node wikibase:timePrecision ?precision. }}' if kind=='year' else ''
 vlabel='OPTIONAL { ?val rdfs:label ?es. FILTER(LANG(?es)="es") } OPTIONAL { ?val rdfs:label ?en. FILTER(LANG(?en)="en") }' if kind=='entity' else ''
 # All non-deprecated claims, not just preferred, with temporal qualifiers; count evidence existence.
 qual='OPTIONAL { ?st pq:P580 ?start. } OPTIONAL { ?st pq:P582 ?end. }' if slug in ('capital','moneda','ciudad','isla','montana','futbol','futbolista','tenista','piloto') else ''
 # Additionally include description to detect homonyms, exact labels, and referenced claim.
 q=f'''SELECT DISTINCT ?item ?val ?rank ?precision ?start ?end ?es ?en ?desc ?label ?hasref WHERE {{
 VALUES ?item {{ {' '.join('wd:'+x for x in ids)} }}
 ?item p:{p} ?st. ?st ps:{p} ?val; wikibase:rank ?rank.
 FILTER(?rank != wikibase:DeprecatedRank)
 {precision} {vlabel} {qual}
 OPTIONAL {{ ?item schema:description ?desc. FILTER(LANG(?desc)="es") }}
 OPTIONAL {{ ?item rdfs:label ?label. FILTER(LANG(?label)="es") }}
 BIND(EXISTS {{ ?st prov:wasDerivedFrom ?ref }} AS ?hasref)
 }}'''
 url='https://query.wikidata.org/sparql?'+urllib.parse.urlencode({'query':q,'format':'json'})
 for att in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'Accept':'application/sparql-results+json','User-Agent':'TrivialTV/2.2 quiz audit (github.com/jofegar/trivial-tv)'}),timeout=80) as f: rows=json.load(f)['results']['bindings']
   out.write_text(json.dumps(rows,ensure_ascii=False));print(slug,n,len(ids),len(rows),flush=True);return (slug,n,'ok')
  except Exception as e: print(slug,n,repr(e),flush=True);time.sleep(3*(att+1))
 return (slug,n,'failed')
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex: results=list(ex.map(get,jobs))
print('RESULT',collections.Counter(x[2] for x in results),flush=True)
