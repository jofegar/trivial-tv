#!/usr/bin/env python3
"""Compare every original question with newly fetched claims, narrow ambiguous stems,
check alternatives and write auditable dispositions. See AUDIT.md."""
import json,re,collections,random,unicodedata,pathlib,csv,sys,xml.etree.ElementTree as ET
from build_bank import S,norm
ROOT=pathlib.Path(__file__).resolve().parents[1]
CACHE=ROOT/'data/audit-cache'
BANK=json.load(open(sys.argv[1]))
PRELIMINARY='--preliminary' in sys.argv
DATE='2026-12-29'
rng=random.Random(2229)
spec={s['slug']:s for s in S}
def flat(x):return {k:v['value'] for k,v in x.items()}
def qid(s):return s.rsplit('/',1)[-1]
def simple(s):return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode())
def val(r):return r.get('es') or r.get('en') or r['val']
def yr(s):
 m=re.match(r'^(\d{4})-',s)
 return int(m[1]) if m else None
def active(r):return (not r.get('start') or r['start'][:10]<=DATE) and (not r.get('end') or r['end'][:10]>=DATE)
def preferred(rows):return [r for r in rows if r['rank'].endswith('PreferredRank')] or rows
raw=collections.defaultdict(list);live=collections.defaultdict(list);meta=collections.defaultdict(lambda:collections.defaultdict(list))
for s in S:
 for a in json.load(open(ROOT/'data/cache'/f"{s['slug']}.json")):raw[s['slug'],qid(a['item']['value'])].append(a)
for p in CACHE.glob('*.json'):
 if p.name.startswith('meta-'):
  for r in map(flat,json.load(open(p))):meta[qid(r['item'])][qid(r['prop'])].append(r)
 elif p.stem.rsplit('-',1)[0] in spec:
  for r in map(flat,json.load(open(p))):live[p.stem.rsplit('-',1)[0],qid(r['item'])].append(r)
titles={qid(r['item']['value']):r['name']['value'] for f in CACHE.glob('titles-*.json') for r in json.load(open(f))}
maps=json.load(open(ROOT/'data/cache/natural-earth-countries.geojson'))['features']
mp={f['properties']['ADM0_A3']:f['properties'] for f in maps}
paths=json.loads((ROOT/'data/maps.js').read_text().removeprefix('window.MAP_PATHS=').strip().rstrip(';'))
countryinfo={p[0]:p for line in open(CACHE/'countryInfo.txt') if not line.startswith('#') and len(p:=line.rstrip('\r\n').split('\t'))>10}
iso_codes={e.findtext('Ccy') for e in ET.parse(CACHE/'iso4217.xml').findall('.//CcyNtry')}
# Date-specific exceptions checked against government/ISO; countryInfo retains some older data.
countryinfo['BG'][10]='EUR'
# Use all code values rather than choosing an arbitrary P498, which may contain older codes.
def codes(id,p):return {r['val'] for r in meta[id].get(p,[])}
def iso(id):
 x=codes(id,'P297') & countryinfo.keys()
 if id in ('Q55','Q29999'):return 'NL'
 if id=='Q756617':return 'DK'
 return next(iter(x)) if len(x)==1 else None
# Countries with overlapping labels, historical names or disputed designation should not appear as alternative synonyms.
alias={'República Popular China':'China','Reino de los Países Bajos':'Países Bajos','Reino de Dinamarca':'Dinamarca','República de China':'Taiwán','realm of the United Kingdom':'Reino Unido','República Checa':'Chequia','Suazilandia':'Esuatini','Birmania':'Myanmar','Congo':'República del Congo'}
disputed={'Kosovo','Palestina','Taiwán','República de China','Territorios ocupados por Israel','Chipre del Norte','Somalilandia','Sáhara Occidental','Gibraltar','Israel'} # don't use disputes as geographic quiz questions where unclear
def canon(v):return alias.get(v,v)
def safe_country(r):return bool(iso(qid(r['val']))) and val(r) not in disputed
def year_for(id):
 years=[yr(r['val']) for p in ('P577','P571','P580') for r in meta[id].get(p,[]) if yr(r['val'])]
 return min(years) if years else None
def directors(id):
 return sorted({val(r) for r in meta[id].get('P57',[]) if val(r) and not re.fullmatch(r'Q\d+|http.*',val(r))})
def sport_group(x):
 n=norm(x)
 for prefix,group in [('gimnas','gimnasia'),('lucha','lucha'),('ciclismo','ciclismo'),('patinaje','patinaje'),('esqui','esqui'),('esquí','esqui'),('salto','atletismo'),('atletismo','atletismo'),('futbol americano','futbol americano'),('fútbol americano','futbol americano'),('fútbol','futbol'),('natación','natacion'),('natacion','natacion'),('rugby','rugby')]:
  if n.startswith(prefix):return group
 return n
def clean_options(q,answer,banned,pool,group=norm,fmt=lambda x:x):
 opt=[fmt(x) for x in q['o'] if x!=q['o'][q['a']]]
 result=[answer]; seen={group(answer)}
 ban={group(x) for x in banned}|seen
 for x in opt+pool:
  if not x or group(x) in ban or group(x) in seen or len(x)>100:continue
  result.append(x);seen.add(group(x))
  if len(result)==4:break
 if len(result)<4:return False
 # Keep original answer position where possible, but update key after replacing distractors.
 result.insert(q['a'],result.pop(0));q['o']=result
 return True
# Pool of current source-attested answers for each topic; original options are from same source bank.
pools=collections.defaultdict(set)
for (slug,id),rows in live.items():
 for r in preferred(rows):
  if spec[slug]['kind']=='year':
   if yr(r['val']):pools[slug].add(str(yr(r['val'])))
  elif spec[slug]['kind']=='entity':
   if not val(r).startswith('http'):pools[slug].add(canon(val(r)) if slug in ('ciudad','isla','montana','futbol','futbolista','tenista','piloto','serie') else val(r))
  elif spec[slug]['kind']=='number':pools[slug].add(str(int(float(r['val']))))
  else:pools[slug].add(r['val'])
# Independent periodic table data: PubChem number and symbol plus validated Spanish labels.
periodic={int(r['AtomicNumber']):r['Symbol'] for r in csv.DictReader(open(CACHE/'periodic.csv'))}
assert len(periodic)==118
elements={}
for id in {q['src'] for q in BANK['sci'] if q['topic']=='atomico'}:
 a=preferred(live['atomico',id]);s=preferred(live['simbolo',id])
 if len({r['val'] for r in a})!=1 or not a:continue
 z=int(float(a[0]['val']))
 if z in periodic and periodic[z] in {r['val'] for r in s}:
  elements[id]=(z,periodic[z],a[0]['label'])
assert len(elements)==118
# Currency names and code per country. ISO codes are the authoritative differentiator.
currency={}
for q in BANK['geo']:
 if q['topic']!='moneda':continue
 id=q['src'];i=iso(id)
 if not i or i not in countryinfo:continue
 code=countryinfo[i][10]
 if code not in iso_codes:continue
 candidates=[r for r in live['moneda',id] if active(r) and code in codes(qid(r['val']),'P498')]
 if not candidates:continue
 r=preferred(candidates)[0];name=val(r)
 # Historical display labels and generic/erroneous Spanish Wikidata labels.
 names={'MXN':'peso mexicano','COP':'peso colombiano','CLP':'peso chileno','CUP':'peso cubano','ARS':'peso argentino','PLN':'esloti polaco','VES':'bolívar venezolano','VED':'bolívar venezolano','EUR':'euro'}
 name=names.get(code,name)
 currency[id]=(name+' ('+code+')',r,code)
# Known Polish date/currency data: ISO PLN and current Polish złoty same entity Q123213.
if 'Q36' not in currency:
 for r in live['moneda','Q36']:
  if qid(r['val'])=='Q123213':currency['Q36']=('esloti polaco (PLN)',r,'PLN')
country_names=collections.defaultdict(set)
for (tt,_),rows in live.items():
 if tt in ('ciudad','montana','isla','futbol','serie','futbolista','tenista','piloto'):
  country_names[tt].update(canon(val(r)) for r in rows if safe_country(r))
# Candidate alternative titles -> exclude other known authors/directors, even for multiple entities with same opaque Spanish title.
homonyms=collections.defaultdict(set)
for (slug,id),rr in raw.items():
 for r in rr:homonyms[slug,norm(r['itemLabel']['value'])].add(r.get('valueLabel',r['value'])['value'])
# Named removals: factual uncertainty, false/misleading category, or geopolitical ambiguity.
manual_remove={'futbolista-Q239229':'Wikidata clasifica por error a la astrónoma Maria Mitchell como futbolista',
'deportista-Q19364345':'disciplina de baile etiquetada como género musical, no inequívoca',
'montana-Q215471':'territorio disputado',
}
manual_remove={k:v for k,v in manual_remove.items() if v}
# All original rows are accounted for. Result records carry original answer, current claim and disposition.
out={c:[] for c in BANK};audit=[]
for c,questions in BANK.items():
 for orig in questions:
  q=json.loads(json.dumps(orig));id=q['src'];t=q['topic'];old=q['o'][q['a']];reasons=[];source='https://www.wikidata.org/wiki/'+id
  evidence='';ref='';status='conservada';answer=old
  def reject(reason):raise ValueError(reason)
  try:
   if q['id'] in manual_remove:reject(manual_remove[q['id']])
   if t=='mapa':
    f=mp.get(q['visual']['code'])
    if not f or f['WIKIDATAID']!=id or f['NAME_ES']!=old or not paths.get(q['visual']['code']):reject('mapa o etiqueta no coincide con Natural Earth')
    if old in disputed:reject('representación cartográfica potencialmente disputada')
    source='https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/';evidence=f['ADM0_A3']+': '+f['NAME_ES'];ref='Natural Earth'
   elif t in ('atomico','simbolo','elementos'):
    z,symbol,name=elements[id];expected= str(z) if t=='atomico' else symbol if t=='simbolo' else name
    if old!=expected:reject('elemento no coincide con nombre, número y símbolo contrastados')
    if t=='elementos':
     value=str(z) if 'número atómico' in q['q'] else symbol
     if q['visual']['value']!=value:reject('ficha visual no coincide con la tabla periódica')
    elif t=='atomico' and q['q']!=f'¿Cuál es el número atómico de {name}?':reject('nombre de elemento no coincide')
    elif t=='simbolo' and q['q']!=f'¿Cuál es el símbolo químico de {name}?':reject('nombre de elemento no coincide')
    source='https://pubchem.ncbi.nlm.nih.gov/periodic-table';evidence=f'{name}; {symbol}; Z={z}';ref='PubChem NCBI + Wikidata'
   else:
    r0=raw[t,id];rr=live[t,id]
    if not r0:reject('no existe captura original')
    vals0={r.get('valueLabel',r['value'])['value'] for r in r0}
    if spec[t]['kind'] in ('year','number'):vals0={str(int(float(v))) for v in vals0}
    if old not in vals0:reject('respuesta original no coincide con su captura')
    if not rr:reject('sin confirmación en Wikidata actualizado')
    label=rr[0].get('label',r0[0]['itemLabel']['value']);desc=rr[0].get('desc','')
    if t in ('ciudad','isla','montana','futbol') and id in titles:
     label=titles[id]
    # Preserve source labels to avoid changing subject silently; flag actual label change.
    original_label=r0[0]['itemLabel']['value']
    if label!=original_label and original_label in q['q']:
     q['q']=q['q'].replace(original_label,label);reasons.append('etiqueta española actualizada')
    selected=preferred(rr);allvals={val(r) for r in rr}
    if spec[t]['kind']=='year':
     all_years={yr(r['val']) for r in rr if r.get('precision') and int(r['precision'])>=9 and yr(r['val']) is not None}
     best_years={yr(r['val']) for r in selected if r.get('precision') and int(r['precision'])>=9 and yr(r['val']) is not None}
     if t=='filmanio':
      if not all_years:reject('sin fecha de estreno precisa')
      # Multiple regional release dates: select earliest documented year and name the director(s).
      year=min(all_years)
      ds=directors(id)
      if not ds:reject('título cinematográfico sin director para identificar la obra')
      q['q']=f'¿En qué año se estrenó por primera vez la película «{label}», dirigida por {" y ".join(ds)}?'
      reasons.append('película identificada por dirección; primer estreno')
      selected=[r for r in rr if yr(r['val'])==year and int(r.get('precision','0'))>=9]
     else:
      if len(best_years)!=1 or len(all_years)!=1:reject('años de nacimiento, muerte o tratado contradictorios o imprecisos')
      year=next(iter(best_years))
      if any(not r.get('precision') or int(r['precision'])<9 for r in selected):reject('la fuente no garantiza precisión anual')
      if t=='tratado':
       # P585 is point in time, not necessarily signature; use dating rather than asserting signature.
       q['q']=f'¿En qué año está fechado el acuerdo histórico «{label}»?';reasons.append('fecha del acuerdo, no necesariamente de firma')
      if t in ('politico','politicomuerte','explorador','fisico') and re.search(r'\b(masacre|tiroteo|atentado|matanza)\b',label,re.I):reject('pregunta de hecho sensible no necesaria')
     answer=str(year);evidence='; '.join(sorted(str(y) for y in all_years))
     if answer!=old:
      q['o'][q['a']]=answer;reasons.append('año corregido')
      if len(set(q['o']))!=4:
       q['o']=[str(year+d) for d in (-7,-3,0,9)];q['a']=2
    elif t=='especie':
     if {r['val'] for r in selected}!={old}:reject('nombre científico no coincide con la fuente actual')
     p=CACHE/'species'/f'{id}.json'
     if not p.exists():reject('sin comprobación taxonómica independiente')
     gb=json.load(open(p));usage=gb.get('usage',{});accepted=gb.get('acceptedUsage',usage)
     if gb.get('diagnostics',{}).get('matchType')!='EXACT' or usage.get('canonicalName')!=old or usage.get('rank')!='SPECIES' or accepted.get('rank')!='SPECIES' or not accepted.get('canonicalName'):reject('catálogo taxonómico no confirma una especie exacta')
     answer=accepted['canonicalName'];source=f'https://www.catalogueoflife.org/data/taxon/{accepted.get("key","")}'
     evidence=f'{old} → {answer}; COL XR {accepted.get("key","")}';ref='GBIF / Catalogue of Life XR + Wikidata'
     # Common-name corrections are specific; Latin names equal to the answer or labels of a
     # higher taxon are not useful questions and are removed.
     common={'Q26908':'caracol gigante africano','Q170461':'neem','Q25851':'conejo europeo','Q145930':'caléndula','Q195760':'virus de la peste porcina africana','Q26158':'margarita común','Q25062':'ruda común','Q135177':'bacteria Yersinia enterocolitica (nombre histórico: Y. enterocolotica)','Q37153':'aguacate','Q81375':'garbanzo','Q81964':'bacalao largo del Pacífico','Q136153':'escarabajo Cassida rubiginosa','Q114015':'gavilán de Frances'}
     label=common.get(id,label)
     if id in {'Q81964','Q135177','Q136153','Q18461','Q34169','Q150315','Q164091','Q131528','Q26302','Q164088','Q131624','Q63671','Q169916','Q158939'} or norm(label)==norm(answer):
      reject('nombre común ambiguo, taxón superior o solución visible en el enunciado')
     if norm(label)==norm(old):
      q['q']=f'¿Qué nombre científico acepta Catalogue of Life para la especie antes llamada {old}?'
     else:q['q']=f'¿Cuál es el nombre científico aceptado de {label} según Catalogue of Life?'
     reasons.append('referencia taxonómica explícita')
     if answer!=old:reasons.append('sinónimo histórico sustituido por nombre aceptado')
     q['o'][q['a']]=answer
     if len({norm(x) for x in q['o']})!=4:
      pool=sorted(pools[t]-{answer});rng.shuffle(pool);q['o']=[answer]+pool[:3];q['a']=0
     # Current accepted names of all matched options will be used to prevent synonyms in final pass.
    elif t=='moneda':
     if id not in currency:reject('no se pudo contrastar moneda y código ISO vigente')
     answer,r,code=currency[id];source='https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html'
     evidence=f'{qid(r["val"])}; {code}';ref='ISO 4217 / GeoNames + Wikidata'
     q['q']=f'¿Cuál de estas es una moneda de curso oficial en {canon(label)} (diciembre de 2026)?'
     # Exclude every currently claimed unit or currency code, not just preferred one.
     banned=set()
     for r1 in rr:
      if active(r1):banned|=codes(qid(r1['val']),'P498')
     options=[v[0] for i,v in sorted(currency.items()) if v[2] not in banned and v[2]!=code]
     options=sorted(set(options));rng.shuffle(options)
     q['o']=[answer]+options[:3];rng.shuffle(q['o']);q['a']=q['o'].index(answer);reasons.append('denominación y código ISO revisados')
    elif t=='capital':
     if id=='Q697':reject('Nauru no tiene capital oficial formalmente designada')
     if not iso(id) or label in disputed:reject('estado histórico, disputado o sin identificación actual inequívoca')
     a=[r for r in rr if active(r)];selected=preferred(a)
     if len({r['val'] for r in selected})!=1:reject('más de una capital vigente o sede gubernamental')
     r=selected[0];answer=val(r)
     if answer!=old:reasons.append('capital actualizada')
     q['q']=f'¿Cuál es la capital de {canon(label)} (diciembre de 2026)?'
     if label=='Nauru':q['q']='¿En qué distrito de Nauru se encuentran las sedes de gobierno?'
     # GeoNames comparison, official government exceptions documented in AUDIT.md.
     evidence=f'{qid(r["val"])}; GeoNames: {countryinfo[iso(id)][5]}'
     allvals={val(x) for x in a};pool=sorted(pools[t]);rng.shuffle(pool)
     if not clean_options(q,answer,allvals,pool):reject('alternativas no inequívocas')
    elif t in ('ciudad','montana','isla','futbol','serie','futbolista','tenista','piloto'):
     # Historical country claims should not be confused with current country; use best-rank and active,
     # and remove disputed or overlapping current geography rather than claiming sole sovereignty.
     a=[r for r in rr if active(r)]
     selected=preferred(a or rr)
     if t in ('ciudad','montana','isla','futbol','serie'):
      valid=[r for r in a if safe_country(r)]
      current={canon(val(r)) for r in valid}
      # Discard known disputed / multi-country places, even if one preferred.
      if any(val(r) in disputed for r in a) and t in ('ciudad','montana','isla'):reject('ubicación o adscripción territorial disputada')
      if len(current)!=1:reject('no se confirma un único país actual')
      selected=[r for r in valid if canon(val(r)) in current]
     else:
      # Citizenship is a life-history fact, not the national team represented.
      selected=[r for r in selected if safe_country(r)] or [r for r in rr if safe_country(r)]
      if len({canon(val(r)) for r in selected})!=1:reject('ciudadanía no única o no inequívoca')
     answer=canon(val(selected[0]))
     banned={canon(val(r)) for r in rr}
     pool=sorted(pools[t]);rng.shuffle(pool)
     # Restrict country options to current ISO countries and exclude duplicates by aliases.
     current_names=country_names[t]
     pool=[x for x in pool if x in current_names and x not in disputed]
     if t=='ciudad':q['q']=f'¿En cuál de estos países se encuentra la ciudad de {label}?'
     elif t=='montana':q['q']=f'¿En cuál de estos países se encuentra {label}?'
     elif t=='isla':q['q']=f'¿En cuál de estos países se encuentra la isla llamada {label}?' if not label.lower().startswith('isla') else f'¿En cuál de estos países se encuentra {label}?'
     elif t=='futbol':q['q']=f'¿En cuál de estos países tiene o tuvo su sede el club de fútbol {label}?'
     elif t=='serie':
      y=year_for(id);q['q']=f'¿De qué país es originaria la serie «{label}»'+(f' (estrenada en {y})' if y else '')+'?'
      banned|={canon(x) for x in homonyms[t,norm(original_label)]}
     else:q['q']=f'¿De cuál de estos países tiene o tuvo ciudadanía {label}?'
     # Exclude other countries that correspond to the same named geographic entity in source snapshots.
     banned|={canon(x) for x in homonyms[t,norm(original_label)]}
     opts=[canon(x) for x in q['o'] if canon(x) in current_names and canon(x) not in disputed]
     q['o']=[old]+[x for x in opts if x!=old];q['a']=0
     if not clean_options(q,answer,banned,pool,group=lambda x:norm(canon(x)),fmt=canon):reject('opciones de país no inequívocas')
     reasons.append('país vigente, alias y alternativas comprobados')
    else:
     # Artist, author, director, scientist's birthplace, sport. Retain the single best claim,
     # reject additional distinct factual possibilities if the stem cannot safely accommodate them.
     if len({r['val'] for r in selected})!=1:reject('más de una respuesta preferente')
     answer=val(selected[0]);banned={val(r) for r in rr}|homonyms[t,norm(original_label)]
     pool=sorted(pools[t]);rng.shuffle(pool)
     if t=='director':
      y=year_for(id)
      q['q']=f'¿Cuál de estos cineastas dirigió la película «{label}»'+(f' ({y})' if y else '')+'?'
      reasons.append('título cinematográfico desambiguado')
     elif t in ('cuadro','escultura','libro'):
      y=year_for(id)
      what={'cuadro':'pintó un cuadro','escultura':'creó una escultura','libro':'escribió una obra'}[t]
      # Approximate creation dates are not asserted; allow one of the listed artists/writers.
      title=re.sub(r'\s*\([^)]*\)\s*$','',label) if any(any(len(w)>=4 and w in norm(x).split() for w in norm(answer).split()) for x in re.findall(r'\([^)]*\)',label)) else label
      places=sorted({val(r) for prop in ('P195','P276') for r in meta[id].get(prop,[]) if not val(r).startswith('http') and norm(answer) not in norm(val(r))})
      qualifier=(f' (hacia {y})' if y and 1000<=y<=2026 else '')
      if places and t!='libro': qualifier+=f', conservad'+('a' if t!='cuadro' else 'o')+f' en {places[0]}'
      q['q']=f'¿Cuál de estas personas {what} titulad'+('a' if t!='cuadro' else 'o')+f' «{title}»'+qualifier+'?'
      reasons.append('autoría entre opciones, otros autores conocidos excluidos')
     elif t in ('escritor','cientifico'):
      q['q']=f'¿En cuál de estos lugares nació {label}?';reasons.append('lugar de nacimiento sin suponer tipo de localidad')
     elif t=='deportista':
      q['q']=f'¿Cuál de estos deportes practicó o practica {label}?'
      if sport_group(answer)=='rock n roll' or 'rock' in answer.lower():reject('disciplina ambigua')
      reasons.append('disciplinas relacionadas excluidas')
     group=sport_group if t=='deportista' else norm
     if not clean_options(q,answer,banned,pool,group=group):reject('distractores no inequívocos')
   if t not in ('mapa','elementos','simbolo','atomico','especie','moneda'):
    if not evidence:evidence='; '.join(sorted({val(r) for r in selected}))
    ref='Wikidata con referencia' if any(r.get('hasref')=='true' for r in selected) else 'Wikidata sin referencia externa enlazada'
   # Keep original ID, correct option and evidence, with original position when possible.
   if re.search(r'(?<!\w)'+re.escape(norm(answer))+r'(?!\w)',norm(q['q'])) and t not in ('mapa','moneda','elementos') and len(norm(answer))>=3:reject('la respuesta aparece en el enunciado')
   if len(q['o'])!=4 or len({norm(x) for x in q['o']})!=4 or q['o'][q['a']]!=answer:reject('opciones no únicas o clave no válida')
   if q['q']!=orig['q'] or q['o']!=orig['o'] or q['a']!=orig['a']:
    status='corregida'
   out[c].append(q)
  except (ValueError,KeyError,IndexError) as e:
   status='retirada';reasons.append(str(e));answer=''
  audit.append(dict(id=orig['id'],categoria=c,tema=t,pregunta_original=orig['q'],respuesta_original=old,estado=status,pregunta_final=q['q'] if status!='retirada' else '',respuesta_final=answer,evidencia=evidence,fuente=source,referencias=ref,nota='; '.join(reasons)))
# Second-pass taxonomic distractors: only accepted, distinct names from independently matched taxa.
species={q['id']:q for q in out['sci'] if q['topic']=='especie'}
accepted=sorted({q['o'][q['a']] for q in species.values()})
for q in species.values():
 answer=q['o'][q['a']]
 pool=[x for x in accepted if x!=answer];rng.shuffle(pool)
 q['o']=[answer]+pool[:3];rng.shuffle(q['o']);q['a']=q['o'].index(answer)
# Avoid duplicate prompts introduced by canonical labels or rewrite. Map visual codes distinguish map questions.
byid={a['id']:a for a in audit}
for c,qs in out.items():
 seen=set();new=[]
 for q in qs:
  k=(norm(q['q']),q.get('visual',{}).get('code',''))
  if k in seen:
   byid[q['id']].update(estado='retirada',pregunta_final='',respuesta_final='',nota='pregunta duplicada tras la normalización')
  else:new.append(q);seen.add(k)
 out[c]=new
# Conservative publication policy: a statement with no linked reference is not sufficient by itself.
# Where independent reference material explicitly supports it, keep it; otherwise archive it.
# An article's lead is an independent editorial cross-check, not a primary-source certification.
def words(s):return ' '+re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()).strip()+' '
demonyms={
 'España':'espanol espanola','Francia':'frances francesa','Alemania':'aleman alemana','Italia':'italiano italiana','Reino Unido':'britanico britanica ingles inglesa escoces escocesa gales galesa','Estados Unidos':'estadounidense norteamericano norteamericana','Australia':'australiano australiana','Nueva Zelanda':'neozelandes neozelandesa','Canadá':'canadiense','Bélgica':'belga','Países Bajos':'neerlandes neerlandesa holandes holandesa','Dinamarca':'danes danesa','Suecia':'sueco sueca','Finlandia':'finlandes finlandesa','Noruega':'noruego noruega','Suiza':'suizo suiza','Austria':'austriaco austriaca','Portugal':'portugues portuguesa','Rusia':'ruso rusa','Ucrania':'ucraniano ucraniana','Polonia':'polaco polaca','Chequia':'checo checa','Eslovaquia':'eslovaco eslovaca','Hungría':'hungaro hungara','Croacia':'croata','Serbia':'serbio serbia','Eslovenia':'esloveno eslovena','Bosnia y Herzegovina':'bosnio bosnia bosnioherzegovino','Rumania':'rumano rumana','Bulgaria':'bulgaro bulgara','Grecia':'griego griega','Irlanda':'irlandes irlandesa','Islandia':'islandes islandesa','Turquía':'turco turca','Israel':'israeli','Japón':'japones japonesa','China':'chino china','Corea del Sur':'surcoreano surcoreana','Argentina':'argentino argentina','Brasil':'brasileno brasilena','Chile':'chileno chilena','Uruguay':'uruguayo uruguaya','Colombia':'colombiano colombiana','Perú':'peruano peruana','México':'mexicano mexicana','Venezuela':'venezolano venezolana','Paraguay':'paraguayo paraguaya','Ecuador':'ecuatoriano ecuatoriana','Cuba':'cubano cubana','Sudáfrica':'sudafricano sudafricana','Nigeria':'nigeriano nigeriana','Ghana':'ghanes ghanesa','Camerún':'camerunes camerunesa','Costa de Marfil':'marfileno marfilena','Argelia':'argelino argelina','Marruecos':'marroqui','Túnez':'tunecino tunecina','India':'indio india','Irán':'irani','Pakistán':'pakistani','Bielorrusia':'bielorruso bielorrusa','Georgia':'georgiano georgiana','Armenia':'armenio armenia','Kazajistán':'kazajo kazaja','Luxemburgo':'luxemburgues luxemburguesa','Letonia':'leton letona','Lituania':'lituano lituana','Estonia':'estonio estonia','República Dominicana':'dominicano dominicana','Senegal':'senegales senegalesa','Jamaica':'jamaiquino jamaiquina jamaicano jamaicana','Filipinas':'filipino filipina','Tailandia':'tailandes tailandesa','Indonesia':'indonesio indonesia'}
sports_terms={'fútbol':['futbolista','futbol'], 'atletismo':['atleta','atletismo'], 'tenis':['tenista','tenis'], 'ajedrez':['ajedrecista','ajedrez'], 'boxeo':['boxeador','boxeadora','boxeo'], 'ciclismo en ruta':['ciclista de ruta','ciclismo de ruta','ciclismo en ruta'], 'natación':['nadador','nadadora','natacion'], 'automovilismo':['automovilismo','piloto de automovilismo','piloto de carreras'], 'baloncesto':['baloncesto','baloncestista'], 'halterofilia':['halterofilia','halterofilo','halterofila'], 'esgrima':['esgrima','esgrimista'], 'golf':['golfista','golf'], 'judo':['judoca','judoka','judo'], 'ciclismo en pista':['ciclista de pista','ciclismo en pista'], 'gimnasia artística':['gimnasia artistica','gimnasta artistico','gimnasta artistica']}
def article_match(q):
 p=CACHE/'articles'/(q['src']+'.json')
 if not p.exists():return None
 a=json.load(open(p));text=a.get('text','')
 if not text:return None
 lead=words(text[:750]);first=words(text[:450]);answer=q['o'][q['a']];t=q['topic']
 matched=False
 if t in ('ciudad','isla','montana','futbol','serie','futbolista','tenista','piloto'):
  terms=[answer]+demonyms.get(answer,'').split()
  matched=any(words(x) in first for x in terms)
  # A country or demonym in a lead is meaningful only if a competing choice is absent.
  for x in q['o']:
   if x==answer:continue
   if any(words(k) in first for k in [x]+demonyms.get(x,'').split()):matched=False
 elif t=='deportista':
  matched=any(words(x) in first for x in sports_terms.get(answer,[answer]))
 elif t in ('cuadro','escultura','libro','director','escritor','cientifico'):
  matched=words(answer) in first
 elif spec[t]['kind']=='year':
  matched=words(answer) in first and not any(words(x) in first for x in q['o'] if x!=answer)
 if matched:
  from urllib.parse import quote
  return 'https://es.wikipedia.org/wiki/'+quote(a['title'].replace(' ','_'))
 return None
if not PRELIMINARY:
 for c,qs in out.items():
  new=[]
  for q in qs:
   a=byid[q['id']]
   if a['referencias']=='Wikidata sin referencia externa enlazada':
    corroborated=article_match(q)
    if corroborated:
     a.update(referencias='Wikidata + artículo enciclopédico (coincidencia explícita en introducción)',fuente=corroborated)
    elif q['topic']=='capital' and 'GeoNames:' in a['evidencia'] and simple(a['evidencia'].split('GeoNames: ')[1])==simple(q['o'][q['a']]):
     a.update(referencias='GeoNames + Wikidata',fuente='https://download.geonames.org/export/dump/countryInfo.txt')
    else:
     a.update(estado='retirada',pregunta_final='',respuesta_final='',nota=a['nota']+'; falta contrastación adicional de una afirmación sin referencia')
     continue
   new.append(q)
  out[c]=new
 # Fill sports up to >1,000 with candidates whose underlying Wikidata statements cite an external URL
 # or a stated source, and whose fresh values match the original snapshot. Do not use the removed ones.
 already={q['id'] for q in BANK['dep']};seen={norm(q['q']) for q in out['dep']}
 backups=collections.defaultdict(list)
 for f in CACHE.glob('backup-*.json'):
  t=f.stem.split('-')[1]
  for r in map(flat,json.load(open(f))):backups[t,qid(r['item'])].append(r)
 candidates=[]
 for (t,id),rr in backups.items():
  selected=preferred(rr);values={r['val'] for r in selected}
  if len(values)!=1 or not any(r['hasref']=='true' for r in selected):continue
  if t+'-'+id in already or not raw[t,id]:continue
  rr0=raw[t,id];r=selected[0]
  if r['val'] not in {x['value']['value'] for x in rr0}:continue
  label=r.get('label',rr0[0]['itemLabel']['value'])
  if not label or len(label)>90 or re.search(r'\b(caquita|poponejo|felicitaciones|mandanga)\b',label,re.I):continue
  if t=='deportista':
   answer=val(r);group=sport_group
   if 'rock' in answer.lower():continue
   prompt=f'¿Cuál de estos deportes practicó o practica {label}?'
   banned={val(x) for x in rr};pool=sorted(pools[t])
  else:
   if not safe_country(r):continue
   answer=canon(val(r));group=lambda x:norm(canon(x));banned={canon(val(x)) for x in rr}
   if len({canon(val(x)) for x in rr if safe_country(x)})>1:continue
   pool=sorted(country_names[t]-disputed)
   prompt=f'¿En cuál de estos países tiene o tuvo su sede el club de fútbol {label}?' if t=='futbol' else f'¿De cuál de estos países tiene o tuvo ciudadanía {label}?'
   # Exclude if the independent description explicitly contradicts sport occupation.
  if norm(prompt) in seen or len(norm(answer))>=3 and re.search(r'(?<!\w)'+re.escape(norm(answer))+r'(?!\w)',norm(prompt)):continue
  rng.shuffle(pool);q=dict(id=t+'-'+id,q=prompt,o=[answer],a=0,src=id,topic=t,pop=int(rr0[0]['links']['value']))
  if not clean_options(q,answer,banned,pool,group=group):continue
  rng.shuffle(q['o']);q['a']=q['o'].index(answer)
  candidates.append((q['pop'],q,selected[0]))
 # Use only the number needed to keep the category safely over 1,000.
 for _,q,r in sorted(candidates,key=lambda x:(-x[0],x[1]['id'])):
  if len(out['dep'])>=1120:break
  if norm(q['q']) in seen:continue
  seen.add(norm(q['q']));out['dep'].append(q)
  a=dict(id=q['id'],categoria='dep',tema=q['topic'],pregunta_original='',respuesta_original='',estado='añadida',pregunta_final=q['q'],respuesta_final=q['o'][q['a']],evidencia=val(r),fuente='https://www.wikidata.org/wiki/'+q['src'],referencias='Wikidata con URL de referencia o fuente indicada',nota='repuesto contrastado con captura y declaración actual referenciada')
  audit.append(a);byid[q['id']]=a
 print('repuestos disponibles',len(candidates))

# Source link optional for independent evidence, while keeping original QID.
for c,qs in out.items():
 for q in qs:
  a=byid[q['id']]
  if a['fuente'] and 'wikidata.org/wiki/' not in a['fuente']:q['sourceUrl']=a['fuente']
assert sum(map(len,BANK.values()))==sum(a['estado']!='añadida' for a in audit)
assert len({a['id'] for a in audit})==len(audit)
assert all(len(qs)>1000 for qs in out.values()),{c:len(qs) for c,qs in out.items()}
print('original',sum(map(len,BANK.values())),'final',sum(map(len,out.values())),{c:len(qs) for c,qs in out.items()})
print(collections.Counter(a['estado'] for a in audit))
print('referencias',collections.Counter(a['referencias'] for a in audit if a['estado']!='retirada'))
print('retiradas',collections.Counter(a['nota'].split(';')[-1].strip() for a in audit if a['estado']=='retirada'))
final_byid={q['id']:q for qs in out.values() for q in qs}
for a in audit:
 q=final_byid.get(a['id']);a['alternativas_finales']=json.dumps(q['o'],ensure_ascii=False) if q else '';a['indice_correcto']=q['a'] if q else ''
dest=CACHE/'preliminary.csv' if PRELIMINARY else ROOT/'data/question-audit.csv'
with dest.open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(audit[0]));w.writeheader();w.writerows(audit)
for name in ([] if PRELIMINARY else ['questions.json','questions.js']):
 data=json.dumps(out,ensure_ascii=False,separators=(',',':'))
 (ROOT/'data'/name).write_text(data if name.endswith('.json') else 'window.TRIVIA_BANK='+data+';\n')
