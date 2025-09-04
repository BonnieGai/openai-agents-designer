# OpenAI Agents 可视化工作流设计器 - 实施计划

## 1. 开发阶段规划

### 第一阶段：基础设施搭建 (预计时间：1-2天)

#### 1.1 项目初始化
```bash
# 创建Vue3+TypeScript项目
npm create vue@latest openai-agents-workflow-designer
cd openai-agents-workflow-designer

# 安装核心依赖
npm install @vue-flow/core @vue-flow/controls @vue-flow/minimap
npm install element-plus @element-plus/icons-vue
npm install pinia vue-router@4
npm install @vueuse/core lodash-es uuid

# 安装开发依赖
npm install -D @types/lodash-es @types/uuid
npm install -D sass monaco-editor monaco-editor-webpack-plugin
npm install -D highlight.js @types/highlight.js
```

#### 1.2 项目配置文件创建

**vite.config.ts 配置**
```typescript
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';
import MonacoEditorPlugin from 'monaco-editor-webpack-plugin';

export default defineConfig({
  plugins: [
    vue(),
    MonacoEditorPlugin({
      languages: ['python', 'typescript', 'json']
    })
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      'types': resolve(__dirname, 'src/types'),
      'components': resolve(__dirname, 'src/components'),
      'stores': resolve(__dirname, 'src/stores'),
      'utils': resolve(__dirname, 'src/utils')
    }
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: '@import "@/styles/variables.scss";'
      }
    }
  },
  optimizeDeps: {
    include: ['monaco-editor/esm/vs/editor/editor.worker']
  }
});
```

**tsconfig.json 配置**
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "preserve",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "types/*": ["src/types/*"],
      "components/*": ["src/components/*"],
      "stores/*": ["src/stores/*"],
      "utils/*": ["src/utils/*"]
    }
  },
  "include": ["src/**/*.ts", "src/**/*.d.ts", "src/**/*.tsx", "src/**/*.vue"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### 第二阶段：核心类型系统 (预计时间：1天)

#### 2.1 创建类型定义文件

**src/types/nodes.ts**
```typescript
export enum NodeType {
  AGENT = 'agent',
  RUNNER = 'runner',
  FUNCTION_TOOL = 'functionTool',
  GUARDRAIL = 'guardrail'
}

export enum ConnectionType {
  HANDOFF = 'handoff',
  TOOL = 'tool',
  EXECUTION = 'execution',
  GUARDRAIL = 'guardrail'
}

export interface BaseNodeData {
  id: string;
  type: NodeType;
  label?: string;
}

export interface AgentNodeData extends BaseNodeData {
  name: string;
  instructions: string;
  handoffDescription?: string;
  outputType?: string;
  handoffs: string[];
  tools: string[];
  guardrails: string[];
}

export interface RunnerNodeData extends BaseNodeData {
  input: string;
  isAsync: boolean;
  context?: Record<string, any>;
  connectedAgent?: string;
}

export interface Parameter {
  name: string;
  type: 'str' | 'int' | 'float' | 'bool' | 'list' | 'dict';
  description?: string;
}

export interface FunctionToolNodeData extends BaseNodeData {
  name: string;
  parameters: Parameter[];
  returnType: 'str' | 'int' | 'float' | 'bool' | 'list' | 'dict' | 'None';
  implementation: string;
  description?: string;
}

export interface GuardrailNodeData extends BaseNodeData {
  name: string;
  instructions: string;
  outputType: string;
  implementation: string;
}

export type NodeData = AgentNodeData | RunnerNodeData | FunctionToolNodeData | GuardrailNodeData;

export interface WorkflowNode {
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  data: NodeData;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  type?: ConnectionType;
}

export interface WorkflowData {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  viewport: {
    x: number;
    y: number;
    zoom: number;
  };
}
```

### 第三阶段：代码生成引擎核心实现 (预计时间：2-3天)

#### 3.1 代码生成器核心实现

**src/utils/codeGenerator.ts**
```typescript
import type { WorkflowData, WorkflowNode, NodeType, AgentNodeData, RunnerNodeData, FunctionToolNodeData, GuardrailNodeData } from 'types/nodes';
import type { GeneratedCode, CodeGenerationOptions } from 'types/codeGen';

export class OpenAIAgentsCodeGenerator {
  private workflow: WorkflowData;
  private options: CodeGenerationOptions;

  constructor(workflow: WorkflowData, options: CodeGenerationOptions) {
    this.workflow = workflow;
    this.options = options;
  }

  async generate(): Promise<GeneratedCode> {
    const imports = this.generateImports();
    const models = this.generatePydanticModels();
    const functions = this.generateFunctionTools();
    const guardrails = this.generateGuardrails();
    const agents = this.generateAgents();
    const runners = this.generateRunners();
    const main = this.generateMainFunction();

    const sections = [imports, models, functions, guardrails, agents, runners, main].filter(Boolean);
    const full = sections.join('\n\n');

    return {
      imports,
      models,
      functions,
      guardrails,
      agents,
      runners,
      main,
      full
    };
  }

  private generateImports(): string {
    const imports = new Set(['from agents import Agent, Runner']);
    
    if (this.hasFunctionTools()) {
      imports.add('from agents import function_tool');
    }
    
    if (this.hasGuardrails()) {
      imports.add('from agents import InputGuardrail, GuardrailFunctionOutput');
      imports.add('from pydantic import BaseModel');
    }
    
    if (this.hasAsyncRunners()) {
      imports.add('import asyncio');
    }

    const result = Array.from(imports).join('\n');
    return this.addSectionComment('Imports', result);
  }

  private generatePydanticModels(): string {
    const models: string[] = [];
    
    this.workflow.nodes.forEach(node => {
      if (node.type === NodeType.AGENT) {
        const data = node.data as AgentNodeData;
        if (data.outputType && data.outputType.trim()) {
          const modelName = this.toPascalCase(data.name) + 'Output';
          models.push(this.generatePydanticModel(modelName, data.outputType));
        }
      }
      
      if (node.type === NodeType.GUARDRAIL) {
        const data = node.data as GuardrailNodeData;
        if (data.outputType && data.outputType.trim()) {
          const modelName = this.toPascalCase(data.name) + 'Output';
          models.push(this.generatePydanticModel(modelName, data.outputType));
        }
      }
    });

    return models.length > 0 
      ? this.addSectionComment('Pydantic Models', models.join('\n\n'))
      : '';
  }

  private generateFunctionTools(): string {
    const functions: string[] = [];
    
    this.workflow.nodes
      .filter(node => node.type === NodeType.FUNCTION_TOOL)
      .forEach(node => {
        const data = node.data as FunctionToolNodeData;
        functions.push(this.generateSingleFunctionTool(data));
      });

    return functions.length > 0 
      ? this.addSectionComment('Function Tools', functions.join('\n\n'))
      : '';
  }

  private generateSingleFunctionTool(data: FunctionToolNodeData): string {
    const params = data.parameters
      .map(p => `${p.name}: ${p.type}`)
      .join(', ');
    
    let code = `@function_tool\n`;
    code += `def ${data.name}(${params}) -> ${data.returnType}:\n`;
    
    if (this.options.includeComments && data.description) {
      code += this.indent(`"""${data.description}"""\n`);
    }
    
    code += this.indent(data.implementation);
    
    return code;
  }

  private generateAgents(): string {
    const agents: string[] = [];
    
    this.workflow.nodes
      .filter(node => node.type === NodeType.AGENT)
      .forEach(node => {
        const data = node.data as AgentNodeData;
        agents.push(this.generateSingleAgent(node, data));
      });

    return agents.length > 0 
      ? this.addSectionComment('Agents', agents.join('\n\n'))
      : '';
  }

  private generateSingleAgent(node: WorkflowNode, data: AgentNodeData): string {
    const agentVariableName = `${data.name.toLowerCase().replace(/\s+/g, '_')}_agent`;
    
    let code = `${agentVariableName} = Agent(\n`;
    code += this.indent(`name="${data.name}",\n`);
    code += this.indent(`instructions="${data.instructions}"`);
    
    if (data.handoffDescription) {
      code += `,\n${this.indent(`handoff_description="${data.handoffDescription}"`)}`;
    }
    
    // 处理handoffs
    const handoffs = this.getConnectedNodeNames(node.id, 'handoff');
    if (handoffs.length > 0) {
      code += `,\n${this.indent(`handoffs=[${handoffs.join(', ')}]`)}`;
    }
    
    // 处理tools
    const tools = this.getConnectedNodeNames(node.id, 'tool');
    if (tools.length > 0) {
      code += `,\n${this.indent(`tools=[${tools.join(', ')}]`)}`;
    }
    
    code += '\n)';
    return code;
  }

  private generateRunners(): string {
    const runners: string[] = [];
    
    this.workflow.nodes
      .filter(node => node.type === NodeType.RUNNER)
      .forEach(node => {
        const data = node.data as RunnerNodeData;
        const connectedAgent = this.getConnectedAgent(node.id);
        if (connectedAgent) {
          runners.push(this.generateSingleRunner(data, connectedAgent));
        }
      });

    return runners.length > 0 
      ? this.addSectionComment('Runner Execution', runners.join('\n\n'))
      : '';
  }

  private generateMainFunction(): string {
    const hasAsync = this.hasAsyncRunners();
    const runnerNodes = this.workflow.nodes.filter(n => n.type === NodeType.RUNNER);
    
    if (runnerNodes.length === 0) return '';
    
    let code = '';
    
    if (hasAsync) {
      code += 'async def main():\n';
      runnerNodes.forEach(node => {
        const data = node.data as RunnerNodeData;
        const connectedAgent = this.getConnectedAgent(node.id);
        if (connectedAgent && data.isAsync) {
          code += this.indent(`result = await Runner.run(${connectedAgent}, "${data.input}")\n`);
          code += this.indent('print(result.final_output)\n\n');
        }
      });
      code += 'if __name__ == "__main__":\n';
      code += this.indent('asyncio.run(main())');
    } else {
      code += 'if __name__ == "__main__":\n';
      runnerNodes.forEach(node => {
        const data = node.data as RunnerNodeData;
        const connectedAgent = this.getConnectedAgent(node.id);
        if (connectedAgent && !data.isAsync) {
          code += this.indent(`result = Runner.run_sync(${connectedAgent}, "${data.input}")\n`);
          code += this.indent('print(result.final_output)\n');
        }
      });
    }
    
    return this.addSectionComment('Main Execution', code);
  }

  // 辅助方法
  private addSectionComment(title: string, content: string): string {
    if (!this.options.includeComments || !content.trim()) return content;
    
    const separator = '# ' + '='.repeat(50);
    const comment = `# ${title}`;
    return `${separator}\n${comment}\n${separator}\n\n${content}`;
  }

  private indent(text: string, level: number = 1): string {
    const indentStr = ' '.repeat(this.options.indentSize * level);
    return text.split('\n').map(line => line.trim() ? indentStr + line : line).join('\n');
  }

  private toPascalCase(str: string): string {
    return str.replace(/(?:^\w|[A-Z]|\b\w|\s+)/g, (match, index) => {
      if (+match === 0) return '';
      return index === 0 ? match.toUpperCase() : match.toUpperCase();
    });
  }

  private hasFunctionTools(): boolean {
    return this.workflow.nodes.some(n => n.type === NodeType.FUNCTION_TOOL);
  }

  private hasGuardrails(): boolean {
    return this.workflow.nodes.some(n => n.type === NodeType.GUARDRAIL);
  }

  private hasAsyncRunners(): boolean {
    return this.workflow.nodes.some(n => 
      n.type === NodeType.RUNNER && (n.data as RunnerNodeData).isAsync
    );
  }

  private getConnectedNodeNames(nodeId: string, connectionType: string): string[] {
    // 实现获取连接节点名称的逻辑
    return [];
  }

  private getConnectedAgent(nodeId: string): string | null {
    const edge = this.workflow.edges.find(e => 
      e.target === nodeId && 
      this.workflow.nodes.find(n => n.id === e.source)?.type === NodeType.AGENT
    );
    
    if (edge) {
      const agentNode = this.workflow.nodes.find(n => n.id === edge.source);
      if (agentNode) {
        const agentData = agentNode.data as AgentNodeData;
        return `${agentData.name.toLowerCase().replace(/\s+/g, '_')}_agent`;
      }
    }
    
    return null;
  }

  private generatePydanticModel(modelName: string, outputType: string): string {
    return `class ${modelName}(BaseModel):
    # TODO: 根据实际需求定义字段
    result: str`;
  }
}
```

### 第四阶段：状态管理系统 (预计时间：1-2天)

#### 4.1 Pinia Store 创建

**package.json 依赖**
```json
{
  "dependencies": {
    "vue": "^3.4.0",
    "vue-router": "^4.2.0",
    "pinia": "^2.1.0",
    "@vue-flow/core": "^1.35.0",
    "@vue-flow/controls": "^1.35.0",
    "@vue-flow/minimap": "^1.35.0",
    "element-plus": "^2.4.0",
    "@element-plus/icons-vue": "^2.3.0",
    "@vueuse/core": "^10.0.0",
    "lodash-es": "^4.17.21",
    "uuid": "^9.0.0",
    "monaco-editor": "^0.44.0",
    "highlight.js": "^11.9.0",
    "file-saver": "^2.0.5"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^4.5.0",
    "vite": "^5.0.0",
    "typescript": "~5.2.0",
    "vue-tsc": "^1.8.0",
    "@types/lodash-es": "^4.17.12",
    "@types/uuid": "^9.0.7",
    "@types/file-saver": "^2.0.7",
    "sass": "^1.69.0",
    "monaco-editor-webpack-plugin": "^7.1.0",
    "vitest": "^1.0.0",
    "@vue/test-utils": "^2.4.0",
    "jsdom": "^23.0.0",
    "eslint": "^8.55.0",
    "@typescript-eslint/eslint-plugin": "^6.14.0",
    "@typescript-eslint/parser": "^6.14.0",
    "prettier": "^3.1.0"
  }
}
```

### 第五阶段：UI组件实现 (预计时间：3-4天)

#### 5.1 基础样式系统

**src/styles/variables.scss**
```scss
// 颜色系统
$primary-color: #409eff;
$success-color: #67c23a;
$warning-color: #e6a23c;
$danger-color: #f56c6c;
$info-color: #909399;

// 节点颜色
$agent-color: #3498db;
$runner-color: #e74c3c;
$function-tool-color: #f39c12;
$guardrail-color: #9b59b6;

// 尺寸
$header-height: 60px;
$sidebar-width: 280px;
$property-panel-width: 320px;
$node-min-width: 200px;
$node-min-height: 80px;
$border-radius: 8px;

// 间距
$spacing-xs: 4px;
$spacing-sm: 8px;
$spacing-md: 12px;
$spacing-lg: 16px;
$spacing-xl: 24px;

// 阴影
$shadow-light: 0 2px 8px rgba(0, 0, 0, 0.1);
$shadow-medium: 0 4px 16px rgba(0, 0, 0, 0.15);
$shadow-heavy: 0 8px 32px rgba(0, 0, 0, 0.2);
```

#### 5.2 组件文件结构

```
src/
├── components/
│   ├── workflow/
│   │   ├── nodes/
│   │   │   ├── AgentNode.vue
│   │   │   ├── RunnerNode.vue
│   │   │   ├── FunctionToolNode.vue
│   │   │   └── GuardrailNode.vue
│   │   ├── panels/
│   │   │   ├── ComponentLibrary.vue
│   │   │   ├── PropertyPanel.vue
│   │   │   └── CodePreviewPanel.vue
│   │   ├── dialogs/
│   │   │   ├── CodeGenerationDialog.vue
│   │   │   └── ExportDialog.vue
│   │   └── WorkflowCanvas.vue
│   ├── common/
│   │   ├── CodeEditor.vue
│   │   └── LoadingSpinner.vue
│   └── layout/
│       └── TopNavigation.vue
```

### 第六阶段：交互功能实现 (预计时间：2-3天)

#### 6.1 拖拽系统实现

**src/composables/useDragAndDrop.ts**
```typescript
import { ref } from 'vue';
import type { NodeType } from 'types/nodes';
import { useWorkflowStore } from 'stores/workflow';

export function useDragAndDrop() {
  const workflowStore = useWorkflowStore();
  const isDragging = ref(false);
  const dragType = ref<NodeType | null>(null);

  const handleDragStart = (event: DragEvent, nodeType: NodeType) => {
    if (!event.dataTransfer) return;
    
    isDragging.value = true;
    dragType.value = nodeType;
    
    event.dataTransfer.setData('application/vueflow', nodeType);
    event.dataTransfer.effectAllowed = 'copy';
  };

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    
    const nodeType = event.dataTransfer?.getData('application/vueflow') as NodeType;
    if (!nodeType) return;

    const rect = (event.target as HTMLElement).getBoundingClientRect();
    const position = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };

    workflowStore.addNode(nodeType, position);
    
    isDragging.value = false;
    dragType.value = null;
  };

  return {
    isDragging,
    dragType,
    handleDragStart,
    handleDrop
  };
}
```

#### 6.2 连接验证系统

**src/utils/connectionValidation.ts**
```typescript
import type { WorkflowNode, NodeType } from 'types/nodes';

export interface ConnectionRule {
  sourceType: NodeType;
  targetType: NodeType;
  maxConnections?: number;
  isValid: (source: WorkflowNode, target: WorkflowNode) => boolean;
}

export const CONNECTION_RULES: ConnectionRule[] = [
  {
    sourceType: NodeType.AGENT,
    targetType: NodeType.AGENT,
    isValid: (source, target) => source.id !== target.id
  },
  {
    sourceType: NodeType.FUNCTION_TOOL,
    targetType: NodeType.AGENT,
    isValid: () => true
  },
  {
    sourceType: NodeType.AGENT,
    targetType: NodeType.RUNNER,
    maxConnections: 1,
    isValid: () => true
  }
];
```

### 第七阶段：测试和优化 (预计时间：2-3天)

#### 7.1 单元测试配置

**vitest.config.ts**
```typescript
import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

export default defineConfig({
  plugins: [vue()],
  test: {
    globals: true,
    environment: 'jsdom'
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      'types': resolve(__dirname, 'src/types'),
      'stores': resolve(__dirname, 'src/stores'),
      'utils': resolve(__dirname, 'src/utils')
    }
  }
});
```

## 2. 部署和发布计划

### 2.1 构建配置

**package.json 脚本**
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc && vite build",
    "preview": "vite preview",
    "test": "vitest",
    "lint": "eslint . --ext .vue,.js,.jsx,.ts,.tsx --fix",
    "type-check": "vue-tsc --noEmit"
  }
}
```

### 2.2 Docker化部署

**Dockerfile**
```dockerfile
FROM node:18-alpine as build-stage
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

FROM nginx:stable-alpine as production-stage
COPY --from=build-stage /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

## 3. 性能优化策略

### 3.1 代码分割和懒加载
- 路由级别的代码分割
- 组件懒加载
- Monaco Editor 按需加载

### 3.2 状态管理优化
- 使用Pinia的订阅机制
- 实现状态持久化
- 避免不必要的响应式更新

### 3.3 渲染优化
- 虚拟化长列表
- 图片懒加载
- 节点渲染优化

## 4. 错误处理和监控

### 4.1 错误边界
- Vue错误捕获
- 全局错误处理
- 用户友好的错误提示

### 4.2 性能监控
- 代码生成性能监控
- 渲染性能追踪
- 用户行为分析

## 5. 文档和维护

### 5.1 用户文档
- 快速开始指南
- 组件使用说明
- 代码生成规范

### 5.2 开发文档
- 架构设计文档
- API文档
- 贡献指南

这个实施计划提供了完整的开发路线图，包含了技术选型、配置文件模板、核心代码实现和部署策略，可以指导整个项目的开发过程。