import React, { useState } from 'react';
import { Terminal, Shield, Key, Eye, FileJson, Check, Clipboard } from 'lucide-react';

interface APIEndpoint {
  method: 'GET' | 'POST' | 'PATCH';
  url: string;
  summary: string;
  auth: 'Public' | 'Bearer JWT Required' | 'Admin Scope Required';
  queryParams?: { name: string; type: string; desc: string; required: boolean }[];
  requestBody?: string;
  responseSuccess: string;
  statusCodes: { code: number; desc: string }[];
}

export default function ApiDocs() {
  const [activeEndpointIdx, setActiveEndpointIdx] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);

  const endpoints: APIEndpoint[] = [
    {
      method: 'POST',
      url: '/api/v1/grievance/submit',
      summary: 'Public grievance intake endpoint. Accepts payloads from portals, SMS bridges, mobile apps, and QR codes.',
      auth: 'Public',
      requestBody: `{
  "source": "qr_code", // "web" | "jansunwai" | "kiosk" | "qr_code" | "social"
  "raw_text": "Waited 4 hours for my blood test results at counter 3, staff was unhelpful.",
  "submitter_contact": "+91-9876543210" // Optional, for WhatsApp/SMS status loops
}`,
      responseSuccess: `{
  "status": "success",
  "complaint_id": "8cf552a1-fa44-42b7-88f1-52a19fa442b7",
  "tracking_id": "GRV-22B7-9FA4",
  "message": "Grievance ingested and queued for intelligent analysis pipeline.",
  "estimated_resolution": "2026-07-21T04:12:36Z"
}`,
      statusCodes: [
        { code: 201, desc: 'Created. Grievance committed and asynchronous workflow initiated.' },
        { code: 400, desc: 'Bad Request. Missing raw_text or invalid channel source field.' },
        { code: 422, desc: 'Unprocessable Entity. Structural validation failed (Pydantic validation check).' }
      ]
    },
    {
      method: 'GET',
      url: '/api/v1/grievance/list',
      summary: 'Securely retrieves paginated list of complaints. Includes rich administrative criteria filtering.',
      auth: 'Bearer JWT Required',
      queryParams: [
        { name: 'page', type: 'Integer', desc: 'Active pagination page index (default: 1)', required: false },
        { name: 'limit', type: 'Integer', desc: 'Total items to retrieve per page (default: 20, max: 100)', required: false },
        { name: 'department_id', type: 'Integer', desc: 'Filter complaints assigned to specific department ID', required: false },
        { name: 'priority', type: 'String', desc: 'Filter by priority enum (Low, Medium, High, Critical)', required: false },
        { name: 'status', type: 'String', desc: 'Filter by workflow state (Pending, In Progress, Resolved, Overdue)', required: false }
      ],
      responseSuccess: `{
  "items": [
    {
      "id": "8cf552a1-fa44-42b7-88f1-52a19fa442b7",
      "tracking_id": "GRV-22B7-9FA4",
      "source": "qr_code",
      "status": "Pending",
      "priority": "High",
      "created_at": "2026-07-19T04:12:36Z",
      "department": {
        "id": 3,
        "name": "OPD Clinics"
      }
    }
  ],
  "total": 1248,
  "page": 1,
  "limit": 20,
  "pages_count": 63
}`,
      statusCodes: [
        { code: 200, desc: 'Success. Filtered list loaded.' },
        { code: 401, desc: 'Unauthorized. Missing, malformed, or expired Bearer token.' },
        { code: 403, desc: 'Forbidden. Insufficient roles/scope for record evaluation.' }
      ]
    },
    {
      method: 'GET',
      url: '/api/v1/grievance/{id}',
      summary: 'Inspects a detailed grievance report including masked content, full AI logs, and historical audit trail traces.',
      auth: 'Bearer JWT Required',
      responseSuccess: `{
  "id": "8cf552a1-fa44-42b7-88f1-52a19fa442b7",
  "tracking_id": "GRV-22B7-9FA4",
  "source": "qr_code",
  "raw_text": "Waited 4 hours for my blood test results at counter 3, staff was unhelpful.",
  "status": "Pending",
  "priority": "High",
  "created_at": "2026-07-19T04:12:36Z",
  "department": {
    "id": 3,
    "name": "OPD Clinics"
  },
  "ai_analysis": {
    "category": "Excessive Waiting (Diagnostics)",
    "sentiment": "Negative",
    "confidence": 0.945,
    "summary": "Patient reports extreme blood test delay at counter 3 with a lack of staff support.",
    "keywords": ["blood test", "delay", "staff support", "counter 3"],
    "alert_recommended": false
  },
  "audit_trail": [
    {
      "id": 1045,
      "changed_by_user": "system_pipeline",
      "old_status": null,
      "new_status": "Pending",
      "action_taken": "Automated ingestion pipeline classified and registered.",
      "created_at": "2026-07-19T04:12:38Z"
    }
  ]
}`,
      statusCodes: [
        { code: 200, desc: 'Success. Full report loaded.' },
        { code: 401, desc: 'Unauthorized. Access token rejected.' },
        { code: 404, desc: 'Not Found. Complaint UUID does not exist in PostgreSQL main index.' }
      ]
    },
    {
      method: 'PATCH',
      url: '/api/v1/grievance/{id}/status',
      summary: 'Manually transitions workflow status or overrides routed department assignments. Commits immutable audit log.',
      auth: 'Bearer JWT Required',
      requestBody: `{
  "status": "In Progress", // Optional status transition
  "department_id": 4,     // Optional manual rerouting override
  "action_comment": "Assigned specialized clinical team to audit counter 3 workflows."
}`,
      responseSuccess: `{
  "status": "success",
  "message": "Grievance status committed successfully.",
  "updated_record": {
    "id": "8cf552a1-fa44-42b7-88f1-52a19fa442b7",
    "status": "In Progress",
    "department_id": 4,
    "updated_at": "2026-07-19T04:30:11Z"
  }
}`,
      statusCodes: [
        { code: 200, desc: 'Success. Status update and audit row committed in database.' },
        { code: 400, desc: 'Bad Request. Invalid status transitioning or inactive department target.' },
        { code: 401, desc: 'Unauthorized.' },
        { code: 404, desc: 'Not Found. Target grievance UUID does not exist.' }
      ]
    }
  ];

  const activeEndpoint = endpoints[activeEndpointIdx];

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div id="api-docs-container" className="space-y-6">
      {/* OpenAPI Catalog Header */}
      <div id="api-header" className="bg-theme-card border border-theme-border p-6 rounded-2xl flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
        <div>
          <h2 className="text-lg font-bold text-theme-text font-display flex items-center gap-2">
            <Terminal className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
            FastAPI REST API Catalog Specification
          </h2>
          <p className="text-xs text-theme-muted mt-1 max-w-xl">
            Fully typed OpenAPI (v3.0.3) specifications tailored for direct integration by frontend engineers. 
            Features standard JSON payloads, parameter filters, and granular HTTP response criteria.
          </p>
        </div>
        <div className="flex gap-2 text-xs font-mono shrink-0">
          <span className="px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20">
            OpenAPI Specs Approved
          </span>
        </div>
      </div>

      <div id="api-main-layout" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Endpoint Navigation (Left Column) */}
        <div id="api-navigation" className="lg:col-span-4 space-y-2">
          <div className="p-3 bg-theme-card border border-theme-border rounded-lg">
            <h3 className="text-xs font-semibold text-theme-muted uppercase tracking-wider font-display">Module #6 Endpoints</h3>
            <p className="text-[10px] text-theme-muted font-mono mt-0.5">REST interface operations</p>
          </div>

          <div className="space-y-1.5">
            {endpoints.map((ep, idx) => {
              const isActive = idx === activeEndpointIdx;
              const isPost = ep.method === 'POST';
              const isPatch = ep.method === 'PATCH';
              return (
                <button
                  key={idx}
                  id={`ep-link-${idx}`}
                  onClick={() => setActiveEndpointIdx(idx)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex flex-col gap-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-sm'
                      : 'bg-theme-card/40 text-theme-muted border-theme-border/45 hover:bg-theme-input hover:text-theme-text'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold font-mono tracking-wider ${
                      isPost ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400' :
                      isPatch ? 'bg-orange-500/10 text-orange-400' :
                      'bg-sky-500/10 text-sky-400'
                    }`}>
                      {ep.method}
                    </span>
                    <span className="font-mono text-xs font-bold text-theme-text truncate">{ep.url}</span>
                  </div>
                  <p className="text-[10px] text-theme-muted line-clamp-1 font-sans">{ep.summary}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Endpoint Details Panel (Right Column) */}
        <div id="api-details-panel" className="lg:col-span-8 bg-theme-card border border-theme-border rounded-xl overflow-hidden flex flex-col">
          <div className="bg-theme-input p-5 border-b border-theme-border flex justify-between items-center shrink-0">
            <div className="flex items-center gap-3">
              <span className={`px-2.5 py-1 rounded text-xs font-black font-mono ${
                activeEndpoint.method === 'POST' ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20' :
                activeEndpoint.method === 'PATCH' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                'bg-sky-500/10 text-sky-400 border border-sky-500/20'
              }`}>
                {activeEndpoint.method}
              </span>
              <span className="font-mono text-base font-bold text-theme-text">{activeEndpoint.url}</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono text-theme-muted">
              <Shield className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
              <span>{activeEndpoint.auth}</span>
            </div>
          </div>

          <div className="p-6 space-y-6 flex-1 overflow-y-auto">
            {/* Summary */}
            <p className="text-xs text-theme-text font-sans leading-relaxed">
              {activeEndpoint.summary}
            </p>

            {/* Query parameters (If present) */}
            {activeEndpoint.queryParams && (
              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold text-theme-muted uppercase tracking-wide">Query Parameters</h4>
                <div className="border border-theme-border rounded-lg overflow-hidden bg-theme-input/40">
                  <table className="w-full text-left border-collapse font-mono text-xs text-theme-text">
                    <thead>
                      <tr className="bg-theme-input text-[10px] text-theme-muted border-b border-theme-border">
                        <th className="p-3">Parameter</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Requirement</th>
                        <th className="p-3">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-theme-border/60 text-[11px]">
                      {activeEndpoint.queryParams.map((qp, idx) => (
                        <tr key={idx} className="hover:bg-theme-input/20">
                          <td className="p-3 text-emerald-500 dark:text-emerald-400 font-bold">{qp.name}</td>
                          <td className="p-3 text-theme-muted">{qp.type}</td>
                          <td className="p-3">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${qp.required ? 'bg-red-500/10 text-red-400' : 'bg-theme-input text-theme-muted border border-theme-border'}`}>
                              {qp.required ? 'REQUIRED' : 'OPTIONAL'}
                            </span>
                          </td>
                          <td className="p-3 text-theme-muted font-sans">{qp.desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Request Body payload */}
            {activeEndpoint.requestBody && (
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <h4 className="text-[11px] font-semibold text-theme-muted uppercase tracking-wide">Request Schema Interface</h4>
                  <span className="text-[10px] font-mono text-theme-muted">application/json</span>
                </div>
                <div className="rounded-lg overflow-hidden border border-theme-border bg-theme-input relative">
                  <pre className="p-4 overflow-x-auto text-emerald-500 dark:text-emerald-400 leading-relaxed font-mono text-[11px] max-h-[180px]">
                    <code>{activeEndpoint.requestBody}</code>
                  </pre>
                </div>
              </div>
            )}

            {/* Response Success payload */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <h4 className="text-[11px] font-semibold text-theme-muted uppercase tracking-wide">Success Response Body (200/201 Success)</h4>
                <button
                  onClick={() => copyToClipboard(activeEndpoint.responseSuccess)}
                  className="px-2 py-1 bg-theme-input hover:bg-theme-input/85 rounded text-[10px] font-mono text-theme-muted hover:text-theme-text transition-colors flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Clipboard className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy Response'}
                </button>
              </div>
              <div className="rounded-lg overflow-hidden border border-theme-border bg-theme-input relative">
                <pre className="p-4 overflow-x-auto text-emerald-500 dark:text-emerald-400 leading-relaxed font-mono text-[11px] max-h-[300px]">
                  <code>{activeEndpoint.responseSuccess}</code>
                </pre>
              </div>
            </div>

            {/* Status Codes */}
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold text-theme-muted uppercase tracking-wide font-sans">HTTP Response Diagnostics</h4>
              <div className="border border-theme-border rounded-lg overflow-hidden bg-theme-input/40 divide-y divide-theme-border/60">
                {activeEndpoint.statusCodes.map((sc, idx) => (
                  <div key={idx} className="p-3 flex items-center gap-4 text-xs">
                    <span className={`px-2 py-0.5 rounded font-bold font-mono text-[11px] ${
                      sc.code < 300 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                    }`}>
                      {sc.code}
                    </span>
                    <span className="text-theme-text font-sans leading-relaxed">{sc.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
