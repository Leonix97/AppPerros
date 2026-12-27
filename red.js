// Conexión directa entre celulares (WebRTC), igual que en Cartas.
// PeerJS solo los presenta: los cambios viajan de un celular a otro y no se guardan en ningún servidor.
window.Red = (() => {
  const OPC = window.PEER_OPC || {}; // solo para pruebas
  const txt = s => new TextEncoder().encode(s), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const azar = () => hex(crypto.getRandomValues(new Uint8Array(16)));
  const firma = async (casa, m) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', txt(casa), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), txt(m)));
  const PAPEL = { andrea: 'a', lorena: 'l', invitado: 'i' }, LUGARES = 3;

  // Cada celular ocupa un lugar fijo de la casa (andrea 1, lorena 1, invitado 1...) y llama a los demás.
  function abrir(casa, yo, { alEnlace, alCambio }) {
    let peer = null, sala = '', lugar = 1, fin = false, listo = false, tr = 0;
    // Si dos celulares se llaman a la vez quedan dos conexiones; se usan ambas, porque repetir un cambio no lo duplica.
    const con = new Set(), unos = () => { const v = new Set(); return [...con].filter(x => x.ok && !v.has(x.i) && v.add(x.i)) };
    const id = (p, n) => `perritos-${sala}-${PAPEL[p]}${n}`;
    const quien = i => Object.keys(PAPEL).find(p => PAPEL[p] === i.slice(-2, -1));
    const suelta = x => { if (!con.delete(x)) return; try { x.c.close() } catch {} if (x.ok) { x.ok = false; alCambio() } };

    function prepara(c) {
      const i = c.peer, x = { c, i, ok: false, visto: Date.now(), yo: quien(i) }, reto = azar(); let cola = Promise.resolve();
      con.add(x);
      const enlace = { yo: x.yo, enviar: m => { try { if (c.open) c.send(m) } catch {} } }; x.enlace = enlace;
      // Antes de compartir nada, cada celular demuestra que conoce el código de la casa.
      const abre = () => c.send({ t: 'reto', n: reto }); c.open ? abre() : c.on('open', abre);
      c.on('data', m => { cola = cola.then(async () => {
        x.visto = Date.now(); if (!m || typeof m !== 'object') return;
        if (m.t === 'reto') return c.send({ t: 'resp', h: await firma(casa, m.n + '|' + peer.id) });
        if (m.t === 'resp' && !x.ok) { if (m.h !== await firma(casa, reto + '|' + i)) return c.close(); x.ok = true; alEnlace(enlace); return alCambio() }
        if (x.ok && m.t !== 'k') enlace.alMensaje?.(m);
      }).catch(e => console.warn(e)) });
      c.on('close', () => suelta(x)); c.on('error', () => suelta(x));
      setTimeout(() => { if (!x.ok) suelta(x) }, 20000);
    }
    function llama() {
      if (fin || !listo) return;
      for (const p in PAPEL) for (let n = 1; n <= LUGARES; n++) { const i = id(p, n); if (i !== peer.id && ![...con].some(x => x.i === i)) { const c = peer.connect(i, { reliable: true }); if (c) prepara(c) } }
    }
    function entra() {
      if (fin) return; clearTimeout(tr); if (peer) { const v = peer; peer = null; v.destroy() } listo = false;
      const p = peer = new Peer(id(yo, lugar), OPC);
      p.on('open', () => { if (p !== peer) return; listo = true; alCambio(); llama() });
      p.on('connection', prepara);
      p.on('disconnected', () => { if (p !== peer || fin) return; listo = false; alCambio(); tr = setTimeout(() => { if (p === peer && !p.destroyed) try { p.reconnect() } catch { entra() } }, 4000) });
      p.on('error', e => {
        if (p !== peer || fin) return;
        if (e.type === 'peer-unavailable') { const i = String(e.message).split(' ').pop(); con.forEach(x => { if (x.i === i && !x.ok) suelta(x) }); return }
        if (e.type === 'unavailable-id') { lugar = lugar % LUGARES + 1; tr = setTimeout(entra, lugar === 1 ? 10000 : 300); return }
        if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { listo = false; alCambio(); clearTimeout(tr); tr = setTimeout(entra, 12000) }
      });
    }
    const pulso = setInterval(() => { con.forEach(x => { if (x.ok && Date.now() - x.visto > 20000) suelta(x); else if (x.ok) x.enlace.enviar({ t: 'k' }) }) }, 5000);
    const ronda = setInterval(() => { if (!document.hidden) llama() }, 30000);
    const vuelve = () => { if (document.hidden || fin) return; con.forEach(x => x.visto = Date.now()); if (!listo) entra(); else llama() };
    document.addEventListener('visibilitychange', vuelve); addEventListener('online', vuelve);
    crypto.subtle.digest('SHA-256', txt('sala-' + casa)).then(h => { sala = hex(h).slice(0, 24); entra() });
    return {
      busca() { if (listo) llama(); else if (sala) entra() },
      enlaces: () => unos().map(x => x.enlace),
      estado: () => ({ listo, quienes: [...new Set(unos().map(x => x.yo))] }),
      cerrar() { fin = true; clearInterval(pulso); clearInterval(ronda); clearTimeout(tr); document.removeEventListener('visibilitychange', vuelve); removeEventListener('online', vuelve); con.forEach(x => { try { x.c.close() } catch {} }); peer?.destroy() }
    };
  }
  return { abrir, firma };
})();
