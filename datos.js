// El historial vive en cada celular. Al encontrarse, dos celulares se pasan lo que al otro le falta.
// Los cambios solo se agregan, así que juntar dos copias nunca borra nada.
window.Datos = (() => {
  const BIT = { andrea: 1, lorena: 2, invitado: 4 };
  const TIPOS = ['cubre', 'anula', 'hecho', 'nohecho', 'pide', 'apela', 'resp', 'retira', 'nota', 'horario', 'quita'];
  const F = /^\d{4}-\d{2}-\d{2}$/, H = /^\d{2}:\d{2}$/, ID = /^[a-z0-9]{8,40}$/;
  // Lo que llega de otro celular se revisa campo por campo.
  function limpia(e) {
    if (!e || !ID.test(e.id) || !TIPOS.includes(e.t) || !['andrea', 'lorena'].includes(e.por) || !Number.isFinite(e.at) || e.at > Date.now() + 864e5 || !F.test(e.dia)) return null;
    const o = { id: e.id, t: e.t, por: e.por, at: e.at, dia: e.dia };
    if (e.d != null) { if (!F.test(e.d)) return null; o.d = e.d }
    if (e.a != null) { if (!['am', 'pm', 'comida', 'limpieza'].includes(e.a)) return null; o.a = e.a }
    if (e.ref != null) { if (!ID.test(e.ref)) return null; o.ref = e.ref }
    if (e.com != null) o.com = String(e.com).slice(0, 300);
    if (e.t === 'pide') o.m = e.m === 'cambio' ? 'cambio' : 'cubre';
    if (e.t === 'apela') { if (!BIT[e.hizo] || e.hizo === 'invitado') return null; o.hizo = e.hizo }
    if (e.t === 'resp') o.ok = e.ok === true;
    if (e.t === 'horario') {
      if (!H.test(e.de) || !H.test(e.a2) || (e.fecha != null && !F.test(e.fecha))) return null;
      Object.assign(o, { tipo: ['trabajo', 'clases'].includes(e.tipo) ? e.tipo : 'otro', n: String(e.n).slice(0, 30), de: e.de, a2: e.a2, fecha: e.fecha || null, dias: (Array.isArray(e.dias) ? e.dias : []).filter(x => Number.isInteger(x) && x >= 0 && x < 7) });
    }
    return o;
  }
  const b64 = u => { let s = ''; u.forEach(x => s += String.fromCharCode(x)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '') };
  const de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const pasa = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());

  function abrir(casa, alCambio) {
    const K = 'perritos-v3-' + casa; let yo = null, red = null;
    let S = { ev: {}, m: {}, rx: {} }; // eventos, quién los tiene, cuándo llegaron
    const carga = () => { try { S = Object.assign({ ev: {}, m: {}, rx: {} }, JSON.parse(localStorage.getItem(K))) } catch {} };
    const guarda = () => { localStorage.setItem(K, JSON.stringify(S)); avisa() };
    const avisa = () => alCambio(Object.values(S.ev).map(e => ({ ...e, pend: (S.m[e.id] & 3) !== 3, rx: S.rx[e.id] })));
    addEventListener('storage', e => { if (e.key === K) { carga(); avisa() } });
    const mask = x => Number.isInteger(x) ? x & 7 : 0;
    const todos = (m, menos) => red?.enlaces().forEach(l => { if (l !== menos) l.enviar(m) });
    const visto = p => { try { localStorage.setItem('perritos-visto-' + p, Date.now()) } catch {} };

    function junta(L, ac, desde) { // devuelve los eventos nuevos
      const nuevos = [], cam = {};
      const marca = (id, b) => { const v = (S.m[id] || 0) | b; if (v !== S.m[id]) { S.m[id] = v; cam[id] = v } };
      (Array.isArray(L) ? L : []).forEach(x => { const e = limpia(x); if (!e) return; if (!S.ev[e.id]) { S.ev[e.id] = e; S.rx[e.id] = Date.now(); nuevos.push(e) } marca(e.id, BIT[e.por] | (BIT[yo] || 0) | (desde ? BIT[desde] : 0)) });
      if (ac && typeof ac === 'object') for (const id in ac) if (S.ev[id]) marca(id, mask(ac[id]) | (desde ? BIT[desde] : 0));
      if (nuevos.length || Object.keys(cam).length) { guarda(); if (nuevos.length) todos({ t: 'ev', L: nuevos, m: pick(nuevos) }); todos({ t: 'ac', m: cam }) }
      return nuevos;
    }
    const pick = L => Object.fromEntries(L.map(e => [e.id, S.m[e.id]]));
    const saludo = pide => ({ t: 'hola', m: S.m, pide });
    function enlace(l) {
      visto(l.yo);
      l.alMensaje = m => {
        visto(l.yo);
        if (m.t === 'hola') {
          const tiene = m.m && typeof m.m === 'object' ? m.m : {}, falta = Object.values(S.ev).filter(e => !(e.id in tiene));
          junta([], tiene, l.yo);
          for (let i = 0; i < falta.length; i += 100) { const p = falta.slice(i, i + 100); l.enviar({ t: 'ev', L: p, m: pick(p) }) }
          if (m.pide) l.enviar(saludo(false));
        }
        if (m.t === 'ev') junta(m.L, m.m, l.yo);
        if (m.t === 'ac') junta([], m.m && Object.fromEntries(Object.entries(m.m).map(([k, v]) => [k, v])));
      };
      l.enviar(saludo(false));
    }
    carga(); setTimeout(avisa);
    return {
      entra(p) {
        red?.cerrar(); red = null; yo = p; if (!p) return;
        let c = false; for (const id in S.ev) { const v = (S.m[id] || 0) | BIT[p]; if (v !== S.m[id]) { S.m[id] = v; c = true } } if (c) guarda();
        red = Red.abrir(casa, p, { alEnlace: enlace, alCambio: avisa });
      },
      crear(id, e) { const x = limpia({ ...e, id }); if (!x) throw Error('Dato incompleto'); S.ev[id] = x; S.m[id] = BIT[yo]; guarda(); todos({ t: 'ev', L: [x], m: { [id]: BIT[yo] } }) },
      pide() { red?.busca(); todos(saludo(true)) },
      estado: () => red?.estado() || { listo: false, quienes: [] },
      visto: p => +localStorage.getItem('perritos-visto-' + p) || 0,
      // Enlace con cambios para mandar por WhatsApp cuando la otra no tiene la app abierta.
      async empaca() {
        const L = Object.values(S.ev).filter(e => (S.m[e.id] & 3) !== 3).sort((a, b) => a.at - b.at).slice(0, 40);
        const ac = Object.fromEntries(Object.values(S.ev).sort((a, b) => b.at - a.at).slice(0, 60).map(e => [e.id, S.m[e.id]]));
        const c = b64(await pasa(new TextEncoder().encode(JSON.stringify({ L, ac, yo })), CompressionStream));
        return { n: L.length, txt: 'm=' + c + '.' + (await Red.firma(casa, c)).slice(0, 24) };
      },
      async desempaca(t) {
        const x = String(t).match(/m=([\w-]+)\.([0-9a-f]{24})/); if (!x) return null;
        if ((await Red.firma(casa, x[1])).slice(0, 24) !== x[2]) return null;
        const o = JSON.parse(new TextDecoder().decode(await pasa(de64(x[1]), DecompressionStream)));
        return junta(o.L, o.ac, BIT[o.yo] ? o.yo : null).length;
      }
    };
  }
  return { abrir };
})();
