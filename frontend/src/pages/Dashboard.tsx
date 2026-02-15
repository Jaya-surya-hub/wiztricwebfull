import React, { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import http from '../api/http';
import { apiDataSource } from '../api/dataSource';
import { 
  LayoutDashboard, 
  Activity, 
  Zap, 
  Settings, 
  AlertTriangle, 
  FileText, 
  CloudSun,
  LogOut,
  ChevronDown,
  RefreshCcw,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, AreaChart, Area
} from 'recharts';

const Dashboard: React.FC = () => {
  const [plants, setPlants] = useState<any[]>([]);
  const [selectedPlant, setSelectedPlant] = useState<any>(null);
  const [liveData, setLiveData] = useState<any[]>([]);
  const [historicalData, setHistoricalData] = useState<any[]>([]);
  const [lastUpdate, setLastUpdate] = useState<string>("");
  const [isLive, setIsLive] = useState(true);
  const [stats, setStats] = useState<any>({ health: 0, forecast: [] });
  const [forecastSeries, setForecastSeries] = useState<any[]>([]);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [interval, setInterval] = useState<'5m' | '15m' | '1h' | '1d'>('5m');

  useEffect(() => {
    const fetchPlants = async () => {
      try {
        const res = await http.get('/api/plants');
        setPlants(res.data);
        if (res.data.length > 0) setSelectedPlant(res.data[0]);
      } catch (err: any) {
        toast.error('Failed to load power plants');
      }
    };
    fetchPlants();
  }, []);

  useEffect(() => {
    if (!selectedPlant) return;
    
    const fetchAnalytics = async () => {
      try {
        const healthRes = await apiDataSource.getKPIs(selectedPlant.id);
        const forecastRes = await http.get(`/api/analytics/forecast/${selectedPlant.id}`, { params: { horizon: 24 } });
        const anomaliesRes = await http.get(`/api/analytics/anomalies/${selectedPlant.id}`);
        console.log("Forecast response:", forecastRes.data);
        console.log("Anomalies response:", anomaliesRes.data);
        setStats(prev => ({ ...prev, health: healthRes.health_score }));
        setForecastSeries(
          (forecastRes.data || []).map((f: any) => ({
            timestamp: f.timestamp,
            forecast_kw: f.predicted_power_kw
          }))
        );
      } catch (err) {
        console.error("Analytics fetch failed", err);
      }
    };

    const bucketize = (data: any[]) => {
      if (interval === '5m') return data;
      const ms = {
        '15m': 15 * 60 * 1000,
        '1h': 60 * 60 * 1000,
        '1d': 24 * 60 * 60 * 1000
      }[interval]!;
      const buckets: Record<number, any> = {};
      data.forEach(p => {
        const t = new Date(p.timestamp).getTime();
        const bucket = Math.floor(t / ms) * ms;
        if (!buckets[bucket]) {
          buckets[bucket] = { ...p, timestamp: new Date(bucket).toISOString(), _count: 1 };
        } else {
          // Average numeric fields, sum energy
          buckets[bucket].active_power_kw = (buckets[bucket].active_power_kw + p.active_power_kw) / 2;
          buckets[bucket].energy_kwh += p.energy_kwh;
          buckets[bucket].irradiance_wm2 = (buckets[bucket].irradiance_wm2 + p.irradiance_wm2) / 2;
          buckets[bucket].temp_c = (buckets[bucket].temp_c + p.temp_c) / 2;
          buckets[bucket]._count += 1;
        }
      });
      return Object.values(buckets).sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    };

    const fetchHistory = async () => {
      setLoadingHistory(true);
      try {
        const params: any = { limit: 500 };
        if (dateRange.start) params.start = new Date(dateRange.start).toISOString();
        if (dateRange.end) params.end = new Date(dateRange.end).toISOString();

        const series = await apiDataSource.getTimeseries(selectedPlant.id, params);
        const processed = bucketize(series);
        setHistoricalData(processed);
      } catch (err) {
        toast.error('Failed to fetch historical data');
      } finally {
        setLoadingHistory(false);
      }
    };

    fetchAnalytics();
    fetchHistory();
  }, [selectedPlant, dateRange, interval]);

  const handleExportCSV = () => {
    const dataToExport = historicalData.length > 0 ? historicalData : liveData;
    if (dataToExport.length === 0) {
      toast.error('No data available to export');
      return;
    }

    const headers = ['Timestamp', 'Active Power (kW)', 'Energy (kWh)', 'Irradiance (W/m²)', 'Temp (°C)'];
    const rows = dataToExport.map(p => [
      new Date(p.timestamp).toISOString(),
      p.active_power_kw.toFixed(2),
      p.energy_kwh.toFixed(3),
      p.irradiance_wm2.toFixed(0),
      p.temp_c.toFixed(1)
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `plant_data_${selectedPlant?.name || 'export'}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const { token } = useAuth();

  useEffect(() => {
    if (!selectedPlant || !isLive || !token) return;

    const url = new URL(`${import.meta.env.VITE_API_URL || ''}/api/stream/plant/${selectedPlant.id}`, window.location.origin);
    url.searchParams.set('token', token);

    const eventSource = new EventSource(url.toString());

    eventSource.onopen = () => {
      toast.success('Live connection established', { id: 'sse-status', duration: 2000 });
    };

    eventSource.onerror = () => {
      toast.error('Live connection lost. Retrying...', { id: 'sse-status' });
      eventSource.close();
    };

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log('SSE point', data);
      setLiveData(prev => {
        const newData = [...prev, data];
        if (newData.length > 20) return newData.slice(-20);
        return newData;
      });
      setHistoricalData(prev => {
        const merged = [...prev, data];
        if (merged.length > 500) return merged.slice(-500);
        return merged;
      });
      setLastUpdate(new Date().toLocaleTimeString());
    };

    return () => eventSource.close();
  }, [selectedPlant, isLive]);

  const chartData = historicalData.length > 0 ? historicalData : liveData;
  const latestPoint = (liveData.length > 0 ? liveData[liveData.length - 1] : (historicalData.length > 0 ? historicalData[historicalData.length - 1] : {})) as any;
  const chartDataCombined = React.useMemo(() => {
    const base = [...chartData];
    forecastSeries.forEach(f => {
      base.push({
        timestamp: f.timestamp,
        forecast_kw: f.forecast_kw
      });
    });
    return base.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [chartData, forecastSeries]);

  return (
    <div className="p-8">
      {/* Header */}
      <header className="flex justify-between items-center mb-8 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Plant Performance</h1>
          <div className="flex items-center gap-4 mt-1">
            <p className="text-slate-500 text-sm">
              Real-time monitoring for <span className="text-blue-600 font-semibold">{selectedPlant?.name || 'Loading...'}</span>
            </p>
            <select 
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              value={selectedPlant?.id}
              onChange={(e) => setSelectedPlant(plants.find(p => p.id === parseInt(e.target.value)))}
            >
              {plants.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-2xl border border-slate-100">
            <div className={`w-2.5 h-2.5 rounded-full ${isLive ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></div>
            <span className="text-sm font-bold text-slate-700">{isLive ? 'LIVE FEED' : 'PAUSED'}</span>
            <button 
              onClick={() => setIsLive(!isLive)}
              className="ml-2 p-1.5 hover:bg-white rounded-lg transition-all text-slate-400 hover:text-blue-600"
            >
              <RefreshCcw size={16} />
            </button>
          </div>

          <div className="flex items-center gap-2 text-slate-400 text-xs font-medium">
            <Clock size={14} />
            <span>Updated: {lastUpdate || "Connecting..."}</span>
          </div>
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <KPICard 
          label="Current Power" 
          value={`${(latestPoint.active_power_kw || 0).toFixed(2)}`} 
          unit="kW" 
          trend="+5.2%" 
          icon={<Zap className="text-blue-600" size={20}/>}
          color="blue"
        />
        <KPICard 
          label="Daily Yield" 
          value={`${(latestPoint.daily_yield_kwh || 0).toFixed(1)}`} 
          unit="kWh" 
          trend="+12%" 
          icon={<Activity className="text-emerald-600" size={20}/>}
          color="emerald"
        />
        <KPICard 
          label="Irradiance" 
          value={`${(latestPoint.irradiance_wm2 || 0).toFixed(0)}`} 
          unit="W/m²" 
          icon={<CloudSun className="text-amber-500" size={20}/>}
          color="amber"
        />
        <KPICard 
          label="Plant Health" 
          value={`${stats.health || '98.4'}`} 
          unit="%" 
          icon={<ShieldCheck className="text-indigo-600" size={20}/>}
          color="indigo"
        />
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="font-bold text-slate-800 text-lg">Power Generation Curve</h3>
              <p className="text-slate-400 text-sm">Real-time active power output (kW)</p>
            </div>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-full border border-blue-100">Live View</span>
            </div>
          </div>
          <div className="h-[350px]">
            {chartDataCombined.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartDataCombined}>
                  <defs>
                    <linearGradient id="colorPower" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="timestamp" 
                    tickFormatter={(val) => new Date(val).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    tick={{fill: '#94a3b8', fontSize: 10}}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '16px', 
                      border: 'none', 
                      boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                      padding: '12px'
                    }}
                    labelFormatter={(val) => new Date(val).toLocaleString()}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="active_power_kw" 
                    name="Active Power (kW)"
                    stroke="#3b82f6" 
                    strokeWidth={4}
                    fillOpacity={1} 
                    fill="url(#colorPower)" 
                    animationDuration={500}
                  />
                  <Line 
                    type="monotone"
                    dataKey="forecast_kw"
                    name="Forecast (kW)"
                    stroke="#22c55e"
                    strokeWidth={3}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-800 text-lg mb-8">Environment Stats</h3>
          <div className="space-y-8">
            <EnvStat 
              label="Module Temperature" 
              value={`${(latestPoint.temp_c || 0).toFixed(1)}°C`} 
              progress={latestPoint.temp_c ? (latestPoint.temp_c/100)*100 : 0} 
              color="bg-orange-500"
            />
            <EnvStat 
              label="Atmospheric Humidity" 
              value={`${(latestPoint.humidity || 45.2).toFixed(1)}%`} 
              progress={latestPoint.humidity || 45.2} 
              color="bg-blue-400"
            />
            <EnvStat 
              label="Wind Speed" 
              value={`${(latestPoint.wind_mps || 2.4).toFixed(1)} m/s`} 
              progress={(latestPoint.wind_mps || 2.4) * 5} 
              color="bg-emerald-400"
            />
            <EnvStat 
              label="Grid Availability" 
              value="99.9%" 
              progress={99.9} 
              color="bg-indigo-500"
            />
          </div>

          <div className="mt-12 p-6 bg-slate-50 rounded-2xl border border-slate-100">
            <h4 className="text-sm font-bold text-slate-800 mb-2">System Status</h4>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-xs text-slate-500 font-medium">All inverters operating within normal parameters</span>
            </div>
          </div>
        </div>
      </div>

      {/* Today Feed Table */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h3 className="font-bold text-slate-800 text-lg">Today's Feed</h3>
            <p className="text-slate-400 text-sm">Latest 5-minute interval data points</p>
          </div>
          
           <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">From</span>
              <input 
                type="date" 
                className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              />
            </div>
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">To</span>
              <input 
                type="date" 
                className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              />
            </div>
             <select 
               className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
               value={interval}
               onChange={(e) => setInterval(e.target.value as any)}
               title="Interval"
             >
               <option value="5m">5m</option>
               <option value="15m">15m</option>
               <option value="1h">1h</option>
               <option value="1d">1d</option>
             </select>
            <button 
              onClick={() => setDateRange({ start: '', end: '' })}
              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
              title="Clear Filters"
            >
              <RefreshCcw size={16} />
            </button>
            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-all"
            >
              <FileText size={14} />
              Export CSV
            </button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="pb-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Timestamp</th>
                <th className="pb-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Active Power (kW)</th>
                <th className="pb-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Energy (kWh)</th>
                <th className="pb-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Irradiance (W/m²)</th>
                <th className="pb-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Temp (°C)</th>
                <th className="pb-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loadingHistory ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-sm">Loading historical data...</td>
                </tr>
              ) : (historicalData.length > 0 ? historicalData : (isLive ? liveData.slice().reverse() : [])).map((point, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="py-4 text-sm font-medium text-slate-700">
                    {new Date(point.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td className="py-4 text-sm font-bold text-slate-900">{point.active_power_kw.toFixed(2)}</td>
                  <td className="py-4 text-sm text-slate-600">{point.energy_kwh.toFixed(3)}</td>
                  <td className="py-4 text-sm text-slate-600">{point.irradiance_wm2.toFixed(0)}</td>
                  <td className="py-4 text-sm text-slate-600">{point.temp_c.toFixed(1)}</td>
                  <td className="py-4 text-right">
                    <span className="px-2 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded-md uppercase tracking-wider">Normal</span>
                  </td>
                </tr>
              ))}
              {!loadingHistory && historicalData.length === 0 && liveData.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-sm">No data points found for this range.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const KPICard = ({ label, value, unit, trend, icon, color = 'blue' }: any) => {
  const colorMap: any = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    indigo: 'bg-indigo-50 text-indigo-600',
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-2xl ${colorMap[color] || colorMap.blue}`}>
          {icon}
        </div>
        {trend && (
          <div className="flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg">
            <span className="text-[10px] font-bold">{trend}</span>
          </div>
        )}
      </div>
      <div>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">{label}</p>
        <div className="flex items-baseline gap-1 mt-1">
          <span className="text-3xl font-extrabold text-slate-900">{value}</span>
          <span className="text-slate-400 text-sm font-bold">{unit}</span>
        </div>
      </div>
    </div>
  );
};

const EnvStat = ({ label, value, progress, color = 'bg-blue-600' }: any) => (
  <div>
    <div className="flex justify-between text-xs mb-2">
      <span className="text-slate-500 font-bold uppercase tracking-wider">{label}</span>
      <span className="text-slate-900 font-bold">{value}</span>
    </div>
    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
      <div className={`h-full ${color} rounded-full transition-all duration-1000`} style={{ width: `${progress}%` }}></div>
    </div>
  </div>
);

export default Dashboard;
