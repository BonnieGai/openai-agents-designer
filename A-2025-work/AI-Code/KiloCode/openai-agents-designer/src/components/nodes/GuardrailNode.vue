<template>
  <div class="node guardrail-node">
    <div class="title">Guardrail</div>
    <div class="label">{{ data?.label ?? 'Guardrail node' }}</div>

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
  min-width: 160px;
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

.guardrail-node {
  border-left: 4px solid #f56c6c; /* Element Plus danger color */
}
</style>