import React, { useState, useEffect, useRef } from 'react';

// Format bytes helper
function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

// Check if a file extension is viewable
export function isViewableFile(file) {
  if (!file) return false;
  const ext = (file.file_extension || '').toLowerCase().replace(/^\./, '');
  const viewableExts = new Set([
    // PDF
    'pdf',
    // Excel & CSV
    'xlsx', 'xls', 'csv',
    // Word
    'docx', 'doc',
    // PowerPoint
    'pptx', 'ppt',
    // Text & code
    'txt', 'md', 'json', 'js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'go', 'sql', 'xml', 'log', 'yaml', 'yml',
    // Images
    'jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico',
    // Video
    'mp4', 'webm', 'ogg', 'mov', 'm4v', 'mkv',
    // Audio
    'mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'
  ]);
  return viewableExts.has(ext);
}

// Get appropriate MIME type
export function getMimeTypeFromExt(ext) {
  const clean = (ext || '').toLowerCase().replace(/^\./, '');
  const map = {
    pdf: 'application/pdf',
    txt: 'text/plain',
    md: 'text/markdown',
    csv: 'text/csv',
    json: 'application/json',
    html: 'text/html',
    css: 'text/css',
    js: 'text/javascript',
    ts: 'text/plain',
    py: 'text/x-python',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    bmp: 'image/bmp',
    ico: 'image/x-icon',
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    mkv: 'video/x-matroska',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    flac: 'audio/flac',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    xls: 'application/vnd.ms-excel',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    doc: 'application/msword',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ppt: 'application/vnd.ms-powerpoint',
  };
  return map[clean] || 'application/octet-stream';
}

// Native inflate using DecompressionStream('deflate-raw')
async function inflateRaw(compressedBytes) {
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(compressedBytes);
    writer.close();
    const resp = new Response(ds.readable);
    const buf = await resp.arrayBuffer();
    return new Uint8Array(buf);
  }
  throw new Error('DecompressionStream not supported in this browser');
}

// Parse zip archive entries
async function unzipEntries(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const entries = {};
  let i = 0;

  while (i < bytes.length - 30) {
    if (view.getUint32(i, true) !== 0x04034b50) break; // PK\x03\x04
    const compression = view.getUint16(i + 8, true);
    let compSize = view.getUint32(i + 18, true);
    const fnLen = view.getUint16(i + 26, true);
    const extraLen = view.getUint16(i + 28, true);
    const fnBytes = bytes.subarray(i + 30, i + 30 + fnLen);
    const filename = new TextDecoder().decode(fnBytes);
    const dataOffset = i + 30 + fnLen + extraLen;

    const flags = view.getUint16(i + 6, true);
    if ((flags & 0x08) !== 0 && compSize === 0) {
      let nextPk = dataOffset;
      while (nextPk < bytes.length - 4) {
        if (view.getUint32(nextPk, true) === 0x04034b50 || view.getUint32(nextPk, true) === 0x02014b50) break;
        nextPk++;
      }
      compSize = nextPk - dataOffset;
    }

    const compressed = bytes.subarray(dataOffset, dataOffset + compSize);

    entries[filename] = async () => {
      if (compression === 0) {
        return new TextDecoder().decode(compressed);
      } else if (compression === 8) {
        const decomp = await inflateRaw(compressed);
        return new TextDecoder().decode(decomp);
      }
      throw new Error(`Unsupported compression method: ${compression}`);
    };

    i = dataOffset + compSize;
    if ((flags & 0x08) !== 0 && i <= bytes.length - 12) {
      if (view.getUint32(i, true) === 0x08074b50) i += 16;
      else i += 12;
    }
  }

  return entries;
}

// Dynamically load external CDN script if available
function loadCdnScript(url) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${url}"]`)) return resolve();
    const script = document.createElement('script');
    script.src = url;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${url}`));
    document.head.appendChild(script);
  });
}

export default function FileViewerModal({ file, blob, blobUrl, onClose, onDownload }) {
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [viewType, setViewType]     = useState('unknown'); // 'pdf'|'image'|'video'|'audio'|'text'|'excel'|'word'|'ppt'|'unknown'
  const [parsedData, setParsedData] = useState(null);
  const [copied, setCopied]         = useState(false);
  const [activeSheet, setActiveSheet] = useState(0);
  const [slideIndex, setSlideIndex]   = useState(0);
  const [searchTerm, setSearchTerm]   = useState('');

  const ext = (file?.file_extension || '').toLowerCase().replace(/^\./, '');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;

    async function parseFile() {
      if (!blob && !blobUrl) return;
      setLoading(true);
      setError(null);

      try {
        // 1. PDF
        if (ext === 'pdf') {
          setViewType('pdf');
          setLoading(false);
          return;
        }

        // 2. Images
        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico'].includes(ext)) {
          setViewType('image');
          setLoading(false);
          return;
        }

        // 3. Video
        if (['mp4', 'webm', 'ogg', 'mov', 'm4v', 'mkv'].includes(ext)) {
          setViewType('video');
          setLoading(false);
          return;
        }

        // 4. Audio
        if (['mp3', 'wav', 'm4a', 'aac', 'flac'].includes(ext)) {
          setViewType('audio');
          setLoading(false);
          return;
        }

        // 5. Plain Text / Markdown / Code / CSV
        if (['txt', 'md', 'json', 'csv', 'js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'go', 'sql', 'xml', 'log', 'yaml', 'yml'].includes(ext)) {
          const text = await blob.text();
          if (!active) return;

          if (ext === 'csv') {
            setViewType('excel');
            // Parse CSV lines into 2D grid
            const rows = text.split(/\r?\n/).filter(r => r.trim().length > 0).map(line => {
              const row = [];
              let insideQuotes = false;
              let current = '';
              for (let i = 0; i < line.length; i++) {
                const char = line[i];
                if (char === '"') {
                  insideQuotes = !insideQuotes;
                } else if (char === ',' && !insideQuotes) {
                  row.push(current.trim());
                  current = '';
                } else {
                  current += char;
                }
              }
              row.push(current.trim());
              return row;
            });
            setParsedData([{ name: file.file_name, rows }]);
          } else {
            setViewType('text');
            setParsedData(text);
          }
          setLoading(false);
          return;
        }

        // 6. Excel (.xlsx, .xls)
        if (['xlsx', 'xls'].includes(ext)) {
          setViewType('excel');
          const arrayBuffer = await blob.arrayBuffer();
          if (!active) return;

          // Attempt SheetJS if available or load from CDN
          let parsedSheets = null;
          try {
            if (!window.XLSX) {
              await loadCdnScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js').catch(() => {});
            }
            if (window.XLSX) {
              const wb = window.XLSX.read(arrayBuffer, { type: 'array' });
              parsedSheets = wb.SheetNames.map(sheetName => {
                const ws = wb.Sheets[sheetName];
                const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
                return { name: sheetName, rows };
              });
            }
          } catch (_) {}

          // Fallback native OpenXML parser for .xlsx if SheetJS not available
          if (!parsedSheets && ext === 'xlsx') {
            try {
              const zip = await unzipEntries(arrayBuffer);
              let sharedStrings = [];
              if (zip['xl/sharedStrings.xml']) {
                const ssXml = await zip['xl/sharedStrings.xml']();
                const ssDoc = new DOMParser().parseFromString(ssXml, 'text/xml');
                const siNodes = ssDoc.getElementsByTagName('si');
                for (let i = 0; i < siNodes.length; i++) {
                  const tNode = siNodes[i].getElementsByTagName('t')[0];
                  sharedStrings.push(tNode ? tNode.textContent : '');
                }
              }

              const rows = [];
              if (zip['xl/worksheets/sheet1.xml']) {
                const sheetXml = await zip['xl/worksheets/sheet1.xml']();
                const sheetDoc = new DOMParser().parseFromString(sheetXml, 'text/xml');
                const rowNodes = sheetDoc.getElementsByTagName('row');
                for (let r = 0; r < rowNodes.length; r++) {
                  const row = [];
                  const cNodes = rowNodes[r].getElementsByTagName('c');
                  for (let c = 0; c < cNodes.length; c++) {
                    const cNode = cNodes[c];
                    const isShared = cNode.getAttribute('t') === 's';
                    const vNode = cNode.getElementsByTagName('v')[0];
                    let val = vNode ? vNode.textContent : '';
                    if (isShared && sharedStrings[parseInt(val, 10)] !== undefined) {
                      val = sharedStrings[parseInt(val, 10)];
                    }
                    row.push(val);
                  }
                  rows.push(row);
                }
              }
              parsedSheets = [{ name: 'Sheet 1', rows }];
            } catch (nativeErr) {
              console.warn('[Excel Native Parse]', nativeErr);
            }
          }

          if (parsedSheets && parsedSheets.length > 0) {
            setParsedData(parsedSheets);
          } else {
            throw new Error('Could not parse Excel document.');
          }
          setLoading(false);
          return;
        }

        // 7. Word (.docx, .doc)
        if (['docx', 'doc'].includes(ext)) {
          setViewType('word');
          const arrayBuffer = await blob.arrayBuffer();
          if (!active) return;

          let wordHtml = null;
          // Attempt Mammoth if available or load from CDN
          try {
            if (!window.mammoth) {
              await loadCdnScript('https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js').catch(() => {});
            }
            if (window.mammoth) {
              const res = await window.mammoth.convertToHtml({ arrayBuffer });
              wordHtml = res.value;
            }
          } catch (_) {}

          // Fallback native OpenXML parser for .docx
          if (!wordHtml && ext === 'docx') {
            try {
              const zip = await unzipEntries(arrayBuffer);
              if (zip['word/document.xml']) {
                const docXml = await zip['word/document.xml']();
                const docObj = new DOMParser().parseFromString(docXml, 'text/xml');
                const pNodes = docObj.getElementsByTagName('w:p');
                const paragraphs = [];
                for (let i = 0; i < pNodes.length; i++) {
                  const tNodes = pNodes[i].getElementsByTagName('w:t');
                  let pText = '';
                  for (let j = 0; j < tNodes.length; j++) {
                    pText += tNodes[j].textContent;
                  }
                  if (pText.trim()) {
                    paragraphs.push(`<p style="margin-bottom: 12px; line-height: 1.6;">${pText}</p>`);
                  }
                }
                wordHtml = paragraphs.join('');
              }
            } catch (nativeDocErr) {
              console.warn('[Word Native Parse]', nativeDocErr);
            }
          }

          if (wordHtml) {
            setParsedData(wordHtml);
          } else {
            throw new Error('Could not parse Word document.');
          }
          setLoading(false);
          return;
        }

        // 8. PowerPoint (.pptx, .ppt)
        if (['pptx', 'ppt'].includes(ext)) {
          setViewType('ppt');
          const arrayBuffer = await blob.arrayBuffer();
          if (!active) return;

          const slides = [];
          try {
            const zip = await unzipEntries(arrayBuffer);
            // Collect slides ppt/slides/slide1.xml, slide2.xml...
            const slideKeys = Object.keys(zip)
              .filter(k => k.match(/^ppt\/slides\/slide\d+\.xml$/))
              .sort((a, b) => {
                const numA = parseInt(a.match(/\d+/)[0], 10);
                const numB = parseInt(b.match(/\d+/)[0], 10);
                return numA - numB;
              });

            for (const key of slideKeys) {
              const slideXml = await zip[key]();
              const slideDoc = new DOMParser().parseFromString(slideXml, 'text/xml');
              const pNodes = slideDoc.getElementsByTagName('a:p');
              const lines = [];
              for (let i = 0; i < pNodes.length; i++) {
                const tNodes = pNodes[i].getElementsByTagName('a:t');
                let lineText = '';
                for (let j = 0; j < tNodes.length; j++) {
                  lineText += tNodes[j].textContent;
                }
                if (lineText.trim()) lines.push(lineText.trim());
              }
              slides.push({
                slideNumber: slides.length + 1,
                title: lines[0] || `Slide ${slides.length + 1}`,
                content: lines.slice(1)
              });
            }
          } catch (pptErr) {
            console.warn('[PPTX Native Parse]', pptErr);
          }

          if (slides.length > 0) {
            setParsedData(slides);
          } else {
            throw new Error('Could not parse PowerPoint presentation slides.');
          }
          setLoading(false);
          return;
        }

        // Unknown / unviewable format
        setViewType('unknown');
        setLoading(false);
      } catch (err) {
        if (!active) return;
        console.error('File view error:', err);
        setError(err.message || 'Failed to display file preview.');
        setLoading(false);
      }
    }

    parseFile();

    return () => {
      active = false;
    };
  }, [file, blob, blobUrl, ext]);

  const handleCopyText = () => {
    if (typeof parsedData === 'string') {
      navigator.clipboard.writeText(parsedData);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const badgeConfig = {
    pdf: { label: 'PDF Document', color: 'bg-rose-500/10 text-rose-400 border-rose-500/20' },
    excel: { label: 'Spreadsheet', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
    word: { label: 'Word Document', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
    ppt: { label: 'Presentation', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
    image: { label: 'Image', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
    video: { label: 'Video', color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' },
    audio: { label: 'Audio', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' },
    text: { label: 'Text Document', color: 'bg-slate-500/10 text-slate-300 border-slate-500/20' },
    unknown: { label: 'Binary File', color: 'bg-slate-500/10 text-slate-400 border-slate-500/20' },
  }[viewType] || { label: 'File Preview', color: 'bg-slate-500/10 text-slate-400 border-slate-500/20' };

  return (
    <div
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[88vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeConfig.color} shrink-0`}>
              {badgeConfig.label}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate" title={file?.file_name}>
                {file?.file_name}
              </h3>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                {formatBytes(file?.file_size || file?.size)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Copy button for text */}
            {viewType === 'text' && (
              <button
                type="button"
                onClick={handleCopyText}
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Copy text content"
              >
                {copied ? <span className="text-emerald-500">✓ Copied</span> : 'Copy Text'}
              </button>
            )}

            {/* Download button */}
            {onDownload && (
              <button
                type="button"
                onClick={() => onDownload(file)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
                title="Download this file"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                <span>Download</span>
              </button>
            )}

            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close viewer (Esc)"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 min-h-0 w-full bg-slate-100/50 dark:bg-slate-950/50 overflow-hidden relative flex flex-col items-center justify-center">
          {loading && (
            <div className="flex flex-col items-center gap-3">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2.5" className="animate-spin">
                <path d="M21 12a9 9 0 1 1-6.22-8.56"/>
              </svg>
              <span className="text-xs font-medium text-slate-400">Loading document preview…</span>
            </div>
          )}

          {!loading && error && (
            <div className="text-center p-8 max-w-md space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto text-xl">
                ⚠️
              </div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">Preview could not be rendered</h4>
              <p className="text-xs text-slate-400">{error}</p>
              {onDownload && (
                <button
                  type="button"
                  onClick={() => onDownload(file)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all cursor-pointer"
                >
                  Download File
                </button>
              )}
            </div>
          )}

          {!loading && !error && (
            <>
              {/* PDF Viewer */}
              {viewType === 'pdf' && (
                <PdfViewer
                  blob={blob}
                  file={file}
                  blobUrl={blobUrl}
                />
              )}

              {/* Image Viewer */}
              {viewType === 'image' && (
                <div className="w-full h-full flex items-center justify-center p-4 overflow-auto">
                  <img
                    src={blobUrl}
                    alt={file?.file_name}
                    className="max-w-full max-h-full object-contain rounded-xl shadow-lg select-none"
                  />
                </div>
              )}

              {/* Video Player */}
              {viewType === 'video' && (
                <div className="w-full h-full flex items-center justify-center p-4 bg-black/90">
                  <video
                    src={blobUrl}
                    controls
                    className="max-w-full max-h-full rounded-xl shadow-2xl"
                  />
                </div>
              )}

              {/* Audio Player */}
              {viewType === 'audio' && (
                <div className="flex flex-col items-center justify-center p-8 space-y-6 max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl">
                  <div className="w-20 h-20 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 18V5l12-2v13"/>
                      <circle cx="6" cy="18" r="3"/>
                      <circle cx="18" cy="16" r="3"/>
                    </svg>
                  </div>
                  <div className="text-center">
                    <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate max-w-xs">{file?.file_name}</h4>
                    <p className="text-xs text-slate-400 mt-1">{formatBytes(file?.file_size || file?.size)}</p>
                  </div>
                  <audio src={blobUrl} controls className="w-full" />
                </div>
              )}

              {/* Text / Code Viewer */}
              {viewType === 'text' && (
                <div className="w-full h-full p-4 overflow-auto font-mono text-xs text-slate-800 dark:text-slate-200 select-text">
                  <pre className="whitespace-pre-wrap leading-relaxed p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 min-h-full shadow-sm">
                    {parsedData}
                  </pre>
                </div>
              )}

              {/* Excel Spreadsheet Viewer */}
              {viewType === 'excel' && Array.isArray(parsedData) && (
                <div className="w-full h-full flex flex-col overflow-hidden">
                  {/* Toolbar & Sheet Tabs */}
                  <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {parsedData.map((sheet, idx) => (
                        <button
                          key={sheet.name || idx}
                          type="button"
                          onClick={() => setActiveSheet(idx)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            activeSheet === idx
                              ? 'bg-emerald-500 text-white shadow-sm'
                              : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {sheet.name || `Sheet ${idx + 1}`}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Filter rows…"
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="px-2.5 py-1 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none w-40"
                    />
                  </div>

                  {/* Table Grid */}
                  <div className="flex-1 overflow-auto p-4">
                    {(() => {
                      const currentSheet = parsedData[activeSheet] || parsedData[0] || { rows: [] };
                      const allRows = currentSheet.rows || [];
                      const filteredRows = searchTerm.trim()
                        ? allRows.filter(row => row.some(cell => String(cell || '').toLowerCase().includes(searchTerm.toLowerCase())))
                        : allRows;

                      if (filteredRows.length === 0) {
                        return (
                          <div className="text-center py-12 text-slate-400 text-xs font-medium">
                            No rows matching "{searchTerm}"
                          </div>
                        );
                      }

                      return (
                        <div className="inline-block min-w-full align-middle rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm bg-white dark:bg-slate-900">
                          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                            <tbody>
                              {filteredRows.slice(0, 500).map((row, rIdx) => (
                                <tr
                                  key={rIdx}
                                  className={rIdx === 0 ? 'bg-slate-100/80 dark:bg-slate-800/80 font-bold' : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'}
                                >
                                  <td className="px-3 py-2 text-[10px] text-slate-400 bg-slate-50 dark:bg-slate-950/40 select-none border-r border-slate-200 dark:border-slate-800 w-10 text-center">
                                    {rIdx + 1}
                                  </td>
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className="px-3 py-2 text-slate-800 dark:text-slate-200 whitespace-nowrap border-r border-slate-200/50 dark:border-slate-800/50 last:border-none"
                                    >
                                      {cell !== undefined && cell !== null ? String(cell) : ''}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {filteredRows.length > 500 && (
                            <div className="text-center py-2 text-[11px] text-slate-400 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800">
                              Showing first 500 of {filteredRows.length} rows
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* Word Document Viewer */}
              {viewType === 'word' && typeof parsedData === 'string' && (
                <div className="w-full h-full overflow-auto p-4 sm:p-8 flex justify-center">
                  <div
                    className="w-full max-w-3xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 p-8 sm:p-12 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 text-sm leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: parsedData }}
                  />
                </div>
              )}

              {/* PowerPoint Presentation Viewer */}
              {viewType === 'ppt' && Array.isArray(parsedData) && (
                <div className="w-full h-full flex flex-col p-4 overflow-hidden">
                  {/* Presentation Navigation */}
                  <div className="flex items-center justify-between px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl mb-4 shrink-0 shadow-sm">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Slide {slideIndex + 1} of {parsedData.length}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={slideIndex === 0}
                        onClick={() => setSlideIndex(i => Math.max(0, i - 1))}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 disabled:opacity-40 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={slideIndex >= parsedData.length - 1}
                        onClick={() => setSlideIndex(i => Math.min(parsedData.length - 1, i + 1))}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-white transition-colors cursor-pointer"
                      >
                        Next Slide
                      </button>
                    </div>
                  </div>

                  {/* Active Slide Canvas */}
                  <div className="flex-1 flex items-center justify-center overflow-auto p-2">
                    {(() => {
                      const slide = parsedData[slideIndex] || { title: 'Slide', content: [] };
                      return (
                        <div className="w-full max-w-3xl aspect-[16/9] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-8 sm:p-12 flex flex-col justify-start">
                          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3 mb-6">
                            {slide.title}
                          </h2>
                          <div className="space-y-3 overflow-auto flex-1">
                            {slide.content.map((point, idx) => (
                              <div key={idx} className="flex items-start gap-2.5 text-sm sm:text-base text-slate-700 dark:text-slate-200">
                                <span className="text-amber-500 font-bold shrink-0 mt-0.5">•</span>
                                <span>{point}</span>
                              </div>
                            ))}
                            {slide.content.length === 0 && (
                              <p className="text-xs text-slate-400 italic">No text content on this slide.</p>
                            )}
                          </div>
                          <div className="text-right text-[11px] text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800 mt-auto">
                            Slide {slideIndex + 1}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* Unsupported Binary Format */}
              {viewType === 'unknown' && (
                <div className="text-center p-8 max-w-md space-y-4">
                  <div className="w-16 h-16 rounded-3xl bg-slate-200 dark:bg-slate-800 text-slate-500 flex items-center justify-center mx-auto text-2xl">
                    📁
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base">Preview not available</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      This file format cannot be viewed directly in the browser. Please download it to view on your device.
                    </p>
                  </div>
                  {onDownload && (
                    <button
                      type="button"
                      onClick={() => onDownload(file)}
                      className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
                    >
                      Download File
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── PDF Viewer using Mozilla PDF.js Canvas Renderer ─────────────────────────
function PdfViewer({ blob, file, blobUrl }) {
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [fallbackToEmbed, setFallbackToEmbed] = useState(false);

  useEffect(() => {
    let active = true;

    async function initPdf() {
      setLoading(true);
      setError(null);
      setFallbackToEmbed(false);

      try {
        if (!window.pdfjsLib) {
          try {
            await loadCdnScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
          } catch (_) {
            await loadCdnScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js');
          }
        }

        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        } else {
          throw new Error('PDF.js library could not be loaded');
        }

        const arrayBuffer = await blob.arrayBuffer();
        if (!active) return;

        const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
        const doc = await loadingTask.promise;
        if (!active) return;

        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err) {
        if (!active) return;
        console.warn('PDF.js failed, falling back to object embed:', err);
        setFallbackToEmbed(true);
        setLoading(false);
      }
    }

    if (blob) {
      initPdf();
    } else {
      setFallbackToEmbed(true);
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [blob]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 gap-3 text-slate-400">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2.5" className="animate-spin">
          <path d="M21 12a9 9 0 1 1-6.22-8.56"/>
        </svg>
        <span className="text-xs font-medium">Loading and rendering PDF pages…</span>
      </div>
    );
  }

  // Fallback if PDF.js library could not be loaded
  if (fallbackToEmbed) {
    return (
      <object
        data={`${blobUrl}#toolbar=1&navpanes=0`}
        type="application/pdf"
        className="w-full h-full rounded-b-2xl"
      >
        <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            PDF preview could not be displayed
          </p>
          <p className="text-xs text-slate-400">
            Your browser may be configured to download PDF files instead of viewing them.
          </p>
        </div>
      </object>
    );
  }

  return (
    <div className="w-full h-full min-h-0 flex flex-col overflow-hidden bg-slate-900/40">
      {/* Controls Bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 text-xs">
        <span className="text-slate-600 dark:text-slate-300 font-medium">
          {numPages} {numPages === 1 ? 'Page' : 'Pages'}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setScale(s => Math.max(0.5, Number((s - 0.2).toFixed(2))))}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
          </button>
          <span className="text-slate-500 text-[11px] w-12 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale(s => Math.min(2.5, Number((s + 0.2).toFixed(2))))}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            title="Zoom In"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
          </button>
          <button
            type="button"
            onClick={() => setScale(1.0)}
            className="px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Pages Container - smooth vertical & horizontal scroll */}
      <div className="flex-1 min-h-0 w-full overflow-auto p-4 sm:p-6">
        <div className="flex flex-col items-center gap-6 w-max min-w-full mx-auto">
          {Array.from({ length: numPages }, (_, i) => (
            <PdfPage
              key={i + 1}
              pageNum={i + 1}
              pdfDoc={pdfDoc}
              scale={scale}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// Individual PDF Page Renderer on Canvas
function PdfPage({ pageNum, pdfDoc, scale }) {
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function render() {
      if (!pdfDoc || !canvasRef.current) return;

      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const page = await pdfDoc.getPage(pageNum);
        if (!active) return;

        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;

        canvas.height = Math.floor(viewport.height * dpr);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const renderContext = {
          canvasContext: ctx,
          viewport: viewport,
        };

        const renderTask = page.render(renderContext);
        renderTaskRef.current = renderTask;
        await renderTask.promise;
      } catch (err) {
        if (err.name !== 'RenderingCancelledException') {
          console.error(`Page ${pageNum} render error:`, err);
        }
      }
    }

    render();

    return () => {
      active = false;
      if (renderTaskRef.current) renderTaskRef.current.cancel();
    };
  }, [pdfDoc, pageNum, scale]);

  return (
    <div className="shrink-0 flex flex-col items-center shadow-xl rounded-xl bg-white overflow-hidden">
      <canvas ref={canvasRef} className="block" />
      <div className="w-full text-center py-1 text-[10px] text-slate-400 bg-slate-50 border-t border-slate-100 select-none">
        Page {pageNum}
      </div>
    </div>
  );
}

