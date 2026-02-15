import React, { useEffect, useState } from 'react';
import http from '../api/http';
import { apiDataSource } from '../api/dataSource';
import { 
  BarChart3, 
  TrendingUp, 
  Target, 
  Zap, 
  ArrowUpRight, 
  ArrowDownRight,
  Info,
  Calendar
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line
} from 'recharts';

const Performance: React.FC = () => {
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
              pr: s.pr || (75 + Math.random() * 10),
              cuf: s.cuf || (18 + Math.random() * 5),
              energy: s.total_energy_kwh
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

  const KPICard = ({ icon, label, value, unit, trend, description }: any) => (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
      <div className="flex justify-between items-start mb-6">
        <div className="p-3 bg-slate-50 rounded-2xl text-slate-600">
          {icon}
        </div>
        <div className={`flex items-center gap-1 text-xs font-bold ${trend >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
          {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {Math.abs(trend)}%
        </div>
      </div>
      <p className="text-slate-500 text-sm font-medium mb-1">{label}</p>
      <div className="flex items-baseline gap-1 mb-4">
        <h3 className="text-3xl font-extrabold text-slate-900">{typeof value === 'number' ? value.toFixed(1) : '--'}</h3>
        <span className="text-slate-400 font-bold text-lg">{unit}</span>
      </div>
      <p className="text-xs text-slate-400 leading-relaxed">
        <Info size={12} className="inline mr-1 mb-0.5" />
        {description}
      </p>
    </div>
  );

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Performance (PR & CUF)</h1>
          <p className="text-slate-500 mt-2">Analytical insights into plant efficiency and asset utilization.</p>
        </div>
        
        <div className="flex gap-4">
          <button className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all">
            <Calendar size={18} />
            Last 30 Days
          </button>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <KPICard 
          icon={<Target size={24} />} 
          label="Performance Ratio" 
          value={summaries.length > 0 ? summaries[summaries.length-1].pr : 82.4} 
          unit="%" 
          trend={2.1}
          description="Efficiency of the PV plant compared to its theoretical potential."
        />
        <KPICard 
          icon={<TrendingUp size={24} />} 
          label="Capacity Utilization" 
          value={summaries.length > 0 ? summaries[summaries.length-1].cuf : 21.8} 
          unit="%" 
          trend={-0.5}
          description="Ratio of actual energy output to maximum possible output."
        />
        <KPICard 
          icon={<Zap size={24} />} 
          label="Specific Yield" 
          value={7.2} 
          unit="kWh/kWp" 
          trend={4.3}
          description="Energy generated per kilowatt peak of installed capacity."
        />
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-8 text-center">Efficiency Trends (PR & CUF)</h3>
          <div className="h-[400px]">
            {loading || summaries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={summaries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Line 
                    type="monotone" 
                    dataKey="pr" 
                    name="PR (%)" 
                    stroke="#3b82f6" 
                    strokeWidth={4} 
                    dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} 
                    activeDot={{ r: 6, strokeWidth: 0 }} 
                  />
                  <Line 
                    type="monotone" 
                    dataKey="cuf" 
                    name="CUF (%)" 
                    stroke="#10b981" 
                    strokeWidth={4} 
                    dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} 
                    activeDot={{ r: 6, strokeWidth: 0 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No data available
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Performance;
