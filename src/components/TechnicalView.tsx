import React from 'react';
import { Cpu, Sprout, Sun, Zap } from 'lucide-react';
import { TelemetryReading } from '../types';

interface TechnicalViewProps {
  reading: TelemetryReading;
  history: TelemetryReading[];
}

const MetricTile: React.FC<{ label: string; value: string; sensor: string }> = ({
  label,
  value,
  sensor,
}) => (
  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
      {label}
    </p>
    <p className="text-xl font-black mt-1">{value}</p>
    <p className="text-[11px] text-sage-700 dark:text-sage-400 font-medium mt-0.5">{sensor}</p>
  </div>
);

export const TechnicalView: React.FC<TechnicalViewProps> = ({ reading, history }) => {
  const recent = [...history].slice(0, 20).reverse();
  const maxV = Math.max(1.0, ...recent.map((r) => r.voltajeMfc));

  const points = recent
    .map((r, i) => {
      const x = recent.length > 1 ? (i / (recent.length - 1)) * 280 + 10 : 150;
      const y = 85 - (r.voltajeMfc / maxV) * 70;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-5 pb-24">
      {/* Nodo Maestro */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-sage-700 dark:text-sage-400" />
          <h2 className="text-sm font-black uppercase tracking-wider">
            Nodo Maestro - Biorrefineria (ESP32)
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <MetricTile
            label="Voltaje MFC/PMFC"
            value={`${reading.voltajeMfc.toFixed(3)} V`}
            sensor="INA219 (I2C)"
          />
          <MetricTile
            label="Corriente"
            value={`${reading.corrienteMa.toFixed(2)} mA`}
            sensor="INA219 (I2C)"
          />
          <MetricTile
            label="Potencia Instantanea"
            value={`${reading.potenciaMw.toFixed(2)} mW`}
            sensor="V x I calculado"
          />
          <MetricTile
            label="Banco 1S4P (18650)"
            value={`${reading.voltajeBateria.toFixed(2)} V`}
            sensor="TP4056 + BMS"
          />
          <MetricTile
            label="pH Mucilago"
            value={reading.phMucilago.toFixed(2)}
            sensor="PH-4502C liquida"
          />
          <MetricTile
            label="Temp. Tanque"
            value={`${reading.tempTanque.toFixed(1)} C`}
            sensor="DS18B20 impermeable"
          />
          <MetricTile
            label="Nivel Tanque"
            value={`${reading.nivelTanque}%`}
            sensor="JSN-SR04T ultrasonico"
          />
        </div>
      </section>

      {/* Nodo Esclavo */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          <Sprout className="w-5 h-5 text-sage-700 dark:text-sage-400" />
          <h2 className="text-sm font-black uppercase tracking-wider">
            Nodo Esclavo - Cultivo de Cafe (ESP-NOW)
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <MetricTile
            label="Humedad Suelo"
            value={`${reading.humedadSuelo}%`}
            sensor="Sonda 7 en 1 / Capacitivo"
          />
          <MetricTile
            label="pH Suelo"
            value={reading.phSuelo.toFixed(2)}
            sensor="Sonda RS485 7 en 1"
          />
          <MetricTile
            label="Temp. Ambiente"
            value={`${reading.tempAmbiente.toFixed(1)} C`}
            sensor="SHT31-D (I2C)"
          />
          <MetricTile
            label="Humedad Relativa"
            value={`${reading.humedadAmbiente}%`}
            sensor="SHT31-D (I2C)"
          />
          <MetricTile
            label="Luminosidad"
            value={`${reading.luminosidadLux} lux`}
            sensor="BH1750 (I2C)"
          />
          {reading.nitrogeno !== undefined && (
            <MetricTile
              label="NPK Suelo (mg/kg)"
              value={`${reading.nitrogeno}/${reading.fosforo ?? 0}/${reading.potasio ?? 0}`}
              sensor="Modbus RTU RS485"
            />
          )}
        </div>
      </section>

      {/* Curva de voltaje local */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-sage-600" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider">
              Tendencia de Voltaje MFC (Ultimas {recent.length} lecturas)
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">Max: {maxV.toFixed(2)} V</span>
        </div>

        {recent.length >= 2 ? (
          <svg viewBox="0 0 300 100" className="w-full h-32">
            <line x1="10" y1="85" x2="290" y2="85" stroke="currentColor" strokeOpacity="0.15" />
            <line x1="10" y1="15" x2="290" y2="15" stroke="currentColor" strokeOpacity="0.15" />
            <polyline
              fill="none"
              stroke="#3b693f"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={points}
            />
          </svg>
        ) : (
          <p className="text-xs text-slate-500 py-6 text-center">
            Pulsa Actualizar en la Vista Campo o espera el siguiente ciclo para graficar la tendencia.
          </p>
        )}

        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
          <Sun className="w-3.5 h-3.5 shrink-0" />
          <span>
            Nota tecnica: la generacion MFC/PMFC se monitorea en mW; el respaldo solar sostiene la operacion continua del ESP32.
          </span>
        </div>
      </section>
    </div>
  );
};
