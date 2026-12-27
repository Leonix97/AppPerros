{
const $ = i => document.getElementById(i), E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LS = { get(k) { try { return localStorage.getItem('perritos-' + k) } catch { return null } }, set(k, v) { try { v == null ? localStorage.removeItem('perritos-' + k) : localStorage.setItem('perritos-' + k, v) } catch {} } };

/* ---------- personas y tareas ---------- */
const P = { andrea: { n: 'Andrea', f: 'corazon' }, lorena: { n: 'Lorena', f: 'flor' } };
const otra = p => p === 'andrea' ? 'lorena' : 'andrea', nom = p => P[p]?.n || '';
const T = {
  am: { n: 'Dar de comer', h: '07:00', i: 'sol', par: 'pm' },
  pm: { n: 'Dar de comer', h: '19:00', i: 'luna', par: 'am' },
  comida: { n: 'Preparar la comida', i: 'pot', par: 'limpieza' },
  limpieza: { n: 'Hacer la limpieza', i: 'broom', par: 'comida' }
};
const TK = Object.keys(T);
const av = p => P[p] ? `<span class="av ${p}" title="${nom(p)}"><svg viewBox="0 0 40 40" fill="var(--c)" stroke="var(--c)" stroke-width="0">${SH[P[p].f]}</svg><b>${nom(p).slice(0, 2)}</b></span>` : `<span class="av">${ic('heart')}</span>`;

/* ---------- fechas ---------- */
const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const pd = s => { const [y, m, d] = s.split('-'); return new Date(+y, m - 1, +d, 12) }, add = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d) };
const num = s => { const [y, m, d] = s.split('-'); return Date.UTC(+y, m - 1, +d) / 864e5 }, dif = (a, b) => num(a) - num(b);
const today = () => iso(new Date()), INI = window.INICIO;
const DN = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], DC = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'], MN = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const wd = s => pd(s).getDay(), Cap = s => s[0].toUpperCase() + s.slice(1);
const fl = s => `${DN[wd(s)]} ${pd(s).getDate()} de ${MN[pd(s).getMonth()]}`, fc = s => s === today() ? 'hoy' : s === add(today(), 1) ? 'mañana' : s === add(today(), -1) ? 'ayer' : `${DN[wd(s)].slice(0, 3)} ${pd(s).getDate()} ${MN[pd(s).getMonth()].slice(0, 3)}`;
const mi = t => { const [a, b] = t.split(':'); return a * 60 + +b }, h12 = t => { const m = mi(t), h = Math.floor(m / 60); return `${h % 12 || 12}:${p2(m % 60)} ${h < 12 ? 'a. m.' : 'p. m.'}` }, hm = ms => { const d = new Date(ms); return h12(d.getHours() + ':' + d.getMinutes()) };
const tn = a => T[a].n + (T[a].h ? ' ' + h12(T[a].h).replace(':00', '') : '');
const hace = ms => { const m = Math.floor((Date.now() - ms) / 6e4); return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h` : `hace ${Math.floor(m / 1440)} d` };

/* ---------- turno que toca por plan ----------
   Lorena 7 a. m. y Andrea 7 p. m. siempre. Limpieza y comida se intercalan cada semana (domingo a sábado). */
const base = (d, a) => {
  if (d < INI || !T[a]) return null;
  if (a === 'am') return 'lorena'; if (a === 'pm') return 'andrea';
  const par = Math.floor(dif(d, INI) / 7) % 2 === 0;
  return (a === 'limpieza') === par ? 'andrea' : 'lorena';
};

/* ---------- estado: se calcula leyendo el historial en orden ---------- */
const S = { v: 'calendario', mes: null, st: 'load', yo: LS.get('yo'), ev: [], sy: false, fil: 'todo' };
let db = null, R = { k: {}, q: {}, h: {} };
const ed = () => !!P[S.yo], pz = (d, a) => R.k[d + a] || { h: base(d, a), done: false };
function leer(ev) {
  const k = {}, q = {}, h = {}, g = (d, a) => k[d + a] ??= { d, a, h: base(d, a), done: false };
  [...ev].sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1)).forEach(e => {
    if (!P[e.por]) return;
    const vale = e.d >= e.dia && base(e.d, e.a);
    if (e.t === 'cubre' && vale) { const s = g(e.d, e.a); if (!s.done && s.h !== e.por) { s.h = e.por; s.via = e } }
    if (e.t === 'anula' && vale) { const s = g(e.d, e.a); if (!s.done && s.via?.t === 'cubre' && s.via.por === e.por) { s.h = base(e.d, e.a); s.via = null } }
    if (e.t === 'hecho' && e.d === e.dia && base(e.d, e.a)) { const s = g(e.d, e.a); if (s.h === e.por) { s.done = true; s.at = e.at; s.eid = e.id; s.pend = e.pend } }
    if (e.t === 'nohecho' && e.d === e.dia && base(e.d, e.a)) { const s = g(e.d, e.a); if (s.h === e.por) s.done = false }
    if ((e.t === 'pide' && vale) || (e.t === 'apela' && e.d < e.dia && base(e.d, e.a) && P[e.hizo])) q[e.id] = { ...e, res: null };
    if (e.t === 'retira' && q[e.ref]?.por === e.por && !q[e.ref].res) q[e.ref].res = 'retirado';
    if (e.t === 'resp' && q[e.ref] && !q[e.ref].res && q[e.ref].por !== e.por) {
      const r = q[e.ref]; if (r.t === 'pide' && r.d < e.dia) return;
      r.res = e.ok ? 'aceptado' : 'rechazado'; if (!e.ok) return;
      const s = g(r.d, r.a), via = { ...r, resp: e };
      if (r.t === 'apela') { s.h = r.hizo; s.done = true; s.at = null; s.via = via }
      else if (r.m === 'cambio') { const o = g(r.d, T[r.a].par);if (!s.done && !o.done && s.h === r.por && o.h === e.por) { s.h = e.por; o.h = r.por; s.via = o.via = via } }
      else if (!s.done) { s.h = e.por; s.via = via }
    }
    if (e.t === 'horario') h[e.id] = e;
    if (e.t === 'quita' && h[e.ref]?.por === e.por) delete h[e.ref];
  });
  return { k, q, h };
}
// Una croqueta = un turno que alguien hizo por la otra.
const croq = () => Object.values(R.k).filter(s => s.h !== base(s.d, s.a)).map(s => ({ ...s, de: base(s.d, s.a) })).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
const saldo = () => croq().filter(c => c.done).reduce((n, c) => n + (c.de === 'andrea' ? 1 : -1), 0); // positivo: Andrea debe
const vence = r => r.t === 'pide' && !r.res && r.d < today();
const abiertos = () => Object.values(R.q).filter(r => !r.res && !vence(r));
const pendN = () => S.ev.filter(e => e.pend).length;
const horas = (p, d) => Object.values(R.h).filter(b => b.por === p).flatMap(b => { const ap = x => b.fecha ? b.fecha === x : (b.dias || []).includes(wd(x)), f = mi(b.de), t = mi(b.a2), o = []; if (ap(d)) o.push([f, t > f ? t : 1440, b]); if (t <= f && ap(add(d, -1))) o.push([0, t, b]); return o }).sort((a, b) => a[0] - b[0]);
const choca = (p, d, a) => T[a].h && horas(p, d).find(s => s[0] < mi(T[a].h) + 15 && s[1] > mi(T[a].h))?.[2];

/* ---------- registrar ---------- */
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
let ult = 0;
async function reg(e, msg) {
  if (!ed() || !db) return false;
  const id = nid(), x = JSON.parse(JSON.stringify({ ...e, por: S.yo, at: ult = Math.max(Date.now(), ult + 1), dia: today() }));
  try { db.crear(id, x) } catch (er) { console.warn(er); return false }
  const o = otra(S.yo); if (db.estado().quienes.includes(o)) await new Promise(ok => setTimeout(ok, 500));
  toast((msg || 'Registrado').replace(/([^!.])$/, '$1.') + ' ' + (S.ev.find(y => y.id === id)?.pend ? `Falta que le llegue a ${nom(o)}.` : `${nom(o)} ya lo recibió.`));
  return true;
}
let tt; const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4200) };

/* ---------- piezas ---------- */
const carga = e => e.pend ? `<span class="tag w">${ic('sync')}Falta que le llegue a ${nom(otra(e.por))}</span>` : `<span class="tag">${ic('check')}${e.rx && e.rx - e.at > 3e5 ? `Llegó aquí después: ${fc(iso(new Date(e.rx)))}, ${hm(e.rx)}` : 'Lo tienen las dos'}</span>`;
const razon = (s, d, a) => { const b = base(d, a); if (!s.via) return ''; const c = s.via.com ? ` <q>${E(s.via.com)}</q>` : ''; return `<span class="sm">${s.h !== b ? `En lugar de ${nom(b)}.` : s.via.t === 'apela' ? 'Corregido.' : 'Volvió a su turno.'}${c}</span>` };
function tarea(d, a, full) {
  const s = pz(d, a), hoy = today(), m = s.h === S.yo, r = abiertos().find(r => r.d === d && (r.a === a || r.m === 'cambio' && T[r.a].par === a)), ch = !s.done && d >= hoy && choca(s.h, d, a), k = d + ':' + a, B = [];
  if (ed() && full && !r) {
    if (d >= hoy && !s.done) {
      if (m) { if (s.via?.t === 'cubre' && s.via.por === S.yo && base(d, a) !== S.yo) B.push(['ev:anula:' + k, 'Ya no la cubro', 1]); else B.push(['abre:pide:' + k, 'No puedo ese turno', 1]) }
      else B.push(['abre:cubre:' + k, 'Lo hago yo']);
    }
    if (d < hoy) B.push(['abre:apela:' + k, 'Pedir corrección', 1]);
  }
  return `<div class="task"><div class="hd"><span class="ic">${ic(T[a].i)}</span><span><b>${T[a].n}</b><span class="sm mut">${T[a].h ? h12(T[a].h) + ' · ' : ''}${m ? 'Te toca a ti' : 'Le toca a ' + nom(s.h)}</span>${s.done ? `<span class="tag">${ic('check')}Hecho${s.at ? ' ' + hm(s.at) : ''}</span>${s.pend ? `<span class="tag w">${ic('sync')}Falta enviar</span>` : ''}` : d < hoy ? '<span class="tag">Nadie lo marcó</span>' : ''}${razon(s, d, a)}${ch ? `<span class="tag w">${nom(s.h)} tiene ${E(ch.n)} a esa hora</span>` : ''}${r ? `<span class="tag w">Esperando respuesta de ${nom(otra(r.por))}</span>` : ''}</span>${av(s.h)}${ed() && m && d === hoy ? `<button class="ck" data-a="marca:${k}" aria-pressed="${s.done}" aria-label="Marcar hecho: ${tn(a)}">${ic('check')}</button>` : ''}</div>${B.length ? `<div class="row">${B.map(b => `<button class="btn g ${b[2] ? 's' : ''}" data-a="${b[0]}">${b[1]}</button>`).join('')}</div>` : ''}</div>`;
}
const pedido = r => { const n = nom(r.por), o = nom(otra(r.por)); return r.t === 'apela' ? `${n} pide corregir el ${fl(r.d)}: “${tn(r.a)}” lo hizo ${nom(r.hizo)}` : r.m === 'cambio' ? `${n} propone cambiar turnos con ${o} el ${fl(r.d)}: ${tn(r.a)} por ${tn(T[r.a].par)}` : `${n} pide a ${o} que la cubra el ${fl(r.d)}: ${tn(r.a)}` };
const pedidos = () => abiertos().map(r => { const mio = r.por === S.yo; return `<div class="req"><p><b>${pedido(r)}</b>${r.com ? `<br><q>${E(r.com)}</q>` : ''}</p>${r.pend ? carga(r) : ''}${!ed() ? `<p class="sm">Esperando respuesta de ${nom(otra(r.por))}.</p>` : mio ? `<div class="row"><span class="g sm">Esperando a ${nom(otra(r.por))}</span><button class="btn s" data-a="ev:retira::${r.id}">Retirar</button></div>` : `<p class="sm">${r.t === 'apela' ? (r.hizo !== base(r.d, r.a) ? `Si aceptas, cuenta 1 croqueta a favor de ${nom(r.hizo)}.` : 'Si aceptas, queda marcado como hecho.') : r.m === 'cambio' ? 'Es un cambio parejo, sin deuda.' : `Si aceptas, ${nom(r.por)} te deberá 1 croqueta cuando lo hagas.`}</p><div class="row"><button class="btn g" data-a="ev:si::${r.id}">Acepto</button><button class="btn s g" data-a="abre:no:${r.id}">No acepto</button></div>`}</div>` }).join('');
const desc = e => {
  const n = `<b>${nom(e.por)}</b>`, q = R.q[e.ref] || S.ev.find(x => x.id === e.ref), t = e.a && T[e.a] ? `${tn(e.a)}, ${fl(e.d)}` : '';
  switch (e.t) {
    case 'cubre': return [base(e.d, e.a) === e.por ? 'swap' : 'hueso', base(e.d, e.a) === e.por ? `${n} retoma su turno: ${t}` : `${n} cubre a ${nom(otra(e.por))}: ${t}`];
    case 'anula': return ['x', `${n} ya no cubre: ${t}`];
    case 'hecho': return ['check', `${n} marcó hecho: ${t}`];
    case 'nohecho': return ['x', `${n} desmarcó: ${t}`];
    case 'pide': return ['swap', pedido(e)];
    case 'apela': return ['balanza', pedido(e)];
    case 'resp': return [e.ok ? 'check' : 'x', `${n} ${e.ok ? 'aceptó' : 'no aceptó'}: ${q ? pedido(q) : 'un pedido'}`];
    case 'retira': return ['x', `${n} retiró su pedido${q ? ': ' + pedido(q) : ''}`];
    case 'nota': return ['nota', `${n} comentó sobre el ${fl(e.d)}`];
    case 'horario': return ['clock', `${n} agregó a su horario: ${E(e.n)}, ${cuando(e)}`];
    case 'quita': return ['clock', `${n} quitó de su horario${q ? ': ' + E(q.n) : ''}`];
  } return ['paw', n];
};
const cuando = b => `${b.fecha ? fl(b.fecha) : diasT(b.dias)}, ${h12(b.de)} a ${h12(b.a2)}`;
const diasT = a => { const k = [...(a || [])].sort().join(''); return k === '0123456' ? 'todos los días' : k === '12345' ? 'lunes a viernes' : k === '06' ? 'sábado y domingo' : [...a].sort((x, y) => (x || 7) - (y || 7)).map(d => DN[d]).join(', ') };
const fila = e => { const [i, t] = desc(e), v = R.q[e.id]; return `<div class="ev"><span class="ic">${ic(i)}</span><span><span>${t}</span>${e.com ? `<q>${E(e.com)}</q>` : ''}<span class="row"><span class="sm mut">${hm(e.at)}</span>${carga(e)}${v ? `<span class="tag">${v.res ? Cap(v.res) : vence(v) ? 'Venció sin respuesta' : 'Sin responder'}</span>` : ''}</span></span></div>` };
const deHoy = () => { const h = today() < INI ? INI : today(); return TK.map(a => [h, a]).sort((x, y) => (pz(...y).h === S.yo) - (pz(...x).h === S.yo)) };

/* ---------- vistas ---------- */
const mesDe = d => d.slice(0, 7), mes = () => S.mes || mesDe(today() < INI ? INI : today());
const V = {
  calendario() {
    const [y, m] = mes().split('-').map(Number), i0 = add(`${y}-${p2(m)}-01`, -new Date(y, m - 1, 1).getDay()), hoy = today(), W = [];
    const q = abiertos();
    for (let w = 0; w < 6; w++) {
      const ds = DN.map((_, i) => add(i0, w * 7 + i)); if (w && mesDe(ds[0]) !== mes()) break;
      W.push(ds.map(d => {
        const act = d >= INI, c = act && TK.some(a => pz(d, a).h !== base(d, a)), pe = S.ev.some(e => e.d === d && e.pend), rq = q.some(r => r.d === d);
        return `<button class="dd ${mesDe(d) !== mes() ? 'f' : ''} ${act ? '' : 'v'} ${d === hoy ? 'hoy' : ''}" data-a="abre:dia:${d}" aria-label="${fl(d)}${act ? `: 7 a. m. ${nom(pz(d, 'am').h)}, 7 p. m. ${nom(pz(d, 'pm').h)}` : ''}${c ? ', con cambio' : ''}${pe ? ', falta enviar' : ''}">${pd(d).getDate()}${act ? `<span class="pp">${['am', 'pm'].map(a => { const s = pz(d, a); return `<i class="${s.h} ${!s.done && d < hoy ? 'no' : ''}">${s.done ? ic('check') : nom(s.h)[0]}</i>` }).join('')}</span>` : ''}${c || rq ? `<u>${ic(rq ? 'swap' : 'hueso')}</u>` : ''}${pe ? '<s></s>' : ''}</button>`;
      }).join('') + (ds[0] >= INI ? `<div class="wl"><span>${ic('broom')}Limpieza <b class="${base(ds[0], 'limpieza')}">${nom(base(ds[0], 'limpieza'))}</b></span><span>${ic('pot')}Comida <b class="${base(ds[0], 'comida')}">${nom(base(ds[0], 'comida'))}</b></span></div>` : ''));
    }
    const h = deHoy();
    return `${pedidos()}<div class="home"><section class="card cal"><div class="row sp"><button class="x" data-a="mes:-1" aria-label="Mes anterior">${ic('l')}</button><h2 class="g" style="text-align:center">${Cap(MN[m - 1])} ${y}</h2><button class="x" data-a="mes:1" aria-label="Mes siguiente">${ic('r')}</button></div><div class="cg">${DC.map(d => `<small>${d}</small>`).join('')}${W.join('')}</div><p class="ley">Izquierda: 7 a. m. Derecha: 7 p. m.${S.ev.some(e => e.pend) ? ' El punto amarillo indica un cambio que la otra aún no recibe.' : ''}</p></section>
    <section class="list"><h2>${h[0][0] === hoy ? 'Hoy, ' + fl(hoy) : 'Así empieza el ' + fl(INI)}</h2>${h.map(([d, a]) => tarea(d, a, d === hoy)).join('')}</section></div>`;
  },
  historial() {
    const F = { todo: () => 1, cambios: e => ['cubre', 'anula', 'pide', 'resp', 'retira', 'nota'].includes(e.t), apelaciones: e => e.t === 'apela' || ['resp', 'retira'].includes(e.t) && R.q[e.ref]?.t === 'apela', cargar: e => e.pend };
    const L = S.ev.filter(F[S.fil] || F.todo).sort((a, b) => b.at - a.at).slice(0, 300), G = {}; L.forEach(e => (G[iso(new Date(e.at))] ??= []).push(e));
    return `<div class="chips">${[['todo', 'Todo'], ['cambios', 'Cambios'], ['apelaciones', 'Apelaciones'], ['cargar', `Falta enviar (${pendN()})`]].map(f => `<button class="fil" data-a="fil:${f[0]}" aria-pressed="${S.fil === f[0]}">${f[1]}</button>`).join('')}</div>${Object.keys(G).map(d => `<section class="card"><h2>${Cap(fl(d))}</h2>${G[d].map(fila).join('')}</section>`).join('') || `<div class="card">${S.fil === 'cargar' ? 'No hay nada pendiente: las dos tienen todo.' : 'Todavía no hay movimientos. Cada cambio aparecerá aquí con su fecha y comentario.'}</div>`}`;
  },
  croquetas() {
    const n = saldo(), deb = n > 0 ? 'andrea' : 'lorena', ac = otra(deb), k = Math.abs(n), C = croq(), ya = C.filter(c => c.done), fu = C.filter(c => !c.done).reverse();
    const it = c => `<button class="ln" data-a="abre:dia:${c.d}">${av(c.h)}<span><b>${nom(c.h)} ${c.done ? 'cubrió' : 'cubre'} a ${nom(c.de)}</b><span class="sm mut">${tn(c.a)} · ${fl(c.d)}</span>${c.via?.com ? `<q class="sm">${E(c.via.com)}</q>` : ''}${c.via?.pend || c.via?.resp?.pend ? carga({ pend: 1, por: c.via.resp?.pend ? c.via.resp.por : c.via.por }) : ''}${!c.done && c.d < today() ? '<span class="tag">Nadie lo marcó: no cuenta</span>' : ''}</span><b>${c.done ? '+1' : ''}</b></button>`;
    let prox = ''; if (ed() && S.yo === deb && k) { const L = []; for (let d = today() < INI ? INI : today(), i = 0; i < 7 && L.length < 4; i++, d = add(d, 1)) TK.forEach(a => { if (L.length < 4 && base(d, a) === ac && pz(d, a).h === ac && !pz(d, a).done) L.push([d, a]) }); prox = `<section class="card list"><div><h2>Paga cubriendo un turno</h2><p class="sm mut">Cada turno de ${nom(ac)} que hagas y marques descuenta 1 croqueta.</p></div>${L.map(([d, a]) => `<button class="ln" data-a="abre:cubre:${d}:${a}"><span class="ic">${ic(T[a].i)}</span><span><b>${tn(a)}</b><span class="sm mut">${Cap(fc(d))}</span></span>${ic('r')}</button>`).join('')}</section>` }
    return `<section class="card saldo">${k ? `<div class="pila">${Array(Math.min(k, 12)).fill(ic('hueso')).join('')}</div><strong>${nom(deb)} le debe ${k} ${k === 1 ? 'croqueta' : 'croquetas'} a ${nom(ac)}</strong>` : `<div class="row">${av('andrea')}${av('lorena')}</div><strong>Están a mano</strong>`}<p class="mut">Una croqueta es un turno que una hizo por la otra.</p></section>${prox}${fu.length ? `<section class="card"><h2>Acordado, falta hacerlo</h2><p class="sm mut">La croqueta cuenta cuando el turno se marca como hecho.</p>${fu.map(it).join('')}</section>` : ''}<section class="card"><h2>De dónde sale la cuenta</h2>${ya.map(it).join('') || '<p class="mut" style="padding-top:8px">Nadie ha cubierto a la otra todavía.</p>'}</section>`;
  },
  horarios() {
    return `<div class="home" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">${Object.keys(P).sort(p => p === S.yo ? -1 : 1).map(p => `<section class="card list"><div class="row">${av(p)}<h2 class="g">Horario de ${nom(p)}</h2></div>${Object.values(R.h).filter(b => b.por === p && (!b.fecha || b.fecha >= today())).map(b => `<div class="ln"><span class="ic">${ic(b.tipo === 'trabajo' ? 'bag' : b.tipo === 'clases' ? 'pen' : 'clock')}</span><span><b>${E(b.n)}</b><span class="sm mut">${Cap(cuando(b))}</span>${b.pend ? carga(b) : ''}</span>${p === S.yo ? `<button class="x" data-a="quita:${b.id}" aria-label="Quitar ${E(b.n)}">${ic('x')}</button>` : ''}</div>`).join('') || '<p class="mut">Todavía no puso su trabajo ni sus clases.</p>'}${p === S.yo ? `<button class="btn s" data-a="abre:horario">${ic('plus')}Agregar horario</button>` : ''}</section>`).join('')}</div>`;
  }
};
const TABS = [['calendario', 'Calendario', 'cal'], ['historial', 'Historial', 'lista'], ['croquetas', 'Croquetas', 'hueso'], ['horarios', 'Horarios', 'clock']];
function pinta() {
  const f = document.activeElement?.closest?.('#v')?.id && document.activeElement.dataset.a, n = pendN(), ok = S.st === 'ok', b = $('syn');
  $('nav').parentNode.hidden = !ok; $('nav').innerHTML = TABS.map(t => `<a href="#${t[0]}" ${S.v === t[0] ? 'aria-current="page"' : ''}>${ic(t[2])}${t[1]}</a>`).join('');
  $('who').hidden = !ok; $('who').style.display = ok ? '' : 'none'; $('who').innerHTML = av(S.yo) + (nom(S.yo) || 'Invitado');
  b.hidden = !ok; b.className = (S.sy ? 'on ' : '') + (n ? 'w' : ''); b.innerHTML = ic('sync') + (S.sy ? 'Pidiendo' : n ? `Falta enviar ${n}` : db?.estado().quienes.length ? 'Al día' : 'Pedir cambios');
  const hoy = today(), D = dif(INI, hoy), mias = TK.filter(a => D <= 0 && pz(hoy, a).h === S.yo), hechas = TK.filter(a => D <= 0 && pz(hoy, a).done).length;
  $('kib').style.transform = `translateY(${hechas ? 16 - 4 * hechas : 34}px)`;
  if (!ok) {
    $('su').textContent = S.st === 'load' ? 'Cargando el calendario…' : 'Andrea y Lorena se turnan, y todo queda registrado.';
    $('v').innerHTML = S.st === 'login' ? `<div class="card list ent"><h2>¿Quién entra?</h2>${Object.keys(P).map(p => `<button class="op" data-a="abre:clave:${p}">${av(p)}<span><b>${nom(p)}</b><span class="sm mut">Entra con su clave</span></span>${ic('r')}</button>`).join('')}<button class="op" data-a="invitado">${av()}<span><b>Invitado</b><span class="sm mut">Solo mira, sin clave</span></span>${ic('r')}</button></div>`
      : S.st === 'gate' ? '<div class="card list ent"><h2>Conecta este celular</h2><p>Abre el enlace que te mandó tu familia o pega aquí el código de la casa.</p><button class="btn" data-a="abre:codigo">Tengo un código</button><button class="btn s" data-a="crear">Crear el calendario de la casa</button></div>'
      : '';
    return;
  }
  const falt = mias.filter(a => !pz(hoy, a).done);
  $('su').textContent = D > 0 ? `Los turnos empiezan el ${fl(INI)}. ${D === 1 ? 'Falta 1 día' : `Faltan ${D} días`}.` : ed() ? !mias.length ? 'Hoy no te toca nada.' : !falt.length ? '¡Ya hiciste todo lo de hoy!' : 'Hoy te toca: ' + falt.map(a => tn(a).toLowerCase()).join(', ') + '.' : hechas === 4 ? 'Hoy ya está todo hecho.' : `Hoy van ${hechas} de 4 tareas hechas.`;
  $('v').innerHTML = V[S.v]();
  if (f) [...$('v').querySelectorAll('[data-a]')].find(x => x.dataset.a === f)?.focus({ preventScroll: true });
  if (D_?.k === 'dia' && $('d').open || D_?.k === 'sync' && $('d').open) { const y = $('d').scrollTop; abre(D_.k, ...D_.a); $('d').scrollTop = y }
}

/* ---------- ventanas ---------- */
let D_ = null;
const TM = [['chicle', 'Chicle', '#ffe0ec', '#cf226b', '#ffc93c'], ['lavanda', 'Lavanda', '#e9e0ff', '#6d3fd1', '#ffc93c'], ['durazno', 'Durazno', '#ffe3d1', '#c03c15', '#ffd84d'], ['menta', 'Menta', '#d3f4ec', '#08766b', '#ffd84d'], ['noche', 'Noche de cerezos', '#2a1230', '#ff7ab8', '#ffd166']];
const chip = (ty, n, v, l, on) => `<label class="ch"><input type="${ty}" name="${n}" value="${E(v)}" ${on ? 'checked' : ''}><span>${l}</span></label>`, fs = (l, b) => `<fieldset><legend>${l}</legend><div class="chips">${b}</div></fieldset>`;
const inp = (l, n, v, t = 'text', x = '') => `<div><label class="lb" for="f-${n}">${l}</label><input id="f-${n}" name="${n}" type="${t}" value="${E(v)}" ${x}></div>`;
const com = (l, ph) => `<div><label class="lb" for="f-com">${l}</label><textarea id="f-com" name="com" rows="2" maxlength="300" placeholder="${ph}"></textarea></div>`;
const form = (b, btn) => `<form id="fm" novalidate>${b}<p class="err" id="er" role="alert" hidden></p><button class="btn">${btn}</button></form>`;
const cab = (t, s) => `<div class="row sp" style="flex-wrap:nowrap;margin-bottom:${s ? 2 : 14}px"><h2 id="dt">${t}</h2><button class="x" type="button" data-a="cierra" aria-label="Cerrar">${ic('x')}</button></div>${s ? `<p class="mut" style="margin-bottom:14px">${s}</p>` : ''}`;
const W = {
  dia(d) {
    if (d < INI) return cab(Cap(fl(d)), `Los turnos empiezan el ${fl(INI)}.`) + `<div class="list">${eventosDe(d)}</div>`;
    const hoy = today(), hs = Object.keys(P).flatMap(p => horas(p, d).map(s => `${nom(p)}: ${E(s[2].n)}, ${h12(s[2].de)} a ${h12(s[2].a2)}`));
    return cab(Cap(fl(d)), d === hoy ? 'Hoy' : d < hoy ? (ed() ? 'Este día ya se cerró. Para corregirlo, la otra tiene que aceptar.' : 'Este día ya se cerró.') : '') + `<div class="list">${TK.map(a => tarea(d, a, true)).join('')}${hs.length ? `<h3>Horarios de ese día</h3><p>${hs.join('<br>')}</p>` : ''}${eventosDe(d)}${ed() && d >= hoy ? `<button class="btn s" data-a="abre:nota:${d}">${ic('nota')}Dejar un comentario</button>` : ''}</div>`;
  },
  cubre: (d, a) => { const pr = base(d, a) === S.yo; return cab(pr ? 'Retomar mi turno' : 'Lo hago yo', `${tn(a)}, ${fl(d)}`) + form(com('¿Por qué cambia?', 'Ej. Andrea tuvo que salir rápido') + (d === today() ? fs('¿Ya lo hiciste?', chip('radio', 'ya', '1', 'Sí, ya está') + chip('radio', 'ya', '0', 'Todavía no', true)) : '') + (pr ? '' : `<p class="sm mut">${nom(otra(S.yo))} te deberá 1 croqueta cuando lo marques como hecho.</p>`), 'Registrar cambio') },
  pide: (d, a) => { const o = otra(S.yo), s2 = pz(d, T[a].par), cam = s2.h === o && !s2.done; return cab('No puedo ese turno', `${tn(a)}, ${fl(d)}`) + form(fs(`¿Qué le propones a ${nom(o)}?`, chip('radio', 'm', 'cubre', 'Que me cubra: le debo 1 croqueta', true) + (cam ? chip('radio', 'm', 'cambio', `Cambiar: yo hago ${tn(T[a].par).toLowerCase()}`) : '')) + com('¿Por qué?', 'Ej. Salgo tarde del trabajo') + `<p class="sm mut">Tu turno no cambia hasta que ${nom(o)} acepte.</p>`, 'Enviar pedido') },
  apela: (d, a) => cab('Pedir corrección', `${tn(a)}, ${fl(d)}`) + form(fs('¿Quién lo hizo en realidad?', Object.keys(P).map(p => chip('radio', 'hizo', p, nom(p), p === S.yo)).join('')) + com('Explica qué pasó', 'Ej. Le di de comer yo y me olvidé de marcarlo') + `<p class="sm mut">Se corrige solo si ${nom(otra(S.yo))} acepta.</p>`, 'Enviar apelación'),
  no: id => cab('No aceptar', pedido(R.q[id])) + form(com('¿Por qué no?', 'Ej. Yo también tengo clases a esa hora'), 'Responder que no'),
  nota: d => cab('Dejar un comentario', Cap(fl(d))) + form(com('Comentario', 'Ej. Queda poca comida, hay que comprar'), 'Guardar comentario'),
  horario: () => cab('Agregar horario') + form(fs('Tipo', [['trabajo', 'Trabajo'], ['clases', 'Clases'], ['otro', 'Otro']].map((k, i) => chip('radio', 'tipo', k[0], k[1], !i)).join('')) + inp('Nombre (opcional)', 'n', '', 'text', 'maxlength="30" placeholder="Ej. Clase de inglés"') + fs('¿Cuándo?', chip('radio', 'rep', 'sem', 'Cada semana', true) + chip('radio', 'rep', 'dia', 'Un solo día')) + `<div data-if="sem">${fs('Días', [1, 2, 3, 4, 5, 6, 0].map(i => chip('checkbox', 'dias', i, DC[i], i > 0 && i < 6)).join(''))}</div><div data-if="dia">${inp('Fecha', 'fecha', today(), 'date')}</div><div class="pair">${inp('Desde', 'de', '08:00', 'time')}${inp('Hasta', 'a2', '17:00', 'time')}</div>`, 'Guardar'),
  clave: p => cab('Hola, ' + nom(p)) + form(inp('Tu clave de 4 números', 'pin', '', 'text', 'inputmode="numeric" maxlength="4" autocomplete="off"'), 'Entrar'),
  codigo: () => cab('Conectar con un código') + form(inp('Código o enlace', 'code', '', 'text', 'autocomplete="off" autocapitalize="none" spellcheck="false"'), 'Conectar'),
  tema: () => cab('Elige tus colores') + `<div class="list">${TM.map(t => `<button class="op" data-a="tema:${t[0]}" aria-pressed="${document.documentElement.dataset.t === t[0]}"><span class="sw"><i style="background:${t[2]}"></i><i style="background:${t[3]}"></i><i style="background:${t[4]}"></i></span><b>${t[1]}</b></button>`).join('')}</div>`,
  menu: () => cab(ed() ? nom(S.yo) : 'Invitado', ed() ? '' : 'Puedes ver todo, sin hacer cambios.') + `<div class="list">${`<button class="op" data-a="link"><span class="ic">${ic('copy')}</span><span><b>Compartir el enlace</b><span class="sm mut">Sirve para Andrea, Lorena e invitados. Mándalo solo a la familia.</span></span></button><div class="op"><span class="ic">${ic('home')}</span><span><b>Código de la casa</b><span class="sm mut" style="overflow-wrap:anywhere;user-select:all">${E(LS.get('casa'))}</span></span></div>`}<button class="op" data-a="salir"><span class="ic">${ic('salir')}</span><b>Salir y cambiar de persona</b></button></div>`,
  sync() {
    const pe = S.ev.filter(e => e.pend).sort((a, b) => b.at - a.at), { listo, quienes } = db.estado(), gente = [...Object.keys(P), 'invitado'].filter(p => p !== S.yo);
    return cab('Sincronización', S.sy ? 'Buscando los otros celulares…' : !listo ? 'Sin internet. Tus cambios están guardados en este celular.' : quienes.length ? 'Conectado: los cambios llegan al instante.' : 'Nadie más tiene la app abierta ahora.') + `<div class="list"><div>${gente.map(p => { const on = quienes.includes(p), v = db.visto(p); return `<div class="ln">${av(p)}<span><b>${nom(p) || 'Invitados'}</b><span class="sm mut">${on ? 'Con la app abierta ahora' : v ? 'Última conexión: ' + hace(v) : 'Todavía no se conecta con este celular'}</span></span>${on ? ic('check') : ''}</div>` }).join('')}</div><button class="btn ${S.sy ? 'gira' : ''}" data-a="sync" ${S.sy ? 'disabled' : ''}>${ic('sync')}Pedir cambios ahora</button>${pe.length ? `<h3>Falta enviar ${pe.length}</h3><div>${pe.slice(0, 20).map(fila).join('')}</div>` : ''}<h3>¿No coinciden en línea?</h3><p class="sm">Manda tus cambios por WhatsApp. Al abrir el enlace, se agregan en el otro celular.</p><div class="row"><button class="btn s g" data-a="mandar">Mandar por WhatsApp</button><button class="btn s g" data-a="abre:pegar">Pegar un enlace</button></div></div>`;
  },
  pegar: () => cab('Pegar cambios') + form(inp('Enlace que te mandaron', 'code', '', 'text', 'autocomplete="off" autocapitalize="none" spellcheck="false"'), 'Agregar cambios')
};
const eventosDe = d => { const L = S.ev.filter(e => e.d === d || R.q[e.ref]?.d === d && ['resp', 'retira'].includes(e.t)).sort((a, b) => b.at - a.at); return L.length ? `<h3>Lo que pasó este día</h3><div>${L.map(e => fila(e).replace('<span class="sm mut">', `<span class="sm mut">${Cap(fc(iso(new Date(e.at))))}, `)).join('')}</div>` : '' };
function abre(k, ...a) { D_ = { k, a }; const d = $('d'); d.innerHTML = W[k](...a); vis(); if (!d.open) d.showModal(); if (k === 'clave') $('f-pin').focus() }
const vis = () => { const r = $('d').querySelector('[name=rep]:checked'); if (r) $('d').querySelectorAll('[data-if]').forEach(x => x.hidden = x.dataset.if !== r.value) };
$('d').addEventListener('change', vis); $('d').addEventListener('close', () => { D_ = null });
$('d').addEventListener('click', e => { if (e.target === $('d') && !$('fm')) $('d').close() });
$('d').addEventListener('input', e => { if (e.target.id === 'f-pin') { e.target.value = e.target.value.replace(/\D/g, ''); if (e.target.value.length === 4) $('fm').requestSubmit() } });
let fallos = 0, hasta = 0, ocup = false;
const huella = async (p, pin) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('perritos-' + p), iterations: 300000 }, k, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') };
$('d').addEventListener('submit', async e => {
  e.preventDefault(); if (ocup) return; const f = new FormData(e.target), g = n => String(f.get(n) || '').trim(), { k, a } = D_, [d, t] = a, er = m => { $('er').textContent = m; $('er').hidden = false }, c = g('com');
  ocup = true; try {
    if (k === 'clave') {
      if (Date.now() < hasta) return er(`Espera ${Math.ceil((hasta - Date.now()) / 1000)} segundos y prueba otra vez.`);
      if (await huella(d, g('pin')) !== window.CLAVES[d]) { $('f-pin').value = ''; $('f-pin').focus(); if (++fallos >= 5) { hasta = Date.now() + 30000; fallos = 0 } return er('Esa no es la clave.') }
      fallos = 0; return entra(d);
    }
    if (k === 'pegar') { const n = await recibe(g('code')); return n == null ? er('Ese enlace no es de esta casa o está incompleto.') : $('d').close() }
    if (k === 'codigo') { const x = codigo(g('code')); return x ? conecta(x) : er('Ese código no está completo. Cópialo de nuevo.') }
    if (['cubre', 'pide', 'apela', 'nota', 'no'].includes(k) && c.length < 3) return er('Escribe un comentario para que quede registrado.');
    const hoy = today(); if (['cubre', 'pide', 'nota'].includes(k) && d < hoy) return er('Ese día ya pasó. Pide una corrección.');
    let ok;
    if (k === 'cubre') { if (pz(d, t).done || pz(d, t).h === S.yo) return er('Este turno ya cambió. Cierra y revisa el día.'); ok = await reg({ t: 'cubre', d, a: t, com: c }, 'Cambio registrado'); if (ok && g('ya') === '1') ok = await reg({ t: 'hecho', d, a: t }, 'Cambio registrado y marcado como hecho') }
    if (k === 'pide') ok = await reg({ t: 'pide', d, a: t, m: g('m'), com: c }, 'Pedido enviado');
    if (k === 'apela') ok = await reg({ t: 'apela', d, a: t, hizo: g('hizo'), com: c }, 'Apelación enviada');
    if (k === 'no') ok = await reg({ t: 'resp', ref: d, ok: false, com: c }, 'Respuesta registrada');
    if (k === 'nota') ok = await reg({ t: 'nota', d, com: c }, 'Comentario guardado');
    if (k === 'horario') {
      const u = g('rep') === 'dia', dias = f.getAll('dias').map(Number); if (!g('de') || !g('a2') || g('de') === g('a2')) return er('Revisa la hora de inicio y la de fin.'); if (u ? !g('fecha') : !dias.length) return er(u ? 'Falta la fecha.' : 'Marca al menos un día.');
      ok = await reg({ t: 'horario', tipo: g('tipo'), n: g('n') || { trabajo: 'Trabajo', clases: 'Clases', otro: 'Ocupada' }[g('tipo')], de: g('de'), a2: g('a2'), dias: u ? [] : dias, fecha: u ? g('fecha') : null }, 'Horario guardado');
    }
    if (ok) $('d').close(); else er('No se pudo guardar. Intenta otra vez.');
  } finally { ocup = false }
});

/* ---------- acciones ---------- */
function corazones(el) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const r = el.getBoundingClientRect(), C = ['#ff8fb8', '#b79bff', '#ffb36b', '#7fdccb', '#ffd84d']; for (let i = 0; i < 14; i++) { const h = document.createElement('div'); h.className = 'ht'; h.innerHTML = `<svg viewBox="0 0 40 40" fill="${C[i % 5]}">${i % 3 ? SH.corazon : SH.flor}</svg>`; h.style.cssText = `left:${r.left + r.width / 2 - 11}px;top:${r.top + r.height / 2 - 11}px;--x:${(Math.random() - .5) * 240}px;--y:${-40 - Math.random() * 170}px;--r:${Math.random() * 300 - 150}deg`; ($('d').open ? $('d') : document.body).append(h); setTimeout(() => h.remove(), 1000) } }
let bt; const bark = () => { document.querySelectorAll('.d').forEach((g, i) => { g.classList.remove('hop'); setTimeout(() => g.classList.add('hop'), 30 + i * 130) }); $('say').classList.add('on'); clearTimeout(bt); bt = setTimeout(() => $('say').classList.remove('on'), 1100) };
const tema = t => { document.documentElement.dataset.t = TM.some(x => x[0] === t) ? t : 'chicle' };
const codigo = t => String(t).trim().match(/(?:casa=)?([a-z0-9]{16,40})(?:&ver=1)?$/)?.[1];
const conecta = c => { LS.set('casa', c); history.replaceState(null, '', location.pathname); location.reload() };
const entra = p => { S.yo = p; LS.set('yo', p); if ($('d').open) $('d').close(); S.v = 'calendario'; history.replaceState(null, '', '#calendario'); scrollTo(0, 0); db.entra(p); listo() };
async function sincroniza(auto) {
  if (S.sy || !db || S.st !== 'ok') return; const antes = S.ev.length;
  S.sy = true; pinta(); db.pide(); for (let i = 0; i < 12 && !(i > 3 && db.estado().quienes.length); i++) await new Promise(ok => setTimeout(ok, 500));
  S.sy = false; pinta(); const n = S.ev.length - antes, q = db.estado().quienes.map(p => nom(p) || 'un invitado');
  if (!auto) toast(!db.estado().listo ? 'Sin internet. Tus cambios siguen guardados aquí.' : !q.length ? 'Nadie más tiene la app abierta. Puedes mandar los cambios por WhatsApp.' : (n > 0 ? (n === 1 ? "Llegó 1 cambio" : `Llegaron ${n} cambios`) : 'Todo al día') + ` con ${q.join(' y ')}.`);
}
const recibe = async t => { try { const n = await db.desempaca(t); if (n != null) toast(n ? (n === 1 ? "Se agregó 1 cambio" : `Se agregaron ${n} cambios`) : 'Ya tenías esos cambios'); return n } catch (e) { console.warn(e); return null } };
async function comparte(t, u) { if (navigator.share) try { return await navigator.share({ text: t + ' ' + u }) } catch (e) { if (e.name === 'AbortError') return } try { await navigator.clipboard.writeText(t + ' ' + u); toast('Enlace copiado. Pégalo en WhatsApp.') } catch { toast('No se pudo copiar en este navegador.') } }
let arm = '';
const X = {
  bark, sync: () => sincroniza(), cierra: () => $('d').close(), tema(t) { tema(t); LS.set('tema', t); abre('tema') }, fil(f) { S.fil = f; pinta() },
  abre(k, ...a) { abre(k, ...a); if (k === 'sync') sincroniza(true) },
  async mandar() { const { n, txt } = await db.empaca(), u = location.origin + location.pathname + '#' + txt, t = n ? `Cambios de los perritos (${n}). Ábrelo para agregarlos:` : 'Confirmo que recibí los cambios de los perritos. Ábrelo:'; comparte(t, u) },
  mes(n) { const [y, m] = mes().split('-').map(Number), d = new Date(y, m - 1 + +n, 1, 12); S.mes = mesDe(iso(d)); pinta() },
  invitado: () => entra('invitado'), salir() { LS.set('yo', null); S.yo = null; db.entra(null); $('d').close(); S.st = 'login'; pinta() },
  async marca(d, a) { if (d !== today() || ocup) return toast('Ese día ya se cerró'); ocup = true; const n = !pz(d, a).done; if (n) { corazones(this); bark() } await reg({ t: n ? 'hecho' : 'nohecho', d, a }, n ? '¡Bien hecho!' : 'Quedó sin marcar'); ocup = false },
  async ev(t, d, a, id) {
    if (ocup) return; ocup = true; try {
      if (t === 'anula') await reg({ t, d, a }, 'El turno vuelve a ' + nom(base(d, a)));
      else { id = id || a; if (t === 'si') await reg({ t: 'resp', ref: id, ok: true }, 'Aceptado'); if (t === 'retira') await reg({ t, ref: id }, 'Pedido retirado') }
    } finally { ocup = false }
  },
  async quita(id) { if (arm !== id) { arm = id; toast('Toca otra vez la X para quitarlo'); setTimeout(() => arm = '', 4000); return } arm = ''; await reg({ t: 'quita', ref: id }, 'Horario quitado') },
  async crear() { const c = [...crypto.getRandomValues(new Uint8Array(20))].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); conecta(c) },
  link: () => comparte('Calendario de los perritos:', location.origin + location.pathname + '#casa=' + LS.get('casa'))
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [f, ...a] = b.dataset.a.split(':'); X[f]?.apply(b, a) });
let porAbrir = '';
const ruta = () => { const h = location.hash.slice(1); if (h.startsWith('casa=') && codigo(h)) { conecta(codigo(h)); return true } if (h.startsWith('m=')) { history.replaceState(null, '', '#calendario'); if (db) recibe(h).then(n => n == null && toast('Ese enlace no es de esta casa o está incompleto.')); else porAbrir = h } const v = V[h] ? h : 'calendario'; if (v !== S.v) { S.v = v; scrollTo(0, 0) } pinta() };
addEventListener('hashchange', ruta); document.addEventListener('visibilitychange', () => { if (!document.hidden) pinta() });
setInterval(() => { if (!document.hidden && S.st === 'ok' && !$('fm')) pinta() }, 60000);

/* ---------- arranque ---------- */
let datos = false;
const listo = () => { S.st = !datos ? 'load' : S.yo ? 'ok' : 'login'; pinta() };
function arranca() {
  if (!LS.get('casa')) { S.st = 'gate'; return pinta() }
  db = Datos.abrir(LS.get('casa'), L => {
    const n = L.length; S.ev = L; R = leer(L); datos = true;
    if (S.st === 'ok' && n > vistos && vistos >= 0) { const u = [...L].sort((a, b) => (b.rx || 0) - (a.rx || 0))[0]; if (u?.rx && u.por !== S.yo && !S.sy) toast(`Llegó un cambio de ${nom(u.por)}`) }
    vistos = n; listo();
  });
  if (S.yo) db.entra(S.yo);
  if (porAbrir) recibe(porAbrir).then(n => n == null && toast('Ese enlace no es de esta casa o está incompleto.'));
  navigator.storage?.persist?.().catch(() => {});
}
let vistos = -1;
$('dogs').innerHTML = PERROS; $('pal').innerHTML = ic('brush'); tema(LS.get('tema'));
if (!ruta()) arranca();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
