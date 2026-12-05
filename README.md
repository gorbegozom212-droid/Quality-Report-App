# REPORT QUALITY APP

Aplicación web móvil para registrar discrepancias aeronáuticas y generar reportes en PDF.

## Primera versión
- Registro de identificación de aeronave, zona/STA, sistema, referencia técnica y ubicación.
- Descripción del hallazgo y acción/evaluación.
- Dictado por voz en español cuando el navegador lo soporta.
- Adjuntar varias fotografías.
- Guardado local en el dispositivo mediante almacenamiento del navegador.
- Listado de reportes guardados y exportación a PDF.
- Diseño adaptable a teléfonos.

## Publicación
Para publicar con GitHub Pages:
1. Abra **Settings** del repositorio.
2. Entre a **Pages**.
3. En **Build and deployment**, seleccione **Deploy from a branch**.
4. Seleccione la rama **main** y la carpeta **/(root)**.
5. Pulse **Save** y espere a que GitHub publique el sitio.

La generación de PDF usa jsPDF desde CDN, por lo que requiere conexión a internet. El guardado de reportes es local al navegador/dispositivo en esta primera versión; todavía no sincroniza registros entre dispositivos ni dispone de un backend central.
