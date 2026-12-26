import * as THREE from 'three';
import { createHorrorGhost } from '../utils/createHorrorGhost.js';

const PATROL_WAYPOINTS = [
  { x: 6.2, y: 8.0, z: -2.8 },
  { x: -6.75, y: 8.0, z: -4.0 },
  { x: -6.75, y: 4.0, z: -12.0 },
  { x: 0.0, y: 4.0, z: -14.2 },
  { x: -2.5, y: 4.0, z: -6.5 },
  { x: 0.0, y: 4.0, z: -14.2 },
  { x: 2.2, y: 4.0, z: -6.5 },
  { x: 6.75, y: 4.0, z: -12.0 },
  { x: 6.75, y: 0.0, z: -4.0 },
  { x: 0.0, y: 0.0, z: -8.5 },
  { x: -2.0, y: 0.0, z: -15.0 },
  { x: 6.75, y: 0.0, z: -4.0 },
  { x: 6.75, y: 4.0, z: -12.0 },
  { x: -6.75, y: 4.0, z: -12.0 },
  { x: -6.75, y: 8.0, z: -4.0 },
];

/**
 * Nagavalli Ghost entity powered by createHorrorGhost (frayed sari dancer rig,
 * vertex cloth animation, Ra Ra alert call, and lunge jumpscare sequence).
 */
export class NagavalliGhost {
  constructor(scene) {
    this.scene = scene;
    this.rig = createHorrorGhost({
      clothColor: '#74152d',
      borderAccentColor: '#c79a46',
      includeBorderAccent: true,
      eyeColor: 0x3b0b08,
      auraIntensity: 0.9,
      enableFootGlow: true,
    });
    this.group = this.rig.group;
    this.group.visible = false;
    scene.add(this.group);

    this.active = false;
    this.waypointIdx = 0;
    this.baseSpeed = 2.45;
    this.chaseSpeed = 3.55;
    this.forcedHunt = false;
    this.isAlerted = false;
    this.wasAlerted = false;
    this.lastRaRaTime = -10;
  }

  activate({ x = 6.2, y = 8.0, z = -2.8, baseSpeed = 2.45, chaseSpeed = 3.55 } = {}) {
    this.active = true;
    this.forcedHunt = false;
    this.isAlerted = false;
    this.wasAlerted = false;
    this.waypointIdx = 0;
    this.baseSpeed = baseSpeed;
    this.chaseSpeed = chaseSpeed;
    this.group.position.set(x, y, z);
    this.group.visible = true;
  }

  deactivate() {
    this.active = false;
    this.forcedHunt = false;
    this.isAlerted = false;
    this.wasAlerted = false;
    this.group.visible = false;
  }

  triggerRaRa(elapsed) {
    this.rig.playRaRa(elapsed);
    this.lastRaRaTime = elapsed;
  }

  startJumpscare(elapsed, camera) {
    this.active = false;
    this.group.visible = true;

    // Place Nagavalli directly in front of the player's face looking straight at camera
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();

    const floorY = camera.position.y - 1.7;
    this.group.position.set(
      camera.position.x + forward.x * 1.45,
      floorY,
      camera.position.z + forward.z * 1.45
    );
    this.group.lookAt(camera.position.x, floorY, camera.position.z);
    this.rig.playJumpscare(elapsed);
  }

  updateJumpscare(dt, elapsed, camera) {
    const intensity = this.rig.getJumpscareIntensity(elapsed);
    this.rig.update(dt, elapsed, {
      mode: 'lunge',
      moveSpeed: 0,
      lookTarget: camera.position,
      agitation: 1.0,
      flicker: 0.35,
    });
    return intensity;
  }

  update(dt, elapsed, { playerPos, playerGroundY, isLightOn, isHidden, inSafeZone, onAlert, onCatch }) {
    if (!this.active) return;

    const sameFloor = Math.abs(this.group.position.y - playerGroundY) < 2.2;
    const dx = playerPos.x - this.group.position.x;
    const dz = playerPos.z - this.group.position.z;
    const horizDist = Math.hypot(dx, dz);

    let hunting = false;
    if (!inSafeZone && !isHidden) {
      if (this.forcedHunt) {
        hunting = true;
      } else if (sameFloor) {
        const detectDist = isLightOn ? 9.5 : 2.6;
        if (horizDist <= detectDist) {
          hunting = true;
        }
      }
    }

    this.isAlerted = hunting;
    if (hunting && !this.wasAlerted && elapsed - this.lastRaRaTime > 7.5) {
      this.triggerRaRa(elapsed);
      onAlert?.();
    }
    this.wasAlerted = hunting;

    let targetX;
    let targetY;
    let targetZ;
    let moveSpeed;

    if (hunting && sameFloor) {
      targetX = playerPos.x;
      targetY = playerGroundY;
      targetZ = playerPos.z;
      moveSpeed = this.forcedHunt ? this.chaseSpeed + 0.85 : this.chaseSpeed;
    } else {
      const wp = PATROL_WAYPOINTS[this.waypointIdx];
      targetX = wp.x;
      targetY = wp.y;
      targetZ = wp.z;
      moveSpeed = this.forcedHunt ? this.chaseSpeed + 0.6 : this.baseSpeed;

      const dWp = Math.hypot(
        targetX - this.group.position.x,
        targetY - this.group.position.y,
        targetZ - this.group.position.z
      );
      if (dWp < 0.45) {
        this.waypointIdx = (this.waypointIdx + 1) % PATROL_WAYPOINTS.length;
      }
    }

    const vx = targetX - this.group.position.x;
    const vy = targetY - this.group.position.y;
    const vz = targetZ - this.group.position.z;
    const dist = Math.hypot(vx, vy, vz);

    let actualSpeed = 0;
    if (dist > 0.02) {
      const step = Math.min(dist, moveSpeed * dt);
      actualSpeed = step / Math.max(dt, 0.001);
      this.group.position.x += (vx / dist) * step;
      this.group.position.y += (vy / dist) * step;
      this.group.position.z += (vz / dist) * step;

      if (Math.hypot(vx, vz) > 0.05) {
        this.group.rotation.y = Math.atan2(vx, vz);
      }
    }

    const rigMode = hunting
      ? horizDist < 3.4
        ? 'lunge'
        : 'run'
      : 'walk';

    this.rig.update(dt, elapsed, {
      mode: rigMode,
      moveSpeed: actualSpeed,
      lookTarget: playerPos,
      agitation: hunting ? 0.85 : 0.25,
      flicker: hunting && horizDist < 4.5 ? 0.18 : 0,
    });

    if (!isHidden && !inSafeZone && sameFloor && horizDist < 1.35) {
      onCatch?.();
    }
  }
}
