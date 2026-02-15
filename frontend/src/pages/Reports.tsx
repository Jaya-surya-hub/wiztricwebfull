import React, { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import http from '../api/http';
import { 
  FileText, 
  Download, 
  Plus, 
  Calendar as CalendarIcon,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle
} from 'lucide-react';

const Reports: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [plants, setPlants] = useState<any[]>([]);
  const [selectedPlantId, setSelectedPlantId] = useState<string>('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchReports();
    fetchPlants();
  }, []);

  const fetchPlants = async () => {
    try {
      const res = await http.get('/api/plants');
      setPlants(res.data);
      if (res.data.length > 0) setSelectedPlantId(res.data[0].id.toString());
    } catch (err: any) {
      toast.error('Failed to fetch plants');
    }
  };

  const fetchReports = async () => {
    try {
      const res = await http.get('/api/reports');
      setReports(res.data);
    } catch (err: any) {
      toast.error('Failed to fetch reports');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (report: any) => {
    const toastId = toast.loading('Preparing download...');
    try {
      const response = await http.get(`/api/reports/${report.id}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const filename = report.file_path.split('/').pop() || `report_${report.id}.csv`;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download started', { id: toastId });
    } catch (err: any) {
      toast.error('Download failed', { id: toastId });
    }
  };

  const generateManualReport = async () => {
    if (!selectedPlantId || !dateRange.start || !dateRange.end) {
      toast.error('Please select a plant and date range');
      return;
    }
    setGenerating(true);
    const toastId = toast.loading('Generating report...');
    try {
      await http.post(`/api/reports/generate?plant_id=${selectedPlantId}&start_date=${dateRange.start}&end_date=${dateRange.end}`);
      toast.success('Report generated successfully', { id: toastId });
      fetchReports();
    } catch (err: any) {
      toast.error('Generation failed', { id: toastId });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="p-8">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Reports & Exports</h1>
          <p className="text-slate-500 mt-2">Manage and download your plant performance reports.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase px-1">Select Plant</span>
            <select 
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 focus:outline-none"
              value={selectedPlantId}
              onChange={(e) => setSelectedPlantId(e.target.value)}
            >
              {plants.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase px-1">Start Date</span>
            <input 
              type="date" 
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 focus:outline-none"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase px-1">End Date</span>
            <input 
              type="date" 
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 focus:outline-none"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
            />
          </div>

          <button 
            onClick={generateManualReport}
            disabled={generating}
            className="mt-5 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-200 transition-all disabled:opacity-50"
          >
            {generating ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Plus size={18} />}
            Generate
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" 
              placeholder="Search reports by name or date..."
            />
          </div>
          <div className="flex gap-2">
            <select className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-600 focus:outline-none">
              <option>All Types</option>
              <option>Weekly</option>
              <option>Manual</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Report Name</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Type</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Date Range</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Generated On</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-slate-400 font-medium">Loading reports...</span>
                    </div>
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center">
                        <FileText className="text-slate-300" size={24} />
                      </div>
                      <span className="text-slate-400 font-medium">No reports generated yet.</span>
                    </div>
                  </td>
                </tr>
              ) : reports.map((report) => (
                <tr key={report.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                        <FileText size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{report.file_path.split('/').pop()}</p>
                        <p className="text-[10px] text-slate-400 font-medium">CSV Format</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                      report.report_type === 'weekly' ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      {report.report_type}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                      <CalendarIcon size={14} className="text-slate-400" />
                      <span>{new Date(report.date_range_start).toLocaleDateString()} - {new Date(report.date_range_end).toLocaleDateString()}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                      <Clock size={14} className="text-slate-400" />
                      <span>{new Date(report.created_at).toLocaleDateString()}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm">
                      <CheckCircle2 size={16} />
                      <span>Ready</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleDownload(report)}
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                      title="Download CSV"
                    >
                      <Download size={20} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;
