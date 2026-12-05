# QUALITY REPORT APP

Aplicación web móvil para registrar discrepancias aeronáuticas y generar reportes en PDF.

## Funciones incluidas
- Registro de aeronave/matrícula, fecha, zona/STA, sistema, referencia técnica y ubicación.
- Descripción del hallazgo y acción recomendada/evaluación.
- Dictado por voz del hallazgo y del reporte en español cuando el navegador lo soporta.
- Navegación entre reportes con flechas anterior/siguiente.
- Compartir el PDF desde Android; el menú del teléfono permite elegir WhatsApp cuando está instalado.
- Adjuntar varias fotografías e incorporarlas al PDF.
- Guardado local de reportes en el navegador del dispositivo.
- Apertura, edición y eliminación de reportes guardados.
- Generación de PDF con identificación SEMAN SAC, fotografías y paginación.
- Interfaz adaptable a teléfonos y opción de instalación como aplicación web (PWA).

## Publicar en Cloudflare Workers
Este repositorio ya incluye `wrangler.jsonc`, `src/index.js` y los archivos web dentro de `public/`.

1. En Cloudflare, abre **Workers & Pages** y crea una aplicación desde **Import a repository** (o conecta este repositorio en la configuración de Builds de un Worker).
2. Selecciona el repositorio `gorbegozom212-droid/Quality-Report-App` y la rama `main`.
3. Usa la raíz del repositorio como directorio raíz.
4. Configura el comando de despliegue como `npx wrangler deploy`. No se necesita un comando de compilación.
5. Confirma el despliegue. Wrangler leerá `wrangler.jsonc` y publicará los archivos de `public/` como assets del Worker.

El nombre configurado del Worker es `quality-report-app`. La dirección pública final la asigna Cloudflare según el subdominio de la cuenta.

## Instalación en Android
1. Abre la dirección pública de la aplicación en Chrome para Android.
2. Abre el menú de Chrome y selecciona **Instalar aplicación** o **Añadir a pantalla de inicio**.
3. Confirma. Se creará un acceso de aplicación en el teléfono.

## Limitaciones de esta versión
- Los reportes y fotografías se guardan localmente en el navegador/dispositivo; no se sincronizan entre teléfonos o usuarios ni existe todavía una base de datos central.
- La generación de PDF usa jsPDF desde CDN y requiere conexión a internet.
- El dictado depende de que el navegador admita reconocimiento de voz y de que se conceda permiso al micrófono.
