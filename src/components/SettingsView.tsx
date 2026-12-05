import React, { useState } from 'react';
import { Check, KeyRound, Moon, Sun, Wifi, FlaskConical } from 'lucide-react';
import { AppConfig, GeminiModelId } from '../types';
import {
  fetchFromEsp32,
  SIMULATION_SCENARIOS,
  SimulationScenarioId,
} from '../services/esp32';

interface SettingsViewProps {
  config: AppConfig;
  scenario: SimulationScenarioId;
  onChangeScenario: (id: SimulationScenarioId) => void;
  onSaveConfig: (next: AppConfig) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  config,
  scenario,
  onChangeScenario,
  onSaveConfig,
}) => {
  const [draft, setDraft] = useState<AppConfig>(config);
  const [savedNotice, setSavedNotice] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testingIp, setTestingIp] = useState(false);

  const handleSave = () => {
    onSaveConfig(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleTestEsp32 = async () => {
    setTestingIp(true);
    setTestResult(null);
    try {
      const data = await fetchFromEsp32(draft.esp32Ip);
      setTestResult(
        `Conexion exitosa con ESP32. Lectura recibida: pH ${data.phMucilago.toFixed(2)}, MFC ${data.voltajeMfc.toFixed(2)} V, Temp ${data.tempTanque.toFixed(1)} C.`
      );
    } catch (err: unknown) {
      setTestResult(err instanceof Error ? err.message : 'No se pudo conectar al ESP32.');
    } finally {
      setTestingIp(false);
    }
  };

  return (
    <div className="space-y-5 pb-24">
      <h2 className="text-base font-black">Configuracion del Sistema</h2>

      {/* Identidad y Apariencia */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <label className="block">
          <span className="text-xs font-bold uppercase text-slate-500">Nombre del Operador</span>
          <input
            type="text"
            value={draft.operatorName}
            onChange={(e) => setDraft({ ...draft, operatorName: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            placeholder="Ej: Jjoshiro o Cesar"
          />
        </label>

        <div className="flex items-center justify-between pt-1">
          <span className="text-sm font-semibold">Tema Oscuro</span>
          <button
            type="button"
            onClick={() => setDraft({ ...draft, darkMode: !draft.darkMode })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold"
          >
            {draft.darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            <span>{draft.darkMode ? 'Activado' : 'Claro'}</span>
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Leer respuestas de IA en voz alta</span>
          <input
            type="checkbox"
            checked={draft.autoSpeak}
            onChange={(e) => setDraft({ ...draft, autoSpeak: e.target.checked })}
            className="w-5 h-5 accent-sage-700"
          />
        </div>
      </section>

      {/* Google Gemini API */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-sage-700 dark:text-sage-400" />
          <h3 className="text-sm font-extrabold">Conexion Directa a Google Gemini</h3>
        </div>

        <label className="block">
          <span className="text-xs font-bold uppercase text-slate-500">
            API Key de Google AI Studio (empieza con AIzaSy...)
          </span>
          <input
            type="password"
            value={draft.geminiApiKey}
            onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
            placeholder="AIzaSy..."
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono"
          />
        </label>

        <label className="block">
          <span className="text-xs font-bold uppercase text-slate-500">Modelo Gemini</span>
          <select
            value={draft.geminiModel}
            onChange={(e) =>
              setDraft({ ...draft, geminiModel: e.target.value as GeminiModelId })
            }
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
          >
            <option value="gemini-2.5-flash">gemini-2.5-flash (Recomendado)</option>
            <option value="gemini-2.0-flash">gemini-2.0-flash</option>
            <option value="gemini-1.5-flash">gemini-1.5-flash</option>
          </select>
        </label>
      </section>

      {/* Conexion Hardware ESP32 vs Simulacion */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Wifi className="w-4 h-4 text-sage-700 dark:text-sage-400" />
          <h3 className="text-sm font-extrabold">Hardware ESP32 (Nodo Maestro)</h3>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">Modo Simulacion</p>
            <p className="text-xs text-slate-500">
              Desactivalo cuando el ESP32 este encendido en tu red WiFi.
            </p>
          </div>
          <input
            type="checkbox"
            checked={draft.isSimulationMode}
            onChange={(e) => setDraft({ ...draft, isSimulationMode: e.target.checked })}
            className="w-5 h-5 accent-sage-700"
          />
        </div>

        {draft.isSimulationMode ? (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
              <FlaskConical className="w-4 h-4" />
              <span>Escenario de prueba para demostracion:</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {(Object.keys(SIMULATION_SCENARIOS) as SimulationScenarioId[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChangeScenario(key)}
                  className={`text-left rounded-xl border p-2.5 text-xs transition ${
                    scenario === key
                      ? 'border-sage-600 bg-sage-50 dark:bg-sage-950/50 font-bold'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <p>{SIMULATION_SCENARIOS[key].name}</p>
                  <p className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                    {SIMULATION_SCENARIOS[key].description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="block">
              <span className="text-xs font-bold uppercase text-slate-500">
                Direccion IP local del ESP32
              </span>
              <input
                type="text"
                value={draft.esp32Ip}
                onChange={(e) => setDraft({ ...draft, esp32Ip: e.target.value })}
                placeholder="192.168.4.1"
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono"
              />
            </label>

            <button
              type="button"
              onClick={handleTestEsp32}
              disabled={testingIp}
              className="w-full rounded-xl border border-sage-600 text-sage-700 dark:text-sage-300 py-2 text-xs font-extrabold"
            >
              {testingIp ? 'Probando conexion...' : 'Probar Conexion HTTP Directa (/datos)'}
            </button>

            {testResult && (
              <p className="text-xs rounded-xl bg-slate-100 dark:bg-slate-800 p-2.5">
                {testResult}
              </p>
            )}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={handleSave}
        className="w-full rounded-2xl bg-sage-700 hover:bg-sage-800 text-white py-3.5 text-sm font-extrabold flex items-center justify-center gap-2 shadow-md active:scale-[0.99]"
      >
        <Check className="w-5 h-5" />
        <span>{savedNotice ? 'Configuracion Guardada' : 'Guardar Cambios'}</span>
      </button>
    </div>
  );
};
