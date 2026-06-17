import React from 'react';
import { BarChart3, Info, Play } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { complexFormat } from '@/utils/quantum/complex';
import { getGateDefinition } from '@/utils/quantum/gates';

export const MeasurementPanel: React.FC = () => {
  const { measurementResult, selectedGateId, circuit, isLoading, addGate, resetCircuit, setNumQubits } = useAppStore();

  const selectedGate = circuit.gates.find((g) => g.id === selectedGateId);
  const selectedGateDef = selectedGate ? getGateDefinition(selectedGate.gateType) : null;

  const probabilities = measurementResult?.probabilities || {};
  const stateVector = measurementResult?.stateVector || [];
  const probEntries = Object.entries(probabilities).sort(([a], [b]) => a.localeCompare(b));

  const maxProb = Math.max(...probEntries.map(([, p]) => p), 0.001);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-white/10">
        <h2 className="text-sm font-bold text-white/90 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-[#ff9500] animate-pulse" />
          量子态测量结果
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div>
          <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3 flex items-center gap-2">
            <BarChart3 size={14} />
            概率分布
          </h3>
          <div className="space-y-2">
            {probEntries.map(([state, prob]) => {
              const percentage = (prob * 100).toFixed(2);
              return (
                <div key={state} className="group">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-mono text-white/80">|{state}⟩</span>
                    <span className="text-sm font-mono text-[#00ff88]">{percentage}%</span>
                  </div>
                  <div className="h-6 rounded-md bg-white/5 overflow-hidden relative">
                    <div
                      className="h-full rounded-md transition-all duration-500 ease-out relative"
                      style={{
                        width: `${(prob / maxProb) * 100}%`,
                        background: `linear-gradient(90deg, #00d4ff44, #00ff8888, #9d4edd88)`,
                      }}
                    >
                      <div
                        className="absolute inset-0 opacity-50"
                        style={{
                          background: `linear-gradient(90deg, transparent, #ffffff22, transparent)`,
                          animation: 'shimmer 2s infinite',
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3">
            量子态矢量
          </h3>
          <div className="bg-black/30 rounded-lg p-3 border border-white/10 max-h-40 overflow-y-auto">
            <div className="space-y-1">
              {stateVector.map((amp, idx) => {
                const numQubits = Math.log2(stateVector.length);
                const binary = idx.toString(2).padStart(numQubits, '0');
                return (
                  <div key={idx} className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-white/50 w-16">|{binary}⟩:</span>
                    <span className="text-[#00d4ff]">{complexFormat(amp, 4)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Info size={14} />
            量子门说明
          </h3>
          {selectedGate && selectedGateDef ? (
            <div
              className="rounded-xl p-4 border backdrop-blur-sm"
              style={{
                background: `${selectedGateDef.color}11`,
                borderColor: `${selectedGateDef.color}44`,
              }}
            >
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center text-xl font-bold"
                  style={{
                    backgroundColor: `${selectedGateDef.color}22`,
                    color: selectedGateDef.color,
                    border: `1px solid ${selectedGateDef.color}66`,
                    boxShadow: `0 0 15px ${selectedGateDef.color}44`,
                  }}
                >
                  {selectedGateDef.symbol}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{selectedGateDef.name}</div>
                  <div className="text-xs text-white/50" style={{ color: selectedGateDef.color }}>
                    {selectedGateDef.type} Gate
                  </div>
                </div>
              </div>
              <p className="text-xs text-white/70 leading-relaxed">
                {selectedGateDef.description}
              </p>
            </div>
          ) : (
            <div className="rounded-xl p-4 border border-white/10 bg-white/5 text-center">
              <p className="text-xs text-white/50">点击电路中的量子门查看详细说明</p>
            </div>
          )}
        </div>

        <div>
          <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3">
            快速示例
          </h3>
          <div className="space-y-2">
            <ExampleButton
              name="叠加态 (H)"
              desc="创建量子叠加态 |+⟩"
              disabled={isLoading}
              onClick={async () => {
                await resetCircuit();
                await addGate({
                  id: `demo-${Date.now()}`,
                  gateType: 'H',
                  qubitIndex: 0,
                  column: 0,
                });
              }}
            />
            <ExampleButton
              name="贝尔态 (H + CNOT)"
              desc="创建两量子比特纠缠态"
              disabled={isLoading}
              onClick={async () => {
                await setNumQubits(2);
                await resetCircuit();
                await addGate({
                  id: `demo-h-${Date.now()}`,
                  gateType: 'H',
                  qubitIndex: 0,
                  column: 0,
                });
                await addGate({
                  id: `demo-cnot-${Date.now()}`,
                  gateType: 'CNOT',
                  qubitIndex: 1,
                  controlQubit: 0,
                  targetQubit: 1,
                  column: 1,
                });
              }}
            />
            <ExampleButton
              name="泡利翻转 (X)"
              desc="翻转 |0⟩ → |1⟩"
              disabled={isLoading}
              onClick={async () => {
                await resetCircuit();
                await addGate({
                  id: `demo-x-${Date.now()}`,
                  gateType: 'X',
                  qubitIndex: 0,
                  column: 0,
                });
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const ExampleButton: React.FC<{ name: string; desc: string; onClick: () => void; disabled?: boolean }> = ({
  name,
  desc,
  onClick,
  disabled = false,
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className="w-full text-left rounded-lg p-3 bg-white/5 border border-white/10 hover:bg-white/10 hover:border-[#00d4ff]/40 transition-all duration-200 group disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white/5 disabled:hover:border-white/10"
  >
    <div className="flex items-center gap-2">
      <Play size={12} className="text-[#00d4ff] opacity-0 group-hover:opacity-100 transition-opacity" />
      <span className="text-sm font-medium text-white/90">{name}</span>
    </div>
    <p className="text-xs text-white/50 mt-0.5 ml-5">{desc}</p>
  </button>
);
