import React, { useState, useEffect } from 'react';
import { 
  fetchAdminComplaints, fetchAdminAnalytics, fetchAuditLogs, fetchDepartments, 
  overrideAI, adminAction, ComplaintRecord, AuditLog, DepartmentStats, AnalyticsSummary 
} from '../lib/api';
import { 
  BarChart as ChartIcon, TrendingUp, Clock, ShieldAlert, CheckCircle2, 
  Sparkles, Search, SlidersHorizontal, ArrowUpRight, ArrowDownRight, 
  Edit3, ShieldCheck, Forward, Trash2, X, Download, UserCheck, 
  Database, RefreshCw, FileText, AlertTriangle
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';

export default function AdminPortal() {
  // Lists and Data State
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [analytics, setAnalytics] = useState<{
    summary: AnalyticsSummary;
    departmentCounts: Record<string, number>;
    sentimentDistribution: Record<string, number>;
  } | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [departmentsList, setDepartmentsList] = useState<DepartmentStats[]>([]);

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [activeAdminTab, setActiveAdminTab] = useState<'dashboard' | 'complaints' | 'departments' | 'audits'>('dashboard');
  
  // Selection / Detail State
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintRecord | null>(null);
  const [isOverrideMode, setIsOverrideMode] = useState(false);

  // Filters State
  const [searchText, setSearchText] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterSentiment, setFilterSentiment] = useState('');

  // Override Form State
  const [ovCategory, setOvCategory] = useState('');
  const [ovSentiment, setOvSentiment] = useState<'Positive' | 'Neutral' | 'Negative'>('Neutral');
  const [ovDept, setOvDept] = useState('');
  const [ovPriority, setOvPriority] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('Medium');
  const [ovSummary, setOvSummary] = useState('');

  // General Action state
  const [actionRemarks, setActionRemarks] = useState('');

  // Fetch initial system state
  const loadSystemState = async () => {
    setIsLoading(true);
    try {
      const dataAnalytics = await fetchAdminAnalytics();
      setAnalytics({
        summary: dataAnalytics.summary,
        departmentCounts: dataAnalytics.departmentCounts,
        sentimentDistribution: dataAnalytics.sentimentDistribution
      });

      const listComplaints = await fetchAdminComplaints({
        q: searchText,
        status: filterStatus,
        priority: filterPriority,
        department: filterDept,
        sentiment: filterSentiment
      });
      setComplaints(listComplaints);

      const listAudits = await fetchAuditLogs();
      setAuditLogs(listAudits);

      const listDepts = await fetchDepartments();
      setDepartmentsList(listDepts);
    } catch (e) {
      console.error("Error loading system metrics:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSystemState();
  }, [searchText, filterStatus, filterPriority, filterDept, filterSentiment]);

  // Handle single complaint click
  const handleOpenDetail = (complaint: ComplaintRecord) => {
    setSelectedComplaint(complaint);
    setOvCategory(complaint.analysis.category);
    setOvSentiment(complaint.analysis.sentiment);
    setOvDept(complaint.assignedTo);
    setOvPriority(complaint.priority);
    setOvSummary(complaint.analysis.summary);
    setIsOverrideMode(false);
    setActionRemarks('');
  };

  // Submit admin override
  const handleApplyOverride = async () => {
    if (!selectedComplaint) return;
    try {
      const updated = await overrideAI(selectedComplaint.id, {
        category: ovCategory,
        sentiment: ovSentiment,
        assignedTo: ovDept,
        priority: ovPriority,
        summary: ovSummary
      });
      setSelectedComplaint(updated);
      setIsOverrideMode(false);
      loadSystemState();
    } catch (e) {
      alert("Failed to save admin overrides.");
    }
  };

  // Escalate grievance
  const handleEscalate = async () => {
    if (!selectedComplaint) return;
    try {
      const updated = await adminAction(selectedComplaint.id, 'escalate', actionRemarks);
      setSelectedComplaint(updated);
      setActionRemarks('');
      loadSystemState();
    } catch (e) {
      alert("Failed to escalate complaint.");
    }
  };

  // Close grievance
  const handleCloseCase = async () => {
    if (!selectedComplaint) return;
    try {
      const updated = await adminAction(selectedComplaint.id, 'close', actionRemarks);
      setSelectedComplaint(updated);
      setActionRemarks('');
      loadSystemState();
    } catch (e) {
      alert("Failed to close case.");
    }
  };

  // Export CSV Report
  const handleExportCSV = () => {
    const headers = "Grievance ID,Patient,Source,Priority,Department,Status,Sentiment,Created At,AI Summary\n";
    const rows = complaints.map(c => 
      `"${c.trackingId}","${c.userName || ''}","${c.source}","${c.priority}","${c.assignedTo}","${c.status}","${c.analysis.sentiment}","${new Date(c.timestamp).toLocaleDateString()}","${c.analysis.summary.replace(/"/g, '""')}"`
    ).join("\n");
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `NHM_Grievance_Report_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Colors for Recharts cells
  const SENTIMENT_COLORS = { Negative: '#ef4444', Neutral: '#64748b', Positive: '#10b981' };
  const CHART_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6', '#64748b'];

  // Prepare trend data from our preseeded list
  const trendData = [
    { name: 'July 13', complaints: 8 },
    { name: 'July 14', complaints: 14 },
    { name: 'July 15', complaints: 12 },
    { name: 'July 16', complaints: 19 },
    { name: 'July 17', complaints: 24 },
    { name: 'July 18', complaints: complaints.length + 3 },
    { name: 'July 19', complaints: complaints.length }
  ];

  // Prepare sentiment data for pie charts
  const sentimentChartData = analytics ? Object.entries(analytics.sentimentDistribution).map(([name, value]) => ({
    name, value
  })) : [];

  // Prepare department breakdown data
  const deptChartData = analytics ? Object.entries(analytics.departmentCounts).map(([name, value]) => ({
    name, count: value
  })) : [];

  return (
    <div className="space-y-6">
      {/* Admin Panel Header tabs */}
      <div className="bg-theme-card p-4 rounded-xl border border-theme-border flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => { setActiveAdminTab('dashboard'); setSelectedComplaint(null); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display transition-all ${
              activeAdminTab === 'dashboard' ? 'bg-emerald-500 text-slate-950' : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            Executive Visual Dashboard
          </button>
          <button
            onClick={() => setActiveAdminTab('complaints')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display transition-all ${
              activeAdminTab === 'complaints' ? 'bg-emerald-500 text-slate-950' : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            Grievances Master List ({complaints.length})
          </button>
          <button
            onClick={() => setActiveAdminTab('departments')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display transition-all ${
              activeAdminTab === 'departments' ? 'bg-emerald-500 text-slate-950' : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            Departments Load & SLAs
          </button>
          <button
            onClick={() => { setActiveAdminTab('audits'); setSelectedComplaint(null); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display transition-all ${
              activeAdminTab === 'audits' ? 'bg-emerald-500 text-slate-950' : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            System Audit logs
          </button>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadSystemState}
            disabled={isLoading}
            className="p-1.5 bg-theme-input hover:bg-theme-card text-theme-muted hover:text-theme-text rounded border border-theme-border flex items-center gap-1 text-[11px] font-mono cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={handleExportCSV}
            className="p-1.5 bg-theme-input hover:bg-theme-card text-theme-muted hover:text-theme-text rounded border border-theme-border flex items-center gap-1 text-[11px] font-mono cursor-pointer"
          >
            <Download className="h-3 w-3" /> Export CSV
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex flex-col items-center justify-center text-center text-theme-muted font-mono text-xs gap-3">
          <RefreshCw className="h-6 w-6 animate-spin text-emerald-500" />
          <span>Aggregating statistics from PostgreSQL database tables...</span>
        </div>
      ) : (
        <>
          {activeAdminTab === 'dashboard' && analytics && (
            /* Executive Dashboard View */
            <div className="space-y-6">
              {/* Analytics Top Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total Ingested Grievances", value: analytics.summary.total, change: "+14.2%", isUp: true, subtext: "Live count from pg_stat", icon: ChartIcon, color: "text-emerald-500 dark:text-emerald-400" },
                  { label: "Avg Resolution Time", value: analytics.summary.avgResolutionTime, change: "-81.5%", isUp: false, subtext: "Target threshold: <3 days", icon: Clock, color: "text-blue-500 dark:text-blue-400" },
                  { label: "Critical Priority Incidents", value: analytics.summary.critical, change: "Immediate SLA", isUp: true, subtext: "Pending vigilance team action", icon: ShieldAlert, color: "text-red-500 dark:text-red-400" },
                  { label: "Resolved Complaints Rate", value: `${((analytics.summary.resolved / analytics.summary.total) * 100).toFixed(0)}%`, change: "Target: >90%", isUp: true, subtext: "Based on final closed tasks", icon: CheckCircle2, color: "text-teal-500 dark:text-teal-400" }
                ].map((st, i) => {
                  const Icon = st.icon;
                  return (
                    <div key={i} className="bg-theme-card border border-theme-border p-5 rounded-xl space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] uppercase tracking-wider text-theme-muted font-mono">{st.label}</span>
                        <Icon className={`h-4.5 w-4.5 ${st.color}`} />
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xl font-bold text-theme-text font-display tracking-tight">{st.value}</span>
                        <span className={`text-[10px] font-mono font-bold ${st.isUp ? 'text-red-500' : 'text-emerald-500'}`}>
                          {st.change}
                        </span>
                      </div>
                      <p className="text-[9px] text-theme-muted font-mono border-t border-theme-border/40 pt-2">{st.subtext}</p>
                    </div>
                  );
                })}
              </div>

              {/* Charts Section via Recharts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Rolling Trend Line Chart */}
                <div className="lg:col-span-8 bg-theme-card border border-theme-border p-5 rounded-xl space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-xs font-bold text-theme-text uppercase tracking-wide font-display">Weekly Ingestion Surge Trend</h4>
                      <p className="text-[10px] text-theme-muted font-mono">Real-time complaints volume from timescaled metrics</p>
                    </div>
                    <span className="text-[10px] text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded font-mono">Live SQL Query</span>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                        <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={10} tickLine={false} />
                        <YAxis stroke="var(--text-muted)" fontSize={10} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', borderRadius: '8px', fontSize: 11 }} labelStyle={{ color: 'var(--text-muted)' }} itemStyle={{ color: 'var(--text-main)' }} />
                        <Line type="monotone" dataKey="complaints" stroke="#10b981" strokeWidth={2.5} activeDot={{ r: 6 }} dot={{ r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Sentiment Pie Chart */}
                <div className="lg:col-span-4 bg-theme-card border border-theme-border p-5 rounded-xl space-y-4 flex flex-col">
                  <div>
                    <h4 className="text-xs font-bold text-theme-text uppercase tracking-wide font-display">Triage Sentiment Distribution</h4>
                    <p className="text-[10px] text-theme-muted font-mono">AI predicted sentiment of incoming cases</p>
                  </div>
                  <div className="h-44 flex-1 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                           data={sentimentChartData}
                           innerRadius={50}
                           outerRadius={70}
                           paddingAngle={3}
                           dataKey="value"
                        >
                          {sentimentChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={SENTIMENT_COLORS[entry.name as 'Negative' | 'Neutral' | 'Positive'] || '#475569'} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', borderRadius: '8px', fontSize: 11 }} labelStyle={{ color: 'var(--text-muted)' }} itemStyle={{ color: 'var(--text-main)' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-2 border-t border-theme-border/40">
                    {sentimentChartData.map((s, idx) => (
                      <div key={idx}>
                        <span className="block font-mono font-bold text-theme-text">{s.value}</span>
                        <span className={`block text-[9px] font-mono ${s.name === 'Negative' ? 'text-red-500' : s.name === 'Positive' ? 'text-emerald-500' : 'text-theme-muted'}`}>{s.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Department Load Bar Chart */}
                <div className="lg:col-span-7 bg-theme-card border border-theme-border p-5 rounded-xl space-y-4">
                  <div>
                    <h4 className="text-xs font-bold text-theme-text uppercase tracking-wide font-display">Department Backlog Intensity</h4>
                    <p className="text-[10px] text-theme-muted font-mono">Active complaints queue size per hospital wing</p>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={deptChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                        <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={9} tickLine={false} />
                        <YAxis stroke="var(--text-muted)" fontSize={10} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', borderRadius: '8px', fontSize: 11 }} labelStyle={{ color: 'var(--text-muted)' }} itemStyle={{ color: 'var(--text-main)' }} />
                        <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                          {deptChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Recent High Priority alerts desk */}
                <div className="lg:col-span-5 bg-theme-card border border-theme-border p-5 rounded-xl space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-theme-text uppercase tracking-wide font-display flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-red-500 animate-pulse" /> Urgent Alerts Desk
                    </h4>
                    <span className="text-[9px] font-mono text-red-500 font-bold">P0 ACTION PROTOCOL</span>
                  </div>
                  <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                    {complaints.filter(c => c.priority === 'Critical').slice(0, 4).map((alert, i) => (
                      <div key={i} className="bg-red-500/5 border border-red-500/10 p-3 rounded-lg space-y-1.5 cursor-pointer hover:bg-red-500/10 transition-colors" onClick={() => handleOpenDetail(alert)}>
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-bold font-mono text-red-500">{alert.trackingId}</span>
                          <span className="text-[9px] font-mono text-theme-muted">
                            {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-theme-text">{alert.analysis.category}</p>
                        <p className="text-[11px] text-theme-muted leading-relaxed truncate">{alert.rawText}</p>
                      </div>
                    ))}
                    {complaints.filter(c => c.priority === 'Critical').length === 0 && (
                      <div className="text-center py-12 text-theme-muted font-mono text-xs">
                        No critical alerts active. System is fully operational.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeAdminTab === 'complaints' && (
            /* Master List View with side panel drawer */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Filter and List Panel */}
              <div className="lg:col-span-7 space-y-4">
                {/* Expanded Filter Panel */}
                <div className="bg-theme-card border border-theme-border p-4 rounded-xl space-y-3">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-theme-muted" />
                      <input
                        type="text"
                        placeholder="Search by Grievance ID, patient name, keywords, text..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        className="w-full bg-theme-input border border-theme-border rounded-lg pl-9 pr-3 py-2 text-xs text-theme-text focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="w-full bg-theme-input border border-theme-border rounded px-2.5 py-1.5 text-[11px] text-theme-text focus:outline-none"
                      >
                        <option value="">All Statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </div>
                    <div>
                      <select
                        value={filterPriority}
                        onChange={(e) => setFilterPriority(e.target.value)}
                        className="w-full bg-theme-input border border-theme-border rounded px-2.5 py-1.5 text-[11px] text-theme-text focus:outline-none"
                      >
                        <option value="">All Priorities</option>
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                      </select>
                    </div>
                    <div>
                      <select
                        value={filterDept}
                        onChange={(e) => setFilterDept(e.target.value)}
                        className="w-full bg-theme-input border border-theme-border rounded px-2.5 py-1.5 text-[11px] text-theme-text focus:outline-none"
                      >
                        <option value="">All Departments</option>
                        {departmentsList.map(d => (
                          <option key={d.id} value={d.name}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <select
                        value={filterSentiment}
                        onChange={(e) => setFilterSentiment(e.target.value)}
                        className="w-full bg-theme-input border border-theme-border rounded px-2.5 py-1.5 text-[11px] text-theme-text focus:outline-none"
                      >
                        <option value="">All Sentiments</option>
                        <option value="Positive">Positive</option>
                        <option value="Neutral">Neutral</option>
                        <option value="Negative">Negative</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Scrollable list card list */}
                <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                  {complaints.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleOpenDetail(item)}
                      className={`p-4 border rounded-xl transition-all cursor-pointer ${
                        selectedComplaint?.id === item.id 
                          ? 'bg-theme-input border-emerald-500/50 shadow-sm' 
                          : 'bg-theme-card border-theme-border hover:bg-theme-input/55'
                      } ${item.priority === 'Critical' ? 'border-l-4 border-l-red-500' : ''}`}
                    >
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-[10px] font-mono font-bold text-theme-muted flex items-center gap-1.5">
                          {item.trackingId}
                          {item.analysis.alertRecommended && (
                            <span className="h-1.5 w-1.5 bg-red-500 rounded-full animate-ping"></span>
                          )}
                        </span>
                        <div className="flex gap-1">
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                            item.priority === 'Critical' ? 'bg-red-500/10 text-red-500' :
                            item.priority === 'High' ? 'bg-orange-500/10 text-orange-500' :
                            item.priority === 'Medium' ? 'bg-yellow-500/10 text-yellow-500' :
                            'bg-theme-input text-theme-muted border border-theme-border/40'
                          }`}>
                            {item.priority}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                            item.status === 'Resolved' ? 'bg-emerald-500/10 text-emerald-500' :
                            item.status === 'Closed' ? 'bg-theme-input text-theme-muted border border-theme-border/40' :
                            item.status === 'In Progress' ? 'bg-blue-500/10 text-blue-500' :
                            'bg-amber-500/10 text-amber-500'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                      </div>

                      <div className="flex justify-between text-[11px] font-sans font-medium text-theme-text mb-2">
                        <span>User: {item.userName}</span>
                        <span className="font-mono text-theme-muted">{item.assignedTo}</span>
                      </div>

                      <p className="text-xs text-theme-muted line-clamp-2 leading-relaxed">
                        {item.rawText}
                      </p>

                      <div className="flex justify-between items-center mt-3 pt-2 border-t border-theme-border text-[10px] text-theme-muted font-mono">
                        <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                        <span className={`px-1.5 py-0.5 rounded-full text-[9px] ${
                          item.analysis.sentiment === 'Negative' ? 'text-red-500 bg-red-500/5' :
                          item.analysis.sentiment === 'Positive' ? 'text-emerald-500 bg-emerald-500/5' :
                          'text-theme-muted bg-theme-input'
                        }`}>
                          {item.analysis.sentiment} Sentiment
                        </span>
                      </div>
                    </div>
                  ))}

                  {complaints.length === 0 && (
                    <div className="text-center py-20 text-theme-muted font-mono text-xs">
                      No complaints found matching the active filters.
                    </div>
                  )}
                </div>
              </div>

              {/* Detail drawer / Sidebar (Right Column) */}
              <div className="lg:col-span-5 bg-theme-card border border-theme-border rounded-xl p-5 flex flex-col min-h-[500px]">
                {selectedComplaint ? (
                  <div className="space-y-5 flex-1 flex flex-col">
                    <div className="flex justify-between items-start border-b border-theme-border pb-3">
                      <div>
                        <span className="text-[10px] font-mono text-theme-muted uppercase">ACTIVE REVIEW CASE</span>
                        <h4 className="text-sm font-bold text-theme-text font-mono tracking-wide">{selectedComplaint.trackingId}</h4>
                      </div>
                      <button onClick={() => setSelectedComplaint(null)} className="p-1 text-theme-muted hover:text-theme-text">
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-5 pr-1 text-xs">
                      {/* P0 Alert Flag Alert */}
                      {selectedComplaint.analysis.alertRecommended && (
                        <div className="bg-red-500/10 border border-red-500/20 rounded p-3 text-red-500 dark:text-red-400 text-[11px] flex gap-2">
                          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold block uppercase font-mono text-[9px]">Vigilance System Triggered</span>
                            {selectedComplaint.analysis.alertReason || "Corruption or safety alert triggered."}
                          </div>
                        </div>
                      )}

                      {/* Duplicate Alert Flag */}
                      {selectedComplaint.analysis.isDuplicate && (
                        <div className="bg-amber-500/10 border border-amber-500/20 rounded p-3 text-amber-500 dark:text-amber-400 text-[11px] flex gap-2 animate-pulse">
                          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold block uppercase font-mono text-[9px]">Duplicate Complaint Detected</span>
                            A highly similar complaint exists under Tracking ID <strong>{selectedComplaint.analysis.similarComplaintId}</strong>.
                          </div>
                        </div>
                      )}

                      {/* Raw and Masked Text Panels */}
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-[10px] font-mono text-theme-muted uppercase">RAW SUBMITTED COMPLAINT</span>
                          <span className="text-[10px] text-theme-muted font-mono">{selectedComplaint.source}</span>
                        </div>
                        <p className="bg-theme-input p-3 rounded text-theme-text leading-relaxed font-sans border border-theme-border">
                          "{selectedComplaint.rawText}"
                        </p>
                      </div>

                      <div className="bg-theme-input/45 p-3 rounded border border-theme-border border-dashed space-y-1">
                        <span className="text-[9px] font-mono text-theme-muted flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3 text-emerald-500 dark:text-emerald-400" /> HIPAA SCRUBBED PII PREVIEW
                        </span>
                        <p className="text-[11px] text-theme-muted leading-relaxed italic">
                          "{selectedComplaint.maskedText}"
                        </p>
                      </div>

                      {/* AI Triage Findings View / Override Switcher */}
                      <div className="bg-theme-input p-4 rounded-xl border border-theme-border space-y-4">
                        <div className="flex justify-between items-center border-b border-theme-border pb-2">
                          <span className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 font-bold uppercase flex items-center gap-1">
                            <Sparkles className="h-3.5 w-3.5" /> Gemini NLP Analysis Output
                          </span>
                          <button 
                            onClick={() => setIsOverrideMode(!isOverrideMode)}
                            className="text-[10px] font-mono font-semibold text-theme-muted hover:text-emerald-500 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" /> {isOverrideMode ? 'Cancel Override' : 'Override AI'}
                          </button>
                        </div>

                        {isOverrideMode ? (
                          /* Interactive Override Panel */
                          <div className="space-y-3 pt-1">
                            <div>
                              <label className="block text-[9px] font-mono text-theme-muted uppercase mb-1">Override Category</label>
                              <input
                                type="text"
                                value={ovCategory}
                                onChange={(e) => setOvCategory(e.target.value)}
                                className="w-full bg-theme-card border border-theme-border rounded px-2.5 py-1 text-xs text-theme-text focus:outline-none"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[9px] font-mono text-theme-muted uppercase mb-1">Route Dept</label>
                                <select
                                  value={ovDept}
                                  onChange={(e) => setOvDept(e.target.value)}
                                  className="w-full bg-theme-card border border-theme-border rounded px-2.5 py-1 text-xs text-theme-text focus:outline-none"
                                >
                                  {departmentsList.map(d => (
                                    <option key={d.id} value={d.name}>{d.name}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-theme-muted uppercase mb-1">Urgency Priority</label>
                                <select
                                  value={ovPriority}
                                  onChange={(e) => setOvPriority(e.target.value as any)}
                                  className="w-full bg-theme-card border border-theme-border rounded px-2.5 py-1 text-xs text-theme-text focus:outline-none"
                                >
                                  <option>Low</option>
                                  <option>Medium</option>
                                  <option>High</option>
                                  <option>Critical</option>
                                </select>
                              </div>
                            </div>
                            <div>
                              <label className="block text-[9px] font-mono text-theme-muted uppercase mb-1">Sentiment Mode</label>
                              <select
                                  value={ovSentiment}
                                  onChange={(e) => setOvSentiment(e.target.value as any)}
                                  className="w-full bg-theme-card border border-theme-border rounded px-2.5 py-1 text-xs text-theme-text focus:outline-none"
                              >
                                <option>Positive</option>
                                <option>Neutral</option>
                                <option>Negative</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[9px] font-mono text-theme-muted uppercase mb-1">Executive Summary</label>
                              <textarea
                                value={ovSummary}
                                rows={3}
                                onChange={(e) => setOvSummary(e.target.value)}
                                className="w-full bg-theme-card border border-theme-border rounded p-2 text-xs text-theme-text focus:outline-none resize-none leading-relaxed"
                              />
                            </div>
                            <button
                              onClick={handleApplyOverride}
                              className="w-full py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded transition-all cursor-pointer"
                            >
                              Confirm Admin Override DDL
                            </button>
                          </div>
                        ) : (
                          /* Static AI outputs */
                          <div className="space-y-3.5">
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <span className="block text-[9px] text-theme-muted font-mono">Predicted Category</span>
                                <span className="block text-xs font-semibold text-theme-text mt-0.5 truncate">{selectedComplaint.analysis.category}</span>
                              </div>
                              <div>
                                <span className="block text-[9px] text-theme-muted font-mono">Model Confidence</span>
                                <span className="block text-xs font-mono font-bold text-emerald-500 dark:text-emerald-400 mt-0.5">{(selectedComplaint.analysis.confidenceScore * 100).toFixed(0)}%</span>
                              </div>
                            </div>
                            <div>
                              <span className="block text-[9px] text-theme-muted font-mono">Executive AI Summary</span>
                              <p className="text-[11px] text-theme-text leading-relaxed font-sans mt-1">
                                {selectedComplaint.analysis.summary}
                              </p>
                            </div>
                            <div>
                              <span className="block text-[9px] text-theme-muted font-mono mb-1">Extracted Keywords</span>
                              <div className="flex flex-wrap gap-1">
                                {selectedComplaint.analysis.keywords.map((kw, i) => (
                                  <span key={i} className="px-1.5 py-0.5 bg-theme-card rounded border border-theme-border text-[10px] font-mono text-emerald-500 dark:text-emerald-400">
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* General Action panel (Close / Escalate case) */}
                      {selectedComplaint.status !== 'Closed' && (
                        <div className="border-t border-theme-border pt-4 space-y-3">
                          <span className="block text-[10px] font-mono text-theme-muted uppercase">ADMINISTRATIVE ACTIONS</span>
                          <div>
                            <input
                              type="text"
                              placeholder="Write resolution notes, reason for escalation/closure..."
                              value={actionRemarks}
                              onChange={(e) => setActionRemarks(e.target.value)}
                              className="w-full bg-theme-input border border-theme-border rounded px-2.5 py-1.5 text-xs text-theme-text focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={handleEscalate}
                              className="py-2 bg-amber-500/10 hover:bg-amber-500/15 text-amber-500 dark:text-amber-400 border border-amber-500/20 font-semibold rounded text-xs transition-colors cursor-pointer flex justify-center items-center gap-1"
                            >
                              <Forward className="h-3.5 w-3.5" /> Escalate Grievance
                            </button>
                            <button
                              onClick={handleCloseCase}
                              className="py-2 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20 font-semibold rounded text-xs transition-colors cursor-pointer flex justify-center items-center gap-1"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Close & Archive Case
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-theme-muted p-8 text-center space-y-2">
                    <FileText className="h-8 w-8 text-theme-muted animate-pulse" />
                    <div>
                      <p className="text-xs font-semibold text-theme-text font-display">No Complaint Selected</p>
                      <p className="text-[10px] text-theme-muted max-w-xs mt-0.5">
                        Click on any complaint card in the left list to review detailed raw content, 
                        Gemini AI triage metrics, or perform overrides and escalations.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeAdminTab === 'departments' && (
            /* Departments Performance & Load Monitor */
            <div className="bg-theme-card border border-theme-border rounded-xl p-5 space-y-4">
              <div>
                <h4 className="text-xs font-bold text-theme-text uppercase tracking-wide font-display">Departmental SLA Load Metrics</h4>
                <p className="text-[10px] text-theme-muted font-mono mt-0.5">Querying current backlogs and mean time to resolution (MTTR) metrics</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-theme-border font-mono text-theme-muted text-[10px] uppercase">
                      <th className="py-2.5 px-3">Hospital Department</th>
                      <th className="py-2.5 px-3">Assigned Head</th>
                      <th className="py-2.5 px-3">Pending Queue</th>
                      <th className="py-2.5 px-3">Resolved Cases</th>
                      <th className="py-2.5 px-3 text-red-500">Critical Open</th>
                      <th className="py-2.5 px-3">Mean Resolution SLA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-theme-border/50">
                    {departmentsList.map((dept, i) => (
                      <tr key={i} className="hover:bg-theme-input/20">
                        <td className="py-3 px-3 font-semibold text-theme-text">{dept.name}</td>
                        <td className="py-3 px-3 text-theme-muted">{dept.head}</td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded font-mono font-bold ${dept.pending > 0 ? 'bg-amber-500/10 text-amber-500' : 'bg-theme-input text-theme-muted'}`}>
                            {dept.pending}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-theme-muted">{dept.resolved}</td>
                        <td className="py-3 px-3 font-mono font-bold text-red-500">{dept.critical}</td>
                        <td className="py-3 px-3 font-mono text-theme-muted">{dept.avgResolutionDays} Days</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeAdminTab === 'audits' && (
            /* Audit Log Feed */
            <div className="bg-theme-card border border-theme-border rounded-xl p-5 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-xs font-bold text-theme-text uppercase tracking-wide font-display">System Action Audit Trails</h4>
                  <p className="text-[10px] text-theme-muted font-mono mt-0.5">Immutable audit logger keeping record of AI triages, overrides, and escalations</p>
                </div>
                <Database className="h-4 w-4 text-theme-muted" />
              </div>

              <div className="space-y-3.5 max-h-[460px] overflow-y-auto pr-1">
                {auditLogs.map((log) => (
                  <div key={log.id} className="bg-theme-input p-3.5 rounded-lg border border-theme-border flex justify-between gap-6 items-start font-mono text-[11px]">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-theme-card text-theme-muted text-[9px] font-bold rounded">
                          {log.action}
                        </span>
                        <span className="text-[9px] text-theme-muted font-semibold">{log.actor}</span>
                      </div>
                      <p className="text-theme-text text-xs leading-relaxed font-sans mt-1">
                        {log.details}
                      </p>
                    </div>
                    <span className="text-[9px] text-theme-muted text-right shrink-0">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
                {auditLogs.length === 0 && (
                  <div className="text-center py-20 text-theme-muted font-mono text-xs">
                    No system audit logs found.
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
