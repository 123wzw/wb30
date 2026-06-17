import React, { useCallback } from 'react';
import {
  Activity,
  X,
  RotateCcw,
  Zap,
  Thermometer,
  Gauge,
  Radio,
  Shield,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import type { NoiseConfig } from '@/types/quantum';
import { DEFAULT_NOISE_CONFIG } from '@/types/quantum';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  icon: React.ReactNode;
  unit?: string;
  description?: string;
  onChange: (v: number) => void;
  disabled?: boolean;
}

const NoiseSlider: React.FC<SliderProps> = ({
  label,
  value,
  min,
  max,
  step,
  icon,
  unit,
  description,
  onChange,
  disabled,
}) => {
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className={`space-y-1.5 ${disabled ? 'opacity-40' : ''}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-[#ff9500]/70">{icon}</span>
          <span className="text-xs font-medium text-white/80">{label}</span>
        </div>
        <span className="text-xs font-mono text-[#ff9500] tabular-nums">
          {value < 0.01 && value > 0 ? value.toExponential(2) : value.toFixed(step < 1 ? (step < 0.01 ? 4 : 2) : 0)}
          {unit && <span className="text-white/40 ml-0.5">{unit}</span>}
        </span>
      </div>
      {description && (
        <p className="text-[10px] text-white/40 leading-tight">{description}</p>
      )}
      <div className="relative">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          disabled={disabled}
          className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-white/10
            [&::-webkit-slider-thumb]:appearance-none
            [&::-webkit-slider-thumb]:w-3.5
            [&::-webkit-slider-thumb]:h-3.5
            [&::-webkit-slider-thumb]:rounded-full
            [&::-webkit-slider-thumb]:bg-[#ff9500]
            [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(255,149,0,0.5)]
            [&::-webkit-slider-thumb]:cursor-pointer
            [&::-webkit-slider-thumb]:border-2
            [&::-webkit-slider-thumb]:border-[#0a0e27]
            [&::-webkit-slider-thumb]:disabled:cursor-not-allowed"
          style={{
            background: `linear-gradient(to right, #ff9500 0%, #ff9500 ${percentage}%, rgba(255,255,255,0.1) ${percentage}%, rgba(255,255,255,0.1) 100%)`,
          }}
        />
      </div>
    </div>
  );
};

interface PresetButtonProps {
  name: string;
  desc: string;
  config: Partial<NoiseConfig>;
}

const PRESETS: PresetButtonProps[] = [
  {
    name: '理想环境',
    desc: '无噪声',
    config: { ...DEFAULT_NOISE_CONFIG },
  },
  {
    name: 'IBM Brisbane',
    desc: 'Eagle r3 处理器',
    config: {
      enabled: true,
      singleQubitGateFidelity: 0.9992,
      twoQubitGateFidelity: 0.97,
      t1Time: 300000,
      t2Time: 150000,
      gateTime: 60,
      measurementErrorRate: 0.012,
      bitFlipProb: 0.0003,
      phaseFlipProb: 0.0003,
      depolarizingProb: 0.0005,
      amplitudeDampingProb: 0.001,
      phaseDampingProb: 0.002,
    },
  },
  {
    name: 'IBM Osaka',
    desc: 'Heron r1 处理器',
    config: {
      enabled: true,
      singleQubitGateFidelity: 0.9995,
      twoQubitGateFidelity: 0.985,
      t1Time: 500000,
      t2Time: 300000,
      gateTime: 40,
      measurementErrorRate: 0.008,
      bitFlipProb: 0.0002,
      phaseFlipProb: 0.0002,
      depolarizingProb: 0.0003,
      amplitudeDampingProb: 0.0005,
      phaseDampingProb: 0.001,
    },
  },
  {
    name: '高噪声环境',
    desc: '极端噪声测试',
    config: {
      enabled: true,
      singleQubitGateFidelity: 0.99,
      twoQubitGateFidelity: 0.90,
      t1Time: 50000,
      t2Time: 20000,
      gateTime: 200,
      measurementErrorRate: 0.05,
      bitFlipProb: 0.005,
      phaseFlipProb: 0.005,
      depolarizingProb: 0.01,
      amplitudeDampingProb: 0.01,
      phaseDampingProb: 0.01,
    },
  },
];

export const NoisePanel: React.FC = () => {
  const { noiseConfig, noisePanelOpen, updateNoiseConfig, setNoisePanelOpen, resetNoiseConfig, runSimulation } =
    useAppStore();

  const handleToggle = useCallback(() => {
    updateNoiseConfig({ enabled: !noiseConfig.enabled });
  }, [noiseConfig.enabled, updateNoiseConfig]);

  const handleApply = useCallback(async () => {
    await runSimulation();
  }, [runSimulation]);

  const handlePreset = useCallback(
    (preset: PresetButtonProps) => {
      updateNoiseConfig(preset.config);
    },
    [updateNoiseConfig]
  );

  const handleReset = useCallback(() => {
    resetNoiseConfig();
  }, [resetNoiseConfig]);

  if (!noisePanelOpen) return null;

  const disabled = !noiseConfig.enabled;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
        onClick={() => setNoisePanelOpen(false)}
      />
      <div className="fixed right-0 top-0 bottom-0 w-[380px] z-50 bg-gradient-to-b from-[#0d1230] to-[#0a0e27] border-l border-white/10 shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#ff9500]/15 flex items-center justify-center border border-[#ff9500]/30">
              <Activity size={16} className="text-[#ff9500]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white/90">噪声注入模块</h2>
              <p className="text-[10px] text-white/40">模拟真实量子硬件物理噪声</p>
            </div>
          </div>
          <button
            onClick={() => setNoisePanelOpen(false)}
            className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <X size={14} className="text-white/50" />
          </button>
        </div>

        <div className="p-5 border-b border-white/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-white/70">启用噪声模拟</span>
            <button
              onClick={handleToggle}
              className={`relative w-10 h-5.5 rounded-full transition-all duration-300 ${
                noiseConfig.enabled
                  ? 'bg-[#ff9500] shadow-[0_0_12px_rgba(255,149,0,0.4)]'
                  : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white transition-all duration-300 shadow-md ${
                  noiseConfig.enabled ? 'left-5' : 'left-0.5'
                }`}
                style={{ width: 18, height: 18, top: 2 }}
              />
            </button>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] text-white/40">
              {noiseConfig.enabled
                ? '⚠️ 噪声已启用 — 计算结果将包含物理噪声效应'
                : '当前为理想环境，不含任何噪声'}
            </p>
            {noiseConfig.enabled && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-[#ff9500]/10 border border-[#ff9500]/20">
                <Zap size={12} className="text-[#ff9500]" />
                <span className="text-[10px] text-[#ff9500]/80">
                  布洛赫球向量长度 &lt; 1 表示量子态纯度下降（混合态）
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div>
            <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Thermometer size={12} />
              退相干参数
            </h3>
            <div className="space-y-4">
              <NoiseSlider
                label="T₁ 弛豫时间"
                value={noiseConfig.t1Time}
                min={1000}
                max={1000000}
                step={1000}
                unit="ns"
                icon={<Thermometer size={12} />}
                description="能量弛豫：|1⟩ → |0⟩ 衰减时间"
                onChange={(v) => updateNoiseConfig({ t1Time: v })}
                disabled={disabled}
              />
              <NoiseSlider
                label="T₂ 去相位时间"
                value={noiseConfig.t2Time}
                min={500}
                max={500000}
                step={500}
                unit="ns"
                icon={<Thermometer size={12} />}
                description="相位相干性保持时间（T₂ ≤ 2T₁）"
                onChange={(v) => updateNoiseConfig({ t2Time: v })}
                disabled={disabled}
              />
              <NoiseSlider
                label="门执行时间"
                value={noiseConfig.gateTime}
                min={5}
                max={500}
                step={5}
                unit="ns"
                icon={<Gauge size={12} />}
                description="单次量子门操作耗时，影响退相干累积"
                onChange={(v) => updateNoiseConfig({ gateTime: v })}
                disabled={disabled}
              />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Shield size={12} />
              门保真度
            </h3>
            <div className="space-y-4">
              <NoiseSlider
                label="单量子比特门保真度"
                value={noiseConfig.singleQubitGateFidelity}
                min={0.95}
                max={1}
                step={0.0001}
                icon={<Shield size={12} />}
                description="H、X 等单比特门的执行精度"
                onChange={(v) => updateNoiseConfig({ singleQubitGateFidelity: v })}
                disabled={disabled}
              />
              <NoiseSlider
                label="双量子比特门保真度"
                value={noiseConfig.twoQubitGateFidelity}
                min={0.80}
                max={1}
                step={0.005}
                icon={<Shield size={12} />}
                description="CNOT、SWAP 等双比特门的执行精度"
                onChange={(v) => updateNoiseConfig({ twoQubitGateFidelity: v })}
                disabled={disabled}
              />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Radio size={12} />
              噪声通道
            </h3>
            <div className="space-y-4">
              <NoiseSlider
                label="退极化噪声"
                value={noiseConfig.depolarizingProb}
                min={0}
                max={0.1}
                step={0.0005}
                icon={<Radio size={12} />}
                description="均匀混合：以概率 p 将量子态推向完全混合态"
                onChange={(v) => updateNoiseConfig({ depolarizingProb: v })}
                disabled={disabled}
              />
              <NoiseSlider
                label="振幅阻尼"
                value={noiseConfig.amplitudeDampingProb}
                min={0}
                max={0.1}
                step={0.0005}
                icon={<Radio size={12} />}
                description="能量耗散：|1⟩ → |0⟩ 的概率衰减"
                onChange={(v) => updateNoiseConfig({ amplitudeDampingProb: v })}
                disabled={disabled}
              />
              <NoiseSlider
                label="相位阻尼"
                value={noiseConfig.phaseDampingProb}
                min={0}
                max={0.1}
                step={0.0005}
                icon={<Radio size={12} />}
                description="相位丢失：叠加态相位信息衰减"
                onChange={(v) => updateNoiseConfig({ phaseDampingProb: v })}
                disabled={disabled}
              />
              <NoiseSlider
                label="比特翻转"
                value={noiseConfig.bitFlipProb}
                min={0}
                max={0.1}
                step={0.0005}
                icon={<Radio size={12} />}
                description="以概率 p 将 |0⟩ ↔ |1⟩ 翻转"
                onChange={(v) => updateNoiseConfig({ bitFlipProb: v })}
                disabled={disabled}
              />
              <NoiseSlider
                label="相位翻转"
                value={noiseConfig.phaseFlipProb}
                min={0}
                max={0.1}
                step={0.0005}
                icon={<Radio size={12} />}
                description="以概率 p 对 |1⟩ 施加 Z 门（相位取反）"
                onChange={(v) => updateNoiseConfig({ phaseFlipProb: v })}
                disabled={disabled}
              />
            </div>
          </div>

          <div>
            <NoiseSlider
              label="测量错误率"
              value={noiseConfig.measurementErrorRate}
              min={0}
              max={0.2}
              step={0.005}
              icon={<Gauge size={12} />}
              description="读取量子比特状态时的误判概率"
              onChange={(v) => updateNoiseConfig({ measurementErrorRate: v })}
              disabled={disabled}
            />
          </div>

          <div>
            <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3">
              硬件预设
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => handlePreset(preset)}
                  className="text-left rounded-lg p-2.5 bg-white/5 border border-white/10 hover:bg-[#ff9500]/10 hover:border-[#ff9500]/30 transition-all duration-200"
                >
                  <span className="text-xs font-medium text-white/90 block">{preset.name}</span>
                  <span className="text-[10px] text-white/40">{preset.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-white/10 flex items-center gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-white/60 hover:bg-white/10 hover:text-white/80 transition-all"
          >
            <RotateCcw size={12} />
            重置
          </button>
          <button
            onClick={handleApply}
            disabled={!noiseConfig.enabled}
            className="flex-1 py-2 rounded-lg text-xs font-medium transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: noiseConfig.enabled
                ? 'linear-gradient(135deg, #ff9500, #ff6b00)'
                : 'rgba(255,255,255,0.05)',
              color: noiseConfig.enabled ? 'white' : 'rgba(255,255,255,0.3)',
              boxShadow: noiseConfig.enabled ? '0 0 20px rgba(255,149,0,0.3)' : 'none',
            }}
          >
            应用噪声参数
          </button>
        </div>
      </div>
    </>
  );
};
