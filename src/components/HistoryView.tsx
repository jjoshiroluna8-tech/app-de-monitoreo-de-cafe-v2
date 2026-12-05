import React from 'react';
import { Download, Trash2 } from 'lucide-react';
import { TelemetryReading } from '../types';
import { exportReadingsToCsv } from '../services/db';

interface HistoryViewProps {
  history: TelemetryReading[];
  onClearHistory: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ history, onClearHistory }) => {
  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-black">Historial Local ({history.length})</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Guardado en IndexedDB del telefono (sin internet)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportReadingsToCsv(history)}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sage-700 text-white px-3 py-2 text-xs font-bold disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={onClearHistory}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 px-3 py-2 text-xs font-bold disabled:opacity-40"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
          Aun no hay lecturas registradas.
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((r) => (
            <div
              key={r.timestamp}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold">
                  {new Date(r.timestamp).toLocaleString('es-PE')}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                    r.source === 'esp32'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                  }`}
                >
                  {r.source}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-slate-600 dark:text-slate-300">
                <span>pH: <strong>{r.phMucilago.toFixed(2)}</strong></span>
                <span>MFC: <strong>{r.voltajeMfc.toFixed(2)} V</strong></span>
                <span>Bat: <strong>{r.voltajeBateria.toFixed(2)} V</strong></span>
                <span>Temp: <strong>{r.tempTanque.toFixed(1)} C</strong></span>
                <span>Tanque: <strong>{r.nivelTanque}%</strong></span>
                <span>Suelo: <strong>{r.humedadSuelo}%</strong></span>
                <span>Aire: <strong>{r.tempAmbiente.toFixed(1)} C</strong></span>
                <span>Luz: <strong>{r.luminosidadLux} lx</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
