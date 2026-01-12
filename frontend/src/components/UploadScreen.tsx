import React, { useState, useCallback } from 'react';
import axios from 'axios';
import { Upload, FileText, Loader2, Camera, ArrowRight, Sparkles, Clock, ChevronRight } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import SmartScanner from './SmartScanner';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const UploadScreen: React.FC = () => {
  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();
  const [showScanner, setShowScanner] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const newFiles = Array.from(e.dataTransfer.files);
      setFiles(prev => [...prev, ...newFiles]);
    }
  }, []);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const newFiles = Array.from(e.target.files);
      setFiles(prev => [...prev, ...newFiles]);
    }
  }, []);

  const handleScanCapture = (file: File) => {
    setFiles(prev => [...prev, file]);
    setShowScanner(false);
  };

  const handleUpload = async () => {
    setUploading(true);
    try {
      await Promise.all(files.map(async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        await axios.post('http://localhost:8000/api/jobs', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }));
      navigate('/history');
    } catch (error) {
      console.error("Upload failed", error);
      alert("Failed to upload files.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen relative bg-white text-slate-900 overflow-hidden font-sans selection:bg-blue-100 selection:text-blue-900">

      {/* Minimal Navbar */}
      <nav className="absolute top-0 left-0 right-0 z-50 p-6 flex justify-between items-center max-w-7xl mx-auto w-full">
        <div className="flex items-center space-x-3">
          <img src="/chaos-logo.png" alt="CHAOS Moto" className="h-12 w-auto" />
          <span className="font-semibold text-lg tracking-tight hidden sm:block">CHAOS DTC BILLING SYSTEM</span>
        </div>
        <Link
          to="/history"
          className="group flex items-center space-x-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-full transition-all text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <Clock className="w-4 h-4" />
          <span>History</span>
          <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity -ml-1" />
        </Link>
      </nav>

      {/* Apple-style Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60vw] h-[60vw] bg-blue-100/50 rounded-full blur-[120px] animate-blob mix-blend-multiply opacity-70"></div>
        <div className="absolute top-[20%] right-[-10%] w-[50vw] h-[50vw] bg-purple-100/50 rounded-full blur-[120px] animate-blob animation-delay-2000 mix-blend-multiply opacity-70"></div>
        <div className="absolute bottom-[-20%] left-[20%] w-[50vw] h-[50vw] bg-pink-100/40 rounded-full blur-[120px] animate-blob animation-delay-4000 mix-blend-multiply opacity-70"></div>
      </div>

      {showScanner && (
        <SmartScanner
          onCapture={handleScanCapture}
          onClose={() => setShowScanner(false)}
        />
      )}

      <main className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 py-20">

        {/* Hero Text */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-3xl mb-12 space-y-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="inline-flex items-center px-3 py-1 bg-white/50 backdrop-blur-md border border-slate-200 rounded-full text-xs font-semibold text-slate-500 mb-4 shadow-sm"
          >
            <Sparkles className="w-3 h-3 mr-2 text-blue-500" />
            <span>Intelligent Invoice Extraction</span>
          </motion.div>

          <h1 className="text-6xl md:text-7xl font-bold tracking-tighter text-slate-900">
            Invoices, <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-violet-600">Reimagined.</span>
          </h1>

          <p className="text-xl text-slate-500 max-w-xl mx-auto leading-relaxed">
            Effortlessly extract data from your documents.
            Drag, drop, and let TON cook the rest. 🧑‍🍳
          </p>
        </motion.div>

        {/* Main Action Card */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-2xl"
        >
          <div
            className={cn(
              "group relative overflow-hidden rounded-[2.5rem] bg-white/60 backdrop-blur-xl border border-white/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-500",
              dragActive ? "scale-[1.02] shadow-[0_20px_50px_rgb(59,130,246,0.15)] ring-4 ring-blue-500/10" : "hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)]"
            )}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-white/50 to-transparent pointer-events-none" />

            <div className="relative z-10 p-12 md:p-16 flex flex-col items-center text-center">
              <input
                type="file"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-50"
                onChange={handleChange}
                accept=".pdf,.png,.jpg,.jpeg,.heic"
                multiple
              />

              <motion.div
                animate={{
                  scale: dragActive ? 1.1 : 1,
                  rotate: dragActive ? 5 : 0
                }}
                className={cn(
                  "w-24 h-24 mb-8 rounded-[1.5rem] flex items-center justify-center transition-all duration-500",
                  dragActive ? "bg-blue-500 text-white shadow-xl" : "bg-slate-50 text-slate-400 group-hover:bg-white group-hover:shadow-lg group-hover:text-blue-500"
                )}
              >
                <Upload className="w-10 h-10" />
              </motion.div>

              <h3 className="text-2xl font-semibold text-slate-900 mb-3 tracking-tight">
                Drop invoices here
              </h3>
              <p className="text-slate-500 text-lg mb-10 font-medium">
                or click to browse files
              </p>

              <div className="flex items-center space-x-4 relative z-50">
                <button
                  onClick={(e) => { e.stopPropagation(); document.querySelector('input[type="file"]')?.click(); }}
                  className="px-8 py-3 bg-slate-900 text-white rounded-full font-semibold hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-900/10"
                >
                  Select Files
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowScanner(true); }}
                  className="px-6 py-3 bg-white border border-slate-200 text-slate-700 rounded-full font-semibold hover:bg-slate-50 transition-all active:scale-95 flex items-center space-x-2"
                >
                  <Camera className="w-5 h-5" />
                  <span>Scan</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* File Queue */}
        <AnimatePresence>
          {files.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 32 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              className="w-full max-w-2xl"
            >
              <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-6 border border-white/60 shadow-xl">
                <div className="flex items-center justify-between mb-6 px-2">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Upload Queue</h3>
                  <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded-full">{files.length}</span>
                </div>

                <ul className="space-y-3 mb-8">
                  {files.map((file, idx) => (
                    <motion.li
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      key={idx}
                      className="flex items-center justify-between bg-slate-50/80 p-4 rounded-2xl border border-slate-100/50"
                    >
                      <div className="flex items-center">
                        <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center mr-4 text-blue-500 border border-slate-100">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-700">{file.name}</p>
                          <p className="text-xs text-slate-400 font-medium">{(file.size / 1024).toFixed(0)} KB</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setFiles(files.filter((_, i) => i !== idx))}
                        className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                      >
                        &times;
                      </button>
                    </motion.li>
                  ))}
                </ul>

                <div className="flex justify-end">
                  <button
                    onClick={handleUpload}
                    disabled={uploading}
                    className={cn(
                      "flex items-center justify-center w-full py-4 rounded-2xl text-white font-bold text-lg transition-all shadow-lg active:scale-[0.98]",
                      uploading
                        ? "bg-slate-300 cursor-not-allowed"
                        : "bg-blue-600 hover:bg-blue-700 shadow-blue-500/25 hover:shadow-blue-500/40"
                    )}
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        Process Invoices <ArrowRight className="w-5 h-5 ml-2" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default UploadScreen;
