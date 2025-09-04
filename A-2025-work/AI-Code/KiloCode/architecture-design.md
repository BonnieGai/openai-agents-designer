# OpenAI Agents 可视化工作流设计器 - 技术架构设计

## 1. 项目概述

基于Vue3+TypeScript实现的可视化工作流编辑器，允许用户通过拖拽方式创建OpenAI Agents工作流，并实时生成Python代码。

## 2. 技术栈

### 核心框架
- **前端框架**: Vue 3.4+ with TypeScript
- **构建工具**: Vite 5.0+
- **工作流编辑器**: Vue Flow 1.35+
- **UI组件库**: Element Plus 2.4+
- **状态管理**: Pinia 2.1+
- **路由**: Vue Router 4.0+

### 开发工具
- **TypeScript**: 5.0+
- **ESLint**: 代码规范检查
- **Prettier**: 代码格式化
- **Sass**: CSS预处理器
- **Monaco Editor**: 代码编辑器（实时预览）

### 第三方库
- **Highlight.js**: 代码高亮
- **FileSaver.js**: 文件导出
- **UUID**: 唯一标识符生成
- **Lodash**: 工具函数库

## 3. 项目结构

```
openai-agents-workflow-designer/
├── public/
│   ├── icons/                      # 节点图标资源
│   └── index.html
├── src/
│   ├── components/                 # 通用组件
│   │   ├── CodeEditor/            # Monaco代码编辑器组件
│   │   ├── PropertyPanel/         # 属性配置面板
│   │   └── ComponentLibrary/      # 组件库面板
│   ├── views/                     # 页面视图
│   │   └── WorkflowDesigner/      # 主工作流设计器页面
│   ├── stores/                    # Pinia状态管理
│   │   ├── workflow.ts           # 工作流状态
│   │   ├── nodes.ts              # 节点管理
│   │   └── codeGen.ts            # 代码生成状态
│   ├── types/                     # TypeScript类型定义
│   │   ├── nodes.ts              # 节点类型定义
│   │   ├── workflow.ts           # 工作流类型定义
│   │   └── codeGen.ts            # 代码生成类型
│   ├── utils/                     # 工具函数
│   │   ├── codeGenerator.ts      # 代码生成器
│   │   ├── nodeFactory.ts        # 节点工厂
│   │   └── validation.ts         # 验证工具
│   ├── constants/                 # 常量定义
│   │   ├── nodeTypes.ts          # 节点类型常量
│   │   └── colors.ts             # 颜色主题
│   ├── assets/                    # 静态资源
│   ├── App.vue
│   └── main.ts
├── package.json
├── vite.config.ts
├── tsconfig.json
└── README.md
```

## 4. 核心组件架构

### 4.1 节点类型定义

```typescript
// 基础节点接口
interface BaseNode {
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  data: NodeData;
}

// 节点类型枚举
enum NodeType {
  AGENT = 'agent',
  RUNNER = 'runner',
  FUNCTION_TOOL = 'functionTool',
  GUARDRAIL = 'guardrail'
}

// Agent节点数据结构
interface AgentNodeData {
  name: string;
  instructions: string;
  handoffDescription?: string;
  outputType?: string;
  handoffs: string[]; // 关联的Agent ID数组
  tools: string[];    // 关联的Function Tool ID数组
}

// Runner节点数据结构
interface RunnerNodeData {
  input: string;
  isAsync: boolean;
  context?: Record<string, any>;
  connectedAgent?: string; // 连接的Agent ID
}

// Function Tool节点数据结构
interface FunctionToolNodeData {
  name: string;
  parameters: Parameter[];
  returnType: ReturnType;
  implementation: string;
}

// Guardrail节点数据结构
interface GuardrailNodeData {
  name: string;
  instructions: string;
  outputType: string;
  implementation: string;
}
```

### 4.2 连接关系设计

```typescript
// 连接类型
enum ConnectionType {
  HANDOFF = 'handoff',      // Agent -> Agent
  TOOL = 'tool',            // FunctionTool -> Agent
  EXECUTION = 'execution',   // Agent -> Runner
  GUARDRAIL = 'guardrail'   // Guardrail -> Agent
}

// 连接规则验证
interface ConnectionRule {
  sourceType: NodeType;
  targetType: NodeType;
  connectionType: ConnectionType;
  isValid: (source: BaseNode, target: BaseNode) => boolean;
}
```

## 5. 状态管理架构 (Pinia)

### 5.1 工作流状态管理

```typescript
// stores/workflow.ts
export const useWorkflowStore = defineStore('workflow', {
  state: () => ({
    nodes: [] as BaseNode[],
    edges: [] as Edge[],
    selectedNodeId: null as string | null,
    viewport: { x: 0, y: 0, zoom: 1 },
    isModified: false
  }),
  
  getters: {
    selectedNode: (state) => 
      state.nodes.find(node => node.id === state.selectedNodeId),
    
    getNodeConnections: (state) => (nodeId: string) =>
      state.edges.filter(edge => 
        edge.source === nodeId || edge.target === nodeId
      )
  },
  
  actions: {
    addNode(node: BaseNode) { /* 实现逻辑 */ },
    updateNode(nodeId: string, data: Partial<NodeData>) { /* 实现逻辑 */ },
    deleteNode(nodeId: string) { /* 实现逻辑 */ },
    connectNodes(sourceId: string, targetId: string, type: ConnectionType) { /* 实现逻辑 */ }
  }
});
```

### 5.2 代码生成状态管理

```typescript
// stores/codeGen.ts
export const useCodeGenStore = defineStore('codeGen', {
  state: () => ({
    generatedCode: '',
    isGenerating: false,
    lastGeneratedAt: null as Date | null,
    autoGenerate: true // 实时生成开关
  }),
  
  actions: {
    generateCode(workflow: WorkflowData): Promise<string> { /* 实现逻辑 */ },
    toggleAutoGenerate() { /* 实现逻辑 */ }
  }
});
```

## 6. 代码生成引擎设计

### 6.1 生成器核心架构

```typescript
// utils/codeGenerator.ts
export class OpenAIAgentsCodeGenerator {
  private workflow: WorkflowData;
  
  constructor(workflow: WorkflowData) {
    this.workflow = workflow;
  }
  
  // 主生成入口
  generate(): string {
    const imports = this.generateImports();
    const models = this.generatePydanticModels();
    const functions = this.generateFunctionTools();
    const guardrails = this.generateGuardrails();
    const agents = this.generateAgents();
    const runners = this.generateRunners();
    const main = this.generateMainFunction();
    
    return [imports, models, functions, guardrails, agents, runners, main]
      .filter(Boolean)
      .join('\n\n');
  }
  
  // 生成导入语句
  private generateImports(): string {
    const hasAsync = this.workflow.nodes.some(n => 
      n.type === 'runner' && n.data.isAsync
    );
    
    let imports = ['from agents import Agent, Runner'];
    
    if (this.hasFunctionTools()) {
      imports.push('from agents import function_tool');
    }
    
    if (this.hasGuardrails()) {
      imports.push('from agents import InputGuardrail, GuardrailFunctionOutput');
      imports.push('from pydantic import BaseModel');
    }
    
    if (hasAsync) {
      imports.push('import asyncio');
    }
    
    return imports.join('\n');
  }
  
  // 生成Function Tools
  private generateFunctionTools(): string {
    return this.workflow.nodes
      .filter(n => n.type === 'functionTool')
      .map(node => this.generateSingleFunctionTool(node))
      .join('\n\n');
  }
  
  // 生成单个Function Tool
  private generateSingleFunctionTool(node: BaseNode): string {
    const data = node.data as FunctionToolNodeData;
    const params = data.parameters
      .map(p => `${p.name}: ${p.type}`)
      .join(', ');
    
    return `@function_tool
def ${data.name}(${params}) -> ${data.returnType}:
    ${this.indentCode(data.implementation)}`;
  }
  
  // 生成Agents
  private generateAgents(): string {
    return this.workflow.nodes
      .filter(n => n.type === 'agent')
      .map(node => this.generateSingleAgent(node))
      .join('\n\n');
  }
  
  // 生成单个Agent
  private generateSingleAgent(node: BaseNode): string {
    const data = node.data as AgentNodeData;
    let agentCode = `${data.name.toLowerCase()}_agent = Agent(\n`;
    agentCode += `    name="${data.name}",\n`;
    agentCode += `    instructions="${data.instructions}"`;
    
    if (data.handoffDescription) {
      agentCode += `,\n    handoff_description="${data.handoffDescription}"`;
    }
    
    if (data.handoffs.length > 0) {
      const handoffNames = data.handoffs
        .map(id => this.getNodeName(id) + '_agent')
        .join(', ');
      agentCode += `,\n    handoffs=[${handoffNames}]`;
    }
    
    if (data.tools.length > 0) {
      const toolNames = data.tools
        .map(id => this.getNodeName(id))
        .join(', ');
      agentCode += `,\n    tools=[${toolNames}]`;
    }
    
    agentCode += '\n)';
    return agentCode;
  }
  
  // 生成Runner执行代码
  private generateRunners(): string {
    return this.workflow.nodes
      .filter(n => n.type === 'runner')
      .map(node => this.generateSingleRunner(node))
      .join('\n\n');
  }
}
```

### 6.2 实时代码生成

```typescript
// 监听工作流变化，实时生成代码
export const useRealTimeCodeGen = () => {
  const workflowStore = useWorkflowStore();
  const codeGenStore = useCodeGenStore();
  
  // 使用Vue的watch监听工作流变化
  watch(
    () => [workflowStore.nodes, workflowStore.edges],
    () => {
      if (codeGenStore.autoGenerate) {
        debounce(() => {
          codeGenStore.generateCode({
            nodes: workflowStore.nodes,
            edges: workflowStore.edges
          });
        }, 500)(); // 500ms防抖
      }
    },
    { deep: true }
  );
};
```

## 7. UI组件设计规范

### 7.1 节点视觉设计

```scss
// 节点基础样式
.workflow-node {
  min-width: 200px;
  min-height: 80px;
  border-radius: 8px;
  background: white;
  border: 2px solid transparent;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  
  &.selected {
    border-color: #409eff;
    box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
  }
  
  // Agent节点样式
  &.agent-node {
    border-top: 4px solid #3498db;
    
    .node-header {
      background: linear-gradient(135deg, #3498db, #2980b9);
      color: white;
    }
  }
  
  // Runner节点样式
  &.runner-node {
    border-top: 4px solid #e74c3c;
    
    .node-header {
      background: linear-gradient(135deg, #e74c3c, #c0392b);
      color: white;
    }
  }
  
  // Function Tool节点样式
  &.function-tool-node {
    border-top: 4px solid #f39c12;
    
    .node-header {
      background: linear-gradient(135deg, #f39c12, #e67e22);
      color: white;
    }
  }
  
  // Guardrail节点样式
  &.guardrail-node {
    border-top: 4px solid #9b59b6;
    
    .node-header {
      background: linear-gradient(135deg, #9b59b6, #8e44ad);
      color: white;
    }
  }
}
```

### 7.2 连接点设计

```typescript
// 连接点配置
export const CONNECTION_POINTS = {
  agent: {
    sources: [
      { id: 'handoff', position: Position.Right, type: 'handoff' },
      { id: 'execution', position: Position.Bottom, type: 'execution' }
    ],
    targets: [
      { id: 'tool', position: Position.Left, type: 'tool' },
      { id: 'guardrail', position: Position.Top, type: 'guardrail' }
    ]
  },
  runner: {
    targets: [
      { id: 'execution', position: Position.Top, type: 'execution' }
    ]
  }
  // ... 其他节点类型
};
```

## 8. 用户交互流程

### 8.1 拖拽交互流程

```mermaid
flowchart TD
    A[用户从组件面板拖拽] --> B[检测拖拽目标]
    B --> C{是否在画布内?}
    C -->|是| D[创建新节点]
    C -->|否| E[取消拖拽]
    D --> F[添加到工作流]
    F --> G[触发实时代码生成]
```

### 8.2 节点连接流程

```mermaid
flowchart TD
    A[用户拖拽连接点] --> B[显示连接线预览]
    B --> C[检测目标连接点]
    C --> D{连接是否有效?}
    D -->|是| E[创建连接]
    D -->|否| F[显示错误提示]
    E --> G[更新节点关系]
    G --> H[触发实时代码生成]
```

## 9. 错误处理和验证

### 9.1 连接验证规则

```typescript
export const CONNECTION_RULES: ConnectionRule[] = [
  {
    sourceType: NodeType.AGENT,
    targetType: NodeType.AGENT,
    connectionType: ConnectionType.HANDOFF,
    isValid: (source, target) => source.id !== target.id
  },
  {
    sourceType: NodeType.FUNCTION_TOOL,
    targetType: NodeType.AGENT,
    connectionType: ConnectionType.TOOL,
    isValid: () => true
  },
  {
    sourceType: NodeType.AGENT,
    targetType: NodeType.RUNNER,
    connectionType: ConnectionType.EXECUTION,
    isValid: (source, target) => {
      // Runner只能连接一个Agent
      const runnerData = target.data as RunnerNodeData;
      return !runnerData.connectedAgent || runnerData.connectedAgent === source.id;
    }
  }
];
```

### 9.2 数据验证

```typescript
// 节点数据验证
export const validateNodeData = (node: BaseNode): ValidationResult => {
  const errors: string[] = [];
  
  switch (node.type) {
    case NodeType.AGENT:
      const agentData = node.data as AgentNodeData;
      if (!agentData.name.trim()) {
        errors.push('Agent名称不能为空');
      }
      if (!agentData.instructions.trim()) {
        errors.push('Agent指令不能为空');
      }
      break;
    
    case NodeType.FUNCTION_TOOL:
      const toolData = node.data as FunctionToolNodeData;
      if (!toolData.name.trim()) {
        errors.push('Function名称不能为空');
      }
      if (!toolData.implementation.trim()) {
        errors.push('Function实现不能为空');
      }
      break;
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};
```

## 10. 性能优化策略

### 10.1 虚拟化渲染
- 对于大型工作流，使用虚拟化技术只渲染可见节点
- 实现节点懒加载和回收机制

### 10.2 代码生成优化
- 使用Web Worker进行代码生成，避免阻塞UI
- 实现增量代码生成，只更新变化的部分
- 添加代码生成缓存机制

### 10.3 状态管理优化
- 使用Pinia的状态订阅机制，精确更新组件
- 实现状态持久化，支持页面刷新恢复
- 添加撤销/重做功能

## 11. 扩展性设计

### 11.1 插件系统
- 设计节点插件接口，支持自定义节点类型
- 实现代码生成器插件，支持不同的代码模板
- 支持主题插件，自定义UI样式

### 11.2 多语言支持
- 国际化框架集成
- 支持中英文界面切换
- 代码生成支持多种编程语言

这个架构设计为项目的实施提供了完整的技术框架和实施指南。接下来可以按照todo列表逐步实施各个功能模块。