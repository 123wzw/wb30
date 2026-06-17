import React, { useState, useRef, useEffect } from 'react';
import { X, Trash2, RotateCcw, Plus, Minus, Loader2, AlertCircle } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getGateDefinition } from '@/utils/quantum/gates';
import type { GateInstance, GateType } from '@/types/quantum';

const COLUMN_WIDTH = 90;
const ROW_HEIGHT = 80;
const GATE_SIZE = 60;

export const CircuitCanvas: React.FC = () => {
  const {
    circuit,
    addGate,
    removeGate,
    resetCircuit,
    selectedGateId,
    selectGate,
    setNumQubits,
    setSelectedQubitIndex,
    selectedQubitIndex,
    isLoading,
    lastError,
    clearError,
  } = useAppStore();

  const canvasRef = useRef<HTMLDivElement>(null);
  const [hoveredCell, setHoveredCell] = useState<{ qubit: number; column: number } | null>(null);
  const [draggedGateType, setDraggedGateType] = useState<GateType | null>(null);

  const maxColumns = Math.max(
    8,
    ...circuit.gates.map((g) => g.column + 1)
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragEnterCell = (qubit: number, column: number, e: React.DragEvent) => {
    e.preventDefault();
    setHoveredCell({ qubit, column });
    const gateType = e.dataTransfer.types.includes('gateType')
      ? (e.dataTransfer.getData('gateType') as GateType)
      : null;
    if (gateType) setDraggedGateType(gateType);
  };

  const handleDragLeaveCell = () => {
    setHoveredCell(null);
  };

  const handleDropCell = async (qubit: number, column: number, e: React.DragEvent) => {
    e.preventDefault();
    const gateType = e.dataTransfer.getData('gateType') as GateType;
    setHoveredCell(null);
    setDraggedGateType(null);

    if (!gateType) return;

    const gateDef = getGateDefinition(gateType);
    if (!gateDef) return;

    const newGate: GateInstance = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      gateType,
      qubitIndex: qubit,
      column,
    };

    if (gateDef.numQubits === 2) {
      if (qubit > 0) {
        newGate.controlQubit = qubit - 1;
        newGate.targetQubit = qubit;
      } else if (circuit.numQubits > 1) {
        newGate.controlQubit = qubit;
        newGate.targetQubit = qubit + 1;
      }
    }

    await addGate(newGate);
  };

  const handleGateRightClick = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    await removeGate(id);
  };

  const handleGateClick = (gate: GateInstance, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedGateId === gate.id) {
      selectGate(null);
    } else {
      selectGate(gate.id);
    }
  };

  const handleResetClick = async () => {
    await resetCircuit();
  };

  const handleNumQubitsDecrease = async () => {
    await setNumQubits(Math.max(1, circuit.numQubits - 1));
  };

  const handleNumQubitsIncrease = async () => {
    await setNumQubits(Math.min(5, circuit.numQubits + 1));
  };

  const handleGateDeleteClick = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await removeGate(id);
  };

  useEffect(() => {
    useAppStore.getState().runSimulation();
  }, []);

  const getGateAtPosition = (qubit: number, column: number): GateInstance | undefined => {
    return circuit.gates.find((g) => g.qubitIndex === qubit && g.column === column);
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-gradient-to-br from-[#0a0e27] via-[#0d1230] to-[#0a0e27] overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div className="flex items-center gap-4">
          <h2 className="text-sm font-bold text-white/90 flex items-center gap-2">
            <span className={`inline-block w-2 h-2 rounded-full ${isLoading ? 'bg-[#ff9500]' : 'bg-[#00ff88]'} animate-pulse`} />
            量子电路编辑器
            {isLoading && (
              <span className="flex items-center gap-1 text-xs text-[#ff9500] font-normal">
                <Loader2 size={12} className="animate-spin" />
                计算中...
              </span>
            )}
          </h2>
          <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
            <button
              onClick={handleNumQubitsDecrease}
              className="w-7 h-7 rounded-md flex items-center justify-center text-white/70 hover:bg-white/10 hover:text-white transition-colors disabled:opacity-50"
              disabled={circuit.numQubits <= 1 || isLoading}
            >
              <Minus size={14} />
            </button>
            <span className="text-sm text-white/80 px-2 min-w-[60px] text-center font-mono">
              {circuit.numQubits} 量子比特
            </span>
            <button
              onClick={handleNumQubitsIncrease}
              className="w-7 h-7 rounded-md flex items-center justify-center text-white/70 hover:bg-white/10 hover:text-white transition-colors disabled:opacity-50"
              disabled={circuit.numQubits >= 5 || isLoading}
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {lastError && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 text-xs" onClick={clearError}>
              <AlertCircle size={12} />
              计算错误 - 点击重试
            </div>
          )}
          <button
            onClick={handleResetClick}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white hover:border-white/20 transition-all text-sm disabled:opacity-50"
            disabled={isLoading}
          >
            <RotateCcw size={14} className={isLoading ? 'animate-spin' : ''} />
            重置电路
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6" ref={canvasRef}>
        <div
          className="relative mx-auto"
          style={{
            width: `${maxColumns * COLUMN_WIDTH + 100}px`,
            minWidth: '100%',
          }}
        >
          <div className="absolute left-0 top-0 bottom-0 w-20 flex flex-col">
            {Array.from({ length: circuit.numQubits }).map((_, i) => (
              <div
                key={i}
                className={`flex items-center justify-center cursor-pointer transition-colors ${
                  selectedQubitIndex === i
                    ? 'text-[#00d4ff]'
                    : 'text-white/60 hover:text-white/80'
                }`}
                style={{ height: ROW_HEIGHT }}
                onClick={() => setSelectedQubitIndex(i)}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs">q</span>
                  <span className="font-mono font-bold text-sm">{i}</span>
                </div>
              </div>
            ))}
          </div>

          <div
            className="relative ml-20"
            style={{ width: `${maxColumns * COLUMN_WIDTH}px` }}
          >
            {Array.from({ length: circuit.numQubits }).map((_, qubitIdx) => (
              <div
                key={`wire-${qubitIdx}`}
                className="absolute left-0 right-0"
                style={{
                  top: qubitIdx * ROW_HEIGHT + ROW_HEIGHT / 2 - 1,
                  height: 2,
                  background: `linear-gradient(90deg, transparent 0%, ${
                    selectedQubitIndex === qubitIdx ? '#00d4ff88' : '#ffffff33'
                  } 10%, ${
                    selectedQubitIndex === qubitIdx ? '#00d4ff88' : '#ffffff33'
                  } 90%, transparent 100%)`,
                }}
              />
            ))}

            {Array.from({ length: circuit.numQubits }).map((_, qubitIdx) =>
              Array.from({ length: maxColumns }).map((_, colIdx) => {
                const gate = getGateAtPosition(qubitIdx, colIdx);
                const gateDef = gate ? getGateDefinition(gate.gateType) : null;
                const isHovered =
                  hoveredCell?.qubit === qubitIdx && hoveredCell?.column === colIdx;
                const isSelected = gate && selectedGateId === gate.id;

                return (
                  <div
                    key={`cell-${qubitIdx}-${colIdx}`}
                    className={`absolute transition-all duration-200 ${
                      isHovered ? 'bg-white/5' : ''
                    }`}
                    style={{
                      left: colIdx * COLUMN_WIDTH,
                      top: qubitIdx * ROW_HEIGHT,
                      width: COLUMN_WIDTH,
                      height: ROW_HEIGHT,
                    }}
                    onDragOver={handleDragOver}
                    onDragEnter={(e) => handleDragEnterCell(qubitIdx, colIdx, e)}
                    onDragLeave={handleDragLeaveCell}
                    onDrop={(e) => handleDropCell(qubitIdx, colIdx, e)}
                    onClick={() => selectGate(null)}
                  >
                    {isHovered && (
                      <div
                        className="absolute inset-2 rounded-lg border-2 border-dashed animate-pulse"
                        style={{
                          borderColor: '#00d4ff66',
                          background: '#00d4ff11',
                        }}
                      />
                    )}

                    {gate && gateDef && (
                      <div
                        className={`absolute flex items-center justify-center cursor-pointer rounded-xl transition-all duration-300 ${
                          isSelected ? 'scale-110 z-10' : 'hover:scale-105'
                        }`}
                        style={{
                          left: (COLUMN_WIDTH - GATE_SIZE) / 2,
                          top: (ROW_HEIGHT - GATE_SIZE) / 2,
                          width: GATE_SIZE,
                          height: GATE_SIZE,
                          background: `${gateDef.color}22`,
                          border: `2px solid ${isSelected ? '#ffffff' : gateDef.color}`,
                          boxShadow: isSelected
                            ? `0 0 30px ${gateDef.color}aa, 0 0 60px ${gateDef.color}44`
                            : `0 0 15px ${gateDef.color}44`,
                          backdropFilter: 'blur(4px)',
                        }}
                        onClick={(e) => handleGateClick(gate, e)}
                        onContextMenu={(e) => handleGateRightClick(gate.id, e)}
                      >
                        <span
                          className="font-bold text-xl"
                          style={{ color: gateDef.color }}
                        >
                          {gateDef.symbol}
                        </span>
                        {isSelected && (
                          <button
                            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500/90 flex items-center justify-center text-white hover:bg-red-500 transition-colors shadow-lg disabled:opacity-50"
                            onClick={(e) => handleGateDeleteClick(e, gate.id)}
                            disabled={isLoading}
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {circuit.gates.map((gate) => {
              if (
                gate.gateType !== 'CNOT' ||
                gate.controlQubit === undefined ||
                gate.targetQubit === undefined
              )
                return null;

              const minQubit = Math.min(gate.controlQubit, gate.targetQubit);
              const maxQubit = Math.max(gate.controlQubit, gate.targetQubit);
              const gateDef = getGateDefinition(gate.gateType);

              return (
                <div key={`cnot-line-${gate.id}`}>
                  <div
                    className="absolute"
                    style={{
                      left: gate.column * COLUMN_WIDTH + COLUMN_WIDTH / 2 - 2,
                      top: minQubit * ROW_HEIGHT + ROW_HEIGHT / 2,
                      width: 4,
                      height: (maxQubit - minQubit) * ROW_HEIGHT,
                      background: gateDef?.color || '#00d4ff',
                      boxShadow: `0 0 10px ${gateDef?.color || '#00d4ff'}88`,
                      borderRadius: 2,
                    }}
                  />
                  <div
                    className="absolute rounded-full"
                    style={{
                      left: gate.column * COLUMN_WIDTH + COLUMN_WIDTH / 2 - 8,
                      top: gate.controlQubit * ROW_HEIGHT + ROW_HEIGHT / 2 - 8,
                      width: 16,
                      height: 16,
                      background: gateDef?.color || '#00d4ff',
                      boxShadow: `0 0 15px ${gateDef?.color || '#00d4ff'}aa`,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
