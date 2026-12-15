import type {
  DeviceTelemetryEntry,
  SolarAlert,
  SolarDevice,
  SolarHistoryPoint,
  SolarRealTimeData,
  SolarStation,
} from '../types/solarman';

export const DEMO_STATIONS: SolarStation[] = [
  {
    id: 60481922,
    name: 'Living Room Residence Solar',
    locationAddress: 'Suburban Roof Array · 8.4 kWp Hybrid',
    installedCapacity: 8.4,
    networkStatus: 'NORMAL',
    generationPower: 5420,
    usePower: 1890,
    gridPower: 1210,
    batteryPower: 2320,
    batterySoc: 78,
    generationTotal: 14826.4,
    lastUpdateTime: Math.floor(Date.now() / 1000),
  },
  {
    id: 60481995,
    name: 'Studio Workshop Array',
    locationAddress: 'Annex Carport · 4.2 kWp Grid-Tie',
    installedCapacity: 4.2,
    networkStatus: 'NORMAL',
    generationPower: 2680,
    usePower: 940,
    gridPower: 1740,
    batteryPower: 0,
    batterySoc: 0,
    generationTotal: 6140.8,
    lastUpdateTime: Math.floor(Date.now() / 1000),
  },
];

export function getDemoRealtime(stationId: number): SolarRealTimeData {
  const jitter = Math.round((Math.sin(Date.now() / 4000) + 0.5) * 140);
  if (stationId === 60481995) {
    const gen = 2640 + jitter;
    const use = 920 + Math.round(jitter * 0.25);
    return {
      stationId,
      generationPower: gen,
      usePower: use,
      gridPower: gen - use,
      chargePower: 0,
      dischargePower: 0,
      batterySoc: 0,
      generationToday: 16.8,
      useToday: 7.4,
      gridToday: 9.8,
      buyToday: 0.4,
      generationTotal: 6140.8,
      lastUpdateTime: Math.floor(Date.now() / 1000),
      networkStatus: 'NORMAL',
    };
  }

  const gen = 5380 + jitter;
  const use = 1860 + Math.round(jitter * 0.3);
  const charge = 2250;
  return {
    stationId,
    generationPower: gen,
    usePower: use,
    gridPower: gen - use - charge,
    chargePower: charge,
    dischargePower: 0,
    batterySoc: 78,
    generationToday: 31.6,
    useToday: 14.2,
    gridToday: 11.4,
    buyToday: 1.1,
    chargeToday: 8.6,
    dischargeToday: 2.8,
    generationTotal: 14826.4,
    lastUpdateTime: Math.floor(Date.now() / 1000),
    networkStatus: 'NORMAL',
  };
}

export const DEMO_DEVICES: SolarDevice[] = [
  {
    deviceId: 1001,
    deviceSn: 'SN2308HYB8000K',
    deviceType: 'INVERTER',
    connectStatus: 1,
    productName: 'Deye SUN-8K-SG01LP1-EU',
    ratedPower: 8000,
    collectionTime: Math.floor(Date.now() / 1000),
  },
  {
    deviceId: 1002,
    deviceSn: 'LSW3_15_27098124',
    deviceType: 'COLLECTOR',
    connectStatus: 1,
    productName: 'Solarman Wi-Fi Stick Logger',
    collectionTime: Math.floor(Date.now() / 1000),
  },
  {
    deviceId: 1003,
    deviceSn: 'BAT48V10KWH01',
    deviceType: 'BATTERY',
    connectStatus: 1,
    productName: 'LiFePO4 10.24 kWh Wall Pack',
    collectionTime: Math.floor(Date.now() / 1000),
  },
];

export const DEMO_DEVICE_TELEMETRY: Record<string, DeviceTelemetryEntry[]> = {
  SN2308HYB8000K: [
    { key: 'DC1_V', name: 'PV1 String Voltage', value: '384.2', unit: 'V' },
    { key: 'DC1_I', name: 'PV1 String Current', value: '7.4', unit: 'A' },
    { key: 'DC2_V', name: 'PV2 String Voltage', value: '379.8', unit: 'V' },
    { key: 'DC2_I', name: 'PV2 String Current', value: '6.8', unit: 'A' },
    { key: 'AC_V', name: 'Grid Voltage (L1)', value: '231.4', unit: 'V' },
    { key: 'AC_F', name: 'Grid Frequency', value: '50.02', unit: 'Hz' },
    { key: 'INV_T', name: 'Inverter Heatsink Temp', value: '41.6', unit: '°C' },
    { key: 'BAT_V', name: 'Battery Bus Voltage', value: '53.4', unit: 'V' },
  ],
  LSW3_15_27098124: [
    { key: 'SIG', name: 'Wi-Fi RSSI Signal', value: '-54', unit: 'dBm' },
    { key: 'INT', name: 'Upload Interval', value: '5', unit: 'min' },
    { key: 'FW', name: 'Logger Firmware', value: 'MW3_16U_5406_1.59', unit: '' },
  ],
  BAT48V10KWH01: [
    { key: 'SOC', name: 'State of Charge', value: '78', unit: '%' },
    { key: 'SOH', name: 'State of Health', value: '99', unit: '%' },
    { key: 'CHG_I', name: 'Charge Current', value: '42.1', unit: 'A' },
    { key: 'CELL_T', name: 'Cell Pack Temperature', value: '27.3', unit: '°C' },
  ],
};

export function getDemoHistory(timeType: 1 | 2 | 3 | 4): SolarHistoryPoint[] {
  if (timeType === 1) {
    const hours = ['06:00', '07:30', '09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30'];
    const solar = [180, 1240, 3120, 4890, 6150, 5840, 4320, 2260, 480, 0];
    const load = [720, 1180, 1450, 1620, 1940, 1880, 1690, 2140, 2680, 1950];
    const soc = [42, 41, 48, 61, 74, 83, 86, 82, 78, 71];
    return hours.map((label, i) => ({
      label,
      generationPower: solar[i],
      usePower: load[i],
      gridPower: Math.max(-2500, solar[i] - load[i]),
      batterySoc: soc[i],
    }));
  }
  if (timeType === 2) {
    return Array.from({ length: 14 }, (_, idx) => {
      const day = idx + 1;
      const gen = Number((22 + Math.sin(idx * 0.7) * 9 + (idx % 3) * 1.4).toFixed(1));
      const use = Number((13.5 + Math.cos(idx * 0.5) * 3.1).toFixed(1));
      return {
        label: `Dec ${day}`,
        generationValue: gen,
        useValue: use,
        gridValue: Number(Math.max(0, gen - use).toFixed(1)),
      };
    });
  }
  if (timeType === 3) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const gen = [410, 480, 640, 760, 890, 940, 975, 910, 750, 590, 440, 385];
    const use = [520, 490, 460, 430, 450, 510, 560, 540, 470, 450, 480, 530];
    return months.map((label, i) => ({
      label,
      generationValue: gen[i],
      useValue: use[i],
    }));
  }
  return [
    { label: '2023', generationValue: 4820, useValue: 3910 },
    { label: '2024', generationValue: 7490, useValue: 5620 },
    { label: '2025', generationValue: 8140, useValue: 5890 },
    { label: '2026', generationValue: 7670, useValue: 5410 },
  ];
}

export const DEMO_ALERTS: SolarAlert[] = [
  {
    alertId: 'a-1',
    deviceSn: 'SN2308HYB8000K',
    alertName: 'Grid Voltage Brief Over-Range Recovered',
    level: 'Notice',
    alertTime: Math.floor(Date.now() / 1000) - 7200,
    status: 'Cleared',
  },
];
