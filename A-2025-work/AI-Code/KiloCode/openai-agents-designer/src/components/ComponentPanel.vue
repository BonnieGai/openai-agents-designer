<template>
  <div class="component-panel">
    <h3>Components</h3>
    <div class="component-list">
      <div class="component-item" draggable="true" @dragstart="onDragStart($event, 'agent')">
        <div class="component-icon"></div>
        <span>Agent</span>
      </div>
      <div class="component-item" draggable="true" @dragstart="onDragStart($event, 'runner')">
        <div class="component-icon"></div>
        <span>Runner</span>
      </div>
      <div class="component-item" draggable="true" @dragstart="onDragStart($event, 'functionTool')">
        <div class="component-icon"></div>
        <span>Function Tool</span>
      </div>
      <div class="component-item" draggable="true" @dragstart="onDragStart($event, 'guardrail')">
        <div class="component-icon"></div>
        <span>Guardrail</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const onDragStart = (event: DragEvent, nodeType: string) => {
  if (event.dataTransfer) {
    event.dataTransfer.setData('application/vueflow', nodeType)
    event.dataTransfer.effectAllowed = 'move'
  }
}
</script>

<style scoped>
.component-panel {
  width: 250px;
  padding: 10px;
  border-right: 1px solid #eee;
}

.component-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.component-item {
  display: flex;
  align-items: center;
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: grab;
}

.component-icon {
  width: 20px;
  height: 20px;
  margin-right: 10px;
  background-color: #ccc;
}
</style>