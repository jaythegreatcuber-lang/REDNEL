import React from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronFirst,
  ChevronLast,
  KeyRound,
  Circle,
  Trash2,
} from 'lucide-react';
import type { TimelineState } from '../types/blender';

interface TimelineEditorProps {
  timeline: TimelineState;
  keyframeFrames: number[];
  selectedObjectHasKeyAtCurrent: boolean;
  selectedInterpolation?: 'LINEAR' | 'BEZIER' | 'BOUNCE';
  onChangeInterpolation?: (interp: 'LINEAR' | 'BEZIER' | 'BOUNCE') => void;
  onUpdateTimeline: (patch: Partial<TimelineState>) => void;
  onInsertKeyframe: () => void;
  onDeleteKeyframe: () => void;
  onJumpKeyframe: (dir: -1 | 1) => void;
}

export const TimelineEditor: React.FC<TimelineEditorProps> = ({
  timeline,
  keyframeFrames,
  selectedObjectHasKeyAtCurrent,
  selectedInterpolation,
  onChangeInterpolation,
  onUpdateTimeline,
  onInsertKeyframe,
  onDeleteKeyframe,
  onJumpKeyframe,
}) => {
  const span = Math.max(1, timeline.endFrame - timeline.startFrame);
  const progressPct =
    ((timeline.currentFrame - timeline.startFrame) / span) * 100;

  const handleScrubClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const frame = Math.round(timeline.startFrame + ratio * span);
    onUpdateTimeline({ currentFrame: frame, isPlaying: false });
  };

  // Generate tick markers every 10 frames
  const ticks: number[] = [];
  const step = span > 150 ? 20 : 10;
  for (let f = timeline.startFrame; f <= timeline.endFrame; f += step) {
    ticks.push(f);
  }

  return (
    <div className="flex flex-col h-full bg-[#242424] text-[11px] select-none">
      {/* Timeline Controls Header */}
      <div className="h-[30px] px-2 blender-area-header flex items-center justify-between gap-2 overflow-x-auto no-scrollbar shrink-0">
        <div className="flex items-center gap-1 shrink-0">
          <span className="font-semibold text-[#D6D6D6] mr-1 hidden sm:inline">
            Timeline
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdateTimeline({
                autoKeying: !timeline.autoKeying,
              })
            }
            aria-label="Toggle Auto Keying"
            title="Auto Keying"
            className={`p-1 rounded-[3px] transition-colors ${
              timeline.autoKeying
                ? 'bg-[#B33939] text-white'
                : 'bg-[#383838] text-[#B8B8B8] hover:bg-[#464646]'
            }`}
          >
            <Circle className="w-3 h-3 fill-current" />
          </button>

          <button
            type="button"
            onClick={onInsertKeyframe}
            title="Insert Keyframe (I)"
            aria-label="Insert Keyframe"
            className={`flex items-center gap-1 px-2 py-0.5 rounded-[3px] font-medium transition-colors whitespace-nowrap ${
              selectedObjectHasKeyAtCurrent
                ? 'bg-[#D48A1E] text-white'
                : 'bg-[#3B3B3B] hover:bg-[#4A4A4A] text-[#E6E6E6]'
            }`}
          >
            <KeyRound className="w-3 h-3" />
            <span>Key</span>
          </button>

          {selectedObjectHasKeyAtCurrent && (
            <button
              type="button"
              onClick={onDeleteKeyframe}
              title="Delete Keyframe at Current Frame"
              aria-label="Delete Keyframe"
              className="p-1 rounded-[3px] bg-[#3B3B3B] hover:bg-[#7A3434] text-[#D4D4D4] hover:text-white"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Center Playback Transport */}
        <div className="flex items-center gap-0.5 bg-[#1E1E1E] border border-[#383838] rounded-[4px] p-0.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdateTimeline({ currentFrame: timeline.startFrame, isPlaying: false })
            }
            aria-label="Jump to Start Frame"
            className="p-1 rounded hover:bg-[#383838] text-[#D4D4D4]"
          >
            <ChevronFirst className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onJumpKeyframe(-1)}
            aria-label="Previous Keyframe"
            className="p-1 rounded hover:bg-[#383838] text-[#D4D4D4]"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onUpdateTimeline({ isPlaying: !timeline.isPlaying })}
            aria-label={timeline.isPlaying ? 'Pause Animation' : 'Play Animation'}
            className={`px-2 py-1 rounded transition-colors ${
              timeline.isPlaying
                ? 'bg-[#4772B3] text-white'
                : 'hover:bg-[#383838] text-[#E6E6E6]'
            }`}
          >
            {timeline.isPlaying ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onJumpKeyframe(1)}
            aria-label="Next Keyframe"
            className="p-1 rounded hover:bg-[#383838] text-[#D4D4D4]"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateTimeline({ currentFrame: timeline.endFrame, isPlaying: false })
            }
            aria-label="Jump to End Frame"
            className="p-1 rounded hover:bg-[#383838] text-[#D4D4D4]"
          >
            <ChevronLast className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right Frame, FPS & Interpolation Controls */}
        <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
          {selectedInterpolation && onChangeInterpolation && (
            <select
              aria-label="Keyframe Interpolation"
              title="Keyframe Interpolation Curve"
              value={selectedInterpolation}
              onChange={(e) =>
                onChangeInterpolation(e.target.value as 'LINEAR' | 'BEZIER' | 'BOUNCE')
              }
              className="hidden lg:block h-[20px] bg-[#1B1B1B] border border-[#3C3C3C] rounded-[3px] px-1 text-[#DCDCDC] font-sans text-[10px] outline-none"
            >
              <option value="BEZIER">Bezier</option>
              <option value="LINEAR">Linear</option>
              <option value="BOUNCE">Bounce</option>
            </select>
          )}
          <label className="hidden md:flex items-center gap-1 text-[#A8A8A8]">
            <span>FPS</span>
            <input
              type="number"
              aria-label="Timeline FPS"
              value={timeline.fps}
              min={6}
              max={120}
              onChange={(e) =>
                onUpdateTimeline({
                  fps: Math.max(6, Math.min(120, parseInt(e.target.value, 10) || 24)),
                })
              }
              className="w-10 h-[20px] bg-[#1B1B1B] border border-[#3C3C3C] rounded-[3px] px-1 text-right text-[#F0F0F0] outline-none"
            />
          </label>
          <label className="flex items-center gap-1 text-[#A8A8A8]">
            <span>Frame</span>
            <input
              type="number"
              aria-label="Current Frame"
              value={timeline.currentFrame}
              min={timeline.startFrame}
              max={timeline.endFrame}
              onChange={(e) =>
                onUpdateTimeline({
                  currentFrame: Math.max(
                    timeline.startFrame,
                    Math.min(timeline.endFrame, parseInt(e.target.value, 10) || 1)
                  ),
                })
              }
              className="w-12 h-[20px] bg-[#1B1B1B] border border-[#3C3C3C] rounded-[3px] px-1 text-right text-[#F0F0F0] outline-none"
            />
          </label>
          <label className="hidden sm:flex items-center gap-1 text-[#A8A8A8]">
            <span>End</span>
            <input
              type="number"
              aria-label="End Frame"
              value={timeline.endFrame}
              min={10}
              max={1000}
              onChange={(e) =>
                onUpdateTimeline({
                  endFrame: Math.max(10, parseInt(e.target.value, 10) || 120),
                })
              }
              className="w-12 h-[20px] bg-[#1B1B1B] border border-[#3C3C3C] rounded-[3px] px-1 text-right text-[#F0F0F0] outline-none"
            />
          </label>
        </div>
      </div>

      {/* Scrubbing Ruler + Keyframe Diamonds */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Timeline Frame Scrubber"
        aria-valuemin={timeline.startFrame}
        aria-valuemax={timeline.endFrame}
        aria-valuenow={timeline.currentFrame}
        onClick={handleScrubClick}
        className="relative flex-1 bg-[#222222] cursor-ew-resize overflow-hidden min-h-[38px]"
      >
        {/* Frame Ticks */}
        {ticks.map((f) => {
          const left = ((f - timeline.startFrame) / span) * 100;
          return (
            <div
              key={f}
              style={{ left: `${left}%` }}
              className="absolute top-0 bottom-0 border-l border-[#333333] pointer-events-none"
            >
              <span className="text-[9px] text-[#7D7D7D] font-mono tabular-nums pl-1">
                {f}
              </span>
            </div>
          );
        })}

        {/* Keyframe Diamond Markers */}
        {keyframeFrames.map((f) => {
          const left = ((f - timeline.startFrame) / span) * 100;
          if (left < 0 || left > 100) return null;
          return (
            <div
              key={`kf-${f}`}
              style={{ left: `${left}%` }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 bg-[#F2A922] border border-[#1A1A1A] pointer-events-none"
              title={`Keyframe @ Frame ${f}`}
            />
          );
        })}

        {/* Blue Playhead Line & Frame Pill */}
        <div
          style={{ left: `${Math.max(0, Math.min(100, progressPct))}%` }}
          className="absolute top-0 bottom-0 w-[2px] bg-[#4772B3] pointer-events-none"
        >
          <div className=" -translate-x-1/2 px-1.5 py-0.5 bg-[#4772B3] text-white text-[9px] font-mono tabular-nums rounded-b-[3px] whitespace-nowrap w-fit">
            {timeline.currentFrame}
          </div>
        </div>
      </div>
    </div>
  );
};
