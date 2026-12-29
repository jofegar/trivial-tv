"""Preguntas de mapa y fichas visuales originales. Datos cartográficos Natural Earth, dominio público."""
import pathlib,json,random,re,unicodedata
ROOT=pathlib.Path(__file__).resolve().parents[1]
F=ROOT/'data/cache/natural-earth-countries.geojson'
BANK=ROOT/'data/questions.json';R=random.Random(926)
def rings(g):
 if g['type']=='Polygon':return [g['coordinates']]
 if g['type']=='MultiPolygon':return g['coordinates']
 return []
def path(g):
 result=[]
 for poly in rings(g):
  for ring in poly:
   pts=[(round((lon+180)*2,2),round((90-lat)*2,2)) for lon,lat,*_ in ring]
   if len(pts)<3:continue
   result.append('M'+'L'.join(f'{x:g},{y:g}' for x,y in pts)+'Z')
 return ''.join(result)
def build():
 bank=json.loads(BANK.read_text());bank['geo']=[q for q in bank['geo'] if q['topic']!='mapa']
 features=json.loads(F.read_text())['features'];paths={};eligible=[]
 for i,f in enumerate(features):
  pr=f['properties'];g=f['geometry'];code=pr.get('ADM0_A3','')
  if not code or not g:continue
  paths[code]=path(g)
  qid=pr.get('WIKIDATAID','');label=pr.get('NAME_ES','')
  if pr.get('TYPE') not in ('Sovereign country','Country') or not label or not re.fullmatch(r'Q\d+',qid) or label in ('Antártida','Kosovo','Taiwán','Palestina'):continue
  # Skip tiny map features that cannot be read from across a room.
  area=0
  for poly in rings(g):
   for j,ring in enumerate(poly):
    a=abs(sum(ring[k][0]*ring[k+1][1]-ring[k+1][0]*ring[k][1] for k in range(len(ring)-1)))/2
    area+=a if j==0 else -a
  if area<3:continue
  eligible.append((code,label,qid,pr.get('CONTINENT','')))
 for code,label,qid,continent in eligible:
  alternatives=sorted(set(x[1] for x in eligible if x[1]!=label and x[3]==continent))
  if len(alternatives)<3:alternatives=sorted(set(x[1] for x in eligible if x[1]!=label))
  options=[label]+R.sample(alternatives,3);R.shuffle(options)
  bank['geo'].append({'id':'mapa-'+qid,'q':'¿Qué país aparece destacado en el mapa?','o':options,'a':options.index(label),'src':qid,'topic':'mapa','pop':100,'visual':{'kind':'map','code':code}})
 for q in bank['sci']:
  if q['topic']=='elementos':
   val=q['q'].split('número atómico ',1)[-1][:-1] if 'número atómico ' in q['q'] else q['q'].split('símbolo ',1)[-1][:-1]
   q['visual']={'kind':'element','value':val,'label':'NÚMERO ATÓMICO' if val.isdigit() else 'SÍMBOLO QUÍMICO'}
 BANK.write_text(json.dumps(bank,ensure_ascii=False,separators=(',',':')))
 (ROOT/'data/questions.js').write_text('window.TRIVIA_BANK='+json.dumps(bank,ensure_ascii=False,separators=(',',':'))+';\n')
 (ROOT/'data/maps.js').write_text('window.MAP_PATHS='+json.dumps(paths,separators=(',',':'))+';\n')
 print('Mapas:',len(eligible),'Total:',sum(map(len,bank.values())))
if __name__=='__main__':build()
