# Turnos de los perritos

App web para que las hermanas se repartan el cuidado de los perros de la casa: darles de comer, preparar y comprar la comida, y limpiar. Cada una pone su horario, la app reparte los turnos y la mamá puede ver a quién le toca cada cosa. No se necesita cuenta para usarla.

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

1. Abre la app y toca **Crear una agenda nueva**. Hazlo una sola vez: cada agenda tiene su propio código.
2. En **Casa > Compartir**, manda el **Enlace para mis hermanas** y el **Enlace para mamá, solo ver**.
3. Para tenerla como app: menú del navegador > **Agregar a pantalla de inicio**. En iPhone puede pedir el código la primera vez; está en **Casa > Compartir**.

## Cómo se guardan los datos

- Todo se guarda primero en el celular, así que la app funciona sin internet.
- Con internet, los cambios se envían y llegan solos. Además se revisa cada 10 minutos con la app abierta y al recuperar la señal.
- El botón **Sincronizar** lo hace en el momento y muestra cuándo fue la última vez o si quedan cambios por enviar.
- Para enviar los cambios pendientes hay que abrir la app con internet: cerrada no sincroniza.

## Seguridad

- No hay contraseñas. **Quien tenga el enlace o el código puede ver y cambiar la agenda.** No lo publiques ni lo subas a este repositorio.
- El enlace de la mamá oculta los botones de editar, pero lleva el mismo código. Es una comodidad, no un candado.
- Los valores de `config.js` no son secretos. Lo que protege los datos son las reglas y el código de 20 caracteres.

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | Toda la app: diseño, pantallas y reparto de turnos |
| `config.js` | Configuración de tu Firebase (lo único que debes editar) |
| `datos.js` | Guarda y lee los datos |
| `firebase-lib.js` | Librería de Firebase 13.5.1 (Apache 2.0), sin modificar |
| `firestore.rules` | Reglas para pegar en Firebase |
| `sw.js`, `manifest.json`, `icono-*.png` | Permiten instalarla y abrirla sin internet |
