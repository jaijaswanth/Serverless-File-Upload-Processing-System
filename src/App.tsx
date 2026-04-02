import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  Loader2, 
  Database, 
  Cloud, 
  Zap, 
  ArrowRight, 
  Trash2, 
  ExternalLink,
  Search,
  Filter,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";

// Types
interface ProcessedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  status: 'Uploading' | 'Processing' | 'Completed' | 'Error';
  uploadTime: string;
  result?: string;
  s3Url?: string;
}

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export default function App() {
  const [files, setFiles] = useState<ProcessedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Simulate initial data
  useEffect(() => {
    const mockData: ProcessedFile[] = [
      {
        id: 'file-123',
        name: 'student_report.pdf',
        size: 1024 * 1024 * 2.5,
        type: 'application/pdf',
        status: 'Completed',
        uploadTime: new Date(Date.now() - 3600000).toISOString(),
        result: 'Extracted 15 pages of text. Summary: Academic performance is stable.',
        s3Url: 's3://student-file-uploads/student_report.pdf'
      },
      {
        id: 'file-456',
        name: 'profile_pic.jpg',
        size: 1024 * 500,
        type: 'image/jpeg',
        status: 'Completed',
        uploadTime: new Date(Date.now() - 7200000).toISOString(),
        result: 'Resized to 200x200. Optimized for web.',
        s3Url: 's3://student-file-uploads/profile_pic.jpg'
      }
    ];
    setFiles(mockData);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files) as File[];
    processFiles(droppedFiles);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(Array.from(e.target.files));
    }
  };

  const processFiles = async (newFiles: File[]) => {
    for (const file of newFiles) {
      const id = Math.random().toString(36).substring(7);
      const newProcessedFile: ProcessedFile = {
        id,
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'Uploading',
        uploadTime: new Date().toISOString(),
      };

      setFiles(prev => [newProcessedFile, ...prev]);

      // Step 1: Simulate S3 Upload
      await new Promise(resolve => setTimeout(resolve, 1500));
      setFiles(prev => prev.map(f => f.id === id ? { ...f, status: 'Processing' } : f));

      // Step 2: Simulate Lambda Processing (using Gemini for real "processing" feel)
      try {
        let result = "File processed successfully.";
        
        if (file.type.startsWith('text/') || file.name.endsWith('.txt')) {
          const text = await file.text();
          const response = await genAI.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Summarize this file content in one short sentence: ${text.substring(0, 1000)}`,
          });
          result = response.text || "Text summarized.";
        } else if (file.type.startsWith('image/')) {
          result = "Image analyzed: Detected objects and resized for storage.";
        }

        await new Promise(resolve => setTimeout(resolve, 2000));

        // Step 3: Update "DynamoDB" (Local State)
        setFiles(prev => prev.map(f => f.id === id ? { 
          ...f, 
          status: 'Completed', 
          result,
          s3Url: `s3://student-file-uploads/${file.name}`
        } : f));
      } catch (error) {
        console.error("Processing error:", error);
        setFiles(prev => prev.map(f => f.id === id ? { ...f, status: 'Error' } : f));
      }
    }
  };

  const deleteFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const filteredFiles = files.filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.result?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Cloud className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Serverless Processor</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              System Online
            </div>
            <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
              <ExternalLink className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Upload & Architecture */}
          <div className="lg:col-span-1 space-y-6">
            {/* Upload Area */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Upload className="w-5 h-5 text-blue-600" />
                Upload New File
              </h2>
              <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`
                  relative border-2 border-dashed rounded-xl p-8 transition-all cursor-pointer
                  flex flex-col items-center justify-center text-center gap-3
                  ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50'}
                `}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileSelect} 
                  className="hidden" 
                  multiple
                />
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <Upload className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium text-slate-700">Click or drag to upload</p>
                  <p className="text-sm text-slate-500">PDF, JPG, PNG, TXT up to 10MB</p>
                </div>
              </div>
            </section>

            {/* Architecture Visualization */}
            <section className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Zap className="w-24 h-24" />
              </div>
              <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-400" />
                System Flow
              </h2>
              <div className="space-y-4 relative">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 border border-blue-500/50 flex items-center justify-center text-xs font-bold">1</div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">S3 Bucket</p>
                    <p className="text-xs text-slate-400">File storage & event trigger</p>
                  </div>
                </div>
                <div className="ml-4 h-6 border-l border-slate-700 border-dashed"></div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-yellow-500/20 border border-yellow-500/50 flex items-center justify-center text-xs font-bold">2</div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">AWS Lambda</p>
                    <p className="text-xs text-slate-400">Serverless compute processing</p>
                  </div>
                </div>
                <div className="ml-4 h-6 border-l border-slate-700 border-dashed"></div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-500/20 border border-green-500/50 flex items-center justify-center text-xs font-bold">3</div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">DynamoDB</p>
                    <p className="text-xs text-slate-400">Metadata & results storage</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Dashboard */}
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">Processed Files</h2>
                  <p className="text-sm text-slate-500">Track and manage your serverless workloads</p>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Search files..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all w-full sm:w-64"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                <AnimatePresence mode="popLayout">
                  {filteredFiles.length === 0 ? (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="p-12 text-center"
                    >
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FileText className="w-8 h-8 text-slate-300" />
                      </div>
                      <p className="text-slate-500">No files found matching your criteria</p>
                    </motion.div>
                  ) : (
                    filteredFiles.map((file) => (
                      <motion.div 
                        key={file.id}
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="p-6 hover:bg-slate-50 transition-colors group"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className={`
                              w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0
                              ${file.status === 'Completed' ? 'bg-green-100 text-green-600' : 
                                file.status === 'Error' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}
                            `}>
                              {file.status === 'Uploading' && <Loader2 className="w-5 h-5 animate-spin" />}
                              {file.status === 'Processing' && <Zap className="w-5 h-5 animate-pulse" />}
                              {file.status === 'Completed' && <CheckCircle2 className="w-5 h-5" />}
                              {file.status === 'Error' && <AlertCircle className="w-5 h-5" />}
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <h3 className="font-medium text-slate-900">{file.name}</h3>
                                <span className="text-xs text-slate-400">•</span>
                                <span className="text-xs text-slate-500">{formatSize(file.size)}</span>
                              </div>
                              <div className="flex items-center gap-3 text-xs">
                                <span className={`
                                  px-2 py-0.5 rounded-full font-medium
                                  ${file.status === 'Completed' ? 'bg-green-100 text-green-700' : 
                                    file.status === 'Error' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}
                                `}>
                                  {file.status}
                                </span>
                                <span className="text-slate-400">
                                  {new Date(file.uploadTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              {file.result && (
                                <p className="text-sm text-slate-600 mt-2 bg-white border border-slate-100 p-3 rounded-lg shadow-sm italic">
                                  "{file.result}"
                                </p>
                              )}
                              {file.s3Url && (
                                <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 mt-2">
                                  <Database className="w-3 h-3" />
                                  {file.s3Url}
                                </div>
                              )}
                            </div>
                          </div>
                          <button 
                            onClick={() => deleteFile(file.id)}
                            className="p-2 text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="fixed bottom-0 w-full bg-white border-t border-slate-200 py-2 px-4 text-[10px] text-slate-400 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1"><Cloud className="w-3 h-3" /> S3: Connected</span>
          <span className="flex items-center gap-1"><Zap className="w-3 h-3" /> Lambda: Ready</span>
          <span className="flex items-center gap-1"><Database className="w-3 h-3" /> DynamoDB: Synced</span>
        </div>
        <div>
          v1.0.4 • Serverless Architecture Demo
        </div>
      </footer>
    </div>
  );
}
