// CoMax prototype links.
// Rewires every clickable element on the Screens page to the screen it opens in the real app
// (routes from src/shell/nav.ts and the Link targets in src/portals). Safe to run any number of times:
// it removes the links and hotspots it made before and builds them again.

const report = { links: [], unmatched: [], errors: [], hotspots: 0, navSeen: 0 };
const fail = (where, e) => report.errors.push(where + ': ' + (e && e.message ? e.message : String(e)));

/* ---------- helpers ---------- */

const MC = new Map();
async function cacheMains(root) {
  for (const i of root.findAllWithCriteria({ types: ['INSTANCE'] })) {
    if (MC.has(i.id)) continue;
    try {
      MC.set(i.id, await i.getMainComponentAsync());
    } catch (e) {}
  }
}
const KINDS = ['Nav item', 'Tab item', 'Segment', 'Button', 'List row', 'Stat tile', 'Note', 'Toast'];
function kindOf(inst) {
  const mc = MC.get(inst.id);
  let k = '';
  try {
    if (mc) k = mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.name : mc.name;
  } catch (e) {}
  if (KINDS.includes(k)) return k;
  // Fall back to the layer name, which Figma sets to the component name.
  const byName = KINDS.find((n) => inst.name === n || inst.name.startsWith(n + ' ') || inst.name.startsWith(n + ','));
  return byName || k;
}
const textsOf = (n) => (n.type === 'TEXT' ? [n] : 'findAll' in n ? n.findAll((x) => x.type === 'TEXT') : []);
const labelOf = (n) => textsOf(n).map((t) => t.characters.trim()).filter(Boolean).join(' ');
const matches = (rule, text) => (rule instanceof RegExp ? rule.test(text) : text.startsWith(rule) || text.includes(rule));

function roleOf(name) {
  const n = name.toLowerCase();
  if (n.includes('organizer')) return 'organizer';
  if (n.includes('judge')) return 'judge';
  if (n.includes('coordinator')) return 'coordinator';
  if (n.includes('participant') || n.includes('scan mode')) return 'participant';
  return 'public';
}

/* ---------- where things go (mirrors the app's routes) ---------- */

const PUBLIC = 'Public / Event page';
const SIGN_IN = 'Sign in (demo)';

// Sidebar items: /o, /j, /p, /c routes.
const NAV = {
  organizer: {
    Overview: 'Organizer / Overview', Registrations: 'Organizer / Registrations', Teams: 'Organizer / Teams',
    'Stages and scoring': 'Organizer / Stages and scoring', Judging: 'Organizer / Judging · Assignments',
    Results: 'Organizer / Results', Attendance: 'Organizer / Attendance', History: 'Organizer / History and audit log',
    Settings: 'Organizer / Settings', 'Public event page': PUBLIC,
  },
  judge: { 'My queue': 'Judge / My queue', Corrections: 'Judge / Corrections', 'Similarity flags': 'Judge / Similarity compare', 'Public event page': PUBLIC },
  participant: {
    Home: 'Participant / Home', Rounds: 'Participant / Rounds', 'Digital ID': 'Participant / Digital ID',
    Schedule: 'Participant / Schedule', Results: 'Participant / Results', 'Public event page': PUBLIC,
  },
  coordinator: { Overview: 'Coordinator / Overview', Teams: 'Coordinator / Teams and consent', 'Check in': 'Coordinator / Check in', 'Public event page': PUBLIC },
};

// Phone tab bars: same routes as the sidebar, phone frame where one exists.
const TABS = {
  organizer: { Overview: 'Mobile / Organizer overview', Registrations: 'Organizer / Registrations', Judging: 'Organizer / Judging · Assignments', Results: 'Organizer / Results' },
  participant: { Home: 'Participant / Home', Rounds: 'Participant / Rounds', ID: 'Mobile / Participant digital ID', Results: 'Participant / Results' },
  judge: { Queue: 'Judge / My queue', Corrections: 'Judge / Corrections', Similarity: 'Judge / Similarity compare' },
  coordinator: { Overview: 'Coordinator / Overview', Teams: 'Mobile / Coordinator teams', Check: 'Coordinator / Check in' },
};

// Buttons, list rows and stat tiles, per screen. First match wins.
// Buttons that act on the page they are on (Save, Verify, Approve, Export, ...) stay on that page in the app,
// so they are left without a link on purpose.
const SCREEN = {
  'Organizer / Overview': [
    ['Results and release', 'Organizer / Results'], ['Edit stages', 'Organizer / Stages and scoring'],
    ['Allocation', 'Organizer / Category allocation'], ['Open judging', 'Organizer / Judging · Assignments'],
    ['Audit log', 'Organizer / History and audit log'], ['Public page', PUBLIC],
    [/institutions? waiting/i, 'Organizer / Registrations'], [/waiting for you/i, 'Organizer / Registrations'],
    [/mark corrections?/i, 'Organizer / Judging · Corrections'], [/member changes?/i, 'Organizer / Teams'],
    [/similarity flags?/i, 'Organizer / Judging · Assignments'], [/guardian/i, 'Organizer / Registrations'],
    [/requested/i, 'Organizer / Judging · Corrections'], [/locked|approved|released|verified/i, 'Organizer / History and audit log'],
  ],
  'Organizer / Teams': [[/member change/i, 'Organizer / Teams']],
  'Judge / My queue': [[/^Start|^Continue|^Next team|^Score/i, 'Judge / Evaluate team'], [/Team |Byte Club/, 'Judge / Evaluate team']],
  'Judge / Evaluate team': [['Your queue', 'Judge / My queue']],
  'Judge / Corrections': [],
  'Judge / Similarity compare': [],
  [SIGN_IN]: [['View the Spring', PUBLIC]],
  'Participant / Home': [['All rounds', 'Participant / Rounds'], ['Digital ID', 'Participant / Digital ID'], [/^Schedule/, 'Participant / Schedule'], [/pass|show my id/i, 'Participant / Digital ID']],
  'Participant / Rounds': [[/practice/i, 'Participant / Coding round (practice)'], [/tests|start|open round|enter/i, 'Participant / Coding round (practice)']],
  'Participant / Coding round (practice)': [[/^Rounds/, 'Participant / Rounds']],
  'Participant / Digital ID': [[/scan mode|full screen/i, 'Mobile / Scan mode (full screen QR)']],
  'Coordinator / Overview': [
    ['Manage', 'Coordinator / Teams and consent'], [/^Check in/, 'Coordinator / Check in'], [/check in for/i, 'Coordinator / Check in'],
    [/guardi/i, 'Coordinator / Teams and consent'], [/member change/i, 'Coordinator / Teams and consent'], [/^[A-Z]{2} |Team /, 'Coordinator / Teams and consent'],
  ],
  [PUBLIC]: [['Organizer sign in', SIGN_IN], [/^Sign in/, SIGN_IN]],
  'Mobile / Organizer overview': [[/presentations|session/i, 'Organizer / Attendance']],
  'Mobile / Participant digital ID': [[/scan|full screen|show/i, 'Mobile / Scan mode (full screen QR)']],
  'Mobile / Coordinator teams': [],
};

// Segmented tabs that switch screens (others filter the same screen).
const SEGMENTS = {
  organizer: [['All teams', 'Organizer / Teams'], ['Category allocation', 'Organizer / Category allocation'], ['Member changes', 'Organizer / Teams'], ['Assignments', 'Organizer / Judging · Assignments'], ['Corrections', 'Organizer / Judging · Corrections']],
};

// Sign in demo accounts.
const ROLE_HOME = [
  [/^chief judge|^judge/i, 'Judge / My queue'], [/^organi[sz]er/i, 'Organizer / Overview'],
  [/^participant/i, 'Participant / Home'], [/^coordinator|^teacher/i, 'Coordinator / Overview'],
];

/* ---------- transitions ---------- */

const dissolve = { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.24 };
const smart = { type: 'SMART_ANIMATE', easing: { type: 'GENTLE' }, duration: 0.45 };
const push = { type: 'MOVE_IN', direction: 'LEFT', matchLayers: false, easing: { type: 'EASE_OUT' }, duration: 0.3 };

/* ---------- run ---------- */

async function main() {
  const page = figma.root.children.find((p) => p.name === 'Screens');
  if (!page) throw new Error('Open the CoMax Wireframes file first');
  await page.loadAsync();
  // Components live on their own page; load it so main components resolve.
  const comps = figma.root.children.find((p) => p.name === 'Components');
  if (comps) await comps.loadAsync();

  const frames = [];
  for (const s of page.children) if (s.type === 'SECTION') for (const f of s.children) if (f.type === 'FRAME' && !/^Notes/.test(f.name)) frames.push(f);
  const byName = {};
  for (const f of frames) byName[f.name] = f;

  // Start clean: drop old hotspots and old links.
  for (const h of page.findAll((n) => n.name.startsWith('Hotspot'))) h.remove();
  for (const n of page.findAll((x) => 'reactions' in x && x.reactions && x.reactions.length)) {
    try {
      await n.setReactionsAsync([]);
    } catch (e) {}
  }
  for (const f of frames) await cacheMains(f);

  const done = new Set();
  async function link(node, destName, screen, transition, nav, forceHotspot) {
    const dest = byName[destName];
    if (!dest) return fail(screen.name, 'no screen called ' + destName);
    if (done.has(node.id)) return;
    done.add(node.id);
    const action = nav === 'SCROLL_TO'
      ? { type: 'NODE', destinationId: dest.id, navigation: 'SCROLL_TO', transition: smart }
      : { type: 'NODE', destinationId: dest.id, navigation: 'NAVIGATE', transition: transition || dissolve, resetScrollPosition: true };
    const reaction = { trigger: { type: 'ON_CLICK' }, actions: [action] };
    const label = labelOf(node).slice(0, 40) || node.name;
    let ok = false;
    if (!forceHotspot) {
      try {
        await node.setReactionsAsync([reaction]);
        ok = node.reactions && node.reactions.length > 0;
      } catch (e) {}
    }
    if (!ok) {
      // Layers deep inside instances can refuse interactions; a clear hotspot on top always works.
      try {
        const r = figma.createRectangle();
        r.name = 'Hotspot → ' + destName;
        r.fills = [];
        screen.appendChild(r);
        if (screen.layoutMode && screen.layoutMode !== 'NONE') r.layoutPositioning = 'ABSOLUTE';
        const a = node.absoluteTransform, s = screen.absoluteTransform;
        r.x = a[0][2] - s[0][2];
        r.y = a[1][2] - s[1][2];
        r.resize(Math.max(1, node.width), Math.max(1, node.height));
        r.constraints = { horizontal: 'MIN', vertical: 'MIN' };
        await r.setReactionsAsync([reaction]);
        ok = true;
        report.hotspots++;
      } catch (e) {
        fail(screen.name + ' / ' + label, e);
      }
    }
    if (ok) report.links.push([screen.name, label, nav === 'SCROLL_TO' ? 'scrolls the page' : destName]);
  }

  for (const screen of frames) {
    const role = roleOf(screen.name);
    const mobile = screen.name.startsWith('Mobile');
    const rules = SCREEN[screen.name] || [];

    for (const inst of screen.findAllWithCriteria({ types: ['INSTANCE'] })) {
      const kind = kindOf(inst);
      const text = labelOf(inst);
      if (!text) continue;
      try {
        if (kind === 'Nav item') report.navSeen++;
        if (kind === 'Nav item' && NAV[role]) {
          const key = Object.keys(NAV[role]).sort((a, b) => b.length - a.length).find((k) => text.startsWith(k));
          // Sidebar items sit two instances deep; a hotspot on top always fires in Play mode.
          if (key && byName[NAV[role][key]] !== screen) await link(inst, NAV[role][key], screen, dissolve, null, true);
        } else if (kind === 'Tab item' && mobile) {
          const map = TABS[role] || {};
          const key = Object.keys(map).find((k) => text.startsWith(k));
          if (key && byName[map[key]] !== screen) await link(inst, map[key], screen, smart, null, true);
        } else if (kind === 'Segment' && SEGMENTS[role]) {
          for (const t of textsOf(inst)) {
            const hit = SEGMENTS[role].find(([k]) => t.characters.trim().startsWith(k));
            const item = t.parent;
            if (hit && item && item !== inst && byName[hit[1]] !== screen) await link(item, hit[1], screen, smart);
          }
        } else if (kind === 'Button' || kind === 'List row' || kind === 'Stat tile' || kind === 'Note' || kind === 'Toast') {
          if (kind === 'Note') continue;
          const hit = rules.find(([r]) => matches(r, text));
          if (hit) {
            if (byName[hit[1]] !== screen) await link(inst, hit[1], screen, push);
            continue;
          }
          // A button named like a sidebar page goes to that page.
          const nav = NAV[role] || {};
          const navKey = Object.keys(nav).find((k) => text === k || text.startsWith(k + ' '));
          if (kind === 'Button' && navKey && byName[nav[navKey]] !== screen) await link(inst, nav[navKey], screen, push);
          else if (kind === 'Button') report.unmatched.push([screen.name, text.slice(0, 40)]);
        }
      } catch (e) {
        fail(screen.name, e);
      }
    }

    if (screen.name === SIGN_IN) {
      for (const t of textsOf(screen)) {
        const hit = ROLE_HOME.find(([r]) => r.test(t.characters.trim()));
        if (!hit) continue;
        let card = t.parent;
        while (card && card.parent && card.parent !== screen && card.width < 220) card = card.parent;
        if (card && card !== screen && card.width < 800) await link(card, hit[1], screen, dissolve);
      }
    }

    // Public page: hero and top bar links scroll to their section, like the anchors in the app.
    if (screen.name === PUBLIC) {
      const heading = (word) => textsOf(screen).find((t) => t.characters.trim().toLowerCase() === word && t.fontSize !== figma.mixed && t.fontSize >= 24);
      const sectionOf = (t) => {
        let n = t;
        while (n.parent && n.parent !== screen) n = n.parent;
        return n;
      };
      for (const [word, labels] of [['results', /^See results|^Results$/], ['schedule', /^Schedule$/], ['categories', /^Categories$/], ['teams', /^Teams$/]]) {
        const h = heading(word);
        if (!h) continue;
        const target = sectionOf(h);
        for (const inst of screen.findAllWithCriteria({ types: ['INSTANCE'] })) {
          if (kindOf(inst) === 'Button' && labels.test(labelOf(inst))) await linkScroll(inst, target, screen);
        }
        for (const t of textsOf(screen)) {
          if (t.fontSize !== figma.mixed && t.fontSize <= 18 && labels.test(t.characters.trim()) && t.absoluteTransform[1][2] - screen.absoluteTransform[1][2] < 120) await linkScroll(t, target, screen);
        }
      }
    }

    if (screen.name === 'Mobile / Participant digital ID') {
      const qr = screen.findOne((n) => /qr/i.test(n.name) && n.width > 120);
      if (qr) await link(qr, 'Mobile / Scan mode (full screen QR)', screen, smart);
    }
    if (screen.name === 'Mobile / Scan mode (full screen QR)') {
      try {
        await screen.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }]);
        report.links.push([screen.name, 'tap anywhere', 'back']);
      } catch (e) {
        fail('scan mode back', e);
      }
    }
  }

  async function linkScroll(node, target, screen) {
    if (done.has(node.id)) return;
    done.add(node.id);
    try {
      await node.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: target.id, navigation: 'SCROLL_TO', transition: smart }] }]);
      report.links.push([screen.name, labelOf(node).slice(0, 40), 'scrolls to ' + target.name]);
    } catch (e) {
      fail('scroll ' + labelOf(node), e);
    }
  }

  const flow = [
    [SIGN_IN, 'Sign in'], ['Organizer / Overview', 'Organizer'], ['Judge / My queue', 'Judge'], ['Participant / Home', 'Participant'],
    ['Coordinator / Overview', 'Coordinator'], [PUBLIC, 'Public event page'], ['Mobile / Participant digital ID', 'Mobile'],
  ];
  try {
    page.flowStartingPoints = flow.filter(([n]) => byName[n]).map(([n, label]) => ({ nodeId: byName[n].id, name: label }));
  } catch (e) {
    fail('flows', e);
  }
  await figma.setCurrentPageAsync(page);
  showReport();
}

function esc(s) {
  return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
}
function showReport() {
  const rows = (list) => list.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('');
  const html = `<style>body{font:12px Inter,system-ui,sans-serif;margin:0;padding:14px;color:#1a1a1e}h2{font-size:14px;margin:14px 0 6px}
  table{border-collapse:collapse;width:100%}td{padding:4px 6px;border-bottom:1px solid #eee;vertical-align:top}
  .ok{color:#1f8a4c}.warn{color:#a76200}button{margin-top:12px;padding:8px 14px;border:0;border-radius:10px;background:#6b1424;color:#fff;font-weight:600}</style>
  <div class="ok"><b>${report.links.length} links made</b> (${report.hotspots} as hotspots, ${report.navSeen} sidebar items found). Open the Screens page and press Play.</div>
  ${report.errors.length ? `<h2 class="warn">${report.errors.length} problems</h2><table>${rows(report.errors.map((e) => [e]))}</table>` : ''}
  <h2>Links</h2><table><tr><td><b>Screen</b></td><td><b>Click</b></td><td><b>Opens</b></td></tr>${rows(report.links)}</table>
  <h2>Buttons left on purpose (they act on their own page)</h2><table>${rows(report.unmatched)}</table>
  <button onclick="parent.postMessage({pluginMessage:'close'},'*')">Close</button>`;
  figma.showUI(html, { width: 520, height: 600, title: 'CoMax prototype links' });
  figma.ui.onmessage = () => figma.closePlugin();
}

main().catch((e) => figma.closePlugin('Stopped: ' + (e && e.message ? e.message : e)));
