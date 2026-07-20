export interface ComplaintAnalysis {
  category: string;
  department: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  confidenceScore: number;
  summary: string;
  keywords: string[];
  alertRecommended: boolean;
  alertReason?: string;
  isDuplicate: boolean;
  similarComplaintId?: string;
  similarityScore?: number;
}

export interface ComplaintRecord {
  id: string;
  trackingId: string;
  source: string;
  rawText: string;
  maskedText: string;
  timestamp: string;
  status: 'Pending' | 'In Progress' | 'Resolved' | 'Closed';
  assignedTo: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  stage: string;
  escalationLevel: number;
  userName: string;
  userAge: number;
  userGender: string;
  userContact: string;
  userId?: string;
  email?: string;
  hospitalRegNo?: string;
  title?: string;
  expectedResolutionDate: string;
  resolutionRemarks: string;
  resolutionDocument: string;
  analysis: ComplaintAnalysis;
  history: {
    timestamp: string;
    action: string;
    user: string;
  }[];
}

export interface DepartmentStats {
  id: string;
  name: string;
  head: string;
  pending: number;
  resolved: number;
  critical: number;
  avgResolutionDays: number;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
}

export interface AnalyticsSummary {
  total: number;
  today: number;
  critical: number;
  pending: number;
  resolved: number;
  slaComplianceRate: number;
  avgResolutionTime: string;
}

export interface AnalyticsResponse {
  status: string;
  summary: AnalyticsSummary;
  departmentCounts: Record<string, number>;
  sentimentDistribution: {
    Negative: number;
    Neutral: number;
    Positive: number;
  };
  recentComplaints: ComplaintRecord[];
}

// REST API calls to our backend
export async function submitGrievance(data: {
  userName: string;
  userAge?: number;
  userGender?: string;
  userContact: string;
  email?: string;
  hospitalRegNo?: string;
  title?: string;
  source: string;
  rawText: string;
  attachment?: string;
}): Promise<{ trackingId: string; complaint: ComplaintRecord }> {
  const response = await fetch('/api/grievance/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || 'Failed to submit grievance');
  }
  return response.json();
}

export async function trackGrievance(trackingId: string): Promise<ComplaintRecord> {
  const response = await fetch(`/api/grievance/track/${trackingId.trim()}`);
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || 'Tracking ID not found');
  }
  const result = await response.json();
  return result;
}

export async function fetchAdminComplaints(filters?: {
  q?: string;
  status?: string;
  priority?: string;
  department?: string;
  sentiment?: string;
}): Promise<ComplaintRecord[]> {
  const params = new URLSearchParams();
  if (filters) {
    if (filters.q) params.append('q', filters.q);
    if (filters.status) params.append('status', filters.status);
    if (filters.priority) params.append('priority', filters.priority);
    if (filters.department) params.append('department', filters.department);
    if (filters.sentiment) params.append('sentiment', filters.sentiment);
  }
  const response = await fetch(`/api/admin/complaints?${params.toString()}`);
  if (!response.ok) throw new Error('Failed to fetch complaints');
  const result = await response.json();
  return result.complaints;
}

export async function fetchAdminAnalytics(): Promise<AnalyticsResponse> {
  const response = await fetch('/api/admin/analytics');
  if (!response.ok) throw new Error('Failed to fetch analytics');
  return response.json();
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  const response = await fetch('/api/admin/audit-logs');
  if (!response.ok) throw new Error('Failed to fetch audit logs');
  const result = await response.json();
  return result.auditLogs;
}

export async function fetchDepartments(): Promise<DepartmentStats[]> {
  const response = await fetch('/api/departments');
  if (!response.ok) throw new Error('Failed to fetch departments');
  const result = await response.json();
  return result.departments;
}

export async function overrideAI(
  complaintId: string,
  overrides: {
    category?: string;
    sentiment?: string;
    assignedTo?: string;
    priority?: string;
    summary?: string;
  }
): Promise<ComplaintRecord> {
  const response = await fetch('/api/admin/override', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ complaintId, ...overrides }),
  });
  if (!response.ok) throw new Error('Failed to override AI prediction');
  const result = await response.json();
  return result.complaint;
}

export async function adminAction(
  complaintId: string,
  actionType: 'escalate' | 'close',
  remarks?: string
): Promise<ComplaintRecord> {
  const response = await fetch('/api/admin/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ complaintId, actionType, remarks }),
  });
  if (!response.ok) throw new Error('Failed to execute admin action');
  const result = await response.json();
  return result.complaint;
}

export async function fetchDeptComplaints(deptName: string): Promise<ComplaintRecord[]> {
  const response = await fetch(`/api/dept/complaints/${encodeURIComponent(deptName)}`);
  if (!response.ok) throw new Error('Failed to fetch department complaints');
  const result = await response.json();
  return result.complaints;
}

export async function updateDeptComplaint(
  complaintId: string,
  status: 'In Progress' | 'Resolved',
  remarks: string,
  resolutionDoc?: string
): Promise<ComplaintRecord> {
  const response = await fetch('/api/dept/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ complaintId, status, remarks, resolutionDoc }),
  });
  if (!response.ok) throw new Error('Failed to update complaint');
  const result = await response.json();
  return result.complaint;
}

export async function forwardDeptComplaint(
  complaintId: string,
  targetDepartment: string,
  remarks: string
): Promise<ComplaintRecord> {
  const response = await fetch('/api/dept/forward', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ complaintId, targetDepartment, remarks }),
  });
  if (!response.ok) throw new Error('Failed to forward complaint');
  const result = await response.json();
  return result.complaint;
}
