export type SolarRegion = 'global' | 'china';

export interface SolarSessionInfo {
  sessionId: string;
  email: string;
  uid?: string | number;
  region: SolarRegion;
  expiresAt: number;
  isDemo?: boolean;
}

export interface SolarStation {
  id: number;
  name: string;
  locationAddress?: string;
  locationLat?: number;
  locationLng?: number;
  installedCapacity?: number; // kW
  networkStatus?: string; // NORMAL | ALL_OFFLINE | PARTIAL_OFFLINE | NO_DEVICE
  generationPower?: number; // W
  usePower?: number; // W
  gridPower?: number; // W
  batteryPower?: number; // W
  batterySoc?: number; // %
  generationTotal?: number; // kWh
  lastUpdateTime?: number; // unix seconds
  stationType?: string;
  currency?: string;
}

export interface SolarRealTimeData {
  stationId?: number;
  generationPower: number; // W
  usePower: number; // W
  gridPower: number; // W (+ feed-in / - buy, or per Solarman direction)
  purchasePower?: number; // W
  wirePower?: number; // W
  chargePower: number; // W
  dischargePower: number; // W
  batterySoc: number; // %
  batteryPower?: number; // W
  irradiateIntensity?: number; // W/m2
  generationTotal?: number; // kWh
  generationToday?: number; // kWh
  useToday?: number; // kWh
  gridToday?: number; // kWh
  buyToday?: number; // kWh
  chargeToday?: number; // kWh
  dischargeToday?: number; // kWh
  lastUpdateTime?: number;
  networkStatus?: string;
}

export interface SolarDevice {
  deviceId: number;
  deviceSn: string;
  deviceType: string; // INVERTER | COLLECTOR | METER | BATTERY | MODULE
  connectStatus: number; // 1 = online, 0 = offline
  collectionTime?: number;
  productName?: string;
  ratedPower?: number;
}

export interface DeviceTelemetryEntry {
  key: string;
  name: string;
  value: string;
  unit?: string;
}

export interface SolarHistoryPoint {
  label: string;
  timestamp?: number;
  generationPower?: number; // W (for timeType 1)
  usePower?: number; // W (for timeType 1)
  gridPower?: number; // W (for timeType 1)
  batterySoc?: number; // % (for timeType 1)
  generationValue?: number; // kWh (for daily/monthly/yearly)
  useValue?: number; // kWh
  gridValue?: number; // kWh
  buyValue?: number; // kWh
}

export interface SolarAlert {
  alertId?: string | number;
  deviceSn?: string;
  alertName: string;
  level?: string | number;
  alertTime?: number;
  status?: string;
}
