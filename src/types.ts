export type TrafficStatus = 'green' | 'yellow' | 'red';

export type ViewMode = 'campo' | 'tecnico' | 'chat' | 'historial' | 'ajustes';

export type GeminiModelId =
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.5-flash';
  | 'gemini-1.5-flash';

export interface TelemetryReading {
  timestamp: number;
  source: 'esp32' | 'simulacion';
  // Nodo Maestro (Biorrefineria)
  phMucilago: number;        // PH-4502C
  tempTanque: number;        // DS18B20 (°C)
  nivelTanque: number;       // JSN-SR04T (%)
  voltajeMfc: number;        // INA219 (V)
  corrienteMa: number;       // INA219 (mA)
  potenciaMw: number;        // Calculado (mW)
  voltajeBateria: number;    // Banco 1S4P Li-Ion 18650 (V)
  // Nodo Esclavo (Cultivo)
  humedadSuelo: number;      // Sonda 7 en 1 / Capacitivo (%)
  phSuelo: number;           // Sonda 7 en 1
  tempAmbiente: number;      // SHT31-D (°C)
  humedadAmbiente: number;   // SHT31-D (%)
  luminosidadLux: number;    // BH1750 (lux)
  nitrogeno?: number;        // mg/kg (opcional sonda 7 en 1)
  fosforo?: number;          // mg/kg
  potasio?: number;          // mg/kg
}

export interface TrafficLightCardData {
  id: 'acidez' | 'energia' | 'agua' | 'temperatura';
  title: string;
  subtitle: string;
  status: TrafficStatus;
  statusLabel: string;
  mainValue: string;
  secondaryValue: string;
  explanation: string;
  recommendedAction: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ingeniero';
  text: string;
  imageDataUrl?: string;
  imageMeta?: string;
  timestamp: number;
  isError?: boolean;
}

export interface AppConfig {
  operatorName: string;
  esp32Ip: string;
  isSimulationMode: boolean;
  pollIntervalSec: number;
  geminiApiKey: string;
  geminiModel: GeminiModelId;
  autoSpeak: boolean;
  darkMode: boolean;
}

export interface CapturedPhotoResult {
  dataUrl: string;
  width: number;
  height: number;
  sourceLabel: string;
}
