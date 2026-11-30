import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, MoveHorizontal } from 'lucide-react';
import type { ToolMode } from '../types/editor';
import type { TranslationStrings } from '../i18n/translations';

interface EditorCanvasProps {
  width: number;
  height: number;
  origCanvas: HTMLCanvasElement | null;
  modCanvas: HTMLCanvasElement | null;
  renderVersion: number;
  toolMode: ToolMode;
  brushSize: number;
  splitCompare: boolean;
  t: TranslationStrings;
  onWandClick: (x: number, y: number) => void;
  onBrushStart: () => void;
  onBrushStroke: (x0: number, y0: number, x1: number, y1: number) => void;
  onBrushEnd: () => void;
}

export const EditorCanvas: React.FC<EditorCanvasProps> = ({
  width,
  height,
  origCanvas,
  modCanvas,
  renderVersion,
  toolMode,
  brushSize,
  splitCompare,
  t,
  onWandClick,
  onBrushStart,
  onBrushStroke,
  onBrushEnd,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const modViewRef = useRef<HTMLCanvasElement>(null);
  const origViewRef = useRef<HTMLCanvasElement>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [splitPercent, setSplitPercent] = useState(50);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });

  const isPanningRef = useRef(false);
  const isDrawingRef = useRef(false);
  const isSplittingRef = useRef(false);
  const lastImgPosRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef<{ x: number; y: number; origX: number; origY: number }>({
    x: 0,
    y: 0,
    origX: 0,
    origY: 0,
  });

  const fitToViewport = () => {
    const vp = viewportRef.current;
    if (!vp || width <= 0 || height <= 0) return;
    const pad = 48;
    const availW = Math.max(200, vp.clientWidth - pad);
    const availH = Math.max(200, vp.clientHeight - pad);
    const fitScale = Math.min(1.5, availW / width, availH / height);
    setZoom(Number(fitScale.toFixed(3)));
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    fitToViewport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height]);

  // Draw offscreen composited & original canvases to visible display canvases
  useEffect(() => {
    if (modCanvas && modViewRef.current) {
      const ctx = modViewRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(modCanvas, 0, 0);
      }
    }
    if (origCanvas && origViewRef.current) {
      const ctx = origViewRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(origCanvas, 0, 0);
      }
    }
  }, [origCanvas, modCanvas, width, height, renderVersion, splitCompare]);

  const clientToImageCoords = (clientX: number, clientY: number) => {
    const canvas = modViewRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = width / Math.max(1, rect.width);
    const scaleY = height / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isSplittingRef.current) return;

    if (toolMode === 'move' || e.button === 1) {
      isPanningRef.current = true;
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        origX: pan.x,
        origY: pan.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const pos = clientToImageCoords(e.clientX, e.clientY);
    if (pos.x < 0 || pos.y < 0 || pos.x >= width || pos.y >= height) return;

    if (toolMode === 'wand-erase' || toolMode === 'wand-restore') {
      onWandClick(pos.x, pos.y);
      return;
    }

    if (toolMode === 'brush-erase' || toolMode === 'brush-restore') {
      isDrawingRef.current = true;
      lastImgPosRef.current = pos;
      onBrushStart();
      onBrushStroke(pos.x, pos.y, pos.x, pos.y);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const vpRect = viewportRef.current?.getBoundingClientRect();
    if (vpRect) {
      setCursorPos({
        x: e.clientX - vpRect.left,
        y: e.clientY - vpRect.top,
        visible: true,
      });
    }

    if (isSplittingRef.current && modViewRef.current) {
      const rect = modViewRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      setSplitPercent(Math.max(2, Math.min(98, pct)));
      return;
    }

    if (isPanningRef.current) {
      setPan({
        x: panStartRef.current.origX + (e.clientX - panStartRef.current.x),
        y: panStartRef.current.origY + (e.clientY - panStartRef.current.y),
      });
      return;
    }

    if (isDrawingRef.current && lastImgPosRef.current) {
      const pos = clientToImageCoords(e.clientX, e.clientY);
      onBrushStroke(lastImgPosRef.current.x, lastImgPosRef.current.y, pos.x, pos.y);
      lastImgPosRef.current = pos;
    }
  };

  const handlePointerUp = () => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      lastImgPosRef.current = null;
      onBrushEnd();
    }
    isPanningRef.current = false;
    isSplittingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      setZoom((prev) => Math.max(0.15, Math.min(4, Number((prev * factor).toFixed(3)))));
    }
  };

  const isBrushTool = toolMode === 'brush-erase' || toolMode === 'brush-restore';
  const isWandTool = toolMode === 'wand-erase' || toolMode === 'wand-restore';
  const cursorClass =
    toolMode === 'move'
      ? 'cursor-grab'
      : isWandTool
        ? 'cursor-crosshair'
        : 'cursor-none';

  return (
    <div className="editor-canvas-wrapper">
      <div
        ref={viewportRef}
        className={`canvas-viewport ${cursorClass}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          setCursorPos((c) => ({ ...c, visible: false }));
          handlePointerUp();
        }}
        onWheel={handleWheel}
      >
        <div
          className="canvas-stage"
          style={{
            width,
            height,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <canvas
            ref={modViewRef}
            width={width}
            height={height}
            className="stage-canvas"
          />

          {splitCompare && (
            <>
              <div
                className="split-orig-layer"
                style={{
                  clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
                }}
              >
                <canvas
                  ref={origViewRef}
                  width={width}
                  height={height}
                  className="stage-canvas"
                />
              </div>
              <div
                className="split-divider"
                style={{ left: `${splitPercent}%` }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  isSplittingRef.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
              >
                <div className="split-handle">
                  <MoveHorizontal size={14} />
                </div>
              </div>
            </>
          )}
        </div>

        {isBrushTool && cursorPos.visible && (
          <div
            className={`brush-ring ${toolMode === 'brush-restore' ? 'brush-ring-restore' : 'brush-ring-erase'}`}
            style={{
              width: Math.max(8, brushSize * zoom),
              height: Math.max(8, brushSize * zoom),
              left: cursorPos.x,
              top: cursorPos.y,
            }}
          />
        )}
      </div>

      <div className="zoom-floating-bar">
        <button
          type="button"
          className="icon-pill-btn"
          onClick={() => setZoom((z) => Math.max(0.15, Number((z * 0.85).toFixed(2))))}
          title="Zoom Out"
        >
          <ZoomOut size={15} />
        </button>
        <span className="zoom-readout">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          className="icon-pill-btn"
          onClick={() => setZoom((z) => Math.min(4, Number((z * 1.15).toFixed(2))))}
          title="Zoom In"
        >
          <ZoomIn size={15} />
        </button>
        <button type="button" className="text-pill-btn" onClick={fitToViewport}>
          <Maximize2 size={13} />
          {t.fitScreen}
        </button>
        <button
          type="button"
          className="text-pill-btn"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
        >
          {t.zoom100}
        </button>
      </div>
    </div>
  );
};
