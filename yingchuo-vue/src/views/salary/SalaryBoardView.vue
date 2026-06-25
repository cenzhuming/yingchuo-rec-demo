<template>
  <div class="app-page">
    <section class="page-hero">
      <div class="page-hero__content">
        <div class="page-hero__eyebrow">定薪协同总览</div>
        <div class="page-hero__title">定薪总览</div>
        <div class="page-hero__sub">面向领导、管理员和招聘运营查看定薪全局进展，统一追踪跨角色协同、卡点预警和同步结果。</div>
      </div>
      <div class="page-hero__actions">
        <el-button @click="go(backTarget.path)">{{ backTarget.label }}</el-button>
        <el-button v-if="canAccessVendorBoard" type="primary" @click="go({ path: '/vendor-tasks' })">查看供应商工作台</el-button>
      </div>
    </section>

    <el-row :gutter="12" class="summary-row">
      <el-col :xs="24" :md="12" :xl="6" v-for="card in summaryCards" :key="card.label">
        <el-card class="app-card summary-card clickable" @click="card.onClick && card.onClick()">
          <div class="summary-label">{{ card.label }}</div>
          <div class="summary-value" :class="card.emphasis">{{ card.value }}</div>
          <div class="summary-meta">{{ card.meta }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card class="app-card">
      <template #header>
        <div class="card-header">
          <div>
            <div class="section-title">定薪全量列表</div>
            <div class="section-sub">按当前阶段定位谁在处理、是否已同步供应商、还缺哪些资料，并支持管理层统一查看。</div>
          </div>
        </div>
      </template>

      <el-form :inline="true" class="filters" label-width="70px">
        <el-form-item label="阶段">
          <el-select v-model="filters.stage" clearable placeholder="全部" style="width: 180px">
            <el-option label="待上传薪资流水" value="待上传薪资流水" />
            <el-option label="待提交HR定薪" value="待提交HR定薪" />
            <el-option label="待HR定薪" value="待HR定薪" />
            <el-option label="待领导确认" value="待领导确认" />
            <el-option label="待同步供应商" value="待同步供应商" />
            <el-option label="HR谈薪中" value="HR谈薪中" />
            <el-option label="供应商谈薪中" value="供应商谈薪中" />
            <el-option label="待候选人确认" value="待候选人确认" />
            <el-option label="谈薪失败待重议" value="谈薪失败待重议" />
          </el-select>
        </el-form-item>
        <el-form-item label="同步状态">
          <el-select v-model="filters.syncStatus" clearable placeholder="全部" style="width: 160px">
            <el-option label="待同步" value="待同步" />
            <el-option label="未同步" value="未同步" />
            <el-option label="已同步" value="已同步" />
            <el-option label="供应商已接收" value="供应商已接收" />
            <el-option label="无需同步" value="无需同步" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键字">
          <el-input v-model="filters.q" clearable placeholder="候选人/岗位/定薪单" style="width: 260px" />
        </el-form-item>
      </el-form>

      <el-table :data="rows" style="width: 100%">
        <el-table-column label="候选人/岗位" min-width="180">
          <template #default="{ row }">
            <div class="entity-title">{{ row.candidateName }}</div>
            <div class="entity-sub">{{ row.demandTitle }} · {{ row.caseId }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="employmentType" label="用工方式" width="100" />
        <el-table-column prop="requestedSalary" label="期望薪资" width="120" />
        <el-table-column label="资料状态" min-width="140">
          <template #default="{ row }">
            <div>{{ row.salaryProofStatus }}</div>
            <div class="cell-sub">{{ row.attachmentsText }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="currentStage" label="当前阶段" min-width="120" />
        <el-table-column label="方案/结果" min-width="150">
          <template #default="{ row }">
            <div>{{ row.proposedSalary || '-' }}</div>
            <div class="cell-sub">最终：{{ row.finalSalary || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="syncStatus" label="同步状态" width="110" />
        <el-table-column prop="dueDate" label="期望完成" width="110" />
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button v-if="isHrUser && row.currentStage === '待上传薪资流水' && row.salaryProofStatus === '已上传'" link type="primary" @click="confirmProof(row)">确认收到流水</el-button>
            <el-button v-if="isHrUser && row.currentStage === '待HR定薪'" link type="primary" @click="submitProposal(row)">提交领导确认</el-button>
            <el-button v-if="isHrUser && row.currentStage === '待领导确认'" link type="primary" @click="confirmSalary(row)">确认最终薪资</el-button>
            <el-button v-if="isHrUser && row.currentStage === '待同步供应商'" link type="primary" @click="syncToVendor(row)">同步供应商</el-button>
                <el-button v-if="isHrUser && row.currentStage === 'HR谈薪中'" link type="primary" @click="markNegotiation(row, true)">谈薪成功</el-button>
                <el-button v-if="isHrUser && row.currentStage === 'HR谈薪中'" link type="danger" @click="markNegotiation(row, false)">退回重议</el-button>
            <el-button v-if="isVendorUser && row.currentStage === '供应商谈薪中'" link type="primary" @click="markNegotiation(row, true)">谈薪成功</el-button>
            <el-button v-if="isVendorUser && row.currentStage === '供应商谈薪中'" link type="danger" @click="markNegotiation(row, false)">退回重议</el-button>
                <el-button v-if="row.currentStage === '待候选人确认' && row.offerId" link type="primary" @click="go(`/offers/${row.offerId}`)">查看录用单</el-button>
            <el-button link type="primary" @click="go(`/applications/${row.applicationId}`)">应聘详情</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useDemoStore } from '../../stores/demo'

const route = useRoute()
const router = useRouter()
const store = useDemoStore()
const currentUserRoles = computed(() => store.currentUserRoles)
const canAccessVendorBoard = computed(() => currentUserRoles.value.includes('Admin') || ['HR', 'Vendor'].some((role) => currentUserRoles.value.includes(role)))
const isVendorUser = computed(() => currentUserRoles.value.includes('Admin') || currentUserRoles.value.includes('Vendor'))
const isHrUser = computed(() => currentUserRoles.value.includes('Admin') || currentUserRoles.value.includes('HR'))
const backTarget = computed(() => {
  if (currentUserRoles.value.includes('Admin')) return { path: '/dashboard', label: '返回管理看板' }
  if (currentUserRoles.value.includes('HiringLead') || currentUserRoles.value.includes('Manager')) return { path: '/role-workbench', query: { view: 'hiring' }, label: '返回工作台' }
  if (currentUserRoles.value.includes('HR')) return { path: '/role-workbench', query: { view: 'hr' }, label: '返回工作台' }
  if (currentUserRoles.value.includes('Vendor')) return { path: '/role-workbench', query: { view: 'vendor' }, label: '返回工作台' }
  return { path: '/role-workbench', label: '返回工作台' }
})

const filters = reactive({
  stage: '',
  syncStatus: '',
  q: ''
})

watch(
  () => route.query,
  (query) => {
    filters.stage = typeof query.stage === 'string' ? query.stage : ''
    filters.syncStatus = typeof query.syncStatus === 'string' ? query.syncStatus : ''
    filters.q = typeof query.q === 'string' ? query.q : ''
  },
  { immediate: true }
)

const rows = computed(() => {
  const q = filters.q.trim().toLowerCase()
  return store.salaryCases
    .map((item) => {
      const app = store.applicationById(item.applicationId)
      const demand = app ? store.demandById(app.demandId) : null
      const candidate = app ? store.candidateById(app.candidateId) : null
      const offer = store.offers.find((row) => row.applicationId === item.applicationId && row.status !== '关闭') || null
      return {
        ...item,
        caseId: item.id,
        applicationId: item.applicationId,
        demandTitle: demand?.title || '-',
        candidateName: candidate?.name || '-',
        attachmentsText: (item.attachments || []).length ? item.attachments.join('、') : '暂无附件',
        offerId: offer?.id || ''
      }
    })
    .filter((item) => (filters.stage ? item.currentStage === filters.stage : true))
    .filter((item) => (filters.syncStatus ? item.syncStatus === filters.syncStatus : true))
    .filter((item) => {
      if (!q) return true
      return [item.caseId, item.candidateName, item.demandTitle].some((value) => String(value || '').toLowerCase().includes(q))
    })
})

const summaryCards = computed(() => [
  {
    label: '待上传薪资流水',
    value: store.salaryCases.filter((item) => item.currentStage === '待上传薪资流水').length,
    emphasis: 'danger',
    meta: '等待外包单位上传薪资流水、社保、公积金',
    onClick: () => updateQuery({ stage: '待上传薪资流水' })
  },
  {
    label: '待HR定薪',
    value: store.salaryCases.filter((item) => item.currentStage === '待HR定薪').length,
    emphasis: 'warning',
    meta: '薪资流水已确认，待招聘运营形成薪资方案',
    onClick: () => updateQuery({ stage: '待HR定薪' })
  },
  {
    label: '待领导确认',
    value: store.salaryCases.filter((item) => item.currentStage === '待领导确认').length,
    emphasis: 'danger',
    meta: '需要领导确认最终薪资',
    onClick: () => updateQuery({ stage: '待领导确认' })
  },
  {
    label: '待同步供应商',
    value: store.salaryCases.filter((item) => item.currentStage === '待同步供应商').length,
    meta: '确认后自动转供应商谈薪',
    onClick: () => updateQuery({ stage: '待同步供应商' })
  },
  {
    label: '供应商谈薪中',
    value: store.salaryCases.filter((item) => item.currentStage === '供应商谈薪中').length,
    meta: '等待供应商反馈谈薪结果',
    onClick: () => updateQuery({ stage: '供应商谈薪中' })
  },
  {
    label: '待候选人确认',
    value: store.salaryCases.filter((item) => item.currentStage === '待候选人确认').length,
    meta: '谈薪成功后已进入录用确认',
    onClick: () => updateQuery({ stage: '待候选人确认' })
  }
])

function updateQuery(query) {
  router.replace({ path: route.path, query: { ...route.query, ...query } }).catch(() => {})
}

function go(target) {
  router.push(target)
}

async function confirmProof(row) {
  await ElMessageBox.confirm('确认已收到薪资流水（含社保、公积金）材料，可进入定薪？', '确认收到薪资流水', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'info'
  })
  store.confirmSalaryProof(row.caseId)
  ElMessage.success('已确认收到薪资流水，可进入定薪')
}

async function submitProposal(row) {
  const { value } = await ElMessageBox.prompt('请输入招聘运营建议薪资方案', '提交领导确认', {
    inputValue: row.proposedSalary || row.requestedSalary,
    confirmButtonText: '提交',
    cancelButtonText: '取消'
  }).catch(() => ({ value: '' }))

  if (!value) return
  store.submitSalaryProposal(row.caseId, value, row.levelSuggestion)
  ElMessage.success('已提交给领导确认')
}

async function confirmSalary(row) {
  const { value } = await ElMessageBox.prompt('请输入确认后的最终薪资', '确认最终薪资', {
    inputValue: row.finalSalary || row.proposedSalary || row.requestedSalary,
    confirmButtonText: '确认',
    cancelButtonText: '取消'
  }).catch(() => ({ value: '' }))

  if (!value) return
  store.confirmSalaryCase(row.caseId, value)
  ElMessage.success('最终薪资已确认')
}

function syncToVendor(row) {
  store.syncSalaryCase(row.caseId)
  ElMessage.success('已同步给供应商谈薪')
}

function markNegotiation(row, success) {
  store.markVendorNegotiationResult(row.caseId, success)
  ElMessage.success(success ? '已标记谈薪成功' : '已退回重议')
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
  margin-bottom: 12px;
}

.summary-card {
  height: 100%;
}

.summary-label {
  font-size: 12px;
  color: #7b8097;
  font-weight: 700;
}

.summary-value {
  margin-top: 10px;
  font-size: 28px;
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

.summary-meta {
  margin-top: 10px;
  color: #64748b;
  font-size: 12px;
  line-height: 1.6;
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

.clickable {
  cursor: pointer;
}

@media (max-width: 960px) {
  .page-hero,
  .card-header {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
