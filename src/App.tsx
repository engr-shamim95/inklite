import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Wand2,
  Sparkles,
  Brush,
  Eraser,
  Hand,
  Undo2,
  Redo2,
  RotateCcw,
  Upload,
  Download,
  Printer,
  Columns2,
  Languages,
  ImagePlus,
  Loader2,
  Hash,
} from 'lucide-react';
import type {
  InkMetrics,
  InkSaverOptions,
  Language,
  ToolMode,
} from './types/editor';
import { TRANSLATIONS } from './i18n/translations';
import {
  BACKGROUND_PRESETS,
  computeInkMetrics,
  lightnessToGrayHex,
} from './utils/inkMath';
import { formatIdNumber, isCompleteIdNumber } from './utils/idFormat';
import {
  autoRemoveCornerBackdrop,
  cloneMask,
  createFullMask,
  magicWandFloodFill,
  paintBrushStroke,
} from './utils/maskUtils';
import { runAiBackgroundRemoval } from './utils/aiSegmentation';
import { compositeImage, sampleCanvasImageData } from './utils/compositor';
import { SAMPLE_IMAGES } from './utils/sampleImages';
import { InkMeter } from './components/InkMeter';
import { EditorCanvas } from './components/EditorCanvas';
import { PrintSheetModal } from './components/PrintSheetModal';
import { DownloadModal } from './components/DownloadModal';

const MAX_WORKING_EDGE = 1600;
const MAX_HISTORY = 25;

const DEFAULT_OPTIONS: InkSaverOptions = {
  backgroundColor: '#EBEBEB',
  featherRadius: 1,
  blackLift: 0,
  gamma: 1,
  ecoGrayscale: false,
  idStamp: {
    enabled: true,
    value: '',
    fontSizePercent: 4.2,
    textColor: '#374151',
    showBackdropStrip: true,
  },
};

export function App() {
  const [lang, setLang] = useState<Language>('bn');
  const t = TRANSLATIONS[lang];

  const [hasImage, setHasImage] = useState(false);
  const [dims, setDims] = useState({ width: 0, height: 0 });
  const [fileNameBase, setFileNameBase] = useState('photo');

  const [toolMode, setToolMode] = useState<ToolMode>('wand-erase');
  const [wandTolerance, setWandTolerance] = useState(14);
  const [brushSize, setBrushSize] = useState(32);
  const [splitCompare, setSplitCompare] = useState(false);
  const [options, setOptions] = useState<InkSaverOptions>(DEFAULT_OPTIONS);
  const [grayLightness, setGrayLightness] = useState(92);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiError, setAiError] = useState<string | null>(null);
  const [autoRemoveOnSelect, setAutoRemoveOnSelect] = useState(true);

  const [metrics, setMetrics] = useState<InkMetrics | null>(null);
  const [renderVersion, setRenderVersion] = useState(0);
  const [historyMeta, setHistoryMeta] = useState({ undoCount: 0, redoCount: 0 });

  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [printDataUrl, setPrintDataUrl] = useState('');
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const origImageDataRef = useRef<ImageData | null>(null);
  const origSampleRef = useRef<ImageData | null>(null);
  const maskRef = useRef<Uint8ClampedArray | null>(null);
  const undoStackRef = useRef<Uint8ClampedArray[]>([]);
  const redoStackRef = useRef<Uint8ClampedArray[]>([]);
  const strokeBeforeRef = useRef<Uint8ClampedArray | null>(null);
  const loadSeqRef = useRef(0);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const syncHistoryMeta = () => {
    setHistoryMeta({
      undoCount: undoStackRef.current.length,
      redoCount: redoStackRef.current.length,
    });
  };

  const pushMaskHistory = (prevMask: Uint8ClampedArray) => {
    undoStackRef.current.push(cloneMask(prevMask));
    if (undoStackRef.current.length > MAX_HISTORY) {
      undoStackRef.current.shift();
    }
    redoStackRef.current = [];
    syncHistoryMeta();
  };

  const renderComposite = useCallback(
    (opts: InkSaverOptions = options) => {
      const origData = origImageDataRef.current;
      const mask = maskRef.current;
      const modCanvas = modCanvasRef.current;
      const origSample = origSampleRef.current;
      if (!origData || !mask || !modCanvas || !origSample) return;

      compositeImage(origData, mask, opts, modCanvas);
      const modSample = sampleCanvasImageData(modCanvas);
      setMetrics(computeInkMetrics(origSample, modSample, opts.backgroundColor));
      setRenderVersion((v) => v + 1);
    },
    [options]
  );

  useEffect(() => {
    if (hasImage) {
      renderComposite(options);
    }
  }, [hasImage, options, renderComposite]);

  const triggerAiCutout = async (
    origCanvas: HTMLCanvasElement,
    baseMask: Uint8ClampedArray,
    seqId: number
  ) => {
    setAiLoading(true);
    setAiProgress(5);
    setAiError(null);
    try {
      const nextMask = await runAiBackgroundRemoval(origCanvas, (ev) => {
        if (loadSeqRef.current === seqId) {
          setAiProgress(ev.progress);
        }
      });
      if (loadSeqRef.current !== seqId) return;
      pushMaskHistory(baseMask);
      maskRef.current = nextMask;
      renderComposite(optionsRef.current);
    } catch (err) {
      if (loadSeqRef.current !== seqId) return;
      console.warn('AI background removal unavailable, attempting smart edge fallback:', err);
      const origData = origImageDataRef.current;
      if (origData) {
        const nextMask = cloneMask(baseMask);
        const cleared = autoRemoveCornerBackdrop(
          origData,
          nextMask,
          origCanvas.width,
          origCanvas.height,
          15
        );
        if (cleared > 0) {
          pushMaskHistory(baseMask);
          maskRef.current = nextMask;
          renderComposite(optionsRef.current);
          return;
        }
      }
      setAiError(t.aiErrorFallback);
    } finally {
      if (loadSeqRef.current === seqId) {
        setAiLoading(false);
      }
    }
  };

  const loadSourceCanvas = (source: HTMLCanvasElement, nameBase: string) => {
    const seqId = ++loadSeqRef.current;

    let targetW = source.width;
    let targetH = source.height;
    const maxEdge = Math.max(targetW, targetH);
    if (maxEdge > MAX_WORKING_EDGE) {
      const scale = MAX_WORKING_EDGE / maxEdge;
      targetW = Math.round(targetW * scale);
      targetH = Math.round(targetH * scale);
    }

    const origCanvas = document.createElement('canvas');
    origCanvas.width = targetW;
    origCanvas.height = targetH;
    const oCtx = origCanvas.getContext('2d')!;
    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = 'high';
    oCtx.drawImage(source, 0, 0, targetW, targetH);

    const modCanvas = document.createElement('canvas');
    modCanvas.width = targetW;
    modCanvas.height = targetH;

    const initialMask = createFullMask(targetW, targetH);

    origCanvasRef.current = origCanvas;
    modCanvasRef.current = modCanvas;
    origImageDataRef.current = oCtx.getImageData(0, 0, targetW, targetH);
    origSampleRef.current = sampleCanvasImageData(origCanvas);
    maskRef.current = initialMask;

    undoStackRef.current = [];
    redoStackRef.current = [];
    syncHistoryMeta();
    setAiError(null);
    setFileNameBase(nameBase);
    setDims({ width: targetW, height: targetH });
    setHasImage(true);
    setSplitCompare(false);

    if (autoRemoveOnSelect) {
      void triggerAiCutout(origCanvas, initialMask, seqId);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d')!.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      const base = file.name.replace(/\.[^.]+$/, '') || 'photo';
      loadSourceCanvas(c, base);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_IMAGES.find((s) => s.id === sampleId);
    if (!sample) return;
    const canvas = sample.generate();
    loadSourceCanvas(canvas, sample.id);
  };

  const handleAiRemove = async () => {
    const origCanvas = origCanvasRef.current;
    const curMask = maskRef.current;
    if (!origCanvas || !curMask || aiLoading) return;
    await triggerAiCutout(origCanvas, curMask, loadSeqRef.current);
  };

  const handleUndo = () => {
    if (undoStackRef.current.length === 0 || !maskRef.current) return;
    redoStackRef.current.push(cloneMask(maskRef.current));
    const prev = undoStackRef.current.pop()!;
    maskRef.current = prev;
    syncHistoryMeta();
    renderComposite(options);
  };

  const handleRedo = () => {
    if (redoStackRef.current.length === 0 || !maskRef.current) return;
    undoStackRef.current.push(cloneMask(maskRef.current));
    const next = redoStackRef.current.pop()!;
    maskRef.current = next;
    syncHistoryMeta();
    renderComposite(options);
  };

  const handleResetMask = () => {
    if (!maskRef.current || dims.width === 0) return;
    pushMaskHistory(maskRef.current);
    maskRef.current = createFullMask(dims.width, dims.height);
    renderComposite(options);
  };

  const handleWandClick = (x: number, y: number) => {
    const origData = origImageDataRef.current;
    const mask = maskRef.current;
    if (!origData || !mask) return;

    const snapshot = cloneMask(mask);
    const mode = toolMode === 'wand-restore' ? 'restore' : 'erase';
    const changed = magicWandFloodFill(
      origData,
      mask,
      dims.width,
      dims.height,
      x,
      y,
      wandTolerance,
      mode
    );
    if (changed > 0) {
      pushMaskHistory(snapshot);
      renderComposite(options);
    }
  };

  const handleBrushStart = () => {
    if (!maskRef.current) return;
    strokeBeforeRef.current = cloneMask(maskRef.current);
  };

  const handleBrushStroke = (x0: number, y0: number, x1: number, y1: number) => {
    const mask = maskRef.current;
    if (!mask) return;
    const mode = toolMode === 'brush-restore' ? 'restore' : 'erase';
    paintBrushStroke(
      mask,
      dims.width,
      dims.height,
      x0,
      y0,
      x1,
      y1,
      brushSize / 2,
      0.7,
      mode
    );
    renderComposite(options);
  };

  const handleBrushEnd = () => {
    if (strokeBeforeRef.current) {
      pushMaskHistory(strokeBeforeRef.current);
      strokeBeforeRef.current = null;
    }
  };

  const openPrintSheet = () => {
    const modCanvas = modCanvasRef.current;
    if (!modCanvas) return;
    setPrintDataUrl(modCanvas.toDataURL('image/png'));
    setShowPrintModal(true);
  };

  const handleSelectBgHex = (hex: string) => {
    setOptions((prev) => ({ ...prev, backgroundColor: hex }));
  };

  const handleLightnessChange = (val: number) => {
    setGrayLightness(val);
    setOptions((prev) => ({ ...prev, backgroundColor: lightnessToGrayHex(val) }));
  };

  return (
    <div id="app-shell" className="app-shell">
      <header className="top-bar">
        <div className="brand-block">
          <div className="brand-logo">IL</div>
          <div>
            <div className="brand-title">{t.appName}</div>
            <div className="brand-sub">{t.appTagline}</div>
          </div>
        </div>

        <div className="top-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            {t.uploadPhoto}
          </button>

          {hasImage && (
            <>
              <div className="divider-v" />
              <button
                type="button"
                className="icon-btn"
                onClick={handleUndo}
                disabled={historyMeta.undoCount === 0}
                title={t.undo}
              >
                <Undo2 size={16} />
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={handleRedo}
                disabled={historyMeta.redoCount === 0}
                title={t.redo}
              >
                <Redo2 size={16} />
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleResetMask}
                title={t.resetMask}
              >
                <RotateCcw size={14} />
                {t.resetMask}
              </button>
              <button
                type="button"
                className={`btn-secondary ${splitCompare ? 'btn-active' : ''}`}
                onClick={() => setSplitCompare((s) => !s)}
              >
                <Columns2 size={15} />
                {t.splitCompare}
              </button>
              <div className="divider-v" />
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowDownloadModal(true)}
              >
                <Download size={15} />
                {t.download}
              </button>
              <button type="button" className="btn-primary" onClick={openPrintSheet}>
                <Printer size={15} />
                {t.printSheet}
              </button>
            </>
          )}

          <button
            type="button"
            className="lang-toggle"
            onClick={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
            title="Switch Language / ভাষা পরিবর্তন"
          >
            <Languages size={15} />
            <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
          </button>
        </div>
      </header>

      <main className="studio-layout">
        <section
          className="workspace-pane"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
        >
          {!hasImage ? (
            <div className={`empty-dropzone ${isDraggingOver ? 'dragging' : ''}`}>
              <div
                className="dropzone-card"
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
              >
                <div className="dropzone-icon">
                  <ImagePlus size={36} />
                </div>
                <h1>{t.dropHint}</h1>
                <p>{t.dropSubHint}</p>
                <span className="btn-primary inline-btn">
                  <Upload size={16} />
                  {t.uploadPhoto}
                </span>
              </div>

              <div className="samples-bar">
                <span>{t.trySample}</span>
                <div className="samples-btn-row">
                  {SAMPLE_IMAGES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleLoadSample(sample.id)}
                    >
                      {lang === 'bn' ? sample.labelBn : sample.labelEn}
                    </button>
                  ))}
                </div>
                <label className="checkbox-row" style={{ marginTop: '6px' }}>
                  <input
                    type="checkbox"
                    checked={autoRemoveOnSelect}
                    onChange={(e) => setAutoRemoveOnSelect(e.target.checked)}
                  />
                  <span>{t.autoRemoveOnSelectLabel}</span>
                </label>
              </div>
            </div>
          ) : (
            <>
              <EditorCanvas
                width={dims.width}
                height={dims.height}
                origCanvas={origCanvasRef.current}
                modCanvas={modCanvasRef.current}
                renderVersion={renderVersion}
                toolMode={toolMode}
                brushSize={brushSize}
                splitCompare={splitCompare}
                t={t}
                onWandClick={handleWandClick}
                onBrushStart={handleBrushStart}
                onBrushStroke={handleBrushStroke}
                onBrushEnd={handleBrushEnd}
              />
              {aiLoading && (
                <div className="ai-floating-banner" role="status">
                  <Loader2 size={16} className="spin" />
                  <span>
                    {t.aiRunningOverlay} ({aiProgress}%)
                  </span>
                </div>
              )}
            </>
          )}
        </section>

        <aside className="sidebar-pane">
          {!hasImage && (
            <div className="panel-card sidebar-welcome-note">
              <strong>{t.inkMeterTitle}</strong>
              <p>{t.inkSafeGood}</p>
            </div>
          )}

          {hasImage && <InkMeter metrics={metrics} t={t} />}

          <div className="panel-card id-stamp-card">
            <div className="panel-header-row">
              <span className="panel-title">
                <Hash size={16} />
                {t.idSectionTitle}
              </span>
              {options.idStamp.value && (
                <span
                  className={`id-status-pill ${isCompleteIdNumber(options.idStamp.value) ? 'id-valid' : 'id-partial'}`}
                >
                  {options.idStamp.value}
                </span>
              )}
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={options.idStamp.enabled}
                onChange={(e) =>
                  setOptions((o) => ({
                    ...o,
                    idStamp: { ...o.idStamp, enabled: e.target.checked },
                  }))
                }
              />
              <span>{t.idToggleLabel}</span>
            </label>

            {options.idStamp.enabled && (
              <>
                <div className="control-group">
                  <label htmlFor="id-number-input">{t.idInputLabel}</label>
                  <input
                    id="id-number-input"
                    data-testid="id-number-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={11}
                    placeholder="014-056-112"
                    className="id-text-input"
                    value={options.idStamp.value}
                    onChange={(e) => {
                      const formatted = formatIdNumber(e.target.value);
                      setOptions((o) => ({
                        ...o,
                        idStamp: { ...o.idStamp, value: formatted },
                      }));
                    }}
                  />
                  <p className="helper-note">{t.idFormatHint}</p>
                </div>

                <div className="slider-group">
                  <div className="slider-label-row">
                    <span>{t.idFontSizeLabel}</span>
                    <span>{options.idStamp.fontSizePercent.toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min={2.5}
                    max={7.0}
                    step={0.3}
                    value={options.idStamp.fontSizePercent}
                    onChange={(e) =>
                      setOptions((o) => ({
                        ...o,
                        idStamp: {
                          ...o.idStamp,
                          fontSizePercent: Number(e.target.value),
                        },
                      }))
                    }
                  />
                </div>

                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={options.idStamp.showBackdropStrip}
                    onChange={(e) =>
                      setOptions((o) => ({
                        ...o,
                        idStamp: {
                          ...o.idStamp,
                          showBackdropStrip: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>{t.idStripLabel}</span>
                </label>
              </>
            )}
          </div>

          <div className={`panel-card ${!hasImage ? 'panel-disabled' : ''}`}>
            <div className="panel-header-row">
              <span className="panel-title">{t.cutoutSectionTitle}</span>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={autoRemoveOnSelect}
                onChange={(e) => setAutoRemoveOnSelect(e.target.checked)}
              />
              <span>{t.autoRemoveOnSelectLabel}</span>
            </label>

            <button
              type="button"
              className="btn-ai btn-full"
              disabled={!hasImage || aiLoading}
              onClick={handleAiRemove}
            >
              {aiLoading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
              {aiLoading ? `${t.aiProcessing} (${aiProgress}%)` : t.autoAiRemove}
            </button>

            <p className="helper-note">{t.aiModelNote}</p>
            {aiError && <div className="error-banner">{aiError}</div>}

            <div className="sub-label">{t.manualToolsLabel}</div>
            <div className="tools-grid">
              <button
                type="button"
                className={`tool-btn ${toolMode === 'wand-erase' ? 'active' : ''}`}
                disabled={!hasImage}
                onClick={() => setToolMode('wand-erase')}
              >
                <Wand2 size={15} />
                <span>{t.toolWandErase}</span>
              </button>
              <button
                type="button"
                className={`tool-btn ${toolMode === 'wand-restore' ? 'active' : ''}`}
                disabled={!hasImage}
                onClick={() => setToolMode('wand-restore')}
              >
                <Wand2 size={15} />
                <span>{t.toolWandRestore}</span>
              </button>
              <button
                type="button"
                className={`tool-btn ${toolMode === 'brush-restore' ? 'active' : ''}`}
                disabled={!hasImage}
                onClick={() => setToolMode('brush-restore')}
              >
                <Brush size={15} />
                <span>{t.toolBrushRestore}</span>
              </button>
              <button
                type="button"
                className={`tool-btn ${toolMode === 'brush-erase' ? 'active' : ''}`}
                disabled={!hasImage}
                onClick={() => setToolMode('brush-erase')}
              >
                <Eraser size={15} />
                <span>{t.toolBrushErase}</span>
              </button>
              <button
                type="button"
                className={`tool-btn tool-span-2 ${toolMode === 'move' ? 'active' : ''}`}
                disabled={!hasImage}
                onClick={() => setToolMode('move')}
              >
                <Hand size={15} />
                <span>{t.toolMove}</span>
              </button>
            </div>

            {(toolMode === 'wand-erase' || toolMode === 'wand-restore') && (
              <div className="slider-group">
                <div className="slider-label-row">
                  <span>{t.wandTolerance}</span>
                  <span>{wandTolerance}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={65}
                  disabled={!hasImage}
                  value={wandTolerance}
                  onChange={(e) => setWandTolerance(Number(e.target.value))}
                />
                <p className="helper-note">{t.wandHint}</p>
              </div>
            )}

            {(toolMode === 'brush-erase' || toolMode === 'brush-restore') && (
              <div className="slider-group">
                <div className="slider-label-row">
                  <span>{t.brushSize}</span>
                  <span>{brushSize}px</span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={120}
                  disabled={!hasImage}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                />
              </div>
            )}

            <div className="slider-group">
              <div className="slider-label-row">
                <span>{t.edgeFeather}</span>
                <span>{options.featherRadius}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                disabled={!hasImage}
                value={options.featherRadius}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, featherRadius: Number(e.target.value) }))
                }
              />
            </div>
          </div>

          <div className={`panel-card ${!hasImage ? 'panel-disabled' : ''}`}>
            <div className="panel-header-row">
              <span className="panel-title">{t.bgSectionTitle}</span>
              <span className="hex-tag">{options.backgroundColor}</span>
            </div>

            <div className="preset-grid">
              {BACKGROUND_PRESETS.map((preset) => {
                const isSelected =
                  options.backgroundColor.toUpperCase() === preset.hex.toUpperCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={!hasImage}
                    className={`preset-chip ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleSelectBgHex(preset.hex)}
                  >
                    <span
                      className="preset-swatch"
                      style={{ backgroundColor: preset.hex }}
                    />
                    <span className="preset-text">
                      <span className="preset-name">
                        {lang === 'bn' ? preset.labelBn : preset.labelEn}
                      </span>
                      {preset.recommended && (
                        <span className="rec-badge">{t.recommendedBadge}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="slider-group">
              <div className="slider-label-row">
                <span>{t.lightnessSlider}</span>
                <span>{grayLightness}%</span>
              </div>
              <input
                type="range"
                min={75}
                max={100}
                disabled={!hasImage}
                value={grayLightness}
                onChange={(e) => handleLightnessChange(Number(e.target.value))}
              />
            </div>

            <div className="color-picker-row">
              <span>{t.customColor}</span>
              <input
                type="color"
                disabled={!hasImage}
                value={options.backgroundColor}
                onChange={(e) => handleSelectBgHex(e.target.value.toUpperCase())}
              />
            </div>
          </div>

          <div className={`panel-card ${!hasImage ? 'panel-disabled' : ''}`}>
            <div className="panel-header-row">
              <span className="panel-title">{t.subjectSectionTitle}</span>
            </div>

            <div className="slider-group">
              <div className="slider-label-row">
                <span>{t.blackLiftLabel}</span>
                <span>{options.blackLift}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={45}
                disabled={!hasImage}
                value={options.blackLift}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, blackLift: Number(e.target.value) }))
                }
              />
              <p className="helper-note">{t.blackLiftHint}</p>
            </div>

            <div className="slider-group">
              <div className="slider-label-row">
                <span>{t.gammaLabel}</span>
                <span>{options.gamma.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.5}
                step={0.05}
                disabled={!hasImage}
                value={options.gamma}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, gamma: Number(e.target.value) }))
                }
              />
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                disabled={!hasImage}
                checked={options.ecoGrayscale}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, ecoGrayscale: e.target.checked }))
                }
              />
              <span>{t.ecoGrayscaleLabel}</span>
            </label>
          </div>
        </aside>
      </main>

      {showPrintModal && hasImage && (
        <PrintSheetModal
          imageUrl={printDataUrl}
          imageWidth={dims.width}
          imageHeight={dims.height}
          bgKPercent={metrics?.bgKPercent ?? 8}
          t={t}
          onClose={() => setShowPrintModal(false)}
        />
      )}

      {showDownloadModal && modCanvasRef.current && (
        <DownloadModal
          modCanvas={modCanvasRef.current}
          fileNameBase={fileNameBase}
          t={t}
          onClose={() => setShowDownloadModal(false)}
        />
      )}
    </div>
  );
}

export default App;
