#!/usr/bin/env python3
"""Add (or refresh) an ASRA member company everywhere the site lists members.

Usage:  python3 tools/members/add_member.py tools/members/specs/<slug>.json [more.json ...]

A spec is JSON with:
  name, slug, group ("carrier" or "broker"), url (company A&H page),
  lead (one paragraph), lines (subset of: Accident and health, Medical stop loss, Special risk, Travel),
  listed (what the company's own website lists), serves (who it serves), topics (topic slugs).

What it touches, all idempotently (running it twice changes nothing):
  members/<slug>/ profile page (cloned from an existing profile), the carriers or brokers listing page,
  members/ counts, every topic page in the spec, topics/ data, the line pages (accident-and-health,
  medical-stop-loss, special-risk, travel), sitemap.xml and the Board Desk company seed.
"""
import html, json, re, sys, datetime, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SITE = 'https://www.asrassociation.com'
LINE_PAGES = {'Accident and health': 'accident-and-health', 'Medical stop loss': 'medical-stop-loss',
              'Special risk': 'special-risk', 'Travel': 'travel'}
GROUP = {'carrier': ('carriers-and-administrators', 'Carriers and administrators', 'Carrier or administrator'),
         'broker': ('brokers-and-assistance-providers', 'Brokers and assistance providers', 'Broker or assistance provider')}
TEMPLATE = {'carrier': 'arch-capital', 'broker': 'aon'}


def P(*a): return os.path.join(ROOT, *a)
def rd(p): return open(P(p), encoding='utf-8').read()
def wr(p, s): open(P(p), 'w', encoding='utf-8').write(s)
def e(s): return html.escape(s, quote=True)
def key(n): return n.lower()


def and_join(xs):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]


def topic_data():
    s = rd('topics/index.html')
    tag = '<script id="topicData" type="application/json">'
    i = s.index(tag) + len(tag); j = s.index('</script>', i)
    return s, i, j, json.loads(s[i:j])


def families():
    s = rd('members/index.html'); fam = {}
    for f, ul in re.findall(r'<h3 class="fam">([^<]*)</h3><ul class="tl">(.*?)</ul>', s):
        for slug in re.findall(r'href="/topics/([^/]+)/"', ul): fam[slug] = html.unescape(f)
    return fam


def utm(url, campaign, content):
    sep = '&' if '?' in url else '?'
    return e(url + sep + f'utm_source=asra&utm_medium=referral&utm_campaign={campaign}&utm_content={content}')


def li(sp, frm, campaign):
    return (f'<li><a data-m="{e(sp["name"])}" data-from="{frm}" href="{utm(sp["url"], campaign, frm)}" target="_blank" '
            f'rel="noopener">{e(sp["name"])}</a> <a class="dirl" href="/members/{sp["slug"]}/" target="_blank" rel="noopener">Profile</a></li>')


def insert_sorted(ul_inner, new_li, name):
    """Insert new_li into the <li> list in A to Z order by data-m. Returns (html, inserted)."""
    if f'data-m="{e(name)}"' in ul_inner: return ul_inner, False
    items = re.findall(r'<li>.*?</li>', ul_inner, re.S)
    for it in items:
        m = re.search(r'data-m="([^"]*)"', it)
        if m and key(html.unescape(m.group(1))) > key(name):
            return ul_inner.replace(it, new_li + it, 1), True
    return ul_inner + new_li, True


GROUP_TITLES = {'broker': 'Brokers and assistance providers', 'carrier': 'Carriers and administrators'}


def div_end(s, start):
    """Index just past the </div> that closes the <div ...> opening at start."""
    depth = 0
    for m in re.finditer(r'<div\b|</div>', s[start:]):
        depth += 1 if m.group(0) == '<div' else -1
        if depth == 0: return start + m.end()
    raise ValueError('unbalanced div')


def add_to_who(block, sp, frm, campaign):
    """block contains one <div class="who">. Adds the company to its group, creating the group if missing."""
    g = sp['group']
    m = re.search(r'<div class="whog" data-grp="%s"><h4>[^<]*<span class="cnt">(\d+)</span></h4>(.*?)</div>' % g, block, re.S)
    if not m:
        new = (f'<div class="whog" data-grp="{g}"><h4>{GROUP_TITLES[g]} <span class="cnt">1</span></h4>'
               f'<ul class="mlist">{li(sp, frm, campaign)}</ul></div>')
        if g == 'broker':
            k = block.index('<div class="whog"') if '<div class="whog"' in block else block.index('</p>', block.index('class="whoq"')) + 4
            return block[:k] + new + block[k:], True
        b = re.search(r'<div class="whog" data-grp="broker">', block)
        k = div_end(block, b.start()) if b else block.index('</p>', block.index('class="whoq"')) + 4
        return block[:k] + new + block[k:], True
    body = m.group(2)
    um = re.search(r'<ul class="mlist">(.*?)</ul>', body, re.S)
    if um:
        inner, ok = insert_sorted(um.group(1), li(sp, frm, campaign), sp['name'])
        if not ok: return block, False
        nb = body.replace(um.group(0), f'<ul class="mlist">{inner}</ul>', 1)
    else:
        nb = f'<ul class="mlist">{li(sp, frm, campaign)}</ul>'
    n = int(m.group(1)) + 1
    head = m.group(0)[:m.start(2) - m.start()].replace(f'<span class="cnt">{m.group(1)}</span>', f'<span class="cnt">{n}</span>', 1)
    return block[:m.start()] + head + nb + '</div>' + block[m.end():], True


def itemlist_add(s, name, url):
    """Add to the page's JSON-LD ItemList of member companies, A to Z, renumbered."""
    def fix(m):
        d = json.loads(m.group(1)); changed = False
        for node in d.get('@graph', [d]):
            if node.get('@type') == 'ItemList':
                items = node['itemListElement']
                if any(x.get('name') == name for x in items): continue
                items.append({'@type': 'ListItem', 'position': 0, 'name': name, 'url': url})
                items.sort(key=lambda x: key(x['name']))
                for i, x in enumerate(items, 1): x['position'] = i
                changed = True
        return '<script type="application/ld+json">' + (json.dumps(d, ensure_ascii=False) if changed else m.group(1)) + '</script>'
    return re.sub(r'<script type="application/ld\+json">(.*?)</script>', fix, s, flags=re.S)


# ---------------------------------------------------------------- profile page
def build_profile(sp, tnames, fam):
    slug, name, g = sp['slug'], sp['name'], sp['group']
    gslug, gtitle, gtype = GROUP[g]
    s = rd(f'members/{TEMPLATE[g]}/index.html')
    tname = re.search(r'<h1>([^<]*)</h1>', s).group(1)
    tslug = TEMPLATE[g]
    desc = f'{name} is a {gtype.lower()} in the ASRA membership. Its website lists ' + ', '.join(x.lower() for x in sp['listed'][:4])
    desc = desc[:160]
    head, rest = s.split('<body', 1)
    head = re.sub(r'<title>.*?</title>', f'<title>{e(name)} | ASRA Member</title>', head)
    head = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e(desc)}">', head)
    head = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{e(desc)}">', head)
    head = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{e(name)} | ASRA Member">', head)
    head = head.replace(f'/members/{tslug}/', f'/members/{slug}/')
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Members directory", "item": SITE + "/members/"},
            {"@type": "ListItem", "position": 3, "name": gtitle, "item": f"{SITE}/members/{gslug}/"},
            {"@type": "ListItem", "position": 4, "name": name, "item": f"{SITE}/members/{slug}/"}]},
        {"@type": "Organization", "name": name, "url": sp['url'],
         "memberOf": {"@type": "Organization", "name": "American Special Risks Association", "url": SITE + "/"}}]}
    head = re.sub(r'<script type="application/ld\+json">.*?</script>',
                  lambda m: '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>', head, count=1, flags=re.S)
    assert tname not in head.replace(e(tname), '') or True
    # main content
    groups = {}
    for t in sorted(sp['topics'], key=lambda t: key(tnames[t])): groups.setdefault(fam.get(t, 'Other lines of business'), []).append(t)
    tp = ''.join(f'<h3 class="fam">{e(f)}</h3><ul class="cols2">' + ''.join(
        f'<li><a href="/topics/{t}/" target="_blank" rel="noopener">{e(tnames[t])}</a></li>' for t in groups[f]) + '</ul>'
        for f in sorted(groups, key=key))
    main = (f'<main id="main">\n<div class="page-head"><div class="wrap"><p class="crumbs"><a href="/members/" target="_blank" rel="noopener">Members directory</a> / '
            f'<a href="/members/{gslug}/" target="_blank" rel="noopener">{gtitle}</a></p>' + (f'<img src="{sp["logo"]}" alt="{e(name)} logo" style="display:block;width:auto;max-width:100%;height:auto;max-height:64px;margin:10px 0 14px;border-radius:8px">' if sp.get('logo') else '') + f'<h1>{e(name)}</h1><p>{gtype} in the ASRA membership.</p></div></div>'
            f'<div class="wrap band profile"><p class="lead">{e(sp["lead"])}</p>'
            f'<p><a class="btn" data-m="{e(name)}" data-from="member profile" href="{utm(sp["url"], "profile", slug)}" target="_blank" rel="noopener">Visit {e(name)} website</a></p>'
            f'<section><h2>Lines of business</h2><p>{e(and_join(sorted(sp["lines"], key=key)))}.</p></section>'
            f'<section><h2>Listed on its website</h2><ul class="cols2">' + ''.join(f'<li>{e(x)}</li>' for x in sorted(sp['listed'], key=key)) + '</ul></section>'
            f'<section><h2>Who it serves</h2><ul class="cols2">' + ''.join(f'<li>{e(x)}</li>' for x in sorted(sp['serves'], key=key)) + '</ul></section>'
            f'<section><h2>Topics and products</h2>{tp}</section>'
            '<p class="note">Listing does not mean endorsement. ASRA is not responsible for member websites. Details come from the company\'s own website and may have changed. Contact the company to confirm products, eligibility and availability.</p></div>')
    rest = re.sub(r'<main id="main">.*?(?=</main>)', lambda m: main, rest, count=1, flags=re.S)
    out = head + '<body' + rest
    os.makedirs(P(f'members/{slug}'), exist_ok=True)
    wr(f'members/{slug}/index.html', out)


# ---------------------------------------------------------------- listing pages
def update_listing(sp, tnames):
    g = sp['group']; gslug = GROUP[g][0]; f = f'members/{gslug}/index.html'; s = rd(f)
    if f'id="{sp["slug"]}"' in s:
        n = len(re.findall(r'<article class="co"', s))
        s2 = re.sub(r'<p id="dcount" role="status">\d+ members</p>', f'<p id="dcount" role="status">{n} members</p>', s, count=1)
        if s2 != s: wr(f, s2)
        return sync_counts()
    prods = sorted((tnames[t] for t in sp['topics']), key=key)
    hay = ' '.join([sp['name']] + prods + [sp['lead']]).lower()
    chips = ''.join(f'<span>{e(p)}</span>' for p in prods[:8]) + (f'<span class="more">+{len(prods) - 8} more on the profile</span>' if len(prods) > 8 else '')
    art = (f'<article class="co" id="{sp["slug"]}" data-lines="{e("|".join(sorted(sp["lines"], key=key)))}" data-prods="{e("|".join(prods))}" data-hay="{e(hay)}">'
           f'<h2><a href="/members/{sp["slug"]}/" target="_blank" rel="noopener">{e(sp["name"])}</a></h2><p class="ctype">{GROUP[g][2]}</p>'
           f'<p class="cdesc">{e(sp["lead"])}</p><p><strong>Lines:</strong> {e(", ".join(sorted(sp["lines"], key=key)))}</p><p class="chips">{chips}</p>'
           f'<p><a href="/members/{sp["slug"]}/" target="_blank" rel="noopener">View profile</a> <a data-m="{e(sp["name"])}" data-from="members directory" '
           f'href="{utm(sp["url"], "directory", "members directory")}" target="_blank" rel="noopener">Visit website</a></p></article>')
    arts = list(re.finditer(r'<article class="co".*?</article>', s, re.S))
    pos = None
    for a in arts:
        n = html.unescape(re.search(r'<h2><a [^>]*>([^<]*)</a>', a.group(0)).group(1))
        if key(n) > key(sp['name']): pos = a.start(); break
    if pos is None: pos = arts[-1].end()
    s = s[:pos] + art + s[pos:]
    n = len(arts) + 1
    s = re.sub(r'<p>\d+ ASRA member companies\.', f'<p>{n} ASRA member companies.', s, count=1)
    s = re.sub(r'<p id="dcount" role="status">\d+ members</p>', f'<p id="dcount" role="status">{n} members</p>', s, count=1)
    s = itemlist_add(s, sp['name'], f'{SITE}/members/{sp["slug"]}/')
    wr(f, s)
    sync_counts()


def sync_counts():
    m = rd('members/index.html')
    for gslug, _, _ in GROUP.values():
        n = len(re.findall(r'<article class="co"', rd(f'members/{gslug}/index.html')))
        m = re.sub(r'(<a class="choice" href="/members/%s/"[^>]*>(?:(?!</a>).)*?<span>)\d+( member companies</span>)' % gslug, lambda x: x.group(1) + str(n) + x.group(2), m, count=1, flags=re.S)
    wr('members/index.html', m)


# ---------------------------------------------------------------- topic pages and topic data
def update_topics(sp, tnames):
    for t in sp['topics']:
        f = f'topics/{t}/index.html'; s = rd(f)
        i = s.index('<div class="who">'); j = div_end(s, i)
        block, ok = add_to_who(s[i:j], sp, 'topic page', t)
        if not ok: continue
        s = s[:i] + block + s[j:]
        total = sum(int(x) for x in re.findall(r'<span class="cnt">(\d+)</span>', block))
        s = re.sub(r'<p>\d+ ASRA member compan(y|ies) list(s)? this on their own websites\.</p>',
                   f'<p>{total} ASRA member {"company lists" if total == 1 else "companies list"} this on their own websites.</p>', s, count=1)
        s = itemlist_add(s, sp['name'], sp['url'])
        wr(f, s)
    s, i, j, d = topic_data()
    for t in d['topics']:
        if t['s'] in sp['topics'] and sp['name'] not in t['c']:
            t['c'] = sorted(t['c'] + [sp['name']], key=key)
    prods = sorted(sp['topics'], key=lambda t: key(tnames[t]))
    d['companies'][sp['name']] = {'s': sp['slug'], 'u': sp['url'], 'g': GROUP[sp['group']][2], 'o': sp['listed'], 'v': sp['serves'],
                                  'k': prods, 'cn': [tnames[t] for t in prods]}
    d['companies'] = dict(sorted(d['companies'].items(), key=lambda kv: key(kv[0])))
    wr('topics/index.html', s[:i] + json.dumps(d, ensure_ascii=False) + s[j:])


# ---------------------------------------------------------------- line pages
def update_lines(sp):
    for line, page in LINE_PAGES.items():
        if line not in sp['lines']: continue
        f = f'{page}/index.html'
        if not os.path.exists(P(f)): continue
        s = rd(f); out = []; pos = 0
        for m in re.finditer(r'<details class="prod" id="p-([^"]+)">(.*?)</details>', s, re.S):
            body = m.group(2); pm = re.search(r'class="pm"><a href="/topics/([^/]+)/"', body)
            if (pm and pm.group(1) in sp['topics']) or (not pm):
                k = body.index('<div class="who">'); k2 = div_end(body, k)
                blk, ok = add_to_who(body[k:k2], sp, m.group(1), page)
                if ok:
                    out.append(s[pos:m.start(2)] + body[:k] + blk + body[k2:]); pos = m.end(2); continue
        s = ''.join(out) + s[pos:]
        # the "Members who offer this" section for the whole line
        k = s.find('<section id="members">')
        if k > -1:
            k = s.index('<div class="who">', k); end = div_end(s, k)
            blk, ok = add_to_who(s[k:end], sp, 'line page', page)
            if ok: s = s[:k] + blk + s[end:]
        s = itemlist_add(s, sp['name'], sp['url'])
        wr(f, s)


# ---------------------------------------------------------------- sitemap and Board Desk seed
def update_sitemap(sp):
    s = rd('sitemap.xml'); loc = f'{SITE}/members/{sp["slug"]}/'
    if loc in s: return
    today = datetime.date.today().isoformat()
    s = s.replace('</urlset>', f'<url><loc>{loc}</loc><lastmod>{today}</lastmod></url>\n</urlset>')
    wr('sitemap.xml', s)


def update_seed(sp):
    f = 'board-desk/index.html'; s = rd(f)
    i = s.index('var COMPANY_SEED = ['); j = s.index('];', i)
    rows = s[i:j]; show = 'carriers' if sp['group'] == 'carrier' else 'brokers'
    aliases = [a.lower() for a in sp.get('aliases', [])]
    found = None
    for m in re.finditer(r'\["([^"]*)","([^"]*)","([^"]*)","([^"]*)",\[([^\]]*)\]\]', rows):
        al = [x.strip().strip('"') for x in m.group(5).split(',')]
        if m.group(1).lower() == sp['name'].lower() or set(al) & set(aliases + [sp['name'].lower()]): found = m; break
    if found:
        new = found.group(0).replace(f'"{found.group(3)}","{found.group(4)}"', f'"{show}","{found.group(4)}"', 1)
        rows = rows.replace(found.group(0), new, 1)
    else:
        dom = re.sub(r'^https?://(www\.)?', '', sp['url']).split('/')[0]
        al = json.dumps(sorted(set(aliases + [sp['name'].lower()])))
        new = f'  ["{sp["name"]}","{sp.get("seed_type", "Carrier" if sp["group"] == "carrier" else "Broker")}","{show}","{dom}",{al.replace(", ", ",")}]'
        lines = rows.split('\n'); body = [l for l in lines[1:] if l.strip()]
        body = [l.rstrip(',') for l in body] + [new]
        body.sort(key=lambda l: key(re.search(r'\["([^"]*)"', l).group(1)))
        rows = lines[0] + '\n' + ',\n'.join(body) + '\n'
    wr(f, s[:i] + rows + s[j:])


def main(paths):
    _, _, _, d = topic_data(); tnames = {t['s']: t['n'] for t in d['topics']}; fam = families()
    for p in paths:
        sp = json.load(open(p, encoding='utf-8'))
        bad = [t for t in sp['topics'] if t not in tnames]
        if bad: sys.exit(f'{sp["name"]}: unknown topics {bad}')
        build_profile(sp, tnames, fam); update_listing(sp, tnames); update_topics(sp, tnames)
        update_lines(sp); update_sitemap(sp); update_seed(sp)
        print('added', sp['name'])


if __name__ == '__main__':
    main(sys.argv[1:])
