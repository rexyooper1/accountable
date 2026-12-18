// Shared sample data, formatting and chart helpers for the Accountable mockups.
// Figures are illustrative; "today" is 17 Dec 2026.

const TODAY = new Date('2026-12-17T12:00:00');

const STAGES = [
  { key: 'new', name: 'New', color: '#06D6A0', text: '#05866A', tint: '#E0F8F1', ink: '#073B4C', prob: 10 },
  { key: 'qualified', name: 'Qualified', color: '#FFC145', text: '#8A6100', tint: '#FFF3D6', ink: '#073B4C', prob: 25 },
  { key: 'proposal', name: 'Proposal', color: '#F78C6B', text: '#A84A2E', tint: '#FDE8E1', ink: '#073B4C', prob: 50 },
  { key: 'negotiation', name: 'Negotiation', color: '#118AB2', text: '#0E6F8F', tint: '#DDEFF6', ink: '#FFFFFF', prob: 75 },
  { key: 'won', name: 'Won', color: '#073B4C', text: '#073B4C', tint: '#E2EAED', ink: '#FFFFFF', prob: 100 },
  { key: 'lost', name: 'Lost', color: '#EF476F', text: '#C22A50', tint: '#FDE4EA', ink: '#FFFFFF', prob: 0 },
];
const OPEN = ['new', 'qualified', 'proposal', 'negotiation'];
const stage = k => STAGES.find(s => s.key === k);

const DEALS = [
  ['Warehouse scanners', 'Halvorsen Logistics', 'Priya Nair', 'new', 48000, 10, '2027-03-15'],
  ['Clinic rollout, phase 1', 'Meridian Health Group', 'Sam Whitfield', 'new', 92000, 10, '2027-05-20'],
  ['Fleet tracking pilot', 'Corvid Freight', 'Lena Brandt', 'new', 36000, 15, '2027-04-30'],
  ['Annual support renewal', 'Brightwater Dental', 'Tom Okafor', 'new', 12500, 10, '2027-02-01'],
  ['Online ordering', 'Pepper & Pine Bakery', 'Ana Sousa', 'new', 8400, 10, '2026-12-10'],
  ['ERP integration', 'Kestrel Manufacturing', 'Joel Haddad', 'qualified', 125000, 25, '2027-02-28'],
  ['Store refit', 'Lumen Home', 'Maya Lindqvist', 'qualified', 64000, 25, '2027-01-31'],
  ['Data migration', 'Northgate Credit Union', 'Ruth Adeyemi', 'qualified', 38500, 30, '2026-12-05'],
  ['Staff training', 'Bluefin Hotels', 'Carlos Mendez', 'qualified', 22000, 25, '2027-01-15'],
  ['Patient portal', 'Meridian Health Group', 'Sam Whitfield', 'proposal', 148000, 50, '2026-12-12'],
  ['Booking system', 'Bluefin Hotels', 'Carlos Mendez', 'proposal', 86000, 50, '2027-01-20'],
  ['Quality dashboards', 'Kestrel Manufacturing', 'Joel Haddad', 'proposal', 54000, 50, '2027-02-10'],
  ['Route planning', 'Halvorsen Logistics', 'Priya Nair', 'proposal', 41000, 60, '2027-01-08'],
  ['Network upgrade', 'Northgate Credit Union', 'Ruth Adeyemi', 'negotiation', 112000, 75, '2026-12-31'],
  ['Loyalty app', 'Lumen Home', 'Maya Lindqvist', 'negotiation', 67500, 75, '2027-01-12'],
  ['Cold store sensors', 'Corvid Freight', 'Lena Brandt', 'negotiation', 29800, 80, '2026-12-15'],
  ['POS terminals', 'Brightwater Dental', 'Tom Okafor', 'won', 31500, 100, '2026-12-03'],
  ['Website rebuild', 'Pepper & Pine Bakery', 'Ana Sousa', 'won', 14200, 100, '2026-12-09'],
  ['Warehouse Wi-Fi', 'Halvorsen Logistics', 'Priya Nair', 'won', 46000, 100, '2026-11-12'],
  ['Payroll setup', 'Lumen Home', 'Maya Lindqvist', 'won', 18800, 100, '2026-11-24'],
  ['Security audit', 'Northgate Credit Union', 'Ruth Adeyemi', 'won', 27500, 100, '2026-10-30'],
  ['Card readers', 'Bluefin Hotels', 'Carlos Mendez', 'won', 22300, 100, '2026-10-14'],
  ['CRM migration', 'Kestrel Manufacturing', 'Joel Haddad', 'lost', 58000, 0, '2026-12-02'],
  ['Kiosk trial', 'Bluefin Hotels', 'Carlos Mendez', 'lost', 16500, 0, '2026-11-18'],
  ['Analytics retainer', 'Meridian Health Group', 'Sam Whitfield', 'lost', 40000, 0, '2026-10-21'],
].map(([name, org, contact, st, value, prob, close]) => {
  const d = { name, org, contact, stage: st, value, prob, close: new Date(close + 'T12:00:00') };
  d.expected = value * prob / 100;
  d.late = OPEN.includes(st) && d.close < TODAY;
  return d;
});

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const REVENUE = [38200, 29500, 52100, 44700, 36900, 61400, 57300, 48600, 70200, 49800, 64800, 45700];
const WON_N = [2, 1, 3, 2, 2, 3, 3, 2, 4, 2, 2, 2];
const LOST_N = [1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 1, 1];

// Value reaching each stage (furthest stage reached, from stage-change history; concern 2)
const FUNNEL = [
  { key: 'new', value: 2140000 }, { key: 'qualified', value: 1612000 }, { key: 'proposal', value: 1198000 },
  { key: 'negotiation', value: 842000 }, { key: 'won', value: 599200 },
];

const FOLLOWUPS = [
  { text: 'Call Ruth about data migration scope', who: 'Data migration', kind: 'deal', due: '2026-12-09' },
  { text: 'Send revised quote for the patient portal', who: 'Patient portal', kind: 'deal', due: '2026-12-12' },
  { text: 'Check in about the ordering site', who: 'Ana Sousa', kind: 'contact', due: '2026-12-14' },
  { text: 'Confirm sensor count per cold store', who: 'Cold store sensors', kind: 'deal', due: '2026-12-16' },
  { text: 'Book an ERP demo with the plant team', who: 'ERP integration', kind: 'deal', due: '2026-12-18' },
  { text: 'Follow up on the booking proposal', who: 'Carlos Mendez', kind: 'contact', due: '2026-12-22' },
  { text: 'Remind Tom the support plan renews', who: 'Annual support renewal', kind: 'deal', due: '2027-01-05' },
].map(f => ({ ...f, due: new Date(f.due + 'T12:00:00'), over: new Date(f.due + 'T12:00:00') < TODAY }));

const ACTIVITY = [
  { type: 'stage', text: 'Moved from Proposal to Negotiation', who: 'Network upgrade', when: '2 hours ago' },
  { type: 'call', text: 'Wants the loyalty app live by March', who: 'Maya Lindqvist', when: '4 hours ago' },
  { type: 'email', text: 'Sent the route planning proposal', who: 'Priya Nair', when: 'Yesterday' },
  { type: 'note', text: 'Joel prefers calls on Thursdays', who: 'Joel Haddad', when: 'Yesterday' },
  { type: 'stage', text: 'Moved from Negotiation to Won', who: 'Website rebuild', when: '8 days ago' },
  { type: 'call', text: 'Asked for two references before signing', who: 'Ruth Adeyemi', when: '9 days ago' },
  { type: 'email', text: 'Shared pricing for 40 terminals', who: 'Tom Okafor', when: '12 days ago' },
  { type: 'stage', text: 'Moved from Proposal to Lost', who: 'CRM migration', when: '15 days ago' },
  { type: 'note', text: 'Budget approved for Q1, sign-off in January', who: 'Kestrel Manufacturing', when: '16 days ago' },
  { type: 'call', text: 'Intro call, three sites to start', who: 'Sam Whitfield', when: '18 days ago' },
];

// Formatting (spec.md "Wording")
const money = v => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);
const compact = v => v === 0 ? '$0' : v >= 1e6 ? '$' + (+(v / 1e6).toFixed(2)) + 'M' : '$' + Math.round(v / 1000) + 'K';
const dateStr = d => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const shortDate = d => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const pct = v => Math.round(v) + '%';

// Totals
const inStage = k => DEALS.filter(d => d.stage === k);
const sum = (arr, f) => arr.reduce((a, d) => a + f(d), 0);
const openDeals = DEALS.filter(d => OPEN.includes(d.stage));
const TOTALS = {
  openCount: openDeals.length,
  openValue: sum(openDeals, d => d.value),
  expected: sum(openDeals, d => d.expected),
  wonThisMonth: REVENUE[11],
  winRate: sum(WON_N, x => x) / (sum(WON_N, x => x) + sum(LOST_N, x => x)) * 100,
  overdue: FOLLOWUPS.filter(f => f.over).length,
  wonYear: sum(REVENUE, x => x),
};
const stageTotals = k => { const ds = inStage(k); return { count: ds.length, value: sum(ds, d => d.value), expected: sum(ds, d => d.expected) }; };

// Icons (stroke icons, 24 grid)
const ICON = {
  dashboard: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  pipeline: '<path d="M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v6h-4z"/>',
  deals: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  contacts: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5"/>',
  organizations: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
  note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
};
const icon = (k, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICON[k]}</svg>`;
const ACT_STYLE = {
  call: { bg: 'var(--sea-tint)', fg: 'var(--sea-text)', label: 'Call' },
  email: { bg: 'var(--cer-tint)', fg: 'var(--cer-text)', label: 'Email' },
  note: { bg: 'var(--mari-tint)', fg: 'var(--mari-text)', label: 'Note' },
  stage: { bg: 'var(--mid-tint)', fg: 'var(--mid)', label: 'Stage' },
};

function sidebar(active, cls = '') {
  const items = ['Dashboard', 'Pipeline', 'Deals', 'Contacts', 'Organizations'];
  return `<aside class="side ${cls}">
    <div class="wordmark"><b><i>${icon('check', 'style="width:14px;height:14px;color:#073B4C;stroke-width:3"')}</i>Accountable</b><span>Sales, in order.</span></div>
    <nav class="nav">${items.map(n => `<a class="${n.toLowerCase() === active ? 'on' : ''}" href="#">${icon(n.toLowerCase())}${n}</a>`).join('')}</nav>
    <div class="foot">Wednesday, 17 Dec 2026</div>
  </aside>`;
}

// Charts
function niceMax(m) {
  const p = Math.pow(10, Math.floor(Math.log10(m)));
  for (const f of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (f * p >= m) return f * p;
  return 10 * p;
}

function lineChart({ w = 640, h = 240, values, labels, color = '#06D6A0', id = 'lc', ticks = 4, padL = 52 }) {
  const pad = { l: padL, r: 14, t: 14, b: 28 };
  const max = niceMax(Math.max(...values) * 1.08);
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const x = i => pad.l + iw * i / (values.length - 1);
  const y = v => pad.t + ih * (1 - v / max);
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%">
    <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
  for (let i = 0; i <= ticks; i++) {
    const v = max * i / ticks;
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="#E6EDEF"/><text x="${pad.l - 10}" y="${y(v) + 4}" text-anchor="end">${compact(v)}</text>`;
  }
  labels.forEach((l, i) => s += `<text x="${x(i)}" y="${h - 6}" text-anchor="middle">${l}</text>`);
  const pts = values.map((v, i) => [x(i), y(v)]);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  s += `<path d="${path} L${x(values.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z" fill="url(#${id})"/>`;
  s += `<path d="${path}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>`;
  pts.forEach((p, i) => {
    const last = i === pts.length - 1;
    s += `<circle cx="${p[0]}" cy="${p[1]}" r="${last ? 5 : 3.5}" fill="${last ? color : '#fff'}" stroke="${color}" stroke-width="2"><title>${labels[i]}: ${money(values[i])}</title></circle>`;
  });
  return s + '</svg>';
}

function groupedBars({ w = 420, h = 240, series, labels, ticks = 3, padL = 30, gap = 3 }) {
  const pad = { l: padL, r: 8, t: 14, b: 28 };
  const max = Math.max(...series.flatMap(s => s.values));
  const top = Math.ceil(max / ticks) * ticks;
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const slot = iw / labels.length, bw = Math.min(11, (slot - 8 - gap) / series.length);
  const y = v => pad.t + ih * (1 - v / top);
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%">`;
  for (let i = 0; i <= ticks; i++) {
    const v = top * i / ticks;
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="#E6EDEF"/><text x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  }
  labels.forEach((l, i) => {
    const cx = pad.l + slot * i + slot / 2;
    const gw = bw * series.length + gap * (series.length - 1);
    series.forEach((se, j) => {
      const v = se.values[i], bx = cx - gw / 2 + j * (bw + gap);
      s += `<rect x="${bx}" y="${y(v)}" width="${bw}" height="${y(0) - y(v)}" rx="3" fill="${se.color}"><title>${l}: ${v} ${se.name.toLowerCase()}</title></rect>`;
    });
    s += `<text x="${cx}" y="${h - 6}" text-anchor="middle">${l}</text>`;
  });
  return s + '</svg>';
}

function followupRow(f, compactRow = false) {
  return `<div class="fu">
    <span class="tick"></span>
    <div class="fu-body"><div class="fu-text">${f.text}</div>
      <div class="fu-meta"><a class="link" href="#">${f.who}</a>${compactRow ? '' : ` <span class="muted">· ${f.kind}</span>`}</div></div>
    <span class="due ${f.over ? 'over' : 'soon'}">${f.over ? 'Overdue · ' : ''}${shortDate(f.due)}</span>
  </div>`;
}

function activityRow(a) {
  const st = ACT_STYLE[a.type];
  return `<div class="act">
    <span class="icon" style="background:${st.bg};color:${st.fg}">${icon(a.type)}</span>
    <div class="act-body"><div class="act-text">${a.text}</div><a class="link" href="#">${a.who}</a></div>
    <span class="muted act-when">${a.when}</span>
  </div>`;
}
