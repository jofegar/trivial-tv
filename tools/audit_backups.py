import json,pathlib,urllib.request,urllib.parse,time,concurrent.futures,collections,sys
sys.path.insert(0,str(pathlib.Path.cwd()/'tools'));from build_bank import S
root=pathlib.Path.cwd();cache=root/'data/audit-cache';b=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'data/questions.json'));spec={s['slug']:s for s in S};jobs=[]
for slug in ('deportista','futbol','futbolista','tenista','piloto'):
 used={q['src'] for q in b['dep'] if q['topic']==slug}
 rows=json.load(open(root/'data/cache'/f'{slug}.json'))
 ids=[x['item']['value'].split('/')[-1] for x in sorted(rows,key=lambda x:-int(x['links']['value'])) if x['item']['value'].split('/')[-1] not in used]
 ids=list(dict.fromkeys(ids))[:600]
 for n in range(0,len(ids),300):jobs.append((slug,n//300,ids[n:n+300]))
def run(job):
 slug,n,ids=job;p=spec[slug]['prop'];out=cache/f'backup-{slug}-{n}.json'
 if out.exists():return True
 # Value must have an explicit cited source, not mere import. Fetch all current values of subjects.
 q=f'''SELECT DISTINCT ?item ?val ?rank ?es ?en ?desc ?label ?hasref WHERE {{
 VALUES ?item {{ {' '.join('wd:'+x for x in ids)} }}
 ?item p:{p} ?st. ?st ps:{p} ?val; wikibase:rank ?rank. FILTER(?rank!=wikibase:DeprecatedRank)
 OPTIONAL {{ ?val rdfs:label ?es. FILTER(LANG(?es)="es") }}
 OPTIONAL {{ ?val rdfs:label ?en. FILTER(LANG(?en)="en") }}
 OPTIONAL {{ ?item schema:description ?desc. FILTER(LANG(?desc)="es") }}
 OPTIONAL {{ ?item rdfs:label ?label. FILTER(LANG(?label)="es") }}
 BIND(EXISTS {{ ?st prov:wasDerivedFrom ?ref. {{?ref pr:P854 ?reference}} UNION {{?ref pr:P248 ?reference}} }} AS ?hasref)
 }}'''
 url='https://query.wikidata.org/sparql?'+urllib.parse.urlencode(dict(query=q,format='json'))
 for i in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'Accept':'application/sparql-results+json','User-Agent':'TrivialTV/2.2 quiz audit (github.com/jofegar/trivial-tv)'}),timeout=70) as f: r=json.load(f)['results']['bindings']
   out.write_text(json.dumps(r,ensure_ascii=False));print(slug,n,len(ids),sum(x.get('hasref',{}).get('value')=='true' for x in r),flush=True);return True
  except Exception as e: print(e,flush=True);time.sleep(3*(i+1))
 return False
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:print('FIN',sum(ex.map(run,jobs)),len(jobs))
