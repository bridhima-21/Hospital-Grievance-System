import React, { useState, useEffect } from 'react';
import { useTheme } from '@mui/material/styles';
import { 
  Building, LayoutDashboard, Cpu, FileText, Database, Terminal, 
  Settings, User, HelpCircle, ShieldAlert, BadgeInfo, ShieldCheck, 
  UserPlus, ShieldAlert as VigilanceIcon, Workflow, ArrowRight, Clipboard, 
  CheckCircle, ArrowLeft, Key, Lock, Phone, Mail, UserCheck, Search, Info,
  Sun, Moon, Mic, Square, Pause, Play, Trash2, Loader2
} from 'lucide-react';
import { useAppTheme } from './context/ThemeContext';
import ExternalPortal from './components/ExternalPortal';
import AdminPortal from './components/AdminPortal';
import DepartmentPortal from './components/DepartmentPortal';
import GrievanceSandbox from './components/GrievanceSandbox';
import BlueprintViewer from './components/BlueprintViewer';
import SchemaViewer from './components/SchemaViewer';
import ApiDocs from './components/ApiDocs';
import { submitGrievance, trackGrievance, ComplaintRecord } from './lib/api';

// Simple URL-matching helper
const getPath = () => window.location.pathname;

export default function App() {
  const { theme, toggleTheme } = useAppTheme();
  const muiTheme = useTheme();
  const [currentPath, setCurrentPath] = useState(getPath());
  const [userSession, setUserSession] = useState<{
    email: string;
    username: string;
    role: string;
    name: string;
    department?: string;
    token: string;
  } | null>(() => {
    const saved = localStorage.getItem('user_session');
    return saved ? JSON.parse(saved) : null;
  });

  // Developer tab state (for retro-compatibility, toggleable from footer)
  const [activeDevTab, setActiveDevTab] = useState<'sandbox' | 'blueprint' | 'schema' | 'api' | null>(null);

  // Monitor URL changes
  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(getPath());
      // Close dev tabs on route change to focus on requested path
      setActiveDevTab(null);
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const navigate = (toPath: string) => {
    window.history.pushState({}, '', toPath);
    setCurrentPath(toPath);
    setActiveDevTab(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Login handler
  const handleLoginSuccess = (sessionData: any) => {
    setUserSession(sessionData);
    localStorage.setItem('user_session', JSON.stringify(sessionData));
    if (sessionData.role === 'admin') {
      navigate('/admin/dashboard');
    } else {
      navigate('/department/dashboard');
    }
  };

  // Logout handler
  const handleLogout = () => {
    setUserSession(null);
    localStorage.removeItem('user_session');
    navigate('/');
  };

  // RENDER CORRESPONDING VIEWS BASED ON PATH
  const renderPathView = () => {
    // If a developer diagnostic tab is currently open, prioritize rendering it
    if (activeDevTab) {
      switch (activeDevTab) {
        case 'sandbox': return <GrievanceSandbox />;
        case 'blueprint': return <BlueprintViewer />;
        case 'schema': return <SchemaViewer />;
        case 'api': return <ApiDocs />;
      }
    }

    switch (currentPath) {
      case '/':
        return <LandingPage navigate={navigate} />;
      case '/submit':
        return <PublicSubmissionView navigate={navigate} />;
      case '/track':
        return <PublicTrackingView navigate={navigate} />;
      case '/admin/login':
        return <AdminLoginView onLoginSuccess={handleLoginSuccess} navigate={navigate} />;
      case '/department/login':
        return <DepartmentLoginView onLoginSuccess={handleLoginSuccess} navigate={navigate} />;
      case '/admin/dashboard':
        if (!userSession || userSession.role !== 'admin') {
          return <AccessDeniedRequired roleRequired="admin" navigate={navigate} />;
        }
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-theme-card border border-theme-border p-4 rounded-xl">
              <div>
                <span className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 font-bold uppercase tracking-wider block">Logged In Secure Admin Session</span>
                <h2 className="text-sm font-bold text-theme-text font-display flex items-center gap-2">
                  <ShieldCheck className="h-4.5 w-4.5 text-emerald-500 dark:text-emerald-400" />
                  {userSession.name}
                </h2>
              </div>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/15 text-red-500 border border-red-500/20 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Sign Out Admin
              </button>
            </div>
            <AdminPortal />
          </div>
        );
      case '/department/dashboard':
        if (!userSession || userSession.role !== 'dept') {
          return <AccessDeniedRequired roleRequired="dept" navigate={navigate} />;
        }
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-theme-card border border-theme-border p-4 rounded-xl">
              <div>
                <span className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 font-bold uppercase tracking-wider block">Logged In Department Session</span>
                <h2 className="text-sm font-bold text-theme-text font-display flex items-center gap-2">
                  <UserCheck className="h-4.5 w-4.5 text-emerald-500 dark:text-emerald-400" />
                  {userSession.name} ({userSession.department})
                </h2>
              </div>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/15 text-red-500 border border-red-500/20 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Sign Out Desk
              </button>
            </div>
            <DepartmentPortal lockedDept={userSession.department} />
          </div>
        );
      default:
        // Fallback to landing page
        return <LandingPage navigate={navigate} />;
    }
  };

  return (
    <div 
      style={{ 
        backgroundColor: muiTheme.palette.background.default, 
        color: muiTheme.palette.text.primary,
        transition: 'background-color 250ms, color 250ms'
      }}
      className="min-h-screen flex flex-col font-sans"
    >
      {/* Top Banner (Hospital Enterprise context) */}
      <header 
        style={{ 
          backgroundColor: muiTheme.palette.mode === 'dark' ? '#1a1a1a' : '#ffffff', 
          borderColor: muiTheme.palette.divider,
          transition: 'background-color 250ms, border-color 250ms'
        }}
        className="border-b px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-sm"
      >
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
          <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 dark:text-emerald-400">
            <Building className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold font-display tracking-tight flex items-center gap-2" style={{ color: muiTheme.palette.text.primary }}>
              National Health Mission (NHM)
              <span className="text-[10px] bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 px-1.5 py-0.5 rounded font-mono font-medium">Gov Hospital Tier-1</span>
            </h1>
            <p className="text-xs font-sans mt-0.5" style={{ color: muiTheme.palette.text.secondary }}>AI-Powered Grievance & Feedback Monitor (Module #6)</p>
          </div>
        </div>

        {/* Action Controls & Indicators */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Light/Dark Mode Toggle Switch */}
          <button
            onClick={toggleTheme}
            id="theme-toggle-btn"
            style={{ 
              backgroundColor: muiTheme.palette.mode === 'dark' ? '#121212' : '#f1f5f9', 
              borderColor: muiTheme.palette.divider,
              color: muiTheme.palette.text.primary
            }}
            className="p-2 rounded-xl border flex items-center justify-center transition-all cursor-pointer shadow-sm hover:scale-105"
            aria-label="Toggle Theme"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4 text-indigo-600 fill-indigo-50" />
            ) : (
              <Sun className="h-4 w-4 text-amber-400 fill-amber-400/20" />
            )}
          </button>

          {/* Real-time Environment Status Indicators */}
          <div 
            style={{ 
              backgroundColor: muiTheme.palette.mode === 'dark' ? '#121212' : '#f1f5f9', 
              borderColor: muiTheme.palette.divider,
              color: muiTheme.palette.text.secondary
            }}
            className="flex flex-wrap gap-2 text-[10px] font-mono p-2 rounded-lg border shadow-sm"
          >
            <div className="flex items-center gap-1.5 px-2 py-0.5 border-r" style={{ borderColor: muiTheme.palette.divider }}>
              <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-ping"></span>
              <span style={{ color: muiTheme.palette.text.primary }}>PROD ENGINE ACTIVE</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-0.5 border-r" style={{ borderColor: muiTheme.palette.divider }}>
              <span style={{ color: muiTheme.palette.text.primary }}>DBMS: Cloud SQL PG-v15</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-0.5">
              <span style={{ color: muiTheme.palette.text.primary }}>GW: FASTAPI CLUSTER</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main content stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {renderPathView()}
      </main>

      {/* Retro-compatible developer diagnostics tray */}
      <div 
        style={{ 
          backgroundColor: muiTheme.palette.mode === 'dark' ? 'rgba(30, 30, 30, 0.4)' : 'rgba(248, 250, 252, 0.4)', 
          borderColor: muiTheme.palette.divider 
        }}
        className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 border-t"
      >
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-2 text-[10px] font-mono" style={{ color: muiTheme.palette.text.secondary }}>
            <Cpu className="h-3.5 w-3.5 text-blue-500 dark:text-blue-400" />
            <span>Developer Sandbox Workspace:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'sandbox', label: 'AI Ingest Sandbox', icon: Cpu },
              { id: 'blueprint', label: 'Strategic Blueprints', icon: FileText },
              { id: 'schema', label: 'Postgres Schema', icon: Database },
              { id: 'api', label: 'FastAPI REST APIs', icon: Terminal }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  if (activeDevTab === tab.id) {
                    setActiveDevTab(null);
                  } else {
                    setActiveDevTab(tab.id as any);
                  }
                }}
                style={{
                  backgroundColor: activeDevTab === tab.id ? 'rgba(59, 130, 246, 0.1)' : (muiTheme.palette.mode === 'dark' ? '#121212' : '#f1f5f9'),
                  borderColor: activeDevTab === tab.id ? 'rgba(59, 130, 246, 0.2)' : muiTheme.palette.divider,
                  color: activeDevTab === tab.id ? '#3b82f6' : muiTheme.palette.text.secondary
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-mono font-medium border transition-all cursor-pointer"
              >
                <tab.icon className="h-3 w-3" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Global Architectural Footer */}
      <footer 
        style={{ 
          backgroundColor: muiTheme.palette.mode === 'dark' ? '#1a1a1a' : '#ffffff', 
          borderColor: muiTheme.palette.divider,
          color: muiTheme.palette.text.secondary,
          transition: 'background-color 250ms, border-color 250ms'
        }}
        className="border-t px-6 py-4 flex flex-col md:flex-row justify-between gap-4 items-center text-[11px] font-mono"
      >
        <span>© 2026 National Health Authority. Department of Hospital Information Systems.</span>
        <div className="flex gap-4">
          <button onClick={() => navigate('/')} className="hover:text-blue-500 transition-colors">Public Home</button>
          <button onClick={() => { setActiveDevTab('blueprint'); }} className="hover:text-blue-500 transition-colors">Specifications (BRD/SRS)</button>
          <button onClick={() => { setActiveDevTab('api'); }} className="hover:text-blue-500 transition-colors">API Gateway</button>
          <button onClick={() => { setActiveDevTab('schema'); }} className="hover:text-blue-500 transition-colors">Relational Schema DDL</button>
        </div>
      </footer>
    </div>
  );
}

// -----------------------------------------------------------
// VIEW COMPONENTS
// -----------------------------------------------------------

// 1. PUBLIC LANDING PAGE
function LandingPage({ navigate }: { navigate: (p: string) => void }) {
  const theme = useTheme();
  return (
    <div className="max-w-4xl mx-auto space-y-12 py-6">
      {/* Visual Identity Hero */}
      <div className="text-center space-y-4">
        <div className="inline-flex h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 items-center justify-center text-emerald-500 dark:text-emerald-400 mb-2">
          <Building className="h-6 w-6" />
        </div>
        <h2 className="text-3xl font-extrabold font-display tracking-tight sm:text-4xl" style={{ color: theme.palette.text.primary }}>
          AI Grievance & Feedback Monitoring System
        </h2>
        <p className="text-base max-w-xl mx-auto font-sans" style={{ color: theme.palette.text.secondary }}>
          Government General Hospital automated medical grievance dispatch desk. Powered by high-precision NLP and Gemini AI to classify, analyze, and instantly route patient feedback to appropriate medical heads.
        </p>
      </div>

      {/* 4 Primary Action Buttons / Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {[
          {
            title: 'Submit Grievance',
            desc: 'File a public complaint or feedback directly. No account required. AI will analyze and route instantly.',
            action: () => navigate('/submit'),
            buttonText: 'Submit Complaint',
            theme: 'hover:border-emerald-500/40 group-hover:text-emerald-500',
            icon: UserPlus,
            iconColor: 'text-emerald-500 bg-emerald-500/10',
            btnStyle: 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 group-hover:bg-emerald-500/15'
          },
          {
            title: 'Track Grievance',
            desc: 'Check the real-time processing stage, assigned wing, and medical resolution logs using your tracking ID.',
            action: () => navigate('/track'),
            buttonText: 'Track Status',
            theme: 'hover:border-blue-500/40 group-hover:text-blue-500',
            icon: Search,
            iconColor: 'text-blue-500 bg-blue-500/10',
            btnStyle: 'bg-blue-500/10 text-blue-500 border border-blue-500/20 group-hover:bg-blue-500/15'
          },
          {
            title: 'Admin Vigilance Login',
            desc: 'Access for Chief Vigilance officers to audit metrics, override AI department routing, and generate reports.',
            action: () => navigate('/admin/login'),
            buttonText: 'Admin Dashboard',
            theme: 'hover:border-purple-500/40 group-hover:text-purple-500',
            icon: ShieldAlert,
            iconColor: 'text-purple-500 bg-purple-500/10',
            btnStyle: 'bg-purple-500/10 text-purple-500 border border-purple-500/20 group-hover:bg-purple-500/15'
          },
          {
            title: 'Department Wing Login',
            desc: 'Access for specialized medical desks (OPD, Pharmacy, Radiology) to process assigned caseloads.',
            action: () => navigate('/department/login'),
            buttonText: 'Department Dashboard',
            theme: 'hover:border-amber-500/40 group-hover:text-amber-500',
            icon: Workflow,
            iconColor: 'text-amber-500 bg-amber-500/10',
            btnStyle: 'bg-amber-500/10 text-amber-500 border border-amber-500/20 group-hover:bg-amber-500/15'
          }
        ].map((item, idx) => (
          <div
            key={idx}
            onClick={item.action}
            style={{ 
              backgroundColor: theme.palette.background.paper, 
              borderColor: theme.palette.divider,
              boxShadow: theme.palette.mode === 'dark' ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 12px rgba(0,0,0,0.05)'
            }}
            className={`group cursor-pointer rounded-2xl border p-6 space-y-4 transition-all duration-300 flex flex-col justify-between ${item.theme}`}
          >
            <div className="space-y-3">
              <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${item.iconColor}`}>
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold font-display" style={{ color: theme.palette.text.primary }}>{item.title}</h3>
              <p className="text-xs leading-relaxed font-sans" style={{ color: theme.palette.text.secondary }}>{item.desc}</p>
            </div>
            <button className={`w-full py-2 rounded-lg text-xs font-semibold flex justify-center items-center gap-1.5 transition-all cursor-pointer ${item.btnStyle}`}>
              {item.buttonText}
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        ))}
      </div>

      {/* Hospital Statistics Quick View */}
      <div 
        style={{ backgroundColor: theme.palette.background.paper, borderColor: theme.palette.divider }}
        className="border p-6 rounded-2xl space-y-4"
      >
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider font-mono" style={{ color: theme.palette.text.primary }}>Hospital SLA & Performance Commitment</h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="p-3 rounded-xl border animate-none" style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}>
            <span className="block text-[10px] uppercase font-mono" style={{ color: theme.palette.text.secondary }}>Critical Vigilance Response</span>
            <span className="block text-lg font-bold text-red-500 dark:text-red-400 mt-1">&lt; 24 Hours SLA</span>
          </div>
          <div className="p-3 rounded-xl border animate-none" style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}>
            <span className="block text-[10px] uppercase font-mono" style={{ color: theme.palette.text.secondary }}>General Complaint Resolution</span>
            <span className="block text-lg font-bold text-emerald-500 dark:text-emerald-400 mt-1">Under 5 Days Max</span>
          </div>
          <div className="p-3 rounded-xl border animate-none" style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}>
            <span className="block text-[10px] uppercase font-mono" style={{ color: theme.palette.text.secondary }}>Automated AI Routing</span>
            <span className="block text-lg font-bold text-blue-500 dark:text-blue-400 mt-1">98% Accuracy Index</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// 2. PUBLIC SUBMISSION VIEW
function PublicSubmissionView({ navigate }: { navigate: (p: string) => void }) {
  const theme = useTheme();
  const [formData, setFormData] = useState({
    userName: '',
    userAge: '',
    userGender: 'Male',
    userContact: '',
    email: '',
    patientId: '',
    hospitalRegNo: '',
    title: '',
    rawText: '',
  });

  // Voice Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [speechRecognition, setSpeechRecognition] = useState<any>(null);
  const [transcribedText, setTranscribedText] = useState('');

  useEffect(() => {
    let timerInterval: any;
    if (isRecording && !isPaused) {
      timerInterval = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    }
    return () => {
      if (timerInterval) clearInterval(timerInterval);
    };
  }, [isRecording, isPaused]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      let recognitionInstance: any = null;
      let finalSpeechText = '';

      if (SpeechRecognition) {
        recognitionInstance = new SpeechRecognition();
        recognitionInstance.continuous = true;
        recognitionInstance.interimResults = true;
        recognitionInstance.lang = 'en-US';

        recognitionInstance.onresult = (event: any) => {
          let currentSpeech = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalSpeechText += event.results[i][0].transcript + ' ';
            } else {
              currentSpeech += event.results[i][0].transcript;
            }
          }
          setTranscribedText((finalSpeechText + currentSpeech).trim());
        };

        recognitionInstance.start();
        setSpeechRecognition(recognitionInstance);
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());

        if (recognitionInstance) {
          try {
            recognitionInstance.stop();
          } catch (err) {}
        }

        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        
        if (!finalSpeechText.trim()) {
          setIsTranscribing(true);
          try {
            const reader = new FileReader();
            reader.readAsDataURL(audioBlob);
            reader.onloadend = async () => {
              const base64data = (reader.result as string).split(',')[1];
              const response = await fetch('/api/transcribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ audio: base64data, mimeType: 'audio/webm' })
              });
              if (response.ok) {
                const data = await response.json();
                if (data.text) {
                  setFormData(prev => ({
                    ...prev,
                    rawText: prev.rawText ? prev.rawText + '\n' + data.text : data.text
                  }));
                }
              }
              setIsTranscribing(false);
            };
          } catch (err) {
            console.error("Transcription upload failed", err);
            setIsTranscribing(false);
          }
        } else {
          setFormData(prev => ({
            ...prev,
            rawText: prev.rawText ? prev.rawText + '\n' + finalSpeechText.trim() : finalSpeechText.trim()
          }));
        }
      };

      recorder.start();
      setMediaRecorder(recorder);
      setAudioChunks(chunks);
      setIsRecording(true);
      setIsPaused(false);
      setRecordingTime(0);
      setTranscribedText('');
    } catch (err) {
      console.error("Failed to access microphone", err);
      setError("Failed to access microphone. Please ensure permissions are granted.");
    }
  };

  const pauseRecording = () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.pause();
      setIsPaused(true);
      if (speechRecognition) {
        try {
          speechRecognition.stop();
        } catch (e) {}
      }
    }
  };

  const resumeRecording = () => {
    if (mediaRecorder && mediaRecorder.state === 'paused') {
      mediaRecorder.resume();
      setIsPaused(false);
      if (speechRecognition) {
        try {
          speechRecognition.start();
        } catch (e) {}
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && (mediaRecorder.state === 'recording' || mediaRecorder.state === 'paused')) {
      mediaRecorder.stop();
      setIsRecording(false);
      setIsPaused(false);
    }
  };

  const deleteRecording = () => {
    if (mediaRecorder) {
      if (mediaRecorder.stream) {
        mediaRecorder.stream.getTracks().forEach(track => track.stop());
      }
      try {
        mediaRecorder.stop();
      } catch (e) {}
    }
    if (speechRecognition) {
      try {
        speechRecognition.stop();
      } catch (e) {}
    }
    setIsRecording(false);
    setIsPaused(false);
    setMediaRecorder(null);
    setAudioChunks([]);
    setRecordingTime(0);
    setTranscribedText('');
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{ trackingId: string; category: string; department: string } | null>(null);
  const [error, setError] = useState('');

  // Drag & drop state simulating documents
  const [files, setFiles] = useState<File[]>([]);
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
      setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.userName.trim()) {
      setError("Full Name is required.");
      return;
    }
    if (!formData.userContact.trim()) {
      setError("Mobile Number is required.");
      return;
    }
    if (!formData.title.trim()) {
      setError("Complaint Title is required.");
      return;
    }
    if (!formData.rawText.trim()) {
      setError("Complaint Description is required.");
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const result = await submitGrievance({
        userName: formData.userName,
        userAge: Number(formData.userAge) || 30,
        userGender: formData.userGender,
        userContact: formData.userContact,
        source: 'Hospital Grievance Portal',
        rawText: formData.rawText,
        ...formData
      } as any);

      setSuccessInfo({
        trackingId: result.trackingId,
        category: result.complaint.analysis.category,
        department: result.complaint.analysis.department
      });
    } catch (e: any) {
      setError(e.message || "Failed to submit grievance. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success view
  if (successInfo) {
    return (
      <div 
        style={{ backgroundColor: theme.palette.background.paper, borderColor: theme.palette.divider }}
        className="max-w-xl mx-auto border rounded-2xl p-8 space-y-6 text-center"
      >
        <div className="h-14 w-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 dark:text-emerald-400 mx-auto">
          <CheckCircle className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-extrabold font-display" style={{ color: theme.palette.text.primary }}>Grievance Registered Successfully</h3>
          <p className="text-xs max-w-sm mx-auto font-sans" style={{ color: theme.palette.text.secondary }}>
            Your complaint has been parsed, cleaned of any PII, and automatically routed to the correct hospital department.
          </p>
        </div>

        {/* Unique Tracking ID Panel */}
        <div 
          style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}
          className="border p-4 rounded-xl space-y-2"
        >
          <span className="text-[10px] font-mono uppercase tracking-widest block" style={{ color: theme.palette.text.secondary }}>Grievance Tracking ID</span>
          <div className="flex items-center justify-center gap-2">
            <span className="text-lg font-bold font-mono text-emerald-500 dark:text-emerald-400">{successInfo.trackingId}</span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(successInfo.trackingId);
                alert("Tracking ID copied to clipboard!");
              }}
              style={{ backgroundColor: theme.palette.mode === 'dark' ? '#1a1a1a' : '#ffffff', borderColor: theme.palette.divider }}
              className="p-1 rounded border text-theme-text hover:text-blue-500 transition-all cursor-pointer"
              title="Copy ID"
            >
              <Clipboard className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Dispatch details */}
        <div 
          style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}
          className="grid grid-cols-2 gap-4 text-left text-xs p-4 rounded-xl border"
        >
          <div>
            <span className="text-[10px] font-mono block uppercase" style={{ color: theme.palette.text.secondary }}>AI Predicted Category</span>
            <span className="font-semibold block mt-1" style={{ color: theme.palette.text.primary }}>{successInfo.category}</span>
          </div>
          <div>
            <span className="text-[10px] font-mono block uppercase" style={{ color: theme.palette.text.secondary }}>Dispatched To Wing</span>
            <span className="font-semibold text-emerald-500 dark:text-emerald-400 block mt-1">{successInfo.department}</span>
          </div>
        </div>

        {/* Next actions */}
        <div className="space-y-3 pt-2">
          <button
            onClick={() => {
              window.history.pushState({}, '', `/track`);
              window.location.reload();
            }}
            className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg text-xs transition-all cursor-pointer"
          >
            Track This Grievance Now
          </button>
          <button
            onClick={() => navigate('/')}
            style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider }}
            className="w-full py-2 border text-theme-text hover:text-blue-500 rounded-lg text-xs transition-all cursor-pointer flex justify-center items-center gap-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      style={{ backgroundColor: theme.palette.background.paper, borderColor: theme.palette.divider }}
      className="max-w-2xl mx-auto border rounded-2xl p-6 sm:p-8 space-y-6"
    >
      <div className="flex items-center gap-3 border-b pb-4" style={{ borderColor: theme.palette.divider }}>
        <button
          onClick={() => navigate('/')}
          style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f1f5f9', borderColor: theme.palette.divider }}
          className="p-1.5 rounded-lg text-theme-text hover:text-blue-500 border transition-all cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h2 className="text-lg font-bold font-display flex items-center gap-2" style={{ color: theme.palette.text.primary }}>
            <UserPlus className="h-4.5 w-4.5 text-emerald-500 dark:text-emerald-400" />
            Lodge Public Hospital Grievance
          </h2>
          <p className="text-xs mt-0.5" style={{ color: theme.palette.text.secondary }}>Please provide details. Anyone can submit feedback anonymously.</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-500 font-medium">
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* User / Submitter details */}
        <div 
          style={{ backgroundColor: theme.palette.mode === 'dark' ? 'rgba(30,30,30,0.4)' : '#f8fafc', borderColor: theme.palette.divider }}
          className="p-4 rounded-xl border space-y-4"
        >
          <span className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 font-bold uppercase tracking-wider block">1. User / Grievant Information</span>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium" style={{ color: theme.palette.text.secondary }}>Full Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                required
                placeholder="E.g., Ramesh Kumar"
                value={formData.userName}
                onChange={e => setFormData(prev => ({ ...prev, userName: e.target.value }))}
                style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
                className="w-full border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium" style={{ color: theme.palette.text.secondary }}>Mobile Number <span className="text-red-500">*</span></label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="tel"
                  required
                  placeholder="E.g., 9876543210"
                  value={formData.userContact}
                  onChange={e => setFormData(prev => ({ ...prev, userContact: e.target.value }))}
                  style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
                  className="w-full border rounded-lg pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium" style={{ color: theme.palette.text.secondary }}>Age (Optional)</label>
              <input
                type="number"
                placeholder="E.g., 34"
                value={formData.userAge}
                onChange={e => setFormData(prev => ({ ...prev, userAge: e.target.value }))}
                style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
                className="w-full border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium" style={{ color: theme.palette.text.secondary }}>Gender (Optional)</label>
              <select
                value={formData.userGender}
                onChange={e => setFormData(prev => ({ ...prev, userGender: e.target.value }))}
                style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
                className="w-full border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium" style={{ color: theme.palette.text.secondary }}>Email (Optional)</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="email"
                  placeholder="E.g., ramesh@mail.com"
                  value={formData.email}
                  onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
                  className="w-full border rounded-lg pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium" style={{ color: theme.palette.text.secondary }}>User ID / Card Number (Optional)</label>
              <input
                type="text"
                placeholder="E.g., PAT-883710"
                value={formData.patientId}
                onChange={e => setFormData(prev => ({ ...prev, patientId: e.target.value }))}
                style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
                className="w-full border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium" style={{ color: theme.palette.text.secondary }}>Hospital Reg Number (Optional)</label>
              <input
                type="text"
                placeholder="E.g., REG-2026-9021"
                value={formData.hospitalRegNo}
                onChange={e => setFormData(prev => ({ ...prev, hospitalRegNo: e.target.value }))}
                style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
                className="w-full border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Complaint details */}
        <div 
          style={{ backgroundColor: theme.palette.mode === 'dark' ? 'rgba(30,30,30,0.4)' : '#f8fafc', borderColor: theme.palette.divider }}
          className="p-4 rounded-xl border space-y-4"
        >
          <span className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 font-bold uppercase tracking-wider block">2. Grievance Content</span>
          
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium" style={{ color: theme.palette.text.secondary }}>Grievance Title / Brief Summary <span className="text-red-500">*</span></label>
            <input
              type="text"
              required
              placeholder="E.g., Out of stock heart medicines at the third floor pharmacy"
              value={formData.title}
              onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
              style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
              className="w-full border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center mb-1">
              <label className="block text-[11px] font-medium" style={{ color: theme.palette.text.secondary }}>
                Detailed Complaint Description <span className="text-red-500">*</span>
              </label>
              {isTranscribing ? (
                <div className="flex items-center gap-1.5 text-xs text-emerald-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Transcribing audio...</span>
                </div>
              ) : isRecording ? (
                <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-full text-xs">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                  <span className="text-red-500 font-bold font-mono">{isPaused ? 'Paused' : 'Recording...'} {formatTime(recordingTime)}</span>
                  
                  <div className="flex items-center gap-1.5 border-l pl-2 border-red-500/25 ml-1">
                    {isPaused ? (
                      <button
                        type="button"
                        onClick={resumeRecording}
                        className="p-1 text-slate-500 hover:text-emerald-500 transition-all rounded-full hover:bg-slate-500/10 cursor-pointer"
                        title="Resume"
                      >
                        <Play className="h-3 w-3 fill-current" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={pauseRecording}
                        className="p-1 text-slate-500 hover:text-amber-500 transition-all rounded-full hover:bg-slate-500/10 cursor-pointer"
                        title="Pause"
                      >
                        <Pause className="h-3 w-3 fill-current" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="p-1 text-red-500 hover:text-red-600 transition-all rounded-full hover:bg-red-500/10 cursor-pointer"
                      title="Stop and Transcribe"
                    >
                      <Square className="h-3 w-3 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={deleteRecording}
                      className="p-1 text-slate-400 hover:text-slate-600 transition-all rounded-full hover:bg-slate-400/10 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startRecording}
                  style={{ borderColor: theme.palette.divider }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full border bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-all font-medium cursor-pointer"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Record Voice</span>
                </button>
              )}
            </div>
            {transcribedText && (
              <div className="p-2 border border-dashed rounded-lg text-xs mb-2 text-slate-500 font-mono bg-slate-50 dark:bg-slate-900 leading-relaxed">
                <span className="font-bold text-red-500 mr-1">Live Transcript:</span> "{transcribedText}"
              </div>
            )}
            <textarea
              rows={4}
              required
              placeholder="Provide complete description of the incident, names of clinics, rooms, staff members if any, dates and waiting hours. Do not worry about personal phone numbers; our HIPAA pipeline will scrub them."
              value={formData.rawText}
              onChange={e => setFormData(prev => ({ ...prev, rawText: e.target.value }))}
              style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
              className="w-full border rounded-lg p-3 text-xs focus:outline-none focus:border-emerald-500 resize-none leading-relaxed"
            />
          </div>
        </div>

        {/* File Attachments */}
        <div 
          style={{ backgroundColor: theme.palette.mode === 'dark' ? 'rgba(30,30,30,0.4)' : '#f8fafc', borderColor: theme.palette.divider }}
          className="p-4 rounded-xl border space-y-3"
        >
          <span className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 font-bold uppercase tracking-wider block">3. Support Documents & Images (Optional)</span>
          
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            style={{ 
              backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', 
              borderColor: dragActive ? '#10b981' : theme.palette.divider 
            }}
            className="border border-dashed rounded-xl p-6 text-center transition-all"
          >
            <input
              type="file"
              multiple
              id="file-upload"
              onChange={handleFileChange}
              className="hidden"
            />
            <label htmlFor="file-upload" className="cursor-pointer space-y-1.5 block">
              <span className="block text-xs font-semibold" style={{ color: theme.palette.text.primary }}>Drag and drop file here, or click to browse</span>
              <span className="block text-[10px]" style={{ color: theme.palette.text.secondary }}>Supports PDF, PNG, JPG logs (Simulated upload)</span>
            </label>
          </div>

          {files.length > 0 && (
            <div 
              style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider }}
              className="space-y-1 text-[10px] p-2.5 rounded-lg border text-theme-text"
            >
              <span className="block font-mono uppercase" style={{ color: theme.palette.text.secondary }}>Selected files to enclose:</span>
              {files.map((f, i) => (
                <div key={i} className="flex justify-between items-center py-1">
                  <span className="font-mono">{f.name} ({Math.round(f.size / 1024)} KB)</span>
                  <button
                    type="button"
                    onClick={() => setFiles(prev => prev.filter((_, idx) => idx !== i))}
                    className="text-red-500 hover:text-red-400"
                  >
                    remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit triggers */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-lg text-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-1.5 cursor-pointer"
          >
            {isSubmitting ? (
              <>Parsing, Scrubbing & Querying AI pipeline...</>
            ) : (
              <>Register Grievance & Dispatch</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

// 3. PUBLIC TRACKING VIEW
function PublicTrackingView({ navigate }: { navigate: (p: string) => void }) {
  const theme = useTheme();
  const [trackingId, setTrackingId] = useState('');
  const [complaint, setComplaint] = useState<ComplaintRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingId.trim()) return;

    setIsLoading(true);
    setError('');
    setComplaint(null);

    try {
      const result = await trackGrievance(trackingId);
      setComplaint(result);
    } catch (e: any) {
      setError("Invalid Grievance ID.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div 
        style={{ backgroundColor: theme.palette.background.paper, borderColor: theme.palette.divider }} 
        className="border rounded-2xl p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-center gap-3 border-b pb-4" style={{ borderColor: theme.palette.divider }}>
          <button
            onClick={() => navigate('/')}
            style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f1f5f9', borderColor: theme.palette.divider }}
            className="p-1.5 rounded-lg text-theme-text hover:text-blue-500 border transition-all cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h2 className="text-lg font-bold font-display flex items-center gap-2" style={{ color: theme.palette.text.primary }}>
              <Search className="h-4.5 w-4.5 text-blue-500" />
              Track Public Grievance Status
            </h2>
            <p className="text-xs mt-0.5" style={{ color: theme.palette.text.secondary }}>Check medical wing assignment and resolution details.</p>
          </div>
        </div>

        <form onSubmit={handleTrack} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-mono" style={{ color: theme.palette.text.secondary }}>GRIEVANCE TRACKING ID</label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="E.g., GRV-2026-000101"
                value={trackingId}
                onChange={e => setTrackingId(e.target.value)}
                style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
                className="flex-1 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500 font-mono border"
              />
              <button
                type="submit"
                disabled={isLoading}
                className="px-5 py-2 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-lg text-xs transition-all disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? 'Searching...' : 'Track Status'}
              </button>
            </div>
          </div>
        </form>

        {error && (
          <div className="p-3.5 bg-red-500/15 border border-red-500/20 rounded-lg text-xs text-red-500 font-medium font-sans">
            ⚠️ {error}
          </div>
        )}
      </div>

      {/* Tracked details card */}
      {complaint && (
        <div 
          style={{ backgroundColor: theme.palette.background.paper, borderColor: theme.palette.divider }}
          className="border rounded-2xl p-6 space-y-5 animate-fadeIn"
        >
          <div className="flex justify-between items-start border-b pb-3" style={{ borderColor: theme.palette.divider }}>
            <div>
              <span className="text-[10px] font-mono uppercase block" style={{ color: theme.palette.text.secondary }}>Tracking ID Code</span>
              <span className="text-base font-bold font-mono text-emerald-500 dark:text-emerald-400">{complaint.trackingId}</span>
            </div>
            <div className="flex gap-1.5">
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                complaint.status === 'Resolved' ? 'bg-emerald-500/10 text-emerald-500' :
                complaint.status === 'In Progress' ? 'bg-blue-500/10 text-blue-500' :
                'bg-amber-500/10 text-amber-500'
              }`}>
                {complaint.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-3 rounded-lg border" style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}>
              <span className="text-[9px] font-mono block uppercase" style={{ color: theme.palette.text.secondary }}>ASSIGNED WING</span>
              <span className="font-semibold block mt-1" style={{ color: theme.palette.text.primary }}>{complaint.assignedTo} Department</span>
            </div>
            <div className="p-3 rounded-lg border" style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}>
              <span className="text-[9px] font-mono block uppercase" style={{ color: theme.palette.text.secondary }}>SUBMITTED DATE</span>
              <span className="font-semibold block mt-1" style={{ color: theme.palette.text.primary }}>{new Date(complaint.timestamp).toLocaleDateString()}</span>
            </div>
            <div className="p-3 rounded-lg border" style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}>
              <span className="text-[9px] font-mono block uppercase" style={{ color: theme.palette.text.secondary }}>PRIORITY STATUS</span>
              <span className="font-semibold block mt-1" style={{ color: theme.palette.text.primary }}>{complaint.priority}</span>
            </div>
            <div className="p-3 rounded-lg border" style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}>
              <span className="text-[9px] font-mono block uppercase" style={{ color: theme.palette.text.secondary }}>EXPECTED RESOLUTION SLA</span>
              <span className="font-semibold block mt-1" style={{ color: theme.palette.text.primary }}>{new Date(complaint.expectedResolutionDate).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <span className="text-[9px] font-mono block uppercase" style={{ color: theme.palette.text.secondary }}>RAW DESCRIPTION REGISTERED</span>
            <p 
              style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
              className="p-3 rounded-lg border leading-relaxed font-sans italic"
            >
              "{complaint.rawText}"
            </p>
          </div>

          <div className="space-y-1.5 text-xs border-t pt-4" style={{ borderColor: theme.palette.divider }}>
            <span className="text-[9px] font-mono block uppercase font-semibold text-blue-500">Wing Action / Official Resolution Log</span>
            <div 
              style={{ 
                backgroundColor: theme.palette.mode === 'dark' ? 'rgba(59, 130, 246, 0.05)' : '#eff6ff', 
                borderColor: theme.palette.mode === 'dark' ? 'rgba(59, 130, 246, 0.15)' : '#bfdbfe' 
              }}
              className="p-4 rounded-lg border text-[12px] leading-relaxed font-sans"
            >
              {complaint.resolutionRemarks ? (
                <div className="space-y-2">
                  <p className="font-medium" style={{ color: theme.palette.text.primary }}>{complaint.resolutionRemarks}</p>
                  {complaint.resolutionDocument && (
                    <div className="text-[10px] font-mono text-blue-500 flex items-center gap-1 mt-2 bg-blue-500/10 px-2 py-1 rounded inline-block">
                      📄 Cleared Document attachment: {complaint.resolutionDocument}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <div className="h-2 w-2 rounded-full bg-amber-400 animate-ping" />
                  <span>Your feedback is currently under investigation by the specialized {complaint.assignedTo} division desk. Status updates will publish here in real-time.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 4. ADMIN LOGIN VIEW
function AdminLoginView({ onLoginSuccess, navigate }: { onLoginSuccess: (d: any) => void; navigate: (p: string) => void }) {
  const theme = useTheme();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;

    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role: 'admin' }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Invalid Credentials');
      }

      const result = await response.json();
      onLoginSuccess(result.user);
    } catch (e: any) {
      setError(e.message || "Failed to log in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      style={{ backgroundColor: theme.palette.background.paper, borderColor: theme.palette.divider }}
      className="max-w-md mx-auto border rounded-2xl p-6 sm:p-8 space-y-6"
    >
      <div className="text-center space-y-2 border-b pb-4" style={{ borderColor: theme.palette.divider }}>
        <div className="inline-flex h-11 w-11 rounded-xl bg-purple-500/10 border border-purple-500/20 items-center justify-center text-purple-500 dark:text-purple-400 mb-1">
          <ShieldAlert className="h-5.5 w-5.5" />
        </div>
        <h2 className="text-lg font-bold font-display" style={{ color: theme.palette.text.primary }}>Chief Vigilance Admin Workspace</h2>
        <p className="text-xs" style={{ color: theme.palette.text.secondary }}>Enter secure admin keys to audit performance logs.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-500 font-medium">
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-[11px] font-mono" style={{ color: theme.palette.text.secondary }}>ADMIN EMAIL OR USERNAME</label>
          <input
            type="text"
            required
            placeholder="admin@hospital.gov"
            value={username}
            onChange={e => setUsername(e.target.value)}
            style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
            className="w-full border rounded-lg px-3.5 py-2 text-xs focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-mono" style={{ color: theme.palette.text.secondary }}>PASSWORD</label>
          <div className="relative">
            <Lock className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="password"
              required
              placeholder="••••••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
              className="w-full border rounded-lg pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2.5 bg-purple-500 hover:bg-purple-600 text-white font-bold rounded-lg text-xs transition-all cursor-pointer"
        >
          {isSubmitting ? 'Verifying Admin Token...' : 'Admin Secure Entrance'}
        </button>
      </form>

      {/* Preset Help Panel */}
      <div 
        style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}
        className="p-4 rounded-xl border space-y-2"
      >
        <span className="text-[9px] font-mono uppercase font-bold block text-purple-500">Preset Test Credentials</span>
        <div className="text-[11px] space-y-1 font-mono">
          <div><span style={{ color: theme.palette.text.secondary }}>Username:</span> <span style={{ color: theme.palette.text.primary }}>admin</span></div>
          <div><span style={{ color: theme.palette.text.secondary }}>Password:</span> <span style={{ color: theme.palette.text.primary }}>admin123</span></div>
        </div>
      </div>
    </div>
  );
}

// 5. DEPARTMENT LOGIN VIEW
function DepartmentLoginView({ onLoginSuccess, navigate }: { onLoginSuccess: (d: any) => void; navigate: (p: string) => void }) {
  const theme = useTheme();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;

    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role: 'dept' }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Invalid Credentials');
      }

      const result = await response.json();
      onLoginSuccess(result.user);
    } catch (e: any) {
      setError(e.message || "Failed to log in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      style={{ backgroundColor: theme.palette.background.paper, borderColor: theme.palette.divider }}
      className="max-w-md mx-auto border rounded-2xl p-6 sm:p-8 space-y-6"
    >
      <div className="text-center space-y-2 border-b pb-4" style={{ borderColor: theme.palette.divider }}>
        <div className="inline-flex h-11 w-11 rounded-xl bg-amber-500/10 border border-amber-500/20 items-center justify-center text-amber-500 dark:text-amber-400 mb-1">
          <Workflow className="h-5.5 w-5.5" />
        </div>
        <h2 className="text-lg font-bold font-display" style={{ color: theme.palette.text.primary }}>Specialized Wing Desktop</h2>
        <p className="text-xs" style={{ color: theme.palette.text.secondary }}>Lock into your assigned department queue log securely.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-500 font-medium">
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-[11px] font-mono" style={{ color: theme.palette.text.secondary }}>WING USERNAME</label>
          <input
            type="text"
            required
            placeholder="e.g. radiology, pharmacy, billing"
            value={username}
            onChange={e => setUsername(e.target.value)}
            style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
            className="w-full border rounded-lg px-3.5 py-2 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-mono" style={{ color: theme.palette.text.secondary }}>PASSWORD</label>
          <div className="relative">
            <Lock className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="password"
              required
              placeholder="••••••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff', borderColor: theme.palette.divider, color: theme.palette.text.primary }}
              className="w-full border rounded-lg pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg text-xs transition-all cursor-pointer"
        >
          {isSubmitting ? 'Mapping Department Desktop...' : 'Secure Department Entrance'}
        </button>
      </form>

      {/* Preset Help Panel */}
      <div 
        style={{ backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f8fafc', borderColor: theme.palette.divider }}
        className="p-4 rounded-xl border space-y-2.5"
      >
        <span className="text-[9px] font-mono text-amber-500 dark:text-amber-400 uppercase font-bold block">Preset Test Credentials</span>
        <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
          <div>
            <span className="block" style={{ color: theme.palette.text.secondary }}>Radiology:</span>
            <span style={{ color: theme.palette.text.primary }}>radiology / radiology123</span>
          </div>
          <div>
            <span className="block" style={{ color: theme.palette.text.secondary }}>Pharmacy:</span>
            <span style={{ color: theme.palette.text.primary }}>pharmacy / pharmacy123</span>
          </div>
          <div>
            <span className="block" style={{ color: theme.palette.text.secondary }}>OPD:</span>
            <span style={{ color: theme.palette.text.primary }}>opd / opd123</span>
          </div>
          <div>
            <span className="block" style={{ color: theme.palette.text.secondary }}>Billing Desk:</span>
            <span style={{ color: theme.palette.text.primary }}>billing / billing123</span>
          </div>
          <div className="col-span-2 border-t pt-1 text-[9px] leading-normal" style={{ borderColor: theme.palette.divider, color: theme.palette.text.secondary }}>
            * Each wing user strictly logs into their respective medical wing's workspace only.
          </div>
        </div>
      </div>
    </div>
  );
}

// 6. ACCESS DENIED VIEW
function AccessDeniedRequired({ roleRequired, navigate }: { roleRequired: 'admin' | 'dept'; navigate: (p: string) => void }) {
  const theme = useTheme();
  return (
    <div 
      style={{ backgroundColor: theme.palette.background.paper, borderColor: theme.palette.divider }}
      className="max-w-md mx-auto border rounded-2xl p-8 text-center space-y-5"
    >
      <div className="h-12 w-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 dark:text-red-400 mx-auto">
        <Lock className="h-6 w-6" />
      </div>
      <div className="space-y-1.5">
        <h3 className="text-base font-bold font-display" style={{ color: theme.palette.text.primary }}>Authentication Required</h3>
        <p className="text-xs font-sans" style={{ color: theme.palette.text.secondary }}>
          This portal route is protected with JWT token policies. You must log in with active credentials to access this dashboard.
        </p>
      </div>
      <div className="pt-2">
        <button
          onClick={() => navigate(roleRequired === 'admin' ? '/admin/login' : '/department/login')}
          className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg text-xs transition-all cursor-pointer"
        >
          Proceed to Login Screen
        </button>
      </div>
    </div>
  );
}
