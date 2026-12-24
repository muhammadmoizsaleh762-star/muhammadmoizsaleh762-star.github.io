import { useState } from 'react';
import { Check, Download, FileText, Loader2 } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import { downloadCvFile, type DownloadStatus } from '../utils/downloadCv';

interface DownloadCvButtonProps {
  label?: string;
  className?: string;
  onError?: () => void;
}

export function DownloadCvButton({
  label = 'Download CV',
  className = '',
  onError,
}: DownloadCvButtonProps) {
  const [status, setStatus] = useState<DownloadStatus>('idle');

  const handleClick = async () => {
    if (status === 'downloading') return;
    setStatus('downloading');
    try {
      await downloadCvFile(PROFILE.cvUrl, 'Muhammad_Moiz_CV.pdf');
      setStatus('success');
      window.setTimeout(() => setStatus('idle'), 2600);
    } catch {
      setStatus('error');
      onError?.();
      window.setTimeout(() => setStatus('idle'), 3200);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={status === 'downloading'}
      className={className}
    >
      {status === 'downloading' ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : status === 'success' ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : status === 'error' ? (
        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>
        {status === 'downloading'
          ? 'Preparing...'
          : status === 'success'
            ? 'Downloaded'
            : status === 'error'
              ? 'Preview CV'
              : label}
      </span>
    </button>
  );
}
