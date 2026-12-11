// Faux Bluetooth : appareil, serveur GATT, services et caractéristiques.
export class Chr {
  constructor(uuid, props = {}) { this.uuid = uuid; this.properties = props; this.writes = []; this.l = {}; this.val = null; this.started = false; }
  async startNotifications() { if (this.failStart) throw new Error('notif refusées'); this.started = true; }
  addEventListener(t, f) { this.l[t] = f; }
  emit(dv) { this.l.characteristicvaluechanged?.({target: {value: dv}}); }
  async readValue() { if (this.fail) throw new Error('lecture impossible'); return this.val; }
  async writeValueWithResponse(b) { if (this.failWrite) throw new Error('écriture refusée'); this.writes.push(['r', [...b]]); }
  async writeValueWithoutResponse(b) { this.writes.push(['n', [...b]]); }
}
export class Svc {
  constructor(uuid, chars = {}) { this.uuid = uuid; this.chars = chars; }
  async getCharacteristic(u) { if (!this.chars[u]) throw new Error('absente ' + u); return this.chars[u]; }
  async getCharacteristics() { return Object.values(this.chars); }
}
export class Server {
  constructor(svcs) { this.svcs = svcs; }
  async getPrimaryService(u) { const s = this.svcs.find(x => x.u === u || x.uuid === u); if (!s) throw new Error('service absent'); return s; }
  async getPrimaryServices() { return this.svcs; }
}
export class Dev {
  constructor(name, svcs) { this.name = name; this.server = new Server(svcs); this.l = {}; this.connectedNow = false; this.connects = 0;
    this.gatt = {connected: false, connect: async () => { this.connects++; if (this.failConnect) throw new Error('connexion refusée'); this.gatt.connected = true; return this.server; },
      disconnect: () => { this.gatt.connected = false; this.l.gattserverdisconnected?.(); }}; }
  addEventListener(t, f) { this.l[t] = f; }
}
export const dv = (...bytes) => new DataView(new Uint8Array(bytes).buffer);
export const dv16 = (...w) => { const d = new DataView(new ArrayBuffer(w.length * 2)); w.forEach((x, i) => d.setUint16(i * 2, x, true)); return d; };
export const svc = (uuid, chars) => Object.assign(new Svc(uuid, chars), {u: uuid});
