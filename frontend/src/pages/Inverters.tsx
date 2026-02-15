import React, { useEffect, useState } from 'react';
import http from '../api/http';
import { apiDataSource } from '../api/dataSource';
import { 
  Settings2, 
  Zap, 
  Activity, 
  Thermometer, 
  Gauge,
  CheckCircle2,
  AlertTriangle,
  RefreshCcw
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

const Inverters: React.FC = () => {
  const [plants, setPlants] = useState<any[]>([]);
  const [selectedPlant, setSelectedPlant] = useState<any>(null);
  const [inverterData, setInverterData] = useState<any[]>([]);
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
    
    const fetchLatestData = async () => {
      try {
        const invs = await apiDataSource.getInverters(selectedPlant.id);
        const formatted = invs.map((inv: any) => ({
          ...inv,
          status: inv.ac_kw > 0 ? 'online' : 'offline'
        }));
        setInverterData(formatted);
      } catch (err) {
        console.error("Failed to fetch inverter data", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLatestData();
    const interval = setInterval(fetchLatestData, 30000); // Update every 30s
    return () => clearInterval(interval);
  }, [selectedPlant]);

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Inverter Health</h1>
          <p className="text-slate-500 mt-2">Real-time status and performance of individual power conversion units.</p>
        </div>
        
        <div className="flex gap-4">
          <select 
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            value={selectedPlant?.id}
            onChange={(e) => setSelectedPlant(plants.find(p => p.id === parseInt(e.target.value)))}
          >
            {plants.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button className="p-2 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-blue-600 hover:border-blue-100 transition-all">
            <RefreshCcw size={20} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Power Distribution (AC Output)</h3>
          <div className="h-[300px]">
            {inverterData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={inverterData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="id" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} label={{ value: 'kW', angle: -90, position: 'insideLeft', fill: '#94a3b8' }} />
                  <Tooltip 
                    cursor={{fill: '#f8fafc'}}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="ac_kw" radius={[6, 6, 0, 0]}>
                    {inverterData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.ac_kw > 0 ? '#3b82f6' : '#94a3b8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Efficiency Stats</h3>
          <div className="space-y-6">
            {inverterData.slice(0, 4).map(inv => (
              <div key={inv.id}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-slate-600 uppercase">{inv.id}</span>
                  <span className="font-bold text-slate-900">{(inv.eff * 100).toFixed(1)}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-full rounded-full transition-all duration-1000" 
                    style={{ width: `${inv.eff * 100}%` }}
                  />
                </div>
              </div>
            ))}
            <p className="text-xs text-center text-slate-400 mt-4 italic">Showing top 4 units by performance</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {loading ? (
          Array(4).fill(0).map((_, i) => (
            <div key={i} className="h-48 bg-slate-100 rounded-3xl animate-pulse" />
          ))
        ) : inverterData.length === 0 ? (
          <div className="col-span-full h-48 flex items-center justify-center bg-slate-50 border border-dashed border-slate-200 rounded-3xl text-sm text-slate-400">
            No data available
          </div>
        ) : (
          inverterData.map((inv) => (
            <div key={inv.id} className="bg-white rounded-3xl border border-slate-200 p-6 hover:shadow-lg transition-all group">
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-2xl ${inv.status === 'online' ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-400'}`}>
                  <Zap size={24} />
                </div>
                <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  inv.status === 'online' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                }`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${inv.status === 'online' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                  {inv.status}
                </div>
              </div>
              
              <h4 className="text-xl font-bold text-slate-900 mb-1 uppercase">{inv.id}</h4>
              <p className="text-slate-500 text-sm mb-6">String Inverter - 160kW</p>
              
              <div className="grid grid-cols-2 gap-4 border-t border-slate-50 pt-4">
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">AC Power</p>
                  <p className="text-lg font-bold text-slate-800">{inv.ac_kw.toFixed(1)} kW</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">DC Power</p>
                  <p className="text-lg font-bold text-slate-800">{inv.dc_kw.toFixed(1)} kW</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Inverters;
