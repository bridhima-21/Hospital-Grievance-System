import React, { useState } from 'react';
import { Database, Key, HelpCircle, Terminal, FileCode, Search, Server } from 'lucide-react';

interface DBTable {
  name: string;
  purpose: string;
  columns: {
    name: string;
    type: string;
    constraints: string[];
    desc: string;
  }[];
  indexes: string[];
  ddl: string;
}

export default function SchemaViewer() {
  const [activeTable, setActiveTable] = useState<string>('complaints');

  const databaseTables: DBTable[] = [
    {
      name: "departments",
      purpose: "Master entity mapping hospital operating units, operational contacts, and SLA resolution baselines.",
      columns: [
        { name: "id", type: "SERIAL", constraints: ["PRIMARY KEY", "NOT NULL"], desc: "Auto-incrementing unique departmental token ID." },
        { name: "name", type: "VARCHAR(100)", constraints: ["UNIQUE", "NOT NULL"], desc: "Hospital department name (e.g. Radiology, Pharmacy, Security)." },
        { name: "escalation_email", type: "VARCHAR(255)", constraints: ["NOT NULL"], desc: "Chief administrator or departmental head destination email for alerts." },
        { name: "sla_hours", type: "INT", constraints: ["NOT NULL", "DEFAULT 48"], desc: "Permissible resolution threshold window in hours before priority escalate triggers." },
        { name: "created_at", type: "TIMESTAMP WITH TIME ZONE", constraints: ["DEFAULT NOW()"], desc: "Creation trace record timestamp." }
      ],
      indexes: [
        "CREATE UNIQUE INDEX idx_departments_name ON departments(name);"
      ],
      ddl: `CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    escalation_email VARCHAR(255) NOT NULL,
    sla_hours INT NOT NULL DEFAULT 48,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`
    },
    {
      name: "complaints",
      purpose: "Main transactional entity storing raw complaint bodies, source channels, state markers, and prioritized dispatch routes.",
      columns: [
        { name: "id", type: "UUID", constraints: ["PRIMARY KEY", "DEFAULT gen_random_uuid()"], desc: "Globally unique identifier preventing system sequential guessing." },
        { name: "source", type: "VARCHAR(50)", constraints: ["NOT NULL"], desc: "Ingestion vehicle marker ('web', 'jansunwai', 'kiosk', 'qr', 'social_media')." },
        { name: "raw_text", type: "TEXT", constraints: ["NOT NULL"], desc: "Unstructured, original narrative submitted by patient." },
        { name: "masked_text", type: "TEXT", constraints: ["NULLABLE"], desc: "PII-sanitized text where phone numbers, names, Aadhaar details are masked." },
        { name: "submitter_contact", type: "VARCHAR(100)", constraints: ["NULLABLE"], desc: "Patient mobile, email, or profile handle for follow-up notifications." },
        { name: "status", type: "grievance_status", constraints: ["ENUM", "NOT NULL", "DEFAULT 'Pending'"], desc: "Current workflow state: 'Pending', 'In Progress', 'Resolved', 'Overdue'." },
        { name: "priority", type: "grievance_priority", constraints: ["ENUM", "NOT NULL", "DEFAULT 'Medium'"], desc: "Triage scale: 'Low', 'Medium', 'High', 'Critical'." },
        { name: "department_id", type: "INT", constraints: ["FOREIGN KEY references departments(id)", "ON DELETE SET NULL"], desc: "Link to active assigned department." },
        { name: "created_at", type: "TIMESTAMP WITH TIME ZONE", constraints: ["DEFAULT NOW()"], desc: "Initial ingestion timestamp." },
        { name: "updated_at", type: "TIMESTAMP WITH TIME ZONE", constraints: ["DEFAULT NOW()"], desc: "Latest state update trace timestamp." }
      ],
      indexes: [
        "CREATE INDEX idx_complaints_status_priority ON complaints(status, priority);",
        "CREATE INDEX idx_complaints_department ON complaints(department_id);",
        "CREATE INDEX idx_complaints_created ON complaints(created_at DESC);"
      ],
      ddl: `CREATE TABLE complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source VARCHAR(50) NOT NULL,
    raw_text TEXT NOT NULL,
    masked_text TEXT,
    submitter_contact VARCHAR(100),
    status grievance_status NOT NULL DEFAULT 'Pending',
    priority grievance_priority NOT NULL DEFAULT 'Medium',
    department_id INT REFERENCES departments(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`
    },
    {
      name: "ai_analysis_logs",
      purpose: "Rich metadata log holding structured analysis results, confidence quotients, semantic metrics, and duplicate flags.",
      columns: [
        { name: "id", type: "UUID", constraints: ["PRIMARY KEY"], desc: "Unique log record UUID." },
        { name: "complaint_id", type: "UUID", constraints: ["UNIQUE", "FOREIGN KEY references complaints(id)", "ON DELETE CASCADE"], desc: "Strict 1:1 binding to the parent transaction record." },
        { name: "category", type: "VARCHAR(100)", constraints: ["NOT NULL"], desc: "Automated category determined by model (e.g. 'Long Waiting Time')." },
        { name: "sentiment", type: "grievance_sentiment", constraints: ["ENUM", "NOT NULL"], desc: "Detected emotional polarity: 'Positive', 'Neutral', 'Negative'." },
        { name: "confidence_score", type: "NUMERIC(4,3)", constraints: ["NOT NULL"], desc: "Confidence ratio ranging from 0.000 to 1.000." },
        { name: "summary", type: "TEXT", constraints: ["NOT NULL"], desc: "Highly synthesized, operationally relevant summary of the raw feedback text." },
        { name: "keywords", type: "VARCHAR(100)[]", constraints: ["NOT NULL"], desc: "Array of extracted tag keywords enabling high-speed faceted searches." },
        { name: "alert_recommended", type: "BOOLEAN", constraints: ["NOT NULL", "DEFAULT FALSE"], desc: "Flag alerting admin that critical negligence or bribe claims are present." },
        { name: "duplicate_detected", type: "BOOLEAN", constraints: ["NOT NULL", "DEFAULT FALSE"], desc: "Indicates if an active identical complaint exists." },
        { name: "similar_complaint_id", type: "UUID", constraints: ["FOREIGN KEY references complaints(id)"], desc: "UUID link to initial identical parent record." },
        { name: "similarity_score", type: "NUMERIC(4,3)", constraints: ["NULLABLE"], desc: "L2 or Cosine distance metrics between comparison records." },
        { name: "raw_ai_payload", type: "JSONB", constraints: ["NOT NULL"], desc: "Full structured JSON payload received from Gemini model for regression audits." }
      ],
      indexes: [
        "CREATE INDEX idx_ai_analysis_sentiment ON ai_analysis_logs(sentiment);",
        "CREATE INDEX idx_ai_analysis_keywords ON ai_analysis_logs USING GIN(keywords);"
      ],
      ddl: `CREATE TABLE ai_analysis_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID UNIQUE REFERENCES complaints(id) ON DELETE CASCADE,
    category VARCHAR(100) NOT NULL,
    sentiment grievance_sentiment NOT NULL,
    confidence_score NUMERIC(4,3) NOT NULL,
    summary TEXT NOT NULL,
    keywords VARCHAR(100)[] NOT NULL,
    alert_recommended BOOLEAN NOT NULL DEFAULT FALSE,
    duplicate_detected BOOLEAN NOT NULL DEFAULT FALSE,
    similar_complaint_id UUID REFERENCES complaints(id) ON DELETE SET NULL,
    similarity_score NUMERIC(4,3),
    raw_ai_payload JSONB NOT NULL,
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`
    },
    {
      name: "critical_alerts",
      purpose: "Urgent notifications registry, logging target channels, delivery status, and administrator audit sign-off for P0 alerts.",
      columns: [
        { name: "id", type: "UUID", constraints: ["PRIMARY KEY"], desc: "Unique alert instance ID." },
        { name: "complaint_id", type: "UUID", constraints: ["FOREIGN KEY references complaints(id)", "ON DELETE CASCADE"], desc: "Link to triggering critical grievance." },
        { name: "recipient_email", type: "VARCHAR(255)", constraints: ["NOT NULL"], desc: "The executive email endpoint target of the dispatched P0 alert." },
        { name: "dispatch_channel", type: "VARCHAR(50)", constraints: ["NOT NULL"], desc: "Target messaging system ('sms', 'slack', 'email')." },
        { name: "dispatch_status", type: "VARCHAR(50)", constraints: ["NOT NULL"], desc: "Delivery status track ('sent', 'failed', 'acknowledged')." },
        { name: "dispatched_at", type: "TIMESTAMP WITH TIME ZONE", constraints: ["DEFAULT NOW()"], desc: "Dispatch timestamp log." },
        { name: "acknowledged_by_user_id", type: "INT", constraints: ["NULLABLE"], desc: "Link to staff user ID resolving the critical emergency." },
        { name: "acknowledged_at", type: "TIMESTAMP WITH TIME ZONE", constraints: ["NULLABLE"], desc: "Administrator acknowledgment trace timestamp." }
      ],
      indexes: [
        "CREATE INDEX idx_critical_alerts_status ON critical_alerts(dispatch_status);"
      ],
      ddl: `CREATE TABLE critical_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES complaints(id) ON DELETE CASCADE,
    recipient_email VARCHAR(255) NOT NULL,
    dispatch_channel VARCHAR(50) NOT NULL,
    dispatch_status VARCHAR(50) NOT NULL,
    dispatched_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    acknowledged_by_user_id INT,
    acknowledged_at TIMESTAMP WITH TIME ZONE
);`
    },
    {
      name: "grievance_audit_logs",
      purpose: "Immutable, write-once ledger storing changes in complaint workflow states and manual administrative reassignment events.",
      columns: [
        { name: "id", type: "BIGSERIAL", constraints: ["PRIMARY KEY"], desc: "Unique bigint transaction ID." },
        { name: "complaint_id", type: "UUID", constraints: ["FOREIGN KEY references complaints(id)", "ON DELETE CASCADE"], desc: "Parent complaint reference ID." },
        { name: "changed_by_user", type: "VARCHAR(150)", constraints: ["NOT NULL"], desc: "Auditable email or profile identifier of the updating staff user." },
        { name: "old_status", type: "grievance_status", constraints: ["NULLABLE"], desc: "Prior status of the complaint before this update event." },
        { name: "new_status", type: "grievance_status", constraints: ["NULLABLE"], desc: "Newly assigned status state." },
        { name: "action_taken", type: "TEXT", constraints: ["NOT NULL"], desc: "Operational comment or details explaining the update action." },
        { name: "created_at", type: "TIMESTAMP WITH TIME ZONE", constraints: ["DEFAULT NOW()"], desc: "Irreversible commit timestamp trace." }
      ],
      indexes: [
        "CREATE INDEX idx_audit_complaint ON grievance_audit_logs(complaint_id);"
      ],
      ddl: `CREATE TABLE grievance_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    complaint_id UUID NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    changed_by_user VARCHAR(150) NOT NULL,
    old_status grievance_status,
    new_status grievance_status,
    action_taken TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`
    }
  ];

  const currentTable = databaseTables.find(t => t.name === activeTable) || databaseTables[1];

  return (
    <div id="schema-viewer-container" className="space-y-6">
      {/* DB Core Parameters */}
      <div id="db-metadata-header" className="bg-theme-card border border-theme-border p-6 rounded-2xl flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
        <div className="flex gap-4 items-start">
          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-500 dark:text-emerald-400">
            <Server className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-theme-text font-display">PostgreSQL Relational Schema Specifications</h2>
            <p className="text-xs text-theme-muted mt-1 max-w-xl">
              Enterprise schema mapped with strong foreign key integrity constraints, advanced index configurations, 
              and immutable audit trails designed for high compliance data standards.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-[10px] font-mono">
          <span className="px-3 py-1 bg-theme-input rounded border border-theme-border text-theme-muted">DBMS: PostgreSQL v15+</span>
          <span className="px-3 py-1 bg-theme-input rounded border border-theme-border text-theme-muted">JSONB Enabled</span>
          <span className="px-3 py-1 bg-theme-input rounded border border-theme-border text-emerald-500 dark:text-emerald-400 font-semibold">PGVector Integrated</span>
        </div>
      </div>

      {/* Primary Schema Exploration Grid */}
      <div id="schema-explorer-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (Table selection list) */}
        <div id="schema-tables-sidebar" className="lg:col-span-4 space-y-3">
          <div className="p-3 bg-theme-card border border-theme-border rounded-lg">
            <h3 className="text-xs font-semibold text-theme-text uppercase tracking-wider font-display">Database Entities</h3>
            <p className="text-[10px] text-theme-muted font-mono mt-0.5">Click table to view schemas</p>
          </div>

          <div className="space-y-1.5">
            {databaseTables.map((table) => (
              <button
                key={table.name}
                id={`table-link-${table.name}`}
                onClick={() => setActiveTable(table.name)}
                className={`w-full text-left p-4 rounded-xl border transition-all flex justify-between items-center cursor-pointer ${
                  activeTable === table.name
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-sm'
                    : 'bg-theme-card/40 text-theme-muted border-theme-border/45 hover:bg-theme-input hover:text-theme-text'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Database className={`h-4 w-4 ${activeTable === table.name ? 'text-emerald-500 dark:text-emerald-400 animate-pulse' : 'text-theme-muted'}`} />
                  <div>
                    <span className="block font-mono text-xs font-semibold">{table.name}</span>
                    <span className="block text-[10px] text-theme-muted line-clamp-1 mt-0.5">{table.purpose}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Type Declarations details */}
          <div className="bg-theme-card/50 border border-theme-border p-4 rounded-xl space-y-2.5">
            <h4 className="text-[11px] font-semibold text-theme-text uppercase tracking-wider font-display">Custom Postgres Enums</h4>
            <div className="space-y-2 text-[10px] font-mono leading-relaxed">
              <div>
                <span className="text-emerald-500 dark:text-emerald-400">grievance_status:</span>
                <p className="text-theme-muted mt-0.5">('Pending', 'In Progress', 'Resolved', 'Overdue')</p>
              </div>
              <div>
                <span className="text-emerald-500 dark:text-emerald-400">grievance_priority:</span>
                <p className="text-theme-muted mt-0.5">('Low', 'Medium', 'High', 'Critical')</p>
              </div>
              <div>
                <span className="text-emerald-500 dark:text-emerald-400">grievance_sentiment:</span>
                <p className="text-theme-muted mt-0.5">('Positive', 'Neutral', 'Negative')</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (Schema structure and DDL) */}
        <div id="schema-details-panel" className="lg:col-span-8 bg-theme-card border border-theme-border rounded-xl overflow-hidden flex flex-col">
          <div className="bg-theme-input p-5 border-b border-theme-border flex justify-between items-center">
            <div>
              <span className="text-[10px] font-mono text-theme-muted uppercase tracking-widest">Active Table Schema</span>
              <h3 className="text-lg font-bold text-theme-text font-mono mt-0.5">{currentTable.name}</h3>
            </div>
            <div className="p-1.5 bg-theme-card rounded border border-theme-border text-[10px] font-mono text-theme-muted uppercase">
              RECORDS LOGGING ENTITY
            </div>
          </div>

          <div className="p-6 space-y-6 flex-1 overflow-y-auto">
            {/* Purpose */}
            <div className="space-y-1">
              <h4 className="text-[11px] font-semibold text-theme-muted uppercase tracking-wide">Table Purpose Statement</h4>
              <p className="text-xs text-theme-text leading-relaxed bg-theme-input p-3.5 rounded-lg border border-theme-border font-sans">
                {currentTable.purpose}
              </p>
            </div>

            {/* Columns Detail Matrix */}
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold text-theme-muted uppercase tracking-wide">Column Mapping & Integrity Specs</h4>
              <div className="border border-theme-border rounded-lg overflow-hidden bg-theme-input/40">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-theme-input text-[10px] font-mono text-theme-muted border-b border-theme-border uppercase">
                      <th className="p-3">Column Name</th>
                      <th className="p-3">Data Type</th>
                      <th className="p-3">Constraints</th>
                      <th className="p-3">Operational Purpose</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-theme-border/60 font-mono text-xs text-theme-text">
                    {currentTable.columns.map((col, idx) => (
                      <tr key={idx} className="hover:bg-theme-input/30 transition-colors">
                        <td className="p-3 text-emerald-500 dark:text-emerald-400 font-semibold">{col.name}</td>
                        <td className="p-3 text-indigo-500 dark:text-indigo-400 text-[11px]">{col.type}</td>
                        <td className="p-3 text-[10px] flex flex-wrap gap-1">
                          {col.constraints.map((c, i) => (
                            <span key={i} className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              c.includes('PRIMARY') ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                              c.includes('FOREIGN') ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                              'bg-theme-input text-theme-muted border border-theme-border'
                            }`}>
                              {c}
                            </span>
                          ))}
                        </td>
                        <td className="p-3 text-[11px] text-theme-muted font-sans leading-relaxed">{col.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Performance Indexes */}
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold text-theme-muted uppercase tracking-wide">Performance Indices & Hash Filters</h4>
              <div className="bg-theme-input border border-theme-border rounded-lg p-4 space-y-1.5 font-mono text-[11px] text-emerald-500 dark:text-emerald-400">
                {currentTable.indexes.length > 0 ? (
                  currentTable.indexes.map((idx, i) => <code key={i} className="block">{idx}</code>)
                ) : (
                  <span className="text-theme-muted">No custom non-PK indexes declared for this table.</span>
                )}
              </div>
            </div>

            {/* Production SQL DDL code representation */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <h4 className="text-[11px] font-semibold text-theme-muted uppercase tracking-wide">SQL DDL Schema Blueprint</h4>
                <span className="text-[9px] font-mono text-theme-muted uppercase">production-schema-spec</span>
              </div>
              <div className="rounded-lg overflow-hidden border border-theme-border bg-theme-input relative font-mono text-xs">
                <pre className="p-4 overflow-x-auto text-emerald-400 dark:text-emerald-400 leading-relaxed whitespace-pre font-mono text-[11px]">
                  <code>{currentTable.ddl}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
