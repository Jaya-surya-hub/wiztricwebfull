import http from "./http";

export interface TimeseriesPoint {
  timestamp: string;
  active_power_kw: number;
  energy_kwh?: number;
  daily_yield_kwh?: number;
  inv1_ac_kw?: number;
  inv1_dc_kw?: number;
  inv1_eff?: number;
  irradiance_wm2?: number;
  temp_c?: number;
  humidity?: number;
  wind_mps?: number;
  rain_prob?: number;
}

export interface DailySummary {
  date: string;
  total_energy_kwh: number;
  peak_power_kw?: number;
  pr?: number;
  cuf?: number;
}

export interface KPIResponse {
  plant_id: number;
  health_score: number;
}

export interface DataSource {
  getTimeseries(plantId: number, params?: Record<string, any>): Promise<TimeseriesPoint[]>;
  getDaily(plantId: number, days?: number): Promise<DailySummary[]>;
  getKPIs(plantId: number): Promise<KPIResponse>;
  getInverters(plantId: number): Promise<any[]>;
  getLiveStreamUrl(plantId: number, token: string): string;
}

export const apiDataSource: DataSource = {
  async getTimeseries(plantId, params = {}) {
    const res = await http.get(`/api/plant/${plantId}/timeseries`, { params });
    const data = Array.isArray(res.data) ? res.data : [];
    if (data.length > 0) {
      const sorted = data
        .slice()
        .sort(
          (a: TimeseriesPoint, b: TimeseriesPoint) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      console.log("Timeseries response:", {
        length: sorted.length,
        first_timestamp: first.timestamp,
        last_timestamp: last.timestamp,
        sample: sorted[Math.max(0, sorted.length - 3)]
      });
      return sorted;
    }
    console.log("Timeseries response:", { length: 0 });
    return [];
  },

  async getDaily(plantId, days = 30) {
    const res = await http.get(`/api/plant/${plantId}/daily`, { params: { days } });
    const data = Array.isArray(res.data) ? res.data : [];
    console.log("Daily response:", {
      length: data.length,
      first_date: data[0]?.date,
      last_date: data[data.length - 1]?.date
    });
    return data;
  },

  async getKPIs(plantId) {
    const res = await http.get(`/api/analytics/health/${plantId}`);
    return res.data;
  },

  async getInverters(plantId) {
    const res = await http.get(`/api/plant/${plantId}/timeseries`, { params: { limit: 1 } });
    const data = Array.isArray(res.data) ? res.data : [];
    const latest = data[data.length - 1];
    if (!latest || !latest.inverter_data) {
      console.log("Inverter response: no inverter_data on latest point");
      return [];
    }
    const invs = latest.inverter_data;
    const formatted = Object.entries(invs).map(([id, value]: [string, any]) => ({
      id,
      ...value
    }));
    console.log("Inverter response:", { count: formatted.length });
    return formatted;
  },

  getLiveStreamUrl(plantId, token) {
    const base = (import.meta as any).env.VITE_API_URL || "";
    const url = new URL(`${base}/api/stream/plant/${plantId}`, window.location.origin);
    if (token) url.searchParams.set("token", token);
    return url.toString();
  }
};

