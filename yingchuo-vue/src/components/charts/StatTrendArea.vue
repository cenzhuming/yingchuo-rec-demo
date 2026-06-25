<template>
  <div class="trend-chart">
    <div class="trend-legend">
      <span class="legend-pill">
        <span class="legend-dot legend-dot--joined"></span>
        入职趋势
      </span>
      <span class="legend-pill">
        <span class="legend-dot legend-dot--left"></span>
        离职趋势
      </span>
    </div>

    <div class="trend-canvas">
      <svg viewBox="0 0 360 190" preserveAspectRatio="none" aria-hidden="true">
        <line
          v-for="y in gridLines"
          :key="`grid-${y}`"
          x1="0"
          :y1="y"
          x2="360"
          :y2="y"
          class="trend-grid"
        />
        <path :d="joinedAreaPath" class="trend-area"></path>
        <path :d="joinedLinePath" class="trend-line trend-line--joined"></path>
        <path :d="leftLinePath" class="trend-line trend-line--left"></path>

        <circle
          v-for="point in points"
          :key="`${point.key}-joined`"
          :cx="point.x"
          :cy="point.joinedY"
          r="4"
          class="trend-point trend-point--joined"
        />
        <circle
          v-for="point in points"
          :key="`${point.key}-left`"
          :cx="point.x"
          :cy="point.leftY"
          r="4"
          class="trend-point trend-point--left"
        />
      </svg>
    </div>

    <div class="trend-axis">
      <div v-for="item in normalizedItems" :key="item.key" class="axis-item">
        <div class="axis-label">{{ item.label }}</div>
        <div class="axis-meta">
          <span>入 {{ item.joined }}</span>
          <span>离 {{ item.left }}</span>
        </div>
      </div>
    </div>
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

const normalizedItems = computed(() =>
  props.items.map((item, index) => ({
    key: item.key || item.label || `trend-${index}`,
    label: item.label || '-',
    joined: Number(item.joined || 0),
    left: Number(item.left || 0)
  }))
)

const chartWidth = 360
const chartHeight = 190
const paddingX = 20
const paddingTop = 18
const paddingBottom = 18

const maxValue = computed(() =>
  Math.max(
    ...normalizedItems.value.flatMap((item) => [item.joined, item.left]),
    1
  )
)

const points = computed(() => {
  const list = normalizedItems.value
  if (!list.length) return []

  const innerWidth = chartWidth - paddingX * 2
  const innerHeight = chartHeight - paddingTop - paddingBottom
  const stepX = list.length > 1 ? innerWidth / (list.length - 1) : 0

  return list.map((item, index) => {
    const x = paddingX + stepX * index
    const joinedY = paddingTop + innerHeight - (item.joined / maxValue.value) * innerHeight
    const leftY = paddingTop + innerHeight - (item.left / maxValue.value) * innerHeight

    return {
      ...item,
      x,
      joinedY,
      leftY
    }
  })
})

const gridLines = computed(() => [24, 72, 120, 168])

const joinedLinePath = computed(() => buildLinePath(points.value, 'joinedY'))
const leftLinePath = computed(() => buildLinePath(points.value, 'leftY'))

const joinedAreaPath = computed(() => {
  const list = points.value
  if (!list.length) return ''

  const baseY = chartHeight - paddingBottom
  const start = `M ${list[0].x} ${baseY}`
  const line = list.map((point, index) => `${index === 0 ? 'L' : 'L'} ${point.x} ${point.joinedY}`).join(' ')
  const end = `L ${list[list.length - 1].x} ${baseY} Z`

  return `${start} ${line} ${end}`
})

function buildLinePath(list, field) {
  if (!list.length) return ''
  return list.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point[field]}`).join(' ')
}
</script>

<style scoped>
.trend-chart {
  display: grid;
  gap: 14px;
}

.trend-legend {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.legend-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(241, 245, 249, 0.95);
  color: #475569;
  font-size: 12px;
  font-weight: 600;
}

.legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
}

.legend-dot--joined {
  background: #60a5fa;
}

.legend-dot--left {
  background: #f59e0b;
}

.trend-canvas {
  height: 190px;
  padding: 8px 6px 0;
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.9), rgba(248, 250, 252, 0.98));
}

.trend-canvas svg {
  width: 100%;
  height: 100%;
  display: block;
}

.trend-grid {
  stroke: rgba(148, 163, 184, 0.18);
  stroke-width: 1;
}

.trend-area {
  fill: rgba(96, 165, 250, 0.18);
}

.trend-line {
  fill: none;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.trend-line--joined {
  stroke: #60a5fa;
}

.trend-line--left {
  stroke: #f59e0b;
}

.trend-point {
  stroke: #fff;
  stroke-width: 2;
}

.trend-point--joined {
  fill: #60a5fa;
}

.trend-point--left {
  fill: #f59e0b;
}

.trend-axis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(64px, 1fr));
  gap: 8px;
}

.axis-item {
  padding: 10px 8px;
  border-radius: 14px;
  background: rgba(248, 250, 252, 0.9);
  text-align: center;
}

.axis-label {
  color: #334155;
  font-size: 12px;
  font-weight: 700;
}

.axis-meta {
  margin-top: 6px;
  display: grid;
  gap: 2px;
  color: #64748b;
  font-size: 11px;
}
</style>
