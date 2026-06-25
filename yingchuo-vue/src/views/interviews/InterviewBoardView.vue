<template>
  <div class="app-page">
    <section class="page-hero">
      <div class="page-hero__content">
        <div class="page-hero__eyebrow">面试协同总览</div>
        <div class="page-hero__title">面试台账</div>
        <div class="page-hero__sub">面向领导、管理员和招聘运营查看面试全局进展，追踪面试排期、反馈进度、卡点预警与通过率。</div>
      </div>
      <div class="page-hero__actions">
        <el-button @click="go(backTarget.path)">{{ backTarget.label }}</el-button>
      </div>
    </section>

    <div class="summary-row">
      <el-card v-for="card in summaryCards" :key="card.label" class="app-card summary-card clickable" @click="card.onClick && card.onClick()">
        <div class="summary-label">{{ card.label }}</div>
        <div class="summary-value" :class="card.emphasis">{{ card.value }}</div>
        <div class="summary-meta">{{ card.meta }}</div>
      </el-card>
    </div>

    <el-card class="app-card">
      <template #header>
        <div class="card-header">
          <div>
            <div class="section-title">面试全量列表</div>
            <div class="section-sub">按面试状态与轮次定位，追踪面试官排期、反馈进度与逾期情况。</div>
          </div>
        </div>
      </template>

      <el-form :inline="true" class="filters" label-width="70px">
        <el-form-item label="面试状态">
          <el-select v-model="filters.status" clearable placeholder="全部" style="width: 140px">
            <el-option label="待安排" value="待安排" />
            <el-option label="待开始" value="待开始" />
            <el-option label="已完成" value="已完成" />
            <el-option label="已取消" value="已取消" />
          </el-select>
        </el-form-item>
        <el-form-item label="反馈状态">
          <el-select v-model="filters.feedback" clearable placeholder="全部" style="width: 140px">
            <el-option label="未开始" value="未开始" />
            <el-option label="已提交" value="已提交" />
          </el-select>
        </el-form-item>
        <el-form-item label="轮次">
          <el-select v-model="filters.round" clearable placeholder="全部" style="width: 120px">
            <el-option label="一面" value="一面" />
            <el-option label="终面" value="终面" />
          </el-select>
        </el-form-item>
        <el-form-item label="面试官">
          <el-select v-model="filters.interviewer" clearable placeholder="全部" style="width: 160px">
            <el-option v-for="u in interviewerOptions" :key="u.userId" :label="u.name" :value="u.userId" />
          </el-select>
        </el-form-item>
        <el-form-item label="组织">
          <el-select v-model="filters.orgUnit" clearable placeholder="全部" style="width: 200px">
            <el-option v-for="org in orgOptions" :key="org" :label="org" :value="org" />
          </el-select>
        </el-form-item>
        <el-form-item label="岗位">
          <el-select v-model="filters.demand" clearable filterable placeholder="全部" style="width: 220px">
            <el-option v-for="d in demandOptions" :key="d.id" :label="d.title" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键字">
          <el-input v-model="filters.q" clearable placeholder="候选人/需求编号" style="width: 220px" />
        </el-form-item>
      </el-form>

      <el-table :data="rows" style="width: 100%">
        <el-table-column label="候选人/岗位" min-width="200">
          <template #default="{ row }">
            <div class="entity-title">{{ row.candidateName }}</div>
            <div class="entity-sub">{{ row.demandTitle }} · {{ row.applicationId }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="round" label="轮次" width="70" />
        <el-table-column prop="interviewerName" label="面试官" width="100" />
        <el-table-column label="面试时间" width="150">
          <template #default="{ row }">
            <div>{{ formatInterviewTime(row.scheduledAt) }}</div>
            <div class="cell-sub">{{ row.mode || '-' }} · {{ row.durationMinutes || '-' }}min</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small" effect="plain">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="反馈" width="90">
          <template #default="{ row }">
            <div v-if="row.status !== '已完成'">-</div>
            <el-tag v-else-if="row.feedbackStatus === '已提交'" type="success" size="small" effect="plain">已提交</el-tag>
            <el-tag v-else type="warning" size="small" effect="plain">待反馈</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="结论" width="80">
          <template #default="{ row }">
            <span v-if="row.status !== '已完成'">-</span>
            <span v-else :style="{ color: resultColor(row.result) }">{{ row.result }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="score" label="评分" width="70">
          <template #default="{ row }">
            <span v-if="row.status !== '已完成'">-</span>
            <span v-else>{{ row.score || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="风险点" min-width="140">
          <template #default="{ row }">
            <span class="cell-text">{{ row.risks || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="go(`/applications/${row.applicationId}`)">应聘详情</el-button>
            <el-button
              v-if="row.status === '已完成' && row.feedbackStatus !== '已提交'"
              link
              type="warning"
              @click="remindFeedback(row)"
            >提醒反馈</el-button>
            <el-button
              v-if="row.status === '待安排'"
              link
              type="primary"
              @click="go(`/applications/${row.applicationId}`)"
            >安排面试</el-button>
            <el-button
              v-if="row.status === '待开始'"
              link
              type="warning"
              @click="go(`/applications/${row.applicationId}`)"
            >改期</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useDemoStore } from '../../stores/demo'

const route = useRoute()
const router = useRouter()
const store = useDemoStore()

const currentUserRoles = computed(() => store.currentUserRoles)

const backTarget = computed(() => {
  if (currentUserRoles.value.includes('Admin')) return { path: '/dashboard', label: '返回管理看板' }
  if (currentUserRoles.value.includes('HiringLead') || currentUserRoles.value.includes('Manager')) return { path: '/role-workbench', query: { view: 'hiring' }, label: '返回工作台' }
  if (currentUserRoles.value.includes('HR')) return { path: '/role-workbench', query: { view: 'hr' }, label: '返回工作台' }
  if (currentUserRoles.value.includes('Interviewer')) return { path: '/role-workbench', query: { view: 'interviewer' }, label: '返回工作台' }
  return { path: '/role-workbench', label: '返回工作台' }
})

const filters = reactive({
  status: '',
  feedback: '',
  round: '',
  interviewer: '',
  orgUnit: '',
  demand: '',
  q: ''
})

watch(
  () => route.query,
  (query) => {
    filters.status = typeof query.status === 'string' ? query.status : ''
    filters.feedback = typeof query.feedback === 'string' ? query.feedback : ''
    filters.round = typeof query.round === 'string' ? query.round : ''
    filters.interviewer = typeof query.interviewer === 'string' ? query.interviewer : ''
    filters.orgUnit = typeof query.orgUnit === 'string' ? query.orgUnit : ''
    filters.demand = typeof query.demand === 'string' ? query.demand : ''
    filters.q = typeof query.q === 'string' ? query.q : ''
  },
  { immediate: true }
)

const allInterviews = computed(() => {
  return store.allInterviewRounds
})

const interviewerOptions = computed(() => {
  const seen = new Set()
  const list = []
  store.allInterviewRounds.forEach((item) => {
    const ids = Array.isArray(item.interviewerUserIds) && item.interviewerUserIds.length ? item.interviewerUserIds : (item.interviewerUserId ? [item.interviewerUserId] : [])
    ids.forEach((uid) => {
      if (!seen.has(uid)) {
        seen.add(uid)
        const user = store.users.find((u) => u.id === uid)
        list.push({ userId: uid, name: user?.name || uid })
      }
    })
  })
  return list.sort((a, b) => a.name.localeCompare(b.name))
})

const orgOptions = computed(() => {
  const seen = new Set()
  store.allInterviewRounds.forEach((item) => {
    if (item.orgUnit && item.orgUnit !== '-') seen.add(item.orgUnit)
  })
  return [...seen].sort()
})

const demandOptions = computed(() => {
  const seen = new Set()
  const list = []
  store.allInterviewRounds.forEach((item) => {
    if (!seen.has(item.demandId)) {
      seen.add(item.demandId)
      list.push({ id: item.demandId, title: item.demandTitle })
    }
  })
  return list.sort((a, b) => a.title.localeCompare(b.title))
})

const rows = computed(() => {
  const q = filters.q.trim().toLowerCase()
  return allInterviews.value.filter((item) => {
    if (filters.status && item.status !== filters.status) return false
    if (filters.feedback) {
      if (item.status !== '已完成') return false
      if (item.feedbackStatus !== filters.feedback) return false
    }
    if (filters.round && item.round !== filters.round) return false
    if (filters.interviewer) {
      const ids = Array.isArray(item.interviewerUserIds) && item.interviewerUserIds.length ? item.interviewerUserIds : (item.interviewerUserId ? [item.interviewerUserId] : [])
      if (!ids.includes(filters.interviewer)) return false
    }
    if (filters.orgUnit && item.orgUnit !== filters.orgUnit) return false
    if (filters.demand && item.demandId !== filters.demand) return false
    if (q) {
      return [item.candidateName, item.applicationId, item.demandTitle].some((v) => String(v || '').toLowerCase().includes(q))
    }
    return true
  })
})

const summaryCards = computed(() => {
  const all = allInterviews.value
  const pendingArrange = all.filter((i) => i.status === '待安排').length

  const now = new Date()
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1))
  weekStart.setHours(0, 0, 0, 0)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  weekEnd.setHours(23, 59, 59, 999)

  const thisWeekInterviews = all.filter((i) => {
    if (!i.scheduledAt) return false
    const d = new Date(i.scheduledAt)
    return d >= weekStart && d <= weekEnd && ['待开始', '已完成'].includes(i.status)
  })

  const pendingFeedback = all.filter((i) => i.status === '已完成' && i.feedbackStatus !== '已提交').length

  const thisWeekCompleted = thisWeekInterviews.filter((i) => i.status === '已完成')
  const thisWeekPassed = thisWeekCompleted.filter((i) => i.result === '通过').length
  const passRate = thisWeekCompleted.length > 0 ? Math.round((thisWeekPassed / thisWeekCompleted.length) * 100) : 0

  return [
    {
      label: '待安排面试',
      value: pendingArrange,
      emphasis: 'warning',
      meta: '待安排时间',
      onClick: () => updateQuery({ status: '待安排', feedback: '', round: '', interviewer: '', orgUnit: '', demand: '', q: '' })
    },
    {
      label: '本周面试',
      value: thisWeekInterviews.length,
      emphasis: 'default',
      meta: `通过 ${thisWeekPassed} / ${thisWeekCompleted.length} 已完成`,
      onClick: () => updateQuery({ status: '已完成', feedback: '', round: '', interviewer: '', orgUnit: '', demand: '', q: '' })
    },
    {
      label: '待提交反馈',
      value: pendingFeedback,
      emphasis: 'danger',
      meta: '已完成待反馈',
      onClick: () => updateQuery({ status: '已完成', feedback: '未开始', round: '', interviewer: '', orgUnit: '', demand: '', q: '' })
    },
    {
      label: '本周通过率',
      value: passRate + '%',
      emphasis: passRate >= 60 ? 'success' : 'warning',
      meta: '通过数 / 已完成数',
      onClick: () => {}
    }
  ]
})

function formatInterviewTime(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function statusTagType(status) {
  if (status === '待安排') return 'info'
  if (status === '待开始') return 'warning'
  if (status === '已完成') return 'success'
  if (status === '已取消') return 'danger'
  return 'info'
}

function resultColor(result) {
  if (result === '通过') return '#22c55e'
  if (result === '不通过') return '#ef4444'
  if (result === '待定') return '#f59e0b'
  return '#64748b'
}

function updateQuery(query) {
  router.replace({ path: route.path, query: { ...route.query, ...query } }).catch(() => {})
}

function go(target) {
  router.push(target)
}

function remindFeedback(row) {
  const interviewerName = row.interviewerName || '面试官'
  ElMessage.success(`已向${interviewerName}发送反馈提醒（站内消息）`)
}
</script>

<style scoped>
.page-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.page-hero__content {
  min-width: 0;
}

.page-hero__eyebrow {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.page-hero__title {
  margin-top: 4px;
  color: var(--el-text-color-primary);
  font-size: 18px;
  font-weight: 600;
}

.page-hero__sub {
  margin-top: 6px;
  max-width: 840px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.page-hero__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.summary-row {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
}

.summary-card {
  flex: 1;
  min-width: 0;
}

.summary-card :deep(.el-card__body) {
  padding: 14px 16px;
}

.summary-label {
  font-size: 12px;
  color: #7b8097;
  font-weight: 600;
}

.summary-value {
  margin-top: 6px;
  font-size: 24px;
  line-height: 1;
  font-weight: 800;
  color: #2b2370;
}

.summary-value.warning {
  color: #b45309;
}

.summary-value.danger {
  color: #b91c1c;
}

.summary-value.success {
  color: #16a34a;
}

.summary-meta {
  margin-top: 6px;
  color: #64748b;
  font-size: 11px;
  line-height: 1.5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.section-title {
  color: #1f2340;
  font-size: 16px;
  font-weight: 700;
}

.section-sub {
  margin-top: 4px;
  color: #7b8097;
  font-size: 12px;
  line-height: 1.6;
}

.filters {
  margin-bottom: 10px;
}

.entity-title {
  font-weight: 700;
  color: #1f2937;
}

.entity-sub,
.cell-sub {
  margin-top: 2px;
  color: #64748b;
  font-size: 12px;
  line-height: 1.6;
}

.cell-text {
  color: #374151;
  line-height: 1.5;
}

.clickable {
  cursor: pointer;
}

@media (max-width: 960px) {
  .page-hero,
  .card-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .summary-row {
    flex-wrap: wrap;
  }

  .summary-card {
    flex: 1 1 calc(50% - 6px);
    min-width: 140px;
  }
}
</style>
