import sys
import urllib.parse,urllib.request,json,concurrent.futures,pathlib,time
bank=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'data/questions.json'));cache=pathlib.Path('data/audit-cache/species');cache.mkdir(exist_ok=True)
qs=[q for q in bank['sci'] if q['topic']=='especie']
def get(q):
 p=cache/(q['src']+'.json');name=q['o'][q['a']]
 if p.exists():return True
 url='https://api.gbif.org/v2/species/match?'+urllib.parse.urlencode(dict(scientificName=name,checklistKey='7ddf754f-d193-4cc9-b351-99906754a03b'))
 for i in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'TrivialTV/2.2 quiz audit (github.com/jofegar/trivial-tv)'}),timeout=30) as f:d=json.load(f)
   p.write_text(json.dumps(d,ensure_ascii=False));return True
  except Exception as e: print(q['src'],repr(e),flush=True);time.sleep(2*(i+1))
 return False
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex: print('GBIF matched',sum(ex.map(get,qs)),'/',len(qs))
