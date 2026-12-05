import { AppConfig, ChatMessage, TelemetryReading } from '../types';

const DB_NAME = 'HelyosinthDB';
const DB_VERSION = 1;
const STORE_CONFIG = 'config';
const STORE_READINGS = 'readings';
const STORE_CHAT = 'chat';

export const DEFAULT_CONFIG: AppConfig = {
  operatorName: 'Agricultor',
  esp32Ip: '192.168.4.1',
  isSimulationMode: true,
  pollIntervalSec: 10,
  geminiApiKey: (import.meta.env.VITE_GEMINI_API_KEY as string) || '',
  geminiModel: 'gemini-3.5-flash-lite',
  autoSpeak: false,
  darkMode: false,
};

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB no disponible en este entorno.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_CONFIG)) {
        db.createObjectStore(STORE_CONFIG, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_READINGS)) {
        const store = db.createObjectStore(STORE_READINGS, { keyPath: 'timestamp' });
        store.createIndex('timestamp', 'timestamp', { unique: true });
      }
      if (!db.objectStoreNames.contains(STORE_CHAT)) {
        const store = db.createObjectStore(STORE_CHAT, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadConfig(): Promise<AppConfig> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_CONFIG, 'readonly');
      const req = tx.objectStore(STORE_CONFIG).get('main');
      req.onsuccess = () => {
        if (req.result?.value) {
          const loaded = { ...DEFAULT_CONFIG, ...req.result.value };
          if (
            loaded.geminiModel !== 'gemini-3.5-flash-lite' &&
            loaded.geminiModel !== 'gemini-3.5-flash'
          ) {
            loaded.geminiModel = 'gemini-3.5-flash-lite';
          }
          resolve(loaded);
        } else {
          resolve(DEFAULT_CONFIG);
        }
      };
      req.onerror = () => resolve(DEFAULT_CONFIG);
    });
  } catch {
    return DEFAULT_CONFIG;
  }
}

export async function saveConfig(config: AppConfig): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CONFIG, 'readwrite');
      tx.objectStore(STORE_CONFIG).put({ key: 'main', value: config });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Error guardando configuracion:', err);
  }
}

export async function saveReading(reading: TelemetryReading): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_READINGS, 'readwrite');
      tx.objectStore(STORE_READINGS).put(reading);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Error guardando lectura:', err);
  }
}

export async function getReadings(limit = 150): Promise<TelemetryReading[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_READINGS, 'readonly');
      const req = tx.objectStore(STORE_READINGS).getAll();
      req.onsuccess = () => {
        const list: TelemetryReading[] = req.result || [];
        list.sort((a, b) => b.timestamp - a.timestamp);
        resolve(list.slice(0, limit));
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function clearReadings(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_READINGS, 'readwrite');
      tx.objectStore(STORE_READINGS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function getChatMessages(): Promise<ChatMessage[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_CHAT, 'readonly');
      const req = tx.objectStore(STORE_CHAT).getAll();
      req.onsuccess = () => {
        const list: ChatMessage[] = req.result || [];
        list.sort((a, b) => a.timestamp - b.timestamp);
        resolve(list);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function saveChatMessage(msg: ChatMessage): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CHAT, 'readwrite');
      tx.objectStore(STORE_CHAT).put(msg);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Error guardando mensaje:', err);
  }
}

export async function clearChatMessages(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_CHAT, 'readwrite');
      tx.objectStore(STORE_CHAT).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export function exportReadingsToCsv(readings: TelemetryReading[]): void {
  const headers = [
    'Fecha_Hora',
    'Origen',
    'pH_Mucilago',
    'Temp_Tanque_C',
    'Nivel_Tanque_Pct',
    'Voltaje_MFC_V',
    'Corriente_mA',
    'Potencia_mW',
    'Bateria_V',
    'Humedad_Suelo_Pct',
    'pH_Suelo',
    'Temp_Ambiente_C',
    'Humedad_Ambiente_Pct',
    'Luminosidad_Lux',
  ];

  const rows = readings.map((r) => [
    new Date(r.timestamp).toISOString(),
    r.source,
    r.phMucilago.toFixed(2),
    r.tempTanque.toFixed(1),
    r.nivelTanque.toFixed(0),
    r.voltajeMfc.toFixed(3),
    r.corrienteMa.toFixed(2),
    r.potenciaMw.toFixed(2),
    r.voltajeBateria.toFixed(2),
    r.humedadSuelo.toFixed(0),
    r.phSuelo.toFixed(2),
    r.tempAmbiente.toFixed(1),
    r.humedadAmbiente.toFixed(0),
    r.luminosidadLux.toFixed(0),
  ]);

  const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `helyosinth_lecturas_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
