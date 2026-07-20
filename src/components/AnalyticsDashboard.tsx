import React from 'react';
import { 
  BarChart, TrendingUp, Clock, ShieldAlert, CheckCircle2, 
  MapPin, AlertCircle, Sparkles, Building, ArrowDownRight, ArrowUpRight 
} from 'lucide-react';

export default function AnalyticsDashboard() {
  const stats = [
    { label: "Total Ingested Grievances", value: "1,248", change: "+14.2%", isUp: true, trendLabel: "vs past 30 days", icon: BarChart, color: "text-emerald-400" },
    { label: "Avg Resolution Time (MTTR)", value: "2.1 Days", change: "-81.5%", isUp: false, trendLabel: "vs As-Is manual (11.4d)", icon: Clock, color: "text-blue-400" },
    { label: "SLA Compliance Rate", value: "94.6%", change: "+3.2%", isUp: true, trendLabel: "Target threshold: >90%", icon: CheckCircle2, color: "text-teal-400" },
    { label: "Active Critical Alerts", value: "12 Open", change: "P0 Urgency", isUp: true, trendLabel: "Vigilance action pending", icon: ShieldAlert, color: "text-red-400" }
  ];

  const departmentData = [
    { name: "Radiology", count: 184, pct: 15, slaCompliance: "95.1%", color: "bg-emerald-500" },
    { name: "Finance & Billing", count: 245, pct: 20, slaCompliance: "89.4%", color: "bg-amber-500" },
    { name: "OPD Clinics", count: 312, pct: 25, slaCompliance: "96.2%", color: "bg-blue-500" },
    { name: "Pharmacy Wing", count: 148, pct: 12, slaCompliance: "91.8%", color: "bg-teal-500" },
    { name: "Emergency", count: 196, pct: 16, slaCompliance: "98.5%", color: "bg-red-500" },
    { name: "Administration", count: 74, pct: 6, slaCompliance: "94.0%", color: "bg-slate-500" },
    { name: "Sanitation & Security", count: 89, pct: 6, slaCompliance: "92.3%", color: "bg-violet-500" }
  ];

  const sentimentData = [
    { label: "Negative Feedback", value: "72%", count: 898, color: "bg-red-500", text: "text-red-400" },
    { label: "Neutral Inquiries", value: "21%", count: 262, color: "bg-slate-500", text: "text-slate-400" },
    { label: "Positive Appreciation", value: "7%", count: 88, color: "bg-emerald-500", text: "text-emerald-400" }
  ];

  const recentAlerts = [
    { id: "1", title: "Bribe Request Alleged", dept: "Finance & Billing", urgency: "Critical", time: "12m ago", text: "Patient clerk demanded cash fee for rapid ward registration." },
    { id: "2", title: "Equipment Failures (MRI)", dept: "Radiology", urgency: "Critical", time: "44m ago", text: "Patients reporting MRI scanner is offline for over 6 hours." },
    { id: "3", title: "Accessibility Obstruction", dept: "Security", urgency: "High", time: "2h ago", text: "OPD security barred wheelchair entrance due to floor washing." }
  ];

  return (
    <div id="analytics-dashboard-container" className="space-y-6">
      {/* Top Aggregations Grid */}
      <div id="dashboard-stats-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => {
          const IconComponent = stat.icon;
          return (
            <div
              key={idx}
              id={`stat-card-${idx}`}
              className="bg-theme-card border border-theme-border p-5 rounded-xl shadow-sm space-y-3"
            >
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-theme-muted font-sans">{stat.label}</span>
                <IconComponent className={`h-4.5 w-4.5 ${stat.color}`} />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold text-theme-text font-display tracking-tight">{stat.value}</span>
                <div className="flex items-center gap-1">
                  {stat.isUp ? (
                    <span className={`text-[10px] font-mono font-bold flex items-center ${idx === 3 ? 'text-red-500' : 'text-emerald-500'}`}>
                      <ArrowUpRight className="h-3 w-3" />
                      {stat.change}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono font-bold text-emerald-500 flex items-center">
                      <ArrowDownRight className="h-3 w-3" />
                      {stat.change}
                    </span>
                  )}
                </div>
              </div>
              <p className="text-[10px] text-theme-muted font-mono border-t border-theme-border/40 pt-2">{stat.trendLabel}</p>
            </div>
          );
        })}
      </div>

      {/* Dynamic Visualizations Layout */}
      <div id="dashboard-visual-grid" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Volume & Sentiment Breakdown */}
        <div id="dashboard-left-panel" className="lg:col-span-2 space-y-6">
          {/* SVG Core Ingest Line Chart */}
          <div className="bg-theme-card border border-theme-border p-5 rounded-xl space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xs font-semibold text-theme-text uppercase tracking-wide font-display">Weekly Ingestion Surge Analysis</h3>
                <p className="text-[10px] text-theme-muted font-mono mt-0.5">Complaints volume mapped across the current weekly cycle</p>
              </div>
              <span className="px-2 py-0.5 rounded bg-theme-input text-[10px] font-mono text-emerald-500 dark:text-emerald-400 border border-theme-border">7-Day Rolling Trend</span>
            </div>

            {/* Custom High Fidelity SVG Line/Area Chart */}
            <div className="relative w-full h-48 bg-theme-input rounded-lg p-2 flex items-end border border-theme-border">
              {/* Background Grid Lines */}
              <div className="absolute inset-0 flex flex-col justify-between py-6 px-4 pointer-events-none opacity-15">
                <div className="border-b border-theme-border w-full"></div>
                <div className="border-b border-theme-border w-full"></div>
                <div className="border-b border-theme-border w-full"></div>
                <div className="border-b border-theme-border w-full"></div>
              </div>

              {/* SVG Area and Line Graphic */}
              <svg className="w-full h-full" viewBox="0 0 600 160" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.00" />
                  </linearGradient>
                </defs>
                {/* SVG Area Fill */}
                <path
                  d="M 20 140 L 20 110 L 110 80 L 200 120 L 290 50 L 380 90 L 470 30 L 560 65 L 560 140 Z"
                  fill="url(#areaGrad)"
                />
                {/* SVG Trend Line */}
                <path
                  d="M 20 110 L 110 80 L 200 120 L 290 50 L 380 90 L 470 30 L 560 65"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {/* Data Points */}
                <circle cx="20" cy="110" r="4.5" fill="#10b981" className="hover:r-6 cursor-pointer" />
                <circle cx="110" cy="80" r="4.5" fill="#10b981" className="hover:r-6 cursor-pointer" />
                <circle cx="200" cy="120" r="4.5" fill="#10b981" className="hover:r-6 cursor-pointer" />
                <circle cx="290" cy="50" r="4.5" fill="#10b981" className="hover:r-6 cursor-pointer" />
                <circle cx="380" cy="90" r="4.5" fill="#10b981" className="hover:r-6 cursor-pointer" />
                <circle cx="470" cy="30" r="4.5" fill="#10b981" className="hover:r-6 cursor-pointer" />
                <circle cx="560" cy="65" r="4.5" fill="#10b981" className="hover:r-6 cursor-pointer" />
              </svg>

              {/* Day Labels */}
              <div className="absolute bottom-2 left-0 right-0 px-4 flex justify-between text-[9px] font-mono text-theme-muted">
                <span>Mon (110)</span>
                <span>Tue (140)</span>
                <span>Wed (100)</span>
                <span>Thu (170)</span>
                <span>Fri (130)</span>
                <span>Sat (190)</span>
                <span>Sun (155)</span>
              </div>
            </div>
          </div>

          {/* Department Breakdown Bar list */}
          <div className="bg-theme-card border border-theme-border p-5 rounded-xl space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xs font-semibold text-theme-text uppercase tracking-wide font-display">Department-Wise Grievance Distribution</h3>
                <p className="text-[10px] text-theme-muted font-mono mt-0.5">Assigned counts and SLA performance bottlenecks</p>
              </div>
              <Building className="h-4 w-4 text-theme-muted" />
            </div>

            <div id="dept-bar-list" className="space-y-3.5">
              {departmentData.map((dept, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-sans text-theme-text font-medium">{dept.name}</span>
                    <div className="flex gap-4 font-mono text-[10px]">
                      <span className="text-theme-muted">Total: <b className="text-theme-text">{dept.count}</b></span>
                      <span className="text-theme-muted">SLA: <b className={parseInt(dept.slaCompliance) < 90 ? "text-amber-500" : "text-emerald-500"}>{dept.slaCompliance}</b></span>
                    </div>
                  </div>
                  <div className="w-full bg-theme-input h-2 rounded-full overflow-hidden border border-theme-border">
                    <div 
                      className={`h-full rounded-full ${dept.color}`} 
                      style={{ width: `${dept.pct * 3}%` }} // Multiply slightly for visual weight
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Panel: Sentiment & Real-time critical alerts */}
        <div id="dashboard-right-panel" className="space-y-6">
          {/* Sentiment Doughnut Mock */}
          <div className="bg-theme-card border border-theme-border p-5 rounded-xl space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-theme-text uppercase tracking-wide font-display">Triage Sentiment Breakdown</h3>
              <p className="text-[10px] text-theme-muted font-mono mt-0.5">Real-time tone classification generated by LLM</p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex h-5 w-full rounded-md overflow-hidden bg-theme-input">
                <div className="bg-red-500 h-full" style={{ width: '72%' }} title="Negative"></div>
                <div className="bg-slate-600 h-full" style={{ width: '21%' }} title="Neutral"></div>
                <div className="bg-emerald-500 h-full" style={{ width: '7%' }} title="Positive"></div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                {sentimentData.map((data, i) => (
                  <div key={i} className="bg-theme-input p-2 rounded border border-theme-border">
                    <span className={`block text-xs font-bold ${data.text}`}>{data.value}</span>
                    <span className="block text-[8px] uppercase font-mono text-theme-muted mt-0.5">{data.label.split(' ')[0]}</span>
                    <span className="block text-[9px] font-mono text-theme-muted mt-0.5">({data.count})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Real-time P0/Critical Alert Feed */}
          <div className="bg-theme-card border border-theme-border p-5 rounded-xl space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xs font-semibold text-theme-text uppercase tracking-wide font-display">Live Administrative Alerts</h3>
                <p className="text-[10px] text-theme-muted font-mono mt-0.5">P0 issues pushed to superintendent inbox</p>
              </div>
              <span className="h-2 w-2 rounded-full bg-red-500 animate-ping"></span>
            </div>

            <div id="alerts-scroller" className="space-y-3 max-h-[240px] overflow-y-auto">
              {recentAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="bg-theme-input border border-red-500/15 rounded-lg p-3 space-y-1.5 hover:border-red-500/30 transition-colors"
                >
                  <div className="flex justify-between items-start text-[10px]">
                    <span className="font-mono text-red-500 font-bold uppercase tracking-wider flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      {alert.urgency} Alert
                    </span>
                    <span className="font-mono text-theme-muted">{alert.time}</span>
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-theme-text font-display">{alert.title}</h5>
                    <p className="text-[10px] text-theme-muted line-clamp-2 mt-0.5 leading-relaxed font-sans">{alert.text}</p>
                  </div>
                  <div className="flex items-center gap-1 pt-1">
                    <MapPin className="h-2.5 w-2.5 text-theme-muted" />
                    <span className="text-[9px] font-mono text-theme-muted uppercase">{alert.dept}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
