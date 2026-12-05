import React from 'react';
import {
  Activity,
  BatteryCharging,
  Droplets,
  Thermometer,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { TelemetryReading } from '../types';
import { evaluateTrafficLights } from '../services/esp32';

interface FieldViewProps {
  reading: TelemetryReading;
  isLoading: boolean;
  connectionError: string | null;
  onRefresh: () => void;
  onOpenChatWithContext: (question: string) => void;
}

const iconMap = {
  acidez: Activity,
  energia: BatteryCharging,
  agua: Droplets,
  temperatura: Thermometer,
};

export const FieldView: React.FC<FieldViewProps> = ({
  reading,
  isLoading,
  connectionError,
  onRefresh,
  onOpenChatWithContext,
}) => {
  const cards = evaluateTrafficLights(reading);
  const alerts = cards.filter((c) => c.status !== 'green');

  const statusStyles = {
    green: {
      border: 'border-emerald-500/70',
      badge: 'bg-emerald-600 text-white',
      bg: 'bg-emerald-50/70 dark:bg-emerald-950/30',
      Icon: CheckCircle2,
    },
    yellow: {
      border: 'border-amber-500/80',
      badge: 'bg-amber-500 text-slate-950',
      bg: 'bg-amber-50/80 dark:bg-amber-950/30',
      Icon: AlertCircle,
    },
    red: {
      border: 'border-rose-600',
      badge: 'bg-rose-600 text-white',
      bg: 'bg-rose-50/80 dark:bg-rose-950/40',
      Icon: AlertTriangle,
    },
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Banner de origen de datos */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-block w-2.5 h-2.5 rounded-full ${
                reading.source === 'esp32' ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              {reading.source === 'esp32' ? 'Lectura real ESP32' : 'Modo Simulacion Activo'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Actualizado: {new Date(reading.timestamp).toLocaleTimeString('es-PE')}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="flex items-center gap-1.5 rounded-xl bg-sage-600 hover:bg-sage-700 text-white px-3.5 py-2 text-xs font-bold active:scale-95 transition disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      {connectionError && (
        <div className="rounded-2xl border border-rose-500 bg-rose-50 dark:bg-rose-950/60 p-3.5 text-sm text-rose-800 dark:text-rose-200 font-medium">
          {connectionError}
        </div>
      )}

      {/* Boton principal de consulta */}
      <button
        type="button"
        onClick={() =>
          onOpenChatWithContext(
            alerts.length > 0
              ? `Tengo alertas en: ${alerts.map((a) => `${a.title} (${a.mainValue})`).join(', ')}. Que debo hacer paso a paso ahora mismo?`
              : 'Todos los sensores estan en verde. Que mantenimiento preventivo me recomiendas hoy para la biorrefineria y el cultivo?'
          )
        }
        className="w-full rounded-2xl bg-sage-700 hover:bg-sage-800 text-white p-4 shadow-md flex items-center justify-between gap-3 active:scale-[0.99] transition"
      >
        <div className="text-left">
          <p className="text-base font-extrabold">Consultar al Ingeniero IA</p>
          <p className="text-xs text-sage-100 mt-0.5">
            {alerts.length > 0
              ? `Hay ${alerts.length} parametro(s) fuera de rango optimo`
              : 'Enviar lecturas actuales o tomar foto de hoja en alta calidad'}
          </p>
        </div>
        <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
          <MessageSquare className="w-6 h-6" />
        </div>
      </button>

      {/* Grid de 4 semaforos grandes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {cards.map((card) => {
          const Icon = iconMap[card.id];
          const st = statusStyles[card.status];
          const StatusIcon = st.Icon;

          return (
            <div
              key={card.id}
              className={`rounded-2xl border-2 p-4 shadow-sm transition ${st.border} ${st.bg}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-sage-700 dark:text-sage-300">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base leading-tight">{card.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{card.subtitle}</p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold ${st.badge}`}
                >
                  <StatusIcon className="w-3.5 h-3.5" />
                  {card.statusLabel}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-black/5 dark:border-white/10">
                <p className="text-2xl font-black tracking-tight">{card.mainValue}</p>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                  {card.secondaryValue}
                </p>
                <p className="text-sm mt-2 leading-snug text-slate-700 dark:text-slate-200">
                  {card.explanation}
                </p>
                <p className="text-xs font-semibold mt-2 text-sage-800 dark:text-sage-300">
                  Accion: {card.recommendedAction}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
