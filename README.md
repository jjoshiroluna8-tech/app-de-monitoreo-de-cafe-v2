# Helyosinth - Aplicacion Android (React + Vite + Capacitor 6)

Aplicacion movil reconstruida desde cero para el sistema ciberfisico Helyosinth (Biorrefineria de Cafe MFC/PMFC + Monitoreo de Cultivo).

## Correcciones incluidas en esta version

1. **Camara trasera principal en alta calidad (fix Motorola Moto G20):** Usa `@capacitor/camera` para abrir la aplicacion nativa de camara de Android (`MediaStore.ACTION_IMAGE_CAPTURE`) con el sensor trasero principal (evitando que Android WebView elija el lente macro de 2 MP). Incluye `<queries>` en `AndroidManifest.xml` para Android 11+.
2. **Sin servidor fantasma (`server.ts` eliminado):** Las llamadas a Google Gemini y al ESP32 se realizan directamente desde el celular.
3. **Microfono blindado y TTS silencioso:** Control anti-rebote en reconocimiento de voz y sin ventanas de error invasivas.
4. **Arquitectura completa Helyosinth:** Vista Campo (4 semaforos grandes) + Vista Tecnica (Nodo Maestro + Nodo Esclavo + curva de voltaje) + Historial offline con exportacion CSV.

## Como compilar el APK en GitHub

1. Descomprime este archivo `.zip` y sube el contenido a tu repositorio en GitHub (rama `main`).
2. Entra a la pestana **Actions** en GitHub; el flujo **Compilar APK Helyosinth** se ejecutara automaticamente.
3. Al terminar, descarga el archivo `Helyosinth-APK-Debug` desde la seccion **Artifacts** e instalalo en tu Motorola G20.
4. Abre la app, entra a **Ajustes** y pega tu API Key real de Google AI Studio (`AIzaSy...`).
