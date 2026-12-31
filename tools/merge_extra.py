#!/usr/bin/env python3
"""Append verified supplemental question rows without changing existing items.
Usage: python tools/merge_extra.py /path/to/pack.json --category sci [--dry-run]
A pack may also be a category -> rows mapping, with --category omitted.
"""
import argparse,json,re,unicodedata
from pathlib import Path
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'data/questions.json'; EXTRA=ROOT/'data/extra-questions.json'; JS=ROOT/'data/extra-questions.js'
FIELDS={'id','q','o','a','src','topic','pop','sourceUrl'}
def norm(s):return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().casefold())
def read(p):return json.loads(Path(p).read_text(encoding='utf-8'))
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('packs',nargs='+');ap.add_argument('--category',choices=['geo','his','art','sci','ent','dep']);ap.add_argument('--dry-run',action='store_true');args=ap.parse_args()
 base=read(BASE);before=read(EXTRA);after={c:list(rows) for c,rows in before.items()}
 ids={q['id'] for rows in [*base.values(),*after.values()] for q in rows}
 prompts={norm(q['q']) for rows in [*base.values(),*after.values()] for q in rows}
 changes={c:0 for c in after}
 for path in args.packs:
  pack=read(path)
  if isinstance(pack,list):
   if not args.category:raise ValueError('List pack needs --category')
   pack={args.category:pack}
  if not isinstance(pack,dict):raise ValueError('Expected list or mapping')
  for c,rows in pack.items():
   if c not in after or not isinstance(rows,list):raise ValueError(f'Invalid category/rows {c}')
   for q in rows:
    if set(q)!=FIELDS or not isinstance(q['id'],str) or not q['id'].startswith('extra-'+c+'-') or q['id'] in ids:raise ValueError(f'Invalid or repeated ID/schema: {q}')
    if not isinstance(q['q'],str) or not norm(q['q']) or norm(q['q']) in prompts:raise ValueError(f'Repeated or invalid question: {q}')
    if not isinstance(q['o'],list) or len(q['o'])!=4 or any(not isinstance(x,str) or not norm(x) for x in q['o']) or len({norm(x) for x in q['o']})!=4 or type(q['a']) is not int or not 0<=q['a']<4:raise ValueError(f'Invalid options: {q}')
    u=urlparse(q['sourceUrl']); 
    if u.scheme!='https' or not u.netloc or not u.path or not q['src'] or not q['topic'] or type(q['pop']) is not int or q['pop']<0:raise ValueError(f'Invalid source/topic: {q}')
    ids.add(q['id']);prompts.add(norm(q['q']));after[c].append(q);changes[c]+=1
 for c in before:assert after[c][:len(before[c])]==before[c]
 print('New:',changes,'combined:',{c:len(base[c])+len(after[c]) for c in after})
 if args.dry_run:return
 payload=json.dumps(after,ensure_ascii=False,separators=(',',':'))
 for p,data in [(EXTRA,payload+'\n'),(JS,'window.TRIVIA_EXTRA = '+payload+';\n')]:
  tmp=p.with_suffix(p.suffix+'.tmp');tmp.write_text(data,encoding='utf-8');tmp.replace(p)
if __name__=='__main__':main()
