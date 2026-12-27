// Guarda y lee el historial. Todo queda primero en el celular; con Firebase se comparte.
// Cada cambio es un "evento" que se agrega y nunca se edita ni se borra.
window.Datos = (() => {
  const cfg = window.FIREBASE || {};
  const prueba = !cfg.projectId;
  const cargar = src => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => no(new Error('No cargó ' + src));
    document.head.append(s);
  });
  // Sin internet Firestore deja el cambio en cola y no responde: no hacemos esperar a la pantalla.
  const pronto = p => Promise.race([p, new Promise(ok => setTimeout(ok, 2500))]);

  async function firebase(casa, rechazado) {
    if (!window.FB) await cargar('firebase-lib.js');
    const F = window.FB, app = F.initializeApp(cfg);
    const fs = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
    const col = c => F.collection(fs, 'casas/' + casa + '/' + c);
    const ms = x => x && x.toMillis ? x.toMillis() : null;
    const guardar = (c, id, d) => {
      const p = F.setDoc(F.doc(col(c), id), { ...d, srv: F.serverTimestamp() });
      p.catch(rechazado);
      return pronto(p);
    };
    return {
      eventos: (ok, mal) => F.onSnapshot(col('eventos'), { includeMetadataChanges: true }, s => ok(
        s.docs.map(d => { const x = d.data(); return { ...x, id: d.id, srv: ms(x.srv), pend: d.metadata.hasPendingWrites }; }),
        s.metadata.fromCache), mal),
      estado: ok => F.onSnapshot(col('estado'), s => { const o = {}; s.docs.forEach(d => { o[d.id] = ms(d.data().srv); }); ok(o); }, () => {}),
      crear: (id, e) => guardar('eventos', id, e),
      latido: quien => guardar('estado', quien, {}),
      // Envía lo pendiente y confirma con el servidor lo de los últimos días.
      sync: () => Promise.race([
        F.waitForPendingWrites(fs).then(() => F.getDocsFromServer(F.query(col('eventos'), F.where('at', '>=', Date.now() - 2592e5)))),
        new Promise((_, no) => setTimeout(() => no({ code: 'unavailable' }), 12000))
      ])
    };
  }

  function local() {
    const K = 'perritos-v2'; let oir = () => {};
    const leer = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } };
    const avisar = () => oir(leer().map(e => ({ ...e, srv: null, pend: true })), false);
    addEventListener('storage', e => { if (e.key === K) avisar(); });
    return {
      eventos(ok) { oir = ok; setTimeout(avisar); },
      estado() {},
      async crear(id, e) { localStorage.setItem(K, JSON.stringify([...leer(), { ...e, id }])); avisar(); },
      async latido() {}
    };
  }
  return { prueba, conectar: async (casa, rechazado) => prueba ? local() : firebase(casa, rechazado) };
})();
