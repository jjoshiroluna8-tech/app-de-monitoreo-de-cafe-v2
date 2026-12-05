import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutGrid,
  Cpu,
  MessageSquare,
  History,
  Settings,
} from 'lucide-react';
import { AppConfig, TelemetryReading, ViewMode } from './types';
import {
  clearReadings,
  DEFAULT_CONFIG,
  getReadings,
  loadConfig,
  saveConfig,
  saveReading,
} from './services/db';
import {
  fetchFromEsp32,
  generateSimulatedReading,
  SimulationScenarioId,
} from './services/esp32';
import { HelyosinthLogo } from './components/HelyosinthLogo';
import { FieldView } from './components/FieldView';
import { TechnicalView } from './components/TechnicalView';
import { ChatView } from './components/ChatView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';

export function App() {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [activeView, setActiveView] = useState<ViewMode>('campo');
  const [scenario, setScenario] = useState<SimulationScenarioId>('ideal');
  const [reading, setReading] = useState<TelemetryReading>(() =>
    generateSimulatedReading('ideal')
  );
  const [history, setHistory] = useState<TelemetryReading[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([loadConfig(), getReadings(150)]).then(([cfg, savedHistory]) => {
      setConfig(cfg);
      setHistory(savedHistory);
      if (savedHistory.length > 0) {
        setReading(savedHistory[0]);
      }
      setConfigLoaded(true);
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (config.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [config.darkMode]);

  const pollTelemetry = useCallback(async () => {
    setIsLoading(true);
    setConnectionError(null);
    try {
      const next = config.isSimulationMode
        ? generateSimulatedReading(scenario)
        : await fetchFromEsp32(config.esp32Ip);

      setReading(next);
      await saveReading(next);
      setHistory((prev) => [next, ...prev].slice(0, 150));
    } catch (err: unknown) {
      setConnectionError(
        err instanceof Error ? err.message : 'Error al obtener lecturas del ESP32.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [config.isSimulationMode, config.esp32Ip, scenario]);

  useEffect(() => {
    if (!configLoaded) return;
    pollTelemetry();
    const timer = window.setInterval(
      pollTelemetry,
      Math.max(5, config.pollIntervalSec) * 1000
    );
    return () => window.clearInterval(timer);
  }, [configLoaded, pollTelemetry, config.pollIntervalSec]);

  const handleSaveConfig = async (next: AppConfig) => {
    setConfig(next);
    await saveConfig(next);
  };

  const handleClearHistory = async () => {
    await clearReadings();
    setHistory([]);
  };

  const navItems: Array<{ id: ViewMode; label: string; Icon: React.FC<{ className?: string }> }> = [
    { id: 'campo', label: 'Campo', Icon: LayoutGrid },
    { id: 'tecnico', label: 'Tecnico', Icon: Cpu },
    { id: 'chat', label: 'Ingeniero', Icon: MessageSquare },
    { id: 'historial', label: 'Historial', Icon: History },
    { id: 'ajustes', label: 'Ajustes', Icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Encabezado */}
      <header className="sticky top-0 z-30 bg-sage-800 text-white px-4 py-3 shadow-md">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <HelyosinthLogo className="w-8 h-8 text-sage-200" />
            <div>
              <h1 className="text-base font-black tracking-tight leading-none">HELYOSINTH</h1>
              <p className="text-[11px] text-sage-200 mt-0.5">
                Biorrefineria y Cultivo de Cafe · Yanatile
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/15">
            {config.isSimulationMode ? 'SIMULACION' : 'ESP32 EN VIVO'}
          </span>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-3.5 pt-4">
        {activeView === 'campo' && (
          <FieldView
            reading={reading}
            isLoading={isLoading}
            connectionError={connectionError}
            onRefresh={pollTelemetry}
            onOpenChatWithContext={(q) => {
              setPendingQuestion(q);
              setActiveView('chat');
            }}
          />
        )}

        {activeView === 'tecnico' && (
          <TechnicalView reading={reading} history={history} />
        )}

        {activeView === 'chat' && (
          <ChatView
            config={config}
            telemetry={reading}
            pendingQuestion={pendingQuestion}
            onClearPendingQuestion={() => setPendingQuestion(null)}
            onGoToSettings={() => setActiveView('ajustes')}
          />
        )}

        {activeView === 'historial' && (
          <HistoryView history={history} onClearHistory={handleClearHistory} />
        )}

        {activeView === 'ajustes' && (
          <SettingsView
            config={config}
            scenario={scenario}
            onChangeScenario={(id) => {
              setScenario(id);
              const next = generateSimulatedReading(id);
              setReading(next);
            }}
            onSaveConfig={handleSaveConfig}
          />
        )}
      </main>

      {/* Barra de navegacion inferior */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-2 py-1.5">
        <div className="max-w-3xl mx-auto grid grid-cols-5 gap-1">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                  active
                    ? 'text-sage-700 dark:text-sage-300 bg-sage-100/80 dark:bg-sage-900/40 font-extrabold'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] mt-0.5">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
