import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { KOTLIN_PROJECT_FILES } from '../data/kotlinProjectFiles';
import { buildZipBlob } from '../engine/zipBuilder';

export const KotlinProjectView: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<string>(KOTLIN_PROJECT_FILES[0].path);
  const [copied, setCopied] = useState<boolean>(false);

  const activeFile =
    KOTLIN_PROJECT_FILES.find((f) => f.path === selectedPath) ?? KOTLIN_PROJECT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard denial in headless tests
    }
  };

  const handleDownloadZip = () => {
    const blob = buildZipBlob(
      KOTLIN_PROJECT_FILES.map((f) => ({
        path: `TecnoGameBooster/${f.path}`,
        content: f.content,
      }))
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TecnoGameBooster-Kotlin-POP8.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.08em] text-white">
            Projet Android Natif (Kotlin)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Architecture complète pour TECNO POP 8 (BG6h/BG6M) · libadb-android · AccessibilityService · WindowManager
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          className="px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider bg-white text-black hover:bg-slate-200 flex items-center gap-2 cursor-pointer shrink-0 min-h-[44px]"
        >
          <Download className="w-4 h-4" />
          <span>Télécharger projet (.zip)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* File Tree */}
        <div className="lg:col-span-4 hios-surface rounded-3xl p-4 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-2 pb-1">
            Fichiers Android Studio ({KOTLIN_PROJECT_FILES.length})
          </div>
          {KOTLIN_PROJECT_FILES.map((file) => {
            const isSelected = file.path === activeFile.path;
            const fileName = file.path.split('/').pop() ?? file.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left rounded-2xl p-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white/12 border border-white/25 text-white'
                    : 'bg-white/3 hover:bg-white/8 border border-transparent text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="text-xs font-mono font-semibold truncate">{fileName}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{file.summary}</p>
              </button>
            );
          })}
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 hios-surface rounded-3xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div className="min-w-0">
              <div className="text-xs font-mono font-semibold text-cyan-300 truncate">
                {activeFile.path}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{activeFile.summary}</div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/8 hover:bg-white/15 text-white flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copié' : 'Copier'}</span>
            </button>
          </div>

          <pre className="mt-4 flex-1 hios-inset rounded-2xl p-4 overflow-x-auto text-xs font-mono text-slate-200 leading-relaxed max-h-[540px]">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
