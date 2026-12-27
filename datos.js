// Guarda y lee la agenda. Con Firebase configurado, todos ven lo mismo al instante.
// Sin Firebase, usa la memoria de este celular (modo prueba).
window.Datos = (() => {
  const cfg = window.FIREBASE || {};
  const prueba = !cfg.projectId;
  const cargar = src => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => no(new Error('No cargó ' + src));
    document.head.append(s);
  });
  // Sin internet, Firestore guarda en cola y no responde: no hacemos esperar a la pantalla.
  const pronto = p => Promise.race([p, new Promise(ok => setTimeout(ok, 2500))]);

  async function firebase(casa) {
    if (!window.FB) await cargar('firebase-lib.js');
    const F = window.FB, app = F.initializeApp(cfg);
    const fs = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
    const ruta = p => 'casas/' + casa + '/' + p;
    const consulta = q => ({
      where: (c, op, v) => consulta(F.query(q, F.where(c, op, v))),
      onSnapshot: (ok, mal) => F.onSnapshot(q, { includeMetadataChanges: true }, ok, mal)
    });
    return {
      // Envía lo guardado en el celular y trae del servidor lo que cambiaron los demás.
      sync: desde => Promise.race([
        F.waitForPendingWrites(fs).then(() => Promise.all(['members', 'pets', 'acts', 'blocks', 'days'].map(c => {
          const q = F.collection(fs, ruta(c));
          return F.getDocsFromServer(c === 'days' ? F.query(q, F.where('date', '>=', desde)) : q);
        }))),
        new Promise((_, no) => setTimeout(() => no({ code: 'unavailable' }), 12000))
      ]),
      collection: c => consulta(F.collection(fs, ruta(c))),
      doc: p => {
        const r = F.doc(fs, ruta(p));
        return {
          set: d => pronto(F.setDoc(r, d)),
          merge: d => pronto(F.setDoc(r, d, { merge: true })),
          delete: () => pronto(F.deleteDoc(r))
        };
      }
    };
  }

  function local(casa) {
    const K = 'perritos-datos-' + casa, oyentes = [];
    const leer = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
    const avisar = () => { const t = leer(); oyentes.forEach(f => f(t)); };
    const guardar = t => { localStorage.setItem(K, JSON.stringify(t)); avisar(); };
    const mezclar = (a, b) => {
      for (const k in b) {
        const v = b[k];
        a[k] = v && typeof v === 'object' && !Array.isArray(v) ? mezclar(a[k] && typeof a[k] === 'object' ? a[k] : {}, v) : v;
      }
      return a;
    };
    addEventListener('storage', e => { if (e.key === K) avisar(); });
    const consulta = (c, filtros) => ({
      where: (campo, op, v) => consulta(c, [...filtros, x => op !== '>=' || x[campo] >= v]),
      onSnapshot(ok) {
        const f = t => ok({
          metadata: { fromCache: false },
          docs: Object.keys(t).filter(p => p.startsWith(c + '/') && filtros.every(g => g(t[p])))
            .map(p => ({ id: p.slice(c.length + 1), data: () => t[p] }))
        });
        oyentes.push(f); setTimeout(() => f(leer()));
      }
    });
    return {
      collection: c => consulta(c, []),
      doc: p => ({
        async set(d) { const t = leer(); t[p] = d; guardar(t); },
        async merge(d) { const t = leer(); t[p] = mezclar(t[p] || {}, d); guardar(t); },
        async delete() { const t = leer(); delete t[p]; guardar(t); }
      })
    };
  }
  return { prueba, conectar: async casa => prueba ? local(casa) : firebase(casa) };
})();
