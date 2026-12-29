"""Verify every disposition and its relationship to the exact published bank."""
import csv,json,pathlib,collections,re
root=pathlib.Path(__file__).resolve().parents[1]
bank=json.loads((root/'data/questions.json').read_text())
audit=list(csv.DictReader((root/'data/question-audit.csv').open(encoding='utf-8-sig')))
byid={r['id']:r for r in audit}
assert len(audit)==len(byid)
assert sum(r['estado']!='añadida' for r in audit)==9375
active={q['id']:q for qs in bank.values() for q in qs}
assert set(active)=={r['id'] for r in audit if r['estado']!='retirada'}
for id,q in active.items():
 a=byid[id]
 assert a['pregunta_final']==q['q'],id
 assert a['respuesta_final']==q['o'][q['a']],id
 assert json.loads(a['alternativas_finales'])==q['o'],id
 assert int(a['indice_correcto'])==q['a'],id
 assert a['evidencia'] and a['referencias'] and a['fuente'].startswith('https://'),id
 assert a['referencias']!='Wikidata sin referencia externa enlazada',id
 if q.get('sourceUrl'):assert q['sourceUrl']==a['fuente'],id
assert all(r['nota'] for r in audit if r['estado']=='retirada')
assert all(len(qs)>1000 for qs in bank.values())
print('Auditoría coherente:',len(audit),'disposiciones,',len(active),'activas,',collections.Counter(r['estado'] for r in audit))
