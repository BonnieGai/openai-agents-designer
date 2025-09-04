<template>
  <div class="app-container">
    <header class="app-header">
      <h1>OpenAI Agents Workflow Designer</h1>
      <button @click="generateCode">Generate Code</button>
    </header>
    <main class="app-main">
      <ComponentPanel />
      <div class="canvas-container" @drop="onDrop" @dragover.prevent @dragenter.prevent>
        <VueFlow v-model="elements" @node-click="onNodeClick" :node-types="nodeTypes" @connect="onConnect">
          <Background />
          <Controls />
          <MiniMap />
        </VueFlow>
      </div>
      <PropertyPanel />
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import type { NodeTypesObject, Connection } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'
import ComponentPanel from './components/ComponentPanel.vue'
import PropertyPanel from './components/PropertyPanel.vue'
import { useWorkflowStore } from './stores/workflow'
import { generatePython } from './utils/codeGenerator'

// Custom node components
import AgentNode from './components/nodes/AgentNode.vue'
import RunnerNode from './components/nodes/RunnerNode.vue'
import FunctionToolNode from './components/nodes/FunctionToolNode.vue'
import GuardrailNode from './components/nodes/GuardrailNode.vue'

const nodeTypes: NodeTypesObject = {
  agent: AgentNode as any,
  runner: RunnerNode as any,
  functionTool: FunctionToolNode as any,
  guardrail: GuardrailNode as any,
}

const elements = ref([])
const { addNodes, addEdges, toObject } = useVueFlow()
const store = useWorkflowStore()

const onDrop = (event: DragEvent) => {
  const type = event.dataTransfer?.getData('application/vueflow')
  const { left, top } = document.querySelector('.canvas-container')!.getBoundingClientRect()

  const position = {
    x: event.clientX - left,
    y: event.clientY - top,
  }

  addNodes([
    {
      id: `node-${Math.random()}`,
      type,
      position,
      label: `${type} node`,
      data: { label: `${type} node` },
    },
  ])
}

const onConnect = (connection: Connection) => {
  addEdges([connection])
}

const onNodeClick = ({ node }: any) => {
  store.selectNode(node?.id)
}

const generateCode = () => {
  const { nodes, edges } = toObject()
  const py = generatePython(nodes, edges)
  const blob = new Blob([py], { type: 'text/x-python' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'workflow.py'
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<style>
@import '@vue-flow/core/dist/style.css';
@import '@vue-flow/core/dist/theme-default.css';
@import '@vue-flow/controls/dist/style.css';
@import '@vue-flow/minimap/dist/style.css';

.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  border-bottom: 1px solid #eee;
}

.app-main {
  display: flex;
  flex-grow: 1;
}

.canvas-container {
  flex-grow: 1;
  height: 100%;
}
</style>
