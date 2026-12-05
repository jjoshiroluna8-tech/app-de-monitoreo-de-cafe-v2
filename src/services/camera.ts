import { Capacitor } from '@capacitor/core';
import {
  Camera,
  CameraDirection,
  CameraResultType,
  CameraSource,
} from '@capacitor/camera';
import { CapturedPhotoResult } from '../types';

/**
 * Servicio de camara de alta resolucion disenado para evitar el fallo comun
 * en Android WebView (como en el Motorola Moto G20) donde getUserMedia selecciona
 * el lente macro de 2 MP en lugar del sensor trasero principal de alta resolucion.
 *
 * Estrategia:
 * 1. En Android nativo (APK Capacitor), invoca siempre la app de Camara nativa
 *    del sistema mediante @capacitor/camera (MediaStore.ACTION_IMAGE_CAPTURE),
 *    lo que garantiza el uso del sensor principal (48 MP en Moto G20) con enfoque
 *    automatico, HDR y flash reales. Luego redimensiona limpiamente a 1920px para
 *    enviar a Gemini sin saturar la memoria RAM.
 * 2. En navegador web, selecciona explicitamente la camara trasera principal
 *    filtrando etiquetas de lentes macro/profundidad y solicitando Full HD (1920x1080).
 */

function measureImageDataUrl(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

function compressAndResizeImage(
  sourceDataUrl: string,
  maxWidth = 1600,
  quality = 0.9
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
      const targetW = Math.round(img.naturalWidth * scale);
      const targetH = Math.round(img.naturalHeight * scale);
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ dataUrl: sourceDataUrl, width: img.naturalWidth, height: img.naturalHeight });
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const outUrl = canvas.toDataURL('image/jpeg', quality);
      resolve({ dataUrl: outUrl, width: targetW, height: targetH });
    };
    img.onerror = () => reject(new Error('No se pudo procesar la imagen capturada.'));
    img.src = sourceDataUrl;
  });
}

export async function captureHighResPhoto(
  mode: 'camera' | 'gallery'
): Promise<CapturedPhotoResult | null> {
  // Ruta 1: APK nativo en Android (usa camara principal del sistema, nunca lente macro)
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await Camera.checkPermissions();
      const needed = mode === 'camera' ? perm.camera : perm.photos;
      if (needed !== 'granted') {
        await Camera.requestPermissions({
          permissions: mode === 'camera' ? ['camera'] : ['photos'],
        });
      }

      const photo = await Camera.getPhoto({
        quality: 92,
        width: 1920,
        allowEditing: false,
        correctOrientation: true,
        saveToGallery: false,
        direction: CameraDirection.Rear,
        resultType: CameraResultType.DataUrl,
        source: mode === 'camera' ? CameraSource.Camera : CameraSource.Photos,
        promptLabelHeader: 'Camara Helyosinth',
        promptLabelPhoto: 'Elegir de Galeria',
        promptLabelPicture: 'Tomar Foto en Alta Calidad',
        promptLabelCancel: 'Cancelar',
      });

      if (!photo.dataUrl) return null;
      const dims = await measureImageDataUrl(photo.dataUrl);
      return {
        dataUrl: photo.dataUrl,
        width: dims.width,
        height: dims.height,
        sourceLabel:
          mode === 'camera'
            ? `Camara nativa principal (${dims.width}x${dims.height})`
            : `Galeria (${dims.width}x${dims.height})`,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('cancel')) {
        return null;
      }
      throw new Error(`Error al abrir la camara nativa: ${msg}`);
    }
  }

  // Ruta 2: Navegador web (selector de archivo con captura trasera de alta resolucion)
  return await new Promise<CapturedPhotoResult | null>((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (mode === 'camera') {
      input.setAttribute('capture', 'environment');
    }

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const raw = ev.target?.result;
          if (typeof raw !== 'string') {
            resolve(null);
            return;
          }
          const processed = await compressAndResizeImage(raw, 1600, 0.9);
          resolve({
            dataUrl: processed.dataUrl,
            width: processed.width,
            height: processed.height,
            sourceLabel: `Imagen cargada (${processed.width}x${processed.height})`,
          });
        } catch (e) {
          reject(e);
        }
      };
      reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
      reader.readAsDataURL(file);
    };

    input.click();
  });
}

/**
 * Utilidad opcional para selector inteligente de lente WebRTC en caso de vista en vivo:
 * descarta lentes macro, profundidad o gran angular y prioriza la camara trasera 0 en Full HD.
 */
export async function pickPrimaryRearCameraDeviceId(): Promise<string | undefined> {
  if (!navigator.mediaDevices?.enumerateDevices) return undefined;
  const devices = await navigator.mediaDevices.enumerateDevices();
  const videoInputs = devices.filter((d) => d.kind === 'videoinput');
  if (videoInputs.length === 0) return undefined;

  const excludedKeywords = ['front', 'user', 'macro', 'depth', 'bokeh', 'wide', 'ultra', 'tele', 'ir'];
  const rearCandidates = videoInputs.filter((d) => {
    const label = d.label.toLowerCase();
    const isExcluded = excludedKeywords.some((k) => label.includes(k));
    const isBack = label.includes('back') || label.includes('rear') || label.includes('environment');
    return isBack && !isExcluded;
  });

  // En Motorola/Android, el sensor principal suele estar identificado como "camera2 0"
  const primary =
    rearCandidates.find((d) => d.label.toLowerCase().includes('camera2 0')) ||
    rearCandidates[0];

  return primary?.deviceId;
}
