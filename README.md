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

## 1. Publicarla en GitHub Pages

1. En este repositorio: **Settings > Pages**.
2. En **Source** elige **Deploy from a branch**, rama **main**, carpeta **/ (root)**, y guarda.
3. En unos minutos abre en `https://leonix97.github.io/AppPerros/`.

En este punto la app ya funciona, pero en **modo prueba**: guarda solo en el celular donde se usa.

## 2. Conectar Firebase para que todas vean lo mismo

1. Entra a [console.firebase.google.com](https://console.firebase.google.com) y crea un proyecto. Alcanza el plan gratuito y no hace falta Google Analytics.
2. Abre **Firestore Database**, crea la base de datos en **modo producción** y elige una ubicación.
3. En la pestaña **Reglas**, borra lo que haya, pega todo el contenido de [`firestore.rules`](firestore.rules) y toca **Publicar**.
4. En **Configuración del proyecto > Tus apps**, agrega una app **Web** (`</>`). No marques Hosting.
5. Firebase muestra un bloque `firebaseConfig`. Copia sus valores a [`config.js`](config.js) y guarda el cambio en `main`.

## 3. Compartirla con la familia

1. Abre la app y toca **Crear el calendario de la casa**. Hazlo una sola vez.
2. Entra, toca tu nombre arriba a la izquierda y elige **Compartir el enlace**. El mismo enlace sirve para todos.
3. Andrea y Lorena entran con su clave. Los demás entran como **Invitado**.
4. Para tenerla como app: menú del navegador > **Agregar a pantalla de inicio**. En iPhone puede pedir el código de la casa la primera vez.

## Sincronización

- Todo se guarda primero en el celular, así que funciona sin internet.
- Lo que aún no llegó a internet aparece como **Falta cargar** en el calendario, el historial y el botón de arriba.
- Si un cambio se cargó más tarde de lo que se hizo, el historial muestra las dos horas.
- El botón de arriba sincroniza, lista lo pendiente y muestra la última conexión de cada una.
- Con la app cerrada no se envía nada: hay que abrirla con internet.

## Seguridad

- Quien tenga el enlace puede ver el calendario. No lo publiques ni lo subas a este repositorio.
- Las claves evitan confusiones y que una entre como la otra, pero son de 4 números y se comprueban en el celular: alguien con conocimientos técnicos podría saltárselas.
- Las reglas de Firebase sí impiden borrar o cambiar el historial.

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `index.html`, `estilos.css`, `dibujos.js` | Página, colores e ilustraciones |
| `app.js` | Turnos, croquetas, pedidos e historial |
| `config.js` | Tu Firebase, la fecha de inicio y las claves cifradas |
| `datos.js` | Guarda y lee los datos |
| `firebase-lib.js` | Librería de Firebase 13.5.1 (Apache 2.0), sin modificar |
| `firestore.rules` | Reglas para pegar en Firebase |
| `sw.js`, `manifest.json`, `icono-*.png` | Permiten instalarla y abrirla sin internet |
