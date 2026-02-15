import React, { useEffect, useState } from 'react';
import http from '../api/http';
import { 
  CloudSun, 
  Wind, 
  Droplets, 
  Thermometer, 
  Sun,
  CloudRain,
  RefreshCcw,
  Navigation
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const Weather: React.FC = () => {
  const [plants, setPlants] = useState<any[]>([]);
  const [selectedPlant, setSelectedPlant] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    if (!selectedPlant) return;
    
    const fetchWeatherHistory = async () => {
      try {
        const res = await http.get(`/api/plant/${selectedPlant.id}/timeseries?limit=288`);
        setHistory(res.data.map((p: any) => ({
          time: new Date(p.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          irradiance: p.irradiance_wm2,
          temp: p.temp_c,
          wind: p.wind_mps
        })));
      } catch (err) {
        console.error("Failed to fetch weather history", err);
      } finally {
        setLoading(false);
      }
    };

    fetchWeatherHistory();
  }, [selectedPlant]);

  const latest = history[history.length - 1] || {};

  const WeatherCard = ({ icon, label, value, unit, color }: any) => (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-2xl bg-${color}-50 text-${color}-600`}>
          {icon}
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Live</span>
      </div>
      <p className="text-slate-500 text-sm font-medium mb-1">{label}</p>
      <div className="flex items-baseline gap-1">
        <h3 className="text-3xl font-extrabold text-slate-900">{typeof value === 'number' ? value.toFixed(1) : '--'}</h3>
        <span className="text-slate-400 font-bold text-lg">{unit}</span>
      </div>
    </div>
  );

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Weather & Irradiance</h1>
          <p className="text-slate-500 mt-2">Environmental monitoring and solar resource assessment.</p>
        </div>
        
        <div className="flex gap-4">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-4 py-2">
            <Navigation size={16} className="text-slate-400" />
            <span className="text-sm font-bold text-slate-700">{selectedPlant?.latitude?.toFixed(4)}, {selectedPlant?.longitude?.toFixed(4)}</span>
          </div>
          <select 
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            value={selectedPlant?.id}
            onChange={(e) => setSelectedPlant(plants.find(p => p.id === parseInt(e.target.value)))}
          >
            {plants.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <WeatherCard icon={<Sun size={24} />} label="Irradiance" value={latest.irradiance} unit="W/m²" color="amber" />
        <WeatherCard icon={<Thermometer size={24} />} label="Ambient Temp" value={latest.temp} unit="°C" color="orange" />
        <WeatherCard icon={<Wind size={24} />} label="Wind Speed" value={latest.wind} unit="m/s" color="blue" />
        <WeatherCard icon={<Droplets size={24} />} label="Humidity" value={65} unit="%" color="cyan" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-slate-800">Irradiance Profile (24h)</h3>
            <div className="flex gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500 bg-slate-50 px-3 py-1 rounded-full">
                <div className="w-2 h-2 rounded-full bg-amber-400" />
                Global Horizontal
              </span>
            </div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <defs>
                  <linearGradient id="colorIrr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} minTickGap={30} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="irradiance" stroke="#fbbf24" strokeWidth={3} fillOpacity={1} fill="url(#colorIrr)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-slate-800">Temperature & Wind</h3>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} minTickGap={30} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="temp" stroke="#f97316" strokeWidth={2} fill="transparent" />
                <Area type="monotone" dataKey="wind" stroke="#3b82f6" strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-1 rounded-full bg-orange-500" />
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Temperature (°C)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-1 rounded-full bg-blue-500" />
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Wind (m/s)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Weather;
