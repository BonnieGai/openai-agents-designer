<template>
  <div class="node function-tool-node">
    <div class="title">Function Tool</div>
    <div class="label">{{ data?.label ?? 'Function tool node' }}</div>

    <Handle id="in" type="target" :position="Position.Left" />
    <Handle id="out" type="source" :position="Position.Right" />
  </div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'

defineProps<{
  id: string
  data?: Record<string, any>
}>()
</script>

<style scoped>
.node {
  min-width: 180px;
  padding: 10px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  font-size: 12px;
}

.title {
  font-weight: 600;
  margin-bottom: 4px;
}

.function-tool-node {
  border-left: 4px solid #e6a23c; /* Element Plus warning color */
}
</style>