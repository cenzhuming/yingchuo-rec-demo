<template>
  <div class="bar-chart">
    <button
      v-for="item in normalizedItems"
      :key="item.key"
      type="button"
      class="bar-row"
      @click="$emit('item-click', item)"
    >
      <div class="bar-head">
        <span class="bar-label">{{ item.label }}</span>
        <span class="bar-value">{{ item.value }}</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill" :style="{ width: `${item.percent}%`, background: item.color }"></div>
      </div>
      <div v-if="item.meta" class="bar-meta">{{ item.meta }}</div>
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  items: {
    type: Array,
    default: () => []
  }
})

defineEmits(['item-click'])

const palette = [
  'linear-gradient(90deg, #93c5fd, #60a5fa)',
  'linear-gradient(90deg, #86efac, #34d399)',
  'linear-gradient(90deg, #fde68a, #fbbf24)'
]

const normalizedItems = computed(() => {
  const source = props.items.map((item, index) => ({
    key: item.key || item.label || `item-${index}`,
    label: item.label || '-',
    value: Number(item.value || 0),
    meta: item.meta || '',
    color: item.color || palette[index % palette.length]
  }))

  const max = Math.max(...source.map((item) => item.value), 1)
  return source.map((item) => ({
    ...item,
    percent: Math.max(6, Math.round((item.value / max) * 100))
  }))
})
</script>

<style scoped>
.bar-chart {
  display: grid;
  gap: 10px;
}

.bar-row {
  border: 1px solid rgba(226, 232, 240, 0.95);
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.98));
  padding: 12px 14px;
  cursor: pointer;
  text-align: left;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
}

.bar-row:hover {
  border-color: rgba(96, 165, 250, 0.36);
  transform: translateY(-1px);
  box-shadow: 0 14px 28px rgba(15, 23, 42, 0.08);
}

.bar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.bar-label {
  color: #334155;
  font-size: 13px;
  font-weight: 700;
}

.bar-value {
  color: #0f172a;
  font-size: 17px;
  font-weight: 800;
}

.bar-track {
  height: 8px;
  margin-top: 10px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(226, 232, 240, 0.9);
}

.bar-fill {
  height: 100%;
  min-width: 6%;
  border-radius: 999px;
}

.bar-meta {
  margin-top: 8px;
  color: #64748b;
  font-size: 12px;
}
</style>
