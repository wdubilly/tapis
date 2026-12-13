// Doublure de test : fabrique une archive zip en mémoire (méthodes stockée et compressée). Aucun code de l'application ne l'importe.
import { deflateRawSync } from "node:zlib";
/** Une archive zip dont chaque entrée est compressée, sauf celles de `stored`. */
export function makeZip(files, stored = [], method) {
    const parts = [];
    const central = [];
    let offset = 0;
    for (const [name, content] of Object.entries(files)) {
        const raw = Buffer.from(content);
        const kept = stored.includes(name);
        const packed = kept ? raw : deflateRawSync(raw);
        const code = method ?? (kept ? 0 : 8);
        const nameBytes = Buffer.from(name);
        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(code, 8);
        local.writeUInt32LE(packed.length, 18);
        local.writeUInt32LE(raw.length, 22);
        local.writeUInt16LE(nameBytes.length, 26);
        const entry = Buffer.alloc(46);
        entry.writeUInt32LE(0x02014b50, 0);
        entry.writeUInt16LE(code, 10);
        entry.writeUInt32LE(packed.length, 20);
        entry.writeUInt32LE(raw.length, 24);
        entry.writeUInt16LE(nameBytes.length, 28);
        entry.writeUInt32LE(offset, 42);
        central.push(entry, nameBytes);
        parts.push(local, nameBytes, packed);
        offset += 30 + nameBytes.length + packed.length;
    }
    const directory = Buffer.concat(central);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(Object.keys(files).length, 10);
    end.writeUInt32LE(directory.length, 12);
    end.writeUInt32LE(offset, 16);
    return Buffer.concat([...parts, directory, end]);
}
