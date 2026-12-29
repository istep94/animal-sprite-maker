// An archive without compression: PNG is compressed already, and the browser hands over a single file without extra questions.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const sum = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const record = (size, put) => { const b = new Uint8Array(size), v = new DataView(b.buffer); let n = 0; put((x) => { v.setUint16(n, x, true); n += 2; }, (x) => { v.setUint32(n, x, true); n += 4; }); return b; };

/** files: { name: Blob } */
export async function zip(files) {
  const parts = [], index = []; let at = 0; const day = 33;      // January 1, 1980: the date doesn't matter, but not every program likes an empty one
  for (const [name, blob] of Object.entries(files)) {
    const body = new Uint8Array(await blob.arrayBuffer()), title = new TextEncoder().encode(name), crc = sum(body);
    parts.push(record(30, (s, l) => { l(0x04034b50); s(20); s(0x800); s(0); s(0); s(day); l(crc); l(body.length); l(body.length); s(title.length); s(0); }), title, body);
    index.push(record(46, (s, l) => { l(0x02014b50); s(20); s(20); s(0x800); s(0); s(0); s(day); l(crc); l(body.length); l(body.length); s(title.length); s(0); s(0); s(0); s(0); l(0); l(at); }), title);
    at += 30 + title.length + body.length;
  }
  const size = index.reduce((a, p) => a + p.length, 0), n = index.length / 2;
  return new Blob([...parts, ...index, record(22, (s, l) => { l(0x06054b50); s(0); s(0); s(n); s(n); l(size); l(at); s(0); })], { type: 'application/zip' });
}
