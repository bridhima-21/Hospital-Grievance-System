import React, { useState, useEffect } from 'react';
import { 
  fetchDeptComplaints, updateDeptComplaint, forwardDeptComplaint, adminAction, 
  fetchDepartments, ComplaintRecord, DepartmentStats 
} from '../lib/api';
import { 
  Building, LayoutDashboard, Clock, ShieldAlert, CheckCircle2, 
  Search, SlidersHorizontal, ArrowRight, CornerUpRight, AlertTriangle, 
  X, RefreshCw, CheckSquare, Upload, HelpCircle, FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function DepartmentPortal({ lockedDept }: { lockedDept?: string }) {
  const [departments, setDepartments] = useState<DepartmentStats[]>([]);
  const [selectedDept, setSelectedDept] = useState(lockedDept || 'Radiology');
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Sync state if lockedDept prop changes
  useEffect(() => {
    if (lockedDept) {
      setSelectedDept(lockedDept);
    }
  }, [lockedDept]);

  // Detail / Actions State
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintRecord | null>(null);
  const [actionRemarks, setActionRemarks] = useState('');
  const [resolutionDoc, setResolutionDoc] = useState('');
  const [targetForwardDept, setTargetForwardDept] = useState('Administration');

  // Load departments list on boot
  useEffect(() => {
    const getDepts = async () => {
      try {
        const list = await fetchDepartments();
        setDepartments(list);
      } catch (e) {
        console.error("Failed to load departments list", e);
      }
    };
    getDepts();
  }, []);

  // Fetch complaints for current department
  const loadDeptGrievances = async () => {
    setIsLoading(true);
    try {
      const list = await fetchDeptComplaints(selectedDept);
      setComplaints(list);
    } catch (e) {
      console.error("Failed to load department complaints:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDeptGrievances();
    setSelectedComplaint(null);
  }, [selectedDept]);

  // Handle Action Update
  const handleUpdateStatus = async (newStatus: 'In Progress' | 'Resolved') => {
    if (!selectedComplaint) return;
    if (!actionRemarks.trim()) {
      alert("Resolution/processing remarks are required.");
      return;
    }
    try {
      const updated = await updateDeptComplaint(selectedComplaint.id, newStatus, actionRemarks, resolutionDoc);
      setSelectedComplaint(updated);
      setActionRemarks('');
      setResolutionDoc('');
      loadDeptGrievances();
    } catch (e) {
      alert("Failed to update grievance.");
    }
  };

  // Handle Forwarding
  const handleForward = async () => {
    if (!selectedComplaint) return;
    if (!actionRemarks.trim()) {
      alert("Forwarding reason remarks are required.");
      return;
    }
    try {
      await forwardDeptComplaint(selectedComplaint.id, targetForwardDept, actionRemarks);
      setSelectedComplaint(null);
      setActionRemarks('');
      loadDeptGrievances();
    } catch (e) {
      alert("Failed to forward complaint.");
    }
  };

  // Handle department escalation
  const handleEscalateDept = async () => {
    if (!selectedComplaint) return;
    try {
      const updated = await adminAction(selectedComplaint.id, 'escalate', actionRemarks || "Department SLA Escalation");
      setSelectedComplaint(updated);
      setActionRemarks('');
      loadDeptGrievances();
    } catch (e) {
      alert("Failed to escalate complaint.");
    }
  };

  // Compute stats for active department
  const activeDeptStats = departments.find(d => d.name.toLowerCase() === selectedDept.toLowerCase()) || {
    pending: complaints.filter(c => c.status !== 'Resolved' && c.status !== 'Closed').length,
    resolved: complaints.filter(c => c.status === 'Resolved').length,
    critical: complaints.filter(c => c.priority === 'Critical').length,
    avgResolutionDays: 2.1
  };

  return (
    <div className="space-y-6">
      {/* Department Selector Panel */}
      <div className="bg-theme-card border border-theme-border p-5 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-sm font-bold text-theme-text font-display flex items-center gap-2">
            <Building className="h-4.5 w-4.5 text-emerald-500 dark:text-emerald-400" />
            Hospital Department Processing Portal
          </h2>
          <p className="text-[11px] text-theme-muted mt-1 max-w-xl">
            Choose your assigned hospital wing to view and manage grievances routed specifically to your desk. 
            Update progress, attach clearance logs, or forward to other clinics.
          </p>
        </div>
        <div>
          <label className="block text-[9px] font-mono text-theme-muted uppercase mb-1">Active Department Desktop</label>
          {lockedDept ? (
            <div className="bg-theme-input border border-emerald-500/30 rounded-lg px-3.5 py-1.5 text-xs text-emerald-500 font-bold font-mono">
              🛡️ {lockedDept} (LOCKED)
            </div>
          ) : (
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="bg-theme-input border border-theme-border rounded-lg px-3 py-1.5 text-xs text-emerald-500 font-bold focus:outline-none focus:border-emerald-500"
            >
              <option value="Radiology">Radiology Wing</option>
              <option value="Pharmacy">Pharmacy Wing</option>
              <option value="Finance & Billing">Finance & Billing Desk</option>
              <option value="OPD">OPD Clinics</option>
              <option value="Emergency">Emergency Room</option>
              <option value="Facilities">Facilities & HVAC</option>
              <option value="Security">Security Desk</option>
              <option value="Administration">General Administration</option>
            </select>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Assigned Pending Queue", value: activeDeptStats.pending, color: "text-amber-550 dark:text-amber-400", sub: "Active workload cases" },
          { label: "Resolved Complaints", value: activeDeptStats.resolved, color: "text-emerald-550 dark:text-emerald-400", sub: "Cases cleared" },
          { label: "Critical Priority Alerts", value: activeDeptStats.critical, color: "text-red-550 dark:text-red-400", sub: "Under 24 hour SLA" },
          { label: "Mean Resolution Time", value: `${activeDeptStats.avgResolutionDays} Days`, color: "text-blue-550 dark:text-blue-400", sub: "Department average MTTR" }
        ].map((item, idx) => (
          <div key={idx} className="bg-theme-card border border-theme-border p-4 rounded-lg space-y-1.5">
            <span className="block text-[9px] font-mono uppercase text-theme-muted">{item.label}</span>
            <span className={`block text-lg font-bold ${item.color}`}>{item.value}</span>
            <span className="block text-[9px] text-theme-muted font-mono">{item.sub}</span>
          </div>
        ))}
      </div>

      {/* Main Workflow Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Department Grievances Table / List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-theme-card border border-theme-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-theme-border bg-theme-input/60 flex justify-between items-center">
              <span className="text-xs font-bold text-theme-text uppercase tracking-wide font-display">
                Assigned Grievances ({complaints.length})
              </span>
              <button onClick={loadDeptGrievances} className="text-[10px] font-mono text-theme-muted hover:text-theme-text flex items-center gap-1">
                <RefreshCw className="h-3 w-3" /> reload
              </button>
            </div>

            {isLoading ? (
              <div className="p-12 text-center text-xs font-mono text-theme-muted">
                Fetching queue logs...
              </div>
            ) : (
              <div className="divide-y divide-theme-border/60 max-h-[460px] overflow-y-auto">
                {complaints.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedComplaint(item);
                      setActionRemarks('');
                      setResolutionDoc('');
                    }}
                    className={`p-4 cursor-pointer transition-all ${
                      selectedComplaint?.id === item.id 
                        ? 'bg-theme-input/80 border-l-2 border-emerald-500' 
                        : 'hover:bg-theme-input/30'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-[10px] font-mono font-bold text-theme-muted">{item.trackingId}</span>
                      <div className="flex gap-1.5">
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                          item.priority === 'Critical' ? 'bg-red-500/10 text-red-500' :
                          item.priority === 'High' ? 'bg-orange-500/10 text-orange-500' :
                          'bg-theme-input text-theme-muted'
                        }`}>
                          {item.priority}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                          item.status === 'Resolved' ? 'bg-emerald-500/10 text-emerald-500' :
                          item.status === 'In Progress' ? 'bg-blue-500/10 text-blue-500' :
                          'bg-amber-500/10 text-amber-500'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between text-xs text-theme-text mb-2">
                      <span className="font-semibold">User: {item.userName}</span>
                      <span className="text-theme-muted font-mono">Submitted: {new Date(item.timestamp).toLocaleDateString()}</span>
                    </div>

                    <p className="text-xs text-theme-muted line-clamp-2 leading-relaxed">
                      {item.rawText}
                    </p>
                  </div>
                ))}

                {complaints.length === 0 && (
                  <div className="p-16 text-center text-xs font-mono text-theme-muted">
                    No grievances assigned to {selectedDept} department at this moment.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Selected Complaint Processing Panel */}
        <div className="lg:col-span-5 bg-theme-card border border-theme-border rounded-xl p-5 flex flex-col min-h-[460px]">
          {selectedComplaint ? (
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-4 overflow-y-auto max-h-[380px] pr-1">
                <div className="flex justify-between items-start border-b border-theme-border pb-2">
                  <div>
                    <span className="text-[9px] font-mono text-theme-muted uppercase">ACTIVE DEPARTMENT REVIEW</span>
                    <h4 className="text-xs font-bold font-mono text-theme-text">{selectedComplaint.trackingId}</h4>
                  </div>
                  <button onClick={() => setSelectedComplaint(null)} className="p-1 text-theme-muted hover:text-theme-text">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] text-theme-muted font-mono">
                    <span>USER NAME</span>
                    <span>CONTACT</span>
                  </div>
                  <div className="flex justify-between text-xs font-medium text-theme-text bg-theme-input p-2 rounded">
                    <span>{selectedComplaint.userName} ({selectedComplaint.userAge}y, {selectedComplaint.userGender})</span>
                    <span className="font-mono">{selectedComplaint.userContact}</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <span className="block text-[10px] font-mono text-theme-muted uppercase">RAW COMPLAINT SUBMISSION</span>
                  <p className="bg-theme-input p-3 rounded text-theme-text border border-theme-border leading-relaxed font-sans">
                    "{selectedComplaint.rawText}"
                  </p>
                </div>

                <div className="bg-theme-input p-3 rounded border border-theme-border space-y-2 text-xs">
                  <span className="text-[9px] font-mono text-emerald-500 dark:text-emerald-400 uppercase font-semibold block">AI Diagnostic Assistant</span>
                  <p className="text-[11px] text-theme-text leading-relaxed font-sans">
                    <strong>Summary</strong>: {selectedComplaint.analysis.summary}
                  </p>
                  <p className="text-[11px] text-theme-text font-sans">
                    <strong>Predicted Category</strong>: {selectedComplaint.analysis.category}
                  </p>
                </div>

                {/* Event Audit logs */}
                <div className="space-y-1.5 text-[11px]">
                  <span className="block text-[10px] font-mono text-theme-muted uppercase">AUDITED ACTION LOGS</span>
                  <div className="bg-theme-input p-3 rounded border border-theme-border space-y-2 max-h-[110px] overflow-y-auto">
                    {selectedComplaint.history.map((h, i) => (
                      <div key={i} className="border-b border-theme-border pb-1.5 last:border-0 last:pb-0">
                        <span className="text-theme-text font-medium block">{h.action}</span>
                        <span className="text-[9px] text-theme-muted font-mono">By {h.user} at {new Date(h.timestamp).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Operations Intake forms */}
              {selectedComplaint.status !== 'Closed' && selectedComplaint.status !== 'Resolved' ? (
                <div className="border-t border-theme-border pt-4 space-y-3 shrink-0">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-mono text-theme-muted uppercase">Action Remarks / Resolution Log</label>
                    <textarea
                      rows={2}
                      placeholder="Input specific medical resolution detail, clearance reasons, or transfer remarks..."
                      value={actionRemarks}
                      onChange={(e) => setActionRemarks(e.target.value)}
                      className="w-full bg-theme-input border border-theme-border rounded p-2 text-xs text-theme-text focus:outline-none focus:border-emerald-500 resize-none leading-relaxed font-sans"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {/* Status Updators */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleUpdateStatus('In Progress')}
                        className="flex-1 py-1.5 bg-blue-500/10 hover:bg-blue-500/15 text-blue-500 border border-blue-500/20 rounded font-semibold text-xs transition-all cursor-pointer"
                      >
                        Set In Progress
                      </button>
                      <button
                        onClick={() => handleUpdateStatus('Resolved')}
                        className="flex-1 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-500 border border-emerald-500/20 rounded font-semibold text-xs transition-all cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    </div>

                    {/* Forward to department */}
                    <div className="flex gap-2 items-center border-t border-theme-border/60 pt-2 text-xs">
                      <select
                        value={targetForwardDept}
                        onChange={(e) => setTargetForwardDept(e.target.value)}
                        className="bg-theme-input border border-theme-border rounded px-2.5 py-1 text-theme-muted font-mono focus:outline-none"
                      >
                        <option value="Administration">Administration</option>
                        <option value="Pharmacy">Pharmacy Wing</option>
                        <option value="Finance & Billing">Finance & Billing</option>
                        <option value="OPD">OPD Clinics</option>
                        <option value="Emergency">Emergency</option>
                        <option value="Facilities">Facilities</option>
                        <option value="Security">Security Desk</option>
                      </select>
                      <button
                        onClick={handleForward}
                        className="flex-1 py-1 bg-theme-input hover:bg-theme-card text-theme-text rounded border border-theme-border font-semibold transition-all cursor-pointer text-xs flex justify-center items-center gap-1"
                      >
                        <CornerUpRight className="h-3 w-3" /> Re-Route Grievance
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-500/5 border border-emerald-500/10 rounded p-3 text-center text-xs text-emerald-500">
                  <CheckCircle2 className="h-5 w-5 mx-auto mb-1 animate-bounce" />
                  Grievance has been cleared and marked {selectedComplaint.status}. No action required.
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-theme-muted p-8 text-center space-y-2">
              <CheckSquare className="h-8 w-8 text-theme-muted animate-pulse" />
              <div>
                <p className="text-xs font-semibold text-theme-text font-display">No Grievance Selected</p>
                <p className="text-[10px] text-theme-muted max-w-xs mt-0.5">
                  Click on an assigned grievance in the queue to process it, re-route it, or mark it resolved.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
