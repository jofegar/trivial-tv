#!/usr/bin/env python3
import pathlib,urllib.request
cache=pathlib.Path('data/audit-cache');cache.mkdir(exist_ok=True)
for path,url in {
 'periodic.csv':'https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV',
 'iso4217.xml':'https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml',
 'countryInfo.txt':'https://download.geonames.org/export/dump/countryInfo.txt'
}.items():
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'TrivialTV/2.2 quiz audit (github.com/jofegar/trivial-tv)'}),timeout=30) as f:
  (cache/path).write_bytes(f.read())
