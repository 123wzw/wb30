export interface Complex {
  re: number;
  im: number;
}

export type StateVector = Complex[];

export type DensityMatrix = Complex[][];

export type GateType =
  | 'H'
  | 'X'
  | 'Y'
  | 'Z'
  | 'CNOT'
  | 'T'
  | 'S'
  | 'TDG'
  | 'SDG'
  | 'SWAP';

export type NoiseType =
  | 'depolarizing'
  | 'amplitude_damping'
  | 'phase_damping'
  | 'bit_flip'
  | 'phase_flip'
  | 'bit_phase_flip'
  | 'thermal_relaxation';

export interface NoiseChannel {
  type: NoiseType;
  probability: number;
}

export interface NoiseConfig {
  enabled: boolean;
  singleQubitGateFidelity: number;
  twoQubitGateFidelity: number;
  t1Time: number;
  t2Time: number;
  gateTime: number;
  measurementErrorRate: number;
  bitFlipProb: number;
  phaseFlipProb: number;
  depolarizingProb: number;
  amplitudeDampingProb: number;
  phaseDampingProb: number;
}

export const DEFAULT_NOISE_CONFIG: NoiseConfig = {
  enabled: false,
  singleQubitGateFidelity: 0.999,
  twoQubitGateFidelity: 0.98,
  t1Time: 100000,
  t2Time: 50000,
  gateTime: 50,
  measurementErrorRate: 0.01,
  bitFlipProb: 0.001,
  phaseFlipProb: 0.001,
  depolarizingProb: 0.001,
  amplitudeDampingProb: 0.001,
  phaseDampingProb: 0.001,
};

export interface GateDefinition {
  type: GateType;
  name: string;
  symbol: string;
  description: string;
  color: string;
  numQubits: number;
}

export interface GateInstance {
  id: string;
  gateType: GateType;
  qubitIndex: number;
  controlQubit?: number;
  targetQubit?: number;
  column: number;
}

export interface QuantumCircuit {
  numQubits: number;
  gates: GateInstance[];
}

export interface BlochVector {
  x: number;
  y: number;
  z: number;
}

export interface MeasurementResult {
  probabilities: { [key: string]: number };
  stateVector: StateVector;
  blochVectors: BlochVector[];
}
