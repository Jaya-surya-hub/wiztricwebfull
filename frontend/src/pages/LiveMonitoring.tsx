import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import http from '../api/http';
import { apiDataSource } from '../api/dataSource';
import { 
  Activity, 
  Zap, 
  Battery, 
  TrendingUp,
  RefreshCcw,
  Clock,
  Radio,
  BarChart3
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line
} from 'recharts';

const LiveMonitoring: React.FC = () => {
  const [plants, setPlants] = useState<any[]>([]);
  const [selectedPlant, setSelectedPlant] = useState<any>(null);
  const [liveData, setLiveData] = useState<any[]>([]);
  const [lastUpdate, setLastUpdate] = useState<string>("");

  useEffect(() => {
    const fetchPlants = async () => {
      try {
        const res = await http.get('/api/plants');
        setPlants(res.data);
        if (res.data.length > 0) setSelectedPlant(res.data[0]);
      } catch (err) {
        console.error("Failed to fetch plants", err);
      }
    };
    fetchPlants();
  }, []);

  const { token } = useAuth();

  useEffect(() => {
    if (!selectedPlant) return;
    const fetchHistory = async () => {
      try {
        const series = await apiDataSource.getTimeseries(selectedPlant.id, { limit: 200 });
        setLiveData(series);
      } catch (err) {
        console.error("Failed to fetch live timeseries", err);
      }
    };
    fetchHistory();
  }, [selectedPlant]);

  useEffect(() => {
    if (!selectedPlant || !token) return;

    const url = new URL(`${import.meta.env.VITE_API_URL || ''}/api/stream/plant/${selectedPlant.id}`, window.location.origin);
    url.searchParams.set('token', token);

    const eventSource = new EventSource(url.toString());

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setLiveData(prev => {
        const newData = [...prev, data];
        if (newData.length > 30) return newData.slice(-30);
        return newData;
      });
      setLastUpdate(new Date().toLocaleTimeString());
    };

    return () => eventSource.close();
  }, [selectedPlant]);

  const latest = liveData[liveData.length - 1] || {};

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
            <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-widest">Live System Feed</span>
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Live Monitoring</h1>
        </div>
        
        <div className="flex gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl px-4 py-2 flex items-center gap-3 shadow-sm">
            <Clock size={18} className="text-slate-400" />
            <div className="text-right">
              <p className="text-[10px] text-slate-400 font-bold uppercase leading-none mb-1">Last Update</p>
              <p className="text-sm font-bold text-slate-700 leading-none">{lastUpdate || 'Connecting...'}</p>
            </div>
          </div>
          <select 
            className="bg-white border border-slate-200 rounded-2xl px-4 py-2 text-sm font-bold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            value={selectedPlant?.id}
            onChange={(e) => setSelectedPlant(plants.find(p => p.id === parseInt(e.target.value)))}
          >
            {plants.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
              <Zap size={24} />
            </div>
            <Radio size={16} className="text-blue-500 animate-pulse" />
          </div>
          <div>
            <p className="text-slate-500 text-sm font-medium">Instantaneous Power</p>
            <h3 className="text-3xl font-extrabold text-slate-900">{latest.active_power_kw?.toFixed(2) || '0.00'} <span className="text-lg text-slate-400 font-bold">kW</span></h3>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
              <TrendingUp size={24} />
            </div>
          </div>
          <div>
            <p className="text-slate-500 text-sm font-medium">Daily Yield</p>
            <h3 className="text-3xl font-extrabold text-slate-900">{latest.daily_yield_kwh?.toFixed(1) || '0.0'} <span className="text-lg text-slate-400 font-bold">kWh</span></h3>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
              <BarChart3 size={24} />
            </div>
          </div>
          <div>
            <p className="text-slate-500 text-sm font-medium">Performance Ratio</p>
            <h3 className="text-3xl font-extrabold text-slate-900">84.2 <span className="text-lg text-slate-400 font-bold">%</span></h3>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-cyan-50 text-cyan-600 rounded-2xl">
              <Battery size={24} />
            </div>
          </div>
          <div>
            <p className="text-slate-500 text-sm font-medium">Grid Status</p>
            <h3 className="text-2xl font-extrabold text-emerald-600">STABLE</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white rounded-[40px] border border-slate-200 p-8 shadow-sm">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Activity className="text-blue-600" size={20} />
              Real-time Generation Waveform
            </h3>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-600" />
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Active Power</span>
              </div>
            </div>
          </div>
          
          <div className="h-[400px]">
            {liveData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={liveData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="timestamp" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#94a3b8', fontSize: 10}} 
                    interval="preserveStartEnd"
                    tickFormatter={(val) => new Date(val).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#94a3b8', fontSize: 10}} 
                    label={{ value: 'kW', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 12, fontWeight: 'bold' }}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.15)' }}
                    labelFormatter={(val) => new Date(val).toLocaleString()}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="active_power_kw" 
                    stroke="#2563eb" 
                    strokeWidth={4} 
                    dot={false}
                    animationDuration={300}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveMonitoring;
