import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Crop as CropIcon, ZoomIn, ZoomOut, Check, RotateCcw } from 'lucide-react';
import useModalKeyboard from '../hooks/useModalKeyboard';
import { loadImageFromDataUrl, cropSquareToAvatarDataUrl } from '../utils/imageUtils';

// Square crop window — the avatar is ALWAYS 1:1. The image pans underneath and
// zooms (wheel or slider); Apply crops the visible square and encodes it.
export default function ImageCropModal({ isOpen, onClose, imageDataUrl, onConfirm }) {
  const panelRef = useModalKeyboard({ isOpen, onClose });
  const stageRef = useRef(null);
  const dragState = useRef(null);

  const [img, setImg] = useState(null);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const [box, setBox] = useState({ w: 0, h: 0 }); // measured stage size (square)
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [zoomPct, setZoomPct] = useState(0);

  // Reset + load whenever the modal opens with a new image.
  useEffect(() => {
    if (!isOpen || !imageDataUrl) return;
    let cancelled = false;
    loadImageFromDataUrl(imageDataUrl)
      .then((loaded) => {
        if (cancelled) return;
        setImg(loaded);
        setImgSize({ w: loaded.naturalWidth || loaded.width, h: loaded.naturalHeight || loaded.height });
      })
      .catch(() => setImg(null));
    return () => { cancelled = true; };
  }, [isOpen, imageDataUrl]);

  // Measure the stage once it renders. The stage only exists AFTER the image
  // loads (the loading placeholder replaces it), so re-measure when `img` lands —
  // otherwise `box` stays 0 and the fit-cover scale is never applied, leaving
  // the default scale of 1 (a high-res photo opens EXTREMELY zoomed in).
  useEffect(() => {
    if (!isOpen || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    setBox({ w: r.width, h: r.height });
  }, [isOpen, img]);

  const scaleMin = useCallback(() => {
    if (!box.w || !box.h || !imgSize.w || !imgSize.h) return 1;
    // cover: image must always fill the square window
    return Math.max(box.w / imgSize.w, box.h / imgSize.h);
  }, [box, imgSize]);

  useEffect(() => {
    if (!box.w || !box.h || !imgSize.w || !imgSize.h) return;
    // (Re)initialise to the true fit-cover scale so a high-res photo opens fully
    // visible at zero zoom. Never reuse the previous `scale` here: its initial
    // value is 1, which for a large image (fit << 1) would open EXTREMELY zoomed.
    const fit = scaleMin();
    setScale(fit);
    setOffset({ x: (box.w - imgSize.w * fit) / 2, y: (box.h - imgSize.h * fit) / 2 });
    setZoomPct(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box, imgSize, isOpen]);

  const clampOffset = useCallback((o) => {
    if (!imgSize.w || !imgSize.h || !box.w || !box.h) return o;
    const w = imgSize.w * scale;
    const h = imgSize.h * scale;
    return {
      x: Math.min(0, Math.max(box.w - w, o.x)),
      y: Math.min(0, Math.max(box.h - h, o.y))
    };
  }, [imgSize, box, scale]);

  const centerOffset = (s) => ({
    x: (box.w - imgSize.w * s) / 2,
    y: (box.h - imgSize.h * s) / 2
  });

  const applyZoom = (s) => {
    const fit = scaleMin();
    const next = Math.max(fit, Math.min(fit * 4, s));
    // Zoom around the stage center so the region under the crosshair stays put.
    const cx = box.w / 2;
    const cy = box.h / 2;
    const px = (cx - offset.x) / scale;
    const py = (cy - offset.y) / scale;
    setScale(next);
    setOffset(clampOffset({ x: cx - px * next, y: cy - py * next }));
    setZoomPct(next > fit ? Math.round(((next - fit) / (fit * 3)) * 100) : 0);
  };

  const onPointerDown = (e) => {
    dragState.current = { startX: e.clientX, startY: e.clientY, ox: offset.x, oy: offset.y };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!dragState.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setOffset(clampOffset({ x: dragState.current.ox + dx, y: dragState.current.oy + dy }));
  };
  const onPointerUp = () => { dragState.current = null; };

  const onWheel = (e) => {
    e.preventDefault();
    applyZoom(scale * (e.deltaY < 0 ? 1.12 : 0.89));
  };

  const resetView = () => {
    const fit = scaleMin();
    setScale(fit);
    setOffset(clampOffset(centerOffset(fit)));
    setZoomPct(0);
  };

  const handleApply = async () => {
    if (!img) return;
    try {
      // Visible square in SOURCE pixels: stage is 1:1, so width == height.
      const sizePx = box.w / scale;
      const crop = {
        x: -offset.x / scale,
        y: -offset.y / scale,
        size: sizePx
      };
      const dataUrl = await cropSquareToAvatarDataUrl(img, crop);
      onConfirm(dataUrl);
    } catch (e) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-[#04070d]/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div ref={panelRef} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-purple-600 p-0.5">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <CropIcon className="w-4 h-4 text-cyan-400" />
              </div>
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white">Crop Profile Photo</h2>
              <p className="text-[11px] text-slate-400">Drag to position · scroll / slider to zoom · always 1:1 square</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Crop stage */}
        <div className="p-5">
          {!img ? (
            <div className="aspect-square w-full max-w-[300px] mx-auto rounded-2xl border border-slate-800 bg-slate-950 flex items-center justify-center text-xs text-slate-500">
              Loading image…
            </div>
          ) : (
            <>
              <div className="relative w-full max-w-[300px] aspect-square mx-auto overflow-hidden rounded-2xl border border-cyan-500/30 bg-[repeating-conic-gradient(#0b1120_0%_25%,#0f172a_0%_50%)] select-none touch-none cursor-grab active:cursor-grabbing"
                ref={stageRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onWheel={onWheel}
              >
                <img
                  src={imageDataUrl}
                  alt="Crop preview"
                  draggable={false}
                  style={{
                    position: 'absolute',
                    left: offset.x,
                    top: offset.y,
                    width: imgSize.w * scale,
                    height: imgSize.h * scale,
                    maxWidth: 'none',
                    pointerEvents: 'none'
                  }}
                  className="will-change-transform"
                />
                {/* Center crosshair guides */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-cyan-400/30" />
                  <div className="absolute top-1/2 left-0 right-0 h-px bg-cyan-400/30" />
                  <div className="absolute inset-3 border border-white/10 rounded-xl" />
                </div>
              </div>

              {/* Zoom control */}
              <div className="flex items-center space-x-3 mt-4 max-w-[300px] mx-auto">
                <ZoomOut className="w-4 h-4 text-slate-500" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={zoomPct}
                  onChange={(e) => {
                    const fit = scaleMin();
                    applyZoom(fit + (parseInt(e.target.value, 10) / 100) * fit * 3);
                  }}
                  className="flex-1 accent-cyan-500"
                />
                <ZoomIn className="w-4 h-4 text-slate-500" />
                <button onClick={resetView} title="Reset zoom & position" className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white transition-all">
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/40 flex items-center justify-end space-x-3">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 text-xs transition-all">
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={!img}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Apply Crop</span>
          </button>
        </div>
      </div>
    </div>
  );
}
