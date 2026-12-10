"""Add a new NAIC edition to the A&H Industry Data history.

Run after assets/data/ah-industry-data.json has been refreshed to the new edition
(its "year" field is the new data year). From the repo root:

    python3 tools/ah-history/append_year.py

What it does, using only figures already in the two JSON files:
  * product line totals and company rows for the new year come from ah-industry-data.json
  * Individual, Group and Other market totals come from that file's five year "trend"
    table; overlapping years are replaced, because the newest edition wins
  * All markets is recalculated as Individual + Group + Other for every year
  * the 2021 product line and company gap stays in place (see the note in mkhist.py)
It refuses to run if the new year is not exactly one year after the last year in the
history, so a skipped or repeated edition is caught.
"""
import json,sys
R='assets/data/'
cur=json.load(open(R+'ah-industry-data.json'))
H=json.load(open(R+'ah-industry-history.json'))
Y=cur['year']
if Y==H['y1']: sys.exit(f'History already ends with {Y}. Nothing to add.')
if Y!=H['y1']+1: sys.exit(f'History ends with {H["y1"]} but the data file is {Y}. Add editions one year at a time.')
H['y1']=Y; idx=Y-H['y0']
def put(a,v):
    while len(a)<idx: a.append(0)
    a.append(v)
for x in cur['lines']:
    k=x['m']+'|'+x['l']
    put(H['line'].setdefault(k,[]),[int(x['t'][0]),round(x['t'][1],2)])
    co=H['co'].setdefault(k,{})
    for r in x['r']:
        put(co.setdefault(str(r[0]),[]),[int(r[2]),round(r[3],2)])
mk={}
for t in cur['trend']:
    if t[0]=='All markets': continue
    a=H['mkt'][t[0]]
    while len(a)<=t[1]-H['y0']: a.append(0)
    a[t[1]-H['y0']]=[int(t[2]),round((t[3]+t[4])/t[2]*100,2)]
allm=[]
for i in range(Y-H['y0']+1):
    parts=[H['mkt'][m][i] if i<len(H['mkt'][m]) else 0 for m in ('Individual','Group','Other')]
    if all(parts):
        p=sum(x[0] for x in parts); c=sum(x[0]*x[1]/100 for x in parts)
        allm.append([p,round(c/p*100,2)])
    else: allm.append(0)
H['mkt']['All markets']=allm
H['editions']=sorted(set(H['editions'])|{Y})
json.dump(H,open(R+'ah-industry-history.json','w'),separators=(',',':'))
print('History now runs',H['y0'],'to',Y)
