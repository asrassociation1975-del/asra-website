import re,sys
from parse import n,tail
def agg(y):
    L=open(f'txt/{y}.txt',encoding='utf-8',errors='ignore').read().split('\n')
    st=[i for i,l in enumerate(L) if re.search(r'Aggregated? Totals? for All Statement Types',l,re.I) and 'countrywide' in ' '.join(L[i:i+4]).lower()]
    if not st: return None
    i=st[0]; mk=None; out=[]; parent=None
    for l in L[i:i+500]:
        u=l.upper()
        if 'INDIVIDUAL BUSINESS' in u and re.match(r'^\s*A\.',l): mk='Individual'
        elif 'GROUP BUSINESS' in u and re.match(r'^\s*B\.',l): mk='Group'
        elif 'OTHER BUSINESS' in u and re.match(r'^\s*C\.',l): mk='Other'
        elif 'TOTAL BUSINESS' in u and re.match(r'^\s*D\.',l): mk='Total'
        s=re.sub(r'^\s*\.\s*','',l)
        r=re.match(r'^\s*(\d+(?:\.\d+)?)\.?\s+(.*)$',s)
        if r and mk:
            name,tl=tail(r.group(2).split())
            name=' '.join(name)
            if len(tl)>=5:
                if re.match(r'(With|Without) contract reserves',name,re.I): continue
                if name.lower()=='subtotal' and parent: name=parent
                out.append((mk,r.group(1),name,[n(x) for x in tl]))
            elif not tl and name: parent=name
        if mk=='Total' and re.search(r'Grand Total Individual, Group',l): break
    return out
if __name__=='__main__':
    for y in sys.argv[1:]:
        a=agg(y); print('==',y, None if a is None else len(a))
        if a and len(sys.argv)==2:
            for x in a: print(x[0],x[1],x[2],x[3][:2],x[3][3])
        elif a:
            print([(x[0],x[3][0]) for x in a if 'Grand' in x[2]])
