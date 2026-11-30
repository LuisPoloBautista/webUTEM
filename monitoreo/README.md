# Monitor central Ignite

El equipo Ignite usa un solo monitor para consultar los portales del proyecto. AyA es el primer cliente registrado. Las cuentas del monitor son independientes de las cuentas de cada portal.

## Ejecutar en local

Con Node.js 22 o superior, arranca los dos servidores desde la raíz del repositorio en terminales separadas:

```powershell
node aya/server.mjs --demo
```

```powershell
node monitoreo/server.mjs --demo
```

Por defecto, AyA escucha en `http://localhost:4174` y el monitor en `http://localhost:4180`. Puedes cambiar los puertos con `AYA_PORT` e `IGNITE_PORT`. Reinicia AyA después de actualizar el código para activar la captura de eventos.

En un espacio de trabajo nuevo, define `IGNITE_DEMO_PASSWORD` para inicializar el usuario `soporte_ignite`. Después del primer arranque puedes retirar la variable. Los administradores crean y asignan roles a las demás cuentas en **Usuarios**.

## Definiciones de actividad

- **Inicios de sesión** cuenta cada autenticación exitosa. Los intentos fallidos quedan fuera.
- **Páginas vistas** cuenta las cargas de páginas autenticadas. Volver a cargar una página cuenta como una vista nueva.
- **Clics** cuenta interacciones medidas con navegación, productos, informes, agenda y enlaces externos. Un clic hacia un servicio externo indica la salida desde el portal. La actividad dentro del servicio queda fuera del alcance.
- **Usuarios únicos** cuenta IDs de cuentas con al menos un evento. El registro usa identificadores internos y omite nombres, correos, contraseñas, notas, IP y valores de formularios.

El monitor permite filtrar por cliente y por 7, 30 o 90 días. Los totales diarios se agrupan en UTC. La actividad reciente usa hora de Ciudad de México.

## Estructura y despliegue en infraestructura propia

- `monitoreo/server.mjs` atiende la consola interna. Sus cuentas se guardan en `ignite.users.json` con hashes scrypt. El modo demo y producción usan directorios distintos. El archivo `monitoreo/index.html` es el visor manual anterior. El servicio Node monta la consola nueva.
- `monitoreo/clientes.mjs` registra los clientes del monitor. Añade la ficha de cada nuevo portal con ID único, nombre, catálogo de páginas y destinos.
- `shared/telemetry.mjs` escribe y lee NDJSON por cliente y día, en una carpeta privada. Cada portal registra actividad con su propio ID. `shared/activity.js` registra clics de interfaz y el servidor valida su sesión y catálogo antes de guardarlos. El monitor lee el mismo volumen.

En producción, ejecuta ambos servicios Node detrás de HTTPS. Define `IGNITE_TELEMETRY_DIR` con la misma ruta persistente para el monitor y los portales. Usa cuentas de sistema y permisos de archivo que permitan escritura al proceso del portal y lectura al monitor. Mantén privados esos directorios y respáldalos.

Para el monitor define `IGNITE_ORIGIN` con su origen HTTPS exacto y `IGNITE_ADMIN_PASSWORD` con una contraseña propia de 16 a 128 caracteres durante el primer arranque. `IGNITE_ACCOUNTS_DIR` permite ubicar el JSON en un volumen privado. El modo demo escucha en loopback. Mantén una sola instancia por archivo de cuentas. Si los servicios crecen a varios hosts, sustituye la carpeta compartida por una base de eventos o ingestión central autenticada.
