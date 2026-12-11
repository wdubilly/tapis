// Mini analyseur XML pour tester l'import GPX (Node n'a pas DOMParser).
class Node {
  constructor(name, attrs) { this.name = name; this.attrs = attrs; this.kids = []; this.text = ''; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  get textContent() { return this.text + this.kids.map(k => k.textContent).join(''); }
  all(name) { return this.kids.flatMap(k => [...(name === '*' || k.name === name ? [k] : []), ...k.all(name)]); }
  getElementsByTagName(n) { return this.all(n); }
  getElementsByTagNameNS(_ns, n) { return this.all(n); }
}
export function parseXml(src) {
  const root = new Node('#doc', {}), stack = [root];
  let bad = false;
  for (const m of src.matchAll(/<(\/?)([\w:]+)([^>]*?)(\/?)>|([^<]+)/g)) {
    if (m[5] !== undefined) { stack.at(-1).text += m[5].trim(); continue; }
    if (m[1]) { if (stack.length < 2 || stack.at(-1).name !== m[2]) bad = true; else stack.pop(); continue; }
    const attrs = Object.fromEntries([...m[3].matchAll(/([\w:]+)="([^"]*)"/g)].map(a => [a[1], a[2]]));
    const n = new Node(m[2], attrs); stack.at(-1).kids.push(n); if (!m[4]) stack.push(n);
  }
  if (stack.length > 1) bad = true;
  root.getElementsByTagName = n => n === 'parsererror' ? (bad ? [root] : []) : root.all(n);
  return root;
}
export const gpx = (pts, extra = '') => '<gpx><metadata><name>Mon tour</name></metadata><trk><name>Tour</name><trkseg>' +
  pts.map(([la, lo, el]) => `<trkpt lat="${la}" lon="${lo}">${el === undefined ? '' : `<ele>${el}</ele>`}</trkpt>`).join('') + '</trkseg></trk>' + extra + '</gpx>';
