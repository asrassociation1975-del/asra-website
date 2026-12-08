// Collects every state, district and territory insurance department page from the NAIC and writes data/insurance-departments.json.
// Run by .github/workflows/refresh-insurance-departments.yml once a month. Needs: npm install jsdom
import { JSDOM } from 'jsdom';
import { createRequire } from 'module';
import fs from 'fs';

const require = createRequire(import.meta.url);
const { extract } = require('./naic-extract.js');

const BASE = 'https://content.naic.org';
const LIST = BASE + '/state-insurance-departments';
const UA = 'Mozilla/5.0 (compatible; ASRA monthly refresh; +https://www.asrassociation.com)';
const CODES = {
  'Alabama': 'AL', 'Alaska': 'AK', 'American Samoa': 'AS', 'Arizona': 'AZ', 'Arkansas': 'AR', 'California': 'CA', 'Colorado': 'CO',
  'Connecticut': 'CT', 'Delaware': 'DE', 'District of Columbia': 'DC', 'Florida': 'FL', 'Georgia': 'GA', 'Guam': 'GU', 'Hawaii': 'HI',
  'Idaho': 'ID', 'Illinois': 'IL', 'Indiana': 'IN', 'Iowa': 'IA', 'Kansas': 'KS', 'Kentucky': 'KY', 'Louisiana': 'LA', 'Maine': 'ME',
  'Maryland': 'MD', 'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN', 'Mississippi': 'MS', 'Missouri': 'MO', 'Montana': 'MT',
  'Nebraska': 'NE', 'Nevada': 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC',
  'North Dakota': 'ND', 'Northern Mariana Islands': 'MP', 'Ohio': 'OH', 'Oklahoma': 'OK', 'Oregon': 'OR', 'Pennsylvania': 'PA',
  'Puerto Rico': 'PR', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', 'Tennessee': 'TN', 'Texas': 'TX', 'Utah': 'UT',
  'Vermont': 'VT', 'Virgin Islands': 'VI', 'Virginia': 'VA', 'Washington': 'WA', 'West Virginia': 'WV', 'Wisconsin': 'WI', 'Wyoming': 'WY'
};
const TERRITORIES = ['American Samoa', 'Guam', 'Northern Mariana Islands', 'Puerto Rico', 'Virgin Islands'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 4) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html' } });
      if (r.ok) return await r.text();
      last = new Error('HTTP ' + r.status + ' for ' + url);
    } catch (e) { last = e; }
    await sleep(2000 * (i + 1));
  }
  throw last;
}

function clean(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u;
  if (u.startsWith('/')) return BASE + u;
  return 'http://' + u;
}

const listDoc = new JSDOM(await get(LIST)).window.document;
const ids = [...listDoc.querySelectorAll('#edit-field-contact-state-department-target-id option')]
  .filter((o) => o.value && o.value !== 'All').map((o) => [o.value, o.textContent.trim()]);

const complaint = {};
for (const sel of listDoc.querySelectorAll('select')) {
  const sec = sel.closest('section');
  const h = sec && sec.querySelector('h2');
  if (h && /File a Complaint/i.test(h.textContent)) {
    for (const o of sel.options) if (o.value && /^https?:/i.test(o.value)) complaint[o.textContent.trim()] = o.value;
  }
}
console.log('Jurisdictions listed:', ids.length, 'Complaint links:', Object.keys(complaint).length);

const out = [];
for (const [id, name] of ids) {
  const url = LIST + '?field_contact_state_department_target_id=' + id;
  const doc = new JSDOM(await get(url)).window.document;
  const rec = extract(doc);
  if (!rec || rec.state !== name) throw new Error('Could not read the page for ' + name);
  out.push({
    code: CODES[name] || '',
    state: name,
    kind: name === 'District of Columbia' ? 'District' : TERRITORIES.includes(name) ? 'Territory' : 'State',
    department: rec.department,
    commissioner: rec.commissioner,
    title: rec.title,
    zone: rec.zone,
    website: clean(rec.website),
    phone: rec.phone,
    fax: rec.fax,
    streetAddress: rec.streetAddress,
    mailingName: rec.mailingName,
    mailingAddress: rec.mailingAddress,
    complaintUrl: clean(complaint[name]),
    careersUrl: clean(rec.careersUrl),
    bio: rec.bio,
    sourceUrl: url
  });
  await sleep(600);
}

const bad = out.filter((r) => !r.commissioner || !r.department || !r.phone || !r.streetAddress);
if (out.length < 54 || bad.length > 3) {
  console.error('Refusing to save. Jurisdictions read:', out.length, 'Incomplete:', bad.map((r) => r.state).join(', '));
  process.exit(1);
}
out.sort((a, b) => a.state.localeCompare(b.state));
const prev = fs.existsSync('data/insurance-departments.json') ? JSON.parse(fs.readFileSync('data/insurance-departments.json', 'utf8')) : null;
const same = prev && JSON.stringify(prev.states) === JSON.stringify(out);
const file = { source: 'National Association of Insurance Commissioners (NAIC)', sourceUrl: LIST, checked: new Date().toISOString().slice(0, 10), updated: same ? prev.updated : new Date().toISOString().slice(0, 10), states: out };
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/insurance-departments.json', JSON.stringify(file));
console.log('Saved', out.length, 'jurisdictions.', same ? 'No changes from last time.' : 'Changes found.');
