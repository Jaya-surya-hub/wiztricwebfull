import React, { useEffect, useState } from 'react';
import http from '../api/http';
import { apiDataSource } from '../api/dataSource';
import { 
  Zap, 
  TrendingUp, 
  BarChart3, 
  Calendar,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, AreaChart, Area
} from 'recharts';

const Generation: React.FC = () => {
  const [plants, setPlants] = useState<any[]>([]);
  const [selectedPlant, setSelectedPlant] = useState<any>(null);
  const [summaries, setSummaries] = useState<any[]>([]);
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
    
    const fetchSummaries = async () => {
      try {
        const daily = await apiDataSource.getDaily(selectedPlant.id, 30);
        setSummaries(
          daily
            .slice()
            .reverse()
            .map((s: any) => ({
              date: new Date(s.date).toLocaleDateString([], { month: 'short', day: 'numeric' }),
              energy: s.total_energy_kwh,
              peak: s.peak_power_kw
            }))
        );
      } catch (err) {
        console.error("Failed to fetch summaries", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSummaries();
    const id = setInterval(fetchSummaries, 30000);
    return () => clearInterval(id);
  }, [selectedPlant]);

  const totalEnergy = summaries.reduce((acc, curr) => acc + curr.energy, 0);
  const avgEnergy = totalEnergy / (summaries.length || 1);

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Generation Analytics</h1>
          <p className="text-slate-500 mt-2">Historical energy production and peak power trends.</p>
        </div>
        
        <div className="flex gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl px-4 py-2 flex items-center gap-3 shadow-sm">
            <Calendar size={18} className="text-slate-400" />
            <span className="text-sm font-bold text-slate-700">Last 30 Days</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-[32px] p-8 text-white shadow-xl shadow-blue-200">
          <div className="flex justify-between items-start mb-12">
            <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md">
              <Zap size={28} />
            </div>
            <div className="flex items-center gap-1 bg-white/20 px-3 py-1 rounded-full text-xs font-bold">
              <ArrowUpRight size={14} />
              12.5%
            </div>
          </div>
          <p className="text-blue-100 font-medium mb-2">Total Production (30d)</p>
          <h2 className="text-5xl font-extrabold mb-8 tracking-tight">
            {totalEnergy > 1000 ? (totalEnergy/1000).toFixed(1) : totalEnergy.toFixed(1)}
            <span className="text-xl font-bold ml-2">{totalEnergy > 1000 ? 'MWh' : 'kWh'}</span>
          </h2>
          <div className="pt-6 border-t border-white/10 flex items-center justify-between text-sm">
            <span className="text-blue-200">Avg. Daily Output</span>
            <span className="font-bold">{avgEnergy.toFixed(1)} kWh</span>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-[32px] border border-slate-200 p-8 shadow-sm">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold text-slate-800">Daily Energy Yield (kWh)</h3>
            <div className="flex gap-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
              <span>Energy</span>
            </div>
          </div>
          <div className="h-[280px]">
            {loading || summaries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summaries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                  <Tooltip 
                    cursor={{fill: '#f8fafc'}}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="energy" radius={[4, 4, 0, 0]}>
                    {summaries.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.energy > avgEnergy ? '#3b82f6' : '#94a3b8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No data available
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-[32px] border border-slate-200 p-8 shadow-sm">
          <h3 className="text-xl font-bold text-slate-800 mb-8">Peak Power Trends (kW)</h3>
          <div className="h-[300px]">
            {loading || summaries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={summaries}>
                  <defs>
                    <linearGradient id="peakPower" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area type="monotone" dataKey="peak" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#peakPower)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No data available
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-[32px] border border-slate-200 p-8 shadow-sm overflow-hidden">
          <h3 className="text-xl font-bold text-slate-800 mb-8">Recent Production Logs</h3>
          <div className="space-y-4">
            {summaries.slice(-5).reverse().map((s, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-all group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 group-hover:text-blue-600 group-hover:border-blue-100 transition-all">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">{s.date}</p>
                    <p className="text-xs text-slate-400 font-medium">Daily Aggregate</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-slate-900">{s.energy.toFixed(1)} kWh</p>
                  <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Completed</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Generation;
