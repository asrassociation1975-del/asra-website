import json,sys,re
sys.path.insert(0,'.')
from statepage import parse
N='/tmp/reg/naic/sp%s.txt'
MODELS={'travel':('632','Travel Insurance Model Act (#632)','Summer 2026'),
 'utpa':('880','Unfair Trade Practices Act (#880)','Summer 2026'),
 'adv':('40','Advertisements of Accident and Sickness Insurance Model Regulation (#40)','Fall 2024'),
 'ms170':('170','Supplementary and Short-Term Health Insurance Minimum Standards Model Act (#170)','Spring 2021'),
 'ms171':('171','Model Regulation to Implement the Accident and Sickness Insurance Minimum Standards Model Act (#171)','Fall 2020'),
 'stoploss':('92','Stop Loss Insurance Model Act (#92)','Summer 2020')}
ABBR={'Alabama':'AL','Alaska':'AK','American Samoa':'AS','Arizona':'AZ','Arkansas':'AR','California':'CA','Colorado':'CO','Connecticut':'CT','Delaware':'DE','District of Columbia':'DC','Florida':'FL','Georgia':'GA','Guam':'GU','Hawaii':'HI','Idaho':'ID','Illinois':'IL','Indiana':'IN','Iowa':'IA','Kansas':'KS','Kentucky':'KY','Louisiana':'LA','Maine':'ME','Maryland':'MD','Massachusetts':'MA','Michigan':'MI','Minnesota':'MN','Mississippi':'MS','Missouri':'MO','Montana':'MT','Nebraska':'NE','Nevada':'NV','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND','Northern Marianas':'MP','Northern Mariana Islands':'MP','Ohio':'OH','Oklahoma':'OK','Oregon':'OR','Pennsylvania':'PA','Puerto Rico':'PR','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD','Tennessee':'TN','Texas':'TX','Utah':'UT','Vermont':'VT','Virgin Islands':'VI','U.S. Virgin Islands':'VI','Virginia':'VA','Washington':'WA','West Virginia':'WV','Wisconsin':'WI','Wyoming':'WY'}
out={}
missing=[]
for key,(num,title,ed) in MODELS.items():
    rows=parse(N%num)
    seen=set()
    for name,(ma,pv,ra) in rows.items():
        ab=ABBR.get(name)
        if not ab: missing.append((num,name)); continue
        seen.add(ab)
        nca='NO CURRENT ACTIVITY' in ma
        if nca: ma=ma.replace('NO CURRENT ACTIVITY','').strip()
        st='model' if ma else ('previous' if pv else ('related' if ra else 'none'))
        out.setdefault(ab,{})[key]={'s':st,'m':ma,'p':pv,'r':ra}
    if len(seen)!=56: print('COUNT',num,len(seen),sorted(set(ABBR.values())-seen))
print('unmatched names',missing)
from collections import Counter
for key in MODELS: print(key,Counter(v[key]['s'] for v in out.values()))
json.dump({'models':{k:{'num':v[0],'title':v[1],'edition':v[2],'url':'https://content.naic.org/sites/default/files/model-law-state-page-%s.pdf'%v[0]} for k,v in MODELS.items()},'st':out},open('naicstates.json','w'),indent=0)
