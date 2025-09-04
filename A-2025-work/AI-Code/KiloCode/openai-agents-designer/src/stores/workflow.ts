import { defineStore } from 'pinia'

export type NodeId = string

interface WorkflowState {
  selectedNodeId: NodeId | null
}

export const useWorkflowStore = defineStore('workflow', {
  state: (): WorkflowState => ({
    selectedNodeId: null,
  }),
  actions: {
    selectNode(id: NodeId) {
      this.selectedNodeId = id
    },
    clearSelection() {
      this.selectedNodeId = null
    },
  },
})