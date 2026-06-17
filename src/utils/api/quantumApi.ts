import { v4 as uuidv4 } from 'uuid';
import type { QuantumCircuit, MeasurementResult, NoiseConfig } from '@/types/quantum';
import type { SimulationResponse } from '../../../api/types';

interface PendingRequest {
  requestId: string;
  abortController: AbortController;
  timestamp: number;
}

class QuantumApiClient {
  private pendingRequest: PendingRequest | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private lastResponseId: string | null = null;
  private DEBOUNCE_DELAY = 150;

  public async simulate(
    circuit: QuantumCircuit,
    noiseConfig?: NoiseConfig,
    onProgress?: () => void
  ): Promise<MeasurementResult | null> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    return new Promise((resolve, reject) => {
      this.debounceTimer = setTimeout(async () => {
        try {
          const result = await this.executeSimulation(circuit, noiseConfig, onProgress);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      }, this.DEBOUNCE_DELAY);
    });
  }

  private async executeSimulation(
    circuit: QuantumCircuit,
    noiseConfig?: NoiseConfig,
    onProgress?: () => void
  ): Promise<MeasurementResult | null> {
    if (this.pendingRequest) {
      console.log(`[QuantumApi] Cancelling previous request: ${this.pendingRequest.requestId}`);
      this.pendingRequest.abortController.abort('New request initiated');
    }

    const requestId = uuidv4();
    const abortController = new AbortController();
    
    this.pendingRequest = {
      requestId,
      abortController,
      timestamp: Date.now(),
    };

    try {
      onProgress?.();
      
      const body: { circuit: QuantumCircuit; requestId: string; noiseConfig?: NoiseConfig } = {
        circuit,
        requestId,
      };
      if (noiseConfig && noiseConfig.enabled) {
        body.noiseConfig = noiseConfig;
      }

      const response = await fetch('/api/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        signal: abortController.signal,
        body: JSON.stringify(body),
      });

      if (abortController.signal.aborted) {
        console.log(`[QuantumApi] Request ${requestId} was aborted`);
        return null;
      }

      const data: SimulationResponse = await response.json();

      if (!data.success) {
        if (data.error === 'Request aborted by newer request') {
          console.log(`[QuantumApi] Request ${requestId} aborted on server`);
          return null;
        }
        throw new Error(data.error || 'Simulation failed');
      }

      if (data.requestId !== requestId) {
        console.log(`[QuantumApi] Ignoring stale response ${data.requestId}, expecting ${requestId}`);
        return null;
      }

      if (this.lastResponseId && this.lastResponseId !== requestId) {
        const pendingReq = this.pendingRequest;
        if (pendingReq && pendingReq.requestId !== requestId) {
          console.log(`[QuantumApi] Request ${requestId} is older than current ${pendingReq.requestId}, ignoring`);
          return null;
        }
      }

      this.lastResponseId = requestId;
      console.log(`[QuantumApi] Request ${requestId} completed successfully`);

      if (!data.data) {
        throw new Error('No data in response');
      }

      return {
        probabilities: data.data.probabilities,
        stateVector: data.data.stateVector,
        blochVectors: data.data.blochVectors,
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        console.log(`[QuantumApi] Request ${requestId} aborted by client`);
        return null;
      }
      throw error;
    } finally {
      if (this.pendingRequest?.requestId === requestId) {
        this.pendingRequest = null;
      }
    }
  }

  public cancelAll(): void {
    if (this.pendingRequest) {
      this.pendingRequest.abortController.abort('Cancelled by user');
      this.pendingRequest = null;
    }
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  public hasPendingRequest(): boolean {
    return this.pendingRequest !== null;
  }
}

export const quantumApi = new QuantumApiClient();
