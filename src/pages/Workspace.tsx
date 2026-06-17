import React from 'react';
import { Atom, Activity } from 'lucide-react';
import { GateToolbar } from '@/components/GateToolbar';
import { CircuitCanvas } from '@/components/CircuitCanvas';
import { BlochSphere } from '@/components/BlochSphere';
import { MeasurementPanel } from '@/components/MeasurementPanel';
import { NoisePanel } from '@/components/NoisePanel';
import { useAppStore } from '@/store/useAppStore';

export const Workspace: React.FC = () => {
  const { noiseConfig, noisePanelOpen, setNoisePanelOpen } = useAppStore();

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0a0e27] overflow-hidden">
      <header className="h-14 flex-shrink-0 border-b border-white/10 flex items-center justify-between px-6 bg-gradient-to-r from-[#0d1230] via-[#0a0e27] to-[#0d1230]">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#00d4ff] to-[#9d4edd] flex items-center justify-center">
              <Atom size={20} className="text-white" />
            </div>
            <div className="absolute -inset-1 rounded-xl bg-gradient-to-br from-[#00d4ff] to-[#9d4edd] opacity-30 blur-lg animate-pulse" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-wide">
              Quantum Lab
            </h1>
            <p className="text-xs text-white/50 -mt-0.5">
              量子计算在线可视化模拟器
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setNoisePanelOpen(!noisePanelOpen)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all duration-300 ${
              noiseConfig.enabled
                ? 'bg-[#ff9500]/15 border-[#ff9500]/40 text-[#ff9500] shadow-[0_0_12px_rgba(255,149,0,0.2)]'
                : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10 hover:text-white/70'
            }`}
          >
            <Activity size={14} />
            <span className="text-xs">
              {noiseConfig.enabled ? '噪声已启用' : '噪声注入'}
            </span>
            {noiseConfig.enabled && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff9500] animate-pulse" />
            )}
          </button>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
            <span className="w-2 h-2 rounded-full bg-[#00ff88] animate-pulse" />
            <span className="text-xs text-white/70">模拟器就绪</span>
          </div>
          <div className="text-xs text-white/40 hidden md:block">
            拖拽量子门 · 实时计算 · 3D 可视化
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <GateToolbar />

        <div className="flex-1 flex flex-col overflow-hidden">
          <CircuitCanvas />
        </div>

        <div className="w-80 flex-shrink-0 border-l border-white/10 bg-gradient-to-b from-[#0d1230] to-[#0a0e27] flex flex-col overflow-hidden">
          <BlochSphere />
          <div className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          <div className="flex-1 overflow-hidden">
            <MeasurementPanel />
          </div>
        </div>
      </div>

      <NoisePanel />

      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 20% 20%, rgba(0, 212, 255, 0.08), transparent 40%),
            radial-gradient(circle at 80% 80%, rgba(157, 78, 221, 0.08), transparent 40%)
          `,
        }}
      />
    </div>
  );
};
