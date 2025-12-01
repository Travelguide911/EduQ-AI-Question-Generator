import React, { useState } from 'react';

declare const jspdf: any;

interface ExportControlsProps {
  generateTxtContent: () => string;
  generatePdfDoc: (doc: any) => void;
  filename: string;
  copyContent?: () => string;
  copyLabel?: string;
}

const ExportControls: React.FC<ExportControlsProps> = ({ generateTxtContent, generatePdfDoc, filename, copyContent, copyLabel }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleExportTxt = () => {
    const content = generateTxtContent();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    if (typeof jspdf === 'undefined') {
      console.error("jsPDF library not loaded.");
      alert("Could not export to PDF. The required library did not load.");
      return;
    }
    const { jsPDF } = jspdf;
    const doc = new jsPDF();
    generatePdfDoc(doc);
    doc.save(`${filename}.pdf`);
  };

  const handleCopy = async () => {
    if (!copyContent) return;
    try {
      await navigator.clipboard.writeText(copyContent());
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000); // Reset after 2 seconds
    } catch (err) {
      console.error('Failed to copy text: ', err);
      alert('Failed to copy text to clipboard.');
    }
  };

  return (
    <div className="flex flex-col sm:flex-row gap-3">
       {copyContent && (
        <button
          onClick={handleCopy}
          disabled={isCopied}
          className="flex items-center justify-center w-full sm:w-auto px-4 py-2 bg-transparent text-[var(--neon-cyan)]/80 rounded-md border border-[var(--neon-cyan)]/50 hover:bg-[var(--neon-cyan)]/10 hover:text-[var(--neon-cyan)] transition-colors duration-200 text-sm font-medium disabled:opacity-50"
          aria-label={copyLabel || 'Copy to clipboard'}
        >
          {isCopied ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              {copyLabel || 'Copy'}
            </>
          )}
        </button>
      )}
      <button
        onClick={handleExportTxt}
        className="flex items-center justify-center w-full sm:w-auto px-4 py-2 bg-transparent text-[var(--neon-cyan)]/80 rounded-md border border-[var(--neon-cyan)]/50 hover:bg-[var(--neon-cyan)]/10 hover:text-[var(--neon-cyan)] transition-colors duration-200 text-sm font-medium"
        aria-label="Export as Text"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        Export as .txt
      </button>
      <button
        onClick={handleExportPdf}
        className="flex items-center justify-center w-full sm:w-auto px-4 py-2 bg-transparent text-[var(--neon-cyan)]/80 rounded-md border border-[var(--neon-cyan)]/50 hover:bg-[var(--neon-cyan)]/10 hover:text-[var(--neon-cyan)] transition-colors duration-200 text-sm font-medium"
        aria-label="Export as PDF"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        Export as .pdf
      </button>
    </div>
  );
};

export default ExportControls;