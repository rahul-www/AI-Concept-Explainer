import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { 
  BookOpen, Brain, GitGraph, Table as TableIcon, Link as LinkIcon, 
  Youtube, Search, Settings, X, ChevronRight, Loader2, Share2, 
  Copy, Lightbulb, ArrowRight, Sparkles, MessageSquare, HelpCircle, ZoomIn, ZoomOut, Paperclip,
  CheckCircle2, XCircle, AlertTriangle, History, Volume2, Play, 
  Square, Image as ImageIcon, FileText, Upload, Maximize2, LightbulbOff, Briefcase, FileDown,
  LogOut, User, Lock, Calendar, Trash2, Menu, Moon, Sun,
  Palette, Network
} from 'lucide-react';
import Pattern from './Pattern';

// --- Firebase Imports ---
import { initializeApp } from 'firebase/app';
import { getAnalytics } from "firebase/analytics"; 
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  signInAnonymously
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  doc, 
  setDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';

// --- Firebase Initialization ---
const firebaseConfig = {
  apiKey: "AIzaSyBUGvcGtS8jhunKBqdZbD2bzJ4W9j9HpBA",
  authDomain: "concept-proxy.firebaseapp.com",
  projectId: "concept-proxy",
  storageBucket: "concept-proxy.firebasestorage.app",
  messagingSenderId: "416658394190",
  appId: "1:416658394190:web:dc52e6dbe94e5b14a3071f",
  measurementId: "G-2Y456KBF60"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// const analytics = getAnalytics(app); // Analytics disabled for preview environment to prevent errors
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'concept-proxy-v1';

// --- Helper: Audio Conversion ---
const pcmToWav = (base64PCM) => {
  try {
    const binaryString = window.atob(base64PCM);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) { bytes[i] = binaryString.charCodeAt(i); }
    const numChannels = 1; const sampleRate = 24000;
    const byteRate = sampleRate * numChannels * 2; const blockAlign = numChannels * 2;
    const dataSize = bytes.length; const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);
    const writeString = (offset, string) => { for (let i = 0; i < string.length; i++) view.setUint8(offset + i, string.charCodeAt(i)); };
    writeString(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); writeString(8, 'WAVE'); writeString(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, byteRate, true); view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true); writeString(36, 'data'); view.setUint32(40, dataSize, true);
    new Uint8Array(buffer, 44).set(bytes);
    return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
  } catch (e) { return null; }
};

const fileToGenerativePart = async (file) => {
  const base64EncodedDataPromise = new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result.split(',')[1]);
    reader.readAsDataURL(file);
  });
  return { inlineData: { data: await base64EncodedDataPromise, mimeType: file.type } };
};

// --- Mermaid Component ---
const MermaidChart = ({ chartDefinition, darkMode }) => {
  const [svg, setSvg] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    const setupMermaid = async () => {
      try {
        // Check if mermaid is already present in the window object
        if (!window.mermaid) {
          const script = document.createElement('script');
          script.src = 'https://cdn.jsdelivr.net/npm/mermaid@10.6.1/dist/mermaid.min.js';
          script.async = true;
          document.body.appendChild(script);
          
          // Wait for script to load
          await new Promise(resolve => script.onload = resolve);
          
          // Initialize configuration
          window.mermaid.initialize({ 
            startOnLoad: false, 
            securityLevel: 'loose', 
            theme: darkMode ? 'dark' : 'default',
            flowchart: { htmlLabels: true } 
          });
        } else {
          // If mermaid is already loaded, just update the theme config
          window.mermaid.initialize({ theme: darkMode ? 'dark' : 'default' });
        }
        renderChart();
      } catch (e) { 
        console.error("Mermaid load error:", e);
        setError("Failed to load charting library."); 
      }
    };

    const renderChart = async () => {
      if (!chartDefinition || !window.mermaid) return;
      try {
        // Cleanup: Remove code block formatting and comments which break rendering
        // 1. Remove markdown code block fences
        // 2. Remove comments starting with %% until end of line (using multiline flag)
        let cleanDef = chartDefinition
          .replace(/```mermaid/g, '')
          .replace(/```/g, '')
          .replace(/%%.*$/gm, '') 
          .trim();
        
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        const { svg } = await window.mermaid.render(id, cleanDef);
        setSvg(svg); 
        setError(null);
      } catch (err) { 
        console.error("Mermaid parsing failed", err);
        setError("Could not render chart."); 
      }
    };

    setupMermaid();
  }, [chartDefinition, darkMode]);

  if (error) return <div className="text-xs font-mono p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg flex items-center gap-2"><AlertTriangle size={14} /> Map Unavailable (Syntax Error)</div>;
  return (
    <div 
      className="mermaid-container w-full h-full overflow-auto p-4 flex justify-center items-center" 
      dangerouslySetInnerHTML={{ __html: svg }} 
    />
  );
};

// --- NEW: Searching Loader Component ---
const SearchingLoader = () => {
  return (
    <>
      <style>{`
        .loader-wrapper {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          color: currentColor;
          user-select: none;
          gap: 10px;
        }

        .loader {
          width: 20px;
          height: 20px;
          aspect-ratio: 1 / 1;
          border-radius: 50%;
          background-color: transparent;
          animation: loader-rotate 1.5s linear infinite;
          z-index: 0;
        }

        @keyframes loader-rotate {
          0% {
            transform: rotate(90deg);
            box-shadow:
              0 1px 1px 0 #e2e8f0 inset,
              0 3px 5px 0 #a78bfa inset,
              0 4px 4px 0 #60a5fa inset;
          }
          50% {
            transform: rotate(270deg);
            background: #6366f1;
            box-shadow:
              0 1px 1px 0 #f3f4f6 inset,
              0 3px 5px 0 #f87171 inset,
              0 4px 4px 0 #fde047 inset;
          }
          100% {
            transform: rotate(450deg);
            box-shadow:
              0 1px 1px 0 #e2e8f0 inset,
              0 3px 5px 0 #f472b6 inset,
              0 4px 4px 0 #67e8f9 inset;
          }
        }
        .letter-wrapper { display: flex; gap: 1px; }
        .loader-letter {
          display: inline-block;
          opacity: 0.4;
          transform: translateY(0);
          animation: loader-letter-anim 2s infinite;
          z-index: 1;
          border-radius: 50ch;
          border: none;
        }
        .loader-letter:nth-child(1) { animation-delay: 0s; }
        .loader-letter:nth-child(2) { animation-delay: 0.1s; }
        .loader-letter:nth-child(3) { animation-delay: 0.2s; }
        .loader-letter:nth-child(4) { animation-delay: 0.3s; }
        .loader-letter:nth-child(5) { animation-delay: 0.4s; }
        .loader-letter:nth-child(6) { animation-delay: 0.5s; }
        .loader-letter:nth-child(7) { animation-delay: 0.6s; }
        .loader-letter:nth-child(8) { animation-delay: 0.7s; }
        .loader-letter:nth-child(9) { animation-delay: 0.8s; }
        @keyframes loader-letter-anim {
          0%, 100% { opacity: 0.4; transform: translateY(0); }
          20% { opacity: 1; transform: scale(1.15); }
          40% { opacity: 0.7; transform: translateY(0); }
        }
      `}</style>
      <div className="loader-wrapper">
        <div className="loader" />
        <div className="letter-wrapper">
          <span className="loader-letter">A</span>
          <span className="loader-letter">n</span>
          <span className="loader-letter">a</span>
          <span className="loader-letter">l</span>
          <span className="loader-letter">y</span>
          <span className="loader-letter">z</span>
          <span className="loader-letter">i</span>
          <span className="loader-letter">n</span>
          <span className="loader-letter">g</span>
        </div>
      </div>
    </>
  );
};

// --- Utility Components ---

const TypewriterText = ({ text, speed = 10 }) => {
  const [displayedText, setDisplayedText] = useState('');
  
  useEffect(() => {
    setDisplayedText('');
    let i = 0;
    const interval = setInterval(() => {
      if (i < text.length) {
        setDisplayedText((prev) => prev + text.charAt(i));
        i++;
      } else {
        clearInterval(interval);
      }
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);

  return <div className="leading-relaxed whitespace-pre-wrap">{displayedText}</div>;
};

// --- Login / Signup Component ---
const AuthScreen = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [age, setAge] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      let userCredential;
      if (isLogin) {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } else {
        if (!age) throw new Error("Age is required for sign up.");
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, 'artifacts', appId, 'users', userCredential.user.uid, 'profile', 'main'), {
          email: email,
          age: age,
          createdAt: serverTimestamp()
        });
      }
    } catch (err) {
      let msg = err.message || "Authentication failed";
      if (msg.includes('auth/operation-not-allowed')) {
        msg = "Email/Password sign-in is not enabled in your Firebase Console.";
      } else {
        msg = msg.replace('Firebase: ', '');
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInAnonymously(auth);
    } catch (err) {
      setError("Guest login failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black flex items-center justify-center p-4 transition-colors duration-300">
      <div className="bg-white dark:bg-slate-800 max-w-md w-full rounded-3xl shadow-2xl p-8 animate-in zoom-in-95 duration-300 border border-slate-100 dark:border-slate-700">
        <div className="text-center mb-8">
          <div className="bg-indigo-600 w-14 h-14 rounded-2xl text-white flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/30">
            <Brain size={28} />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Concept<span className="text-indigo-500">Proxy</span></h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Your intelligent knowledge companion</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <User size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
              <input 
                type="email" 
                required
                className="w-full pl-11 p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-slate-900 dark:text-white"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          {!isLogin && (
            <div className="animate-in slide-in-from-top-2">
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Your Age</label>
              <div className="relative">
                <Calendar size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                <input 
                  type="number" 
                  required
                  className="w-full pl-11 p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-900 dark:text-white"
                  placeholder="e.g. 24"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
              <input 
                type="password" 
                required
                className="w-full pl-11 p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-900 dark:text-white"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {error && <div className="text-red-500 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-xl flex items-center gap-2 font-medium"><AlertTriangle size={16}/>{String(error)}</div>}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {loading ? <Loader2 className="animate-spin mx-auto" /> : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>

        <div className="my-6 flex items-center gap-4 text-xs font-bold text-slate-400 dark:text-slate-600 uppercase tracking-widest">
          <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
          OR
          <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
        </div>

        <button 
          onClick={handleGuestLogin}
          disabled={loading}
          className="w-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 py-3.5 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-600 transition-all disabled:opacity-50 transform hover:scale-[1.02] active:scale-[0.98]"
        >
          Continue as Guest
        </button>

        <div className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400 font-medium">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button 
            onClick={() => { setIsLogin(!isLogin); setError(null); }}
            className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
          >
            {isLogin ? 'Sign Up' : 'Log In'}
          </button>
        </div>
      </div>
    </div>
  );
};

// --- History Sidebar ---
const HistorySidebar = ({ isOpen, onClose, history, onSelect, onDelete }) => {
  return (
    <>
      {/* Backdrop */}
      {isOpen && <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity" onClick={onClose}></div>}
      
      {/* Drawer */}
      <div className={`fixed inset-y-0 left-0 z-50 w-80 bg-white dark:bg-slate-900 shadow-2xl transform transition-transform duration-300 ease-in-out border-r border-slate-200 dark:border-slate-800 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-full flex flex-col">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900">
            <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
              <History size={20} className="text-indigo-600 dark:text-indigo-400" /> History
            </h3>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors">
              <X size={18} className="text-slate-500 dark:text-slate-400" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {history.length === 0 ? (
              <div className="text-center text-slate-400 dark:text-slate-600 py-10 text-sm font-medium">No saved conversations yet.</div>
            ) : (
              history.map((item) => (
                <div key={item.id} className="group relative bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 rounded-xl p-3.5 hover:border-indigo-200 dark:hover:border-indigo-500/30 hover:shadow-md transition-all cursor-pointer" onClick={() => onSelect(item)}>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm truncate pr-6">{String(item.title || item.query)}</h4>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5 font-medium flex items-center gap-1">
                    <Calendar size={10}/> {item.timestamp?.seconds ? new Date(item.timestamp.seconds * 1000).toLocaleDateString() : 'Just now'}
                  </p>
                  <button 
                    onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                    className="absolute right-2 top-3 opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
};

// --- Expanded Map Modal using Portal ---
const ExpandedMapModal = ({ chartDefinition, darkMode, onClose }) => {
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef({ x: 0, y: 0 });
  const positionStartRef = useRef({ x: 0, y: 0 });

  // Prevent body from scrolling when the modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Cleanup function to restore scroll on unmount
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const handleMouseDown = (e) => {
    if (zoom <= 1) return; // Only allow dragging when zoomed
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    positionStartRef.current = { ...position };
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPosition({
      x: positionStartRef.current.x + dx,
      y: positionStartRef.current.y + dy,
    });
  };

  // Reset position if zoom is reset to 1
  useEffect(() => {
    if (zoom <= 1) {
      setPosition({ x: 0, y: 0 });
    }
  }, [zoom]);

  // Use a portal to render the modal at the root level, avoiding CSS stacking issues.
  return ReactDOM.createPortal(
    <>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[90] animate-in fade-in-25" onClick={onClose}></div>
      
      {/* Slider controls at the top left */}
      <div className="fixed top-6 left-6 z-[100] bg-white/20 dark:bg-black/20 backdrop-blur-lg p-3 rounded-2xl border border-white/10 dark:border-black/10 flex items-center gap-4 animate-in fade-in zoom-in-95">
        <ZoomOut size={18} className="text-white" />
        <input
          type="range"
          min="0.5"
          max="2.5"
          step="0.1"
          value={zoom}
          onChange={(e) => setZoom(parseFloat(e.target.value))}
          className="w-40 h-2 bg-white/30 rounded-lg appearance-none cursor-pointer accent-indigo-400"
        />
        <ZoomIn size={18} className="text-white" />
      </div>

      <div 
        className={`fixed top-1/2 left-1/2 z-[99] animate-in fade-in-25 zoom-in-95 ${zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''}`}
        style={{ 
          transform: `translate(calc(-50% + ${position.x}px), calc(-50% + ${position.y}px)) scale(${zoom})`, 
          transition: isDragging ? 'none' : 'transform 0.2s ease-out' 
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp} // Stop dragging if mouse leaves the modal
      >
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-3 text-lg">
              <GitGraph size={20} className="text-indigo-600 dark:text-indigo-400" /> Process Map
            </h3>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              <X size={18} />
            </button>
          </div>
          <div className="overflow-auto max-h-[80vh] max-w-[90vw] p-4">
            <MermaidChart chartDefinition={chartDefinition} darkMode={darkMode} />
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};

// --- NEW: PDF Report Component (for printing) ---
const ReportForPDF = React.forwardRef(({ data, quizData, debateData, timelineData, mythBusterData, realWorldAppsData, relatedTopics, generatedImage, darkMode }, ref) => {
  if (!data) return null;

  return (
    <div ref={ref} className={`pdf-report ${darkMode ? 'dark' : ''}`} style={{ width: '800px', padding: '40px', color: '#111827', background: '#ffffff' }}>
      <style>{`
        .pdf-report.dark { background: #020617; color: #f8fafc; }
        .pdf-report h1 { font-size: 36px; font-weight: 800; margin-bottom: 8px; color: #4f46e5; }
        .pdf-report.dark h1 { color: #818cf8; }
        .pdf-report h2 { font-size: 24px; font-weight: 800; margin-top: 40px; margin-bottom: 16px; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px; }
        .pdf-report.dark h2 { border-color: #334155; }
        .pdf-report h3 { font-size: 18px; font-weight: 700; margin-top: 24px; margin-bottom: 12px; }
        .pdf-report p, .pdf-report li { font-size: 14px; line-height: 1.6; margin-bottom: 12px; }
        .pdf-report ul { list-style-position: inside; padding-left: 16px; }
        .pdf-report strong { font-weight: 700; color: #000; }
        .pdf-report.dark strong { color: #fff; }
        .pdf-report .mermaid-container svg { background: #f9fafb; }
        .pdf-report .mermaid-container { overflow: visible !important; height: auto !important; display: block !important; text-align: center; }
        .pdf-report .mermaid-container svg { max-width: 80% !important; max-height: 800px !important; width: auto !important; height: auto !important; display: inline-block !important; }
        .pdf-report.dark .mermaid-container svg { background: #1e293b; }
        .pdf-report .page-break { page-break-after: always; }
        .pdf-report .pdf-page { padding-bottom: 40px; padding-left: 40px; padding-right: 40px; } /* Add padding to prevent trimming and for side margins */
      `}</style>
      <div className="pdf-page">
        <h1>{data.concept_title}</h1>
        <p style={{ marginBottom: '40px' }}>Generated by ConceptProxy</p>
        <h2>Simple Explanation (ELI5)</h2>
        <p>{data.simple_explanation}</p>

        <h2>Key Takeaways</h2>
        <ul>{data.key_takeaways.map((item, i) => <li key={i}>{item}</li>)}</ul>
      </div>

      <div className="pdf-page">
        <h2>Deep Analysis</h2>
        {data.deep_interpretation.split('\n').map((line, i) => {
          if (line.trim().startsWith('**')) return <h3 key={i}>{line.replace(/\*\*/g, '')}</h3>;
          if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) return <ul key={i}><li>{line.replace(/^[-*]\s/, '')}</li></ul>;
          return <p key={i}>{line}</p>;
        })}
      </div>

      {data.flowchart_mermaid && <div className="pdf-page"><h2>Process Map</h2><MermaidChart chartDefinition={data.flowchart_mermaid} darkMode={darkMode} /></div>}
      
      {generatedImage && <div className="pdf-page"><h2>AI Visual Representation</h2><img src={generatedImage} style={{ maxWidth: '100%', borderRadius: '8px' }} alt="AI Visual"/></div>}

      {data.comparison_table && (
        <div className="pdf-page">
          <h2>Comparative Analysis</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#f3f4f6' }}>{data.comparison_table.headers.map((h, i) => <th key={i} style={{ padding: '8px', border: '1px solid #d1d5db', textAlign: 'left' }}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {data.comparison_table.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} style={{ padding: '8px', border: '1px solid #d1d5db' }}>{cell}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      )}

      {relatedTopics && <div className="pdf-page"><h2>Related Concepts</h2><ul>{relatedTopics.map((topic, i) => <li key={i}>{topic}</li>)}</ul></div>}

      {mythBusterData && (
        <div className="pdf-page">
          <h2>Myth Buster</h2>
          {mythBusterData.map((m, i) => (
            <div key={i} style={{ border: '1px solid #fef3c7', background: '#fefce8', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
              <p style={{ textDecoration: 'line-through', color: '#9a3412', fontWeight: '700' }}>MYTH: "{m.myth}"</p>
              <p style={{ color: '#166534', fontWeight: '500' }}>FACT: {m.correction}</p>
            </div>
          ))}
        </div>
      )}

      {realWorldAppsData && (
        <div className="pdf-page">
          <h2>Real-World Applications</h2>
          {realWorldAppsData.map((app, i) => (
            <div key={i} style={{ border: '1px solid #d1fae5', background: '#f0fdf4', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
              <h3 style={{ marginTop: 0, fontSize: '16px' }}>{app.application} ({app.domain})</h3>
              <p style={{ marginBottom: 0 }}>{app.description}</p>
            </div>
          ))}
        </div>
      )}

      {timelineData && (
        <div className="pdf-page">
          <h2>Historical Timeline</h2>
          {timelineData.map((event, i) => (
            <div key={i} style={{ marginBottom: '16px' }}>
              <h3 style={{ marginTop: 0, fontSize: '16px' }}>{event.year}: {event.event}</h3>
              <p style={{ marginBottom: 0 }}>{event.description}</p>
            </div>
          ))}
        </div>
      )}

      {debateData && (
        <div className="pdf-page">
          <h2>Debate Points</h2>
          {debateData.map((d, i) => (
            <div key={i} style={{ background: i % 2 === 0 ? '#f3f4f6' : '#eef2ff', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
              <h3 style={{ marginTop: 0, fontSize: '14px', textTransform: 'uppercase' }}>{d.role}</h3>
              <p style={{ marginBottom: 0 }}>{d.text}</p>
            </div>
          ))}
        </div>
      )}

      {quizData && (
        <div className="pdf-page">
          <h2>Knowledge Check</h2>
          {quizData.map((q, i) => (
            <div key={q.id} style={{ marginBottom: '24px' }}>
              <h3 style={{ marginTop: 0, fontSize: '16px' }}>{i + 1}. {q.question}</h3>
              <ul style={{ paddingLeft: '20px', listStyleType: 'circle' }}>
                {q.options.map((option, j) => (
                  <li key={j} style={{ marginBottom: '8px' }}>{option}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

// --- Main Application ---
export default function ConceptProxyApp() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [historyItems, setHistoryItems] = useState([]);
  const [apiKeys, setApiKeys] = useState(() => {
    const saved = localStorage.getItem('concept_api_keys');
    if (saved) {
      return { gemini: '', openai: '', anthropic: '', ...JSON.parse(saved) };
    }
    const legacy = localStorage.getItem('gemini_api_key');
    return { gemini: legacy || '', openai: '', anthropic: '' };
  });
  const [provider, setProvider] = useState(() => localStorage.getItem('concept_provider') || 'gemini');
  const [showSettings, setShowSettings] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('concept_theme');
    if (savedTheme) return savedTheme === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  
  // App Content State
  const [query, setQuery] = useState('');
  const [files, setFiles] = useState([]);
  const [inputType, setInputType] = useState('text');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('deep');

  // Animation State
  const [wave, setWave] = useState({ active: false, x: 0, y: 0, targetMode: null });
  const [buttonRipple, setButtonRipple] = useState({ active: false, x: 0, y: 0 });

  // Feature State
  const [quizData, setQuizData] = useState(null);
  const [debateData, setDebateData] = useState(null);
  const [mythBusterData, setMythBusterData] = useState(null);
  const [realWorldAppsData, setRealWorldAppsData] = useState(null);
  const [timelineData, setTimelineData] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [generatedImage, setGeneratedImage] = useState(null); 
  const [relatedTopics, setRelatedTopics] = useState(null);
  const audioRef = useRef(null);
  const [loadingFeature, setLoadingFeature] = useState(null);
  const popoverRef = useRef(null);
  const abortControllerRef = useRef(null);
  const [showInputSelectors, setShowInputSelectors] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const reportRef = useRef(null);

  // --- Auth & Data Effects ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Theme Effect
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('concept_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('concept_theme', 'light');
    }
  }, [darkMode]);

  // Click-away listener for input selector popover
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setShowInputSelectors(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [popoverRef]);

  // Load History
  useEffect(() => {
    if (!user) {
      setHistoryItems([]);
      return;
    }
    const collectionRef = collection(db, 'artifacts', appId, 'users', user.uid, 'history');
    const unsubHistory = onSnapshot(collectionRef, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      items.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
      setHistoryItems(items);
    }, (err) => {
      console.error("Firestore history error:", err);
    });
    return () => unsubHistory();
  }, [user]);

  const handleThemeToggle = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rippleX = e.clientX - rect.left;
    const rippleY = e.clientY - rect.top;
    setButtonRipple({ active: true, x: rippleX, y: rippleY });
    setTimeout(() => setButtonRipple({ active: false, x: 0, y: 0 }), 600);

    const waveX = rect.left + rect.width / 2;
    const waveY = rect.top + rect.height / 2;
    const targetMode = !darkMode ? 'dark' : 'light';
    setWave({ active: true, x: waveX, y: waveY, targetMode });

    setTimeout(() => setDarkMode(!darkMode), 400);
    setTimeout(() => setWave({ active: false, x: 0, y: 0, targetMode: null }), 1200);
  };

  const updateApiKey = (providerKey, value) => {
    const newKeys = { ...apiKeys, [providerKey]: value };
    setApiKeys(newKeys);
    localStorage.setItem('concept_api_keys', JSON.stringify(newKeys));
    if (providerKey === 'gemini') localStorage.setItem('gemini_api_key', value); // Legacy sync
  };

  const updateProvider = (p) => {
    setProvider(p);
    localStorage.setItem('concept_provider', p);
  };

  const saveToHistory = async (resultData, originalQuery) => {
    if (!user) return;
    try {
      const safeData = JSON.stringify(resultData);
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'history'), {
        query: originalQuery,
        title: resultData.concept_title,
        data: safeData,
        timestamp: serverTimestamp()
      });
    } catch (e) {
      console.error("Save history failed", e);
    }
  };

  const deleteHistoryItem = async (id) => {
    if (!user) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'history', id));
  };

  const loadHistoryItem = (item) => {
    let parsedData = item.data;
    if (typeof item.data === 'string') {
        try { parsedData = JSON.parse(item.data); } catch (e) { return; }
    }
    setData(parsedData);
    setQuery(item.query); setFiles([]);
    setQuizData(null); setDebateData(null); setTimelineData(null); setAudioUrl(null); setGeneratedImage(null); setRelatedTopics(null); setMythBusterData(null); setRealWorldAppsData(null);
    setShowHistory(false);
  };

  // --- Generative Logic ---
  const generateContent = async (payloadParts, model = 'gemini-2.5-flash-preview-09-2025', isJson = true, signal) => {
    const key = apiKeys[provider];
    if (!key) { setShowSettings(true); throw new Error(`API Key for ${provider} required`); }
    
    const maxRetries = 5; let delay = 1000;
    for (let i = 0; i <= maxRetries; i++) {
      if (signal?.aborted) {
        throw new DOMException('Aborted by user', 'AbortError');
      }

      try {
        let rawText = '';

        if (provider === 'openai') {
          const textPart = payloadParts.find(p => p.text)?.text || '';
          const imageParts = payloadParts.filter(p => p.inlineData);
          
          const messages = [{
            role: 'user',
            content: [
              { type: 'text', text: textPart },
              ...imageParts.map(img => ({ type: 'image_url', image_url: { url: `data:${img.inlineData.mimeType};base64,${img.inlineData.data}` } }))
            ]
          }];

          const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
            body: JSON.stringify({ model: 'gpt-4o', messages, response_format: isJson ? { type: "json_object" } : undefined, temperature: 0.7 }),
            signal
          });
          const res = await response.json();
          if (res.error) throw new Error(res.error.message);
          rawText = res.choices?.[0]?.message?.content;

        } else if (provider === 'anthropic') {
          const textPart = payloadParts.find(p => p.text)?.text || '';
          const imageParts = payloadParts.filter(p => p.inlineData);

          const messages = [{
            role: 'user',
            content: [
              ...imageParts.map(img => ({ type: 'image', source: { type: 'base64', media_type: img.inlineData.mimeType, data: img.inlineData.data } })),
              { type: 'text', text: textPart }
            ]
          }];

          const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'dangerously-allow-browser': 'true' },
            body: JSON.stringify({ model: 'claude-3-5-sonnet-20240620', max_tokens: 4096, messages, system: isJson ? "Output valid JSON only." : "" }),
            signal
          });
          const res = await response.json();
          if (res.error) throw new Error(res.error.message);
          rawText = res.content?.[0]?.text;

        } else {
          // Gemini (Default)
          const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: payloadParts }] }),
            signal: signal
          });
          if (response.status === 503 || response.status === 429) throw new Error(`Model Overloaded (${response.status})`);
          const result = await response.json();
          if (result.error) throw new Error(result.error.message);
          rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
        }

        if (!rawText) throw new Error("No content returned.");
        if (isJson) { rawText = rawText.replace(/```json/g, '').replace(/```/g, ''); return JSON.parse(rawText); }
        return rawText;
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        if (i === maxRetries) throw err;
        await new Promise(r => setTimeout(r, delay)); delay *= 2;
      }
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim() && files.length === 0) return;
    setLoading(true); setError(null); setData(null); setMythBusterData(null); setRealWorldAppsData(null);
    setQuizData(null); setDebateData(null); setTimelineData(null); setAudioUrl(null); setGeneratedImage(null); setRelatedTopics(null); 

    let promptText = `
      You are an advanced Concept Proxy. Topic: "${query}".
      Provide a COMPREHENSIVE, ACADEMIC-GRADE deep dive.
      
      CRITICAL FORMATTING RULES:
      1. Do NOT use LaTeX or MathJax (no $, $$, \\frac). Use plain text (e.g. 1/2, x^2).
      2. Output VALID JSON ONLY.
      3. For 'flowchart_mermaid':
         - Use 'graph TD'.
         - WRAP ALL NODE TEXT IN DOUBLE QUOTES.
         - Do NOT use comments (%%).
      Return JSON Schema:
      {
        "concept_title": "Precise Title",
        "deep_interpretation": "Detailed, bold explanation (400+ words). Use markdown bullets and bold text heavily.",
        "simple_explanation": "Simple analogy (150 words).",
        "flowchart_mermaid": "Mermaid string (graph TD...)",
        "comparison_table": { "headers": ["Aspect", "A", "B"], "rows": [["Feature 1", "Value A", "Value B"]] },
        "key_takeaways": ["Point 1", "Point 2", "Point 3", "Point 4"],
        "references": [ { "title": "Source", "url": "Query" }, { "title": "Video", "url": "Video Query" } ]
      }
    `;

    const payloadParts = [{ text: promptText }];
    if (files.length > 0) {
      try {
        for (const file of files) {
          const filePart = await fileToGenerativePart(file);
          payloadParts.push(filePart);
        }
        payloadParts[0].text = `Analyze the following file(s) deeply. ${promptText}`;
      } catch (err) { setError("File processing failed."); setLoading(false); return; }
    }

    try {
      abortControllerRef.current = new AbortController();
      const parsedData = await generateContent(payloadParts, 'gemini-2.5-flash-preview-09-2025', true, abortControllerRef.current.signal);
      setData(parsedData);
      setActiveTab('deep');
      saveToHistory(parsedData, query);
    } catch (err) { 
      if (err.name !== 'AbortError') {
        setError(err.message || "Failed."); 
      }
    } 
    finally { setLoading(false); }
  };

  const handleFeature = async (type, promptTemplate) => {
    setLoadingFeature(type);
    try {
      const result = await generateContent([{ text: promptTemplate }]);
      if (type === 'quiz') setQuizData(result);
      if (type === 'debate') setDebateData(result);
      if (type === 'timeline') setTimelineData(result);
      if (type === 'myth') setMythBusterData(result);
      if (type === 'apps') setRealWorldAppsData(result);
    } catch (err) { setError(`${type} failed: ${err.message}`); }
    finally { setLoadingFeature(null); }
  };

  const generateAudio = async () => {
    setLoadingFeature('audio');
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKeys.gemini}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Overview of ${data.concept_title}. ${data.simple_explanation}` }] }],
          generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } }
        })
      });
      const res = await response.json();
      const audioData = res.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (audioData) setAudioUrl(pcmToWav(audioData));
    } catch (err) { setError("Audio failed."); } finally { setLoadingFeature(null); }
  };

  const toggleAudio = async () => {
    if (!audioRef.current && audioUrl) {
      const audio = new Audio(audioUrl);
      audio.onended = () => setIsPlayingAudio(false);
      audioRef.current = audio;
    }
    if (!audioRef.current) return;
    if (isPlayingAudio) { audioRef.current.pause(); setIsPlayingAudio(false); }
    else { try { setIsPlayingAudio(true); await audioRef.current.play(); } catch (e) { setIsPlayingAudio(false); } }
  };

  // --- NEW: Image Generation Handler ---
  const handleGenerateImage = async () => {
    setLoadingFeature('image');
    try {
      // Direct prompt to image model for speed
      const imagePrompt = `A high-quality, educational, 3D rendered illustration representing the concept of "${data.concept_title}". Minimalist, abstract, clean background, suitable for a science or technology textbook.`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key=${apiKeys.gemini}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: [{ prompt: imagePrompt }],
          parameters: { sampleCount: 1 }
        })
      });

      const result = await response.json();
      if (result.error) throw new Error(result.error.message);
      
      const base64Image = result.predictions?.[0]?.bytesBase64Encoded;
      if (base64Image) setGeneratedImage(`data:image/png;base64,${base64Image}`);
      else throw new Error("No image returned.");
    } catch (err) {
      setError("Image generation failed: " + err.message);
    } finally {
      setLoadingFeature(null);
    }
  };

  // --- NEW: PDF Generation Handler ---
  const handleDownloadPdf = async () => {
    setLoadingFeature('pdf');
    try {
      // Dynamically load libraries
      const { default: jsPDF } = await import('jspdf');
      const { default: html2canvas } = await import('html2canvas');

      const reportElement = reportRef.current;
      if (!reportElement) throw new Error("Report element not found.");

      // Prepare the report for rendering but keep it off-screen and invisible
      reportElement.style.position = 'absolute';
      reportElement.style.left = '0px';
      reportElement.style.top = '0px';
      reportElement.style.zIndex = '-1';
      reportElement.style.opacity = '0';

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const pageElements = reportElement.querySelectorAll('.pdf-page');

      for (let i = 0; i < pageElements.length; i++) {
        const pageElement = pageElements[i];
        const canvas = await html2canvas(pageElement, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          windowWidth: reportElement.scrollWidth,
          windowHeight: reportElement.scrollHeight,
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.9); // Use JPEG for compression
        const imgProps = pdf.getImageProperties(imgData);
        const ratio = imgProps.height / imgProps.width;
        const imgHeight = pdfWidth * ratio;
        
        let heightLeft = imgHeight;
        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, imgHeight);
      }

      pdf.save(`ConceptProxy - ${data.concept_title || 'Report'}.pdf`);
      reportElement.style.position = 'fixed'; reportElement.style.left = '-9999px'; reportElement.style.top = '-9999px';
    } catch (err) { setError("PDF generation failed: " + err.message); } finally { setLoadingFeature(null); }
  };

  // --- NEW: Related Topics Handler ---
  const handleRelatedTopics = async () => {
    setLoadingFeature('related');
    try {
      const prompt = `Suggest 4 distinct, intriguing related topics to "${data.concept_title}" that would be excellent follow-up studies. Return ONLY a JSON array of strings. Example: ["Topic A", "Topic B"]`;
      const result = await generateContent([{ text: prompt }]);
      setRelatedTopics(result);
    } catch (err) {
      setError("Related topics failed.");
    } finally {
      setLoadingFeature(null);
    }
  };

  // --- Handle Click on Related Topic ---
  const handleTopicClick = (topic) => {
      setQuery(topic);
      // We can't easily trigger handleSearch directly due to event object, 
      // so we manually trigger the logic:
      // NOTE: Ideally refactor handleSearch to separate logic from event
      // For now, user clicks Analyze manually or we refactor. 
      // Let's just set the query so user can click.
      // OR better: use useEffect or refactor. Let's keep it simple: set query and scroll up.
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoHome = () => {
    setData(null);
    setQuery(''); setFiles([]);
    setError(null);
    setQuizData(null);
    setDebateData(null);
    setTimelineData(null);
    setAudioUrl(null);
    setGeneratedImage(null);
    setRelatedTopics(null);
    setMythBusterData(null);
    setRealWorldAppsData(null);
  };

  const handleRemoveFile = (indexToRemove) => {
    setFiles(files.filter((_, index) => index !== indexToRemove));
  };

  // --- Style Definitions for explicit classes ---
  const buttonStyles = {
    purple: {
        active: 'bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-700',
        inactive: 'hover:border-purple-300 dark:hover:border-purple-500 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20'
    },
    orange: {
        active: 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-700',
        inactive: 'hover:border-orange-300 dark:hover:border-orange-500 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/20'
    },
    blue: {
        active: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700',
        inactive: 'hover:border-blue-300 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20'
    },
    pink: {
        active: 'bg-pink-50 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300 border-pink-200 dark:border-pink-700',
        inactive: 'hover:border-pink-300 dark:hover:border-pink-500 hover:text-pink-600 dark:hover:text-pink-400 hover:bg-pink-50 dark:hover:bg-pink-900/20'
    },
    indigo: {
        active: 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-700',
        inactive: 'hover:border-indigo-300 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20'
    },
    cyan: {
        active: 'bg-cyan-50 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-700',
        inactive: 'hover:border-cyan-300 dark:hover:border-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-900/20'
    }
  };

  const RenderText = ({ text }) => (
    <div className="space-y-6 text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
      {text?.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-2"/>;
        if (line.trim().startsWith('**') && line.length < 80) return <h4 key={i} className="text-xl font-extrabold text-slate-900 dark:text-white mt-6 tracking-tight">{line.replace(/\*\*/g, '')}</h4>;
        if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
           const content = line.replace(/^[-*]\s/, '');
           return (
             <div key={i} className="flex gap-4 ml-2 group">
               <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 mt-2.5 shrink-0 group-hover:scale-125 transition-transform"/>
               <div className="text-lg">
                 {content.split(/(\*\*.*?\*\*)/g).map((part, j) => {
                    if (part.startsWith('**') && part.endsWith('**')) return <strong key={j} className="font-extrabold text-slate-900 dark:text-slate-100">{part.slice(2, -2)}</strong>;
                    return part;
                 })}
               </div>
             </div>
           );
        }
        return (
          <p key={i} className="text-lg">
            {line.split(/(\*\*.*?\*\*)/g).map((part, j) => {
              if (part.startsWith('**') && part.endsWith('**')) return <strong key={j} className="font-extrabold text-slate-900 dark:text-slate-100">{part.slice(2, -2)}</strong>;
              return part;
            })}
          </p>
        );
      })}
    </div>
  );

  if (authLoading) return <div className="h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900"><Loader2 className="animate-spin text-indigo-600 dark:text-indigo-400" size={32} /></div>;
  if (!user) return <AuthScreen />;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black font-sans text-slate-900 dark:text-slate-100 selection:bg-indigo-100 dark:selection:bg-indigo-900/30 selection:text-indigo-900 dark:selection:text-indigo-100 relative overflow-x-hidden transition-colors duration-300">
      {/* Background Pattern */}
      <div className="fixed inset-0 z-0"><Pattern darkMode={darkMode} /></div>
      <div className="relative z-10">
      
      {/* Wave Animation Overlay */}
      {wave.active && (
        <>
          <div
            className={`fixed pointer-events-none rounded-full z-[100] ${wave.targetMode === 'dark' ? 'bg-black' : 'bg-slate-50'}`}
            style={{
              left: wave.x, top: wave.y, width: '300vmax', height: '300vmax',
              transform: 'translate(-50%, -50%) scale(0)',
              background: wave.targetMode === 'dark' ? '#000000' : 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(248,250,252,1) 100%)',
              boxShadow: wave.targetMode === 'dark' ? 'inset 0 0 100px rgba(0,0,0,0.9), 0 0 100px rgba(0,0,0,0.5)' : 'inset 0 0 100px rgba(255,255,255,0.9), 0 0 50px rgba(0,0,0,0.1)',
              animation: 'expand-wave 1s cubic-bezier(0.4, 0, 0.2, 1) forwards'
            }}
          />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[101] pointer-events-none flex flex-col items-center justify-center" style={{ animation: 'fade-in-icon 0.6s ease-out forwards 0.2s', opacity: 0 }}>
              <div 
                className={`p-6 rounded-full shadow-2xl ${wave.targetMode === 'dark' ? 'bg-slate-800 text-white' : 'bg-white text-orange-500'}`}
                style={wave.targetMode === 'dark' ? { boxShadow: '0 0 30px rgba(255,255,255,0.25), inset 0 0 20px rgba(255,255,255,0.05)' } : {}}
              >
                  {wave.targetMode === 'dark' ? <Moon size={64} fill="currentColor" /> : <Sun size={64} fill="currentColor" />}
              </div>
              <div className={`mt-4 text-2xl font-bold tracking-widest uppercase ${wave.targetMode === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>{wave.targetMode === 'dark' ? 'Dark Mode' : 'Light Mode'}</div>
          </div>
        </>
      )}
      <style>{`
        @keyframes expand-wave { 0% { transform: translate(-50%, -50%) scale(0); } 100% { transform: translate(-50%, -50%) scale(1); } }
        @keyframes button-ripple { 0% { transform: scale(0); opacity: 0.5; } 100% { transform: scale(4); opacity: 0; } }
        @keyframes fade-in-icon { 0% { transform: translate(-50%, -50%) scale(0.5); opacity: 0; } 50% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
        :root {
          --color-indigo: #4f46e5; --shadow-indigo: #4f46e580;
          --color-cyan: #06b6d4; --shadow-cyan: #06b6d480;
          --color-purple: #a855f7; --shadow-purple: #a855f780;
          --color-orange: #f97316; --shadow-orange: #f9731680;
          --color-blue: #3b82f6; --shadow-blue: #3b82f680;
          --color-pink: #ec4899; --shadow-pink: #ec489980;
          --color-sky: #0ea5e9;
          --color-emerald: #10b981;
          --color-yellow: #f59e0b; --shadow-yellow: #f59e0b80;
          --color-rose: #f43f5e;
        }
      `}</style>

      {/* Hidden Report for PDF Generation */}
      <div style={{ position: 'fixed', left: '-9999px', top: '-9999px' }}>
        <ReportForPDF 
          ref={reportRef}
          data={data}
          quizData={quizData} debateData={debateData} timelineData={timelineData}
          mythBusterData={mythBusterData} realWorldAppsData={realWorldAppsData}
          relatedTopics={relatedTopics} generatedImage={generatedImage}
          darkMode={darkMode}
        />
      </div>

      <HistorySidebar isOpen={showHistory} onClose={() => setShowHistory(false)} history={historyItems} onSelect={loadHistoryItem} onDelete={deleteHistoryItem} />

      {/* --- Navbar --- */}
      <header className="bg-white/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 backdrop-blur-xl transition-colors duration-300">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setShowHistory(true)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-400 transition-colors"><Menu size={22} /></button>
            <button onClick={handleGoHome} className="flex items-center gap-2.5 group">
              <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-600/20 group-hover:scale-105 transition-transform duration-300"><Brain size={20} strokeWidth={2.5} /></div>
              <span className="font-extrabold text-xl tracking-tight hidden sm:inline text-slate-900 dark:text-white">Concept<span className="text-indigo-600 dark:text-indigo-400">Proxy</span></span>
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleThemeToggle} className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-all active:scale-95 relative overflow-hidden">
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              {buttonRipple.active && <span className="absolute bg-slate-400/30 rounded-full pointer-events-none" style={{ left: buttonRipple.x, top: buttonRipple.y, width: '20px', height: '20px', transform: 'translate(-50%, -50%)', animation: 'button-ripple 0.6s linear' }} />}
            </button>
            <button onClick={() => setShowSettings(!showSettings)} className={`p-2.5 rounded-full transition-all ${!apiKeys.gemini && !apiKeys.openai && !apiKeys.anthropic ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 ring-2 ring-red-100 dark:ring-red-900/30 animate-pulse' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400'}`}><Settings size={20} /></button>
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 mx-1"></div>
            <button onClick={() => signOut(auth)} className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 rounded-lg text-sm font-bold transition-colors"><LogOut size={16} /> <span className="hidden sm:inline">Sign Out</span></button>
          </div>
        </div>
      </header>

      {/* --- Settings Modal --- */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95 border border-slate-100 dark:border-slate-700">
            <div className="flex justify-between items-center mb-6"><h3 className="font-extrabold text-xl text-slate-900 dark:text-white">API Configuration</h3><button onClick={() => setShowSettings(false)}><X size={20} className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300" /></button></div>
            
            <div className="mb-6">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Active Provider</label>
              <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
                {['gemini', 'openai', 'anthropic'].map(p => (
                  <button 
                    key={p}
                    onClick={() => updateProvider(p)}
                    className={`flex-1 py-2 rounded-lg text-sm font-bold capitalize transition-all ${provider === p ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div> <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Gemini API Key</label> <input type="password" placeholder="AIza..." className="w-full p-3 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-sm text-slate-900 dark:text-white" value={apiKeys.gemini} onChange={(e) => updateApiKey('gemini', e.target.value)} /> </div>
              <div> <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">OpenAI API Key</label> <input type="password" placeholder="sk-..." className="w-full p-3 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-sm text-slate-900 dark:text-white" value={apiKeys.openai} onChange={(e) => updateApiKey('openai', e.target.value)} /> </div>
              <div> <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Anthropic API Key</label> <input type="password" placeholder="sk-ant-..." className="w-full p-3 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-sm text-slate-900 dark:text-white" value={apiKeys.anthropic} onChange={(e) => updateApiKey('anthropic', e.target.value)} /> </div>
            </div>

            <button onClick={() => setShowSettings(false)} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 transition-all">Save & Close</button>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 py-8 md:py-12">
        {/* --- Search Hero --- */}
        <div className={`transition-all duration-700 ease-out ${data ? 'mb-10' : 'min-h-[70vh] flex flex-col justify-center items-center text-center'}`}>
          {!data && (
            <div className="mb-10 max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-700">
              <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 dark:text-white mb-6 tracking-tight leading-tight">
                Master anything.<br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400">Instantly.</span>
              </h1>
              <p className="text-xl text-slate-500 dark:text-slate-400 max-w-lg mx-auto font-medium">Deep dives, diagrams, and simplified explanations.</p>
            </div>
          )}

          <div className={`w-full max-w-3xl mx-auto transition-transform duration-500 ease-out ${data ? 'scale-90 origin-top' : 'scale-100'}`}>
            <div className="flex justify-center md:justify-start mb-4">
              <div className="relative" ref={popoverRef}>
                <button 
                  onClick={() => setShowInputSelectors(!showInputSelectors)}
                  className="group inline-flex items-center gap-3 bg-indigo-600 text-white rounded-full font-semibold py-3 px-6 transition-all duration-300 hover:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <span className="relative w-6 h-6 grid place-items-center overflow-hidden bg-white rounded-full text-indigo-600 group-hover:text-slate-900 dark:group-hover:text-slate-800 transition-colors">
                    <Search size={14} strokeWidth={3} className="transition-transform duration-300 ease-in-out group-hover:translate-x-8 group-hover:-translate-y-8" />
                    <Search size={14} strokeWidth={3} className="absolute transition-transform duration-300 ease-in-out -translate-x-8 translate-y-8 group-hover:translate-x-0 group-hover:translate-y-0" />
                  </span>
                  <span className="capitalize">{inputType}</span>
                </button>

                {showInputSelectors && (
                  <div className="absolute top-1/2 -translate-y-1/2 right-full mr-3 w-32 h-32 grid grid-cols-2 grid-rows-2 gap-0 overflow-hidden rounded-2xl shadow-2xl animate-in fade-in zoom-in-95 slide-in-from-left-2">
                    {[
                       { id: 'text', label: 'Text', icon: FileText, color: 'indigo' },
                       { id: 'image', label: 'Image', icon: ImageIcon, color: 'sky' },
                       { id: 'file', label: 'File', icon: Paperclip, color: 'emerald' },
                       { id: 'link', label: 'Link', icon: LinkIcon, color: 'rose' },
                    ].map((type) => (
                      <button
                        key={type.id}
                        onClick={() => { setInputType(type.id); setShowInputSelectors(false); }}
                        className="group relative flex items-center justify-center bg-white dark:bg-slate-800 transition-all duration-200 ease-in-out hover:bg-[var(--btn-color)] hover:scale-110 hover:z-10"
                        style={{ '--btn-color': `var(--color-${type.color})` }}
                      >
                          <div className="flex flex-col items-center justify-center gap-1 transition-colors text-[var(--btn-color)] group-hover:text-white">
                            <type.icon size={22} strokeWidth={2.5} />
                            <span className="text-[10px] font-bold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                              {type.label}
                            </span>
                          </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <form onSubmit={handleSearch} className={`relative shadow-2xl shadow-indigo-900/5 dark:shadow-black/20 rounded-3xl bg-white dark:bg-slate-800 transition-colors ${(inputType === 'text' || inputType === 'link') ? 'ring-2 ring-transparent focus-within:ring-indigo-500/20 dark:focus-within:ring-indigo-500/20' : ''}`}>
              <div className="relative">
                {inputType === 'text' ? (
                  <div className="absolute top-1/2 -translate-y-1/2 left-6 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                    <Search size={24} />
                  </div>
                ) : inputType === 'link' ? (
                  <div className="absolute top-1/2 -translate-y-1/2 left-6 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                    <LinkIcon size={24} />
                  </div>
                ) : null}

                {inputType === 'text' || inputType === 'link' ? (
                  <textarea
                    rows={1}
                    placeholder={inputType === 'text' ? "Ask anything..." : "Paste a link to analyze..."}
                    className="w-full pl-16 pr-24 sm:pr-44 md:pr-52 py-5 rounded-3xl bg-transparent outline-none text-lg font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all resize-none overflow-hidden"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      e.target.style.height = 'auto';
                      e.target.style.height = e.target.scrollHeight + 'px';
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSearch(e); } }}
                    disabled={loading}
                    autoFocus
                  />
                ) : ( // Image or File
                  <div className="p-2 flex flex-col gap-2">
                    {files.length > 0 && (
                      <div className="p-2 space-y-2 max-h-32 overflow-y-auto custom-scrollbar pr-36 sm:pr-44">
                        {files.map((file, index) => (
                          <div key={index} className="flex items-center justify-between bg-slate-100 dark:bg-slate-700/50 p-2.5 rounded-lg animate-in fade-in-50">
                            <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                              <Paperclip size={14} className="text-slate-400" /> <span className="truncate">{file.name}</span>
                            </div>
                            <button onClick={() => handleRemoveFile(index)} className="p-1 text-slate-400 hover:text-red-500 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"><XCircle size={16} /></button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="relative p-4 rounded-2xl cursor-pointer text-center transition-colors group/upload bg-slate-50/50 dark:bg-slate-800/50" onClick={() => document.getElementById('file-upload').click()}>
                      <input type="file" id="file-upload" accept={inputType === 'image' ? 'image/*' : '*/*'} className="hidden" multiple onChange={(e) => setFiles(prev => [...prev, ...Array.from(e.target.files)])} />
                      <div className="text-slate-400 dark:text-slate-500 flex flex-col items-center gap-3 transition-all group-hover/upload:text-indigo-500 group-hover/upload:[var(--tw-shadow-color)] shadow-indigo-500/50"><Upload size={32} /><span className="font-medium">{files.length > 0 ? 'Add more files...' : `Click to upload ${inputType}(s)`}</span></div>
                    </div>
                    <div className="relative">
                      <input type="text" placeholder="Add a specific question (optional)..." className="w-full pl-6 pr-32 sm:pr-40 py-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 outline-none text-base font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500/50" value={query} onChange={(e) => setQuery(e.target.value)} />
                      {/* Analyze button is moved here for file/image mode */}
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                        {loading && ( <button type="button" onClick={() => abortControllerRef.current?.abort()} className="h-8 w-8 flex items-center justify-center bg-red-500 text-white rounded-full shadow-lg shadow-red-500/30 animate-in zoom-in-95"> <Square size={16} fill="currentColor" /> </button> )}
                        <button type="submit" disabled={loading || (!loading && (files.length === 0 && (inputType === 'image' || inputType === 'file')))} className={`relative group h-14 w-14 sm:w-32 md:w-40 bg-transparent rounded-full font-bold flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-[0_0_0_2px] shadow-indigo-600/50 dark:shadow-indigo-400/50 overflow-hidden transition-all duration-[300ms] cubic-bezier(0.23,1,0.32,1) active:scale-95 disabled:rounded-2xl disabled:shadow-none disabled:text-slate-900 dark:disabled:text-white disabled:cursor-not-allowed hover:shadow-transparent hover:text-white dark:hover:text-slate-900 hover:rounded-2xl `} >
                          {loading ? ( <SearchingLoader /> ) : ( <> <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 bg-indigo-600 dark:bg-indigo-400 rounded-full opacity-0 scale-0 transition-all duration-[800ms] cubic-bezier(0.23,1,0.32,1) group-hover:opacity-100 group-hover:scale-[12]"></span> <ArrowRight size={18} strokeWidth={3} className="absolute sm:right-4 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 transition-all duration-[800ms] cubic-bezier(0.23,1,0.32,1) sm:group-hover:-right-1/4 z-10" /> <ArrowRight size={18} strokeWidth={3} className="absolute -left-1/4 transition-all duration-[800ms] cubic-bezier(0.23,1,0.32,1) sm:group-hover:left-4 z-10 hidden sm:block" /> <span className="relative z-10 transition-transform duration-[800ms] cubic-bezier(0.23,1,0.32,1) sm:-translate-x-3 sm:group-hover:translate-x-3 hidden sm:inline">Analyze</span> </> )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {/* Analyze button is only here for text/link mode */}
              {(inputType === 'text' || inputType === 'link') && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  {loading && ( <button type="button" onClick={() => abortControllerRef.current?.abort()} className="h-8 w-8 flex items-center justify-center bg-red-500 text-white rounded-full shadow-lg shadow-red-500/30 animate-in zoom-in-95"> <Square size={16} fill="currentColor" /> </button> )}
                  <button type="submit" disabled={loading || (!loading && (files.length === 0 && (inputType === 'image' || inputType === 'file')))} className={`relative group h-14 w-14 sm:w-32 md:w-40 bg-transparent rounded-full font-bold flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-[0_0_0_2px] shadow-indigo-600/50 dark:shadow-indigo-400/50 overflow-hidden transition-all duration-[300ms] cubic-bezier(0.23,1,0.32,1) active:scale-95 disabled:rounded-2xl disabled:shadow-none disabled:text-slate-900 dark:disabled:text-white disabled:cursor-not-allowed hover:shadow-transparent hover:text-white dark:hover:text-slate-900 hover:rounded-2xl `} >
                    {loading ? ( <SearchingLoader /> ) : ( <> <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 bg-indigo-600 dark:bg-indigo-400 rounded-full opacity-0 scale-0 transition-all duration-[800ms] cubic-bezier(0.23,1,0.32,1) group-hover:opacity-100 group-hover:scale-[12]"></span> <ArrowRight size={18} strokeWidth={3} className="absolute sm:right-4 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 transition-all duration-[800ms] cubic-bezier(0.23,1,0.32,1) sm:group-hover:-right-1/4 z-10" /> <ArrowRight size={18} strokeWidth={3} className="absolute -left-1/4 transition-all duration-[800ms] cubic-bezier(0.23,1,0.32,1) sm:group-hover:left-4 z-10 hidden sm:block" /> <span className="relative z-10 transition-transform duration-[800ms] cubic-bezier(0.23,1,0.32,1) sm:-translate-x-3 sm:group-hover:translate-x-3 hidden sm:inline">Analyze</span> </> )}
                  </button>
                </div>
              )}
            </form>
            {error && <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-2xl border border-red-100 dark:border-red-900/30 flex items-start gap-3 animate-in fade-in font-medium"><AlertTriangle size={20} className="mt-0.5 shrink-0" /><p>{String(error)}</p></div>}
          </div>
        </div>

        {/* --- Results --- */}
        {data && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
              <div><div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2 flex items-center gap-2"><Sparkles size={14} /> AI Analysis</div><h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">{data.concept_title}</h2></div>
              <div className="flex flex-wrap gap-3 p-3 bg-black/5 dark:bg-black/40 backdrop-blur-xl rounded-2xl border border-black/5 dark:border-white/5">
                {[
                  { id: 'image', label: 'Visualize', icon: Palette, action: handleGenerateImage, data: generatedImage, color: 'indigo' },
                  { id: 'related', label: 'Explore', icon: Network, action: handleRelatedTopics, data: relatedTopics, color: 'cyan' },
                  { id: 'debate', label: 'Debate', icon: MessageSquare, action: () => handleFeature('debate', `Generate debate for "${data.concept_title}". Return JSON array: {role, text}.`), data: debateData, color: 'purple' },
                  { id: 'quiz', label: 'Quiz', icon: HelpCircle, action: () => handleFeature('quiz', `Generate 3-question quiz for "${data.concept_title}". Return JSON array: {id, question, options[], correctAnswer, explanation}.`), data: quizData, color: 'orange' },
                  { id: 'myth', label: 'Myths', icon: LightbulbOff, action: () => handleFeature('myth', `Generate 3 common myths about "${data.concept_title}" and their corrections. Return JSON array: {myth, correction}.`), data: mythBusterData, color: 'yellow' },
                  { id: 'timeline', label: 'Timeline', icon: History, action: () => handleFeature('timeline', `Generate timeline for "${data.concept_title}". Return JSON array: {year, event, description}.`), data: timelineData, color: 'blue' },
                  { id: 'apps', label: 'Uses', icon: Briefcase, action: () => handleFeature('apps', `Generate 3 real-world applications for "${data.concept_title}". Return JSON array: {domain, application, description}.`), data: realWorldAppsData, color: 'emerald' },
                  { id: 'audio', label: 'Listen', icon: Volume2, action: !audioUrl ? generateAudio : toggleAudio, data: null, playing: isPlayingAudio, color: 'pink' },
                  { id: 'pdf', label: 'Download', icon: FileDown, action: handleDownloadPdf, data: null, color: 'rose' }
                ].map(f => (
                  <button
                    key={f.id}
                    onClick={f.action}
                    disabled={loadingFeature === f.id}
                    className={`relative group h-11 w-32 bg-transparent rounded-full font-bold text-sm flex items-center justify-center overflow-hidden text-[var(--btn-color)]
                                transition-[border-radius,box-shadow,color,background-color] duration-[300ms] cubic-bezier(0.23,1,0.32,1)
                                hover:shadow-[var(--btn-color)] hover:rounded-xl
                                active:scale-95 disabled:cursor-not-allowed
                                ${f.data || (f.id === 'audio' && audioUrl) || (f.id === 'myth' && mythBusterData)
                                  ? `bg-[var(--btn-color)] text-[var(--btn-color)] shadow-none rounded-xl`
                                  : `shadow-[var(--btn-color)] shadow-[var(--btn-shadow)]`
                                }
                                ${loadingFeature === f.id ? 'rounded-xl shadow-none' : ''}
                              `}
                    style={{
                      '--btn-color': `var(--color-${f.color})`,
                      '--btn-shadow': `var(--shadow-${f.color})`
                    }}
                  >
                    {loadingFeature === f.id ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 bg-[var(--btn-color)] rounded-full opacity-0 scale-0 transition-all duration-[800ms] cubic-bezier(0.23,1,0.32,1) group-hover:opacity-100 group-hover:scale-[12]"></span>
                        <div className={`relative z-10 flex items-center justify-center w-full h-full group-hover:text-white dark:group-hover:text-slate-900 ${f.data || (f.id === 'audio' && audioUrl) || (f.id === 'myth' && mythBusterData) ? 'text-white dark:text-slate-900' : ''}`}>
                          {/* Icon 1 (starts visible, moves out) */}
                          <f.icon size={16} className="absolute right-4 transition-all duration-[800ms] cubic-bezier(0.23,1,0.32,1) group-hover:-right-1/4" />
                          {/* Icon 2 (starts hidden, moves in) */}
                          <f.icon size={16} className="absolute -left-1/4 transition-all duration-[800ms] cubic-bezier(0.23,1,0.32,1) group-hover:left-4" />
                          {/* Text */}
                          <span className="transition-transform duration-[800ms] cubic-bezier(0.23,1,0.32,1) -translate-x-3 group-hover:translate-x-3">{f.id === 'audio' ? (audioUrl ? (f.playing ? 'Stop' : 'Play') : f.label) : (f.data ? 'Ready' : f.label)}</span>
                        </div>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Feature Widgets */}
            <div className="space-y-8 mb-10">
               {/* Image Generation Widget */}
               {generatedImage && (
                 <div className="bg-gradient-to-r from-indigo-50 to-white dark:from-indigo-900/20 dark:to-slate-900 border border-indigo-100 dark:border-indigo-800 rounded-3xl p-8 relative animate-in zoom-in-95">
                    <button onClick={() => setGeneratedImage(null)} className="absolute top-6 right-6 text-indigo-300 hover:text-indigo-600 dark:hover:text-indigo-400"><X size={20}/></button>
                    <h3 className="font-extrabold text-indigo-900 dark:text-indigo-300 flex items-center gap-2.5 mb-6 text-xl"><Palette size={22}/> AI Visual Representation</h3>
                    <div className="flex justify-center">
                        <img src={generatedImage} alt="Generated Concept Art" className="rounded-2xl shadow-xl max-h-[400px] w-full object-cover" />
                    </div>
                 </div>
               )}

               {/* Related Topics Widget */}
               {relatedTopics && (
                 <div className="bg-gradient-to-r from-cyan-50 to-white dark:from-cyan-900/20 dark:to-slate-900 border border-cyan-100 dark:border-cyan-800 rounded-3xl p-8 relative animate-in zoom-in-95">
                    <button onClick={() => setRelatedTopics(null)} className="absolute top-6 right-6 text-cyan-300 hover:text-cyan-600 dark:hover:text-cyan-400"><X size={20}/></button>
                    <h3 className="font-extrabold text-cyan-900 dark:text-cyan-300 flex items-center gap-2.5 mb-6 text-xl"><Network size={22}/> Related Concepts</h3>
                    <div className="flex flex-wrap gap-3">
                        {relatedTopics.map((topic, i) => (
                            <button 
                                key={i}
                                onClick={() => handleTopicClick(topic)}
                                className="px-6 py-3 bg-white dark:bg-slate-800 border border-cyan-200 dark:border-cyan-700/50 rounded-xl text-cyan-800 dark:text-cyan-200 font-bold hover:bg-cyan-50 dark:hover:bg-cyan-900/30 hover:scale-105 transition-all shadow-sm"
                            >
                                {topic}
                            </button>
                        ))}
                    </div>
                 </div>
               )}

               {/* Myth Buster Widget */}
               {mythBusterData && (
                 <div className="bg-gradient-to-r from-yellow-50 to-white dark:from-yellow-900/20 dark:to-slate-900 border border-yellow-100 dark:border-yellow-800 rounded-3xl p-8 relative animate-in zoom-in-95 mb-8">
                   <button onClick={() => setMythBusterData(null)} className="absolute top-6 right-6 text-yellow-300 hover:text-yellow-600 dark:hover:text-yellow-400 transition-colors">
                     <X size={20}/>
                   </button>
                   <h3 className="font-extrabold text-yellow-900 dark:text-yellow-300 flex items-center gap-2.5 mb-6 text-xl">
                     <LightbulbOff size={22}/> Myth Buster
                   </h3>
                   <div className="space-y-4">
                     {mythBusterData.map((m, i) => (
                       <div key={i} className="flex gap-4 p-4 rounded-2xl bg-white/60 dark:bg-slate-800/60 border border-yellow-200/50 dark:border-yellow-700/30">
                         <div className="mt-1 flex flex-col items-center gap-2">
                            <XCircle size={20} className="text-red-500" />
                            <div className="w-0.5 h-full bg-slate-200 dark:bg-slate-700 rounded-full"></div>
                            <CheckCircle2 size={20} className="text-green-500" />
                         </div>
                         <div>
                           <p className="text-red-800 dark:text-red-300 font-bold mb-2 line-through decoration-red-500/50 text-sm">
                             MYTH: "{m.myth}"
                           </p>
                           <p className="text-green-800 dark:text-green-300 text-sm font-medium leading-relaxed">
                             {m.correction}
                           </p>
                         </div>
                       </div>
                     ))}
                   </div>
                 </div>
               )}

               {/* Real-World Applications Widget */}
               {realWorldAppsData && (
                 <div className="bg-gradient-to-r from-emerald-50 to-white dark:from-emerald-900/20 dark:to-slate-900 border border-emerald-100 dark:border-emerald-800 rounded-3xl p-8 relative animate-in zoom-in-95 mb-8">
                   <button onClick={() => setRealWorldAppsData(null)} className="absolute top-6 right-6 text-emerald-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                     <X size={20}/>
                   </button>
                   <h3 className="font-extrabold text-emerald-900 dark:text-emerald-300 flex items-center gap-2.5 mb-6 text-xl">
                     <Briefcase size={22}/> Real-World Applications
                   </h3>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     {realWorldAppsData.map((app, i) => (
                       <div key={i} className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-emerald-100 dark:border-emerald-800/50 hover:shadow-lg transition-shadow">
                         <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2">{app.domain}</div>
                         <h4 className="font-bold text-slate-900 dark:text-white mb-2">{app.application}</h4>
                         <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{app.description}</p>
                       </div>
                     ))}
                   </div>
                 </div>
               )}

               {debateData && (
                <div className="bg-gradient-to-r from-purple-50 to-white dark:from-purple-900/20 dark:to-slate-900 border border-purple-100 dark:border-purple-800 rounded-3xl p-8 relative animate-in zoom-in-95">
                  <button onClick={() => setDebateData(null)} className="absolute top-6 right-6 text-purple-300 hover:text-purple-600 dark:hover:text-purple-400"><X size={20}/></button>
                  <h3 className="font-extrabold text-purple-900 dark:text-purple-300 flex items-center gap-2.5 mb-6 text-xl"><MessageSquare size={22}/> Debate Mode</h3>
                  <div className="space-y-4 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                    {debateData.map((t,i) => (
                      <div key={i} className={`p-4 rounded-2xl border text-sm font-medium ${i % 2 === 0 ? 'bg-white/80 dark:bg-slate-800/80 border-purple-100/50 dark:border-purple-700/30 ml-8' : 'bg-purple-50/50 dark:bg-purple-900/20 border-purple-200/50 dark:border-purple-800/30 mr-8'}`}>
                        <span className="font-bold text-purple-800 dark:text-purple-300 text-xs uppercase tracking-wide block mb-2">{t.role}</span>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{t.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
               )}

               {/* Quiz Widget */}
               {quizData && (
                 <div className="bg-gradient-to-r from-orange-50 to-white dark:from-orange-900/20 dark:to-slate-900 border border-orange-100 dark:border-orange-800 rounded-3xl p-8 relative animate-in zoom-in-95">
                   <button onClick={() => setQuizData(null)} className="absolute top-6 right-6 text-orange-300 hover:text-orange-600 dark:hover:text-orange-400"><X size={20}/></button>
                   <h3 className="font-extrabold text-orange-900 dark:text-orange-300 flex items-center gap-2.5 mb-6 text-xl"><HelpCircle size={22}/> Knowledge Check</h3>
                   <div className="space-y-6">
                     {quizData.map((q, i) => (
                       <div key={q.id}>
                         <p className="font-bold text-slate-800 dark:text-slate-200 mb-3">{i + 1}. {q.question}</p>
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                           {q.options.map((option, j) => (
                             <button 
                               key={j}
                               className="p-3 text-left text-sm font-medium bg-white/50 dark:bg-slate-800/50 border border-orange-100 dark:border-orange-700/30 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-900/30 transition-colors"
                             >
                               {option}
                             </button>
                           ))}
                         </div>
                       </div>
                     ))}
                   </div>
                 </div>
               )}

               {/* Timeline Widget */}
               {timelineData && (
                 <div className="bg-gradient-to-r from-blue-50 to-white dark:from-blue-900/20 dark:to-slate-900 border border-blue-100 dark:border-blue-800 rounded-3xl p-8 relative animate-in zoom-in-95">
                   <button onClick={() => setTimelineData(null)} className="absolute top-6 right-6 text-blue-300 hover:text-blue-600 dark:hover:text-blue-400"><X size={20}/></button>
                   <h3 className="font-extrabold text-blue-900 dark:text-blue-300 flex items-center gap-2.5 mb-8 text-xl"><History size={22}/> Historical Timeline</h3>
                   <div className="relative">
                     {/* Vertical line */}
                     <div className="absolute top-0 bottom-0 left-20 w-0.5 bg-blue-200 dark:bg-blue-800"></div>
                     <div className="space-y-10">
                       {timelineData.map((event, i) => (
                         <div key={i} className="relative flex items-start">
                           <div className="absolute top-1 left-20 -translate-x-1/2 w-3 h-3 bg-white dark:bg-slate-700 rounded-full border-2 border-blue-400 dark:border-blue-500"></div>
                           <div className="w-20 text-right shrink-0 pr-8">
                             <span className="font-bold text-blue-800 dark:text-blue-300 text-sm bg-blue-100 dark:bg-blue-900/50 px-2 py-1 rounded-md">{event.year}</span>
                           </div>
                           <div className="pl-8">
                             <h4 className="font-bold text-slate-800 dark:text-slate-200">{event.event}</h4>
                             <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{event.description}</p>
                           </div>
                         </div>
                       ))}
                     </div>
                   </div>
                 </div>
               )}

               {/* (Quiz & Timeline widgets follow similar styled pattern) */}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-8 space-y-10">
                <div className="flex gap-8 border-b border-slate-200 dark:border-slate-800">
                  <button onClick={() => setActiveTab('deep')} className={`pb-4 text-sm font-bold flex items-center gap-2.5 transition-colors relative ${activeTab === 'deep' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}><BookOpen size={18} /> Deep Analysis {activeTab === 'deep' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 dark:bg-indigo-400 rounded-t-full"></span>}</button>
                  <button onClick={() => setActiveTab('simple')} className={`pb-4 text-sm font-bold flex items-center gap-2.5 transition-colors relative ${activeTab === 'simple' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}><Lightbulb size={18} /> Simple (ELI5) {activeTab === 'simple' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 dark:bg-emerald-400 rounded-t-full"></span>}</button>
                </div>
                
                <div className="min-h-[400px]">
                  {activeTab === 'deep' ? (
                    <div className="animate-in fade-in duration-500">
                      <RenderText text={data.deep_interpretation} />
                    </div>
                  ) : (
                    <div className="animate-in fade-in duration-500 space-y-8">
                      <div className="bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/50 p-8 rounded-3xl">
                        <h4 className="font-extrabold text-emerald-800 dark:text-emerald-400 mb-4 flex items-center gap-2 text-lg"><Sparkles size={20} /> The Core Idea</h4>
                        <RenderText text={data.simple_explanation} />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 dark:text-white mb-6 text-xl">Key Takeaways</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {data.key_takeaways.map((p, i) => (
                            <div key={i} className="flex gap-4 bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 hover:shadow-md transition-shadow">
                              <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center shrink-0 text-sm font-bold text-slate-500 dark:text-slate-400">{i+1}</div>
                              <p className="text-slate-700 dark:text-slate-300 text-sm font-semibold leading-relaxed">{p}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {data.comparison_table && (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm bg-white dark:bg-slate-900">
                    <div className="bg-slate-50 dark:bg-slate-800/50 px-8 py-5 border-b border-slate-200 dark:border-slate-700 flex items-center gap-3">
                       <TableIcon size={18} className="text-indigo-600 dark:text-indigo-400"/>
                       <h3 className="font-extrabold text-slate-800 dark:text-slate-200 text-sm uppercase tracking-wider">Comparative Analysis</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
                            {data.comparison_table.headers.map((h, i) => (
                              <th key={i} className="px-8 py-5 font-bold text-slate-900 dark:text-white whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {data.comparison_table.rows.map((row, i) => (
                            <tr key={i} className="border-b border-slate-50 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                              {row.map((cell, j) => (
                                <td key={j} className={`px-8 py-5 font-medium ${j===0 ? 'text-slate-900 dark:text-slate-100 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 space-y-8">
                {isMapExpanded && (
                  <ExpandedMapModal 
                    chartDefinition={data.flowchart_mermaid} 
                    darkMode={darkMode} 
                    onClose={() => setIsMapExpanded(false)} 
                  />
                )}
                <div
                  className="group relative bg-white dark:bg-slate-800 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-100 dark:border-slate-700 p-8 transition-all duration-300 ease-in-out hover:scale-[1.03] hover:shadow-2xl"
                >
                  <div className="flex items-center justify-between mb-6 shrink-0">
                    <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-3 text-lg">
                      <GitGraph size={20} className="text-indigo-600 dark:text-indigo-400" /> Process Map
                    </h3>
                    <div className="flex items-center gap-2">
                      <div className="px-3 py-1 bg-slate-100 dark:bg-slate-700 rounded-full text-[10px] font-bold text-slate-500 dark:text-slate-400 tracking-wider">MERMAID</div>
                      <button 
                        onClick={() => setIsMapExpanded(true)} 
                        className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                      >
                        <Maximize2 size={18} />
                      </button>
                    </div>
                  </div>
                  <div className="transition-opacity duration-300 min-h-[200px]">
                    <MermaidChart chartDefinition={data.flowchart_mermaid} darkMode={darkMode} />
                  </div>
                </div>

                <div className="bg-slate-900 dark:bg-black text-slate-300 rounded-3xl p-8 shadow-2xl dark:border dark:border-slate-800">
                  <h3 className="font-extrabold text-white mb-6 flex items-center gap-3 text-lg">
                    <LinkIcon size={20} /> Further Reading
                  </h3>
                  <div className="space-y-5">
                    {data.references.map((ref, i) => (
                      <a 
                        key={i}
                        href={`https://www.google.com/search?q=${encodeURIComponent(ref.url)}`}
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-start gap-4 group hover:bg-white/10 p-3 rounded-2xl transition-all -mx-3"
                      >
                        <div className="mt-1 bg-white/10 p-2 rounded-xl group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                          {ref.url.toLowerCase().includes('video') ? <Youtube size={16}/> : <Search size={16}/>}
                        </div>
                        <div>
                           <p className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors leading-snug">{ref.title}</p>
                           <p className="text-xs text-slate-500 mt-1 truncate max-w-[180px] font-medium">{ref.url}</p>
                        </div>
                      </a>
                    ))}
                  </div>
                  <div className="mt-8 pt-6 border-t border-white/10 text-xs text-slate-600 font-medium">
                    Generated by Gemini 2.5 Flash. Verify critical info.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      </div>
    </div>
  );
}
