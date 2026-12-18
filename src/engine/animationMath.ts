import type { KeyframeData } from '../types/blender';

export interface TransformTuple {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function bounceEase(t: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  let x = Math.max(0, Math.min(1, t));
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

/**
 * Interpolates object position, rotation, and scale at a given frame using
 * Linear, Bezier (smoothstep), or Bounce keyframe interpolation.
 */
export function interpolateTransformAtFrame(
  keyframes: KeyframeData[],
  frame: number,
  fallback: TransformTuple,
  interpolation: 'LINEAR' | 'BEZIER' | 'BOUNCE' = 'BEZIER'
): TransformTuple {
  if (!keyframes || keyframes.length === 0) {
    return fallback;
  }

  const sorted = [...keyframes].sort((a, b) => a.frame - b.frame);

  if (frame <= sorted[0].frame) {
    return {
      position: [...sorted[0].position],
      rotation: [...sorted[0].rotation],
      scale: [...sorted[0].scale],
    };
  }

  const last = sorted[sorted.length - 1];
  if (frame >= last.frame) {
    return {
      position: [...last.position],
      rotation: [...last.rotation],
      scale: [...last.scale],
    };
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const span = b.frame - a.frame;
      const rawT = span > 0 ? (frame - a.frame) / span : 0;
      const t =
        interpolation === 'LINEAR'
          ? rawT
          : interpolation === 'BOUNCE'
          ? bounceEase(rawT)
          : smoothstep(rawT);
      return {
        position: [
          lerp(a.position[0], b.position[0], t),
          lerp(a.position[1], b.position[1], t),
          lerp(a.position[2], b.position[2], t),
        ],
        rotation: [
          lerp(a.rotation[0], b.rotation[0], t),
          lerp(a.rotation[1], b.rotation[1], t),
          lerp(a.rotation[2], b.rotation[2], t),
        ],
        scale: [
          lerp(a.scale[0], b.scale[0], t),
          lerp(a.scale[1], b.scale[1], t),
          lerp(a.scale[2], b.scale[2], t),
        ],
      };
    }
  }

  return fallback;
}

export function upsertKeyframe(
  keyframes: KeyframeData[],
  next: KeyframeData
): KeyframeData[] {
  const filtered = keyframes.filter((k) => k.frame !== next.frame);
  return [...filtered, next].sort((a, b) => a.frame - b.frame);
}

export function removeKeyframe(
  keyframes: KeyframeData[],
  frame: number
): KeyframeData[] {
  return keyframes.filter((k) => k.frame !== frame);
}

export function getAllKeyframeFrames(
  objects: Array<{ keyframes: KeyframeData[] }>
): number[] {
  const set = new Set<number>();
  for (const obj of objects) {
    for (const kf of obj.keyframes) {
      set.add(kf.frame);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}
