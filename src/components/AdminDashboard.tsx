import { useState, useMemo, useEffect } from 'react';
import { generateLogoSVG } from '../utils/logoGenerator';
import { 
  Activity, 
  Cpu, 
  DollarSign, 
  Clock, 
  Users, 
  Ban, 
  ArrowLeft, 
  Search, 
  CheckCircle, 
  XCircle, 
  Terminal,
  TrendingUp,
  Settings,
  ShieldAlert,
  Server,
  BarChart3,
  Trash2,
  Info,
  MessageSquare,
  Plus
} from 'lucide-react';

interface AdminDashboardProps {
  onBackToLanding: () => void;
  onAdminLogout: () => void;
}

// Data Interfaces
interface UserProfile {
  id: string;
  email: string;
  password?: string;
  tier: 'Free' | 'Premium';
  status: 'Active' | 'Suspended';
  quotaUsed: number;
  quotaLimit: number;
  joinedDate: string;
}

interface JobLog {
  id: string;
  userEmail: string;
  businessName: string;
  prompt: string;
  mode: 'local' | 'sd';
  duration: number;
  status: 'success' | 'failed' | 'processing';
  errorDetails?: string;
  timestamp: string;
  logoColor?: string; // used for generating beautiful preview mock thumbnails
}

interface StylePreset {
  id: string;
  name: string;
  promptSuffix: string;
  negativePrompt: string;
}

interface FlaggedPrompt {
  id: string;
  userEmail: string;
  promptText: string;
  flagReason: string;
  timestamp: string;
}

type TabState = 'overview' | 'users' | 'jobs' | 'models' | 'moderation' | 'health' | 'analytics' | 'feedback';

export default function AdminDashboard({ onBackToLanding, onAdminLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabState>('overview');
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month'>('today');
  
  // Feedback Admin State
  const [feedbacks, setFeedbacks] = useState<any[]>([]);

  useEffect(() => {
    if (activeTab === 'feedback') {
      const fbData = localStorage.getItem('buatlogoo_user_feedback');
      if (fbData) {
        try {
          const parsed = JSON.parse(fbData);
          if (Array.isArray(parsed)) {
            // Sort by timestamp descending
            parsed.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
            setFeedbacks(parsed);
          }
        } catch (e) {
          console.error('Failed to parse local user feedbacks:', e);
        }
      }
    }
  }, [activeTab]);
  
  // Tab-specific filters & states
  const [userSearch, setUserSearch] = useState('');
  const [userTierFilter, setUserTierFilter] = useState<'all' | 'free' | 'premium'>('all');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  const [jobSearch, setJobSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState<'all' | 'success' | 'failed' | 'processing'>('all');
  const [selectedFailedJob, setSelectedFailedJob] = useState<JobLog | null>(null);
  const [selectedSuccessJob, setSelectedSuccessJob] = useState<JobLog | null>(null);

  // Model & Styles States (CRUD Support)
  const [activeCheckpoint, setActiveCheckpoint] = useState('flux_1_dev_logo.sft');
  const [activeLora, setActiveLora] = useState('lora_logo_style_v2_latest.safetensors');
  const [stylePresets, setStylePresets] = useState<StylePreset[]>([
    { id: 'style-1', name: 'Flat Minimalist', promptSuffix: 'flat minimalist vectors, clean vector lineart, brand identity logo style', negativePrompt: 'photorealistic, shading, shadows, 3d, complex details, gradients' },
    { id: 'style-2', name: 'Neo-Vintage Emblem', promptSuffix: 'neo-vintage emblem stamp logo, retro circular badge design, corporate symbol', negativePrompt: 'modernist, flat minimal, bright colorful gradients, digital rendering' },
    { id: 'style-3', name: 'Gradient Corporate', promptSuffix: 'sleek gradient business corporate logo emblem, tech company style, clean geometric paths', negativePrompt: 'sketchy, handwriting, text outline, complex patterns' },
    { id: 'style-4', name: 'Geometric Lineart', promptSuffix: 'geometric structural lineart icon logo, outline drawing vector, symmetrical symbol', negativePrompt: 'solid fills, dark heavy gradients, messy sketch, shadow rendering' }
  ]);
  
  // Style Presets Add Form States
  const [newStyleName, setNewStyleName] = useState('');
  const [newStyleSuffix, setNewStyleSuffix] = useState('');
  const [newStyleNegative, setNewStyleNegative] = useState('');
  const [showAddStyleForm, setShowAddStyleForm] = useState(false);

  // Moderation States
  const [blocklistKeywords, setBlocklistKeywords] = useState<string[]>(['nike', 'apple', 'adidas', 'nudity', 'gore', 'hacker', 'jailbreak']);
  const [newKeywordInput, setNewKeywordInput] = useState('');
  const [flaggedPrompts, setFlaggedPrompts] = useState<FlaggedPrompt[]>([]);

  // System Health States
  const [storageUsage, setStorageUsage] = useState(128.4); // in GB
  const [isCleaningStorage, setIsCleaningStorage] = useState(false);
  const [isPingTarget] = useState<'comfyui' | 'runpod' | null>(null);
  
  // Simulated live RunPod active GPU scale settings
  const [gpuType, setGpuType] = useState<'rtx4090' | 'a100'>('rtx4090');
  const [gpuCount, setGpuCount] = useState(3);

  // 1. Initial State Data
  const [users, setUsers] = useState<UserProfile[]>(() => {
    const localData = localStorage.getItem('buatlogoo_native_accounts');
    const currentUserEmail = localStorage.getItem('buatlogoo_user_email') || '';
    if (localData) {
      try {
        const parsed = JSON.parse(localData);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((u: any) => 
            u.email && 
            u.email.toLowerCase() === currentUserEmail.toLowerCase() &&
            u.id && 
            u.id.length >= 10
          );
          if (filtered.length !== parsed.length) {
            localStorage.setItem('buatlogoo_native_accounts', JSON.stringify(filtered));
          }
          return filtered;
        }
      } catch (e) {
        console.error('Failed to parse local user accounts:', e);
      }
    }
    if (currentUserEmail) {
      const activeUser: UserProfile[] = [{
        id: `usr-${Date.now()}`,
        email: currentUserEmail,
        tier: 'Free',
        status: 'Active',
        quotaUsed: 0,
        quotaLimit: 10,
        joinedDate: new Date().toISOString().split('T')[0]
      }];
      localStorage.setItem('buatlogoo_native_accounts', JSON.stringify(activeUser));
      return activeUser;
    }
    const defaultUsers: UserProfile[] = [];
    localStorage.setItem('buatlogoo_native_accounts', JSON.stringify(defaultUsers));
    return defaultUsers;
  });

  useEffect(() => {
    localStorage.setItem('buatlogoo_native_accounts', JSON.stringify(users));
  }, [users]);

  const [jobLogs, setJobLogs] = useState<JobLog[]>([]);

  // 2. User Interactions Handlers
  const handleToggleSuspend = (userId: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const newStatus = u.status === 'Active' ? 'Suspended' : 'Active';
        if (selectedUser?.id === userId) {
          setSelectedUser({ ...u, status: newStatus });
        }
        return { ...u, status: newStatus };
      }
      return u;
    }));
  };

  const handleAdjustQuota = (userId: string, amount: number) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const newLimit = Math.max(0, u.quotaLimit + amount);
        if (selectedUser?.id === userId) {
          setSelectedUser({ ...u, quotaLimit: newLimit });
        }
        return { ...u, quotaLimit: newLimit };
      }
      return u;
    }));
  };

  const handleToggleTier = (userId: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const newTier = u.tier === 'Free' ? 'Premium' : 'Free';
        const newQuota = newTier === 'Premium' ? 50 : 10;
        if (selectedUser?.id === userId) {
          setSelectedUser({ ...u, tier: newTier, quotaLimit: newQuota });
        }
        return { ...u, tier: newTier, quotaLimit: newQuota };
      }
      return u;
    }));
  };

  // 3. Preset Styles CRUD Handlers
  const handleAddStyle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStyleName || !newStyleSuffix) return;
    const newStyle: StylePreset = {
      id: `style-${Date.now()}`,
      name: newStyleName,
      promptSuffix: newStyleSuffix,
      negativePrompt: newStyleNegative || 'unrealistic, blurry, low resolution, bad geometry'
    };
    setStylePresets(prev => [...prev, newStyle]);
    setNewStyleName('');
    setNewStyleSuffix('');
    setNewStyleNegative('');
    setShowAddStyleForm(false);
  };

  const handleDeleteStyle = (styleId: string) => {
    setStylePresets(prev => prev.filter(s => s.id !== styleId));
  };

  // 4. Blocklist Word Handlers
  const handleAddKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeywordInput.trim()) return;
    const cleanWord = newKeywordInput.trim().toLowerCase();
    if (!blocklistKeywords.includes(cleanWord)) {
      setBlocklistKeywords(prev => [...prev, cleanWord]);
    }
    setNewKeywordInput('');
  };

  const handleRemoveKeyword = (word: string) => {
    setBlocklistKeywords(prev => prev.filter(k => k !== word));
  };

  const handleModerationDecision = (flagId: string, action: 'approve' | 'delete') => {
    if (action === 'delete') {
      // Find prompt and remove related job logs too (simulation)
      const flagItem = flaggedPrompts.find(f => f.id === flagId);
      if (flagItem) {
        setJobLogs(prev => prev.filter(j => j.userEmail !== flagItem.userEmail || !j.prompt.includes(flagItem.promptText.substring(0, 10))));
      }
    }
    setFlaggedPrompts(prev => prev.filter(f => f.id !== flagId));
  };

  // 5. System Health Trigger Cleanups
  const handleCleanupStorage = () => {
    setIsCleaningStorage(true);
    setTimeout(() => {
      setStorageUsage(12.2); // cleans cache down to base size
      setIsCleaningStorage(false);
    }, 2000);
  };

  // 6. Analytics Computations
  const stats = useMemo(() => {
    const total = jobLogs.length;
    const success = jobLogs.filter(j => j.status === 'success').length;
    const failed = jobLogs.filter(j => j.status === 'failed').length;
    const successRate = total > 0 ? (success / (success + failed)) * 100 : 0;
    
    // Average processing time calculation
    const avgTime = total > 0 
      ? (jobLogs.reduce((acc, curr) => acc + curr.duration, 0) / total).toFixed(1)
      : '0.0';

    // Calculate GPU costs
    const ratePerHour = gpuType === 'rtx4090' ? 0.44 : 1.89;
    const hourlyCost = ratePerHour * gpuCount;
    const dailyCost = hourlyCost * 24;
    const monthlyCost = dailyCost * 30;

    return {
      total,
      success,
      failed,
      successRate: successRate.toFixed(1),
      avgTime,
      hourlyCost: hourlyCost.toFixed(2),
      dailyCost: dailyCost.toFixed(2),
      monthlyCost: monthlyCost.toFixed(2),
      activeJobsInQueue: jobLogs.filter(j => j.status === 'processing').length
    };
  }, [jobLogs, gpuType, gpuCount]);

  // Traffic Trend Graphs coordinates mapping
  const trafficGraphData = useMemo(() => {
    if (timeRange === 'today') {
      return {
        points: "0,80 40,65 80,45 120,70 160,20 200,35 240,15 280,30 320,5",
        labels: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00']
      };
    } else if (timeRange === 'week') {
      return {
        points: "0,70 50,55 100,75 150,30 200,45 250,15 320,10",
        labels: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
      };
    } else {
      return {
        points: "0,75 80,60 160,35 240,40 320,10",
        labels: ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4']
      };
    }
  }, [timeRange]);

  // Filters for User and Job directories
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchesSearch = u.email.toLowerCase().includes(userSearch.toLowerCase());
      const matchesTier = 
        userTierFilter === 'all' || 
        (userTierFilter === 'free' && u.tier === 'Free') || 
        (userTierFilter === 'premium' && u.tier === 'Premium');
      return matchesSearch && matchesTier;
    });
  }, [users, userSearch, userTierFilter]);

  const filteredJobs = useMemo(() => {
    return jobLogs.filter(j => {
      const matchesSearch = 
        j.userEmail.toLowerCase().includes(jobSearch.toLowerCase()) || 
        j.businessName.toLowerCase().includes(jobSearch.toLowerCase()) ||
        j.prompt.toLowerCase().includes(jobSearch.toLowerCase());
      const matchesStatus = 
        jobStatusFilter === 'all' || 
        j.status === jobStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [jobLogs, jobSearch, jobStatusFilter]);

  const selectedUserHistory = useMemo(() => {
    if (!selectedUser) return [];
    return jobLogs.filter(j => j.userEmail === selectedUser.email);
  }, [selectedUser, jobLogs]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans relative overflow-hidden flex flex-col justify-between">
      {/* Background neon ambient blur */}
      <div className="absolute top-[-200px] left-1/3 w-[600px] h-[600px] rounded-full bg-blue-500/5 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-200px] right-1/4 w-[500px] h-[500px] rounded-full bg-violet-600/5 blur-[150px] pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-6xl mx-auto px-6 py-8 flex-grow flex flex-col gap-6">
        
        {/* Navigation Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-zinc-900 pb-5">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToLanding}
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-900 text-zinc-400 text-[10px] font-extrabold uppercase tracking-widest border border-zinc-800">
                <Terminal className="w-3 h-3 text-blue-500" /> Panel Kontrol Sistem
              </span>
              <h2 className="text-xl font-display font-extrabold text-white mt-1">Dashboard Admin buatlogoo</h2>
            </div>
          </div>
 
          {/* Navigation tabs switcher (7 tabs) */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap p-1 rounded-xl bg-zinc-900 border border-zinc-800/80 gap-1">
              {[
                { id: 'overview' as const, label: 'Ikhtisar & GPU', icon: Cpu },
                { id: 'users' as const, label: 'Pengguna', icon: Users },
                { id: 'jobs' as const, label: 'Log Pekerjaan', icon: Terminal },
                { id: 'models' as const, label: 'Model & Preset', icon: Settings },
                { id: 'moderation' as const, label: 'Moderasi', icon: ShieldAlert },
                { id: 'health' as const, label: 'Kesehatan', icon: Server },
                { id: 'analytics' as const, label: 'Analitik', icon: BarChart3 },
                { id: 'feedback' as const, label: 'Feedback', icon: MessageSquare }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1.5 px-3 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === tab.id
                      ? 'bg-zinc-800 text-white shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
            <button
              onClick={onAdminLogout}
              className="py-1.5 px-3 rounded-lg border border-red-950 bg-red-950/20 text-red-400 hover:bg-red-900 hover:text-white transition-all text-[11px] font-bold active:scale-[0.98]"
            >
              Keluar Admin
            </button>
          </div>
        </div>
 
        {/* 1. OVERVIEW & GPU TELEMETRY TAB */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Top metrics summary cards */}
            <div className="md:col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-zinc-900/60 border border-zinc-900 rounded-2xl p-4 flex items-center justify-between shadow-md">
                <div className="space-y-1">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Total Generasi</span>
                  <div className="text-xl font-extrabold font-display text-white">{stats.total} <span className="text-[11px] text-zinc-500 font-medium">job</span></div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center text-blue-400">
                  <Activity className="w-5 h-5" />
                </div>
              </div>
 
              <div className="bg-zinc-900/60 border border-zinc-900 rounded-2xl p-4 flex items-center justify-between shadow-md">
                <div className="space-y-1">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Tingkat Keberhasilan</span>
                  <div className="text-xl font-extrabold font-display text-emerald-400">{stats.successRate}%</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center text-emerald-400">
                  <CheckCircle className="w-5 h-5" />
                </div>
              </div>
 
              <div className="bg-zinc-900/60 border border-zinc-900 rounded-2xl p-4 flex items-center justify-between shadow-md">
                <div className="space-y-1">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Rata-rata Waktu</span>
                  <div className="text-xl font-extrabold font-display text-amber-400">{stats.avgTime}s</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center text-amber-400">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
 
              <div className="bg-zinc-900/60 border border-zinc-900 rounded-2xl p-4 flex items-center justify-between shadow-md">
                <div className="space-y-1">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Biaya GPU RunPod</span>
                  <div className="text-xl font-extrabold font-display text-indigo-400">${stats.dailyCost}<span className="text-[10px] text-zinc-500 font-medium">/hari</span></div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center text-indigo-400">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Left Column: Generation Traffic graph */}
            <div className="md:col-span-8 bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-blue-500" /> Tren Log Aktivitas
                  </h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Grafik volume pengerjaan pembuatan logo</p>
                </div>
                <div className="flex p-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[10px] font-bold">
                  {(['today', 'week', 'month'] as const).map(opt => (
                    <button
                      key={opt}
                      onClick={() => setTimeRange(opt)}
                      className={`px-3 py-1 rounded-md capitalize transition-all ${
                        timeRange === opt
                          ? 'bg-zinc-800 text-white'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {opt === 'today' ? 'Hari ini' : opt === 'week' ? 'Minggu' : 'Bulan'}
                    </button>
                  ))}
                </div>
              </div>

              {/* SVG Area Graph Chart */}
              <div className="w-full h-48 bg-zinc-950/60 rounded-2xl border border-zinc-900/50 p-4 flex flex-col justify-between relative overflow-hidden">
                <svg className="w-full h-[120px] text-blue-500/20" viewBox="0 0 320 100" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <path
                    d={`M ${trafficGraphData.points} L 320,100 L 0,100 Z`}
                    fill="url(#chartGradient)"
                  />
                  <path
                    d={`M ${trafficGraphData.points}`}
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col justify-between p-4 pointer-events-none opacity-10">
                  <div className="border-b border-white w-full" />
                  <div className="border-b border-white w-full" />
                  <div className="border-b border-white w-full" />
                </div>
                <div className="flex justify-between text-[9px] text-zinc-500 font-semibold uppercase tracking-wider px-2 pt-2 border-t border-zinc-900">
                  {trafficGraphData.labels.map((l, i) => (
                    <span key={i}>{l}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: GPU Telemetry & Cost Scaler */}
            <div className="md:col-span-4 flex flex-col gap-6">
              <div className="bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-violet-500" /> Telemetri GPU & Antrean
                  </h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Metrik performa ComfyUI Worker</p>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center bg-zinc-950/40 border border-zinc-900 rounded-xl p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                      <span className="font-semibold text-zinc-300">Pekerjaan di Antrean</span>
                    </div>
                    <span className="font-bold text-white font-mono bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                      {stats.activeJobsInQueue} aktif
                    </span>
                  </div>
                  <div className="space-y-1.5 bg-zinc-950/40 border border-zinc-900 rounded-xl p-3">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Ringkasan Kegagalan (Failed)</span>
                    <div className="space-y-1 pt-1.5 text-[10px]">
                      <div className="flex justify-between text-zinc-400">
                        <span>1. RunPod Timeout</span>
                        <span className="text-red-500 font-bold">1 kali</span>
                      </div>
                      <div className="flex justify-between text-zinc-400">
                        <span>2. CUDA Out of Memory (OOM)</span>
                        <span className="text-red-500 font-bold">1 kali</span>
                      </div>
                      <div className="flex justify-between text-zinc-400">
                        <span>3. Model Load Error 500</span>
                        <span className="text-red-500 font-bold">1 kali</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
 
              <div className="bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-500" /> Biaya GPU RunPod
                  </h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Kalkulasi biaya GPU per jam & bulan</p>
                </div>
                <div className="space-y-3.5 text-xs">
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Tipe Instansi GPU</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setGpuType('rtx4090')}
                        className={`py-1.5 px-3 rounded-xl border text-[11px] font-semibold text-center transition-all ${
                          gpuType === 'rtx4090'
                            ? 'bg-zinc-800 border-zinc-700 text-white'
                            : 'bg-zinc-950 border-zinc-900 text-zinc-500'
                        }`}
                      >
                        RTX 4090 ($0.44/j)
                      </button>
                      <button
                        onClick={() => setGpuType('a100')}
                        className={`py-1.5 px-3 rounded-xl border text-[11px] font-semibold text-center transition-all ${
                          gpuType === 'a100'
                            ? 'bg-zinc-800 border-zinc-700 text-white'
                            : 'bg-zinc-950 border-zinc-900 text-zinc-500'
                        }`}
                      >
                        A100 SXM ($1.89/j)
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                      <span>Jumlah Worker Aktif</span>
                      <span className="text-white font-mono">{gpuCount} Pods</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="1"
                        max="8"
                        value={gpuCount}
                        onChange={(e) => setGpuCount(parseInt(e.target.value))}
                        className="flex-grow accent-blue-500 h-1.5 bg-zinc-950 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="bg-zinc-950/40 border border-zinc-900 rounded-xl p-3 space-y-1">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-zinc-500">Estimasi / jam</span>
                      <span className="font-mono text-zinc-300">${stats.hourlyCost}</span>
                    </div>
                    <div className="flex justify-between text-[10px]">
                      <span className="text-zinc-500">Estimasi / bulan</span>
                      <span className="font-mono text-zinc-300">${stats.monthlyCost}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. USER MANAGEMENT TAB */}
        {activeTab === 'users' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="relative flex-grow max-w-sm">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Cari pengguna berdasarkan email..."
                    className="w-full pl-9 pr-4 py-2 bg-zinc-950 border border-zinc-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-xs text-zinc-300 placeholder:text-zinc-600 transition-all"
                  />
                </div>
                <div className="flex p-0.5 rounded-lg bg-zinc-950 border border-zinc-900 text-[10px] font-bold max-w-xs self-start sm:self-center">
                  {(['all', 'free', 'premium'] as const).map(opt => (
                    <button
                      key={opt}
                      onClick={() => setUserTierFilter(opt)}
                      className={`px-3 py-1 rounded-md capitalize transition-all ${
                        userTierFilter === opt
                          ? 'bg-zinc-800 text-white'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {opt === 'all' ? 'Semua' : opt === 'free' ? 'Gratis' : 'Premium'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-900 text-zinc-500 font-bold">
                      <th className="pb-3 pt-2">Pengguna</th>
                      <th className="pb-3 pt-2">Paket</th>
                      <th className="pb-3 pt-2">Kuota Hari Ini</th>
                      <th className="pb-3 pt-2">Status</th>
                      <th className="pb-3 pt-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900/60">
                    {filteredUsers.map((user) => (
                      <tr 
                         key={user.id} 
                         className={`hover:bg-zinc-900/20 transition-colors cursor-pointer ${selectedUser?.id === user.id ? 'bg-zinc-900/40' : ''}`}
                         onClick={() => setSelectedUser(user)}
                      >
                        <td className="py-3 flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-zinc-800 text-zinc-300 flex items-center justify-center font-bold text-[9px] uppercase border border-zinc-700">
                            {user.email.substring(0, 2)}
                          </div>
                          <div>
                            <span className="font-semibold text-zinc-200 block max-w-[120px] sm:max-w-none truncate">{user.email}</span>
                            <span className="text-[9px] text-zinc-500">Bergabung {user.joinedDate}</span>
                          </div>
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            user.tier === 'Premium' 
                              ? 'bg-blue-950/60 border border-blue-900 text-blue-400' 
                              : 'bg-zinc-800 border border-zinc-700 text-zinc-400'
                          }`}>
                            {user.tier === 'Free' ? 'Gratis' : 'Premium'}
                          </span>
                        </td>
                        <td className="py-3 font-mono text-zinc-300">
                          {user.quotaUsed} / {user.quotaLimit}
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            user.status === 'Active' 
                              ? 'bg-emerald-950/60 border border-emerald-900 text-emerald-400' 
                              : 'bg-red-950/60 border border-red-900 text-red-400'
                          }`}>
                            {user.status === 'Active' ? 'Aktif' : 'Diblokir'}
                          </span>
                        </td>
                        <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => handleToggleSuspend(user.id)}
                              className={`p-1.5 rounded-lg border transition-colors ${
                                user.status === 'Active'
                                  ? 'border-zinc-800 hover:border-red-900 hover:bg-red-950/30 text-zinc-500 hover:text-red-400'
                                  : 'border-zinc-800 hover:border-emerald-900 hover:bg-emerald-950/30 text-zinc-500 hover:text-emerald-400'
                              }`}
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setSelectedUser(user)}
                              className="px-2 py-1 rounded-lg border border-zinc-800 hover:border-zinc-700 text-[10px] text-zinc-400 hover:text-white transition-colors"
                            >
                              Detail
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-6">
              {selectedUser ? (
                <div className="bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-5 text-left">
                  <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Detail Profil</h3>
                    <button onClick={() => setSelectedUser(null)} className="text-zinc-500 hover:text-zinc-300 text-sm font-semibold">Tutup</button>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-zinc-800 text-white flex items-center justify-center font-display font-extrabold text-xs uppercase border border-zinc-700">
                        {selectedUser.email.substring(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <span className="font-semibold text-zinc-200 block truncate text-xs">{selectedUser.email}</span>
                        <span className="text-[9px] text-zinc-500">Paket: {selectedUser.tier === 'Free' ? 'Gratis' : 'Premium'} ({selectedUser.status === 'Active' ? 'Aktif' : 'Diblokir'})</span>
                      </div>
                    </div>

                    <div className="bg-zinc-950/50 border border-zinc-900 rounded-2xl p-4 space-y-3.5">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Kontrol Akun</span>
                      <div className="space-y-1.5">
                        <span className="text-[10px] text-zinc-400 block font-medium">Batas Kuota Harian:</span>
                        <div className="flex items-center justify-between gap-2">
                          <button onClick={() => handleAdjustQuota(selectedUser.id, -5)} className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-[10px] text-zinc-400">-5</button>
                          <span className="font-bold text-white font-mono text-xs">{selectedUser.quotaLimit}</span>
                          <button onClick={() => handleAdjustQuota(selectedUser.id, 5)} className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-[10px] text-zinc-400">+5</button>
                        </div>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-zinc-900/60 text-[10px]">
                        <span className="text-zinc-400 font-medium">Ubah Paket Lisensi:</span>
                        <button onClick={() => handleToggleTier(selectedUser.id)} className="px-2.5 py-1 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold">Ubah ke {selectedUser.tier === 'Free' ? 'Premium' : 'Gratis'}</button>
                      </div>
                      <button onClick={() => handleToggleSuspend(selectedUser.id)} className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${selectedUser.status === 'Active' ? 'bg-red-950/20 hover:bg-red-950/40 border-red-900/60 hover:border-red-900 text-red-400' : 'bg-emerald-950/20 hover:bg-emerald-950/40 border-emerald-900/60 hover:border-emerald-900 text-emerald-400'}`}>
                        <Ban className="w-3.5 h-3.5" />
                        <span>{selectedUser.status === 'Active' ? 'Blokir Akun' : 'Aktifkan Kembali'}</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Log Generasi Pengguna</span>
                      <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-1">
                        {selectedUserHistory.map((job) => (
                          <div key={job.id} className="bg-zinc-950/50 border border-zinc-900 rounded-xl p-2.5 text-[10px] space-y-1">
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-zinc-300">Logo: {job.businessName}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${job.status === 'success' ? 'bg-emerald-950 text-emerald-400' : 'bg-red-950 text-red-400'}`}>{job.status === 'success' ? 'sukses' : job.status === 'failed' ? 'gagal' : 'diproses'}</span>
                            </div>
                            <p className="text-[9px] text-zinc-500 truncate">{job.prompt}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-zinc-900/20 border border-zinc-900 border-dashed rounded-3xl p-8 text-center flex flex-col items-center justify-center min-h-[300px] text-zinc-500">
                  <Users className="w-8 h-8 text-zinc-600 mb-2" />
                  <p className="text-xs font-semibold">Pilih Pengguna</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. JOB / GENERATION LOG TAB [NEW] */}
        {activeTab === 'jobs' && (
          <div className="bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-blue-500" /> Riwayat Job Generasi
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">Seluruh log pengerjaan sistem dan ComfyUI worker</p>
              </div>

              {/* Status and Search filters */}
              <div className="flex flex-wrap gap-2">
                <div className="relative max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
                  <input
                    type="text"
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    placeholder="Cari job/tugas..."
                    className="pl-8 pr-3 py-1.5 bg-zinc-950 border border-zinc-900 rounded-lg focus:outline-none text-xs text-zinc-300"
                  />
                </div>
                <div className="flex p-0.5 rounded-lg bg-zinc-950 border border-zinc-900 text-[10px] font-bold">
                  {(['all', 'success', 'failed', 'processing'] as const).map(opt => (
                    <button
                      key={opt}
                      onClick={() => setJobStatusFilter(opt)}
                      className={`px-3 py-1 rounded-md capitalize transition-all ${
                        jobStatusFilter === opt
                          ? 'bg-zinc-800 text-white'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {opt === 'all' ? 'Semua' : opt === 'success' ? 'Sukses' : opt === 'failed' ? 'Gagal' : 'Diproses'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Jobs table list */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-900 text-zinc-500 font-bold">
                    <th className="pb-3 pt-2">ID Job</th>
                    <th className="pb-3 pt-2">Pengguna</th>
                    <th className="pb-3 pt-2">Pratinjau</th>
                    <th className="pb-3 pt-2">Prompt</th>
                    <th className="pb-3 pt-2">Mode</th>
                    <th className="pb-3 pt-2">Durasi</th>
                    <th className="pb-3 pt-2">Status</th>
                    <th className="pb-3 pt-2 text-right">Eror</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900/60 text-zinc-300">
                  {filteredJobs.map(job => (
                    <tr 
                      key={job.id} 
                      className="hover:bg-zinc-900/20 transition-colors cursor-pointer"
                      onClick={() => {
                        if (job.status === 'success') {
                          setSelectedSuccessJob(job);
                        } else if (job.status === 'failed') {
                          setSelectedFailedJob(job);
                        }
                      }}
                    >
                      <td className="py-3 font-mono text-zinc-400">{job.id}</td>
                      <td className="py-3 truncate max-w-[120px]" title={job.userEmail}>{job.userEmail}</td>
                      <td className="py-3">
                        {job.status === 'success' && job.logoColor ? (
                          /* Visual mockup thumbnail representation */
                          <div className="w-8 h-8 rounded-lg border border-zinc-800 bg-zinc-950 flex items-center justify-center p-1.5 shadow-sm">
                            <svg className="w-full h-full" viewBox="0 0 24 24" fill="none" stroke={job.logoColor} strokeWidth="2.5">
                              <circle cx="12" cy="12" r="8" />
                              <path d="M12 8v8" />
                              <path d="M8 12h8" />
                            </svg>
                          </div>
                        ) : job.status === 'processing' ? (
                          <div className="w-8 h-8 rounded-lg border border-zinc-800 bg-zinc-950 flex items-center justify-center">
                            <div className="w-3.5 h-3.5 rounded-full border-2 border-zinc-700 border-t-blue-500 animate-spin" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-lg border border-zinc-800 bg-zinc-950/60 flex items-center justify-center text-red-500/40">
                            <XCircle className="w-4 h-4" />
                          </div>
                        )}
                      </td>
                      <td className="py-3 max-w-[200px] truncate" title={job.prompt}>{job.prompt}</td>
                      <td className="py-3">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${job.mode === 'sd' ? 'bg-indigo-950 text-indigo-400 border border-indigo-900' : 'bg-zinc-800 text-zinc-400'}`}>
                          {job.mode === 'sd' ? 'SD XL' : 'potrace'}
                        </span>
                      </td>
                      <td className="py-3 font-mono">{job.duration}s</td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          job.status === 'success' ? 'bg-emerald-950/60 border border-emerald-900 text-emerald-400' : 
                          job.status === 'failed' ? 'bg-red-950/60 border border-red-900 text-red-400' : 
                          'bg-amber-950/60 border border-amber-900 text-amber-400'
                        }`}>
                          {job.status === 'success' ? 'Sukses' : job.status === 'failed' ? 'Gagal' : 'Diproses'}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {job.status === 'failed' ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedFailedJob(job);
                            }}
                            className="px-2 py-1 rounded bg-red-950/30 border border-red-900/60 hover:bg-red-950/50 text-red-400 text-[9px] font-bold transition-colors"
                          >
                            Traceback
                          </button>
                        ) : (
                          <span className="text-zinc-600 font-mono">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Traceback Terminal Overlay Modal */}
            {selectedFailedJob && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-md">
                <div className="w-full max-w-2xl bg-zinc-900 rounded-3xl border border-zinc-800 shadow-2xl p-6 flex flex-col gap-4 text-left">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-red-500" /> Pelacakan Eror (Traceback): Job {selectedFailedJob.id}
                    </h4>
                    <button onClick={() => setSelectedFailedJob(null)} className="text-zinc-400 hover:text-white">&times;</button>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-zinc-500 block">User: {selectedFailedJob.userEmail}</span>
                    <span className="text-[10px] text-zinc-500 block">Prompt: "{selectedFailedJob.prompt}"</span>
                  </div>
                  
                  {/* Mock Terminal trace code */}
                  <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-4 font-mono text-[10px] text-red-400 overflow-x-auto space-y-2 h-64 shadow-inner">
                    <p className="text-zinc-500">[2026-07-05 13:35:10] starting worker comfyui_node_instance_3...</p>
                    <p className="text-zinc-500">[2026-07-05 13:35:11] loading model checkpont: flux_1_dev_logo.sft</p>
                    <p className="text-zinc-500">[2026-07-05 13:35:14] executing KSampler graph nodes...</p>
                    <p className="text-red-500">
                      [comfyui_api] [ERROR] Node 'KSampler' (id: 3): {selectedFailedJob.errorDetails}
                    </p>
                    <p className="text-red-600 font-bold">
                      Traceback (most recent call last):
                        File "/comfyui/execution.py", line 151, in recursive_execute
                          output_data, output_ui = get_output_data(obj, input_data_all)
                        File "/comfyui/execution.py", line 81, in get_output_data
                          return_values = map_node_over_list(obj, input_data_all, obj.FUNCTION)
                      RuntimeError: CUDA out of memory. Tried to allocate 2.45 GiB (GPU 0; 23.68 GiB total capacity; 21.05 GiB already allocated).
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedFailedJob(null)}
                    className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs transition-colors text-center"
                  >
                    Tutup Debugger
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. MODEL & WORKFLOW MANAGEMENT TAB [NEW] */}
        {activeTab === 'models' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Left side: LoRA/Checkpoint Switcher */}
            <div className="md:col-span-5 bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-5 text-left">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Settings className="w-4 h-4 text-blue-500" /> Konfigurasi Workflow
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">Pengaturan checkpoint & A/B testing LoRA</p>
              </div>

              <div className="space-y-4 text-xs">
                {/* Checkpoint selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-400 block">Model Checkpoint Aktif</label>
                  <select
                    value={activeCheckpoint}
                    onChange={(e) => setActiveCheckpoint(e.target.value)}
                    className="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-900 rounded-xl focus:outline-none focus:border-blue-600 text-xs text-zinc-300 cursor-pointer"
                  >
                    <option value="flux_1_dev_logo.sft">Flux.1 Dev Logo (Premium)</option>
                    <option value="sd_xl_base_1.0.safetensors">Stable Diffusion XL Base 1.0</option>
                    <option value="playground_v2.5_aesthetic.safetensors">Playground v2.5 Aesthetic</option>
                  </select>
                </div>

                {/* LoRA hot swappers (no redeploy needed) */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 block">Hot-Swapping Versi LoRA (Uji A/B)</label>
                  <div className="bg-zinc-950/60 border border-zinc-900 rounded-2xl p-3.5 space-y-2">
                    {[
                      { id: 'lora_logo_style_v2_latest.safetensors', name: 'LoRA Logo Style v2.0 (Terbaru)', weight: '0.85', note: 'Garis lebih presisi & modern' },
                      { id: 'lora_logo_style_v1.5_legacy.safetensors', name: 'LoRA Logo Style v1.5 (Legacy)', weight: '0.70', note: 'Gaya flat klasik' },
                      { id: 'lora_minimalist_badge_v1.0.safetensors', name: 'LoRA Minimalist Badge v1.0', weight: '0.90', note: 'Fokus pada bentuk tameng/emblem' }
                    ].map(lora => (
                      <label 
                        key={lora.id} 
                        className={`flex items-start gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                          activeLora === lora.id 
                            ? 'bg-zinc-900 border-zinc-800' 
                            : 'bg-transparent border-transparent hover:bg-zinc-900/40'
                        }`}
                      >
                        <input
                          type="radio"
                          name="loraSelection"
                          value={lora.id}
                          checked={activeLora === lora.id}
                          onChange={() => setActiveLora(lora.id)}
                          className="mt-1 accent-blue-500"
                        />
                        <div className="space-y-0.5">
                          <span className="font-bold text-zinc-200 block text-[11px]">{lora.name}</span>
                          <span className="text-[9px] text-zinc-500 block">Bobot: {lora.weight} • {lora.note}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right side: Preset styles CRUD Manager */}
            <div className="md:col-span-7 bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4 text-left">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-emerald-500" /> Preset Style Logo
                  </h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Daftar preset instruksi visual logo</p>
                </div>
                <button
                  onClick={() => setShowAddStyleForm(!showAddStyleForm)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-zinc-300 hover:text-white transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" /> Tambah Gaya
                </button>
              </div>

              {/* Add Style Form Drawer */}
              {showAddStyleForm && (
                <form onSubmit={handleAddStyle} className="bg-zinc-950 border border-zinc-900 rounded-2xl p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Nama Gaya</label>
                      <input
                        type="text"
                        required
                        value={newStyleName}
                        onChange={(e) => setNewStyleName(e.target.value)}
                        placeholder="Contoh: Flat Minimalist"
                        className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl focus:outline-none text-xs text-zinc-300"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Prompt Suffix</label>
                      <input
                        type="text"
                        required
                        value={newStyleSuffix}
                        onChange={(e) => setNewStyleSuffix(e.target.value)}
                        placeholder="Contoh: flat minimalist vectors, ..."
                        className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl focus:outline-none text-xs text-zinc-300"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Negative Prompt</label>
                    <input
                      type="text"
                      value={newStyleNegative}
                      onChange={(e) => setNewStyleNegative(e.target.value)}
                      placeholder="Contoh: photorealistic, shading, ..."
                      className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl focus:outline-none text-xs text-zinc-300"
                    />
                  </div>
                  <div className="flex gap-2 justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddStyleForm(false)}
                      className="px-3 py-1.5 rounded-lg hover:bg-zinc-900 text-[10px] text-zinc-400"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px]"
                    >
                      Simpan Preset
                    </button>
                  </div>
                </form>
              )}

              {/* Style Presets Table */}
              <div className="overflow-y-auto max-h-[300px] pr-1 space-y-2">
                {stylePresets.map(style => (
                  <div 
                    key={style.id}
                    className="bg-zinc-950/60 border border-zinc-900 rounded-2xl p-3 flex justify-between items-center text-xs gap-4 hover:border-zinc-800 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <span className="font-bold text-zinc-200 block text-xs">{style.name}</span>
                      <p className="text-[10px] text-zinc-400 truncate" title={style.promptSuffix}>Suffix: {style.promptSuffix}</p>
                      <p className="text-[9px] text-zinc-600 truncate" title={style.negativePrompt}>Negative: {style.negativePrompt}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteStyle(style.id)}
                      className="p-1.5 rounded-lg border border-zinc-900 hover:border-red-900 hover:bg-red-950/30 text-zinc-600 hover:text-red-400 transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* 5. CONTENT MODERATION TAB [NEW] */}
        {activeTab === 'moderation' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Left side: Flagged Prompts Review list */}
            <div className="md:col-span-7 bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4 text-left">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-500" /> Prompt yang Ditandai (Flagged)
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">Peninjauan manual prompt yang melanggar aturan hak cipta / kebijakan kata kasar</p>
              </div>

              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {flaggedPrompts.length === 0 ? (
                  <div className="text-center py-12 text-xs text-zinc-600 bg-zinc-950/20 border border-zinc-900/50 rounded-2xl">
                    Semua bersih! Tidak ada prompt yang masuk dalam antrean peninjauan.
                  </div>
                ) : (
                  flaggedPrompts.map(flag => (
                    <div 
                      key={flag.id}
                      className="bg-zinc-950/60 border border-zinc-900 rounded-2xl p-4 text-xs space-y-3"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="font-semibold text-zinc-300 block truncate max-w-[200px]" title={flag.userEmail}>{flag.userEmail}</span>
                          <span className="text-[9px] text-zinc-500">{flag.timestamp}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-red-950 border border-red-900/60 text-red-400 text-[9px] font-bold">
                          {flag.flagReason}
                        </span>
                      </div>
                      
                      <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 font-mono text-[10px] text-zinc-300 leading-normal">
                        "{flag.promptText}"
                      </div>

                      <div className="flex gap-2 justify-end pt-1">
                        <button
                          onClick={() => handleModerationDecision(flag.id, 'approve')}
                          className="px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white font-bold text-[10px] transition-colors"
                        >
                          Loloskan (Aman)
                        </button>
                        <button
                          onClick={() => handleModerationDecision(flag.id, 'delete')}
                          className="px-3 py-1.5 rounded-lg bg-red-950 border border-red-900 text-red-400 font-bold text-[10px] hover:bg-red-900 hover:text-white transition-all"
                        >
                          Blokir Job
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right side: Blocklist Keywords Editor */}
            <div className="md:col-span-5 bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4 text-left">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Ban className="w-4 h-4 text-red-500" /> Blocklist Kata Kunci
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">Daftar kata terlarang (merek terkenal / kata kasar)</p>
              </div>

              {/* Add blocklist word form */}
              <form onSubmit={handleAddKeyword} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newKeywordInput}
                  onChange={(e) => setNewKeywordInput(e.target.value)}
                  placeholder="Tambah kata pencegah..."
                  className="flex-grow px-3 py-2 bg-zinc-950 border border-zinc-900 rounded-xl focus:outline-none text-xs text-zinc-300"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-white transition-colors"
                >
                  Tambah
                </button>
              </form>

              {/* Keywords Tag List */}
              <div className="bg-zinc-950/60 border border-zinc-900 rounded-2xl p-4 min-h-[220px] flex flex-wrap gap-2 content-start">
                {blocklistKeywords.map(word => (
                  <span 
                    key={word}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300 font-semibold"
                  >
                    <span>{word}</span>
                    <button 
                      onClick={() => handleRemoveKeyword(word)}
                      className="w-3.5 h-3.5 rounded-full hover:bg-zinc-800 flex items-center justify-center text-zinc-500 hover:text-red-400 font-bold"
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* 6. SYSTEM HEALTH TAB [NEW] */}
        {activeTab === 'health' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Left Column: API & Worker Latency indicators */}
            <div className="md:col-span-7 bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-5 text-left">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Server className="w-4 h-4 text-blue-500" /> Status ComfyUI & RunPod
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">Pemantauan performa koneksi API secara langsung</p>
              </div>

              <div className="space-y-3">
                {/* ComfyUI Service */}
                <div className="bg-zinc-950/60 border border-zinc-900 rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 flex items-center justify-center">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-200 text-xs">ComfyUI GPU Engine</h4>
                      <span className="text-[9px] text-zinc-500 block">Endpoint: http://localhost:3001/api/vectorize</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-right">
                    <span className="text-[10px] text-zinc-400 font-mono">Ping: {isPingTarget === 'comfyui' ? 'Ping...' : '142ms'}</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </div>
                </div>

                {/* RunPod GPU Gateway */}
                <div className="bg-zinc-950/60 border border-zinc-900 rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 flex items-center justify-center">
                      <Server className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-200 text-xs">RunPod Cloud Server API</h4>
                      <span className="text-[9px] text-zinc-500 block">Endpoint: https://api.runpod.ai/v2/jobs</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-right">
                    <span className="text-[10px] text-zinc-400 font-mono">Ping: {isPingTarget === 'runpod' ? 'Ping...' : '98ms'}</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: S3 / Cloudflare R2 Storage Allocation cleanups */}
            <div className="md:col-span-5 bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4 text-left">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-emerald-500" /> Penyimpanan S3 / R2 Bucket
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">Alokasi memori tumpukan berkas gambar hasil generate</p>
              </div>

              <div className="space-y-4 text-xs">
                {/* Meter gauge */}
                <div className="bg-zinc-950/60 border border-zinc-900 rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between font-mono text-[10px] text-zinc-400">
                    <span>Pemakaian Disk</span>
                    <span>{storageUsage.toFixed(1)} GB / 500 GB</span>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full h-2 rounded bg-zinc-900 overflow-hidden relative border border-zinc-900">
                    <div 
                      className="h-full bg-blue-500 transition-all duration-1000"
                      style={{ width: `${(storageUsage / 500) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="bg-zinc-950/40 border border-zinc-900 rounded-xl p-3.5 text-[10px] leading-relaxed text-zinc-500">
                  <Info className="w-3.5 h-3.5 text-blue-400 inline shrink-0 mr-1.5 mb-0.5" />
                  Sistem otomatis menyimpan cache gambar hasil Stable Diffusion di bucket R2 untuk pengujian A/B selama 7 hari sebelum dibersihkan.
                </div>

                {/* Clean cache actions */}
                <button
                  onClick={handleCleanupStorage}
                  disabled={isCleaningStorage}
                  className="w-full py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2"
                >
                  {isCleaningStorage ? (
                    <>
                      <div className="w-4.5 h-4.5 rounded-full border-2 border-zinc-700 border-t-blue-500 animate-spin" />
                      <span>Sedang Membersihkan Cache...</span>
                    </>
                  ) : (
                    <>
                      <span>Mulai Pembersihan Sekarang</span>
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        )}

        {/* 7. ADVANCED ANALYTICS TAB [NEW] */}
        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Left Column: Conversion Funnel diagram */}
            <div className="md:col-span-8 bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4 text-left">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-indigo-500" /> Corong Konversi Pembelian (Funnel)
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">Persentase perjalanan pengguna dari halaman utama hingga pengunduhan logo</p>
              </div>

              {/* Conversion Funnel Bars */}
              <div className="space-y-3.5 bg-zinc-950/60 border border-zinc-900 rounded-2xl p-5">
                {[
                  { stage: '1. Kunjungan Halaman Utama (Beranda)', percentage: 100, color: 'bg-zinc-800', count: '10,240' },
                  { stage: '2. Mulai Kustomisasi Logo (Wizard)', percentage: 78, color: 'bg-blue-900/60 border-blue-900', count: '7,987' },
                  { stage: '3. Pembuatan Desain AI (Pratinjau)', percentage: 52, color: 'bg-violet-900/60 border-violet-900', count: '5,324' },
                  { stage: '4. Pembayaran Lisensi (Berbayar & Unduh)', percentage: 34, color: 'bg-emerald-950 border-emerald-900 text-emerald-400', count: '3,481' }
                ].map((step, idx) => (
                  <div key={idx} className="space-y-1.5 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span className="text-zinc-300">{step.stage}</span>
                      <span className="font-mono text-zinc-400">{step.count} ({step.percentage}%)</span>
                    </div>
                    {/* Visual bar */}
                    <div className="w-full h-6 rounded-lg bg-zinc-950 overflow-hidden relative border border-zinc-900 flex items-center pl-2">
                      <div 
                        className={`h-full absolute left-0 top-0 transition-all ${step.color}`}
                        style={{ width: `${step.percentage}%` }}
                      />
                      <span className="text-[10px] font-bold text-white z-10">{step.percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Top Keywords Prompt word cloud list */}
            <div className="md:col-span-4 bg-zinc-900/40 border border-zinc-900 rounded-3xl p-5 flex flex-col gap-4 text-left">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-blue-500" /> Kata Kunci Terpopuler
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">Tren topik ide logo dari input prompt pengguna</p>
              </div>

              {/* Keywords table */}
              <div className="bg-zinc-950/60 border border-zinc-900 rounded-2xl p-3">
                <div className="divide-y divide-zinc-900 text-xs">
                  {[
                    { tag: 'coffee / kafe kopi', count: 184, growth: '+12%' },
                    { tag: 'tech / startup nodes', count: 142, growth: '+8%' },
                    { tag: 'organic leaf / eco', count: 115, growth: '+15%' },
                    { tag: 'minimalist circle', count: 98, growth: '+4%' },
                    { tag: 'bakery / roti hangat', count: 76, growth: '-2%' },
                    { tag: 'monogram lettermark', count: 64, growth: '+22%' }
                  ].map((kw, i) => (
                    <div key={i} className="py-2.5 flex justify-between items-center">
                      <span className="font-semibold text-zinc-300">#{kw.tag}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-zinc-500">{kw.count} kali</span>
                        <span className={`text-[9px] font-bold ${kw.growth.startsWith('+') ? 'text-emerald-500' : 'text-zinc-600'}`}>{kw.growth}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 8. USER FEEDBACK TAB [NEW] */}
        {activeTab === 'feedback' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-blue-500" /> Feedback Pengguna
                </h3>
                <p className="text-xs text-zinc-500">Daftar kritik, saran, dan rating dari pengguna buatlogoo AI.</p>
              </div>
              <button
                onClick={() => {
                  if (confirm('Hapus semua feedback?')) {
                    localStorage.removeItem('buatlogoo_user_feedback');
                    setFeedbacks([]);
                  }
                }}
                className="py-1.5 px-3 rounded-lg border border-red-950 bg-red-950/20 text-red-400 hover:bg-red-900 hover:text-white transition-all text-xs font-semibold active:scale-[0.98]"
              >
                Bersihkan Semua
              </button>
            </div>

            <div className="border border-zinc-800 bg-zinc-900 rounded-2xl overflow-hidden">
              {feedbacks.length === 0 ? (
                <div className="py-16 text-center text-zinc-500 text-xs">
                  Belum ada feedback yang dikirimkan oleh pengguna.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-800 bg-zinc-950 text-zinc-400 font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-3.5 px-4">Waktu</th>
                        <th className="py-3.5 px-4">Pengguna</th>
                        <th className="py-3.5 px-4 text-center">Pengalaman</th>
                        <th className="py-3.5 px-4">Kategori</th>
                        <th className="py-3.5 px-4">Masukan / Komentar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800 text-zinc-300">
                      {feedbacks.map((fb) => {
                        const emojis = ['😡', '🙁', '😐', '🙂', '😍'];
                        const emoji = emojis[fb.rating - 1] || '😐';
                        return (
                          <tr key={fb.id} className="hover:bg-zinc-800/40 transition-colors">
                            <td className="py-3 px-4 text-zinc-500 font-mono text-[10px]">
                              {new Date(fb.timestamp).toLocaleString('id-ID')}
                            </td>
                            <td className="py-3 px-4 font-semibold text-zinc-200">
                              {fb.email}
                            </td>
                            <td className="py-3 px-4 text-center text-lg">
                              {emoji}
                            </td>
                            <td className="py-3 px-4">
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-800 border border-zinc-700 text-zinc-300">
                                {fb.category}
                              </span>
                            </td>
                            <td className="py-3 px-4 break-words max-w-sm whitespace-pre-wrap leading-relaxed">
                              {fb.comment}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

      {/* Success Job Logo Detail Preview Modal */}
      {selectedSuccessJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-md">
          <div className="w-full max-w-lg bg-zinc-900 rounded-3xl border border-zinc-800 shadow-2xl p-6 flex flex-col gap-5 text-left relative">
            <button 
              onClick={() => setSelectedSuccessJob(null)}
              className="absolute top-4 right-4 w-7 h-7 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center border border-zinc-700 text-zinc-400 hover:text-zinc-100 transition-colors font-semibold"
            >
              &times;
            </button>

            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950 border border-emerald-900/60 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                Pratinjau Logo Sukses
              </span>
              <h3 className="text-base font-display font-extrabold text-white mt-1.5">
                Detail Hasil Gambar - Job {selectedSuccessJob.id}
              </h3>
              <p className="text-[10px] text-zinc-500 mt-0.5">Dibuat oleh: {selectedSuccessJob.userEmail}</p>
            </div>

            {/* Logo Preview Canvas Box */}
            <div className="w-full aspect-square max-h-[220px] rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-center p-6 relative overflow-hidden bg-grid-mesh">
              <div className="w-[140px] h-[140px] flex items-center justify-center">
                <div 
                  dangerouslySetInnerHTML={{ 
                    __html: generateLogoSVG({
                      businessName: selectedSuccessJob.businessName,
                      category: 'Technology',
                      style: 'combination',
                      color: selectedSuccessJob.logoColor || '#3b82f6',
                      iconPreference: 'globe',
                      generationMode: 'local'
                    }) 
                  }} 
                  className="w-full h-full text-white"
                />
              </div>
            </div>

            {/* Metadatas */}
            <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">Nama Merek:</span>
                <span className="font-bold text-zinc-200">{selectedSuccessJob.businessName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Waktu Proses:</span>
                <span className="font-mono text-zinc-300">{selectedSuccessJob.duration} detik</span>
              </div>
              <div className="space-y-1">
                <span className="text-zinc-500 block">Prompt Lengkap:</span>
                <p className="text-[10px] text-zinc-400 leading-normal italic bg-zinc-900 p-2.5 rounded-xl border border-zinc-800/60">
                  "{selectedSuccessJob.prompt}"
                </p>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  alert(`Logo untuk ${selectedSuccessJob.businessName} telah dihapus dari database.`);
                  setJobLogs(prev => prev.filter(j => j.id !== selectedSuccessJob.id));
                  setSelectedSuccessJob(null);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-950/20 hover:bg-red-950/40 border border-red-900/60 hover:border-red-900 text-red-400 hover:text-white font-semibold text-xs transition-all text-center"
              >
                Hapus Logo
              </button>
              <button
                onClick={() => {
                  const svgString = generateLogoSVG({
                    businessName: selectedSuccessJob.businessName,
                    category: 'Technology',
                    style: 'combination',
                    color: selectedSuccessJob.logoColor || '#3b82f6',
                    iconPreference: 'globe',
                    generationMode: 'local'
                  });
                  const blob = new Blob([svgString], { type: 'image/svg+xml' });
                  const url = window.URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `${selectedSuccessJob.businessName.toLowerCase()}-admin-export.svg`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  window.URL.revokeObjectURL(url);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-all text-center"
              >
                Unduh SVG
              </button>
            </div>
          </div>
        </div>
      )}

      </div>

      {/* Footer copyright */}
      <div className="max-w-6xl mx-auto w-full text-center text-zinc-600 text-[10px] py-4 border-t border-zinc-900">
        &copy; {new Date().getFullYear()} buatlogoo Admin Console. Hak Akses Terbatas.
      </div>
    </div>
  );
}
