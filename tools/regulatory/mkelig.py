import openpyxl,json,sys
sys.path.insert(0,'.')
from mkstates import ABBR
ABBR=dict(ABBR); ABBR['Northern Mariana Islands']='MP'
wb=openpyxl.load_workbook(sys.argv[1])
D={};SL={}
for sheet,kind in [('Group A&H by state','g'),('Blanket A&H by state','b')]:
    for r in wb[sheet].iter_rows(min_row=2,values_only=True):
        j,typ,line,cite,url,grp,note,sec=r
        if not j: continue
        k=ABBR[j]
        e=D.setdefault(k,{}).setdefault(kind,{'cite':cite,'url':url,'g':[]})
        if sec: e['n']=sec
        if grp and grp.startswith('No information found'):
            e['none']=True; e['url']=url if 'naic.org' not in (url or '') else e['url']
        else: e['g'].append([grp,note or ''])
MAP={'Specifically allowed':'permitted','No exclusion found':'no_exclusion','Limited':'limited','Closed':'excluded','No information found':'unknown'}
for r in wb['A&H surplus lines'].iter_rows(min_row=2,values_only=True):
    j,s,cite,url,note=r
    if not j: continue
    st=MAP[s]
    SL[ABBR[j]]={'status':st,'cite':cite,'url':None if st=='unknown' else url,'note':note or ''}
disc=[r[0].value for r in wb['Disclaimer'].iter_rows(min_row=2) if r[0].value]
out={'reviewed':'September 2026','D':D,'SL':SL,'TYPES':{},'disclaimer':disc}
json.dump(out,open('/home/claude/asra-website/assets/data/eligibility.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(D),'jurisdictions',sum(len(v.get('g',{}).get('g',[])) for v in D.values()),'group rows',sum(len(v.get('b',{}).get('g',[])) for v in D.values()),'blanket rows',len(SL),'SL')
print(D['MO']['b'],'\n',SL['GU'],'\n',D['NY']['b']['g'][-1])
