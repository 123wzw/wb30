import type { Complex, GateInstance, QuantumCircuit, StateVector } from '@/types/quantum';
import { complexMagnitudeSq, createComplex, ONE, ZERO } from './complex';
import { getGateMatrix } from './gates';
import { applyMatrixToVector, createIdentity, kronMany, tensorProduct, type Matrix } from './matrix';

const initializeState = (numQubits: number): StateVector => {
  const size = 1 << numQubits;
  const state: StateVector = Array.from({ length: size }, () => createComplex(0, 0));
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

const getBit = (value: number, position: number, numQubits: number): number => {
  return (value >> (numQubits - 1 - position)) & 1;
};

const setBit = (value: number, position: number, bit: number, numQubits: number): number => {
  const mask = 1 << (numQubits - 1 - position);
  return (value & ~mask) | (bit << (numQubits - 1 - position));
};

const applyTwoQubitGate = (
  gate: GateInstance,
  gateMatrix: Matrix,
  state: StateVector,
  numQubits: number
): StateVector => {
  const size = 1 << numQubits;
  const result: StateVector = Array.from({ length: size }, () => createComplex(0, 0));
  const control = gate.controlQubit ?? gate.qubitIndex;
  const target = gate.targetQubit ?? gate.qubitIndex + 1;

  for (let i = 0; i < size; i++) {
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

export const simulateCircuit = (circuit: QuantumCircuit): StateVector => {
  let state = initializeState(circuit.numQubits);
  const gatesByColumn = new Map<number, GateInstance[]>();

  for (const gate of circuit.gates) {
    const col = gatesByColumn.get(gate.column) ?? [];
    col.push(gate);
    gatesByColumn.set(gate.column, col);
  }

  const columns = Array.from(gatesByColumn.keys()).sort((a, b) => a - b);

  for (const col of columns) {
    const colGates = gatesByColumn.get(col) ?? [];
    for (const gate of colGates) {
      const gateMatrix = getGateMatrix(gate.gateType);

      if (gate.gateType === 'CNOT' || gate.gateType === 'SWAP') {
        state = applyTwoQubitGate(gate, gateMatrix, state, circuit.numQubits);
      } else {
        const expanded = expandSingleQubitGate(gateMatrix, gate.qubitIndex, circuit.numQubits);
        state = applyMatrixToVector(expanded, state);
      }
    }
  }

  return state;
};

export const calculateProbabilities = (state: StateVector): { [key: string]: number } => {
  const result: { [key: string]: number } = {};
  const numQubits = Math.log2(state.length);
  for (let i = 0; i < state.length; i++) {
    const binary = i.toString(2).padStart(numQubits, '0');
    result[binary] = complexMagnitudeSq(state[i]);
  }
  return result;
};

export const indexToBinary = (index: number, numQubits: number): string => {
  return index.toString(2).padStart(numQubits, '0');
};

export const partialTrace = (
  state: StateVector,
  targetQubit: number,
  numQubits: number
): Matrix => {
  const density: Matrix = Array.from({ length: 2 }, () =>
    Array.from({ length: 2 }, () => createComplex(0, 0))
  );
  const size = 1 << numQubits;

  for (let i = 0; i < size; i++) {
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
