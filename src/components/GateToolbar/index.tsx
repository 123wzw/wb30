import React from 'react';
import { GATE_DEFINITIONS } from '@/utils/quantum/gates';
import type { GateType } from '@/types/quantum';

interface GateCardProps {
  type: GateType;
  name: string;
  symbol: string;
  color: string;
  description: string;
}

const GateCard: React.FC<GateCardProps> = ({ type, name, symbol, color, description }) => {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('gateType', type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className="group relative cursor-grab active:cursor-grabbing rounded-xl p-3 border border-white/10 bg-white/5 backdrop-blur-sm hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:scale-105 hover:shadow-lg"
      style={{
        boxShadow: `0 0 20px ${color}22`,
      }}
      title={description}
    >
      <div
        className="w-12 h-12 mx-auto mb-2 rounded-lg flex items-center justify-center text-xl font-bold transition-all duration-300 group-hover:scale-110"
        style={{
          backgroundColor: `${color}22`,
          color: color,
          border: `1px solid ${color}66`,
          boxShadow: `0 0 15px ${color}44`,
        }}
      >
        {symbol}
      </div>
      <div className="text-center text-xs font-medium text-white/80">{name}</div>
      <div
        className="absolute inset-x-0 -bottom-px h-px mx-auto opacity-0 group-hover:opacity-100 transition-opacity"
        style={{
          background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
          width: '80%',
        }}
      />
    </div>
  );
};

export const GateToolbar: React.FC = () => {
  const singleQubitGates = GATE_DEFINITIONS.filter((g) => g.numQubits === 1);
  const twoQubitGates = GATE_DEFINITIONS.filter((g) => g.numQubits === 2);

  return (
    <div className="w-56 flex-shrink-0 h-full bg-gradient-to-b from-[#0d1230] to-[#0a0e27] border-r border-white/10 flex flex-col">
      <div className="p-4 border-b border-white/10">
        <h2 className="text-sm font-bold text-white/90 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-[#00d4ff] animate-pulse" />
          量子门工具箱
        </h2>
        <p className="text-xs text-white/50 mt-1">拖拽到电路上使用</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-6">
        <div>
          <h3 className="text-xs font-semibold text-[#00d4ff] mb-2 uppercase tracking-wider">单比特门</h3>
          <div className="grid grid-cols-2 gap-2">
            {singleQubitGates.map((gate) => (
              <GateCard
                key={gate.type}
                type={gate.type}
                name={gate.name}
                symbol={gate.symbol}
                color={gate.color}
                description={gate.description}
              />
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#9d4edd] mb-2 uppercase tracking-wider">多比特门</h3>
          <div className="grid grid-cols-2 gap-2">
            {twoQubitGates.map((gate) => (
              <GateCard
                key={gate.type}
                type={gate.type}
                name={gate.name}
                symbol={gate.symbol}
                color={gate.color}
                description={gate.description}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="p-3 border-t border-white/10 bg-black/20">
        <div className="text-xs text-white/40 space-y-1">
          <p>💡 提示：</p>
          <p className="pl-2">• 拖拽量子门到量子比特线路</p>
          <p className="pl-2">• 点击量子门查看详情</p>
          <p className="pl-2">• 右键删除量子门</p>
        </div>
      </div>
    </div>
  );
};
