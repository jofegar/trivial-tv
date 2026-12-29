#!/usr/bin/env python3
"""Build a local image bank from Wikidata and explicitly licensed Wikimedia Commons assets."""
import datetime,json,urllib.parse,urllib.request,urllib.error,concurrent.futures,io,html,re,unicodedata,time,random,hashlib
from pathlib import Path
from PIL import Image,ImageOps
BASE=Path(__file__).resolve().parents[1]
ROOT=BASE/'data/pictures';ROOT.mkdir(exist_ok=True)
CACHE=Path('/tmp/trivial-pictures-cache');CACHE.mkdir(exist_ok=True)
H={'User-Agent':'TrivialTV/3.3 open educational game - rights-checked images','Accept':'*/*'}
def req(url,kind='data',retries=2):
 key=CACHE/(kind+'-'+hashlib.sha256(url.encode()).hexdigest())
 if key.exists():return key.read_bytes()
 for a in range(retries+1):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers=H),timeout=17) as r:
    d=r.read();key.write_bytes(d);return d
  except Exception as e:
   if a>=retries:raise
   if isinstance(e, urllib.error.HTTPError) and e.code == 429:
    try: wait=float(e.headers.get('Retry-After','10'))
    except ValueError: wait=15
    print('Rate limit, waiting',wait,'seconds',flush=True);time.sleep(max(wait,10))
   else:time.sleep(1+a)
def api(host,params):
 return json.loads(req('https://'+host+'/w/api.php?'+urllib.parse.urlencode(params),'json'))
def batches(xs,n):return [xs[i:i+n] for i in range(0,len(xs),n)]
def fetch_entities(rows):
 ids='|'.join(q['src'] for q in rows)
 try:
  e=api('www.wikidata.org',{'action':'wbgetentities','ids':ids,'props':'claims|labels','languages':'en|es','format':'json'})['entities']
  out=[]
  for q in rows:
   ent=e.get(q['src'],{});p18=ent.get('claims',{}).get('P18',[])
   if not p18:continue
   p18=[x for x in p18 if x.get('rank')!='deprecated' and 'datavalue' in x.get('mainsnak',{})]
   if not p18:continue
   p18.sort(key=lambda x:x.get('rank')!='preferred')
   sn=p18[0]
   name=sn['mainsnak']['datavalue']['value']
   if not name.lower().endswith(('.jpg','.jpeg','.png','.tif','.tiff','.webp')):continue
   creator_ids=list(dict.fromkeys(x['mainsnak']['datavalue']['value']['id'] for x in ent.get('claims',{}).get('P170',[]) if x.get('rank')!='deprecated' and 'datavalue' in x.get('mainsnak',{}) and isinstance(x['mainsnak']['datavalue']['value'],dict) and 'id' in x['mainsnak']['datavalue']['value'])) if q['topic']=='cuadro' else []
   out.append(dict(q=q,file=name,creator_ids=creator_ids,entity_label=ent.get('labels',{}).get('es',ent.get('labels',{}).get('en',{})).get('value',''),image_claim=sn.get('id','')))
  return out
 except Exception as e: print('Entity error',ids,e,flush=True);return []
def clean(s):return re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]*>',' ',str(s)))).strip()
def norm(s):return unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().casefold()
def keyname(s):return norm(s).replace('_',' ').strip()
def info_batch(rows):
 try:
  names='|'.join('File:'+r['file'] for r in rows)
  result=api('commons.wikimedia.org',{'action':'query','format':'json','titles':names,'redirects':'1','prop':'imageinfo','iilimit':'1','iiprop':'url|extmetadata|mime','iiurlwidth':'640','iiextmetadatafilter':'LicenseShortName|LicenseUrl|UsageTerms|Artist|Credit|Copyrighted|ImageDescription|Restrictions'})
  mapping={keyname(p['title']):p for p in result['query']['pages'].values() if 'imageinfo' in p}
  for n in result.get('query',{}).get('normalized',[])+result.get('query',{}).get('redirects',[]):
   if keyname(n['to']) in mapping: mapping[keyname(n['from'])]=mapping[keyname(n['to'])]
  out=[]
  for r in rows:
   page=mapping.get(keyname('File:'+r['file']));
   if not page:continue
   info=page['imageinfo'][0]
   if not info.get('thumburl'):continue
   meta=info.get('extmetadata',{})
   def m(k):return clean(meta.get(k,{}).get('value',''))
   lic=m('LicenseShortName');cp=m('Copyrighted');artist=m('Artist');licurl=m('LicenseUrl');licurl='https:'+licurl if licurl.startswith('//') else re.sub(r'^http://creativecommons\.org/', 'https://creativecommons.org/',licurl);title=page['title']
   if m('Restrictions'):continue
   if r['q']['topic']=='cuadro':
    if lic!='Public domain' or cp!='False':continue
    answer=r['q']['o'][r['q']['a']]
    # The audited item's P18 association identifies this exact painting. Cross-check
    # creator text independently against the audited answer; avoid mismatched file.
    tokens=[t for t in re.findall('[a-z]+',norm(answer)) if len(t)>=4]
    if not any(t in norm(artist) for t in tokens):continue
   else:
    if lic=='Public domain':
     if cp!='False':continue
    elif lic.startswith(('CC BY ','CC BY-SA ','CC0')):
     if not licurl or not artist:continue
    else:continue
   if not artist:continue
   r.update({'license':lic,'license_url':licurl or ('https://creativecommons.org/publicdomain/mark/1.0/' if lic=='Public domain' else ''),'copyrighted':cp,'artist':artist,'file_title':title,'source_url':info['descriptionurl'],'thumb_url':info['thumburl'],'credit_detail':m('Credit')[:800],'description':m('ImageDescription')[:500]})
   out.append(r)
  return out
 except Exception as e: print('Commons error',e,flush=True);return []
def artist_death_evidence(rows):
    """Use a conservative 80-year post-mortem threshold (Spain's older works rule)."""
    creators=list(dict.fromkeys(x for r in rows for x in r.get('creator_ids',[])))
    evidence={}
    for group in batches(creators,30):
        try:
            resp=api('www.wikidata.org',{'action':'wbgetentities','ids':'|'.join(group),'props':'claims|labels','languages':'en|es','format':'json'})
        except Exception as exc:
            print('Artist verification failed:',exc,flush=True)
            continue
        for artist,e in resp.get('entities',{}).items():
            years=[]
            for claim in e.get('claims',{}).get('P570',[]):
                if claim.get('rank')=='deprecated':continue
                value=claim.get('mainsnak',{}).get('datavalue',{}).get('value',{})
                if not value.get('time') or value.get('precision',0)<9:continue
                try: years.append(int(value['time'].split('-')[0]))
                except ValueError: pass
            if years:
                evidence[artist]={'name':e.get('labels',{}).get('es',e.get('labels',{}).get('en',{})).get('value',''),'death_year':max(years),'source_url':'https://www.wikidata.org/wiki/'+artist}
    return evidence

def download(r):
 q=r['q']; filename=q['id']+'.jpg';dest=ROOT/filename
 try:
  d=req(r['thumb_url'],'image',1)
  im=Image.open(io.BytesIO(d));im=ImageOps.exif_transpose(im);im.thumbnail((720,720),Image.Resampling.LANCZOS)
  if min(im.size)<150: return None
  if im.mode!='RGB':
   if 'A' in im.getbands():
    bg=Image.new('RGB',im.size,(243,240,230));bg.paste(im,mask=im.getchannel('A'));im=bg
   else:im=im.convert('RGB')
  im.save(dest,'JPEG',quality=84,optimize=True)
  r['local']='data/pictures/'+filename;r['width'],r['height']=im.size;r['bytes']=dest.stat().st_size
  print(q['topic'],filename,r['license'],r['bytes'],flush=True)
  return r
 except Exception as e: print('Download fail',q['id'],str(e),flush=True);return None
bank=json.load(open(BASE/'data/questions.json'))
paint=sorted([q for q in bank['art'] if q['topic']=='cuadro' and q['id'] not in {'cuadro-Q334138'}],key=lambda x:-x['pop'])[:210]
geo=sorted([q for q in bank['geo'] if q['topic']=='montana'],key=lambda x:-x['pop'])[:60]
sci=sorted([q for q in bank['sci'] if q['topic']=='especie'],key=lambda x:-x['pop'])[:60]
rows=paint+geo+sci
print('Candidates',len(rows),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
 entities=[x for a in pool.map(fetch_entities,batches(rows,20)) for x in a]
 print('Entities',len(entities),flush=True)
 infos=[]
 # Respect rate limits by avoiding concurrent metadata calls. Keep three cached batches.
 batches_to_fetch=batches(entities[:45],15)+batches([e for e in entities[45:] if e['q']['topic']=='cuadro'][:115],35)+batches([e for e in entities if e['q']['topic']=='montana'][:35],35)+batches([e for e in entities if e['q']['topic']=='especie'][:35],35)
 for batch in batches_to_fetch:
  infos.extend(info_batch(batch));print('Licensed so far',len(infos),flush=True);time.sleep(1)
 evidence=artist_death_evidence([r for r in infos if r['q']['topic']=='cuadro'])
 cutoff=datetime.datetime.now(datetime.timezone.utc).year-81
 eligible=[]
 for row in infos:
  if row['q']['topic']=='cuadro':
   artists=row.get('creator_ids',[])
   if not artists or not all(a in evidence and evidence[a]['death_year']<=cutoff for a in artists):continue
   row['creators']=[{'id':a,**evidence[a]} for a in artists]
  eligible.append(row)
 infos=eligible
 print('Licensed',len(infos),flush=True)
 # Limit by category; prefer popular questions and high-quality images.
 selected=[]
 for topic,count in [('cuadro',100),('montana',25),('especie',25)]:
  group=[x for x in infos if x['q']['topic']==topic]
  selected.extend(group[:count+10])
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as dp:
  results=[r for r in dp.map(download,selected) if r]
 kept=[]
 for topic,count in [('cuadro',100),('montana',25),('especie',25)]:
  group=[x for x in results if x['q']['topic']==topic]
  kept.extend(group[:count])
  for x in group[count:]: (BASE/x['local']).unlink(missing_ok=True)
print('Final',len(kept),flush=True)
manifest=[]
pictures={}
for r in kept:
 q=r.pop('q')
 rec=dict(question_id=q['id'],wikidata=q['src'],subject=r['entity_label'],answer=q['o'][q['a']],**r)
 manifest.append(rec)
 artist=r['artist']
 credit=f'{artist} · {r["license"]} · Wikimedia Commons (imagen redimensionada)'
 pictures[q['id']]={'type':'image','src':r['local'],'credit':credit,'sourceUrl':r['source_url'],'licenseUrl':r['license_url'],'width':r['width'],'height':r['height']}
(BASE/'data/pictures.js').write_text('/* Rights-checked image associations; see pictures/manifest.json. */\nwindow.TRIVIA_PICTURES = '+json.dumps(pictures,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
(ROOT/'manifest.json').write_text(json.dumps({'source':'Wikidata P18 original item + Wikimedia Commons imageinfo license metadata, obtained '+datetime.datetime.now(datetime.timezone.utc).date().isoformat(),'images':manifest},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
