# 组件设计规范文档

## 1. 核心组件详细规范

### 1.1 WorkflowDesigner 主组件

主工作流设计器组件，整合所有子模块。

```vue
<template>
  <div class="workflow-designer">
    <!-- 顶部导航栏 -->
    <TopNavigation 
      @generate-code="handleGenerateCode"
      @save-workflow="handleSaveWorkflow"
      @load-workflow="handleLoadWorkflow"
    />
    
    <!-- 主内容区域 -->
    <div class="designer-content">
      <!-- 左侧组件面板 -->
      <ComponentLibrary 
        class="component-panel"
        @drag-start="handleDragStart"
      />
      
      <!-- 中央画布区域 -->
      <div class="canvas-container" ref="canvasContainer">
        <VueFlow
          v-model="elements"
          :viewport="viewport"
          @node-click="handleNodeClick"
          @connect="handleConnect"
          @drop="handleDrop"
          @drag-over="handleDragOver"
        >
          <!-- 自定义节点组件 -->
          <template #node-agent="{ data, id }">
            <AgentNode :data="data" :id="id" />
          </template>
          
          <template #node-runner="{ data, id }">
            <RunnerNode :data="data" :id="id" />
          </template>
          
          <template #node-functionTool="{ data, id }">
            <FunctionToolNode :data="data" :id="id" />
          </template>
          
          <template #node-guardrail="{ data, id }">
            <GuardrailNode :data="data" :id="id" />
          </template>
        </VueFlow>
        
        <!-- 实时代码预览面板 -->
        <CodePreviewPanel 
          v-if="showCodePreview"
          class="code-preview"
          :code="generatedCode"
          @close="showCodePreview = false"
        />
      </div>
      
      <!-- 右侧属性面板 -->
      <PropertyPanel 
        class="property-panel"
        :selected-node="selectedNode"
        @update-node="handleUpdateNode"
      />
    </div>
    
    <!-- 代码生成弹窗 -->
    <CodeGenerationDialog
      v-model="showCodeDialog"
      :generated-code="generatedCode"
    />
  </div>
</template>
```

### 1.2 节点组件设计

#### AgentNode 组件

```vue
<template>
  <div class="agent-node workflow-node" :class="{ selected: isSelected }">
    <!-- 节点头部 -->
    <div class="node-header">
      <el-icon class="node-icon"><User /></el-icon>
      <span class="node-title">{{ data.name || 'Agent' }}</span>
      <div class="node-actions">
        <el-button 
          size="small" 
          type="text" 
          @click="toggleExpanded"
          class="expand-btn"
        >
          <el-icon><ArrowDown v-if="!expanded" /><ArrowUp v-else /></el-icon>
        </el-button>
      </div>
    </div>
    
    <!-- 节点内容 -->
    <div class="node-content" v-show="expanded">
      <div class="content-section">
        <label class="content-label">名称</label>
        <el-input 
          v-model="localData.name" 
          size="small"
          @change="handleDataChange"
        />
      </div>
      
      <div class="content-section">
        <label class="content-label">指令</label>
        <el-input 
          v-model="localData.instructions"
          type="textarea"
          :rows="2"
          size="small"
          @change="handleDataChange"
        />
      </div>
      
      <div class="content-section" v-if="localData.handoffDescription">
        <label class="content-label">切换描述</label>
        <el-input 
          v-model="localData.handoffDescription"
          size="small"
          @change="handleDataChange"
        />
      </div>
      
      <!-- 连接状态显示 -->
      <div class="connections-info">
        <div v-if="connectedTools.length > 0" class="connection-item">
          <el-tag size="small" type="warning">
            工具: {{ connectedTools.length }}
          </el-tag>
        </div>
        <div v-if="connectedHandoffs.length > 0" class="connection-item">
          <el-tag size="small" type="info">
            切换: {{ connectedHandoffs.length }}
          </el-tag>
        </div>
      </div>
    </div>
    
    <!-- 连接点 -->
    <Handle
      id="handoff-source"
      type="source"
      :position="Position.Right"
      class="connection-handle handoff-handle"
    />
    <Handle
      id="tool-target"
      type="target"
      :position="Position.Left"
      class="connection-handle tool-handle"
    />
    <Handle
      id="execution-source"
      type="source"
      :position="Position.Bottom"
      class="connection-handle execution-handle"
    />
    <Handle
      id="guardrail-target"
      type="target"
      :position="Position.Top"
      class="connection-handle guardrail-handle"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Handle, Position } from '@vue-flow/core';
import type { AgentNodeData } from '@/types/nodes';

interface Props {
  data: AgentNodeData;
  id: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  updateData: [id: string, data: Partial<AgentNodeData>];
}>();

const expanded = ref(true);
const localData = ref({ ...props.data });

// 连接状态计算
const connectedTools = computed(() => {
  // 从工作流状态获取连接的工具
  return [];
});

const connectedHandoffs = computed(() => {
  // 从工作流状态获取连接的切换目标
  return [];
});

const isSelected = computed(() => {
  // 从工作流状态获取选中状态
  return false;
});

// 数据变更处理
const handleDataChange = () => {
  emit('updateData', props.id, localData.value);
};

// 展开/折叠切换
const toggleExpanded = () => {
  expanded.value = !expanded.value;
};

// 监听props变化
watch(() => props.data, (newData) => {
  localData.value = { ...newData };
}, { deep: true });
</script>
```

#### FunctionToolNode 组件

```vue
<template>
  <div class="function-tool-node workflow-node" :class="{ selected: isSelected }">
    <div class="node-header">
      <el-icon class="node-icon"><Tools /></el-icon>
      <span class="node-title">{{ data.name || 'Function Tool' }}</span>
      <div class="node-actions">
        <el-button size="small" type="text" @click="toggleExpanded">
          <el-icon><ArrowDown v-if="!expanded" /><ArrowUp v-else /></el-icon>
        </el-button>
      </div>
    </div>
    
    <div class="node-content" v-show="expanded">
      <div class="content-section">
        <label class="content-label">函数名</label>
        <el-input 
          v-model="localData.name" 
          size="small"
          @change="handleDataChange"
        />
      </div>
      
      <!-- 参数列表 -->
      <div class="content-section">
        <div class="section-header">
          <label class="content-label">参数</label>
          <el-button 
            size="small" 
            type="primary" 
            @click="addParameter"
            class="add-param-btn"
          >
            <el-icon><Plus /></el-icon>
          </el-button>
        </div>
        
        <div class="parameters-list">
          <div 
            v-for="(param, index) in localData.parameters" 
            :key="index"
            class="parameter-item"
          >
            <el-input 
              v-model="param.name"
              placeholder="参数名"
              size="small"
              @change="handleDataChange"
            />
            <el-select 
              v-model="param.type"
              size="small"
              @change="handleDataChange"
            >
              <el-option label="str" value="str" />
              <el-option label="int" value="int" />
              <el-option label="float" value="float" />
              <el-option label="bool" value="bool" />
              <el-option label="list" value="list" />
              <el-option label="dict" value="dict" />
            </el-select>
            <el-button 
              size="small" 
              type="danger" 
              @click="removeParameter(index)"
            >
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>
        </div>
      </div>
      
      <div class="content-section">
        <label class="content-label">返回类型</label>
        <el-select v-model="localData.returnType" size="small" @change="handleDataChange">
          <el-option label="str" value="str" />
          <el-option label="int" value="int" />
          <el-option label="float" value="float" />
          <el-option label="bool" value="bool" />
          <el-option label="list" value="list" />
          <el-option label="dict" value="dict" />
          <el-option label="None" value="None" />
        </el-select>
      </div>
      
      <div class="content-section">
        <label class="content-label">实现代码</label>
        <el-input 
          v-model="localData.implementation"
          type="textarea"
          :rows="4"
          size="small"
          placeholder="return '实现函数逻辑'"
          @change="handleDataChange"
        />
      </div>
    </div>
    
    <!-- 连接点 -->
    <Handle
      id="tool-source"
      type="source"
      :position="Position.Right"
      class="connection-handle tool-handle"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Handle, Position } from '@vue-flow/core';
import type { FunctionToolNodeData, Parameter } from '@/types/nodes';

interface Props {
  data: FunctionToolNodeData;
  id: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  updateData: [id: string, data: Partial<FunctionToolNodeData>];
}>();

const expanded = ref(true);
const localData = ref({ ...props.data });

const isSelected = computed(() => false);

const handleDataChange = () => {
  emit('updateData', props.id, localData.value);
};

const addParameter = () => {
  localData.value.parameters.push({
    name: '',
    type: 'str'
  });
  handleDataChange();
};

const removeParameter = (index: number) => {
  localData.value.parameters.splice(index, 1);
  handleDataChange();
};

const toggleExpanded = () => {
  expanded.value = !expanded.value;
};

watch(() => props.data, (newData) => {
  localData.value = { ...newData };
}, { deep: true });
</script>
```

### 1.3 ComponentLibrary 组件库面板

```vue
<template>
  <div class="component-library">
    <div class="library-header">
      <h3>组件库</h3>
    </div>
    
    <div class="library-content">
      <!-- Agent节点 -->
      <div 
        class="library-item agent-item"
        draggable="true"
        @dragstart="handleDragStart($event, 'agent')"
      >
        <div class="item-icon">
          <el-icon><User /></el-icon>
        </div>
        <div class="item-info">
          <div class="item-title">Agent</div>
          <div class="item-description">智能代理节点</div>
        </div>
      </div>
      
      <!-- Runner节点 -->
      <div 
        class="library-item runner-item"
        draggable="true"
        @dragstart="handleDragStart($event, 'runner')"
      >
        <div class="item-icon">
          <el-icon><VideoPlay /></el-icon>
        </div>
        <div class="item-info">
          <div class="item-title">Runner</div>
          <div class="item-description">执行器节点</div>
        </div>
      </div>
      
      <!-- Function Tool节点 -->
      <div 
        class="library-item function-tool-item"
        draggable="true"
        @dragstart="handleDragStart($event, 'functionTool')"
      >
        <div class="item-icon">
          <el-icon><Tools /></el-icon>
        </div>
        <div class="item-info">
          <div class="item-title">Function Tool</div>
          <div class="item-description">函数工具节点</div>
        </div>
      </div>
      
      <!-- Guardrail节点 -->
      <div 
        class="library-item guardrail-item"
        draggable="true"
        @dragstart="handleDragStart($event, 'guardrail')"
      >
        <div class="item-icon">
          <el-icon><Shield /></el-icon>
        </div>
        <div class="item-info">
          <div class="item-title">Guardrail</div>
          <div class="item-description">安全防护节点</div>
        </div>
      </div>
    </div>
    
    <!-- 使用说明 -->
    <div class="library-footer">
      <el-collapse accordion>
        <el-collapse-item title="使用说明" name="help">
          <div class="help-content">
            <p><strong>Agent：</strong>创建智能代理，可配置指令和工具</p>
            <p><strong>Runner：</strong>执行工作流，连接到Agent节点</p>
            <p><strong>Function Tool：</strong>自定义函数工具</p>
            <p><strong>Guardrail：</strong>安全检查和过滤</p>
          </div>
        </el-collapse-item>
      </el-collapse>
    </div>
  </div>
</template>

<script setup lang="ts">
import { NodeType } from '@/types/nodes';

const emit = defineEmits<{
  dragStart: [event: DragEvent, nodeType: NodeType];
}>();

const handleDragStart = (event: DragEvent, nodeType: NodeType) => {
  event.dataTransfer?.setData('application/vueflow', nodeType);
  event.dataTransfer?.setData('application/json', JSON.stringify({
    type: nodeType,
    data: getDefaultNodeData(nodeType)
  }));
  
  emit('dragStart', event, nodeType);
};

// 获取默认节点数据
const getDefaultNodeData = (nodeType: NodeType) => {
  switch (nodeType) {
    case NodeType.AGENT:
      return {
        name: '',
        instructions: '',
        handoffDescription: '',
        outputType: '',
        handoffs: [],
        tools: []
      };
    case NodeType.RUNNER:
      return {
        input: '',
        isAsync: false,
        context: {},
        connectedAgent: null
      };
    case NodeType.FUNCTION_TOOL:
      return {
        name: '',
        parameters: [],
        returnType: 'str',
        implementation: 'return "Hello World"'
      };
    case NodeType.GUARDRAIL:
      return {
        name: '',
        instructions: '',
        outputType: '',
        implementation: ''
      };
    default:
      return {};
  }
};
</script>
```

## 2. 交互流程设计

### 2.1 拖拽创建节点流程

```mermaid
flowchart TD
    A[用户拖拽组件] --> B[dragstart事件触发]
    B --> C[设置拖拽数据]
    C --> D[移动到画布区域]
    D --> E[dragover事件处理]
    E --> F{位置是否有效?}
    F -->|是| G[显示放置提示]
    F -->|否| H[显示禁止提示]
    G --> I[drop事件触发]
    I --> J[创建新节点]
    J --> K[添加到工作流状态]
    K --> L[触发实时代码生成]
    H --> M[继续拖拽或取消]
```

### 2.2 节点连接流程

```mermaid
flowchart TD
    A[用户拖拽连接点] --> B[开始连接模式]
    B --> C[显示连接线预览]
    C --> D[移动到目标连接点]
    D --> E{连接规则验证}
    E -->|通过| F[高亮目标连接点]
    E -->|不通过| G[显示错误提示]
    F --> H[释放鼠标]
    H --> I[创建连接边]
    I --> J[更新节点关系数据]
    J --> K[触发实时代码生成]
    G --> L[继续寻找目标或取消]
```

## 3. 样式系统设计

### 3.1 CSS变量定义

```scss
:root {
  // 节点颜色
  --agent-color: #3498db;
  --runner-color: #e74c3c;
  --function-tool-color: #f39c12;
  --guardrail-color: #9b59b6;
  
  // 尺寸
  --node-min-width: 200px;
  --node-min-height: 80px;
  --node-border-radius: 8px;
  --connection-handle-size: 12px;
  
  // 阴影
  --node-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  --node-shadow-hover: 0 4px 16px rgba(0, 0, 0, 0.15);
  --node-shadow-selected: 0 0 0 2px rgba(64, 158, 255, 0.2);
  
  // 间距
  --panel-padding: 16px;
  --content-gap: 12px;
}
```

### 3.2 响应式设计

```scss
.workflow-designer {
  display: flex;
  flex-direction: column;
  height: 100vh;
  
  .designer-content {
    display: flex;
    flex: 1;
    min-height: 0;
    
    .component-panel {
      width: 280px;
      min-width: 280px;
      border-right: 1px solid #e4e7ed;
      
      @media (max-width: 1024px) {
        width: 240px;
        min-width: 240px;
      }
      
      @media (max-width: 768px) {
        display: none; // 小屏幕隐藏组件面板
      }
    }
    
    .canvas-container {
      flex: 1;
      position: relative;
      
      .code-preview {
        position: absolute;
        top: 16px;
        right: 16px;
        width: 400px;
        max-height: 60vh;
        z-index: 100;
        
        @media (max-width: 1200px) {
          width: 320px;
        }
        
        @media (max-width: 768px) {
          width: calc(100% - 32px);
          right: 16px;
        }
      }
    }
    
    .property-panel {
      width: 320px;
      min-width: 320px;
      border-left: 1px solid #e4e7ed;
      
      @media (max-width: 1200px) {
        width: 280px;
        min-width: 280px;
      }
      
      @media (max-width: 968px) {
        position: absolute;
        right: 0;
        top: 0;
        height: 100%;
        background: white;
        z-index: 200;
        box-shadow: -4px 0 8px rgba(0, 0, 0, 0.1);
        
        &:not(.show) {
          transform: translateX(100%);
        }
      }
    }
  }
}
```

这个组件规范文档详细定义了各个核心组件的实现方案，包括界面结构、交互逻辑和样式设计，为具体开发提供了完整的技术指南。