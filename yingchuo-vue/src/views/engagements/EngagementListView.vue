<template>
  <div class="app-page">
    <el-card class="app-card">
      <template #header>
        <div class="header">
          <div>
            <div class="title">在岗台账</div>
          </div>
        </div>
      </template>

      <el-form :inline="true" class="filters" label-width="70px">
        <el-form-item label="状态">
          <el-select v-model="filters.status" clearable placeholder="全部" style="width: 160px">
            <el-option label="在岗" value="在岗" />
            <el-option label="待到岗" value="待到岗" />
            <el-option label="待离职" value="待离职" />
            <el-option label="离职" value="离职" />
          </el-select>
        </el-form-item>
        <el-form-item label="人员口径">
          <el-select v-model="filters.peopleStatus" clearable placeholder="全部" style="width: 160px">
            <el-option label="在职" value="在职" />
            <el-option label="已转正编" value="已转正编" />
            <el-option label="待离职" value="待离职" />
            <el-option label="待入职" value="待入职" />
            <el-option label="已离职" value="已离职" />
          </el-select>
        </el-form-item>
        <el-form-item label="指标口径">
          <el-select v-model="filters.lifecycleMetric" clearable placeholder="全部" style="width: 180px">
            <el-option label="本月到岗" value="arrivedThisMonth" />
            <el-option label="本月离职" value="leftThisMonth" />
            <el-option label="本年到岗" value="arrivedThisYear" />
            <el-option label="本年离职" value="leftThisYear" />
          </el-select>
        </el-form-item>
        <el-form-item label="试用期">
          <el-select v-model="filters.probationStatus" clearable placeholder="全部" style="width: 180px">
            <el-option label="本月试用期结束" value="本月试用期结束" />
            <el-option label="试用中" value="试用中" />
            <el-option label="已到期" value="已到期" />
            <el-option label="待入职" value="待入职" />
          </el-select>
        </el-form-item>
        <el-form-item label="组织">
          <el-select v-model="filters.orgUnit" clearable placeholder="全部" style="width: 200px">
            <el-option v-for="item in orgOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item label="供应商">
          <el-select v-model="filters.vendorId" clearable placeholder="全部" style="width: 180px">
            <el-option v-for="item in vendorOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="学历">
          <el-select v-model="filters.educationLevel" clearable placeholder="全部" style="width: 140px">
            <el-option v-for="item in educationOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item label="岗位">
          <el-select v-model="filters.positionTitle" clearable filterable placeholder="全部" style="width: 180px">
            <el-option v-for="item in positionOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item label="税前工资">
          <el-select v-model="filters.salaryRange" clearable placeholder="全部" style="width: 160px">
            <el-option v-for="item in salaryRanges" :key="item.key" :label="item.label" :value="item.key" />
          </el-select>
        </el-form-item>
        <el-form-item label="包干价">
          <el-select v-model="filters.packageRange" clearable placeholder="全部" style="width: 160px">
            <el-option v-for="item in packageRanges" :key="item.key" :label="item.label" :value="item.key" />
          </el-select>
        </el-form-item>
      </el-form>

      <el-table :data="rows" style="width: 100%">
        <el-table-column label="人员" min-width="140">
          <template #default="{ row }">
            <el-button link type="primary" @click="goDetail(row.id)">{{ row.candidateName }}</el-button>
          </template>
        </el-table-column>
        <el-table-column label="组织" prop="orgUnit" min-width="180" show-overflow-tooltip />
        <el-table-column label="岗位" prop="positionTitle" min-width="160" show-overflow-tooltip />
        <el-table-column label="供应商" prop="vendorName" min-width="120" show-overflow-tooltip />
        <el-table-column label="学历" prop="educationLevel" width="90" />
        <el-table-column label="用工方式" width="90">
          <template #default="{ row }">
            <el-tag :type="row.employmentType === '外包' ? 'warning' : 'success'">{{ row.employmentType }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="人员口径" width="110">
          <template #default="{ row }">
            <el-tag :type="peopleStatusType(row.peopleStatus)">{{ row.peopleStatus }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="税前工资" width="110">
          <template #default="{ row }">
            {{ formatCurrency(row.preTaxSalary) }}
          </template>
        </el-table-column>
        <el-table-column label="月包干价" width="110">
          <template #default="{ row }">
            {{ formatCurrency(row.monthlyPackagePrice) }}
          </template>
        </el-table-column>
        <el-table-column label="入职日" prop="startDate" width="110" />
        <el-table-column label="离场日" prop="leftDate" width="110" />
        <el-table-column label="试用期截止" prop="probationEndDate" width="120" />
        <el-table-column label="试用期状态" width="120">
          <template #default="{ row }">
            <el-tag :type="probationStatusType(row.probationStatus)">{{ row.probationStatus }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="goDetail(row.id)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDemoStore } from '../../stores/demo'

const router = useRouter()
const route = useRoute()
const store = useDemoStore()

const filters = reactive({
  status: '',
  peopleStatus: '',
  lifecycleMetric: '',
  probationStatus: '',
  orgUnit: '',
  vendorId: '',
  educationLevel: '',
  positionTitle: '',
  salaryRange: '',
  packageRange: ''
})

const sourceRows = computed(() => {
  return store.scopedEngagements
    .map((item) => ({
      ...item,
      candidateName: store.candidateById(item.candidateId)?.name || item.candidateId,
      educationLevel: store.candidateById(item.candidateId)?.educationLevel || '未填写',
      vendorName: item.vendorId ? store.vendorById(item.vendorId)?.name || item.vendorId : '自主招聘',
      positionTitle: item.positionTitle || '岗位待补充',
      preTaxSalary: Number(item.preTaxSalary || 0),
      monthlyPackagePrice: Number(item.monthlyPackagePrice || 0),
      peopleStatus: peopleStatusLabel(item),
      probationStatus: probationStatusLabel(item)
    }))
})

const rows = computed(() => {
  return sourceRows.value
    .filter((item) => (filters.status ? item.status === filters.status : true))
    .filter((item) => (filters.peopleStatus ? item.peopleStatus === filters.peopleStatus : true))
    .filter((item) => {
      if (filters.lifecycleMetric === 'arrivedThisMonth') return isCurrentMonth(item.startDate)
      if (filters.lifecycleMetric === 'leftThisMonth') return isCurrentMonth(item.leftDate)
      if (filters.lifecycleMetric === 'arrivedThisYear') return isCurrentYear(item.startDate)
      if (filters.lifecycleMetric === 'leftThisYear') return isCurrentYear(item.leftDate)
      return true
    })
    .filter((item) => (filters.probationStatus ? item.probationStatus === filters.probationStatus : true))
    .filter((item) => (filters.orgUnit ? item.orgUnit === filters.orgUnit : true))
    .filter((item) => (filters.vendorId ? item.vendorId === filters.vendorId : true))
    .filter((item) => (filters.educationLevel ? item.educationLevel === filters.educationLevel : true))
    .filter((item) => (filters.positionTitle ? item.positionTitle === filters.positionTitle : true))
    .filter((item) => (filters.salaryRange ? inRange(item.preTaxSalary, salaryRanges.find((range) => range.key === filters.salaryRange)) : true))
    .filter((item) => (filters.packageRange ? inRange(item.monthlyPackagePrice, packageRanges.find((range) => range.key === filters.packageRange)) : true))
})

const orgOptions = computed(() => uniq(sourceRows.value.map((item) => item.orgUnit)))
const educationOptions = computed(() => uniq(sourceRows.value.map((item) => item.educationLevel)))
const positionOptions = computed(() => uniq(sourceRows.value.map((item) => item.positionTitle)))
const vendorOptions = computed(() => {
  const seen = new Map()
  sourceRows.value
    .filter((item) => item.vendorId)
    .forEach((item) => {
      if (!seen.has(item.vendorId)) seen.set(item.vendorId, { value: item.vendorId, label: item.vendorName })
    })
  return Array.from(seen.values()).sort((a, b) => a.label.localeCompare(b.label))
})

watch(
  () => route.query,
  (q) => {
    filters.status = typeof q.status === 'string' ? q.status : ''
    filters.peopleStatus = typeof q.peopleStatus === 'string' ? q.peopleStatus : ''
    filters.lifecycleMetric = typeof q.lifecycleMetric === 'string' ? q.lifecycleMetric : ''
    filters.probationStatus = typeof q.probationStatus === 'string' ? q.probationStatus : ''
    filters.orgUnit = typeof q.orgUnit === 'string' ? q.orgUnit : ''
    filters.vendorId = typeof q.vendorId === 'string' ? q.vendorId : ''
    filters.educationLevel = typeof q.educationLevel === 'string' ? q.educationLevel : ''
    filters.positionTitle = typeof q.positionTitle === 'string' ? q.positionTitle : ''
    filters.salaryRange = typeof q.salaryRange === 'string' ? q.salaryRange : ''
    filters.packageRange = typeof q.packageRange === 'string' ? q.packageRange : ''
  },
  { immediate: true }
)

function statusType(status) {
  if (status === '在岗') return 'success'
  if (status === '待到岗') return 'warning'
  if (status === '待离职') return 'danger'
  return 'info'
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
  return date.getFullYear() === new Date().getFullYear()
}

function probationStatusLabel(row) {
  if (row.status === '待到岗' || !row.startDate) return '待入职'
  if (!row.probationEndDate) return '-'
  if (isCurrentMonth(row.probationEndDate)) return '本月试用期结束'
  const probationEnd = parseDate(row.probationEndDate)
  const today = parseDate(new Date().toISOString().slice(0, 10))
  if (probationEnd && today && probationEnd.getTime() < today.getTime()) return '已到期'
  return '试用中'
}

function probationStatusType(status) {
  if (status === '本月试用期结束') return 'warning'
  if (status === '已到期') return 'danger'
  if (status === '试用中') return 'success'
  return 'info'
}

function peopleStatusLabel(row) {
  if (row.status === '待到岗') return '待入职'
  if (row.status === '待离职') return '待离职'
  if (row.status === '离职') return '已离职'
  if (row.regularizationStatus === '已转正编') return '已转正编'
  return '在职'
}

function peopleStatusType(status) {
  if (status === '已转正编') return 'success'
  if (status === '待离职') return 'danger'
  if (status === '待入职') return 'warning'
  if (status === '已离职') return 'info'
  return ''
}

function formatCurrency(value) {
  const amount = Number(value || 0)
  if (!amount) return '-'
  return `${Math.round(amount / 1000)}k`
}

function uniq(list) {
  return Array.from(new Set(list.filter(Boolean))).sort((a, b) => String(a).localeCompare(String(b)))
}

function inRange(value, range) {
  if (!range) return true
  const min = Number.isFinite(range.min) ? range.min : Number.NEGATIVE_INFINITY
  const max = Number.isFinite(range.max) ? range.max : Number.POSITIVE_INFINITY
  return Number(value || 0) >= min && Number(value || 0) < max
}

function goDetail(id) {
  router.push(`/engagements/${id}`)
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
.header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.title {
  font-size: 16px;
  font-weight: 800;
}

.filters {
  margin-bottom: 10px;
}
</style>
