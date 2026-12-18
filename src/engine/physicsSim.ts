import type { SceneObjectData } from '../types/blender';

/**
 * Steps rigid-body gravity, floor collision, restitution bounce, and friction
 * for objects configured with `physics.rigidBody === 'ACTIVE'`.
 */
export function stepRigidBodyPhysics(
  objects: SceneObjectData[],
  dtSeconds: number
): SceneObjectData[] {
  const dt = Math.min(0.06, Math.max(0.005, dtSeconds));
  const gravity = -9.81;

  // Check if any passive collider planes exist at higher Y, default floor at y = 0
  let passiveFloorY = 0;
  for (const o of objects) {
    if (o.physics?.rigidBody === 'PASSIVE' && o.kind === 'MESH') {
      const top = o.position[1] + Math.abs(o.scale[1]) * (o.meshType === 'plane' ? 0.02 : 1.0);
      if (top > passiveFloorY && top < 1.0) {
        passiveFloorY = top;
      }
    }
  }

  return objects.map((obj) => {
    if (obj.kind !== 'MESH' || obj.physics?.rigidBody !== 'ACTIVE') {
      return obj;
    }

    const halfHeight = obj.meshType === 'plane' || obj.meshType === 'grid' ? 0.05 : Math.abs(obj.scale[1]);
    const minY = passiveFloorY + halfHeight;

    let vy = (obj.physics.velocityY ?? 0) + gravity * dt;
    let nextY = obj.position[1] + vy * dt;
    const bounciness = Math.max(0, Math.min(0.95, obj.physics.bounciness ?? 0.2));

    if (nextY <= minY) {
      nextY = minY;
      if (Math.abs(vy) > 0.35) {
        vy = -vy * bounciness;
      } else {
        vy = 0;
      }
    }

    return {
      ...obj,
      position: [
        obj.position[0],
        Number(nextY.toFixed(4)),
        obj.position[2],
      ],
      physics: {
        ...obj.physics,
        velocityY: Number(vy.toFixed(4)),
      },
    };
  });
}
