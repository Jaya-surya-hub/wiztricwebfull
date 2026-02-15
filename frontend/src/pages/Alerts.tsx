import React, { useEffect, useState } from 'react';
import http from '../api/http';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Search,
  Filter,
  MoreVertical,
  ArrowRight
} from 'lucide-react';

const Alerts: React.FC = () => {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const res = await http.get('/api/alerts');
      setAlerts(res.data);
    } catch (err) {
      console.error("Failed to fetch alerts", err);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-100';
      case 'warning': return 'text-amber-600 bg-amber-50 border-amber-100';
      case 'info': return 'text-blue-600 bg-blue-50 border-blue-100';
      default: return 'text-slate-600 bg-slate-50 border-slate-100';
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Alerts & Alarms</h1>
          <p className="text-slate-500 mt-2">Monitor and manage real-time plant issues and maintenance notifications.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all">
            <Filter size={16} />
            Filter
          </button>
          <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg shadow-blue-200 transition-all">
            Acknowledge All
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : alerts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="text-emerald-500" size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-1">All Systems Normal</h3>
            <p className="text-slate-500">No active alerts found for your plants.</p>
          </div>
        ) : (
          alerts.map((alert) => (
            <div key={alert.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-6 hover:shadow-md transition-shadow">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${getSeverityColor(alert.severity)}`}>
                <AlertTriangle size={24} />
              </div>
              
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${getSeverityColor(alert.severity)}`}>
                    {alert.severity}
                  </span>
                  <span className="text-slate-400 text-xs flex items-center gap-1">
                    <Clock size={12} />
                    {new Date(alert.timestamp).toLocaleString()}
                  </span>
                </div>
                <h3 className="font-bold text-slate-800">{alert.message}</h3>
                <p className="text-sm text-slate-500">Plant ID: {alert.plant_id}</p>
              </div>

              <div className="flex items-center gap-4">
                <button className="text-sm font-bold text-blue-600 hover:text-blue-700">Acknowledge</button>
                <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50">
                  <MoreVertical size={20} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Alerts;
