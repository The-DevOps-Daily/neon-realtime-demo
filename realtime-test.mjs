const BASE = process.argv[2].replace(/\/$/, '');
const seen = { A: [], B: [] };
async function reader(tag, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(BASE + '/events', { signal: ctrl.signal, headers: { accept: 'text/event-stream' } });
    const dec = new TextDecoder(); let buf = '';
    for await (const chunk of res.body) {
      buf += dec.decode(chunk, { stream: true }); let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const frame = buf.slice(0, i); buf = buf.slice(i + 2);
        const m = frame.match(/data: (\d+)/);
        if (m) { seen[tag].push(Number(m[1])); console.log(`[${tag}] <- ${m[1]}`); }
      }
    }
  } catch (e) { if (e.name !== 'AbortError') console.error(tag, e.message); }
  clearTimeout(timer);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const start = (await (await fetch(BASE + '/count')).json()).value;
console.log('start count:', start);
const a = reader('A', 9000), b = reader('B', 9000);
await wait(1800); // both subscribers connect
for (let i = 0; i < 3; i++) { const r = await (await fetch(BASE + '/increment', { method: 'POST' })).json(); console.log('POST /increment ->', r.value); await wait(900); }
await Promise.all([a, b]);
console.log('A received:', seen.A.join(', '));
console.log('B received:', seen.B.join(', '));
