import React, { useState } from 'react';
import { mockComplaints, simulateAIPipeline } from '../data/blueprintData';
import { ComplaintAnalysis } from '../types';
import { 
  Play, Sparkles, ShieldAlert, Cpu, Database, Send, 
  Terminal, RefreshCw, FileCode, CheckCircle, Info, ShieldCheck
} from 'lucide-react';

export default function GrievanceSandbox() {
  const [inputText, setInputText] = useState<string>(mockComplaints[0].text);
  const [inputChannel, setInputChannel] = useState<string>(mockComplaints[0].channel);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [pipelineStep, setPipelineStep] = useState<number>(0);
  const [analysisResult, setAnalysisResult] = useState<ComplaintAnalysis | null>(null);
  const [sandboxTab, setSandboxTab] = useState<'analytics' | 'api' | 'sql'>('analytics');
  const [maskedPreview, setMaskedPreview] = useState<string>('');

  const loadPreset = (preset: { text: string; channel: string }) => {
    setInputText(preset.text);
    setInputChannel(preset.channel);
    setAnalysisResult(null);
    setPipelineStep(0);
    setMaskedPreview('');
  };

  const handleSimulate = () => {
    if (!inputText.trim()) return;
    setIsProcessing(true);
    setPipelineStep(1);
    setAnalysisResult(null);

    // Step 1: Preprocessing & PII Masking
    setTimeout(() => {
      // Regex to mask phone numbers or numeric identifiers resembling Aadhaar/cards
      let masked = inputText;
      // Mask phone numbers
      masked = masked.replace(/(\+?\d{1,2}[- ]?)?\d{10}/g, "[PHONE MASKED]");
      // Mask bribe/currency values partially if desired, but keep raw text. Mask generic 12 digit Aadhaar.
      masked = masked.replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, "[AADHAAR MASKED]");
      setMaskedPreview(masked);
      setPipelineStep(2);

      // Step 2: Gemini Prompt Assembly
      setTimeout(() => {
        setPipelineStep(3);

        // Step 3: LLM Inference Output
        setTimeout(() => {
          const result = simulateAIPipeline(inputText);
          setAnalysisResult(result);
          setPipelineStep(4);

          // Step 4: Postgres Similarity Check & Transaction committing
          setTimeout(() => {
            setPipelineStep(5);
            setIsProcessing(false);
          }, 800);
        }, 1200);
      }, 700);
    }, 600);
  };

  // Generate simulated raw FastAPI HTTP payload
  const getApiRequestJson = () => {
    return JSON.stringify({
      source: inputChannel.toLowerCase().replace(/\s+/g, '_'),
      raw_text: inputText,
      submitter_contact: "+91-XXXXXXXXXX"
    }, null, 2);
  };

  const getApiResponseJson = () => {
    if (!analysisResult) return 'Run simulation to view endpoint response...';
    return JSON.stringify({
      status: "success",
      complaint_id: "c8b418f7-fc9e-4e89-8d1e-8418ff246e7b",
      tracking_id: "GRV-2026-F91A2",
      ingested_channel: inputChannel.toLowerCase().replace(/\s+/g, '_'),
      masked_content: maskedPreview,
      ai_triage: {
        category: analysisResult.category,
        assigned_department: analysisResult.department,
        priority: analysisResult.priority,
        sentiment: analysisResult.sentiment,
        confidence: analysisResult.confidenceScore,
        auto_escalate_alert: analysisResult.alertRecommended,
        executive_summary: analysisResult.summary,
        keywords_extracted: analysisResult.keywords
      },
      system_meta: {
        api_version: "v1.2.0",
        inference_latency_ms: 1840,
        db_transaction_status: "COMMITTED"
      }
    }, null, 2);
  };

  // Generate simulated DML insertions
  const getSqlDml = () => {
    if (!analysisResult) return '-- Run simulation to view SQL inserts...';
    const complaintId = "c8b418f7-fc9e-4e89-8d1e-8418ff246e7b";
    const deptIdMap: Record<string, number> = {
      "Radiology": 1, "Pharmacy": 2, "OPD": 3, "Inpatient Ward": 4, 
      "Emergency": 5, "Finance & Billing": 6, "Administration": 7, "Sanitation": 8, "Security": 9
    };
    const deptId = deptIdMap[analysisResult.department] || 7;
    const keywordsFormatted = `{${analysisResult.keywords.map(k => `"${k}"`).join(',')}}`;

    let sql = `-- Step 1: Register Core Grievance
INSERT INTO complaints (
    id, 
    source, 
    raw_text, 
    masked_text, 
    submitter_contact, 
    status, 
    priority, 
    department_id, 
    created_at
) VALUES (
    '${complaintId}'::uuid, 
    '${inputChannel.toLowerCase().replace(/\s+/g, '_')}', 
    '${inputText.replace(/'/g, "''")}', 
    '${maskedPreview.replace(/'/g, "''")}', 
    '+91-9876543210', 
    'Pending', 
    '${analysisResult.priority}'::grievance_priority, 
    ${deptId}, 
    NOW()
);\n\n`;

    sql += `-- Step 2: Log Asynchronous Structured AI Triage Metadata
INSERT INTO ai_analysis_logs (
    id, 
    complaint_id, 
    category, 
    sentiment, 
    confidence_score, 
    summary, 
    keywords, 
    alert_recommended, 
    duplicate_detected, 
    raw_ai_payload, 
    processed_at
) VALUES (
    gen_random_uuid(), 
    '${complaintId}'::uuid, 
    '${analysisResult.category}', 
    '${analysisResult.sentiment}'::grievance_sentiment, 
    ${analysisResult.confidenceScore}, 
    '${analysisResult.summary.replace(/'/g, "''")}', 
    '${keywordsFormatted}', 
    ${analysisResult.alertRecommended ? 'TRUE' : 'FALSE'}, 
    FALSE, 
    '{"model": "gemini-2.5-flash", "temperature": 0.1, "raw": "..."}'::jsonb, 
    NOW()
);\n\n`;

    if (analysisResult.alertRecommended) {
      sql += `-- Step 3: Trigger High Priority Administrator Alert
INSERT INTO critical_alerts (
    id, 
    complaint_id, 
    recipient_email, 
    dispatch_channel, 
    dispatch_status, 
    dispatched_at
) VALUES (
    gen_random_uuid(), 
    '${complaintId}'::uuid, 
    'vigilance_officer@hospital.gov', 
    'email_and_slack', 
    'sent', 
    NOW()
);`;
    }

    return sql;
  };

  return (
    <div id="sandbox-container" className="space-y-6">
      {/* Intro Header */}
      <div id="sandbox-header" className="bg-theme-card border border-theme-border p-6 rounded-2xl flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
        <div>
          <h2 className="text-lg font-bold text-theme-text font-display flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
            AI Pipeline Sandbox Simulator
          </h2>
          <p className="text-xs text-theme-muted mt-1 max-w-2xl">
            Experience Module #6's core automated engine. Load sample hospital feedback or input a custom grievance, 
            run the pipeline, and inspect the immediate REST response and target PostgreSQL insertions.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-full text-[11px] font-mono font-medium bg-theme-input text-theme-muted flex items-center gap-1.5 border border-theme-border">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            FastAPI Pipeline Online
          </span>
        </div>
      </div>

      <div id="sandbox-layout" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input panel (Left column) */}
        <div id="sandbox-input-panel" className="lg:col-span-5 space-y-4">
          <div className="bg-theme-card border border-theme-border p-5 rounded-xl space-y-4">
            <h3 className="text-xs font-semibold text-theme-text uppercase tracking-wider font-display">1. Load Mock Channel Ingestion</h3>
            <div id="presets-container" className="flex flex-wrap gap-2">
              {mockComplaints.map((item) => (
                <button
                  key={item.id}
                  onClick={() => loadPreset(item)}
                  className="px-2.5 py-1.5 bg-theme-input/80 hover:bg-theme-input border border-theme-border rounded-lg text-[11px] text-theme-text font-sans transition-colors text-left truncate max-w-full"
                >
                  <span className="block text-[8px] uppercase tracking-wider text-theme-muted font-mono">{item.channel}</span>
                  {item.text.length > 40 ? item.text.substring(0, 40) + '...' : item.text}
                </button>
              ))}
            </div>

            <div className="border-t border-theme-border/60 pt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-theme-muted uppercase tracking-wide mb-1.5">Feedback Channel</label>
                <select
                  value={inputChannel}
                  onChange={(e) => setInputChannel(e.target.value)}
                  className="w-full bg-theme-input border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text focus:outline-none focus:border-emerald-500"
                >
                  <option>Hospital Grievance Portal</option>
                  <option>Jansunwai Portal</option>
                  <option>QR Code Feedback</option>
                  <option>Online Complaint Submissions</option>
                  <option>Social Media Mention</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-theme-muted uppercase tracking-wide mb-1.5">Complaint/Feedback Text</label>
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  rows={4}
                  placeholder="Enter medical grievance..."
                  className="w-full bg-theme-input border border-theme-border rounded-lg p-3 text-xs text-theme-text focus:outline-none focus:border-emerald-500 resize-none font-sans leading-relaxed"
                />
              </div>
            </div>

            <button
              onClick={handleSimulate}
              disabled={isProcessing}
              className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {isProcessing ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              {isProcessing ? 'Processing through AI Pipeline...' : 'Run Automated Pipeline'}
            </button>
          </div>

          {/* Step-by-Step Status Flow */}
          <div className="bg-theme-card border border-theme-border p-5 rounded-xl space-y-3">
            <h3 className="text-xs font-semibold text-theme-text uppercase tracking-wider font-display">Pipeline Flow Trace</h3>
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  pipelineStep >= 1 ? 'bg-emerald-500 text-white' : 'bg-theme-input text-theme-muted'
                }`}>1</span>
                <div>
                  <p className="text-xs font-medium text-theme-text">PII Sanitation & Scrubbing</p>
                  <p className="text-[10px] text-theme-muted font-mono">Regex phone/aadhaar filters</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  pipelineStep >= 2 ? 'bg-emerald-500 text-white' : 'bg-theme-input text-theme-muted'
                }`}>2</span>
                <div>
                  <p className="text-xs font-medium text-theme-text">Structured Context Injection</p>
                  <p className="text-[10px] text-theme-muted font-mono">Assembling static schema prompt</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  pipelineStep >= 3 ? 'bg-emerald-500 text-white' : 'bg-theme-input text-theme-muted'
                }`}>3</span>
                <div>
                  <p className="text-xs font-medium text-theme-text">Gemini LLM Inference</p>
                  <p className="text-[10px] text-theme-muted font-mono">Parsing JSON classification schema</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  pipelineStep >= 4 ? 'bg-emerald-500 text-white' : 'bg-theme-input text-theme-muted'
                }`}>4</span>
                <div>
                  <p className="text-xs font-medium text-theme-text">Postgres Duplicate Scan</p>
                  <p className="text-[10px] text-theme-muted font-mono">Trigram similarity query check</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  pipelineStep >= 5 ? 'bg-emerald-500 text-white' : 'bg-theme-input text-theme-muted'
                }`}>5</span>
                <div>
                  <p className="text-xs font-medium text-theme-text">DB Insert & Outbound P0 Hook</p>
                  <p className="text-[10px] text-theme-muted font-mono">Triggering Celery alert dispatcher</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Results Panel (Right column) */}
        <div id="sandbox-results-panel" className="lg:col-span-7 bg-theme-card border border-theme-border rounded-xl overflow-hidden flex flex-col min-h-[500px]">
          {/* Inner Navigation tabs */}
          <div className="bg-theme-card border-b border-theme-border px-4 py-2 flex justify-between items-center shrink-0">
            <div className="flex gap-1">
              <button
                onClick={() => setSandboxTab('analytics')}
                className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all ${
                  sandboxTab === 'analytics' ? 'bg-theme-input text-emerald-500 dark:text-emerald-400' : 'text-theme-muted hover:text-theme-text'
                }`}
              >
                <Cpu className="h-3.5 w-3.5 inline mr-1" />
                AI Triage Details
              </button>
              <button
                onClick={() => setSandboxTab('api')}
                className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all ${
                  sandboxTab === 'api' ? 'bg-theme-input text-emerald-500 dark:text-emerald-400' : 'text-theme-muted hover:text-theme-text'
                }`}
              >
                <FileCode className="h-3.5 w-3.5 inline mr-1" />
                FastAPI REST Payload
              </button>
              <button
                onClick={() => setSandboxTab('sql')}
                className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all ${
                  sandboxTab === 'sql' ? 'bg-theme-input text-emerald-500 dark:text-emerald-400' : 'text-theme-muted hover:text-theme-text'
                }`}
              >
                <Database className="h-3.5 w-3.5 inline mr-1" />
                PostgreSQL DML Logs
              </button>
            </div>
            <Terminal className="h-4 w-4 text-theme-muted" />
          </div>

          {/* Tab Contents */}
          <div className="p-6 flex-1 overflow-y-auto">
            {!analysisResult && !isProcessing && (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-theme-muted space-y-3">
                <Sparkles className="h-10 w-10 text-theme-muted animate-pulse" />
                <div>
                  <p className="text-xs font-semibold text-theme-text font-display">Awaiting Pipeline Execution</p>
                  <p className="text-[11px] text-theme-muted max-w-sm mt-1">
                    Select a preset or type a customized complaint text, then click the "Run Automated Pipeline" trigger.
                  </p>
                </div>
              </div>
            )}

            {isProcessing && (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-theme-muted space-y-4">
                <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin" />
                <div>
                  <p className="text-xs font-medium font-mono text-theme-text">Executing Asynchronous Pipeline worker...</p>
                  <p className="text-[10px] text-theme-muted mt-1">Analyzing NLP structures, querying database tables, and fetching schemas</p>
                </div>
              </div>
            )}

            {analysisResult && !isProcessing && (
              <div className="space-y-6">
                {sandboxTab === 'analytics' && (
                  <div className="space-y-6">
                    {/* Urgency Alert Flag */}
                    {analysisResult.alertRecommended && (
                      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 flex gap-3 items-start animate-pulse">
                        <ShieldAlert className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-semibold text-red-400 font-display">P0 Alert System Triggered</h4>
                          <p className="text-[11px] text-red-300 mt-1">
                            {analysisResult.alertReason || "Bribery / corruption allegations or extreme facilities neglect flagged. Celery has dispatced alerts."}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Metadata Badges */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="bg-theme-input p-3 rounded-lg border border-theme-border">
                        <span className="block text-[9px] uppercase tracking-wider text-theme-muted font-mono">Category</span>
                        <span className="block text-xs font-semibold text-theme-text mt-1 truncate">{analysisResult.category}</span>
                      </div>
                      <div className="bg-theme-input p-3 rounded-lg border border-theme-border">
                        <span className="block text-[9px] uppercase tracking-wider text-theme-muted font-mono">Routed Department</span>
                        <span className="block text-xs font-semibold text-theme-text mt-1">{analysisResult.department}</span>
                      </div>
                      <div className="bg-theme-input p-3 rounded-lg border border-theme-border">
                        <span className="block text-[9px] uppercase tracking-wider text-theme-muted font-mono">Priority</span>
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mt-1 ${
                          analysisResult.priority === 'Critical' ? 'bg-red-500/10 text-red-500' :
                          analysisResult.priority === 'High' ? 'bg-orange-500/10 text-orange-500' :
                          analysisResult.priority === 'Medium' ? 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400' :
                          'bg-theme-input text-theme-muted'
                        }`}>
                          {analysisResult.priority}
                        </span>
                      </div>
                      <div className="bg-theme-input p-3 rounded-lg border border-theme-border">
                        <span className="block text-[9px] uppercase tracking-wider text-theme-muted font-mono">Sentiment</span>
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mt-1 ${
                          analysisResult.sentiment === 'Negative' ? 'bg-red-500/10 text-red-500' :
                          analysisResult.sentiment === 'Positive' ? 'bg-emerald-500/10 text-emerald-500' :
                          'bg-theme-input text-theme-muted'
                        }`}>
                          {analysisResult.sentiment}
                        </span>
                      </div>
                    </div>

                    {/* Confidence Indicator */}
                    <div className="bg-theme-input p-4 rounded-lg border border-theme-border">
                      <div className="flex justify-between text-[10px] font-mono mb-1">
                        <span className="text-theme-muted">LLM PARSING CONFIDENCE SCORE</span>
                        <span className="text-emerald-500 font-semibold">{(analysisResult.confidenceScore * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-theme-card h-1.5 rounded-full overflow-hidden border border-theme-border">
                        <div 
                          className="bg-emerald-500 h-full rounded-full transition-all duration-1000" 
                          style={{ width: `${analysisResult.confidenceScore * 100}%` }}
                        />
                      </div>
                    </div>

                    {/* Operational Summary */}
                    <div className="space-y-1">
                      <h4 className="text-[11px] font-semibold text-theme-muted uppercase tracking-wide">Automated Executive Summary</h4>
                      <p className="bg-theme-input p-3 rounded-lg border border-theme-border text-xs text-theme-text leading-relaxed font-sans">
                        {analysisResult.summary}
                      </p>
                    </div>

                    {/* Keywords Extraction */}
                    <div className="space-y-1.5">
                      <h4 className="text-[11px] font-semibold text-theme-muted uppercase tracking-wide">Extracted Token Keywords</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {analysisResult.keywords.map((kw, i) => (
                          <span key={i} className="px-2 py-1 bg-theme-input rounded border border-theme-border text-[10px] font-mono text-emerald-500 dark:text-emerald-400">
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* PII Masking Preview */}
                    <div className="bg-theme-input/40 p-4 rounded-lg border border-theme-border border-dashed space-y-2">
                      <h4 className="text-[10px] font-mono text-theme-muted flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                        HIPAA COMPLIANT PII MASKING PREVIEW
                      </h4>
                      <p className="text-xs text-theme-muted leading-relaxed italic">
                        "{maskedPreview}"
                      </p>
                    </div>
                  </div>
                )}

                {sandboxTab === 'api' && (
                  <div className="space-y-4 font-mono text-[11px]">
                    <div className="space-y-1">
                      <p className="text-theme-muted font-semibold text-xs flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-emerald-500 text-white rounded text-[9px] font-bold">POST</span>
                        /api/v1/grievance/submit
                      </p>
                      <pre className="bg-theme-input p-4 rounded-lg border border-theme-border text-emerald-500 dark:text-emerald-400 overflow-x-auto max-h-[160px]">
                        <code>{getApiRequestJson()}</code>
                      </pre>
                    </div>
                    <div className="space-y-1">
                      <p className="text-theme-muted font-semibold text-xs flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-theme-input text-theme-muted rounded text-[9px] font-bold">201 CREATED</span>
                        Endpoint Output Response Payload
                      </p>
                      <pre className="bg-theme-input p-4 rounded-lg border border-theme-border text-teal-600 dark:text-teal-400 overflow-x-auto max-h-[300px]">
                        <code>{getApiResponseJson()}</code>
                      </pre>
                    </div>
                  </div>
                )}

                {sandboxTab === 'sql' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-mono text-theme-muted">TRANSACTION ISOLATION LEVEL: READ COMMITTED</span>
                      <span className="text-[10px] font-mono text-emerald-500">PostgreSQL v16.3 Compatible</span>
                    </div>
                    <pre className="bg-theme-input p-4 rounded-lg border border-theme-border font-mono text-[11px] text-emerald-500 dark:text-emerald-400 overflow-x-auto max-h-[420px] leading-relaxed">
                      <code>{getSqlDml()}</code>
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
