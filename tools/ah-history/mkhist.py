import json,sys
d=json.load(open('tools/ah-history/raw.json'));cur=json.load(open('assets/data/ah-industry-data.json'))
codes={r[0] for x in cur['lines'] for r in x['r']}
mk={};yrs=set()
for k,v in d['mkt'].items():
    m,y=k.split('|'); mk.setdefault(m,{})[int(y)]=v; yrs.add(int(y))
y0,y1=min(yrs),max(yrs)
def arr(dct):
    a=[]
    for y in range(y0,y1+1):
        v=dct.get(y) or dct.get(str(y))
        a.append([int(v[0]),round(v[1],2) if v[1] is not None else None] if v and v[0] is not None else 0)
    while a and a[-1]==0: a.pop()
    return a
# 2021 product line and company figures are left out: in the 2021 edition many carriers' line figures fell 90 percent or more
# and recovered in 2022, consistent with the NAIC's warning about filings under the revised 2021 exhibit. Market totals for 2021 come from later editions.
DROP={2021}
def arr_l(dct):
    return arr({y:v for y,v in dct.items() if int(y) not in DROP})
out={'y0':y0,'y1':y1,'editions':sorted({2009,2010,2011,2012,2013,2014,2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025}),
 'dropped':sorted(DROP),'mkt':{m:arr(v) for m,v in mk.items()},
 'line':{k:arr_l(v) for k,v in d['lineT'].items() if k in {x['m']+'|'+x['l'] for x in cur['lines']}},
 'co':{}}
for k,v in d['co'].items():
    o={c:arr_l(s) for c,s in v.items()}
    if o: out['co'][k]=o
s=json.dumps(out,separators=(',',':'))
open('assets/data/ah-industry-history.json','w').write(s)
print(len(s)//1024,'KB',y0,y1,len(out['line']),'lines',sum(len(v) for v in out['co'].values()),'company series')
print(out['mkt']['All markets'])
