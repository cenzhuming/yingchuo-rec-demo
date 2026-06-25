<template>
  <div class="donut-chart">
    <button class="donut-shell" type="button" :style="{ background: gradient }" @click="$emit('segment-click', null)">
      <div class="donut-center">
        <div class="donut-total">{{ total }}</div>
        <div class="donut-label">{{ centerLabel }}</div>
      </div>
    </button>

    <div class="donut-legend">
      <button
        v-for="segment in normalizedSegments"
        :key="segment.key"
        type="button"
        class="legend-item"
        @click="$emit('segment-click', segment)"
      >
        <span class="legend-dot" :style="{ backgroundColor: segment.color }"></span>
        <span class="legend-label">{{ segment.label }}</span>
        <span class="legend-value">{{ segment.value }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  segments: {
    type: Array,
    default: () => []
  },
  total: {
    type: Number,
    default: 0
  },
  centerLabel: {
    type: String,
    default: '总人数'
  }
})

defineEmits(['segment-click'])

const palette = ['#60a5fa', '#34d399', '#fbbf24', '#f87171', '#2dd4bf', '#a78bfa', '#94a3b8']

const normalizedSegments = computed(() =>
  props.segments
    .filter((segment) => Number(segment?.value || 0) > 0)
    .map((segment, index) => ({
      key: segment.key || segment.label || `segment-${index}`,
      label: segment.label || '-',
      value: Number(segment.value || 0),
      color: segment.color || palette[index % palette.length]
    }))
)

const gradient = computed(() => {
  if (!normalizedSegments.value.length) return 'conic-gradient(#e2e8f0 0 100%)'

  let current = 0
  const total = Math.max(
    normalizedSegments.value.reduce((sum, segment) => sum + Number(segment.value || 0), 0),
    1
  )

  const parts = normalizedSegments.value.map((segment) => {
    const start = current
    current += (segment.value / total) * 100
    return `${segment.color} ${start}% ${current}%`
  })

  return `conic-gradient(${parts.join(', ')})`
})
</script>

<style scoped>
.donut-chart {
  display: grid;
  grid-template-columns: minmax(180px, 220px) minmax(0, 1fr);
  gap: 22px;
  align-items: center;
}

.donut-shell {
  width: 220px;
  height: 220px;
  border: 1px solid rgba(226, 232, 240, 0.9);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  cursor: pointer;
  background: conic-gradient(#e2e8f0 0 100%);
  box-shadow:
    inset 0 0 0 12px rgba(241, 245, 249, 0.96),
    0 14px 30px rgba(15, 23, 42, 0.08);
}

.donut-center {
  width: 128px;
  height: 128px;
  border-radius: 50%;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.98));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow:
    inset 0 0 0 1px rgba(226, 232, 240, 0.95),
    0 8px 18px rgba(15, 23, 42, 0.06);
}

.donut-total {
  color: #0f172a;
  font-size: 34px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.02em;
}

.donut-label {
  margin-top: 8px;
  color: #64748b;
  font-size: 12px;
}

.donut-legend {
  display: grid;
  gap: 10px;
}

.legend-item {
  border: 1px solid rgba(226, 232, 240, 0.95);
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.98));
  padding: 12px 14px;
  display: grid;
  grid-template-columns: 12px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
  cursor: pointer;
  text-align: left;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
}

.legend-item:hover {
  border-color: rgba(96, 165, 250, 0.36);
  transform: translateY(-1px);
  box-shadow: 0 14px 28px rgba(15, 23, 42, 0.08);
}

.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 999px;
}

.legend-label {
  color: #334155;
  font-size: 13px;
  font-weight: 600;
}

.legend-value {
  color: #0f172a;
  font-size: 13px;
  font-weight: 800;
}

@media (max-width: 960px) {
  .donut-chart {
    grid-template-columns: 1fr;
    justify-items: center;
  }
}
</style>
