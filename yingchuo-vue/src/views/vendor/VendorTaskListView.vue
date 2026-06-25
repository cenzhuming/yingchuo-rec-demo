<template>
  <div class="app-page">
    <section class="page-hero">
      <div class="page-hero__content">
        <div class="page-hero__eyebrow">供应商协同视角</div>
        <div class="page-hero__title">供应商工作台</div>
        <div class="page-hero__sub">统一承接薪资流水上传、附件补件、查看定薪结果和反馈谈薪结果，减少线下反复沟通。</div>
      </div>
      <div class="page-hero__actions">
        <el-button v-if="canAccessSalaryOverview" @click="go({ path: '/salary-board' })">查看定薪总览</el-button>
        <el-button type="primary" @click="go({ path: '/hr-board' })">返回招聘运营工作台</el-button>
      </div>
    </section>

    <el-row :gutter="12" class="summary-row">
      <el-col :xs="24" :md="12" :xl="6" v-for="card in summaryCards" :key="card.label">
        <el-card class="app-card summary-card">
          <div class="summary-label">{{ card.label }}</div>
          <div class="summary-value" :class="card.emphasis">{{ card.value }}</div>
          <div class="summary-meta">{{ card.meta }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="待办任务" name="tasks">
        <el-card class="app-card">
          <el-table :data="taskRows" style="width: 100%">
            <el-table-column label="任务" min-width="240">
              <template #default="{ row }">
                <div class="entity-title">{{ row.title }}</div>
                <div class="entity-sub">{{ row.type }} · 截止 {{ row.dueDate }}</div>
              </template>
            </el-table-column>
            <el-table-column prop="vendorName" label="供应商" min-width="120" />
            <el-table-column prop="status" label="状态" width="100" />
            <el-table-column label="关联对象" min-width="140">
              <template #default="{ row }">
                <span v-if="row.relatedType === 'salaryCase'">定薪单 {{ row.relatedId }}</span>
                <span v-else-if="row.relatedType === 'onboardingPackage'">资料包 {{ row.relatedId }}</span>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="openRelated(row)">查看</el-button>
                <el-button link type="success" :disabled="row.status === '已完成'" @click="completeTask(row.id)">标记完成</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="薪资资料上传" name="materials">
        <el-card class="app-card">
          <el-table :data="materialRows" style="width: 100%">
            <el-table-column label="候选人/岗位" min-width="180">
              <template #default="{ row }">
                <div class="entity-title">{{ row.candidateName }}</div>
                <div class="entity-sub">{{ row.demandTitle }} · {{ row.vendorName }}</div>
              </template>
            </el-table-column>
            <el-table-column prop="salaryProofStatus" label="流水状态" width="110" />
            <el-table-column label="附件" min-width="180">
              <template #default="{ row }">
                <div class="attachment-list">{{ row.attachmentsText }}</div>
              </template>
            </el-table-column>
            <el-table-column prop="currentStage" label="当前阶段" width="130" />
            <el-table-column label="操作" width="220" fixed="right">
              <template #default="{ row }">
                <el-button v-if="isVendorUser" link type="primary" @click="uploadMaterial(row)">上传资料</el-button>
                <el-button v-if="canAccessSalaryOverview" link type="primary" @click="go({ path: '/salary-board', query: { q: row.candidateName } })">查看定薪单</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="查看定薪结果" name="results">
        <el-card class="app-card">
          <el-table :data="resultRows" style="width: 100%">
            <el-table-column label="候选人/岗位" min-width="180">
              <template #default="{ row }">
                <div class="entity-title">{{ row.candidateName }}</div>
                <div class="entity-sub">{{ row.demandTitle }} · {{ row.vendorName }}</div>
              </template>
            </el-table-column>
            <el-table-column prop="finalSalary" label="定薪结果" width="120" />
            <el-table-column prop="syncStatus" label="同步状态" width="120" />
            <el-table-column prop="currentStage" label="谈薪阶段" width="140" />
            <el-table-column prop="note" label="说明" min-width="180" />
            <el-table-column label="操作" width="240" fixed="right">
              <template #default="{ row }">
                <el-button v-if="isVendorUser && row.syncStatus === '已同步'" link type="primary" @click="acknowledge(row)">确认接收</el-button>
                <el-button v-if="isVendorUser && row.currentStage === '供应商谈薪中'" link type="success" @click="feedbackNegotiation(row, true)">反馈成功</el-button>
                <el-button v-if="isVendorUser && row.currentStage === '供应商谈薪中'" link type="danger" @click="feedbackNegotiation(row, false)">反馈失败</el-button>
                <el-button v-if="canAccessSalaryOverview" link type="primary" @click="go({ path: '/salary-board', query: { q: row.candidateName } })">查看总览</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <UploadMaterialDialog v-model="uploadDialogVisible" :row-data="uploadRowData" @uploaded="onUploaded" />
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useDemoStore } from '../../stores/demo'
import UploadMaterialDialog from '../../components/UploadMaterialDialog.vue'

const route = useRoute()
const router = useRouter()
const store = useDemoStore()
const activeTab = ref(route.query.tab || 'tasks')

// 监听路由 query.tab 变化，自动切换页签
watch(() => route.query.tab, (val) => {
  if (val) activeTab.value = val
})
// 从工作台点击薪资材料行时自动弹出上传资料弹窗
watch(() => [route.query.tab, route.query.caseId], async ([tab, caseId]) => {
  if (tab === 'materials' && caseId) {
    await nextTick()
    const row = materialRows.value.find((r) => String(r.caseId || r.id) === String(caseId))
    if (row) {
      uploadRowData.value = { ...row }
      uploadDialogVisible.value = true
    }
  }
}, { immediate: true })
const canAccessSalaryOverview = computed(() => store.currentUserRoles.includes('Admin') || ['HR', 'HiringLead'].some((role) => store.currentUserRoles.includes(role)))
const isVendorUser = computed(() => store.currentUserRoles.includes('Admin') || store.currentUserRoles.includes('Vendor'))
const uploadDialogVisible = ref(false)
const uploadRowData = ref({})

function vendorName(vendorId) {
  return vendorId ? store.vendorById(vendorId)?.name || vendorId : '-'
}

const taskRows = computed(() => {
  return store.vendorTasks.map((item) => ({
    ...item,
    vendorName: vendorName(item.vendorId)
  }))
})

const materialRows = computed(() => {
  return store.salaryCases
    .filter((item) => item.vendorId)
    .map((item) => {
      const app = store.applicationById(item.applicationId)
      const demand = app ? store.demandById(app.demandId) : null
      const candidate = app ? store.candidateById(app.candidateId) : null
      return {
        ...item,
        caseId: item.id,
        candidateName: candidate?.name || '-',
        demandTitle: demand?.title || '-',
        vendorName: vendorName(item.vendorId),
        attachmentsText: (item.attachments || []).length ? item.attachments.join('、') : '暂无附件'
      }
    })
})

const resultRows = computed(() => {
  return materialRows.value.filter((item) => ['待同步供应商', '供应商谈薪中', '待候选人确认', '谈薪失败待重议'].includes(item.currentStage))
})

const summaryCards = computed(() => [
  {
    label: '待处理任务',
    value: store.vendorTasks.filter((item) => item.status !== '已完成').length,
    emphasis: 'warning',
    meta: '包括补件、上传流水、谈薪反馈'
  },
  {
    label: '待上传薪资流水',
    value: store.salaryCases.filter((item) => item.vendorId && item.salaryProofStatus !== '已上传').length,
    emphasis: 'danger',
    meta: '供应商需补齐候选人薪资流水及附件'
  },
  {
    label: '待接收定薪结果',
    value: store.salaryCases.filter((item) => item.vendorId && item.syncStatus === '已同步').length,
    meta: '收到定薪结果后需确认接收'
  },
  {
    label: '谈薪进行中',
    value: store.salaryCases.filter((item) => item.currentStage === '供应商谈薪中').length,
    meta: '等待反馈候选人谈薪结果'
  }
])

function go(target) {
  router.push(target)
}

function openRelated(row) {
  if (row.relatedType === 'salaryCase') {
    go({ path: '/salary-board', query: { q: row.relatedId } })
    return
  }
  if (row.relatedType === 'onboardingPackage') {
    go(`/onboarding/${row.relatedId}`)
    return
  }
  go({ path: '/vendor-tasks' })
}

function completeTask(taskId) {
  store.completeVendorTask(taskId)
  ElMessage.success('供应商任务已完成')
}

function uploadMaterial(row) {
  uploadRowData.value = { ...row }
  uploadDialogVisible.value = true
}

function onUploaded() {
  uploadRowData.value = {}
}

function acknowledge(row) {
  store.acknowledgeSalaryCase(row.caseId)
  ElMessage.success('已确认接收定薪结果')
}

function feedbackNegotiation(row, success) {
  store.markVendorNegotiationResult(row.caseId, success)
  const linkedTask = store.vendorTasks.find((item) => item.relatedType === 'salaryCase' && item.relatedId === row.caseId && item.type === '谈薪反馈')
  if (linkedTask) store.completeVendorTask(linkedTask.id)
  ElMessage.success(success ? '已反馈谈薪成功' : '已反馈谈薪失败')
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

.entity-title {
  font-weight: 700;
  color: #1f2937;
}

.entity-sub,
.attachment-list {
  margin-top: 2px;
  color: #64748b;
  font-size: 12px;
  line-height: 1.6;
}

@media (max-width: 960px) {
  .page-hero {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
