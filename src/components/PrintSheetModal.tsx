import React, { useState } from 'react';
import { Printer, X, Info } from 'lucide-react';
import type { PaperSize, PassportFormat, PrintLayoutMode } from '../types/editor';
import type { TranslationStrings } from '../i18n/translations';

interface PrintSheetModalProps {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  bgKPercent: number;
  t: TranslationStrings;
  onClose: () => void;
}

const PAPER_DIMENSIONS_MM: Record<PaperSize, { w: number; h: number; label: string }> = {
  a4: { w: 210, h: 297, label: 'A4 (210 × 297 mm)' },
  letter: { w: 215.9, h: 279.4, label: 'Letter (8.5 × 11 in)' },
  '4x6': { w: 101.6, h: 152.4, label: '4×6 Photo (102 × 152 mm)' },
};

const PASSPORT_DIMENSIONS_MM: Record<PassportFormat, { w: number; h: number; label: string }> = {
  '35x45': { w: 35, h: 45, label: '35 × 45 mm (Standard)' },
  '2x2in': { w: 50.8, h: 50.8, label: '2 × 2 in (51 × 51 mm)' },
};

export const PrintSheetModal: React.FC<PrintSheetModalProps> = ({
  imageUrl,
  imageWidth,
  imageHeight,
  bgKPercent,
  t,
  onClose,
}) => {
  const [paperSize, setPaperSize] = useState<PaperSize>('a4');
  const [layoutMode, setLayoutMode] = useState<PrintLayoutMode>('single');
  const [passportFormat, setPassportFormat] = useState<PassportFormat>('35x45');
  const [copies, setCopies] = useState(6);
  const [photoScale, setPhotoScale] = useState(75);
  const [showGuides, setShowGuides] = useState(true);

  const paper = PAPER_DIMENSIONS_MM[paperSize];
  const passport = PASSPORT_DIMENSIONS_MM[passportFormat];
  const MM_TO_PX = 96 / 25.4;
  const paperPxW = paper.w * MM_TO_PX;
  const paperPxH = paper.h * MM_TO_PX;
  const previewScale = Math.min(360 / paperPxW, 470 / paperPxH);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop print-modal-root" role="dialog" aria-modal="true">
      <div className="modal-card modal-wide">
        <div className="modal-header modal-chrome">
          <h2>
            <Printer size={18} />
            {t.printModalTitle}
          </h2>
          <button type="button" className="icon-pill-btn" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </div>

        <div className="print-modal-body">
          <div className="print-controls modal-chrome">
            <div className="control-group">
              <label>{t.paperSizeLabel}</label>
              <div className="segmented-col">
                {(Object.keys(PAPER_DIMENSIONS_MM) as PaperSize[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`seg-btn ${paperSize === key ? 'active' : ''}`}
                    onClick={() => setPaperSize(key)}
                  >
                    {PAPER_DIMENSIONS_MM[key].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <label>{t.layoutModeLabel}</label>
              <div className="segmented-row">
                <button
                  type="button"
                  className={`seg-btn ${layoutMode === 'single' ? 'active' : ''}`}
                  onClick={() => setLayoutMode('single')}
                >
                  {t.layoutSingle}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${layoutMode === 'passport' ? 'active' : ''}`}
                  onClick={() => setLayoutMode('passport')}
                >
                  {t.layoutPassport}
                </button>
              </div>
            </div>

            {layoutMode === 'single' ? (
              <div className="control-group">
                <div className="slider-label-row">
                  <label>{t.photoScaleLabel}</label>
                  <span>{photoScale}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={96}
                  value={photoScale}
                  onChange={(e) => setPhotoScale(Number(e.target.value))}
                />
              </div>
            ) : (
              <>
                <div className="control-group">
                  <label>{t.passportSizeLabel}</label>
                  <div className="segmented-col">
                    {(Object.keys(PASSPORT_DIMENSIONS_MM) as PassportFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        className={`seg-btn ${passportFormat === fmt ? 'active' : ''}`}
                        onClick={() => setPassportFormat(fmt)}
                      >
                        {PASSPORT_DIMENSIONS_MM[fmt].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="control-group">
                  <div className="slider-label-row">
                    <label>{t.copiesLabel}</label>
                    <span>{copies}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={12}
                    value={copies}
                    onChange={(e) => setCopies(Number(e.target.value))}
                  />
                </div>

                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={showGuides}
                    onChange={(e) => setShowGuides(e.target.checked)}
                  />
                  <span>{t.showCutGuides}</span>
                </label>
              </>
            )}

            <div className="print-tip-box">
              <Info size={15} />
              <div>
                <div>{t.printSheetHint}</div>
                <div className="tip-sub">
                  {t.bgInkLabel} <strong>{bgKPercent.toFixed(1)}% K</strong>
                </div>
              </div>
            </div>

            <div className="print-actions">
              <button type="button" className="btn-primary btn-full" onClick={handlePrint}>
                <Printer size={16} />
                {t.printNow}
              </button>
              <button type="button" className="btn-secondary btn-full" onClick={onClose}>
                {t.close}
              </button>
            </div>
          </div>

          <div className="print-preview-stage">
            <div
              className="print-preview-scaler"
              style={{
                width: `${Math.round(paperPxW * previewScale)}px`,
                height: `${Math.round(paperPxH * previewScale)}px`,
              }}
            >
              <div
                className="print-sheet"
                style={{
                  width: `${paper.w}mm`,
                  height: `${paper.h}mm`,
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                }}
              >
                {layoutMode === 'single' ? (
                  <div className="print-single-container">
                    <img
                      src={imageUrl}
                      alt="Print Preview"
                      style={{
                        maxWidth: `${photoScale}%`,
                        maxHeight: `${photoScale}%`,
                        aspectRatio: `${imageWidth} / ${imageHeight}`,
                      }}
                    />
                  </div>
                ) : (
                  <div className="print-passport-grid">
                    {Array.from({ length: copies }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`passport-tile ${showGuides ? 'with-guides' : ''}`}
                        style={{
                          width: `${passport.w}mm`,
                          height: `${passport.h}mm`,
                        }}
                      >
                        <img src={imageUrl} alt={`Copy ${idx + 1}`} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
