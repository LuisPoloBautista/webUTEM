# Portal UTEM · Piloto Ignite

Este repositorio también contiene el [portal AyA](aya/README.md) y el [monitor central de Ignite](monitoreo/README.md). Cada portal conserva su propio arranque. El monitor interno reúne la actividad de los clientes registrados.

## Revisar el piloto

Ejecuta `node build.mjs` y sirve `dist` por HTTP, por ejemplo con `python -m http.server 4173 --directory dist`. Abre `http://localhost:4173` e ingresa con **admin / root**. En **Informes**, revisa el listado trimestral de 2026 y 2025. Los informes aún no tienen archivos enlazados y el botón de generación está deshabilitado. Repite la revisión del menú en móvil y pasa por **Administración** para ver las 13 casillas.

El login es una simulación ejecutada en el navegador. Cualquier persona con acceso a los archivos puede ver el código y los datos. La sesión, el feedback, las vistas y las casillas son locales a la pestaña y se reinician al cerrar sesión. El piloto contiene cifras de ejemplo y no debe recibir datos privados ni credenciales reales. Antes de la publicación a clientes, conectar autenticación por correo, permisos por institución y por rol, almacenamiento de datos y protección de informes y descargas en servidor.

## Render

Para un entorno de demostración autorizado, usa **Static Site** con `node build.mjs` en **Build Command**, `dist` en **Publish Directory** y deja **Root Directory** vacío. En un sitio creado manualmente, cambia estos valores desde su configuración antes de subir el piloto. El build copia solo los archivos del portal, y deja fuera el informe de referencia en `ejemplo`. El archivo `render.yaml` contiene la configuración equivalente para Blueprint. Valida con Laura la audiencia de la demo antes de desplegar.

## Validación de UTEM

| Pendiente | Responsable de seguimiento | Siguiente corte propuesto |
|---|---|---|
| Confirmar productos, contactos y enlaces, incluida la instancia de DSpace del dashboard recibido y enlaces de Sibutem, Servidores y Soporte | Luis con Laura | Revisión interna del piloto |
| Probar dashboards con una cuenta autorizada, confirmar roles por institución y referencias al gestor de credenciales | Luis con Laura | Antes de validar acceso |
| Recibir manuales, plan, historial, calendario, acuerdos, agenda del Club, novedades y datos UTEM para el informe | Luis con Laura y responsables de contenido | Revisión interna del piloto |
| Confirmar proveedor de identidad, mesa de servicio, correo de Soporte, recepción de feedback y vínculos al Centro de Inteligencia por institución y producto | Luis con Laura | Antes de habilitar las integraciones |
| Validar el portal junto con el informe, registrar capturas, pruebas y el enlace interno en Notion | Luis y Laura | Corte interno de diciembre |

Las fechas exactas están por confirmar. Las casillas del piloto sirven para ensayar el control. En Notion, usar las 13 propiedades **Portal · …** de la tarjeta de UTEM y marcar cada casilla solo después de verificarla. Registrar URL interna, productos, cuenta o rol usado para la prueba, captura o evidencia funcional, secciones pendientes, siguiente acción, responsable y próxima fecha. Mantener los secretos fuera del portal y de Notion.

## Replicación y seguimiento

- Revisar con Laura el piloto UTEM y su informe juntos. Replicar después de la validación, priorizando sitios con insumos completos. Luis valida los sitios y confirma con Laura el destino del código.
- UEES · Evangelina es el primer portal del grupo inicial. Confirmar si las dos tarjetas UEES corresponden a sitios distintos. Ucimed y Austral también forman parte del grupo. Confirmar la fecha de Ucimed (transcripción: 27 de diciembre; plazo general: primera semana de diciembre). Austral conserva el plazo del sitio base y queda pendiente la validación de estadísticas de Alejandro.
- Conciliar las 14 tarjetas actuales con la meta inicial de 19 y la meta conversada de 19–20 prioritarios en diciembre. Confirmar lista y capacidad antes de ampliar a 60 en enero. Acordar en enero qué se cuenta como sitio cubierto y el denominador. Mantener el corte de diciembre como interno y la comunicación a clientes en Q1 2027.
- Ajustar contenido, productos y datos por institución. `portal-data.js` es el punto de partida para los datos de UTEM. El módulo de implementación está oculto para UTEM y se muestra con configuración explícita. Distinguir activación directa, ofrecer calendario, estado semanal, próximos pasos, indicadores, Gantt y evidencias publicables. Llevar revisiones diarias, errores, cambios y notas internas en Gestión CX. Al cerrar la implementación, conservarla en histórico y reutilizar evidencia aprobada en el informe anual. El flujo de archivo todavía requiere una fuente de datos persistente.
