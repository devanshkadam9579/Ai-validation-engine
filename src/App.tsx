import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  Upload, 
  FileText, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  Download, 
  ChevronRight, 
  MapPin, 
  Leaf,
  Database,
  BarChart3,
  Loader2,
  Search
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface Batch {
  id: string;
  fpo_name: string;
  upload_date: string;
  total_farmers: number;
  valid_farmers: number;
  total_hectares: number;
  total_co2e: number;
  avg_carbon_score: number;
  status: string;
  error_log: string;
}

interface Farmer {
  id: string;
  farmer_id: string;
  farmer_name: string;
  latitude: number;
  longitude: number;
  farm_area_ha: number;
  carbon_score: number;
  co2e_total: number;
  risk_category: string;
  net_earnings_inr: number;
}

// --- Components ---

const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden", className)}>
    {children}
  </div>
);

const colorMap: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-600",
  blue: "bg-blue-50 text-blue-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
};

const StatCard = ({ title, value, icon: Icon, trend, color = "emerald" }: any) => (
  <Card className="p-6">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
        {trend && (
          <p className={cn("text-xs mt-2 font-medium", trend > 0 ? "text-emerald-600" : "text-rose-600")}>
            {trend > 0 ? "+" : ""}{trend}% from last batch
          </p>
        )}
      </div>
      <div className={cn("p-3 rounded-xl", colorMap[color] || colorMap.emerald)}>
        <Icon size={24} />
      </div>
    </div>
  </Card>
);

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'upload' | 'batches'>('dashboard');
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [batchDetails, setBatchDetails] = useState<{ batch: Batch; farmers: Farmer[] } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [fpoName, setFpoName] = useState('');
  const [uploadStatus, setUploadStatus] = useState<{ success?: boolean; message?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchBatches();
  }, []);

  const fetchBatches = async () => {
    try {
      const res = await fetch('/api/batches');
      const data = await res.json();
      setBatches(data);
    } catch (err) {
      console.error("Failed to fetch batches", err);
    }
  };

  const fetchBatchDetails = async (id: string) => {
    try {
      const res = await fetch(`/api/batches/${id}`);
      const data = await res.json();
      setBatchDetails(data);
      setSelectedBatchId(id);
      setActiveTab('batches');
    } catch (err) {
      console.error("Failed to fetch batch details", err);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !fpoName) return;

    setIsUploading(true);
    setUploadStatus(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const csvData = event.target?.result as string;
      try {
        const res = await fetch('/api/process-csv', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ csvData, fpoName })
        });
        const result = await res.json();
        
        if (res.ok) {
          setUploadStatus({ success: true, message: `Successfully processed ${result.summary.validFarmers} farmers.` });
          fetchBatches();
          setTimeout(() => {
            fetchBatchDetails(result.batchId);
          }, 1500);
        } else {
          setUploadStatus({ success: false, message: result.error || "Upload failed." });
        }
      } catch (err) {
        setUploadStatus({ success: false, message: "Network error during upload." });
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsText(file);
  };

  const COLORS = ['#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col sticky top-0 h-screen">
        <div className="p-6 flex items-center gap-3">
          <div className="bg-emerald-600 p-2 rounded-lg text-white">
            <Leaf size={24} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-emerald-900">CarbonConnect</h1>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          <button 
            onClick={() => { setActiveTab('dashboard'); setSelectedBatchId(null); }}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
              activeTab === 'dashboard' ? "bg-emerald-50 text-emerald-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <LayoutDashboard size={20} />
            Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('upload')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
              activeTab === 'upload' ? "bg-emerald-50 text-emerald-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <Upload size={20} />
            New Assessment
          </button>
          <button 
            onClick={() => setActiveTab('batches')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
              activeTab === 'batches' ? "bg-emerald-50 text-emerald-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <Database size={20} />
            Batch History
          </button>
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="bg-emerald-900 rounded-2xl p-4 text-white">
            <p className="text-xs text-emerald-300 font-medium uppercase tracking-wider mb-1">Carbon Price</p>
            <p className="text-lg font-bold">₹800 <span className="text-xs font-normal text-emerald-400">/ ton CO2e</span></p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="bg-white border-bottom border-slate-200 px-8 py-4 sticky top-0 z-10 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">
            {activeTab === 'dashboard' && "System Overview"}
            {activeTab === 'upload' && "Upload Farmer Data"}
            {activeTab === 'batches' && (selectedBatchId ? "Batch Analysis" : "Batch History")}
          </h2>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search farmers or batches..." 
                className="pl-10 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm focus:ring-2 focus:ring-emerald-500 w-64"
              />
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold">
              JD
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard 
                    title="Total Sequestration" 
                    value={`${batches.reduce((acc, b) => acc + b.total_co2e, 0).toLocaleString()} T`} 
                    icon={TrendingUp} 
                    trend={12}
                  />
                  <StatCard 
                    title="Active Farmers" 
                    value={batches.reduce((acc, b) => acc + b.valid_farmers, 0).toLocaleString()} 
                    icon={LayoutDashboard} 
                    color="blue"
                  />
                  <StatCard 
                    title="Avg. Carbon Score" 
                    value={`${(batches.reduce((acc, b) => acc + b.avg_carbon_score, 0) / (batches.length || 1)).toFixed(1)}/100`} 
                    icon={CheckCircle2} 
                    color="amber"
                  />
                  <StatCard 
                    title="Total Land Area" 
                    value={`${batches.reduce((acc, b) => acc + b.total_hectares, 0).toFixed(0)} Ha`} 
                    icon={MapPin} 
                    color="emerald"
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <Card className="lg:col-span-2 p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <BarChart3 size={20} className="text-emerald-600" />
                        Sequestration Trend
                      </h3>
                    </div>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={batches.slice().reverse()}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="fpo_name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                          <Tooltip 
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          />
                          <Bar dataKey="total_co2e" fill="#10b981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card className="p-6">
                    <h3 className="font-bold text-slate-800 mb-6">Recent Batches</h3>
                    <div className="space-y-4">
                      {batches.slice(0, 5).map(batch => (
                        <div 
                          key={batch.id} 
                          onClick={() => fetchBatchDetails(batch.id)}
                          className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors border border-transparent hover:border-slate-100"
                        >
                          <div className="flex items-center gap-3">
                            <div className="bg-emerald-100 text-emerald-700 p-2 rounded-lg">
                              <FileText size={18} />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-800">{batch.fpo_name}</p>
                              <p className="text-xs text-slate-500">{new Date(batch.upload_date).toLocaleDateString()}</p>
                            </div>
                          </div>
                          <ChevronRight size={16} className="text-slate-400" />
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </motion.div>
            )}

            {activeTab === 'upload' && (
              <motion.div 
                key="upload"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="max-w-2xl mx-auto"
              >
                <Card className="p-8">
                  <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Upload size={32} />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900">Upload FPO Data</h3>
                    <p className="text-slate-500 mt-2">Process farmer-level CSV data for carbon estimation.</p>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">FPO Name</label>
                      <input 
                        type="text" 
                        value={fpoName}
                        onChange={(e) => setFpoName(e.target.value)}
                        placeholder="e.g. Green Valley Farmers Collective"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                      />
                    </div>

                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        "border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all",
                        isUploading ? "bg-slate-50 border-slate-200 pointer-events-none" : "border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/50"
                      )}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileUpload} 
                        accept=".csv" 
                        className="hidden" 
                      />
                      {isUploading ? (
                        <div className="flex flex-col items-center">
                          <Loader2 className="animate-spin text-emerald-600 mb-4" size={40} />
                          <p className="font-bold text-slate-800">Processing Batch...</p>
                          <p className="text-sm text-slate-500 mt-1">Validating rows and fetching satellite metrics</p>
                        </div>
                      ) : (
                        <>
                          <div className="bg-white shadow-sm border border-slate-100 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 text-emerald-600">
                            <FileText size={24} />
                          </div>
                          <p className="font-bold text-slate-800">Click to upload CSV</p>
                          <p className="text-sm text-slate-500 mt-1">or drag and drop file here</p>
                          <div className="mt-6 flex items-center justify-center gap-4 text-xs font-medium text-slate-400">
                            <span className="flex items-center gap-1"><CheckCircle2 size={12} /> Lat/Long Required</span>
                            <span className="flex items-center gap-1"><CheckCircle2 size={12} /> 20-100 Farmers</span>
                          </div>
                        </>
                      )}
                    </div>

                    {uploadStatus && (
                      <div className={cn(
                        "p-4 rounded-xl flex items-start gap-3",
                        uploadStatus.success ? "bg-emerald-50 text-emerald-800 border border-emerald-100" : "bg-rose-50 text-rose-800 border border-rose-100"
                      )}>
                        {uploadStatus.success ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                        <p className="text-sm font-medium">{uploadStatus.message}</p>
                      </div>
                    )}
                  </div>
                </Card>

                <div className="mt-8 bg-amber-50 border border-amber-100 rounded-2xl p-6 flex gap-4">
                  <AlertCircle className="text-amber-600 shrink-0" size={24} />
                  <div>
                    <h4 className="font-bold text-amber-900 text-sm">Validation Notice</h4>
                    <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                      Ensure your CSV includes: <code className="bg-amber-100 px-1 rounded">farmer_id</code>, <code className="bg-amber-100 px-1 rounded">latitude</code>, <code className="bg-amber-100 px-1 rounded">longitude</code>, <code className="bg-amber-100 px-1 rounded">farm_area_acre</code>, and <code className="bg-amber-100 px-1 rounded">baseline_year</code>. Batches with more than 30% invalid rows will be rejected.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'batches' && (
              <motion.div 
                key="batches"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-8"
              >
                {!selectedBatchId ? (
                  <Card>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-100">
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">FPO Name</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Farmers</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Total CO2e</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Avg Score</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {batches.map(batch => (
                            <tr key={batch.id} className="hover:bg-slate-50/50 transition-colors group">
                              <td className="px-6 py-4">
                                <p className="font-bold text-slate-800">{batch.fpo_name}</p>
                                <p className="text-xs text-slate-400">{batch.id}</p>
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-600">
                                {new Date(batch.upload_date).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-sm font-medium text-slate-700">{batch.valid_farmers}</span>
                                <span className="text-xs text-slate-400 ml-1">/ {batch.total_farmers}</span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                  <span className="text-sm font-bold text-slate-800">{batch.total_co2e.toFixed(1)} T</span>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden w-16">
                                    <div 
                                      className="h-full bg-emerald-500" 
                                      style={{ width: `${batch.avg_carbon_score}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-bold text-slate-700">{batch.avg_carbon_score.toFixed(0)}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <button 
                                  onClick={() => fetchBatchDetails(batch.id)}
                                  className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                                >
                                  <ChevronRight size={20} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                ) : (
                  <div className="space-y-8">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button 
                          onClick={() => setSelectedBatchId(null)}
                          className="p-2 hover:bg-slate-200 rounded-lg transition-all"
                        >
                          <ChevronRight size={20} className="rotate-180" />
                        </button>
                        <div>
                          <h3 className="text-2xl font-bold text-slate-900">{batchDetails?.batch.fpo_name}</h3>
                          <p className="text-slate-500 text-sm">Batch ID: {batchDetails?.batch.id} • {new Date(batchDetails?.batch.upload_date || '').toLocaleDateString()}</p>
                        </div>
                      </div>
                      <a 
                        href={`/api/report/${selectedBatchId}`}
                        className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
                      >
                        <Download size={20} />
                        Download PDF Report
                      </a>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                      <StatCard title="Total CO2e" value={`${batchDetails?.batch.total_co2e.toFixed(1)} T`} icon={TrendingUp} />
                      <StatCard title="Total Area" value={`${batchDetails?.batch.total_hectares.toFixed(1)} Ha`} icon={MapPin} color="blue" />
                      <StatCard title="Carbon Score" value={`${batchDetails?.batch.avg_carbon_score.toFixed(1)}/100`} icon={CheckCircle2} color="amber" />
                      <StatCard title="Eligible Credits" value={((batchDetails?.batch.total_co2e || 0) * 0.8).toFixed(0)} icon={Leaf} color="emerald" />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      <Card className="p-6">
                        <h4 className="font-bold text-slate-800 mb-6">Risk Distribution</h4>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={[
                                  { name: 'Strong', value: batchDetails?.farmers.filter(f => f.risk_category === 'Strong Carbon Potential').length },
                                  { name: 'Moderate', value: batchDetails?.farmers.filter(f => f.risk_category === 'Moderate').length },
                                  { name: 'High Risk', value: batchDetails?.farmers.filter(f => f.risk_category === 'High Risk').length },
                                ].filter(d => d.value > 0)}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                              >
                                {COLORS.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                      </Card>

                      <Card className="p-6">
                        <h4 className="font-bold text-slate-800 mb-6">Farmer Potential vs Area</h4>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={batchDetails?.farmers.slice(0, 10)}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                              <XAxis dataKey="farmer_id" axisLine={false} tickLine={false} />
                              <YAxis axisLine={false} tickLine={false} />
                              <Tooltip />
                              <Bar dataKey="carbon_score" fill="#10b981" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </Card>
                    </div>

                    <Card>
                      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                        <h4 className="font-bold text-slate-800">Farmer Breakdown</h4>
                        <div className="text-xs font-medium text-slate-400">Showing {batchDetails?.farmers.length} farmers</div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="bg-slate-50">
                              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Farmer</th>
                              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Area (Ha)</th>
                              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">CO2e (T)</th>
                              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Score</th>
                              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Risk</th>
                              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Net Earnings</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {batchDetails?.farmers.map(farmer => (
                              <tr key={farmer.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-6 py-4">
                                  <p className="font-bold text-slate-800">{farmer.farmer_name}</p>
                                  <p className="text-xs text-slate-400">ID: {farmer.farmer_id}</p>
                                </td>
                                <td className="px-6 py-4 text-sm text-slate-600">{farmer.farm_area_ha.toFixed(2)}</td>
                                <td className="px-6 py-4 text-sm font-bold text-slate-800">{farmer.co2e_total.toFixed(2)}</td>
                                <td className="px-6 py-4">
                                  <span className={cn(
                                    "px-2 py-1 rounded-md text-xs font-bold",
                                    farmer.carbon_score > 70 ? "bg-emerald-100 text-emerald-700" : 
                                    farmer.carbon_score > 40 ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700"
                                  )}>
                                    {farmer.carbon_score.toFixed(0)}
                                  </span>
                                </td>
                                <td className="px-6 py-4">
                                  <span className={cn(
                                    "text-xs font-medium",
                                    farmer.risk_category === 'Strong Carbon Potential' ? "text-emerald-600" : 
                                    farmer.risk_category === 'Moderate' ? "text-amber-600" : "text-rose-600"
                                  )}>
                                    {farmer.risk_category}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-right text-sm font-bold text-emerald-700">
                                  ₹{farmer.net_earnings_inr.toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
