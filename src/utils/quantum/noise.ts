import type { Complex, DensityMatrix } from '@/types/quantum';
import { createComplex, complexAdd, complexMul, complexConjugate, complexScale } from './complex';
import type { Matrix } from './matrix';
import { createMatrix, tensorProduct, createIdentity } from './matrix';

export const stateToDensityMatrix = (stateVector: Complex[]): DensityMatrix => {
  const n = stateVector.length;
  const rho: DensityMatrix = createMatrix(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      rho[i][j] = complexMul(stateVector[i], complexConjugate(stateVector[j]));
    }
  }
  return rho;
};

export const densityMatrixToStateVector = (rho: DensityMatrix): Complex[] => {
  const n = rho.length;
  const stateVector: Complex[] = [];
  for (let i = 0; i < n; i++) {
    stateVector.push(createComplex(Math.sqrt(Math.max(0, rho[i][i].re)), 0));
  }
  return stateVector;
};

export const applyKrausOperators = (
  rho: DensityMatrix,
  krausOps: Matrix[]
): DensityMatrix => {
  const n = rho.length;
  const result: DensityMatrix = createMatrix(n, n);
  
  for (const K of krausOps) {
    const Kdagger = conjugateTranspose(K);
    const Krho = matrixMultiply(K, rho);
    const KrhoKdagger = matrixMultiply(Krho, Kdagger);
    
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        result[i][j] = complexAdd(result[i][j], KrhoKdagger[i][j]);
      }
    }
  }
  
  return result;
};

const conjugateTranspose = (m: Matrix): Matrix => {
  const rows = m.length;
  const cols = m[0].length;
  const result: Matrix = createMatrix(cols, rows);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      result[j][i] = complexConjugate(m[i][j]);
    }
  }
  return result;
};

const matrixMultiply = (a: Matrix, b: Matrix): Matrix => {
  const rows = a.length;
  const cols = b[0].length;
  const inner = b.length;
  const result: Matrix = createMatrix(rows, cols);
  
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let sum = createComplex(0, 0);
      for (let k = 0; k < inner; k++) {
        sum = complexAdd(sum, complexMul(a[i][k], b[k][j]));
      }
      result[i][j] = sum;
    }
  }
  
  return result;
};

export const getBitFlipKraus = (p: number): Matrix[] => {
  const I = [
    [createComplex(Math.sqrt(1 - p), 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(Math.sqrt(1 - p), 0)],
  ];
  const X = [
    [createComplex(0, 0), createComplex(Math.sqrt(p), 0)],
    [createComplex(Math.sqrt(p), 0), createComplex(0, 0)],
  ];
  return [I, X];
};

export const getPhaseFlipKraus = (p: number): Matrix[] => {
  const I = [
    [createComplex(Math.sqrt(1 - p), 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(Math.sqrt(1 - p), 0)],
  ];
  const Z = [
    [createComplex(Math.sqrt(p), 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(-Math.sqrt(p), 0)],
  ];
  return [I, Z];
};

export const getBitPhaseFlipKraus = (p: number): Matrix[] => {
  const I = [
    [createComplex(Math.sqrt(1 - p), 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(Math.sqrt(1 - p), 0)],
  ];
  const Y = [
    [createComplex(0, 0), createComplex(0, -Math.sqrt(p))],
    [createComplex(0, Math.sqrt(p)), createComplex(0, 0)],
  ];
  return [I, Y];
};

export const getDepolarizingKraus = (p: number): Matrix[] => {
  const sqrtPOver4 = Math.sqrt(p / 4);
  const sqrt1MinusP = Math.sqrt(1 - p);
  
  const I = [
    [createComplex(sqrt1MinusP, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(sqrt1MinusP, 0)],
  ];
  const X = [
    [createComplex(0, 0), createComplex(sqrtPOver4, 0)],
    [createComplex(sqrtPOver4, 0), createComplex(0, 0)],
  ];
  const Y = [
    [createComplex(0, 0), createComplex(0, -sqrtPOver4)],
    [createComplex(0, sqrtPOver4), createComplex(0, 0)],
  ];
  const Z = [
    [createComplex(sqrtPOver4, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(-sqrtPOver4, 0)],
  ];
  return [I, X, Y, Z];
};

export const getAmplitudeDampingKraus = (gamma: number): Matrix[] => {
  const E0 = [
    [createComplex(1, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(Math.sqrt(1 - gamma), 0)],
  ];
  const E1 = [
    [createComplex(0, 0), createComplex(Math.sqrt(gamma), 0)],
    [createComplex(0, 0), createComplex(0, 0)],
  ];
  return [E0, E1];
};

export const getPhaseDampingKraus = (gamma: number): Matrix[] => {
  const E0 = [
    [createComplex(1, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(Math.sqrt(1 - gamma), 0)],
  ];
  const E1 = [
    [createComplex(0, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(Math.sqrt(gamma), 0)],
  ];
  return [E0, E1];
};

export const getThermalRelaxationKraus = (t1: number, t2: number, gateTime: number): Matrix[] => {
  const gamma1 = 1 - Math.exp(-gateTime / t1);
  const gamma2 = 1 - Math.exp(-gateTime / t2);
  const gammaPhi = Math.max(0, gamma2 - gamma1 / 2);
  
  const E0 = [
    [createComplex(Math.sqrt(1 - gamma1), 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(Math.sqrt(1 - gammaPhi), 0)],
  ];
  const E1 = [
    [createComplex(0, 0), createComplex(Math.sqrt(gamma1), 0)],
    [createComplex(0, 0), createComplex(0, 0)],
  ];
  const E2 = [
    [createComplex(1, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(Math.sqrt(gammaPhi), 0)],
  ];
  return [E0, E1, E2];
};

export const expandNoiseToSystem = (
  krausOps: Matrix[],
  targetQubit: number,
  numQubits: number
): Matrix[] => {
  const expandedOps: Matrix[] = [];
  
  for (const K of krausOps) {
    const matrices: Matrix[] = [];
    for (let i = 0; i < numQubits; i++) {
      matrices.push(i === targetQubit ? K : createIdentity(2));
    }
    
    let expanded = matrices[0];
    for (let i = 1; i < matrices.length; i++) {
      expanded = tensorProduct(expanded, matrices[i]);
    }
    expandedOps.push(expanded);
  }
  
  return expandedOps;
};

export const applyNoiseToQubit = (
  rho: DensityMatrix,
  krausOps: Matrix[],
  targetQubit: number,
  numQubits: number
): DensityMatrix => {
  const expandedOps = expandNoiseToSystem(krausOps, targetQubit, numQubits);
  return applyKrausOperators(rho, expandedOps);
};

export const applyMeasurementError = (
  probabilities: { [key: string]: number },
  errorRate: number
): { [key: string]: number } => {
  const result: { [key: string]: number } = {};
  const keys = Object.keys(probabilities);
  
  for (const key of keys) {
    result[key] = 0;
  }
  
  for (const key of keys) {
    const baseProb = probabilities[key];
    const numBits = key.length;
    
    for (const targetKey of keys) {
      let flipCount = 0;
      for (let i = 0; i < numBits; i++) {
        if (key[i] !== targetKey[i]) flipCount++;
      }
      
      const sameCount = numBits - flipCount;
      const errorProb =
        Math.pow(1 - errorRate, sameCount) *
        Math.pow(errorRate, flipCount);
      
      result[targetKey] += baseProb * errorProb;
    }
  }
  
  return result;
};
