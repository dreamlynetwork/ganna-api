import { useState } from 'react';
import { Check, Copy, Download, FileCode2, Terminal } from 'lucide-react';
import { CLOUDFLARE_FILES, downloadCloudflareZip } from '../utils/cloudflareBundle';

export function CodeStudioView() {
  const [selectedId, setSelectedId] = useState<string>(CLOUDFLARE_FILES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const activeFile = CLOUDFLARE_FILES.find((f) => f.id === selectedId) || CLOUDFLARE_FILES[0];
  const lines = activeFile.content.split('\n');

  const handleCopyFile = async () => {
    await navigator.clipboard.writeText(activeFile.content);
    setCopiedId(activeFile.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleDownloadSingle = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.path.split('/').pop() || 'file.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyCommand = async (key: string, cmd: string) => {
    await navigator.clipboard.writeText(cmd);
    setCopiedCmd(key);
    setTimeout(() => setCopiedCmd(null), 1600);
  };

  const workerCmd = 'npm install && npx wrangler deploy -c wrangler.worker.toml';
  const pagesCmd = 'npm install && npx wrangler pages deploy public';

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Cloudflare Workers &amp; Pages Codebase
            </h1>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Zero-dependency TypeScript implementation built on standard Web Fetch APIs and Edge Cache API. Deploy identically as a standalone Worker or as Cloudflare Pages Functions.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadCloudflareZip}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Full Bundle (.zip)
          </button>
        </div>

        <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">Cloudflare Workers</div>
              <div className="mt-0.5 font-mono text-xs text-slate-900 truncate">{workerCmd}</div>
            </div>
            <button
              type="button"
              onClick={() => handleCopyCommand('worker', workerCmd)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              {copiedCmd === 'worker' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Terminal className="w-3.5 h-3.5" />}
              {copiedCmd === 'worker' ? 'Copied' : 'Copy'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">Cloudflare Pages Functions</div>
              <div className="mt-0.5 font-mono text-xs text-slate-900 truncate">{pagesCmd}</div>
            </div>
            <button
              type="button"
              onClick={() => handleCopyCommand('pages', pagesCmd)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              {copiedCmd === 'pages' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Terminal className="w-3.5 h-3.5" />}
              {copiedCmd === 'pages' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Project Files ({CLOUDFLARE_FILES.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {CLOUDFLARE_FILES.map((file) => {
              const isSelected = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setSelectedId(file.id)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-start gap-3 ${
                    isSelected ? 'bg-rose-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <FileCode2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isSelected ? 'text-rose-600' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div
                      className={`font-mono text-xs font-medium truncate ${
                        isSelected ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {file.path}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 line-clamp-2">{file.summary}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="font-mono text-xs font-medium text-slate-100 truncate">
                {activeFile.path}
              </div>
              <div className="text-xs text-slate-400 truncate mt-0.5">
                {activeFile.label} · {lines.length} lines
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadSingle}
                className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save File
              </button>
              <button
                type="button"
                onClick={handleCopyFile}
                className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {copiedId === activeFile.id ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === activeFile.id ? 'Copied' : 'Copy Code'}
              </button>
            </div>
          </div>

          <div className="max-h-[640px] overflow-auto p-4 font-mono text-xs leading-6 text-slate-200">
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, index) => (
                  <tr key={index} className="hover:bg-slate-900/70">
                    <td className="select-none pr-4 text-right text-slate-600 tabular-nums align-top w-10">
                      {index + 1}
                    </td>
                    <td className="whitespace-pre text-slate-100">{line || ' '}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
