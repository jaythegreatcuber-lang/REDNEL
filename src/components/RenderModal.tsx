import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import type { RenderSettings } from '../types/blender';

interface RenderModalProps {
  imageUrl: string | null;
  renderTimeMs: number;
  renderSettings: RenderSettings;
  onClose: () => void;
}

export const RenderModal: React.FC<RenderModalProps> = ({
  imageUrl,
  renderTimeMs,
  renderSettings,
  onClose,
}) => {
  const [compositedUrl, setCompositedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imageUrl) {
      setCompositedUrl(null);
      return;
    }

    const comp = renderSettings.compositor;
    if (!comp?.enabled) {
      setCompositedUrl(imageUrl);
      return;
    }

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setCompositedUrl(imageUrl);
        return;
      }

      ctx.filter = `contrast(${comp.contrast}) saturate(${comp.saturation})`;
      ctx.drawImage(img, 0, 0);
      ctx.filter = 'none';

      if (comp.glare > 0.02 || renderSettings.bloom) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.35, (comp.glare || 0.25) * 0.45);
        ctx.globalCompositeOperation = 'screen';
        ctx.filter = 'blur(12px)';
        ctx.drawImage(img, 0, 0);
        ctx.restore();
      }

      if (comp.vignette > 0.01) {
        const cx = canvas.width * 0.5;
        const cy = canvas.height * 0.5;
        const r = Math.hypot(cx, cy);
        const grad = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, r);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, comp.vignette)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      setCompositedUrl(canvas.toDataURL('image/png'));
    };
    img.src = imageUrl;
  }, [imageUrl, renderSettings]);

  if (!imageUrl) return null;

  const finalUrl = compositedUrl ?? imageUrl;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = finalUrl;
    a.download = `blender_render_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Blender Render Result"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-4xl bg-[#282828] border border-[#121212] rounded-[6px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="h-[34px] px-3 bg-[#1D1D1D] border-b border-[#111111] flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-3 text-[#E2E2E2]">
            <span className="font-semibold">Blender Render</span>
            <span className="text-[#9E9E9E] font-mono tabular-nums">
              {renderSettings.engine} · {renderSettings.samples} Samples ·{' '}
              {(renderTimeMs / 1000).toFixed(2)}s
              {renderSettings.compositor?.enabled ? ' · Composited' : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-[#4772B3] hover:bg-[#5886CC] text-white font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save Image</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Render Window"
              className="p-1 rounded-[3px] hover:bg-[#3A3A3A] text-[#CCCCCC]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Rendered Frame */}
        <div className="flex-1 bg-[#161616] p-3 flex items-center justify-center overflow-auto">
          <img
            src={finalUrl}
            alt="Rendered 3D Scene"
            className="max-w-full max-h-[72vh] object-contain border border-[#2F2F2F] rounded-[2px]"
          />
        </div>
      </div>
    </div>
  );
};
