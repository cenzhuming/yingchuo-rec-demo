<template>
  <div class="app-page dashboard-page">
    <div class="board-orbit board-orbit--a"></div>
    <div class="board-orbit board-orbit--b"></div>

    <div class="dashboard-hero">
      <div class="dashboard-hero__content">
        <div class="dashboard-hero__eyebrow">组织经营视角</div>
        <div class="dashboard-hero__title">管理看板</div>
        <div class="dashboard-hero__sub">聚焦驻场规模、组织结构、供应商贡献与薪酬分布，支持从图表直接穿透到在岗台账明细。</div>
      </div>
      <div class="dashboard-hero__actions">
        <el-button @click="go(primaryWorkbenchEntry.path)">{{ primaryWorkbenchEntry.label }}</el-button>
        <el-button type="primary" @click="goEngagements()">查看在岗台账</el-button>
        <el-button v-if="canAccessSalaryOverview" @click="go({ path: '/salary-board' })">查看定薪总览</el-button>
      </div>
    </div>

    <div class="summary-grid">
      <el-card v-for="card in executiveCards" :key="card.label" class="app-card summary-card clickable" :class="card.tone" @click="card.onClick()">
        <div class="summary-label">{{ card.label }}</div>
        <div class="summary-value" :class="card.emphasis">{{ card.value }}</div>
      </el-card>
    </div>

    <el-row :gutter="12" class="dashboard-row">
      <el-col :xs="24" :lg="12" :xl="12">
        <el-card class="app-card card-fill panel-card panel-card--department">
          <template #header>
            <div class="card-header">
              <div>
                <div class="section-title">各部门人数</div>
              </div>
              <el-button link type="primary" @click="goEngagements()">查看全部</el-button>
            </div>
          </template>
          <StatBarChart v-if="departmentItems.length" :items="departmentItems" @item-click="onDepartmentClick" />
          <div v-else class="empty">暂无部门数据</div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12" :xl="12">
        <el-card class="app-card card-fill panel-card panel-card--trend">
          <template #header>
            <div class="card-header">
              <div>
                <div class="section-title">近 6 个月入离职趋势</div>
              </div>
            </div>
          </template>
          <StatTrendArea :items="lifecycleTrendItems" />
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="dashboard-row">
      <el-col :xs="24" :lg="12" :xl="12">
        <el-card class="app-card card-fill panel-card panel-card--people">
          <template #header>
            <div class="card-header">
              <div>
                <div class="section-title">人数分布</div>
              </div>
            </div>
          </template>
          <StatDonutChart :segments="peopleStatusSegments" :total="peopleStatusTotal" center-label="人员总量" @segment-click="onPeopleStatusClick" />
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12" :xl="12">
        <el-card class="app-card card-fill panel-card panel-card--position">
          <template #header>
            <div class="card-header">
              <div>
                <div class="section-title">岗位分布</div>
              </div>
            </div>
          </template>
          <StatBarChart v-if="positionItems.length" :items="positionItems" @item-click="onPositionClick" />
          <div v-else class="empty">暂无岗位数据</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="dashboard-row">
      <el-col :xs="24" :lg="12" :xl="12">
        <el-card class="app-card card-fill panel-card panel-card--education">
          <template #header>
            <div class="card-header">
              <div>
                <div class="section-title">学历分布</div>
              </div>
            </div>
          </template>
          <StatBarChart v-if="educationItems.length" :items="educationItems" @item-click="onEducationClick" />
          <div v-else class="empty">暂无学历数据</div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12" :xl="12">
        <el-card class="app-card card-fill panel-card panel-card--vendor">
          <template #header>
            <div class="card-header">
              <div>
                <div class="section-title">供应商招聘人数</div>
              </div>
            </div>
          </template>
          <StatBarChart v-if="vendorItems.length" :items="vendorItems" @item-click="onVendorClick" />
          <div v-else class="empty">暂无供应商数据</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="dashboard-row">
      <el-col :xs="24" :lg="12" :xl="12">
        <el-card class="app-card card-fill panel-card panel-card--salary">
          <template #header>
            <div class="card-header">
              <div>
                <div class="section-title">税前工资分布</div>
              </div>
            </div>
          </template>
          <StatHistogram v-if="salaryRangeItems.length" :items="salaryRangeItems" @item-click="onSalaryRangeClick" />
          <div v-else class="empty">暂无薪资数据</div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12" :xl="12">
        <el-card class="app-card card-fill panel-card panel-card--package">
          <template #header>
            <div class="card-header">
              <div>
                <div class="section-title">人员月包干价分布</div>
              </div>
            </div>
          </template>
          <StatHistogram v-if="packageRangeItems.length" :items="packageRangeItems" @item-click="onPackageRangeClick" />
          <div v-else class="empty">暂无包干价数据</div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import StatBarChart from '../components/charts/StatBarChart.vue'
import StatDonutChart from '../components/charts/StatDonutChart.vue'
import StatHistogram from '../components/charts/StatHistogram.vue'
import StatTrendArea from '../components/charts/StatTrendArea.vue'
import { useDemoStore } from '../stores/demo'

const router = useRouter()
const store = useDemoStore()
const currentUserRoles = computed(() => store.currentUserRoles)
const canAccessSalaryOverview = computed(() => currentUserRoles.value.includes('Admin') || ['HR', 'HiringLead'].some((role) => currentUserRoles.value.includes(role)))
const primaryWorkbenchEntry = computed(() => ({ path: '/role-workbench', label: '进入工作台' }))

const scopeOrgUnits = computed(() => {
  if (Array.isArray(store.currentUserOrgUnits) && store.currentUserOrgUnits.length) return store.currentUserOrgUnits
  return Array.from(new Set(store.engagements.map((item) => item.orgUnit).filter(Boolean)))
})

const scopedRows = computed(() => {
  const allowed = new Set(scopeOrgUnits.value)
  return store.engagements
    .filter((item) => allowed.has(item.orgUnit))
    .map((item) => {
      const candidate = store.candidateById(item.candidateId)
      return {
        ...item,
        candidateName: candidate?.name || item.candidateId,
        educationLevel: candidate?.educationLevel || '未填写',
        vendorName: item.vendorId ? store.vendorById(item.vendorId)?.name || item.vendorId : '自主招聘',
        positionTitle: item.positionTitle || '岗位待补充',
        preTaxSalary: Number(item.preTaxSalary || 0),
        monthlyPackagePrice: Number(item.monthlyPackagePrice || 0),
        peopleStatus: peopleStatusLabel(item)
      }
    })
})

const activeRows = computed(() => scopedRows.value.filter((item) => item.status !== '离职'))

const metrics = computed(() => ({
  staffed: activeRows.value.length,
  arrivedThisMonth: activeRows.value.filter((item) => isCurrentMonth(item.startDate)).length,
  leftThisMonth: scopedRows.value.filter((item) => isCurrentMonth(item.leftDate)).length,
  arrivedThisYear: activeRows.value.filter((item) => isCurrentYear(item.startDate)).length,
  leftThisYear: scopedRows.value.filter((item) => isCurrentYear(item.leftDate)).length
}))

const executiveCards = computed(() => [
  {
    index: '01',
    kicker: 'Headcount',
    tone: 'summary-card--violet',
    label: '驻场总人数',
    value: metrics.value.staffed,
    meta: '当前在岗、待离职、待到岗的有效人员',
    emphasis: '',
    onClick: () => goEngagements()
  },
  {
    index: '02',
    kicker: 'Monthly',
    tone: 'summary-card--blue',
    label: '本月入职',
    value: metrics.value.arrivedThisMonth,
    meta: '按实际入职日期统计',
    emphasis: metrics.value.arrivedThisMonth > 0 ? '' : 'warning',
    onClick: () => goEngagements({ lifecycleMetric: 'arrivedThisMonth' })
  },
  {
    index: '03',
    kicker: 'Monthly',
    tone: 'summary-card--rose',
    label: '本月离职',
    value: metrics.value.leftThisMonth,
    meta: '按实际离场日期统计',
    emphasis: metrics.value.leftThisMonth > 0 ? 'danger' : '',
    onClick: () => goEngagements({ lifecycleMetric: 'leftThisMonth' })
  },
  {
    index: '04',
    kicker: 'Yearly',
    tone: 'summary-card--cyan',
    label: '本年入职',
    value: metrics.value.arrivedThisYear,
    meta: '按本年度实际入职日期统计',
    emphasis: '',
    onClick: () => goEngagements({ lifecycleMetric: 'arrivedThisYear' })
  },
  {
    index: '05',
    kicker: 'Yearly',
    tone: 'summary-card--amber',
    label: '本年离职',
    value: metrics.value.leftThisYear,
    meta: '按本年度实际离场日期统计',
    emphasis: metrics.value.leftThisYear > 0 ? 'danger' : '',
    onClick: () => goEngagements({ lifecycleMetric: 'leftThisYear' })
  }
])

const departmentItems = computed(() => {
  const groups = groupCount(activeRows.value, (item) => item.orgUnit).slice(0, 6)
  return groups.map((item) => ({
    ...item,
    meta: `占比 ${percentText(item.value, Math.max(metrics.value.staffed, 1))}`
  }))
})

const peopleStatusSegments = computed(() =>
  groupCount(scopedRows.value, (item) => item.peopleStatus).map((item, index) => ({
    ...item,
    color: ['#60a5fa', '#34d399', '#fbbf24', '#f87171', '#94a3b8'][index % 5]
  }))
)

const peopleStatusTotal = computed(() => scopedRows.value.length)

const educationItems = computed(() => groupCount(activeRows.value, (item) => item.educationLevel).slice(0, 6))

const positionItems = computed(() => groupCount(activeRows.value, (item) => item.positionTitle).slice(0, 6))

const vendorItems = computed(() => {
  const groups = new Map()
  scopedRows.value
    .filter((item) => item.vendorId)
    .forEach((item) => {
      const key = item.vendorId
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          label: item.vendorName,
          value: 0,
          activeCount: 0
        })
      }
      const row = groups.get(key)
      row.value += 1
      if (item.status !== '离职') row.activeCount += 1
    })

  return Array.from(groups.values())
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
    .slice(0, 6)
    .map((item) => ({
      ...item,
      meta: `当前在岗 ${item.activeCount}`
    }))
})

const salaryRangeItems = computed(() => buildRangeItems(activeRows.value, 'preTaxSalary', salaryRanges))

const packageRangeItems = computed(() => buildRangeItems(activeRows.value, 'monthlyPackagePrice', packageRanges))

const lifecycleTrendItems = computed(() => {
  const buckets = recentMonths(6).map((month) => ({
    ...month,
    joined: 0,
    left: 0
  }))

  scopedRows.value.forEach((item) => {
    const startDate = parseDate(item.startDate)
    if (startDate) {
      const key = monthKey(startDate)
      const target = buckets.find((bucket) => bucket.key === key)
      if (target) target.joined += 1
    }

    const leftDate = parseDate(item.leftDate)
    if (leftDate) {
      const key = monthKey(leftDate)
      const target = buckets.find((bucket) => bucket.key === key)
      if (target) target.left += 1
    }
  })

  return buckets
})

function groupCount(list, pick) {
  const groups = new Map()
  list.forEach((item) => {
    const key = String(pick(item) || '-')
    if (!groups.has(key)) groups.set(key, { key, label: key, value: 0 })
    groups.get(key).value += 1
  })
  return Array.from(groups.values()).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
}

function buildRangeItems(list, field, ranges) {
  return ranges.map((range) => ({
    key: range.key,
    label: range.label,
    value: list.filter((item) => inRange(Number(item[field] || 0), range)).length
  }))
}

function peopleStatusLabel(row) {
  if (row.status === '待到岗') return '待入职'
  if (row.status === '待离职') return '待离职'
  if (row.status === '离职') return '已离职'
  if (row.regularizationStatus === '已转正编') return '已转正编'
  return '在职'
}

function inRange(value, range) {
  if (!Number.isFinite(value)) return false
  const min = Number.isFinite(range.min) ? range.min : Number.NEGATIVE_INFINITY
  const max = Number.isFinite(range.max) ? range.max : Number.POSITIVE_INFINITY
  return value >= min && value < max
}

function percentText(value, total) {
  if (!total) return '0%'
  return `${Math.round((Number(value || 0) / Number(total || 1)) * 100)}%`
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function recentMonths(count) {
  const now = new Date()
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1)
    return {
      key: monthKey(date),
      label: `${date.getMonth() + 1}月`
    }
  })
}

function parseDate(dateStr) {
  if (!dateStr) return null
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr)) ? `${dateStr}T00:00:00` : dateStr
  const value = new Date(normalized)
  return Number.isFinite(value.getTime()) ? value : null
}

function isCurrentMonth(dateStr) {
  const date = parseDate(dateStr)
  if (!date) return false
  const now = new Date()
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
}

function isCurrentYear(dateStr) {
  const date = parseDate(dateStr)
  if (!date) return false
  const now = new Date()
  return date.getFullYear() === now.getFullYear()
}

function go(target) {
  router.push(target).catch(() => {})
}

function goEngagements(query = {}) {
  router.push({ path: '/engagements', query }).catch(() => {})
}

function onDepartmentClick(item) {
  goEngagements({ orgUnit: item.key })
}

function onPeopleStatusClick(segment) {
  if (!segment) {
    goEngagements()
    return
  }
  goEngagements({ peopleStatus: segment.key })
}

function onEducationClick(item) {
  goEngagements({ educationLevel: item.key })
}

function onPositionClick(item) {
  goEngagements({ positionTitle: item.key })
}

function onVendorClick(item) {
  goEngagements({ vendorId: item.key })
}

function onSalaryRangeClick(item) {
  goEngagements({ salaryRange: item.key })
}

function onPackageRangeClick(item) {
  goEngagements({ packageRange: item.key })
}

const salaryRanges = [
  { key: 'lt15000', label: '15k以下', min: 0, max: 15000 },
  { key: '15000-20000', label: '15k-20k', min: 15000, max: 20000 },
  { key: '20000-25000', label: '20k-25k', min: 20000, max: 25000 },
  { key: '25000-30000', label: '25k-30k', min: 25000, max: 30000 },
  { key: '30000plus', label: '30k及以上', min: 30000, max: Number.POSITIVE_INFINITY }
]

const packageRanges = [
  { key: 'lt20000', label: '2w以下', min: 0, max: 20000 },
  { key: '20000-30000', label: '2w-3w', min: 20000, max: 30000 },
  { key: '30000-40000', label: '3w-4w', min: 30000, max: 40000 },
  { key: '40000-50000', label: '4w-5w', min: 40000, max: 50000 },
  { key: '50000plus', label: '5w及以上', min: 50000, max: Number.POSITIVE_INFINITY }
]
</script>

<style scoped>
.dashboard-page {
  position: relative;
  width: 100%;
  max-width: 1440px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
  border-radius: 24px;
  margin: 0 auto;
  background:
    radial-gradient(circle at top left, rgba(59, 130, 246, 0.08), transparent 32%),
    radial-gradient(circle at right 20%, rgba(16, 185, 129, 0.06), transparent 28%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, rgba(248, 250, 252, 1) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    0 14px 44px rgba(15, 23, 42, 0.05);
}

.dashboard-page > * {
  position: relative;
  z-index: 1;
}

.board-orbit {
  position: absolute;
  z-index: 0;
  border-radius: 999px;
  filter: blur(14px);
  pointer-events: none;
  opacity: 0.75;
}

.board-orbit--a {
  top: -48px;
  right: 8%;
  width: 220px;
  height: 220px;
  background: radial-gradient(circle, rgba(59, 130, 246, 0.14) 0%, rgba(59, 130, 246, 0) 70%);
}

.board-orbit--b {
  bottom: 40px;
  left: -40px;
  width: 180px;
  height: 180px;
  background: radial-gradient(circle, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0) 70%);
}

.dashboard-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding: 20px 22px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 22px;
  background:
    radial-gradient(circle at top right, rgba(59, 130, 246, 0.08), transparent 30%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(248, 250, 252, 0.98));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    0 16px 40px rgba(15, 23, 42, 0.07);
}

.dashboard-hero__content {
  min-width: 0;
}

.dashboard-hero__eyebrow {
  color: rgba(37, 99, 235, 0.9);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.dashboard-hero__title {
  margin-top: 8px;
  color: #0f172a;
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.dashboard-hero__sub {
  margin-top: 8px;
  max-width: 760px;
  color: rgba(71, 85, 105, 0.86);
  font-size: 13px;
  line-height: 1.7;
}

.dashboard-hero__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.dashboard-hero__actions :deep(.el-button:not(.el-button--primary)) {
  color: #0f172a;
  border-color: rgba(148, 163, 184, 0.26);
  background: rgba(15, 23, 42, 0.02);
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  height: 100%;
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.6),
    0 16px 40px rgba(15, 23, 42, 0.08);
}

.summary-card::before {
  content: '';
  position: absolute;
  inset: 0 auto auto 0;
  width: 100%;
  height: 4px;
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.75), rgba(255, 255, 255, 0));
}

.summary-card--violet {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 1));
}

.summary-card--blue {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 1));
}

.summary-card--rose {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 1));
}

.summary-card--cyan {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 1));
}

.summary-card--amber {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 1));
}

.summary-card :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  padding: 18px 18px 16px;
}

.summary-label {
  color: #475569;
  font-size: 13px;
  font-weight: 700;
}

.summary-value {
  color: #111827;
  font-size: 38px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.02em;
}

.summary-value.warning {
  color: #b45309;
}

.summary-value.danger {
  color: #b91c1c;
}

.clickable {
  cursor: pointer;
  user-select: none;
}

.clickable:hover {
  transform: translateY(-2px);
}

.dashboard-row {
  margin-top: 0 !important;
}

.card-fill {
  height: 100%;
}

.panel-card {
  position: relative;
  overflow: hidden;
  border-radius: 22px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.94) 0%, rgba(248, 250, 252, 0.98) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.72),
    0 18px 46px rgba(15, 23, 42, 0.07);
}

.panel-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: linear-gradient(90deg, rgba(59, 130, 246, 0.65), rgba(56, 189, 248, 0.35));
}

.panel-card--people::before {
  background: linear-gradient(90deg, rgba(16, 185, 129, 0.65), rgba(59, 130, 246, 0.3));
}

.panel-card--trend::before {
  background: linear-gradient(90deg, rgba(96, 165, 250, 0.65), rgba(245, 158, 11, 0.28));
}

.panel-card--education::before {
  background: linear-gradient(90deg, rgba(147, 51, 234, 0.55), rgba(59, 130, 246, 0.28));
}

.panel-card--position::before {
  background: linear-gradient(90deg, rgba(6, 182, 212, 0.55), rgba(59, 130, 246, 0.28));
}

.panel-card--vendor::before {
  background: linear-gradient(90deg, rgba(245, 158, 11, 0.6), rgba(248, 113, 113, 0.3));
}

.panel-card--salary::before {
  background: linear-gradient(90deg, rgba(59, 130, 246, 0.6), rgba(139, 92, 246, 0.3));
}

.panel-card--package::before {
  background: linear-gradient(90deg, rgba(20, 184, 166, 0.55), rgba(16, 185, 129, 0.3));
}

.panel-card :deep(.el-card__header) {
  padding: 18px 20px 16px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}

.panel-card :deep(.el-card__body) {
  padding: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.section-title {
  margin-top: 0;
  color: #0f172a;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.01em;
}

.empty {
  padding: 26px 0 12px;
  color: #94a3b8;
  font-size: 13px;
}

@media (max-width: 1440px) {
  .summary-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .dashboard-hero {
    flex-direction: column;
    align-items: flex-start;
  }

  .dashboard-hero__actions {
    justify-content: flex-start;
  }

  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 640px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .summary-value {
    font-size: 32px;
  }
}
</style>
