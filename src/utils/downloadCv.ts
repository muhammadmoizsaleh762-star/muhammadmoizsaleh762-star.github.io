export type DownloadStatus = 'idle' | 'downloading' | 'success' | 'error';

export async function downloadCvFile(url: string, filename = 'Muhammad_Moiz_CV.pdf'): Promise<boolean> {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Could not load CV file (${response.status})`);
  }

  const buffer = await response.arrayBuffer();
  const blob = new Blob([buffer], { type: 'application/pdf' });
  const objectUrl = URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1500);
  }
}
