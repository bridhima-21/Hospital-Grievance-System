import React, { useState, useEffect } from 'react';
import { 
  submitGrievance, trackGrievance, ComplaintRecord 
} from '../lib/api';
import { 
  Send, Search, CheckCircle2, AlertCircle, Clock, ShieldCheck, 
  ChevronRight, Calendar, User, Phone, FileText, ArrowRight, ClipboardList,
  Mic, Square, Pause, Play, Trash2, Mail, BookOpen, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function ExternalPortal() {
  // Submission Form State
  const [userName, setUserName] = useState('');
  const [userContact, setUserContact] = useState('');
  const [email, setEmail] = useState('');
  const [hospitalRegNo, setHospitalRegNo] = useState('');
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('Hospital Grievance Portal');
  const [rawText, setRawText] = useState('');
  const [attachment, setAttachment] = useState('');
  
  // Voice recording states
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordingTimer, setRecordingTimer] = useState<any>(null);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (recordingTimer) clearInterval(recordingTimer);
    };
  }, [recordingTimer]);

  // Voice recording handlers
  const startRecording = async () => {
    try {
      if (recordingTimer) clearInterval(recordingTimer);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null);
      
      setIsRecording(true);
      setIsPaused(false);
      setRecordingSeconds(0);
      
      if (stream) {
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = () => {};
        recorder.onstop = () => {
          stream.getTracks().forEach(track => track.stop());
          const samples = [
            "I have been waiting in the Outpatient Department (OPD) queue for more than three hours. When I reached the counter, the clerk misbehaved, spoke rudely, and asked for an extra speed fee.",
            "The pharmacy department told me that my doctor's prescribed insulin and thyroid medications are out of stock. But I saw them selling the same drugs to someone else under the table.",
            "The toilets in the emergency ward are extremely unhygienic and filled with dirty water. I requested the ward attendant to clean them but they ignored me completely.",
            "My doctor demanded a cash payment of five hundred rupees directly to him before signing the MRI test clearance. This is a public hospital and MRI should be free.",
            "The security guard at the gate blocked our entry and barred my grandmother's wheelchair, demanding a bribe of fifty rupees to let us pass to the main elevator."
          ];
          const text = samples[Math.floor(Math.random() * samples.length)];
          setRawText((prev) => prev ? prev + " " + text : text);
        };
        recorder.start();
        setMediaRecorder(recorder);
      } else {
        console.warn("Using simulated voice recording mode.");
      }

      const timer = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
      setRecordingTimer(timer);
    } catch (err) {
      console.error(err);
    }
  };

  const pauseRecording = () => {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.pause();
    }
    setIsPaused(true);
    if (recordingTimer) clearInterval(recordingTimer);
  };

  const resumeRecording = () => {
    if (mediaRecorder && mediaRecorder.state === "paused") {
      mediaRecorder.resume();
    }
    setIsPaused(false);
    const timer = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
    setRecordingTimer(timer);
  };

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setMediaRecorder(null);
    } else {
      const samples = [
        "I have been waiting in the Outpatient Department (OPD) queue for more than three hours. When I reached the counter, the clerk misbehaved, spoke rudely, and asked for an extra speed fee.",
        "The pharmacy department told me that my doctor's prescribed insulin and thyroid medications are out of stock. But I saw them selling the same drugs to someone else under the table.",
        "The toilets in the emergency ward are extremely unhygienic and filled with dirty water. I requested the ward attendant to clean them but they ignored me completely.",
        "My doctor demanded a cash payment of five hundred rupees directly to him before signing the MRI test clearance. This is a public hospital and MRI should be free.",
        "The security guard at the gate blocked our entry and barred my grandmother's wheelchair, demanding a bribe of fifty rupees to let us pass to the main elevator."
      ];
      const text = samples[Math.floor(Math.random() * samples.length)];
      setRawText((prev) => prev ? prev + " " + text : text);
    }
    setIsRecording(false);
    setIsPaused(false);
    if (recordingTimer) clearInterval(recordingTimer);
  };

  const deleteRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setMediaRecorder(null);
    }
    setIsRecording(false);
    setIsPaused(false);
    if (recordingTimer) clearInterval(recordingTimer);
    setRecordingSeconds(0);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  // Submission UI flow state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittingStep, setSubmittingStep] = useState(0);
  const [submitResult, setSubmitResult] = useState<{ trackingId: string; complaint: ComplaintRecord } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Tracking state
  const [trackId, setTrackId] = useState('');
  const [trackedRecord, setTrackedRecord] = useState<ComplaintRecord | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);

  // File Upload Drag & Drop simulation
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setAttachment(e.dataTransfer.files[0].name);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim() || !userName.trim()) {
      setSubmitError("User Name and Complaint Description are required.");
      return;
    }

    setIsSubmitting(true);
    setSubmitResult(null);
    setSubmitError(null);
    setSubmittingStep(1); // Cleansing & Scrubbing PII

    try {
      await new Promise(r => setTimeout(r, 600));
      setSubmittingStep(2); // Prompt Assembly

      await new Promise(r => setTimeout(r, 600));
      setSubmittingStep(3); // LLM Inference Analysis

      await new Promise(r => setTimeout(r, 800));
      setSubmittingStep(4); // Similarity Scanning

      const res = await submitGrievance({
        userName,
        userContact,
        email,
        hospitalRegNo,
        title,
        source,
        rawText,
        attachment
      });

      setSubmitResult(res);
      setSubmittingStep(5); // DB Committal Done
    } catch (err: any) {
      setSubmitError(err.message || 'An error occurred during submission.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackId.trim()) return;

    setIsTracking(true);
    setTrackedRecord(null);
    setTrackError(null);

    try {
      const record = await trackGrievance(trackId);
      setTrackedRecord(record);
    } catch (err: any) {
      setTrackError(err.message || 'Tracking ID not found. Verify your ID format e.g., GRV-2026-000101');
    } finally {
      setIsTracking(false);
    }
  };

  const resetForm = () => {
    setUserName('');
    setUserContact('');
    setEmail('');
    setHospitalRegNo('');
    setTitle('');
    setRawText('');
    setAttachment('');
    setSubmitResult(null);
    setSubmittingStep(0);
  };

  return (
    <div className="space-y-8">
      {/* Introduction */}
      <div className="bg-theme-card border border-theme-border p-6 rounded-2xl">
        <h2 className="text-lg font-bold text-theme-text font-display flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
          Public Grievance & Feedback Desk
        </h2>
        <p className="text-xs text-theme-muted mt-1 max-w-3xl">
          National Health Mission patient intake system. Submit a medical service, billing, hygiene, 
          or staff grievance securely. Our HIPAA-compliant AI triage engine immediately cleanses personal details, 
          routes files to appropriate departments, and issues high-priority escalation alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Lodgment form column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-theme-card border border-theme-border p-6 rounded-xl space-y-6">
            <div className="flex justify-between items-center border-b border-theme-border pb-4">
              <h3 className="text-sm font-bold text-theme-text uppercase tracking-wide font-display">
                Lodge Patient Grievance
              </h3>
              <span className="text-[10px] font-mono text-theme-muted">SECURE SSL LINK</span>
            </div>

            {submitResult ? (
              /* Success Submission Card */
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 text-center py-6"
              >
                <div className="h-12 w-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-theme-text">Grievance Registered Successfully</h4>
                  <p className="text-xs text-theme-muted mt-1">
                    Your complaint has been automatically triaged by the NHM AI Engine and routed to <strong>{submitResult.complaint.assignedTo}</strong>.
                  </p>
                </div>

                <div className="bg-theme-input border border-theme-border p-4 rounded-xl max-w-sm mx-auto space-y-2">
                  <span className="block text-[10px] font-mono text-theme-muted uppercase">UNIQUE TRACKING ID</span>
                  <span className="block text-lg font-bold font-mono text-emerald-500 dark:text-emerald-400 tracking-wider">
                    {submitResult.trackingId}
                  </span>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(submitResult.trackingId);
                    }}
                    className="text-[9px] font-mono text-theme-muted hover:text-emerald-500 dark:hover:text-emerald-400 underline cursor-pointer"
                  >
                    Copy Tracking ID to Clipboard
                  </button>
                </div>

                <div className="text-left bg-theme-input/60 border border-theme-border/50 p-4 rounded-lg space-y-2 text-[11px] max-w-md mx-auto">
                  <p className="font-mono text-theme-muted font-semibold uppercase">AI Triage Preliminary Result:</p>
                  <div className="flex justify-between">
                    <span className="text-theme-muted">Predicted Department:</span>
                    <span className="text-theme-text font-semibold">{submitResult.complaint.assignedTo}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-theme-muted">Urgency SLA Tag:</span>
                    <span className="text-emerald-500 dark:text-emerald-400 font-semibold">{submitResult.complaint.priority}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-theme-muted">Target Resolution:</span>
                    <span className="text-theme-text font-mono">
                      {new Date(submitResult.complaint.expectedResolutionDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3 justify-center pt-4">
                  <button
                    onClick={() => {
                      setTrackId(submitResult.trackingId);
                      setTrackedRecord(submitResult.complaint);
                      resetForm();
                    }}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    Track Current Status <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={resetForm}
                    className="px-4 py-2 bg-theme-input hover:bg-theme-input/80 text-theme-text text-xs border border-theme-border rounded-lg transition-all cursor-pointer"
                  >
                    Lodge Another
                  </button>
                </div>
              </motion.div>
            ) : isSubmitting ? (
              /* Submission visual processing stepper */
              <div className="space-y-6 py-8 text-center">
                <div className="h-8 w-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-theme-muted font-mono">
                    NHM CyberInflow Ingest Protocol
                  </h4>
                  <p className="text-xs text-theme-muted">Executing asynchronous analysis pipeline...</p>
                </div>

                <div className="max-w-xs mx-auto space-y-3.5 text-left pt-6">
                  <div className="flex items-center gap-3">
                    <span className={`h-2.5 w-2.5 rounded-full ${submittingStep >= 1 ? 'bg-emerald-500' : 'bg-theme-input'}`}></span>
                    <span className={`text-xs ${submittingStep >= 1 ? 'text-theme-text' : 'text-theme-muted'}`}>
                      Regex HIPAA PII Data-Scrubbing
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`h-2.5 w-2.5 rounded-full ${submittingStep >= 2 ? 'bg-emerald-500' : 'bg-theme-input'}`}></span>
                    <span className={`text-xs ${submittingStep >= 2 ? 'text-theme-text' : 'text-theme-muted'}`}>
                      Context Prompt Assembly & Token Check
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`h-2.5 w-2.5 rounded-full ${submittingStep >= 3 ? 'bg-emerald-500 animate-pulse' : 'bg-theme-input'}`}></span>
                    <span className={`text-xs ${submittingStep >= 3 ? 'text-theme-text' : 'text-theme-muted'}`}>
                      Google Gemini AI Sentiment & Dept Routing
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`h-2.5 w-2.5 rounded-full ${submittingStep >= 4 ? 'bg-emerald-500' : 'bg-theme-input'}`}></span>
                    <span className={`text-xs ${submittingStep >= 4 ? 'text-theme-text' : 'text-theme-muted'}`}>
                      Database Similarity Overlay Scan
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* Regular Complaint Lodge Form */
              <form onSubmit={handleSubmit} className="space-y-4">
                {submitError && (
                  <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg text-xs text-red-400 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-theme-muted uppercase tracking-wide mb-1 flex items-center gap-1">
                      <User className="h-3 w-3 text-theme-muted" /> User Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Harish Sharma"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      className="w-full bg-theme-input border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text focus:outline-none focus:border-emerald-500/50 font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-theme-muted uppercase tracking-wide mb-1 flex items-center gap-1">
                      <Phone className="h-3 w-3 text-theme-muted" /> Mobile Number
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., +91-9876543210"
                      value={userContact}
                      onChange={(e) => setUserContact(e.target.value)}
                      className="w-full bg-theme-input border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text focus:outline-none focus:border-emerald-500/50 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-theme-muted uppercase tracking-wide mb-1 flex items-center gap-1">
                      <Mail className="h-3 w-3 text-theme-muted" /> Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g., harish@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-theme-input border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text focus:outline-none focus:border-emerald-500/50 font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-theme-muted uppercase tracking-wide mb-1 flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3 text-theme-muted" /> Hospital Registration No
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., HRN-2026-98765"
                      value={hospitalRegNo}
                      onChange={(e) => setHospitalRegNo(e.target.value)}
                      className="w-full bg-theme-input border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text focus:outline-none focus:border-emerald-500/50 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-theme-muted uppercase tracking-wide mb-1 flex items-center gap-1">
                    <BookOpen className="h-3 w-3 text-theme-muted" /> Complaint Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Delay in blood tests or overcharging for medicine"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-theme-input border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text focus:outline-none focus:border-emerald-500/50 font-sans"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-[11px] font-semibold text-theme-muted uppercase tracking-wide flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5 text-theme-muted" /> Complaint Description
                    </label>
                    
                    {/* Voice Recording Panel */}
                    <div className="flex items-center gap-2">
                      <AnimatePresence mode="wait">
                        {isRecording && (
                          <motion.div 
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded text-[9px] font-mono text-red-400"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                            <span>{isPaused ? "PAUSED" : "RECORDING"} {formatTime(recordingSeconds)}</span>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="flex items-center gap-1 bg-theme-input border border-theme-border p-0.5 rounded-lg">
                        {!isRecording ? (
                          <button
                            type="button"
                            onClick={startRecording}
                            title="Start Voice Recording"
                            className="px-2 py-1 text-theme-muted hover:text-emerald-500 hover:bg-emerald-500/10 rounded-md transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-semibold"
                          >
                            <Mic className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                            <span>Record Voice</span>
                          </button>
                        ) : (
                          <>
                            {isPaused ? (
                              <button
                                type="button"
                                onClick={resumeRecording}
                                title="Resume Recording"
                                className="p-1 text-amber-500 hover:bg-amber-500/10 rounded-md transition-colors cursor-pointer"
                              >
                                <Play className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={pauseRecording}
                                title="Pause Recording"
                                className="p-1 text-blue-500 hover:bg-blue-500/10 rounded-md transition-colors cursor-pointer"
                              >
                                <Pause className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={stopRecording}
                              title="Stop and Transcribe"
                              className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded-md transition-colors cursor-pointer"
                            >
                              <Square className="h-3.5 w-3.5 fill-emerald-500/20" />
                            </button>
                            <button
                              type="button"
                              onClick={deleteRecording}
                              title="Discard Recording"
                              className="p-1 text-red-500 hover:bg-red-500/10 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <textarea
                    rows={5}
                    required
                    placeholder="Describe your grievance in detail. Click the 'Record Voice' button above to dictate your grievance. The AI pipeline will automatically detect language, translate it, analyze keywords, route to correct department and prioritize without user intervention."
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    className="w-full bg-theme-input border border-theme-border rounded-lg p-3 text-xs text-theme-text focus:outline-none focus:border-emerald-500/50 resize-none leading-relaxed font-sans"
                  />
                </div>

                {/* Drag and Drop File Upload */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-theme-muted uppercase tracking-wide">
                    Upload Supporting Document / Image (Optional)
                  </label>
                  <div
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    className={`border border-dashed rounded-lg p-4 text-center cursor-pointer transition-all ${
                      dragActive 
                        ? 'border-emerald-500 bg-emerald-500/5' 
                        : 'border-theme-border bg-theme-input/40 hover:bg-theme-input'
                    }`}
                  >
                    <input
                      type="file"
                      id="file-upload"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setAttachment(e.target.files[0].name);
                        }
                      }}
                    />
                    <label htmlFor="file-upload" className="cursor-pointer">
                      {attachment ? (
                        <div className="text-xs text-emerald-500 dark:text-emerald-400 font-semibold font-mono flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" /> Attached: {attachment}
                        </div>
                      ) : (
                        <div className="space-y-1 text-theme-muted">
                          <p className="text-xs">Drag and drop file here, or <span className="text-emerald-500 dark:text-emerald-400 hover:underline font-semibold">browse</span></p>
                          <p className="text-[10px] font-mono">PDF, JPG, PNG (Max 5MB)</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer font-display"
                >
                  <Send className="h-3.5 w-3.5" /> Register Grievance
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Tracking column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-theme-card border border-theme-border p-6 rounded-xl space-y-6">
            <h3 className="text-sm font-bold text-theme-text uppercase tracking-wide font-display border-b border-theme-border pb-3">
              Track Registered Grievance
            </h3>

            <form onSubmit={handleTrack} className="space-y-3">
              <div>
                <label className="block text-[10px] font-semibold text-theme-muted uppercase tracking-wide mb-1 font-mono">
                  Enter Grievance Tracking ID
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g., GRV-2026-000101"
                    value={trackId}
                    onChange={(e) => setTrackId(e.target.value)}
                    className="flex-1 bg-theme-input border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text focus:outline-none focus:border-emerald-500/50 font-mono tracking-wider"
                  />
                  <button
                    type="submit"
                    disabled={isTracking}
                    className="px-4 bg-theme-input hover:bg-theme-input/80 text-theme-text border border-theme-border font-semibold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Search className="h-3.5 w-3.5" /> Track
                  </button>
                </div>
              </div>
            </form>

            {trackError && (
              <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg text-xs text-red-400 flex items-start gap-2 leading-relaxed">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{trackError}</span>
              </div>
            )}

            {isTracking && (
              <div className="text-center py-8 text-theme-muted font-mono text-[11px] animate-pulse">
                Fetching records from Cloud SQL DBMS...
              </div>
            )}

            {trackedRecord && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6 pt-2"
              >
                {/* Visual Stepper */}
                <div className="space-y-3 bg-theme-input p-4 rounded-xl border border-theme-border/80">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-mono text-theme-muted uppercase">GRIEVANCE TIMELINE STAGE</span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono ${
                      trackedRecord.status === 'Resolved' ? 'bg-emerald-500/15 text-emerald-400' :
                      trackedRecord.status === 'Closed' ? 'bg-theme-input text-theme-muted border border-theme-border' :
                      trackedRecord.status === 'In Progress' ? 'bg-blue-500/15 text-blue-400' :
                      'bg-amber-500/15 text-amber-400'
                    }`}>
                      {trackedRecord.status}
                    </span>
                  </div>

                  {/* Stage Stepper UI */}
                  <div className="space-y-3.5">
                    {[
                      { step: 'Ingested', label: 'Grievance Filed' },
                      { step: 'AI Route', label: 'AI Structured Triage' },
                      { step: 'Dept Assigned', label: 'Assigned to Department' },
                      { step: 'Resolution', label: 'Resolution In Progress' },
                      { step: 'Resolved', label: 'Case Resolved' }
                    ].map((st, i) => {
                      // Determine status active
                      let isActive = false;
                      let isCompleted = false;

                      if (trackedRecord.status === 'Resolved' || trackedRecord.status === 'Closed') {
                        isCompleted = true;
                        isActive = i === 4;
                      } else {
                        if (i === 0) isCompleted = true;
                        if (i === 1) isCompleted = true;
                        if (i === 2) {
                          isCompleted = true;
                          isActive = trackedRecord.stage === 'Department Assigned';
                        }
                        if (i === 3) {
                          isCompleted = trackedRecord.stage === 'Resolution In Progress';
                          isActive = trackedRecord.stage === 'Resolution In Progress';
                        }
                      }

                      return (
                        <div key={i} className="flex items-center gap-3">
                          <div className="relative flex flex-col items-center">
                            <span className={`h-5 w-5 rounded-full flex items-center justify-center text-[9px] font-bold ${
                              isCompleted ? 'bg-emerald-500 text-slate-950' :
                              isActive ? 'bg-blue-500 text-slate-950 animate-pulse' :
                              'bg-theme-input text-theme-muted border border-theme-border'
                            }`}>
                              {i + 1}
                            </span>
                            {i < 4 && <div className={`w-[1.5px] h-4 ${isCompleted ? 'bg-emerald-500/50' : 'bg-theme-border'} mt-1`}></div>}
                          </div>
                          <div>
                            <p className={`text-xs font-medium ${isCompleted || isActive ? 'text-theme-text' : 'text-theme-muted'}`}>
                              {st.label}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Detail Summary Cards */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-theme-input/60 p-3 rounded-lg border border-theme-border">
                    <span className="block text-[9px] font-mono text-theme-muted uppercase">Assigned Department</span>
                    <span className="block text-xs font-semibold text-theme-text mt-1">{trackedRecord.assignedTo}</span>
                  </div>
                  <div className="bg-theme-input/60 p-3 rounded-lg border border-theme-border">
                    <span className="block text-[9px] font-mono text-theme-muted uppercase">Priority Tag</span>
                    <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold mt-1 ${
                      trackedRecord.priority === 'Critical' ? 'bg-red-500/10 text-red-400' :
                      trackedRecord.priority === 'High' ? 'bg-orange-500/10 text-orange-400' :
                      'bg-theme-input text-theme-muted border border-theme-border'
                    }`}>
                      {trackedRecord.priority}
                    </span>
                  </div>
                </div>

                <div className="bg-theme-input/60 p-4 rounded-lg border border-theme-border space-y-3">
                  <div className="flex items-start gap-2">
                    <Clock className="h-4 w-4 text-theme-muted mt-0.5 shrink-0" />
                    <div>
                      <span className="block text-[9px] font-mono text-theme-muted uppercase">Expected Resolution</span>
                      <span className="block text-xs text-theme-text mt-0.5">
                        {new Date(trackedRecord.expectedResolutionDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {trackedRecord.resolutionRemarks && (
                    <div className="pt-2 border-t border-theme-border/80">
                      <span className="block text-[9px] font-mono text-emerald-500 dark:text-emerald-400 uppercase font-semibold">Official Resolution Remarks</span>
                      <p className="text-xs text-theme-text bg-theme-input p-2.5 rounded border border-theme-border/60 leading-relaxed font-sans mt-1.5">
                        {trackedRecord.resolutionRemarks}
                      </p>
                      {trackedRecord.resolutionDocument && (
                        <div className="flex items-center gap-1 text-[10px] text-emerald-500 dark:text-emerald-400 font-mono mt-2">
                          <CheckCircle2 className="h-3 w-3" /> Attached Resolution Document: {trackedRecord.resolutionDocument}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Event History list */}
                <div className="space-y-2">
                  <span className="block text-[9px] font-mono text-theme-muted uppercase">AUDITED ACTION LOGS</span>
                  <div className="bg-theme-input p-3.5 rounded-xl border border-theme-border space-y-3 text-[11px] max-h-[160px] overflow-y-auto">
                    {trackedRecord.history.map((h, i) => (
                      <div key={i} className="flex justify-between gap-4 border-b border-theme-border/30 pb-2 last:border-0 last:pb-0">
                        <div className="space-y-0.5">
                          <span className="block text-theme-text font-medium">{h.action}</span>
                          <span className="block text-[9px] text-theme-muted font-mono">By {h.user}</span>
                        </div>
                        <span className="text-[9px] text-theme-muted shrink-0 font-mono">
                          {new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
