<template>
  <aside class="property-panel">
    <h3>Properties</h3>
    <div v-if="!selectedId" class="empty">
      请选择一个节点以编辑属性
    </div>
    <div v-else class="prop-content">
      <el-form label-position="top" size="small">
        <el-form-item label="节点 ID">
          <el-input :model-value="selectedId" disabled />
        </el-form-item>

        <el-form-item label="显示名称">
          <el-input v-model="localLabel" @input="applyLabel" placeholder="请输入节点名称" />
        </el-form-item>

        <div class="ops">
          <el-button size="small" @click="clearSelection">清除选择</el-button>
        </div>
      </el-form>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useWorkflowStore } from '../stores/workflow'
import { useVueFlow } from '@vue-flow/core'

const store = useWorkflowStore()
const { getNodes, setNodes } = useVueFlow()

const selectedId = computed(() => store.selectedNodeId)
const localLabel = ref('')

watch(
  selectedId,
  (id) => {
    if (!id) {
      localLabel.value = ''
      return
    }
    const n = getNodes.value.find((x: any) => x.id === id)
    localLabel.value = (n?.data?.label || n?.label || '') as string
  },
  { immediate: true },
)

const applyLabel = () => {
  const id = selectedId.value
  if (!id) return
  const value = localLabel.value
  setNodes((nds: any[]) =>
    nds.map((n: any) =>
      n.id === id ? { ...n, label: value, data: { ...(n.data || {}), label: value } } : n,
    ),
  )
}

const clearSelection = () => store.clearSelection()
</script>

<style scoped>
.property-panel { width: 280px; border-left: 1px solid #eee; padding: 12px; }
.empty { color: #999; padding: 8px 0; }
.ops { display: flex; gap: 8px; }
</style>