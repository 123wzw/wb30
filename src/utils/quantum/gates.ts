import type { GateDefinition, GateType, Complex } from '@/types/quantum';
import { createComplex } from './complex';
import type { Matrix } from './matrix';

const SQRT2_INV = 1 / Math.sqrt(2);

export const GATE_MATRICES: Record<GateType, Matrix> = {
  H: [
    [createComplex(SQRT2_INV, 0), createComplex(SQRT2_INV, 0)],
    [createComplex(SQRT2_INV, 0), createComplex(-SQRT2_INV, 0)],
  ],
  X: [
    [createComplex(0, 0), createComplex(1, 0)],
    [createComplex(1, 0), createComplex(0, 0)],
  ],
  Y: [
    [createComplex(0, 0), createComplex(0, -1)],
    [createComplex(0, 1), createComplex(0, 0)],
  ],
  Z: [
    [createComplex(1, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(-1, 0)],
  ],
  T: [
    [createComplex(1, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(SQRT2_INV, SQRT2_INV)],
  ],
  S: [
    [createComplex(1, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(0, 1)],
  ],
  TDG: [
    [createComplex(1, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(SQRT2_INV, -SQRT2_INV)],
  ],
  SDG: [
    [createComplex(1, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(0, -1)],
  ],
  CNOT: [
    [createComplex(1, 0), createComplex(0, 0), createComplex(0, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(1, 0), createComplex(0, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(0, 0), createComplex(0, 0), createComplex(1, 0)],
    [createComplex(0, 0), createComplex(0, 0), createComplex(1, 0), createComplex(0, 0)],
  ],
  SWAP: [
    [createComplex(1, 0), createComplex(0, 0), createComplex(0, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(0, 0), createComplex(1, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(1, 0), createComplex(0, 0), createComplex(0, 0)],
    [createComplex(0, 0), createComplex(0, 0), createComplex(0, 0), createComplex(1, 0)],
  ],
};

export const GATE_DEFINITIONS: GateDefinition[] = [
  {
    type: 'H',
    name: 'Hadamard',
    symbol: 'H',
    description: '哈德玛门：创建量子叠加态，将 |0⟩ 转换为 (|0⟩+|1⟩)/√2',
    color: '#00d4ff',
    numQubits: 1,
  },
  {
    type: 'X',
    name: 'Pauli-X',
    symbol: 'X',
    description: '泡利-X门（量子NOT门）：翻转量子比特 |0⟩ ↔ |1⟩',
    color: '#ff6b6b',
    numQubits: 1,
  },
  {
    type: 'Y',
    name: 'Pauli-Y',
    symbol: 'Y',
    description: '泡利-Y门：绕布洛赫球Y轴旋转π弧度',
    color: '#ffd93d',
    numQubits: 1,
  },
  {
    type: 'Z',
    name: 'Pauli-Z',
    symbol: 'Z',
    description: '泡利-Z门：绕布洛赫球Z轴旋转π弧度，翻转相位',
    color: '#9d4edd',
    numQubits: 1,
  },
  {
    type: 'S',
    name: 'S Gate',
    symbol: 'S',
    description: 'S门：π/2相位门，绕Z轴旋转π/2',
    color: '#00ff88',
    numQubits: 1,
  },
  {
    type: 'T',
    name: 'T Gate',
    symbol: 'T',
    description: 'T门：π/4相位门，绕Z轴旋转π/4',
    color: '#ff9500',
    numQubits: 1,
  },
  {
    type: 'CNOT',
    name: 'CNOT',
    symbol: '⊕',
    description: '受控NOT门：当控制比特为|1⟩时翻转目标比特',
    color: '#00d4ff',
    numQubits: 2,
  },
  {
    type: 'SWAP',
    name: 'SWAP',
    symbol: '×',
    description: '交换门：交换两个量子比特的状态',
    color: '#ff6b6b',
    numQubits: 2,
  },
];

export const getGateDefinition = (type: GateType): GateDefinition | undefined =>
  GATE_DEFINITIONS.find((g) => g.type === type);

export const getGateMatrix = (type: GateType): Matrix => GATE_MATRICES[type];
