import re,sys,json
NAMES=None
def parse(path):
    L=open(path,encoding='utf-8',errors='ignore').read().split('\n')
    out={};cur=None;cols=None
    for l in L:
        if 'NAIC MEMBER' in l and 'MODEL ADOPTION' in l:
            cols=[l.index('NAIC MEMBER'),l.index('MODEL ADOPTION'),l.index('PREVIOUS VERSION'),l.index('RELATED ACTIVITY')]
            continue
        if cols is None: continue
        if re.search(r'©|NAIC Model Laws|^\s*ST-\d|MODEL ACT\s*$|MODEL REGULATION\s*$|^\s*\*',l):
            if '©' in l or 'NAIC Model Laws' in l: continue
        if not l.strip(): continue
        t=l.strip()
        if re.fullmatch(r'[A-Z][A-Z ,\-()&]+',t) and not re.search(r'ACTIVITY',t): continue
        if t.startswith('NAIC Model Laws') or t.startswith('©') or re.fullmatch(r'ST-\d+-\d+',t): continue
        # split into columns with tolerance: assign each text chunk to nearest column start
        chunks=[(m.start(),m.group()) for m in re.finditer(r'\S+(?: \S+)*',l)]
        segs=['','','','']
        for st,tx in chunks:
            c=max(i for i in range(4) if st>=cols[i]-3) if st>=cols[0]-3 else 0
            segs[c]=(segs[c]+' '+tx).strip()
        if segs[0] and not re.match(r'^[A-Z][a-z]',segs[0]) :
            segs[1]=(segs[0]+' '+segs[1]).strip();segs[0]=''
        if segs[0]:
            if cur and segs[0] in ('Columbia','Marianas','Islands','Mariana Islands') :
                v=out.pop(cur); cur=cur+' '+segs[0]; out[cur]=v
            else:
                cur=segs[0]; out.setdefault(cur,['','',''])
        if cur is None: continue
        for i in range(3):
            if segs[i+1]: out[cur][i]=(out[cur][i]+' '+segs[i+1]).strip()
    return out
if __name__=='__main__':
    o=parse(sys.argv[1])
    for k,v in o.items(): print(k,'|',v[0][:90],'|',v[1][:60],'|',v[2][:60])
