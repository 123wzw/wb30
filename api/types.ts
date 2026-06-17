import type { Complex, GateInstance, QuantumCircuit, BlochVector, StateVector, GateType, NoiseConfig } from '../src/types/quantum';

export type { Complex, GateInstance, QuantumCircuit, BlochVector, StateVector, GateType, NoiseConfig };

export interface SimulationRequest {
  circuit: QuantumCircuit;
  requestId: string;
  noiseConfig?: NoiseConfig;
}

export interface SimulationResponse {
  success: boolean;
  requestId: string;
  data?: {
    probabilities: { [key: string]: number };
    stateVector: StateVector;
    blochVectors: BlochVector[];
  };
  error?: string;
}

export interface SessionContext {
  sessionId: string;
  createdAt: number;
  lastAccessed: number;
  isComputing: boolean;
  currentRequestId: string | null;
  abortController: AbortController | null;
}

declare module 'express-session' {
  interface SessionData {
    contextId?: string;
  }
}
