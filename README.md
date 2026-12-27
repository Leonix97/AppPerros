# Turnos de los perritos

Calendario web para que Andrea y Lorena se repartan el cuidado de los perros de la casa. La familia entra como invitada y puede ver todo, sin hacer cambios.

## Cómo funciona

- **Inicio:** domingo 10 de enero de 2027. Se cambia en `config.js` (`INICIO`).
- **Dar de comer:** Lorena a las 7 a. m. y Andrea a las 7 p. m.
- **Limpieza y comida:** se intercalan cada semana, de domingo a sábado. La primera semana Andrea limpia y Lorena prepara la comida.
- **Cambios:** una puede cubrir a la otra, pedirle que la cubra o proponer un cambio parejo. Siempre se pide un comentario.
- **Croquetas:** cada turno que una hace por la otra vale 1 croqueta. Cuenta cuando el turno se marca como hecho, y se paga cubriendo un turno.
- **Días pasados:** quedan cerrados. Para corregir uno se envía una apelación y la otra tiene que aceptarla.
- **Historial:** todo queda registrado con fecha, hora y comentario. Se agrega, pero no se edita ni se borra.

## Publicarla

1. En este repositorio: **Settings > Pages**, rama **main**, carpeta **/ (root)**, y guarda.
2. En unos minutos abre en `https://leonix97.github.io/AppPerros/`.
3. Toca **Crear el calendario de la casa**. Hazlo una sola vez y en un solo celular.
4. Entra, toca tu nombre arriba a la izquierda, elige **Compartir el enlace** y mándalo a la familia. El mismo sirve para todos.
5. Andrea y Lorena entran con su clave. Los demás, como **Invitado**.

## Sincronización sin base de datos

- Cada celular guarda una copia completa del historial.
- Con la app abierta en dos celulares a la vez, se conectan directamente (WebRTC, como en Cartas) y los cambios llegan al instante.
- Al abrir la app o tocar **Pedir cambios**, cada celular recibe lo que le falta.
- Un invitado también sirve de puente: recibe el cambio de una y se lo pasa a la otra cuando se conecte.
- Un cambio dice **Falta que le llegue a...** hasta que el celular de la otra confirma que lo recibió.
- Si no coinciden con la app abierta, **Mandar por WhatsApp** envía los cambios dentro de un enlace. Al abrirlo se agregan.
- En iPhone, si la app está en la pantalla de inicio, usa **Pegar un enlace**: Safari y la app instalada guardan datos por separado.

PeerJS (servidor público y gratuito) solo presenta a los celulares; los turnos no se guardan ahí. Hace falta internet para encontrarse. Si no logran conectarse con datos móviles, prueba con el mismo Wi-Fi o por WhatsApp.

## Seguridad

- Quien tenga el enlace de la casa puede ver el calendario. No lo publiques ni lo subas a este repositorio.
- Antes de compartir datos, cada celular demuestra que conoce el código de la casa.
- Las claves son de 4 números y se comprueban en el celular: sirven entre hermanas, no contra alguien con conocimientos técnicos.
- Si se borran los datos del navegador, la copia vuelve al conectarse con otro celular de la casa.

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `index.html`, `estilos.css`, `dibujos.js` | Página, colores e ilustraciones |
| `app.js` | Turnos, croquetas, pedidos e historial |
| `config.js` | Fecha de inicio y claves cifradas |
| `datos.js` | Guarda el historial y junta las copias |
| `red.js` | Conexión directa entre celulares |
| `peerjs.js` | Librería PeerJS 1.5.5 (MIT) |
| `sw.js`, `manifest.json`, `icono-*.png` | Permiten instalarla y abrirla sin internet |
