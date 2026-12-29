import json,pathlib,re,unicodedata,collections
root=pathlib.Path(__file__).resolve().parents[1]
bank=json.loads((root/'data/questions.json').read_text())
assert set(bank)=={'geo','his','art','sci','ent','dep'}
assert (root/'data/questions.js').read_text()=='window.TRIVIA_BANK='+json.dumps(bank,ensure_ascii=False,separators=(',',':'))+';\n'
def norm(s):return re.sub(r'\W+',' ',unicodedata.normalize('NFKC',s).casefold()).strip()
ids=set(); total=0
for category,rows in bank.items():
 assert len(rows)>1000,(category,len(rows))
 prompts=set()
 for r in rows:
  assert r['id'] not in ids,r['id'];ids.add(r['id'])
  key=(norm(r['q']),r.get('visual',{}).get('code',''));assert key not in prompts,r['q'];prompts.add(key)
  assert r['q'].startswith('¿') and r['q'].endswith('?'),r
  assert len(r['o'])==4 and len({norm(x) for x in r['o']})==4,r
  assert all(x and not x.startswith(('http://','https://','_:')) for x in r['o']),r
  assert isinstance(r['a'],int) and 0<=r['a']<4,r
  assert re.fullmatch('Q[0-9]+',r['src']),r
  assert not any(re.fullmatch('Q[0-9]+',x) for x in r['o']),r
 print(category,len(rows),dict(collections.Counter(r['topic'] for r in rows)))
 total+=len(rows)
print('TOTAL',total,'válidas estructuralmente')
