import re
from parse import n
MK={'individual':'Individual','group':'Group','other':'Other','(individual':'All markets','total':'All markets'}
def trend(y):
    L=open(f'txt/{y}.txt',encoding='utf-8',errors='ignore').read().split('\n')
    out={};mk=None;started=False
    for l in L:
        m=re.match(r'^\s*Grand Total\s+(\S+)',l,re.I)
        if m and not re.search(r'\d{3},',l):
            w=m.group(1).lower(); mk=MK.get(w,MK.get(w.strip('('),None))
            if w.startswith('(') : mk='All markets'
            started=True; continue
        r=re.match(r'^\s*(20\d\d)\s+(.*)$',l)
        if r and mk and started:
            t=[x for x in r.group(2).replace('$',' ').split()]
            if len(t)>=4:
                k=(mk,int(r.group(1)))
                v=[n(t[0]),n(t[1]),n(t[2]),n(t[3])]
                if k not in out and None not in v and ',' in t[0]: out[k]=v
        if started and len(out)>=16 and 'NAIC' in l: break
        if 'Figure 1' in l and started and out: break
    return out
if __name__=='__main__':
    import sys
    for y in sys.argv[1:]:
        t=trend(y); print(y,len(t),sorted(set(k[1] for k in t)),sorted(set(k[0] for k in t)))
