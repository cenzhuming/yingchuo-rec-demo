import { defineStore } from 'pinia'

export const useTabsStore = defineStore('tabs', {
  state: () => ({
    tabs: [{ key: '/dashboard', path: '/dashboard', label: '管理看板', affix: true }]
  }),
  actions: {
    upsert(tab) {
      if (!tab?.key) return
      const key = String(tab.key)
      const existing = this.tabs.find((t) => t.key === key)
      if (existing) {
        existing.path = tab.path ? String(tab.path) : existing.path
        existing.label = tab.label ? String(tab.label) : existing.label
        existing.affix = Boolean(tab.affix ?? existing.affix)
        return
      }
      this.tabs.push({
        key,
        path: tab.path ? String(tab.path) : key,
        label: tab.label ? String(tab.label) : key,
        affix: Boolean(tab.affix)
      })
    },
    remove(key) {
      const k = String(key || '')
      const idx = this.tabs.findIndex((t) => t.key === k)
      if (idx < 0) return
      if (this.tabs[idx]?.affix) return
      this.tabs.splice(idx, 1)
    },
    clearToAffix() {
      this.tabs = this.tabs.filter((t) => t.affix)
    }
  }
})
