import React from 'react';
import ExportControls from './ExportControls';

interface SummaryDisplayProps {
  summary: string;
  onReset: () => void;
}

const SummaryDisplay: React.FC<SummaryDisplayProps> = ({ summary, onReset }) => {
  const generateSummaryTxtContent = () => {
    return `EduQ AI Question Generator - Generated Summary\n\n------------------------------------\n\n${summary}`;
  };

  const generateSummaryPdfDoc = (doc: any) => {
    doc.setFontSize(18);
    doc.text('EduQ AI Question Generator - Generated Summary', 14, 22);

    doc.setFontSize(12);
    const summaryLines = doc.splitTextToSize(summary, 180);
    doc.text(summaryLines, 14, 35);
  };
  
  return (
    <div className="w-full max-w-3xl mx-auto space-y-8 animate-fade-in">
      <div className="glassmorphic p-6 sm:p-8 rounded-lg border-t-4 border-[var(--neon-cyan)]">
        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mb-6 font-futuristic">
          Generated Lesson Summary
        </h2>
        <div className="text-base sm:text-lg leading-relaxed space-y-4 text-[var(--text-primary)]">
          {summary.split('\n').map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-center justify-center gap-4">
        <button
          onClick={onReset}
          className="px-8 py-3 bg-[var(--neon-cyan)] text-[var(--dark-bg-primary)] font-bold rounded-lg shadow-[0_0_15px_rgba(0,242,234,0.5)] hover:bg-transparent hover:text-[var(--neon-cyan)] border-2 border-[var(--neon-cyan)] focus:outline-none focus:ring-4 focus:ring-[var(--neon-cyan)]/50 transition-all duration-300"
        >
          Generate Something New
        </button>
        <div className="w-full max-w-sm border-t border-[var(--neon-cyan)]/30 my-2"></div>
        <p className="text-sm font-semibold text-[var(--text-secondary)]">Export Summary</p>
        <ExportControls 
          generateTxtContent={generateSummaryTxtContent}
          generatePdfDoc={generateSummaryPdfDoc}
          filename="lesson-summary"
          copyContent={() => summary}
          copyLabel="Copy Summary"
        />
      </div>
    </div>
  );
};

export default SummaryDisplay;