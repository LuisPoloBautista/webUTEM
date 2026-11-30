# Portal institucional AyA · Ignite

## Probar en local

Con Node.js 22 o superior, ejecuta desde la raíz:

```powershell
node aya/server.mjs --demo
```

Abre `http://localhost:4174` e ingresa con **admin / root**. El modo demo escucha únicamente en el equipo local. En **Recursos → Administración** puedes crear usuarios y reasignar roles. Las demás cuentas inician sesión con su correo.

Si en el puerto 4174 quedó abierto el servidor estático de Python, detenlo con `Ctrl+C` en esa terminal y arranca Node. También puedes usar otro puerto con `$env:AYA_PORT = "4175"` antes de iniciar Node. En el servidor correcto, una sesión nueva llega a `/login`. Si ya habías iniciado sesión, usa **Salir** para ver el formulario otra vez.

| Rol | Acceso |
|---|---|
| Superusuario | Todo el portal y gestión de administradores, gestión y consulta. |
| Administrador | Todo el portal y gestión de cuentas de gestión y consulta. |
| Gestión | Productos, Staff, estadísticas, informes, calendario, plan y recursos operativos. |
| Consulta | Mi institución, productos y accesos de consulta, manuales y Club de Miembros. |

El servidor aplica permisos al menú y a cada página y operación. Las cuentas y la agenda siguen guardadas tras reiniciar. Las sesiones se vuelven a iniciar al reiniciar el proceso.

En **Mi calendario**, selecciona una fecha para registrar una cita o reunión. Las personas con acceso al calendario pueden consultar y editar los eventos compartidos. Si el navegador conserva reuniones de la demo anterior en el mismo origen, aparece **Importar agenda local**. La importación evita duplicados y conserva la copia original. Los usuarios también pueden reservar con Luis o Laura mediante Calendly. Las reservas de Calendly se gestionan allí y no se sincronizan automáticamente al JSON del portal.

## Infraestructura propia

Ejecuta `node aya/server.mjs` detrás de un proxy HTTPS. Configura estas variables en el entorno del servicio:

- `AYA_ORIGIN` con el origen HTTPS exacto del portal, sin barra final.
- `AYA_DATA_DIR` con una ruta privada en almacenamiento persistente, con permisos limitados a la cuenta del servicio y respaldo.
- `AYA_ADMIN_PASSWORD` con una contraseña de 16 a 128 caracteres para crear el superusuario en el primer arranque. Retírala del entorno después de la inicialización.
- `AYA_PORT` y `AYA_HOST` si necesitas cambiar el puerto 4174 o la escucha local predeterminada.

Los archivos `aya.users.json` y `aya.agenda.json` quedan en el directorio de datos privado. El primero contiene nombres, correos, roles y hashes scrypt con salt. El segundo se crea al guardar el primer evento. La demo y el servicio usan directorios separados por defecto. Ejecuta una sola instancia por archivo JSON. Para escalar a varias réplicas, migra cuentas, agenda y sesiones a un almacenamiento compartido transaccional. Sirve el portal a través de Node y reserva `dist-aya/public/` para recursos estáticos.

## Estructura

- `institution.mjs` define identidad, navegación, productos y accesos. Koha tiene URL independientes para OPAC, Staff y estadísticas. Las URL de EDS y Odilo siguen pendientes.
- `access.mjs`, `../shared/accounts.mjs`, `agenda.mjs` y `server.mjs` controlan permisos, persistencia y autenticación.
- `build.mjs` renderiza las páginas y prepara los recursos. `styles.css` define el diseño compartido.
- `content/` conserva el contenido del informe de referencia. `charts.mjs` genera gráficos y tablas. Con el archivo original en `ejemplo/`, puedes regenerar los fragmentos con `node aya/import-reference.mjs`.
- `portal.js` y `calendar.js` activan las interacciones en el navegador.
- `telemetry-config.mjs` define las páginas y acciones medidas en el [monitor central](../monitoreo/README.md).
