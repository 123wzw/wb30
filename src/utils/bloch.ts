import type { BlochVector, StateVector } from '@/types/quantum';
import type { Matrix } from './quantum/matrix';
import { partialTrace } from './quantum/simulator';

export const densityMatrixToBloch = (density: Matrix): BlochVector => {
  const rho00 = density[0][0];
  const rho01 = density[0][1];
  const rho10 = density[1][0];
  const rho11 = density[1][1];

  const x = 2 * rho01.re;
  const y = 2 * rho10.im;
  const z = rho00.re - rho11.re;

  const norm = Math.sqrt(x * x + y * y + z * z);
  if (norm < 1e-10) {
    return { x: 0, y: 0, z: 1 };
  }

  return {
    x: x / norm,
    y: y / norm,
    z: z / norm,
  };
};

export const stateToBlochVectors = (
  state: StateVector,
  numQubits: number
): BlochVector[] => {
  const vectors: BlochVector[] = [];
  for (let q = 0; q < numQubits; q++) {
    const density = partialTrace(state, q, numQubits);
    vectors.push(densityMatrixToBloch(density));
  }
  return vectors;
};

export const lerpBloch = (a: BlochVector, b: BlochVector, t: number): BlochVector => {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
};
