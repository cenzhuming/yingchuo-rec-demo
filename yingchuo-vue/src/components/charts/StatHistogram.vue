<template>
  <div class="histogram">
    <button
      v-for="item in normalizedItems"
      :key="item.key"
      type="button"
      class="histogram-item"
      @click="$emit('item-click', item)"
    >
      <div class="histogram-value">{{ item.value }}</div>
      <div class="histogram-column">
        <div class="histogram-fill" :style="{ height: `${item.percent}%`, background: item.color }"></div>
      </div>
      <div class="histogram-label">{{ item.label }}</div>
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
  'linear-gradient(180deg, #93c5fd, #60a5fa)',
  'linear-gradient(180deg, #86efac, #34d399)',
  'linear-gradient(180deg, #fde68a, #fbbf24)'
]

const normalizedItems = computed(() => {
  const source = props.items.map((item, index) => ({
    key: item.key || item.label || `item-${index}`,
    label: item.label || '-',
    value: Number(item.value || 0),
    color: item.color || palette[index % palette.length]
  }))
  const max = Math.max(...source.map((item) => item.value), 1)
  return source.map((item) => ({
    ...item,
    percent: Math.max(item.value > 0 ? 12 : 0, Math.round((item.value / max) * 100))
  }))
})
</script>

<style scoped>
.histogram {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(88px, 1fr));
  gap: 12px;
  align-items: end;
}

.histogram-item {
  border: 1px solid rgba(226, 232, 240, 0.95);
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.98));
  padding: 12px 10px;
  cursor: pointer;
  display: grid;
  justify-items: center;
  gap: 8px;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
}

.histogram-item:hover {
  border-color: rgba(96, 165, 250, 0.36);
  transform: translateY(-2px);
  box-shadow: 0 14px 28px rgba(15, 23, 42, 0.08);
}

.histogram-value {
  color: #0f172a;
  font-size: 17px;
  font-weight: 800;
}

.histogram-column {
  width: 100%;
  height: 132px;
  border-radius: 12px;
  background: linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px rgba(226, 232, 240, 0.9);
}

.histogram-fill {
  width: calc(100% - 18px);
  min-height: 0;
  border-radius: 12px 12px 0 0;
}

.histogram-label {
  color: #475569;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  line-height: 1.5;
}
</style>
