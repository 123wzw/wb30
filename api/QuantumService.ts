import type {
  Complex,
  QuantumCircuit,
  StateVector,
  BlochVector,
  GateInstance,
  DensityMatrix,
  NoiseConfig,
} from '../src/types/quantum';
import {
  createComplex,
  complexMagnitudeSq,
  complexAdd,
  complexMul,
  complexConjugate,
} from '../src/utils/quantum/complex';
import { getGateMatrix } from '../src/utils/quantum/gates';
import {
  createIdentity,
  kronMany,
  applyMatrixToVector,
  createMatrix,
  tensorProduct,
  type Matrix,
} from '../src/utils/quantum/matrix';
import { densityMatrixToBloch } from '../src/utils/bloch';
import { sessionManager } from './SessionManager';

const getBit = (value: number, position: number, numQubits: number): number => {
  return (value >> (numQubits - 1 - position)) & 1;
};

const setBit = (
  value: number,
  position: number,
  bit: number,
  numQubits: number
): number => {
  const mask = 1 << (numQubits - 1 - position);
  return (value & ~mask) | (bit << (numQubits - 1 - position));
};

const initializeState = (numQubits: number): StateVector => {
  const size = 1 << numQubits;
  const state: StateVector = new Array(size);
  for (let i = 0; i < size; i++) {
    state[i] = createComplex(0, 0);
  }
  state[0] = createComplex(1, 0);
  return state;
};

const expandSingleQubitGate = (
  gateMatrix: Matrix,
  targetQubit: number,
  numQubits: number
): Matrix => {
  const matrices: Matrix[] = [];
  for (let i = 0; i < numQubits; i++) {
    matrices.push(i === targetQubit ? gateMatrix : createIdentity(2));
  }
  return kronMany(...matrices);
};

const applyTwoQubitGateToVector = (
  gate: GateInstance,
  gateMatrix: Matrix,
  state: StateVector,
  numQubits: number,
  sessionId: string,
  checkInterval: number = 256
): StateVector => {
  const size = 1 << numQubits;
  const result: StateVector = new Array(size);
  for (let i = 0; i < size; i++) {
    result[i] = createComplex(0, 0);
  }

  const control = gate.controlQubit ?? gate.qubitIndex;
  const target = gate.targetQubit ?? gate.qubitIndex + 1;

  for (let i = 0; i < size; i++) {
    if (i % checkInterval === 0 && sessionManager.isAborted(sessionId)) {
      throw new Error('Computation aborted');
    }

    const cBit = getBit(i, control, numQubits);
    const tBit = getBit(i, target, numQubits);
    const gateIdx = cBit * 2 + tBit;

    for (let k = 0; k < 4; k++) {
      const coeff = gateMatrix[k][gateIdx];
      if (coeff.re === 0 && coeff.im === 0) continue;

      const newCBit = Math.floor(k / 2);
      const newTBit = k % 2;
      let newIdx = i;
      newIdx = setBit(newIdx, control, newCBit, numQubits);
      newIdx = setBit(newIdx, target, newTBit, numQubits);

      const prevReal = result[newIdx].re;
      const prevImag = result[newIdx].im;
      const sReal = state[i].re;
      const sImag = state[i].im;
      result[newIdx] = createComplex(
        prevReal + coeff.re * sReal - coeff.im * sImag,
        prevImag + coeff.re * sImag + coeff.im * sReal
      );
    }
  }

  return result;
};

const stateToDensityMatrix = (stateVector: StateVector): DensityMatrix => {
  const n = stateVector.length;
  const rho: DensityMatrix = createMatrix(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      rho[i][j] = complexMul(stateVector[i], complexConjugate(stateVector[j]));
    }
  }
  return rho;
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

const applyUnitaryToDensityMatrix = (
  rho: DensityMatrix,
  U: Matrix
): DensityMatrix => {
  const Udagger = conjugateTranspose(U);
  const Urho = matrixMultiply(U, rho);
  return matrixMultiply(Urho, Udagger);
};

const applyKrausOperators = (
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

const getBitFlipKraus = (p: number): Matrix[] => {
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

const getPhaseFlipKraus = (p: number): Matrix[] => {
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

const getDepolarizingKraus = (p: number): Matrix[] => {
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

const getAmplitudeDampingKraus = (gamma: number): Matrix[] => {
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

const getPhaseDampingKraus = (gamma: number): Matrix[] => {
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

const getThermalRelaxationKraus = (
  t1: number,
  t2: number,
  gateTime: number
): Matrix[] => {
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

const expandKrausToSystem = (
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

const applyNoiseToDensityMatrix = (
  rho: DensityMatrix,
  krausOps: Matrix[],
  targetQubit: number,
  numQubits: number
): DensityMatrix => {
  const expandedOps = expandKrausToSystem(krausOps, targetQubit, numQubits);
  return applyKrausOperators(rho, expandedOps);
};

const applyMeasurementError = (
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
        Math.pow(1 - errorRate, sameCount) * Math.pow(errorRate, flipCount);

      result[targetKey] += baseProb * errorProb;
    }
  }

  return result;
};

const partialTraceDensity = (
  rho: DensityMatrix,
  targetQubit: number,
  numQubits: number,
  sessionId: string
): Matrix => {
  const density: Matrix = [
    [createComplex(0, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(0, 0)],
  ];
  const size = 1 << numQubits;

  for (let i = 0; i < size; i++) {
    if (i % 256 === 0 && sessionManager.isAborted(sessionId)) {
      throw new Error('Computation aborted');
    }

    for (let j = 0; j < size; j++) {
      let sameOther = true;
      for (let q = 0; q < numQubits; q++) {
        if (q === targetQubit) continue;
        if (getBit(i, q, numQubits) !== getBit(j, q, numQubits)) {
          sameOther = false;
          break;
        }
      }
      if (!sameOther) continue;

      const iBit = getBit(i, targetQubit, numQubits);
      const jBit = getBit(j, targetQubit, numQubits);
      density[iBit][jBit] = complexAdd(density[iBit][jBit], rho[i][j]);
    }
  }

  return density;
};

const partialTrace = (
  state: StateVector,
  targetQubit: number,
  numQubits: number,
  sessionId: string
): Matrix => {
  const density: Matrix = [
    [createComplex(0, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(0, 0)],
  ];
  const size = 1 << numQubits;

  for (let i = 0; i < size; i++) {
    if (i % 256 === 0 && sessionManager.isAborted(sessionId)) {
      throw new Error('Computation aborted');
    }

    for (let j = 0; j < size; j++) {
      let sameOther = true;
      for (let q = 0; q < numQubits; q++) {
        if (q === targetQubit) continue;
        if (getBit(i, q, numQubits) !== getBit(j, q, numQubits)) {
          sameOther = false;
          break;
        }
      }
      if (!sameOther) continue;

      const iBit = getBit(i, targetQubit, numQubits);
      const jBit = getBit(j, targetQubit, numQubits);

      const conjRe = state[j].re;
      const conjIm = -state[j].im;
      density[iBit][jBit] = createComplex(
        density[iBit][jBit].re + state[i].re * conjRe - state[i].im * conjIm,
        density[iBit][jBit].im + state[i].re * conjIm + state[i].im * conjRe
      );
    }
  }

  return density;
};

export interface SimulationResult {
  stateVector: StateVector;
  probabilities: { [key: string]: number };
  blochVectors: BlochVector[];
}

const simulateCircuitNoiseless = (
  circuit: QuantumCircuit,
  sessionId: string
): SimulationResult => {
  let state = initializeState(circuit.numQubits);

  const gatesByColumn = new Map<number, GateInstance[]>();
  for (const gate of circuit.gates) {
    const col = gatesByColumn.get(gate.column) ?? [];
    col.push(gate);
    gatesByColumn.set(gate.column, col);
  }

  const columns = Array.from(gatesByColumn.keys()).sort((a, b) => a - b);

  for (const col of columns) {
    if (sessionManager.isAborted(sessionId)) {
      throw new Error('Computation aborted');
    }

    const colGates = gatesByColumn.get(col) ?? [];
    for (const gate of colGates) {
      if (sessionManager.isAborted(sessionId)) {
        throw new Error('Computation aborted');
      }

      const gateMatrix = getGateMatrix(gate.gateType);

      if (gate.gateType === 'CNOT' || gate.gateType === 'SWAP') {
        state = applyTwoQubitGateToVector(
          gate,
          gateMatrix,
          state,
          circuit.numQubits,
          sessionId
        );
      } else {
        const expanded = expandSingleQubitGate(
          gateMatrix,
          gate.qubitIndex,
          circuit.numQubits
        );
        state = applyMatrixToVector(expanded, state);
      }
    }
  }

  if (sessionManager.isAborted(sessionId)) {
    throw new Error('Computation aborted');
  }

  const probabilities: { [key: string]: number } = {};
  const numQubits = circuit.numQubits;
  for (let i = 0; i < state.length; i++) {
    if (i % 1024 === 0 && sessionManager.isAborted(sessionId)) {
      throw new Error('Computation aborted');
    }
    const binary = i.toString(2).padStart(numQubits, '0');
    probabilities[binary] = complexMagnitudeSq(state[i]);
  }

  const blochVectors: BlochVector[] = [];
  for (let q = 0; q < circuit.numQubits; q++) {
    if (sessionManager.isAborted(sessionId)) {
      throw new Error('Computation aborted');
    }
    const density = partialTrace(state, q, circuit.numQubits, sessionId);
    blochVectors.push(densityMatrixToBloch(density));
  }

  return {
    stateVector: state,
    probabilities,
    blochVectors,
  };
};

const simulateCircuitWithNoise = (
  circuit: QuantumCircuit,
  noiseConfig: NoiseConfig,
  sessionId: string
): SimulationResult => {
  const numQubits = circuit.numQubits;
  const state = initializeState(numQubits);
  let rho = stateToDensityMatrix(state);

  const gatesByColumn = new Map<number, GateInstance[]>();
  for (const gate of circuit.gates) {
    const col = gatesByColumn.get(gate.column) ?? [];
    col.push(gate);
    gatesByColumn.set(gate.column, col);
  }

  const columns = Array.from(gatesByColumn.keys()).sort((a, b) => a - b);

  for (const col of columns) {
    if (sessionManager.isAborted(sessionId)) {
      throw new Error('Computation aborted');
    }

    const colGates = gatesByColumn.get(col) ?? [];
    for (const gate of colGates) {
      if (sessionManager.isAborted(sessionId)) {
        throw new Error('Computation aborted');
      }

      const gateMatrix = getGateMatrix(gate.gateType);
      let expandedGate: Matrix;

      if (gate.gateType === 'CNOT' || gate.gateType === 'SWAP') {
        const stateVec = new Array(rho.length).fill(null).map(() => createComplex(0, 0));
        for (let i = 0; i < rho.length; i++) {
          stateVec[i] = { ...rho[i][i] };
        }
        const newStateVec = applyTwoQubitGateToVector(
          gate,
          gateMatrix,
          stateVec as StateVector,
          numQubits,
          sessionId
        );
        rho = stateToDensityMatrix(newStateVec);
      } else {
        expandedGate = expandSingleQubitGate(gateMatrix, gate.qubitIndex, numQubits);
        rho = applyUnitaryToDensityMatrix(rho, expandedGate);
      }

      const isTwoQubit = gate.gateType === 'CNOT' || gate.gateType === 'SWAP';
      const fidelity = isTwoQubit
        ? noiseConfig.twoQubitGateFidelity
        : noiseConfig.singleQubitGateFidelity;
      const depolProb = 1 - fidelity;

      if (depolProb > 0 && noiseConfig.depolarizingProb > 0) {
        const qubits = isTwoQubit
          ? [gate.controlQubit ?? gate.qubitIndex, gate.targetQubit ?? gate.qubitIndex + 1]
          : [gate.qubitIndex];
        for (const q of qubits) {
          const kraus = getDepolarizingKraus(
            Math.min(depolProb, noiseConfig.depolarizingProb)
          );
          rho = applyNoiseToDensityMatrix(rho, kraus, q, numQubits);
        }
      }

      if (noiseConfig.amplitudeDampingProb > 0) {
        const qubits = isTwoQubit
          ? [gate.controlQubit ?? gate.qubitIndex, gate.targetQubit ?? gate.qubitIndex + 1]
          : [gate.qubitIndex];
        for (const q of qubits) {
          const kraus = getAmplitudeDampingKraus(noiseConfig.amplitudeDampingProb);
          rho = applyNoiseToDensityMatrix(rho, kraus, q, numQubits);
        }
      }

      if (noiseConfig.phaseDampingProb > 0) {
        const qubits = isTwoQubit
          ? [gate.controlQubit ?? gate.qubitIndex, gate.targetQubit ?? gate.qubitIndex + 1]
          : [gate.qubitIndex];
        for (const q of qubits) {
          const kraus = getPhaseDampingKraus(noiseConfig.phaseDampingProb);
          rho = applyNoiseToDensityMatrix(rho, kraus, q, numQubits);
        }
      }

      if (noiseConfig.bitFlipProb > 0) {
        const qubits = isTwoQubit
          ? [gate.controlQubit ?? gate.qubitIndex, gate.targetQubit ?? gate.qubitIndex + 1]
          : [gate.qubitIndex];
        for (const q of qubits) {
          const kraus = getBitFlipKraus(noiseConfig.bitFlipProb);
          rho = applyNoiseToDensityMatrix(rho, kraus, q, numQubits);
        }
      }

      if (noiseConfig.phaseFlipProb > 0) {
        const qubits = isTwoQubit
          ? [gate.controlQubit ?? gate.qubitIndex, gate.targetQubit ?? gate.qubitIndex + 1]
          : [gate.qubitIndex];
        for (const q of qubits) {
          const kraus = getPhaseFlipKraus(noiseConfig.phaseFlipProb);
          rho = applyNoiseToDensityMatrix(rho, kraus, q, numQubits);
        }
      }

      if (noiseConfig.t1Time > 0 && noiseConfig.t2Time > 0 && noiseConfig.gateTime > 0) {
        const qubits = isTwoQubit
          ? [gate.controlQubit ?? gate.qubitIndex, gate.targetQubit ?? gate.qubitIndex + 1]
          : [gate.qubitIndex];
        for (const q of qubits) {
          const kraus = getThermalRelaxationKraus(
            noiseConfig.t1Time,
            noiseConfig.t2Time,
            noiseConfig.gateTime
          );
          rho = applyNoiseToDensityMatrix(rho, kraus, q, numQubits);
        }
      }
    }
  }

  if (sessionManager.isAborted(sessionId)) {
    throw new Error('Computation aborted');
  }

  const size = rho.length;
  const stateVector: StateVector = new Array(size);
  for (let i = 0; i < size; i++) {
    stateVector[i] = createComplex(Math.sqrt(Math.max(0, rho[i][i].re)), 0);
  }

  let probabilities: { [key: string]: number } = {};
  for (let i = 0; i < size; i++) {
    if (i % 1024 === 0 && sessionManager.isAborted(sessionId)) {
      throw new Error('Computation aborted');
    }
    const binary = i.toString(2).padStart(numQubits, '0');
    probabilities[binary] = Math.max(0, rho[i][i].re);
  }

  if (noiseConfig.measurementErrorRate > 0) {
    probabilities = applyMeasurementError(probabilities, noiseConfig.measurementErrorRate);
  }

  const blochVectors: BlochVector[] = [];
  for (let q = 0; q < numQubits; q++) {
    if (sessionManager.isAborted(sessionId)) {
      throw new Error('Computation aborted');
    }
    const density = partialTraceDensity(rho, q, numQubits, sessionId);
    blochVectors.push(densityMatrixToBloch(density));
  }

  return {
    stateVector,
    probabilities,
    blochVectors,
  };
};

export const simulateCircuitSession = async (
  circuit: QuantumCircuit,
  sessionId: string,
  noiseConfig?: NoiseConfig
): Promise<SimulationResult> => {
  console.log(
    `[QuantumService] Starting simulation for session ${sessionId}, ${circuit.numQubits} qubits, ${circuit.gates.length} gates, noise: ${noiseConfig?.enabled ? 'enabled' : 'disabled'}`
  );

  const startTime = performance.now();
  let result: SimulationResult;

  if (noiseConfig && noiseConfig.enabled) {
    result = simulateCircuitWithNoise(circuit, noiseConfig, sessionId);
  } else {
    result = simulateCircuitNoiseless(circuit, sessionId);
  }

  const duration = performance.now() - startTime;
  console.log(
    `[QuantumService] Simulation completed for session ${sessionId} in ${duration.toFixed(2)}ms`
  );

  return result;
};
