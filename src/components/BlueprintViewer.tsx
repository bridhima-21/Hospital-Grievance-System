import React, { useState } from 'react';
import { blueprintTasks } from '../data/blueprintData';
import { FileText, Clipboard, Check, ChevronDown, ChevronRight, BookOpen, AlertTriangle } from 'lucide-react';

export default function BlueprintViewer() {
  const [activeTaskIndex, setActiveTaskIndex] = useState<number>(0);
  const [copiedSectionIndex, setCopiedSectionIndex] = useState<number | null>(null);

  const currentTask = blueprintTasks[activeTaskIndex];

  const handleCopyCode = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedSectionIndex(index);
    setTimeout(() => setCopiedSectionIndex(null), 2000);
  };

  return (
    <div id="blueprint-viewer-container" className="grid grid-cols-1 lg:grid-cols-4 gap-8">
      {/* Sidebar Task Selector */}
      <div id="blueprint-sidebar" className="lg:col-span-1 space-y-2">
        <div id="sidebar-header" className="p-3 bg-theme-card border border-theme-border rounded-lg mb-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-theme-muted font-display">Architectural Artifacts</h3>
          <p className="text-xs text-theme-muted font-mono mt-1">Enterprise Documents</p>
        </div>
        <div id="sidebar-links-container" className="space-y-1">
          {blueprintTasks.map((task, index) => {
            const isSelected = index === activeTaskIndex;
            return (
              <button
                key={task.id}
                id={`task-btn-${task.id}`}
                onClick={() => setActiveTaskIndex(index)}
                className={`w-full text-left p-3 rounded-lg text-xs font-medium transition-all flex items-start gap-3 border ${
                  isSelected
                    ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border-emerald-500/20 shadow-sm'
                    : 'text-theme-muted border-transparent hover:bg-theme-input/40 hover:text-theme-text'
                }`}
              >
                <FileText className={`h-4 w-4 shrink-0 mt-0.5 ${isSelected ? 'text-emerald-500 dark:text-emerald-400' : 'text-theme-muted'}`} />
                <div>
                  <span className="block text-[11px] font-mono text-theme-muted uppercase tracking-tight">Task {task.id}</span>
                  <span className="block font-sans line-clamp-1 text-xs">{task.title.replace(/Task \d+:\s*/, '')}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div id="blueprint-main-content" className="lg:col-span-3 space-y-6">
        <div id="content-header" className="bg-theme-card border border-theme-border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <span className="px-2.5 py-1 text-[10px] font-mono font-semibold tracking-wider uppercase rounded bg-emerald-500/10 text-emerald-500 dark:text-emerald-400">
              Approved Enterprise Specification
            </span>
            <span className="text-xs text-theme-muted font-mono">v1.2.0</span>
          </div>
          <h2 className="text-xl font-bold text-theme-text font-display tracking-tight">{currentTask.title}</h2>
          <p className="text-xs text-theme-muted mt-1 font-mono italic">{currentTask.subtitle}</p>
          <div className="mt-4 pt-4 border-t border-theme-border/60 text-xs text-theme-text leading-relaxed font-sans">
            {currentTask.content}
          </div>
        </div>

        {/* Sections */}
        <div id="task-sections-container" className="space-y-6">
          {currentTask.sections.map((section, idx) => (
            <div
              key={idx}
              id={`section-card-${idx}`}
              className="bg-theme-card/50 border border-theme-border rounded-xl overflow-hidden hover:border-theme-border transition-colors"
            >
              <div className="bg-theme-card/80 px-5 py-4 border-b border-theme-border flex justify-between items-center">
                <h4 className="text-xs font-semibold text-theme-text font-display tracking-wide uppercase flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  {section.title}
                </h4>
                {section.code && (
                  <button
                    onClick={() => handleCopyCode(section.code || '', idx)}
                    className="p-1.5 bg-theme-input hover:bg-theme-input/80 text-theme-muted hover:text-theme-text rounded transition-colors cursor-pointer"
                    title="Copy specification code"
                  >
                    {copiedSectionIndex === idx ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Clipboard className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </div>
              <div className="p-5">
                {Array.isArray(section.content) ? (
                  <ul className="space-y-3">
                    {section.content.map((item, itemIdx) => {
                      const isBullet = item.startsWith('•') || item.startsWith('-');
                      return (
                        <li
                          key={itemIdx}
                          className={`text-xs text-theme-text leading-relaxed font-sans ${
                            isBullet ? 'pl-4 relative before:content-[""] before:absolute before:left-0 before:top-2 before:w-1.5 before:h-1.5 before:rounded-full before:bg-theme-border' : ''
                          }`}
                        >
                          {isBullet ? item.substring(1).trim() : item}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-xs text-theme-text leading-relaxed font-sans mb-4">{section.content}</p>
                )}

                {section.code && (
                  <div className="mt-4 rounded-lg overflow-hidden border border-theme-border bg-theme-input relative font-mono text-xs shadow-inner">
                    <div className="bg-theme-card px-4 py-1.5 text-[10px] text-theme-muted border-b border-theme-border/80 flex justify-between">
                      <span>{section.language?.toUpperCase() || 'CODE'}</span>
                      <span>production-ready-schema</span>
                    </div>
                    <pre className="p-4 overflow-x-auto text-emerald-500 dark:text-emerald-400 leading-relaxed whitespace-pre font-mono text-[11px]">
                      <code>{section.code}</code>
                    </pre>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Quality Audit Notice */}
        <div id="quality-audit" className="bg-theme-card/30 border border-theme-border rounded-xl p-5 flex items-start gap-4">
          <BookOpen className="h-5 w-5 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h5 className="text-xs font-semibold text-theme-text font-display">System Architect Quality Verification</h5>
            <p className="text-xs text-theme-muted mt-1 leading-relaxed">
              This technical document aligns strictly with government healthcare compliance (including state data protection laws), 
              ensuring zero leak of PII, structured model tracking, and safe high-concurrency routing mechanisms.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
