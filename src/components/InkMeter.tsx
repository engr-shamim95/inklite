import React from 'react';
import { AlertTriangle, CheckCircle2, Droplets } from 'lucide-react';
import type { InkMetrics } from '../types/editor';
import type { TranslationStrings } from '../i18n/translations';

interface InkMeterProps {
  metrics: InkMetrics | null;
  t: TranslationStrings;
}

export const InkMeter: React.FC<InkMeterProps> = ({ metrics, t }) => {
  if (!metrics) return null;

  const saved = Math.round(metrics.blackSavedPercent);
  const isPositiveSaving = saved > 0;
  const isDarkBgWarning = metrics.bgKPercent > 20 || metrics.bgLuminance < 75;

  return (
    <div className="panel-card ink-meter-card">
      <div className="panel-header-row">
        <span className="panel-title">
          <Droplets size={16} />
          {t.inkMeterTitle}
        </span>
        <span
          className={`saving-badge ${isPositiveSaving ? 'saving-good' : 'saving-neutral'}`}
          data-testid="black-ink-saved-badge"
        >
          {isPositiveSaving ? `-${saved}%` : `${saved}%`} {t.blackInkSaved}
        </span>
      </div>

      <div className="meter-bars">
        <div className="meter-row">
          <div className="meter-label-row">
            <span>{t.originalBlackInk}</span>
            <strong data-testid="orig-k-value">{metrics.originalK.toFixed(1)}%</strong>
          </div>
          <div className="meter-track">
            <div
              className="meter-fill meter-fill-orig"
              style={{ width: `${Math.min(100, metrics.originalK)}%` }}
            />
          </div>
        </div>

        <div className="meter-row">
          <div className="meter-label-row">
            <span>{t.modifiedBlackInk}</span>
            <strong className="text-accent" data-testid="mod-k-value">
              {metrics.modifiedK.toFixed(1)}%
            </strong>
          </div>
          <div className="meter-track">
            <div
              className="meter-fill meter-fill-mod"
              style={{ width: `${Math.min(100, metrics.modifiedK)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="meter-meta-grid">
        <div className="meta-pill">
          <span>{t.bgInkLabel}</span>
          <strong data-testid="bg-k-value">{metrics.bgKPercent.toFixed(1)}% K</strong>
        </div>
        <div className="meta-pill">
          <span>{t.totalInkBeforeAfter}</span>
          <strong>
            {metrics.originalTAC.toFixed(0)}% → {metrics.modifiedTAC.toFixed(0)}%
          </strong>
        </div>
      </div>

      <div className={`ink-status-note ${isDarkBgWarning ? 'note-warn' : 'note-safe'}`}>
        {isDarkBgWarning ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
        <span>{isDarkBgWarning ? t.inkWarningDark : t.inkSafeGood}</span>
      </div>
    </div>
  );
};
