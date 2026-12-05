import { TelemetryReading, TrafficLightCardData, TrafficStatus } from '../types';

export type SimulationScenarioId =
  | 'ideal'
  | 'acidificacion'
  | 'suelo_seco'
  | 'bateria_baja'
  | 'sobrecalentamiento';

export const SIMULATION_SCENARIOS: Record<
  SimulationScenarioId,
  { name: string; description: string; base: Omit<TelemetryReading, 'timestamp' | 'source'> }
> = {
  ideal: {
    name: 'Operacion Optima',
    description: 'Biorrefineria y cultivo en rangos estables.',
    base: {
      phMucilago: 6.2,
      tempTanque: 31.5,
      nivelTanque: 68,
      voltajeMfc: 0.78,
      corrienteMa: 2.4,
      potenciaMw: 1.87,
      voltajeBateria: 3.92,
      humedadSuelo: 62,
      phSuelo: 6.1,
      tempAmbiente: 23.4,
      humedadAmbiente: 71,
      luminosidadLux: 28500,
      nitrogeno: 42,
      fosforo: 18,
      potasio: 115,
    },
  },
  acidificacion: {
    name: 'Alerta: Acidificacion de Mucilago',
    description: 'pH del reactor por debajo de 5.0; riesgo para bacterias electrogenicas.',
    base: {
      phMucilago: 4.3,
      tempTanque: 34.2,
      nivelTanque: 72,
      voltajeMfc: 0.34,
      corrienteMa: 0.9,
      potenciaMw: 0.31,
      voltajeBateria: 3.85,
      humedadSuelo: 60,
      phSuelo: 6.0,
      tempAmbiente: 24.0,
      humedadAmbiente: 68,
      luminosidadLux: 24000,
      nitrogeno: 40,
      fosforo: 17,
      potasio: 110,
    },
  },
  suelo_seco: {
    name: 'Alerta: Estres Hidrico en Cultivo',
    description: 'Humedad del suelo baja en el Nodo Esclavo y nivel bajo de tanque.',
    base: {
      phMucilago: 6.0,
      tempTanque: 32.0,
      nivelTanque: 22,
      voltajeMfc: 0.45,
      corrienteMa: 1.1,
      potenciaMw: 0.5,
      voltajeBateria: 3.88,
      humedadSuelo: 24,
      phSuelo: 5.9,
      tempAmbiente: 28.5,
      humedadAmbiente: 46,
      luminosidadLux: 45200,
      nitrogeno: 36,
      fosforo: 16,
      potasio: 102,
    },
  },
  bateria_baja: {
    name: 'Alerta: Banco 18650 Bajo',
    description: 'Voltaje de baterias cerca del corte minimo del BMS.',
    base: {
      phMucilago: 6.1,
      tempTanque: 29.8,
      nivelTanque: 64,
      voltajeMfc: 0.25,
      corrienteMa: 0.5,
      potenciaMw: 0.13,
      voltajeBateria: 3.22,
      humedadSuelo: 58,
      phSuelo: 6.2,
      tempAmbiente: 19.5,
      humedadAmbiente: 80,
      luminosidadLux: 4100,
      nitrogeno: 41,
      fosforo: 18,
      potasio: 112,
    },
  },
  sobrecalentamiento: {
    name: 'Alerta: Temperatura Alta en Tanque',
    description: 'Fermentacion acelerada por encima de 40 grados centigrados.',
    base: {
      phMucilago: 5.3,
      tempTanque: 42.6,
      nivelTanque: 75,
      voltajeMfc: 0.62,
      corrienteMa: 1.8,
      potenciaMw: 1.12,
      voltajeBateria: 3.9,
      humedadSuelo: 54,
      phSuelo: 6.1,
      tempAmbiente: 31.2,
      humedadAmbiente: 58,
      luminosidadLux: 52000,
      nitrogeno: 40,
      fosforo: 17,
      potasio: 108,
    },
  },
};

export function generateSimulatedReading(scenarioId: SimulationScenarioId): TelemetryReading {
  const base = SIMULATION_SCENARIOS[scenarioId].base;
  const jitter = (amount: number) => (Math.random() - 0.5) * 2 * amount;

  const voltajeMfc = Math.max(0.05, +(base.voltajeMfc + jitter(0.02)).toFixed(3));
  const corrienteMa = Math.max(0.1, +(base.corrienteMa + jitter(0.1)).toFixed(2));
  const potenciaMw = +(voltajeMfc * corrienteMa).toFixed(2);

  return {
    timestamp: Date.now(),
    source: 'simulacion',
    phMucilago: +Math.min(14, Math.max(0, base.phMucilago + jitter(0.06))).toFixed(2),
    tempTanque: +(base.tempTanque + jitter(0.3)).toFixed(1),
    nivelTanque: Math.round(Math.min(100, Math.max(0, base.nivelTanque + jitter(1.5)))),
    voltajeMfc,
    corrienteMa,
    potenciaMw,
    voltajeBateria: +Math.min(4.2, Math.max(2.9, base.voltajeBateria + jitter(0.01))).toFixed(2),
    humedadSuelo: Math.round(Math.min(100, Math.max(0, base.humedadSuelo + jitter(1.5)))),
    phSuelo: +Math.min(14, Math.max(0, base.phSuelo + jitter(0.05))).toFixed(2),
    tempAmbiente: +(base.tempAmbiente + jitter(0.3)).toFixed(1),
    humedadAmbiente: Math.round(Math.min(100, Math.max(0, base.humedadAmbiente + jitter(1.5)))),
    luminosidadLux: Math.max(0, Math.round(base.luminosidadLux + jitter(500))),
    nitrogeno: base.nitrogeno,
    fosforo: base.fosforo,
    potasio: base.potasio,
  };
}

export async function fetchFromEsp32(ipAddress: string): Promise<TelemetryReading> {
  const cleanIp = ipAddress.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (!cleanIp) {
    throw new Error('Ingresa la direccion IP del ESP32 en Ajustes (ejemplo: 192.168.4.1).');
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`http://${cleanIp}/datos`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`El ESP32 respondio con codigo HTTP ${response.status}.`);
    }

    const data = await response.json();

    const voltajeMfc = Number(data.voltaje_mfc ?? data.voltaje_maquina ?? 0);
    const corrienteMa = Number(data.corriente_ma ?? 0);
    const potenciaMw =
      data.potencia_mw !== undefined
        ? Number(data.potencia_mw)
        : +(voltajeMfc * corrienteMa).toFixed(2);

    return {
      timestamp: Date.now(),
      source: 'esp32',
      phMucilago: Number(data.ph_mucilago ?? data.ph_biomasa ?? 6.0),
      tempTanque: Number(data.temp_tanque ?? 25.0),
      nivelTanque: Number(data.nivel_tanque ?? 50),
      voltajeMfc,
      corrienteMa,
      potenciaMw,
      voltajeBateria: Number(data.voltaje_bateria ?? 3.7),
      humedadSuelo: Number(data.humedad_suelo ?? data.humedad_agua ?? 50),
      phSuelo: Number(data.ph_suelo ?? 6.0),
      tempAmbiente: Number(data.temp_ambiente ?? 22.0),
      humedadAmbiente: Number(data.humedad_ambiente ?? 65),
      luminosidadLux: Number(data.luminosidad_lux ?? 0),
      nitrogeno: data.nitrogeno !== undefined ? Number(data.nitrogeno) : undefined,
      fosforo: data.fosforo !== undefined ? Number(data.fosforo) : undefined,
      potasio: data.potasio !== undefined ? Number(data.potasio) : undefined,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(
        `Tiempo de espera agotado al conectar con http://${cleanIp}/datos. Verifica que el celular este en la misma red WiFi que el ESP32.`
      );
    }
    throw new Error(
      err instanceof Error
        ? err.message
        : `No se pudo leer el ESP32 en http://${cleanIp}/datos.`
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function evaluateTrafficLights(r: TelemetryReading): TrafficLightCardData[] {
  // 1. Acidez del Mucilago (PH-4502C)
  let phStatus: TrafficStatus = 'green';
  let phLabel = 'Estable';
  let phExp = 'El pH del mucilago permite una buena actividad bacteriana.';
  let phAction = 'Mantener monitoreo normal y calibrar sonda cada semana.';

  if (r.phMucilago < 5.0 || r.phMucilago > 7.5) {
    phStatus = 'red';
    phLabel = r.phMucilago < 5.0 ? 'Muy Acido' : 'Muy Alcalino';
    phExp =
      r.phMucilago < 5.0
        ? 'La acidez excesiva inhibe a las bacterias electrogenicas del reactor.'
        : 'El reactor esta demasiado alcalino para el proceso biologico.';
    phAction =
      r.phMucilago < 5.0
        ? 'Diluir con agua limpia o aplicar dosis controlada de buffer/cal agricola y volver a medir.'
        : 'Revisar el sustrato y verificar calibracion de la sonda PH-4502C.';
  } else if (r.phMucilago < 5.5 || r.phMucilago > 6.8) {
    phStatus = 'yellow';
    phLabel = 'Precaucion';
    phExp = 'El pH se acerca al limite de eficiencia del reactor MFC.';
    phAction = 'Supervisar en la proxima hora para evitar caida brusca.';
  }

  // 2. Energia y Baterias (INA219 + Banco 1S4P)
  let energyStatus: TrafficStatus = 'green';
  let energyLabel = 'Optimo';
  let energyExp = 'Generacion bioelectroquimica activa y banco 18650 en nivel seguro.';
  let energyAction = 'Sistema operando normalmente; revisar conexiones semanalmente.';

  if (r.voltajeBateria < 3.35 || r.voltajeMfc < 0.3) {
    energyStatus = 'red';
    energyLabel = r.voltajeBateria < 3.35 ? 'Bateria Critica' : 'Voltaje Bajo';
    energyExp =
      r.voltajeBateria < 3.35
        ? 'El banco 18650 esta cerca del voltaje minimo seguro.'
        : 'La celda MFC entrega menos de 0.30 V; posible desconexion o sustrato seco.';
    energyAction =
      'Verificar respaldo solar, revisar continuidad con multimetro y evitar usar la salida USB hasta recuperar carga.';
  } else if (r.voltajeBateria < 3.6 || r.voltajeMfc < 0.5) {
    energyStatus = 'yellow';
    energyLabel = 'Moderado';
    energyExp = 'Produccion moderada o reserva energetica por debajo del 50%.';
    energyAction = 'Revisar humedad del modulo PMFC y limpieza de electrodos.';
  }

  // 3. Agua y Humedad (JSN-SR04T + Suelo)
  let waterStatus: TrafficStatus = 'green';
  let waterLabel = 'Adecuado';
  let waterExp = 'Nivel del tanque y humedad del suelo en rangos favorables.';
  let waterAction = 'Sin necesidad de riego inmediato.';

  if (r.humedadSuelo < 30 || r.nivelTanque < 20 || r.nivelTanque > 92) {
    waterStatus = 'red';
    waterLabel = r.nivelTanque > 92 ? 'Riesgo Rebalse' : 'Deficit Critico';
    waterExp =
      r.nivelTanque > 92
        ? 'El tanque de mucilago esta casi lleno.'
        : 'Suelo muy seco o tanque con nivel critico de liquido.';
    waterAction =
      r.nivelTanque > 92
        ? 'Drenar o trasvasar exceso de mucilago de inmediato.'
        : 'Programar riego en el lote y recargar sustrato liquido en el tanque.';
  } else if (r.humedadSuelo < 45 || r.nivelTanque < 35) {
    waterStatus = 'yellow';
    waterLabel = 'Vigilar';
    waterExp = 'La humedad del suelo esta bajando y puede reducir la conductividad.';
    waterAction = 'Planificar riego moderado hoy.';
  }

  // 4. Temperatura (DS18B20 + SHT31-D)
  let tempStatus: TrafficStatus = 'green';
  let tempLabel = 'Normal';
  let tempExp = 'Temperatura del tanque ideal para actividad microbiana mesofila.';
  let tempAction = 'Mantener ventilacion y sombra actual.';

  if (r.tempTanque > 40 || r.tempTanque < 18) {
    tempStatus = 'red';
    tempLabel = r.tempTanque > 40 ? 'Sobrecalentamiento' : 'Muy Frio';
    tempExp =
      r.tempTanque > 40
        ? 'El calor excesivo en el tanque puede danar la colonia bacteriana.'
        : 'Temperatura demasiado baja; el metabolismo microbiano se ralentiza.';
    tempAction =
      r.tempTanque > 40
        ? 'Colocar sombra sobre el reactor y verificar aireacion.'
        : 'Proteger el reactor de corrientes frias nocturnas.';
  } else if (r.tempTanque > 37 || r.tempTanque < 22) {
    tempStatus = 'yellow';
    tempLabel = 'Limite';
    tempExp = 'Temperatura cercana a los extremos operativos del reactor.';
    tempAction = 'Monitorear evolucion termica al mediodia o madrugada.';
  }

  return [
    {
      id: 'acidez',
      title: 'Acidez del Mucilago',
      subtitle: 'Sonda PH-4502C',
      status: phStatus,
      statusLabel: phLabel,
      mainValue: `pH ${r.phMucilago.toFixed(2)}`,
      secondaryValue: `Suelo: pH ${r.phSuelo.toFixed(1)}`,
      explanation: phExp,
      recommendedAction: phAction,
    },
    {
      id: 'energia',
      title: 'Energia y Baterias',
      subtitle: 'Sensor INA219 + Banco 18650',
      status: energyStatus,
      statusLabel: energyLabel,
      mainValue: `${r.voltajeMfc.toFixed(2)} V`,
      secondaryValue: `${r.corrienteMa.toFixed(1)} mA | Bat: ${r.voltajeBateria.toFixed(2)} V`,
      explanation: energyExp,
      recommendedAction: energyAction,
    },
    {
      id: 'agua',
      title: 'Nivel y Humedad',
      subtitle: 'JSN-SR04T + Suelo',
      status: waterStatus,
      statusLabel: waterLabel,
      mainValue: `${r.humedadSuelo}% suelo`,
      secondaryValue: `Tanque: ${r.nivelTanque}%`,
      explanation: waterExp,
      recommendedAction: waterAction,
    },
    {
      id: 'temperatura',
      title: 'Temperatura',
      subtitle: 'DS18B20 + SHT31-D',
      status: tempStatus,
      statusLabel: tempLabel,
      mainValue: `${r.tempTanque.toFixed(1)} C`,
      secondaryValue: `Aire: ${r.tempAmbiente.toFixed(1)} C (${r.humedadAmbiente}%)`,
      explanation: tempExp,
      recommendedAction: tempAction,
    },
  ];
}
