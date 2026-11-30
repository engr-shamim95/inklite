import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';

interface DownloadModalProps {
  modCanvas: HTMLCanvasElement;
  fileNameBase: string;
  t: TranslationStrings;
  onClose: () => void;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({
  modCanvas,
  fileNameBase,
  t,
  onClose,
}) => {
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [quality, setQuality] = useState(92);

  const handleDownload = () => {
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const dataUrl =
      format === 'png'
        ? modCanvas.toDataURL(mime)
        : modCanvas.toDataURL(mime, quality / 100);

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${fileNameBase}-ink-saver.${format === 'png' ? 'png' : 'jpg'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-narrow">
        <div className="modal-header">
          <h2>
            <Download size={18} />
            {t.downloadModalTitle}
          </h2>
          <button type="button" className="icon-pill-btn" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body-stack">
          <div className="control-group">
            <label>{t.formatLabel}</label>
            <div className="segmented-row">
              <button
                type="button"
                className={`seg-btn ${format === 'png' ? 'active' : ''}`}
                onClick={() => setFormat('png')}
              >
                PNG (Lossless)
              </button>
              <button
                type="button"
                className={`seg-btn ${format === 'jpeg' ? 'active' : ''}`}
                onClick={() => setFormat('jpeg')}
              >
                JPG (Smaller File)
              </button>
            </div>
          </div>

          {format === 'jpeg' && (
            <div className="control-group">
              <div className="slider-label-row">
                <label>{t.qualityLabel}</label>
                <span>{quality}%</span>
              </div>
              <input
                type="range"
                min={60}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
              />
            </div>
          )}

          <div className="modal-footer-row">
            <button type="button" className="btn-secondary" onClick={onClose}>
              {t.close}
            </button>
            <button type="button" className="btn-primary" onClick={handleDownload}>
              <Download size={16} />
              {t.downloadNow}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
