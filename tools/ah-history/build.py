import re,json,collections,sys
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from parse import parse
from agg import agg
from trend import trend
def key(s):
    s=s.lower().replace('‐','-').replace('Ɵ','ti')
    s=re.sub(r'mul\s+ple','multiple',s); s=re.sub(r'discre\s+onary','discretionary',s); s=re.sub(r'associa\s+ons','associations',s)
    return re.sub(r'[^a-z0-9]','',s)
M={'Individual':{'comprehensivemajormedical':'Comprehensive major medical','shorttermmedical':'Short term medical','subtotalshorttermmedical2122':'Short term medical','subtotalshorttermmedical21':'Short term medical',
 'othermedicalnoncomprehensive':'Other medical (non comprehensive)','specifiednameddisease':'Specified or named disease','limitedbenefit':'Limited benefit','student':'Student',
 'accidentonlyoradd':'Accident only or AD&D','disabilityincomeshortterm':'Disability income short term','disabilityincomelongterm':'Disability income long term',
 'longtermcare':'Long term care','medicaresupplementmedigap':'Medicare supplement (Medigap)','dental':'Dental','statechildrenshealthinsuranceprogram':"Children's health insurance program",
 'medicare':'Medicare','medicaid':'Medicaid','medicarepartdstandalone':'Medicare Part D stand alone','vision':'Vision','otherindividualbusiness':'Other individual business'},
 'Group':{'comprehensivemajormedicalsubtotal':'Comprehensive major medical','specifiednameddisease':'Specified or named disease','limitedbenefit':'Limited benefit','student':'Student',
 'accidentonlyoradd':'Accident only or AD&D','disabilityincomeshortterm':'Disability income short term','disabilityincomelongterm':'Disability income long term','longtermcare':'Long term care',
 'medicaresupplementmedigap':'Medicare supplement (Medigap)','medicaresupplement':'Medicare supplement (Medigap)','federalemployeeshealthbenefitplans':'Federal employee health benefit plans',
 'tricare':'TRICARE','dental':'Dental','medicare':'Medicare','medicarepartdstandalone':'Medicare Part D stand alone','vision':'Vision','othergroupcare':'Other group care'},
 'Other':{'creditindividualandgroup':'Credit','credit':'Credit','stoplossexcessloss':'Stop loss or excess loss'}}
cur=json.load(open('assets/data/ah-industry-data.json'))
LK=[x['m']+'|'+x['l'] for x in cur['lines']]
YEARS=[2009,2010,2011,2012,2013,2014,2015,2016,2017,2018,2019,2020,2021,2022,2023,2024]
lineT=collections.defaultdict(dict); co=collections.defaultdict(lambda:collections.defaultdict(dict)); names={}
mkt={}; unmapped=collections.Counter(); report=[]
for y in YEARS:
    tabs,_,_=parse(y)
    for (m,l),rows in tabs.items():
        k=M.get(m,{}).get(key(l))
        if not k: unmapped[(m,l)]+=1; continue
        lk=m+'|'+k
        for code,r in rows.items():
            if r[2] is None: continue
            co[lk][code][y]=[round(r[2]),r[3]]
            names.setdefault(code,{})[y]=r[1]
    for (m,num,nm,v) in agg(y):
        if m not in M: continue
        if re.match(r'(with|without) contract',nm,re.I): continue
        k=M[m].get(key(nm))
        if k and v[0] is not None:
            lk=m+'|'+k
            if y not in lineT[lk]:
                lr=(v[1]+v[2])/v[0]*100 if v[0] and v[1] is not None and v[2] is not None else v[3]
                lineT[lk][y]=[round(v[0]),round(lr,2)]
    for (m,yy),v in trend(y).items():
        if m!='All markets': mkt[(m,yy)]=[round(v[0]),v[1]+v[2]]  # premium, claims plus reserve change; later editions overwrite
# 2025
for x in cur['lines']:
    lk=x['m']+'|'+x['l']; lineT[lk][2025]=[x['t'][0],x['t'][1]]
    for r in x['r']: co[lk][r[0]][2025]=[r[2],r[3]]
for t in cur['trend']:
    if t[0]!='All markets': mkt[(t[0],t[1])]=[t[2],t[3]+t[4]]
# all markets = individual + group + other, the same definition every year
for yy in sorted({k[1] for k in mkt}):
    parts=[mkt.get((m,yy)) for m in ('Individual','Group','Other')]
    if all(parts): mkt[('All markets',yy)]=[sum(p[0] for p in parts),sum(p[1] for p in parts)]
for k in list(mkt): mkt[k]=[mkt[k][0],round(mkt[k][1]/mkt[k][0]*100,2)]
print('unmapped',[k for k in unmapped if 'Employer' not in k[1] and 'employer' not in k[1]])
print('lines without history:',[k for k in LK if len(lineT[k])<2])
for k in LK: print(k, sorted(lineT[k]))
json.dump({'lineT':{k:v for k,v in lineT.items()},'co':{k:{c:v for c,v in d.items()} for k,d in co.items()},'mkt':{f'{a}|{b}':v for (a,b),v in mkt.items()},'names':names},open('tools/ah-history/raw.json','w'))
