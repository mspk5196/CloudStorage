import React, { useState, useEffect, useRef } from 'react';
import { Button, IconButton, Input, StatusPill } from './ui/index.js';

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
    pdf: { label: 'PDF Document', variant: 'danger' },
    excel: { label: 'Spreadsheet', variant: 'success' },
    word: { label: 'Word Document', variant: 'info' },
    ppt: { label: 'Presentation', variant: 'warning' },
    image: { label: 'Image', variant: 'info' },
    video: { label: 'Video', variant: 'info' },
    audio: { label: 'Audio', variant: 'info' },
    text: { label: 'Text Document', variant: 'neutral' },
    unknown: { label: 'Binary File', variant: 'neutral' },
  }[viewType] || { label: 'File Preview', variant: 'neutral' };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[88vh] rounded-card bg-surface border border-border-default shadow-card flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border-default bg-subtle shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <StatusPill variant={badgeConfig.variant} className="shrink-0">
              {badgeConfig.label}
            </StatusPill>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-primary truncate m-0" title={file?.file_name}>
                {file?.file_name}
              </h3>
              <p className="text-[11px] text-muted m-0">
                {formatBytes(file?.file_size || file?.size)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {viewType === 'text' && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCopyText}
                title="Copy text content"
              >
                {copied ? <span className="text-pill-success-text">✓ Copied</span> : 'Copy Text'}
              </Button>
            )}

            {onDownload && (
              <Button
                type="button"
                size="sm"
                onClick={() => onDownload(file)}
                title="Download this file"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                <span>Download</span>
              </Button>
            )}

            <IconButton
              label="Close viewer (Esc)"
              onClick={onClose}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </IconButton>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 min-h-0 w-full bg-app overflow-hidden relative flex flex-col items-center justify-center">
          {loading && (
            <div className="flex flex-col items-center gap-3 text-accent-text">
              <span className="btn-spinner !w-6 !h-6" />
              <span className="text-xs font-medium text-muted">Loading document preview…</span>
            </div>
          )}

          {!loading && error && (
            <div className="text-center p-8 max-w-md space-y-3">
              <div className="w-12 h-12 rounded-card bg-pill-warning-bg text-pill-warning-text flex items-center justify-center mx-auto text-xl border border-warning">
                ⚠️
              </div>
              <h4 className="font-semibold text-primary text-sm m-0">Preview could not be rendered</h4>
              <p className="text-xs text-muted m-0">{error}</p>
              {onDownload && (
                <Button type="button" size="sm" onClick={() => onDownload(file)}>
                  Download File
                </Button>
              )}
            </div>
          )}

          {!loading && !error && (
            <>
              {viewType === 'pdf' && (
                <PdfViewer
                  blob={blob}
                  file={file}
                  blobUrl={blobUrl}
                />
              )}

              {viewType === 'image' && (
                <div className="w-full h-full flex items-center justify-center p-4 overflow-auto">
                  <img
                    src={blobUrl}
                    alt={file?.file_name}
                    className="max-w-full max-h-full object-contain rounded-card shadow-card select-none"
                  />
                </div>
              )}

              {viewType === 'video' && (
                <div className="w-full h-full flex items-center justify-center p-4 bg-black/90">
                  <video
                    src={blobUrl}
                    controls
                    className="max-w-full max-h-full rounded-card shadow-card"
                  />
                </div>
              )}

              {viewType === 'audio' && (
                <div className="flex flex-col items-center justify-center p-8 space-y-6 max-w-md w-full bg-surface border border-border-default rounded-card shadow-card">
                  <div className="w-20 h-20 rounded-card bg-accent-soft text-accent-text flex items-center justify-center">
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M9 18V5l12-2v13"/>
                      <circle cx="6" cy="18" r="3"/>
                      <circle cx="18" cy="16" r="3"/>
                    </svg>
                  </div>
                  <div className="text-center">
                    <h4 className="font-semibold text-primary text-sm truncate max-w-xs m-0">{file?.file_name}</h4>
                    <p className="text-xs text-muted mt-1 m-0">{formatBytes(file?.file_size || file?.size)}</p>
                  </div>
                  <audio src={blobUrl} controls className="w-full" />
                </div>
              )}

              {viewType === 'text' && (
                <div className="w-full h-full p-4 overflow-auto font-mono text-xs text-primary select-text">
                  <pre className="whitespace-pre-wrap leading-relaxed p-4 bg-surface rounded-card border border-border-default min-h-full shadow-card m-0">
                    {parsedData}
                  </pre>
                </div>
              )}

              {viewType === 'excel' && Array.isArray(parsedData) && (
                <div className="w-full h-full flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2 border-b border-border-default bg-surface shrink-0 gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {parsedData.map((sheet, idx) => (
                        <Button
                          key={sheet.name || idx}
                          type="button"
                          size="sm"
                          variant={activeSheet === idx ? 'primary' : 'ghost'}
                          onClick={() => setActiveSheet(idx)}
                        >
                          {sheet.name || `Sheet ${idx + 1}`}
                        </Button>
                      ))}
                    </div>
                    <Input
                      type="text"
                      placeholder="Filter rows…"
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="w-44 py-1.5 text-xs"
                    />
                  </div>

                  <div className="flex-1 overflow-auto p-4">
                    {(() => {
                      const currentSheet = parsedData[activeSheet] || parsedData[0] || { rows: [] };
                      const allRows = currentSheet.rows || [];
                      const filteredRows = searchTerm.trim()
                        ? allRows.filter(row => row.some(cell => String(cell || '').toLowerCase().includes(searchTerm.toLowerCase())))
                        : allRows;

                      if (filteredRows.length === 0) {
                        return (
                          <div className="text-center py-12 text-muted text-xs font-medium">
                            No rows matching "{searchTerm}"
                          </div>
                        );
                      }

                      return (
                        <div className="inline-block min-w-full align-middle rounded-card border border-border-default overflow-hidden shadow-card bg-surface">
                          <table className="min-w-full divide-y divide-border-row text-xs border-collapse">
                            <tbody>
                              {filteredRows.slice(0, 500).map((row, rIdx) => (
                                <tr
                                  key={rIdx}
                                  className={rIdx === 0 ? 'bg-table-header font-semibold' : 'hover:bg-row-hover ui-transition'}
                                >
                                  <td className="px-3 py-2 text-[10px] text-muted bg-subtle select-none border-r border-border-default w-10 text-center">
                                    {rIdx + 1}
                                  </td>
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className="px-3 py-2 text-primary whitespace-nowrap border-r border-border-row last:border-none"
                                    >
                                      {cell !== undefined && cell !== null ? String(cell) : ''}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {filteredRows.length > 500 && (
                            <div className="text-center py-2 text-[11px] text-muted bg-subtle border-t border-border-default">
                              Showing first 500 of {filteredRows.length} rows
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {viewType === 'word' && typeof parsedData === 'string' && (
                <div className="w-full h-full overflow-auto p-4 sm:p-8 flex justify-center">
                  <div
                    className="w-full max-w-3xl bg-surface text-primary p-8 sm:p-12 rounded-card shadow-card border border-border-default text-sm leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: parsedData }}
                  />
                </div>
              )}

              {viewType === 'ppt' && Array.isArray(parsedData) && (
                <div className="w-full h-full flex flex-col p-4 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2 bg-surface border border-border-default rounded-card mb-4 shrink-0 shadow-card">
                    <span className="text-xs font-semibold text-secondary">
                      Slide {slideIndex + 1} of {parsedData.length}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={slideIndex === 0}
                        onClick={() => setSlideIndex(i => Math.max(0, i - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={slideIndex >= parsedData.length - 1}
                        onClick={() => setSlideIndex(i => Math.min(parsedData.length - 1, i + 1))}
                      >
                        Next Slide
                      </Button>
                    </div>
                  </div>

                  <div className="flex-1 flex items-center justify-center overflow-auto p-2">
                    {(() => {
                      const slide = parsedData[slideIndex] || { title: 'Slide', content: [] };
                      return (
                        <div className="w-full max-w-3xl aspect-[16/9] bg-surface border border-border-default rounded-card shadow-card p-8 sm:p-12 flex flex-col justify-start">
                          <h2 className="text-xl sm:text-2xl font-semibold text-primary border-b border-border-default pb-3 mb-6 m-0">
                            {slide.title}
                          </h2>
                          <div className="space-y-3 overflow-auto flex-1">
                            {slide.content.map((point, idx) => (
                              <div key={idx} className="flex items-start gap-2.5 text-sm sm:text-base text-primary">
                                <span className="text-accent-text font-bold shrink-0 mt-0.5">•</span>
                                <span>{point}</span>
                              </div>
                            ))}
                            {slide.content.length === 0 && (
                              <p className="text-xs text-muted italic">No text content on this slide.</p>
                            )}
                          </div>
                          <div className="text-right text-[11px] text-muted pt-3 border-t border-border-default mt-auto">
                            Slide {slideIndex + 1}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {viewType === 'unknown' && (
                <div className="text-center p-8 max-w-md space-y-4">
                  <div className="w-16 h-16 rounded-card bg-subtle text-muted flex items-center justify-center mx-auto text-2xl border border-border-default">
                    📁
                  </div>
                  <div>
                    <h4 className="font-semibold text-primary text-base m-0">Preview not available</h4>
                    <p className="text-xs text-muted mt-1 m-0">
                      This file format cannot be viewed directly in the browser. Please download it to view on your device.
                    </p>
                  </div>
                  {onDownload && (
                    <Button type="button" onClick={() => onDownload(file)}>
                      Download File
                    </Button>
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
      <div className="flex flex-col items-center justify-center p-12 gap-3 text-accent-text">
        <span className="btn-spinner !w-6 !h-6" />
        <span className="text-xs font-medium text-muted">Loading and rendering PDF pages…</span>
      </div>
    );
  }

  if (fallbackToEmbed) {
    return (
      <object
        data={`${blobUrl}#toolbar=1&navpanes=0`}
        type="application/pdf"
        className="w-full h-full rounded-b-card"
      >
        <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-primary m-0">
            PDF preview could not be displayed
          </p>
          <p className="text-xs text-muted m-0">
            Your browser may be configured to download PDF files instead of viewing them.
          </p>
        </div>
      </object>
    );
  }

  return (
    <div className="w-full h-full min-h-0 flex flex-col overflow-hidden bg-app">
      <div className="flex items-center justify-between px-4 py-2 bg-surface border-b border-border-default shrink-0 text-xs">
        <span className="text-secondary font-medium">
          {numPages} {numPages === 1 ? 'Page' : 'Pages'}
        </span>

        <div className="flex items-center gap-2">
          <IconButton
            label="Zoom Out"
            size="sm"
            onClick={() => setScale(s => Math.max(0.5, Number((s - 0.2).toFixed(2))))}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
          </IconButton>
          <span className="text-muted text-[11px] w-12 text-center">
            {Math.round(scale * 100)}%
          </span>
          <IconButton
            label="Zoom In"
            size="sm"
            onClick={() => setScale(s => Math.min(2.5, Number((s + 0.2).toFixed(2))))}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
          </IconButton>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setScale(1.0)}
          >
            Reset
          </Button>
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
    <div className="shrink-0 flex flex-col items-center shadow-card border border-border-default rounded-card bg-white overflow-hidden">
      <canvas ref={canvasRef} className="block" />
      <div className="w-full text-center py-1 text-[10px] text-muted bg-subtle border-t border-border-default select-none">
        Page {pageNum}
      </div>
    </div>
  );
}

