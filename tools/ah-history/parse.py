import re,sys,json,collections
def n(s):
    if s in ('N/A','NA') or set(s)<=set('*-'): return None
    s2=s.replace('$','').replace(',','').replace('%','')
    neg='(' in s2 or s2.startswith('-')
    s2=s2.replace('(','').replace(')','').lstrip('-')
    try: v=float(s2)
    except: return None
    return -v if neg else v
NUMTOK=re.compile(r'^\(?-?\$?\(?[\d,]*\.?\d+\)?%?\)?$|^N/A$|^NA$|^-+$|^\*+$')
_NT=NUMTOK
class _N:
    def match(self,t): return _NT.match(t) and (')' not in t or '(' in t)
NUMTOK=_N()
def tail(tokens):
    k=len(tokens)
    while k>0 and NUMTOK.match(tokens[k-1]): k-=1
    return tokens[:k],tokens[k:]
def parse(y):
    L=open(f'txt/{y}.txt',encoding='utf-8',errors='ignore').read().split('\n')
    out=collections.OrderedDict(); tot={}; cur=None; skipped=[]
    for i,l in enumerate(L):
        m=re.search(r'(Individual|Group|Other)(?: Business)?\s+Market Share by Line of Business',l)
        if m:
            mk=m.group(1); j=i+1; blk=[]
            while j<len(L) and j<i+15:
                if 'Number of Policies' in L[j] or re.match(r'^\s*Rank',L[j]): break
                if L[j].strip(): blk.append(L[j].strip())
                j+=1
            if not any('countrywide' in b.lower() for b in blk): cur=None; continue
            ln=re.sub(r'\s+',' ',blk[-1]) if blk else '?'
            ln=ln.replace('Ɵ','ti').replace('ﬁ','fi')
            cur=(mk,ln); out.setdefault(cur,{}); continue
        if cur is not None and (re.search(r'Market Share|Top 25|Statement Type',l) and 'by Line of Business' not in l):
            cur=None
        if cur is None: continue
        mt=re.match(r'^\s*(?:Grand )?Totals?\s+(.*)$',l)
        if mt:
            t=mt.group(1).split()
            if len(t)>=4 and cur not in tot: tot[cur]=[n(x) for x in t[:4]]
            continue
        r=re.match(r'^\s*(\d+)\s+(\d+)\s+(.*)$',l)
        if not r: continue
        name,tl=tail(r.group(3).split())
        if not name or len(tl) not in (5,6): 
            if len(tl)>=3: skipped.append(l)
            continue
        code=int(r.group(2))
        if code in out[cur]: continue
        prem,lr,pol,lives=[n(x) for x in tl[:4]]
        out[cur][code]=[code,' '.join(name),prem,lr,pol,lives]
    return out,tot,skipped
if __name__=='__main__':
    for y in sys.argv[1:]:
        o,t,s=parse(y)
        print('==',y,'tables',len(o),'rows',sum(len(v) for v in o.values()),'skipped',len(s),'totals',len(t))
        for x in s[:3]: print('   SKIP',x.strip()[:150])
        if len(sys.argv)==2:
            for k,v in o.items(): print('  ',k,len(v),t.get(k))
