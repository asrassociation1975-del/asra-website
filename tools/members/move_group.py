#!/usr/bin/env python3
"""Move a member company between directory groups everywhere on the site.
Usage: python3 tools/members/move_group.py "<Name>" <slug> carrier|broker
"""
import sys, re, json, glob, html
sys.path.insert(0, __import__('os').path.dirname(__file__))
import add_member as A

name, slug, to = sys.argv[1], sys.argv[2], sys.argv[3]
frm = 'broker' if to == 'carrier' else 'carrier'
en = A.e(name)

def pull(block):
    """Remove the company's <li> from the frm group in this who block; return (block, li or None)."""
    m = re.search(r'<div class="whog" data-grp="%s"><h4>[^<]*<span class="cnt">(\d+)</span></h4>(.*?)</div>' % frm, block, re.S)
    if not m: return block, None
    lm = re.search(r'<li><a data-m="%s".*?</li>' % re.escape(en), m.group(2), re.S)
    if not lm: return block, None
    body = m.group(2).replace(lm.group(0), '', 1)
    n = int(m.group(1)) - 1
    if '<li>' not in body: body = '<p>No members listed yet. <a href="/join/" target="_blank" rel="noopener">Join ASRA</a> to be listed.</p>'
    head = m.group(0)[:m.start(2) - m.start()].replace(f'<span class="cnt">{m.group(1)}</span>', f'<span class="cnt">{n}</span>', 1)
    return block[:m.start()] + head + body + '</div>' + block[m.end():], lm.group(0)

def put(block, li):
    sp = {'group': to, 'name': name, 'slug': slug, 'url': ''}
    orig = A.li
    A.li = lambda sp_, f, c: li
    try: return A.add_to_who(block, sp, '', '')[0]
    finally: A.li = orig

files = [f for f in glob.glob('**/index.html', recursive=True) if f'data-m="{en}"' in open(f).read() and not f.startswith('members/')]
for f in files:
    s = open(f).read(); out = []; pos = 0
    for m in re.finditer(r'<div class="who">', s):
        if m.start() < pos: continue
        end = A.div_end(s, m.start()); blk = s[m.start():end]
        nb, li = pull(blk)
        if li: nb = put(nb, li)
        out.append(s[pos:m.start()] + nb); pos = end
    open(f, 'w').write(''.join(out) + s[pos:])

# listing pages
G = A.GROUP
src = f'members/{G[frm][0]}/index.html'; dst = f'members/{G[to][0]}/index.html'
s = open(src).read(); am = re.search(r'<article class="co" id="%s".*?</article>' % re.escape(slug), s, re.S)
if am:
    art = am.group(0).replace(f'<p class="ctype">{G[frm][2]}</p>', f'<p class="ctype">{G[to][2]}</p>')
    s = s.replace(am.group(0), '', 1)
    def drop(m):
        d = json.loads(m.group(1))
        for node in d.get('@graph', [d]):
            if node.get('@type') == 'ItemList':
                node['itemListElement'] = [x for x in node['itemListElement'] if x['name'] != name]
                for i, x in enumerate(node['itemListElement'], 1): x['position'] = i
        return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + '</script>'
    s = re.sub(r'<script type="application/ld\+json">(.*?)</script>', drop, s, flags=re.S)
    n = len(re.findall(r'<article class="co"', s))
    s = re.sub(r'<p>\d+ ASRA member companies\.', f'<p>{n} ASRA member companies.', s, count=1)
    s = re.sub(r'<p id="dcount" role="status">\d+ members</p>', f'<p id="dcount" role="status">{n} members</p>', s, count=1)
    open(src, 'w').write(s)
    d = open(dst).read(); arts = list(re.finditer(r'<article class="co".*?</article>', d, re.S)); p = arts[-1].end()
    for a in arts:
        nm = html.unescape(re.search(r'<h2><a [^>]*>([^<]*)</a>', a.group(0)).group(1))
        if A.key(nm) > A.key(name): p = a.start(); break
    d = d[:p] + art + d[p:]
    n = len(re.findall(r'<article class="co"', d))
    d = re.sub(r'<p>\d+ ASRA member companies\.', f'<p>{n} ASRA member companies.', d, count=1)
    d = re.sub(r'<p id="dcount" role="status">\d+ members</p>', f'<p id="dcount" role="status">{n} members</p>', d, count=1)
    d = A.itemlist_add(d, name, f'{A.SITE}/members/{slug}/')
    open(dst, 'w').write(d)
A.sync_counts()

# profile page
f = f'members/{slug}/index.html'; s = open(f).read()
s = s.replace(f'/members/{G[frm][0]}/', f'/members/{G[to][0]}/').replace(f'>{G[frm][1]}</a>', f'>{G[to][1]}</a>')
s = s.replace(f'"name": "{G[frm][1]}"', f'"name": "{G[to][1]}"').replace(f'<p>{G[frm][2]} in the ASRA membership.</p>', f'<p>{G[to][2]} in the ASRA membership.</p>')
s = s.replace(f'is a {G[frm][2].lower()} in the ASRA', f'is a {G[to][2].lower()} in the ASRA')
open(f, 'w').write(s)

# topic data and Board Desk seed
s, i, j, d = A.topic_data(); d['companies'][name]['g'] = G[to][2]
open('topics/index.html', 'w').write(s[:i] + json.dumps(d, ensure_ascii=False) + s[j:])
b = open('board-desk/index.html').read()
want = 'carriers' if to == 'carrier' else 'brokers'
b = re.sub(r'(\["%s","[^"]*",")(\w*)(")' % re.escape(name), lambda m: m.group(1) + want + m.group(3), b, count=1)
open('board-desk/index.html', 'w').write(b)
print('moved', name, 'to', to, 'in', len(files), 'pages')
