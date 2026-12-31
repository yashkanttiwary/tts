import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, FileText, Upload, Loader2, FileCheck, Image as ImageIcon, FileType, ShieldAlert } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';
import Tesseract from 'tesseract.js';
import { extractTextFromImage, KeyProvider } from '../services/geminiService';
import ModalShell from './ModalShell';

// Local bundled PDF worker for reliable offline & sandbox operation
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface DocumentScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExtract: (text: string, mode: 'replace' | 'append') => void;
  getKeyForRequest: () => KeyProvider;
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
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  const destroyLoadedPdf = useCallback(() => {
    if (pdfDocRef.current) {
      const doc = pdfDocRef.current;
      pdfDocRef.current = null;
      doc.destroy().catch(() => {});
    }
  }, []);

  useEffect(() => {
    return () => {
      destroyLoadedPdf();
    };
  }, [destroyLoadedPdf]);

  const resetModalState = useCallback(() => {
    destroyLoadedPdf();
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
  }, [destroyLoadedPdf]);

  const handleClose = useCallback(() => {
    if (isExtracting) {
      abortControllerRef.current?.abort();
      setIsExtracting(false);
    }
    resetModalState();
    onClose();
  }, [isExtracting, onClose, resetModalState]);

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

    destroyLoadedPdf();
    if (category === 'pdf') {
      try {
        const arrayBuffer = await selected.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({
          data: arrayBuffer,
          disableFontFace: true,
          enableXfa: false,
        }).promise;
        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
        setStartPageInput('1');
        setEndPageInput(String(pdf.numPages));
      } catch {
        destroyLoadedPdf();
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

        let pdf = pdfDocRef.current;
        if (!pdf) {
          const arrayBuffer = await file.arrayBuffer();
          pdf = await pdfjsLib.getDocument({
            data: arrayBuffer,
            disableFontFace: true,
            enableXfa: false,
          }).promise;
          pdfDocRef.current = pdf;
        }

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
            getKeyForRequest(),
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
        return <ImageIcon className="w-7 h-7 text-[var(--studio-accent-text)] shrink-0 mt-0.5" />;
      case 'pdf':
        return <FileCheck className="w-7 h-7 text-[var(--studio-accent-text)] shrink-0 mt-0.5" />;
      case 'docx':
      case 'text':
      default:
        return <FileType className="w-7 h-7 text-[var(--studio-accent-text)] shrink-0 mt-0.5" />;
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={handleClose}
      labelledBy="import-modal-title"
      maxWidthClass="max-w-md"
    >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--studio-rule)] bg-[var(--studio-rail)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--studio-accent-soft)] border border-[var(--studio-accent)]/25 flex items-center justify-center text-[var(--studio-accent-text)]">
              <FileText className="w-5 h-5" />
            </div>
            <h3 id="import-modal-title" className="font-semibold text-[var(--studio-ink)]">
              Import Document
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close import dialog"
            className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] rounded-xl transition-colors text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar bg-[var(--studio-paper)]">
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
              className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors group text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-accent)] ${
                isDragging
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]'
                  : 'border-[var(--studio-btn-border)] bg-[var(--studio-well)]/40 hover:border-[var(--studio-accent)] hover:bg-[var(--studio-accent-soft)]/60'
              }`}
            >
              <div className="w-12 h-12 border border-[var(--studio-accent)]/25 bg-[var(--studio-accent-soft)] rounded-2xl flex items-center justify-center mb-3 transition-transform group-hover:scale-105">
                <Upload className="w-5 h-5 text-[var(--studio-accent-text)]" />
              </div>
              <p className="text-sm font-semibold text-[var(--studio-ink)] mb-1">
                Click or drag a file here
              </p>
              <p className="text-xs text-[var(--studio-ink-muted)]">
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
              <div className="flex items-start gap-3.5 p-4 bg-[var(--studio-well)] rounded-xl border border-[var(--studio-rule)]">
                {getFileIcon()}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm text-[var(--studio-ink)] truncate" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-xs text-[var(--studio-ink-muted)] mt-1 tabular-nums font-mono">
                    {fileCategory === 'pdf'
                      ? `${numPages} ${numPages === 1 ? 'page' : 'pages'}`
                      : `${fileCategory.toUpperCase()} · ${(file.size / 1024).toFixed(1)} KB`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetModalState}
                  disabled={isExtracting}
                  className="text-xs font-semibold text-[var(--studio-ink)] bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] shadow-xs px-3 py-1.5 min-h-[34px] rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                >
                  Change
                </button>
              </div>

              {fileCategory === 'pdf' && numPages > 0 && (
                <div className="bg-[var(--studio-well)] p-4 rounded-xl space-y-3 border border-[var(--studio-rule)]">
                  <p className="text-xs font-semibold text-[var(--studio-ink)]">Page range</p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <label htmlFor="pdf-start-page" className="block text-xs text-[var(--studio-ink-muted)] mb-1">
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
                        className="w-full px-3 py-2 min-h-[40px] bg-[var(--studio-paper)] border border-[var(--studio-btn-border)] rounded-xl text-sm font-mono tabular-nums text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)]"
                      />
                    </div>
                    <div className="flex-1">
                      <label htmlFor="pdf-end-page" className="block text-xs text-[var(--studio-ink-muted)] mb-1">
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
                        className="w-full px-3 py-2 min-h-[40px] bg-[var(--studio-paper)] border border-[var(--studio-btn-border)] rounded-xl text-sm font-mono tabular-nums text-[var(--studio-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--studio-accent)]/35 focus:border-[var(--studio-accent)]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {fileCategory === 'image' && (
                <div className="bg-[var(--studio-well)] p-3.5 rounded-xl space-y-2.5 border border-[var(--studio-rule)] text-xs">
                  <div className="flex items-start gap-2 text-[var(--studio-ink)]">
                    <ShieldAlert className="w-4 h-4 text-[var(--studio-accent-text)] shrink-0 mt-0.5" />
                    <p>
                      {hasKeys && !preferOfflineOcr
                        ? 'Image will be processed by Google Gemini Vision OCR for accurate text extraction.'
                        : `Offline OCR (${getTesseractLang().toUpperCase()}) runs locally on your device without uploading the image.`}
                    </p>
                  </div>
                  {hasKeys && (
                    <label className="flex items-center gap-2 text-[var(--studio-ink-muted)] cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={preferOfflineOcr}
                        onChange={(e) => setPreferOfflineOcr(e.target.checked)}
                        className="rounded border-[var(--studio-btn-border)] accent-[var(--studio-accent)] focus:ring-[var(--studio-accent)]"
                      />
                      <span>Keep image on device (use offline OCR instead)</span>
                    </label>
                  )}
                </div>
              )}

              {fileCategory === 'image' && ocrProgress && (
                <div className="bg-[var(--studio-well)] p-4 rounded-xl space-y-2 border border-[var(--studio-rule)]">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-[var(--studio-ink)]">{ocrProgress.status}</span>
                    {ocrProgress.progress > 0 && (
                      <span className="font-mono font-semibold tabular-nums text-[var(--studio-accent-text)]">
                        {ocrProgress.progress}%
                      </span>
                    )}
                  </div>
                  {ocrProgress.progress > 0 && (
                    <div className="w-full bg-[var(--studio-rule)] rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-[var(--studio-accent)] h-2 rounded-full transition-all duration-300"
                        style={{ width: `${ocrProgress.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              )}

              {hasExistingText && (
                <div className="bg-[var(--studio-brass)]/10 border border-[var(--studio-brass)]/35 rounded-xl p-3.5 space-y-2.5">
                  <p className="text-xs font-semibold text-[var(--studio-brass)]">
                    Your editor already has text. How should we import?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setImportMode('replace')}
                      className={`py-2 px-3 min-h-[38px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        importMode === 'replace'
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] border-[var(--studio-accent)] shadow-xs'
                          : 'bg-[var(--studio-btn)] text-[var(--studio-ink)] border-[var(--studio-btn-border)] hover:bg-[var(--studio-btn-hover)]'
                      }`}
                    >
                      Replace Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode('append')}
                      className={`py-2 px-3 min-h-[38px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        importMode === 'append'
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] border-[var(--studio-accent)] shadow-xs'
                          : 'bg-[var(--studio-btn)] text-[var(--studio-ink)] border-[var(--studio-btn-border)] hover:bg-[var(--studio-btn-hover)]'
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
            <div className="p-3.5 bg-[var(--studio-tally)]/10 text-[var(--studio-tally)] text-xs sm:text-sm rounded-xl border border-[var(--studio-tally)]/35 font-medium">
              {error}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[var(--studio-rule)] bg-[var(--studio-rail)] flex justify-end gap-2.5">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2.5 min-h-[40px] bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] text-sm font-semibold text-[var(--studio-ink)] rounded-xl transition-colors cursor-pointer"
          >
            {isExtracting ? 'Stop & Cancel' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleExtract}
            disabled={!file || isExtracting}
            className="flex items-center gap-2 bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs px-5 py-2.5 min-h-[40px] rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isExtracting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Extracting...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>{hasExistingText && importMode === 'append' ? 'Append Text' : 'Import Text'}</span>
              </>
            )}
          </button>
        </div>
    </ModalShell>
  );
}
