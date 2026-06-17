## 1. 架构设计

```mermaid
flowchart LR
    A["用户界面 (React)"] --> B["量子电路编辑器"]
    A --> C["布洛赫球面 3D 渲染"]
    A --> D["测量结果展示"]
    B --> E["量子模拟器引擎"]
    E --> F["复数运算模块"]
    E --> G["量子门矩阵库"]
    E --> H["张量积与矩阵乘法"]
    H --> I["量子态矢量计算"]
    I --> J["概率分布计算"]
    J --> D
    I --> K["布洛赫坐标转换"]
    K --> C
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript + Vite
- **样式方案**：TailwindCSS@3
- **状态管理**：Zustand
- **3D 渲染**：three@^0.160.0 + @react-three/fiber@^8.15.0 + @react-three/drei@^9.92.0 + @react-three/postprocessing@^2.16.0
- **UI 图标**：lucide-react@^0.400.0
- **拖拽实现**：原生 HTML5 Drag & Drop API
- **后端**：纯前端实现，量子计算模拟器直接在浏览器端运行（无需后端服务）
- **初始化工具**：vite-init（react-ts 模板）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 主工作区，包含量子电路编辑器、布洛赫球面、测量结果面板 |

## 4. 数据模型与核心类型

### 4.1 量子计算核心类型

```typescript
// 复数类型
interface Complex {
  re: number;
  im: number;
}

// 量子态矢量
type StateVector = Complex[];

// 量子门类型
type GateType = 'H' | 'X' | 'Y' | 'Z' | 'CNOT' | 'T' | 'S' | 'RX' | 'RY' | 'RZ';

// 量子门定义
interface Gate {
  id: string;
  type: GateType;
  name: string;
  symbol: string;
  description: string;
  matrix: Complex[][];
  numQubits: number;
}

// 电路中的量子门实例
interface GateInstance {
  id: string;
  gateType: GateType;
  qubitIndex: number;
  controlQubit?: number;
  column: number;
  angle?: number;
}

// 量子电路
interface QuantumCircuit {
  numQubits: number;
  gates: GateInstance[];
}

// 布洛赫球坐标
interface BlochVector {
  x: number;
  y: number;
  z: number;
}

// 测量结果
interface MeasurementResult {
  probabilities: { [key: string]: number };
  stateVector: StateVector;
  blochVectors: BlochVector[];
}
```

### 4.2 应用状态 (Zustand Store)

```typescript
interface AppState {
  circuit: QuantumCircuit;
  selectedGateId: string | null;
  isAnimating: boolean;
  measurementResult: MeasurementResult | null;
  setNumQubits: (n: number) => void;
  addGate: (gate: GateInstance) => void;
  removeGate: (id: string) => void;
  updateGate: (id: string, updates: Partial<GateInstance>) => void;
  resetCircuit: () => void;
  runSimulation: () => void;
  selectGate: (id: string | null) => void;
}
```

## 5. 项目文件结构

```
src/
├── components/
│   ├── GateToolbar/        # 量子门工具栏
│   ├── CircuitCanvas/      # 电路画布编辑器
│   ├── BlochSphere/        # 布洛赫球面 3D 组件
│   ├── MeasurementPanel/   # 测量结果面板
│   └── InfoPanel/          # 信息提示面板
├── hooks/
│   └── useQuantumSimulator.ts  # 量子模拟器 Hook
├── store/
│   └── useAppStore.ts      # Zustand 状态管理
├── utils/
│   ├── quantum/
│   │   ├── complex.ts      # 复数运算
│   │   ├── gates.ts        # 量子门矩阵定义
│   │   ├── matrix.ts       # 矩阵运算
│   │   └── simulator.ts    # 量子态模拟器
│   └── bloch.ts            # 布洛赫坐标转换
├── pages/
│   └── Workspace.tsx       # 主工作区页面
├── types/
│   └── quantum.ts          # TypeScript 类型定义
├── App.tsx
├── main.tsx
└── index.css
```

## 6. 核心算法说明

### 6.1 量子态初始化
|0⟩ 态：[1+0i, 0+0i]，多量子比特使用张量积扩展

### 6.2 量子门应用
- 单量子门：使用矩阵乘法 U|ψ⟩
- 多量子门（CNOT）：构建控制目标矩阵后乘法
- 张量积扩展：将单量子门扩展到整个系统希尔伯特空间

### 6.3 概率计算
测量概率 = |振幅|² = re² + im²

### 6.4 布洛赫球坐标转换
从密度矩阵 ρ = |ψ⟩⟨ψ| 提取 x = 2Re(ρ₀₁), y = 2Im(ρ₀₁), z = ρ₀₀ - ρ₁₁
