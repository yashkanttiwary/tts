import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, FileText, Upload, Loader2, FileCheck, Image as ImageIcon, FileType, ShieldAlert } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';
import Tesseract from 'tesseract.js';
import { extractTextFromImage } from '../services/geminiService';

// Local bundled PDF worker for reliable offline & sandbox operation
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface DocumentScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExtract: (text: string, mode: 'replace' | 'append') => void;
  getKeyForRequest: () => string | null;
  hasKeys: boolean;
  selectedLanguage: string;
  hasExistingText: boolean;
  intelligenceModel?: string;
}

type FileTypeCategory = 'pdf' | 'docx' | 'text' | 'image' | 'unknown';

export default function DocumentScannerModal({
  isOpen,
  onClose,
  onExtract,
  getKeyForRequest,
  hasKeys,
  selectedLanguage,
  hasExistingText,
  intelligenceModel,
}: DocumentScannerModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [fileCategory, setFileCategory] = useState<FileTypeCategory>('unknown');

  // PDF specific state
  const [numPages, setNumPages] = useState<number>(0);
  const [startPageInput, setStartPageInput] = useState<string>('1');
  const [endPageInput, setEndPageInput] = useState<string>('1');

  // OCR specific state
  const [ocrProgress, setOcrProgress] = useState<{ status: string; progress: number } | null>(null);
  const [preferOfflineOcr, setPreferOfflineOcr] = useState<boolean>(false);

  // Import mode when editor already contains user text
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');

  const [isExtracting, setIsExtracting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const resetModalState = useCallback(() => {
    setFile(null);
    setFileCategory('unknown');
    setNumPages(0);
    setStartPageInput('1');
    setEndPageInput('1');
    setOcrProgress(null);
    setError('');
    setIsDragging(false);
    setImportMode('replace');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleClose = useCallback(() => {
    if (isExtracting) {
      abortControllerRef.current?.abort();
      setIsExtracting(false);
    }
    resetModalState();
    onClose();
  }, [isExtracting, onClose, resetModalState]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const getFileTypeCategory = (selectedFile: File): FileTypeCategory => {
    const lowerName = selectedFile.name.toLowerCase();
    if (selectedFile.type === 'application/pdf' || lowerName.endsWith('.pdf')) return 'pdf';
    if (
      selectedFile.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      lowerName.endsWith('.docx')
    ) {
      return 'docx';
    }
    if (selectedFile.type.startsWith('text/') || lowerName.endsWith('.md') || lowerName.endsWith('.txt')) {
      return 'text';
    }
    if (selectedFile.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(lowerName)) {
      return 'image';
    }
    return 'unknown';
  };

  const processSelectedFile = async (selected: File) => {
    const category = getFileTypeCategory(selected);
    if (category === 'unknown') {
      setError('Unsupported file format. Please upload PDF, DOCX, TXT, MD, or an Image.');
      return;
    }

    setFile(selected);
    setFileCategory(category);
    setError('');
    setOcrProgress(null);

    if (category === 'pdf') {
      try {
        const arrayBuffer = await selected.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({
          data: arrayBuffer,
          disableFontFace: true,
          enableXfa: false,
        }).promise;
        setNumPages(pdf.numPages);
        setStartPageInput('1');
        setEndPageInput(String(pdf.numPages));
      } catch {
        setError('Failed to load PDF. It might be corrupted or password-protected.');
        setFile(null);
        setFileCategory('unknown');
        setNumPages(0);
      }
    } else {
      setNumPages(0);
      setStartPageInput('1');
      setEndPageInput('1');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      await processSelectedFile(selected);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      await processSelectedFile(dropped);
    }
  };

  const getTesseractLang = () => {
    if (selectedLanguage === 'hi') return 'hin';
    if (selectedLanguage === 'hinglish') return 'eng+hin';
    return 'eng';
  };

  const handleExtract = async () => {
    if (!file) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsExtracting(true);
    setError('');
    setOcrProgress(null);

    try {
      let fullText = '';

      if (fileCategory === 'pdf') {
        const parsedStart = parseInt(startPageInput, 10);
        const parsedEnd = parseInt(endPageInput, 10);

        if (
          isNaN(parsedStart) ||
          isNaN(parsedEnd) ||
          parsedStart < 1 ||
          parsedEnd > numPages ||
          parsedStart > parsedEnd
        ) {
          throw new Error(`Invalid page range. Enter pages between 1 and ${numPages}.`);
        }

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({
          data: arrayBuffer,
          disableFontFace: true,
          enableXfa: false,
        }).promise;

        for (let i = parsedStart; i <= parsedEnd; i++) {
          if (controller.signal.aborted) throw new Error('Extraction cancelled.');
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const strings = content.items.map((item: any) => item.str);
          const pageText = strings.join(' ').trim();
          if (pageText) {
            fullText += pageText + '\n\n';
          }
        }

        if (!fullText.trim()) {
          throw new Error(
            'No selectable text found in these PDF pages. This looks like a scanned image PDF — please save or screenshot pages as images and import them using Image OCR.'
          );
        }
      } else if (fileCategory === 'docx') {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        fullText = result.value;
      } else if (fileCategory === 'text') {
        fullText = await file.text();
      } else if (fileCategory === 'image') {
        const useCloudVision = hasKeys && !preferOfflineOcr;
        if (useCloudVision) {
          setOcrProgress({
            status: `Reading image with Google Vision (${intelligenceModel || 'gemini-3.5-flash-lite'})...`,
            progress: 100,
          });
          fullText = await extractTextFromImage(
            file,
            () => getKeyForRequest() || '',
            controller.signal,
            intelligenceModel
          );
        } else {
          const ocrLang = getTesseractLang();
          try {
            const result = await Tesseract.recognize(file, ocrLang, {
              logger: (m) => {
                if (m.status === 'recognizing text') {
                  setOcrProgress({
                    status: `Scanning locally (${ocrLang.toUpperCase()})...`,
                    progress: Math.round(m.progress * 100),
                  });
                } else {
                  setOcrProgress({ status: m.status, progress: 0 });
                }
              },
            });
            fullText = result.data.text;
          } catch {
            throw new Error(
              `Offline OCR (${ocrLang}) could not load language data. Check your internet connection or connect a Gemini API key for Vision OCR.`
            );
          }
        }
      }

      if (!fullText.trim()) {
        throw new Error('No extractable text found in this document.');
      }

      onExtract(fullText.trim(), hasExistingText ? importMode : 'replace');
      resetModalState();
      onClose();
    } catch (err: any) {
      if (err?.message !== 'Extraction cancelled.' && err?.message !== 'Generation cancelled.') {
        setError(err?.message || 'Error extracting text from document.');
      }
    } finally {
      setIsExtracting(false);
      setOcrProgress(null);
      abortControllerRef.current = null;
    }
  };

  const clampPageInput = (which: 'start' | 'end') => {
    const startVal = Math.max(1, Math.min(numPages || 1, parseInt(startPageInput, 10) || 1));
    const endVal = Math.max(1, Math.min(numPages || 1, parseInt(endPageInput, 10) || numPages || 1));
    if (which === 'start') {
      setStartPageInput(String(Math.min(startVal, endVal)));
    } else {
      setEndPageInput(String(Math.max(endVal, startVal)));
    }
  };

  const getFileIcon = () => {
    switch (fileCategory) {
      case 'image':
        return <ImageIcon className="w-7 h-7 text-blue-700 dark:text-cyan-400 shrink-0 mt-0.5" />;
      case 'pdf':
        return <FileCheck className="w-7 h-7 text-blue-700 dark:text-cyan-400 shrink-0 mt-0.5" />;
      case 'docx':
      case 'text':
      default:
        return <FileType className="w-7 h-7 text-blue-700 dark:text-cyan-400 shrink-0 mt-0.5" />;
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div
        className="bg-white dark:bg-[#0D121C] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#090D16]">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-blue-700 dark:text-cyan-400" />
            <h3 id="import-modal-title" className="font-semibold text-slate-900 dark:text-white">
              Import Document
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close import dialog"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-500 dark:text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {!file ? (
            <div
              role="button"
              tabIndex={0}
              aria-label="Upload or drop a document or image"
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all group text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-cyan-400 ${
                isDragging
                  ? 'border-blue-600 dark:border-cyan-400 bg-blue-50/70 dark:bg-cyan-950/20'
                  : 'border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-cyan-400 hover:bg-blue-50/40 dark:hover:bg-cyan-950/10'
              }`}
            >
              <div className="w-12 h-12 bg-blue-100 dark:bg-cyan-950/50 rounded-full flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Upload className="w-6 h-6 text-blue-700 dark:text-cyan-400" />
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                Click or drag a file here
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                PDF, DOCX, TXT, MD, or Images (OCR)
              </p>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.docx,text/plain,.md,.txt,image/*"
                className="hidden"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-3.5 p-4 bg-blue-50/70 dark:bg-cyan-950/25 rounded-xl border border-blue-200/80 dark:border-cyan-900/50">
                {getFileIcon()}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
                    {fileCategory === 'pdf'
                      ? `${numPages} ${numPages === 1 ? 'page' : 'pages'}`
                      : `${fileCategory.toUpperCase()} · ${(file.size / 1024).toFixed(1)} KB`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetModalState}
                  disabled={isExtracting}
                  className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 px-2.5 py-1.5 min-h-[36px] rounded transition-colors disabled:opacity-40"
                >
                  Change
                </button>
              </div>

              {fileCategory === 'pdf' && numPages > 0 && (
                <div className="bg-slate-50 dark:bg-[#070A11] p-4 rounded-xl space-y-3 border border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Page range</p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <label htmlFor="pdf-start-page" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        From page
                      </label>
                      <input
                        id="pdf-start-page"
                        type="number"
                        min={1}
                        max={numPages}
                        value={startPageInput}
                        onChange={(e) => setStartPageInput(e.target.value)}
                        onBlur={() => clampPageInput('start')}
                        className="w-full px-3 py-2 min-h-[40px] bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-lg text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-cyan-400"
                      />
                    </div>
                    <div className="flex-1">
                      <label htmlFor="pdf-end-page" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        To page
                      </label>
                      <input
                        id="pdf-end-page"
                        type="number"
                        min={1}
                        max={numPages}
                        value={endPageInput}
                        onChange={(e) => setEndPageInput(e.target.value)}
                        onBlur={() => clampPageInput('end')}
                        className="w-full px-3 py-2 min-h-[40px] bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-lg text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-cyan-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {fileCategory === 'image' && (
                <div className="bg-slate-50 dark:bg-[#070A11] p-3.5 rounded-xl space-y-2.5 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                    <ShieldAlert className="w-4 h-4 text-blue-700 dark:text-cyan-400 shrink-0 mt-0.5" />
                    <p>
                      {hasKeys && !preferOfflineOcr
                        ? 'Image will be processed by Google Gemini Vision OCR for accurate text extraction.'
                        : `Offline OCR (${getTesseractLang().toUpperCase()}) runs locally on your device without uploading the image.`}
                    </p>
                  </div>
                  {hasKeys && (
                    <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={preferOfflineOcr}
                        onChange={(e) => setPreferOfflineOcr(e.target.checked)}
                        className="rounded border-slate-300 text-blue-700 dark:text-cyan-500 focus:ring-blue-600 dark:focus:ring-cyan-400"
                      />
                      <span>Keep image on device (use offline OCR instead)</span>
                    </label>
                  )}
                </div>
              )}

              {fileCategory === 'image' && ocrProgress && (
                <div className="bg-slate-50 dark:bg-[#070A11] p-4 rounded-xl space-y-2 border border-slate-200 dark:border-slate-800">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{ocrProgress.status}</span>
                    {ocrProgress.progress > 0 && (
                      <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-cyan-400">
                        {ocrProgress.progress}%
                      </span>
                    )}
                  </div>
                  {ocrProgress.progress > 0 && (
                    <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-blue-700 dark:bg-cyan-400 h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${ocrProgress.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              )}

              {hasExistingText && (
                <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 rounded-xl p-3 space-y-2">
                  <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
                    Your editor already has text. How should we import?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setImportMode('replace')}
                      className={`py-2 px-3 min-h-[40px] rounded-lg text-xs font-semibold border transition-colors ${
                        importMode === 'replace'
                          ? 'bg-blue-700 dark:bg-cyan-500 text-white dark:text-slate-950 border-blue-700 dark:border-cyan-500'
                          : 'bg-white dark:bg-[#0D121C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      Replace Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode('append')}
                      className={`py-2 px-3 min-h-[40px] rounded-lg text-xs font-semibold border transition-colors ${
                        importMode === 'append'
                          ? 'bg-blue-700 dark:bg-cyan-500 text-white dark:text-slate-950 border-blue-700 dark:border-cyan-500'
                          : 'bg-white dark:bg-[#0D121C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      Append to End
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs sm:text-sm rounded-lg border border-red-200 dark:border-red-900/50">
              {error}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#090D16] flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2.5 min-h-[40px] text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            {isExtracting ? 'Stop & Cancel' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleExtract}
            disabled={!file || isExtracting}
            className="flex items-center gap-2 bg-blue-700 hover:bg-blue-600 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 px-5 py-2.5 min-h-[40px] rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 shadow-sm"
          >
            {isExtracting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Extracting...</span>
              </>
            ) : (
              <span>{hasExistingText && importMode === 'append' ? 'Append Text' : 'Import Text'}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
