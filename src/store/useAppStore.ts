import { create } from 'zustand';
import type { GateInstance, MeasurementResult, NoiseConfig, QuantumCircuit } from '@/types/quantum';
import { DEFAULT_NOISE_CONFIG } from '@/types/quantum';
import { quantumApi } from '@/utils/api/quantumApi';

interface AppState {
  circuit: QuantumCircuit;
  selectedGateId: string | null;
  measurementResult: MeasurementResult | null;
  selectedQubitIndex: number;
  isLoading: boolean;
  lastError: string | null;
  noiseConfig: NoiseConfig;
  noisePanelOpen: boolean;
  setNumQubits: (n: number) => Promise<void>;
  addGate: (gate: GateInstance) => Promise<void>;
  removeGate: (id: string) => Promise<void>;
  resetCircuit: () => Promise<void>;
  runSimulation: () => Promise<void>;
  selectGate: (id: string | null) => void;
  setSelectedQubitIndex: (index: number) => void;
  clearError: () => void;
  updateNoiseConfig: (config: Partial<NoiseConfig>) => void;
  setNoisePanelOpen: (open: boolean) => void;
  resetNoiseConfig: () => void;
}

const defaultCircuit: QuantumCircuit = {
  numQubits: 2,
  gates: [],
};

export const useAppStore = create<AppState>((set, get) => ({
  circuit: defaultCircuit,
  selectedGateId: null,
  measurementResult: null,
  selectedQubitIndex: 0,
  isLoading: false,
  lastError: null,
  noiseConfig: { ...DEFAULT_NOISE_CONFIG },
  noisePanelOpen: false,

  setNumQubits: async (n: number) => {
    const { circuit } = get();
    const filteredGates = circuit.gates.filter(
      (g) => g.qubitIndex < n && (g.controlQubit === undefined || g.controlQubit < n)
    );
    const newCircuit = { numQubits: n, gates: filteredGates };
    set({
      circuit: newCircuit,
      selectedQubitIndex: 0,
    });
    await get().runSimulation();
  },

  addGate: async (gate: GateInstance) => {
    const { circuit } = get();
    const newGates = circuit.gates.filter(
      (g) => !(g.column === gate.column && g.qubitIndex === gate.qubitIndex)
    );
    newGates.push(gate);
    const newCircuit = { ...circuit, gates: newGates };
    set({
      circuit: newCircuit,
    });
    await get().runSimulation();
  },

  removeGate: async (id: string) => {
    const { circuit } = get();
    const newGates = circuit.gates.filter((g) => g.id !== id);
    const newCircuit = { ...circuit, gates: newGates };
    set({
      circuit: newCircuit,
      selectedGateId: null,
    });
    await get().runSimulation();
  },

  resetCircuit: async () => {
    const { circuit } = get();
    const newCircuit = { ...circuit, gates: [] };
    set({
      circuit: newCircuit,
      selectedGateId: null,
    });
    await get().runSimulation();
  },

  runSimulation: async () => {
    const { circuit, noiseConfig } = get();
    set({ isLoading: true, lastError: null });

    try {
      const result = await quantumApi.simulate(circuit, noiseConfig, () => {
        set({ isLoading: true });
      });

      if (result !== null) {
        set({
          measurementResult: result,
          isLoading: false,
          lastError: null,
        });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('[Store] Simulation failed:', error);
      set({
        isLoading: false,
        lastError: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },

  selectGate: (id: string | null) => set({ selectedGateId: id }),

  setSelectedQubitIndex: (index: number) => set({ selectedQubitIndex: index }),

  clearError: () => set({ lastError: null }),

  updateNoiseConfig: (config: Partial<NoiseConfig>) => {
    const { noiseConfig } = get();
    const newConfig = { ...noiseConfig, ...config };
    set({ noiseConfig: newConfig });
  },

  setNoisePanelOpen: (open: boolean) => set({ noisePanelOpen: open }),

  resetNoiseConfig: () => set({ noiseConfig: { ...DEFAULT_NOISE_CONFIG } }),
}));
