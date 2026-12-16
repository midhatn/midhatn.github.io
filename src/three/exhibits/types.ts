import type * as THREE from 'three';

export interface ExhibitState {
  /** 0..1 entrance progress for the active project */
  reveal: number;
  /** 0..1 local progress inside the project's scroll segment */
  local: number;
  /** global scroll progress through the 6 exhibits, 0..1 */
  progress: number;
  /** pointer in -1..1 (smoothed by WorkScene) */
  pointerX: number;
  pointerY: number;
}

export interface Exhibit {
  root: THREE.Group;
  /** Called every frame while the exhibit is active. t = elapsed seconds, dt = delta seconds. */
  update: (t: number, dt: number, state: ExhibitState) => void;
  /** Optional one-time setup after root is added to the scene. */
  mount?: (scene: THREE.Scene) => void;
  dispose?: () => void;
}

export type ExhibitFactory = (accent: string) => Exhibit;
