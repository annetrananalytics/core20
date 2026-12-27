// Known queries (tables, examples, answers, checks, charts) come from PRE in results.js, so they show at once.
// Only what the learner types runs live, in a worker, so the page never freezes while SQL loads or works.
const SQL = {
  src: `let lib, base; const f = 'sql.js@1.17.0/dist/sql-asm.js';
  onmessage = async e => {
    if (e.data.sql) { try { if (e.data.own) importScripts(e.data.own); else try { importScripts('https://cdn.jsdelivr.net/npm/' + f); } catch { importScripts('https://unpkg.com/' + f); }
        lib = await initSqlJs(); const db = new lib.Database(); db.run(e.data.sql); base = db.export(); db.close(); postMessage({ready: 1}); } catch (x) { postMessage({fail: String(x)}); } return; }
    let db; try { db = new lib.Database(base); const r = db.exec(e.data.code); postMessage({r: r.length ? {cols: r.at(-1).columns, rows: r.at(-1).values} : {cols: [], rows: []}}); }
    catch (x) { postMessage({err: x.message || String(x)}); } finally { db?.close(); }
  };`,
  load() {
    return this.p ??= new Promise((ok, no) => {
      const w = this.w = new Worker(URL.createObjectURL(new Blob([this.src], {type: 'text/javascript'}))), t = setTimeout(() => no(Error('load')), 60000);
      w.onerror = () => { clearTimeout(t); no(Error('load')); };
      w.onmessage = e => { clearTimeout(t); e.data.ready ? ok() : no(Error('load')); };
      w.postMessage({sql: DB_SQL, own: window.CG && new URL('sql-asm.js', location.href).href});
    }).catch(() => { this.w?.terminate(); this.w = null; return this.main(); }).catch(e => { this.p = null; throw e; });
  },
  async main() { // only if the browser refuses the worker: load on the page itself
    if (!window.initSqlJs) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = window.CG ? 'sql-asm.js' : 'https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/sql-asm.js'; s.onload = ok; s.onerror = () => no(Error('load')); document.head.append(s); });
    this.lib = await initSqlJs();
  },
  async run(code) { // every run starts from fresh data, so nothing can be broken
    if (PRE[code]) return PRE[code];
    await this.load();
    if (!this.w) { const db = new this.lib.Database(); try { db.run(DB_SQL); const r = db.exec(code); return r.length ? {cols: r.at(-1).columns, rows: r.at(-1).values} : {cols: [], rows: []}; } finally { db.close(); } }
    return new Promise((ok, no) => {
      const t = setTimeout(() => { this.w.terminate(); this.p = null; no(Error('stopped after 8 seconds')); }, 8000);
      this.w.onmessage = e => { clearTimeout(t); e.data.r ? ok(e.data.r) : no(Error(e.data.err)); };
      this.w.postMessage({code});
    });
  }
};
