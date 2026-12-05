import { GeminiModelId, TelemetryReading } from '../types';

export interface GeminiRequestParams {
  apiKey: string;
  model: GeminiModelId;
  question: string;
  operatorName: string;
  telemetry: TelemetryReading;
  imageDataUrl?: string | null;
}

export async function askGeminiEngineer(params: GeminiRequestParams): Promise<string> {
  const cleanKey = params.apiKey.trim();
  if (!cleanKey) {
    throw new Error(
      'Falta tu API Key de Google AI Studio. Ve a Ajustes y pega una clave valida que empiece con AIzaSy.'
    );
  if (!cleanKey.startsWith('AIza')) {
    throw new Error(
      'La clave ingresada no tiene formato valido de Google AI Studio (debe iniciar con AIzaSy...). Revisa Ajustes.'
    );
  }
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${params.model}:generateContent?key=${encodeURIComponent(cleanKey)}`;

  const systemPrompt = [
    `Eres el Ingeniero Asesor de Helyosinth, un sistema ciberfisico de biorrefineria de cafe (MFC/PMFC + biochar) en Yanatile, Cusco, Peru.`,
    `Hablas con ${params.operatorName || 'el operador'}.`,
    `Reglas estrictas: responde en espanol claro, directo y tecnico pero comprensible; no uses emojis ni markdown complejo; no inventes datos; si los sensores muestran origen "simulacion", mencionalo brevemente.`,
    `Lecturas actuales (${params.telemetry.source.toUpperCase()}):`,
    `- Nodo Maestro (Biorrefineria): pH mucilago ${params.telemetry.phMucilago.toFixed(2)}, temperatura tanque ${params.telemetry.tempTanque.toFixed(1)} C, nivel tanque ${params.telemetry.nivelTanque}%, voltaje MFC ${params.telemetry.voltajeMfc.toFixed(2)} V, corriente ${params.telemetry.corrienteMa.toFixed(2)} mA (${params.telemetry.potenciaMw.toFixed(2)} mW), banco baterias 18650 en ${params.telemetry.voltajeBateria.toFixed(2)} V.`,
    `- Nodo Esclavo (Cultivo): humedad suelo ${params.telemetry.humedadSuelo}%, pH suelo ${params.telemetry.phSuelo.toFixed(2)}, temperatura ambiente ${params.telemetry.tempAmbiente.toFixed(1)} C, humedad ambiente ${params.telemetry.humedadAmbiente}%, luz ${params.telemetry.luminosidadLux} lux.`,
    params.imageDataUrl
      ? `El usuario adjunto una fotografia en alta resolucion. Analiza con rigor lo que ves en la imagen (hojas, plagas como roya, estado del sustrato o circuito) y relaciona tu diagnostico con los sensores.`
      : `Responde especificamente a la consulta del usuario usando el contexto real de los sensores.`,
    `Consulta del usuario: "${params.question}"`,
  ].join('\n');

  const parts: Array<Record<string, unknown>> = [{ text: systemPrompt }];

  if (params.imageDataUrl) {
    const hasPrefix = params.imageDataUrl.includes(',');
    const mimeMatch = params.imageDataUrl.match(/^data:([^;]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const base64Data = hasPrefix ? params.imageDataUrl.split(',')[1] : params.imageDataUrl;

    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: base64Data,
      },
    });
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 700,
        },
      }),
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const apiErrMsg = payload?.error?.message || `Codigo HTTP ${response.status}`;
      throw new Error(`Error de Google Gemini (${response.status}): ${apiErrMsg}`);
    }

    const replyText: string | undefined =
      payload?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || '')
        .join('')
        .trim();

    if (!replyText) {
      throw new Error('Gemini devolvio una respuesta vacia. Intenta reformular tu pregunta.');
    }

    return replyText;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado (30 s). Revisa tu conexion WiFi o datos moviles.');
    }
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('Fallo de red desconocido al contactar con la API de Gemini.');
  } finally {
    window.clearTimeout(timeoutId);
  }
}
