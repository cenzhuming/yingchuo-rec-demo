<template>
  <div class="app-page">
    <el-card class="app-card">
      <template #header>
        <div class="header">
          <div class="heading">
            <div class="eyebrow">需求管理中心</div>
            <div class="title">招聘需求</div>
            <div class="sub">{{ pageSubtext }}</div>
          </div>
          <div class="actions">
            <div class="header-pill">当前 {{ rows.length }} 条</div>
            <el-button v-if="canCreateDemand" type="primary" :loading="creating" :disabled="creating" @click="createDraftDemand">
              新建需求
            </el-button>
          </div>
        </div>
      </template>

      <div class="summary-grid">
        <div class="summary-card">
          <div class="summary-label">进行中</div>
          <div class="summary-value">{{ stats.ongoing }}</div>
          <div class="summary-meta">推进中需求单</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">待审批</div>
          <div class="summary-value warning">{{ stats.pending }}</div>
          <div class="summary-meta">待审批确认</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">无应聘需求</div>
          <div class="summary-value danger">{{ stats.noApps }}</div>
          <div class="summary-meta">渠道/曝光不足</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">待运营处理</div>
          <div class="summary-value info">{{ stats.pendingHr }}</div>
          <div class="summary-meta">已转交HR，待发布同步</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">待外包同步</div>
          <div class="summary-value warning">{{ stats.pendingVendorSync }}</div>
          <div class="summary-meta">外包协同未完全同步</div>
        </div>
      </div>

      <div class="filter-shell">
        <div class="filter-title">筛选条件</div>
        <el-form :inline="true" label-width="80px" class="filters">
          <el-form-item label="状态">
            <el-select v-model="filters.status" placeholder="全部" clearable style="width: 160px">
              <el-option label="草稿" value="草稿" />
              <el-option label="待审批" value="待审批" />
              <el-option label="进行中" value="进行中" />
              <el-option label="已关闭" value="已关闭" />
            </el-select>
          </el-form-item>
          <el-form-item label="用工方式">
            <el-select v-model="filters.employment" placeholder="全部" clearable style="width: 160px">
              <el-option label="正编" value="正编" />
              <el-option label="外包" value="外包" />
            </el-select>
          </el-form-item>
          <el-form-item label="部门">
            <el-select v-model="filters.orgUnit" placeholder="全部" clearable style="width: 200px">
              <el-option v-for="o in orgOptions" :key="o" :label="o" :value="o" />
            </el-select>
          </el-form-item>
          <el-form-item label="协作阶段">
            <el-select v-model="filters.handoffStage" placeholder="全部" clearable style="width: 180px">
              <el-option label="招聘运营处理中" value="HR处理中" />
              <el-option label="招聘中" value="招聘中" />
            </el-select>
          </el-form-item>
          <el-form-item label="无应聘">
            <el-switch v-model="filters.noApps" />
          </el-form-item>
          <el-form-item label="关键字">
            <el-input v-model="filters.q" placeholder="岗位/部门/地点" clearable style="width: 220px" />
          </el-form-item>
        </el-form>
      </div>

      <el-table :data="rows" class="list-table" style="width: 100%">
        <el-table-column label="需求编号" prop="id" width="140" />
        <el-table-column label="岗位" prop="title" min-width="160" />
        <el-table-column label="部门/组织" prop="orgUnit" min-width="180" />
        <el-table-column label="地点" prop="location" width="90" />
        <el-table-column label="人数" prop="headcount" width="70" />
        <el-table-column label="到岗日" prop="targetStartDate" width="110" />
        <el-table-column label="需求提出人" width="120">
          <template #default="{ row }">{{ userName(row.requesterUserId) }}</template>
        </el-table-column>
        <el-table-column label="HR负责人" width="110">
          <template #default="{ row }">{{ userName(row.hrOwnerUserId) }}</template>
        </el-table-column>
        <el-table-column label="用工方式" width="90">
          <template #default="{ row }">
            <el-tag :type="row.employmentIntent === '外包' ? 'warning' : 'success'">{{ row.employmentIntent }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="协作阶段" width="130">
          <template #default="{ row }">
            <el-tag :type="handoffType(row.handoffStage)">{{ row.handoffStage || '-' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="网站发布" width="110">
          <template #default="{ row }">{{ publishedChannelText(row) }}</template>
        </el-table-column>
        <el-table-column label="外包同步" width="110">
          <template #default="{ row }">{{ syncedVendorText(row) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="goDetail(row.id)">详情</el-button>
            <el-button link @click="goDemandApplications(row.id)">候选人</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useDemoStore } from '../../stores/demo'

const router = useRouter()
const route = useRoute()
const store = useDemoStore()
const currentUser = computed(() => store.currentUser)
const currentUserRoles = computed(() => store.currentUserRoles)
const currentUserVendorId = computed(() => store.currentUserVendorId)
const scopedDemands = computed(() => store.scopedDemands)
const canCreateDemand = computed(() => currentUserRoles.value.includes('Admin') || ['Manager', 'HiringLead', 'HR'].some((role) => currentUserRoles.value.includes(role)))
const creating = ref(false)
const pageSubtext = computed(() => {
  if (currentUserRoles.value.includes('Vendor')) return '仅查看已同步给当前供应商的需求与相关协同进展'
  return '按需求单管理招聘进展与候选人池'
})

const filters = reactive({
  status: '',
  employment: '',
  orgUnit: '',
  handoffStage: '',
  noApps: false,
  q: ''
})

const orgOptions = computed(() => {
  return Array.from(new Set(scopedDemands.value.map((item) => item.orgUnit).filter(Boolean))).sort((a, b) => a.localeCompare(b))
})

const rows = computed(() => {
  const q = filters.q.trim()
  const appsByDemandId = new Map()
  store.applications.forEach((a) => {
    if (!appsByDemandId.has(a.demandId)) appsByDemandId.set(a.demandId, [])
    appsByDemandId.get(a.demandId).push(a)
  })

  return scopedDemands.value
    .filter((d) => (filters.status ? d.status === filters.status : true))
    .filter((d) => (filters.employment ? d.employmentIntent === filters.employment : true))
    .filter((d) => (filters.orgUnit ? d.orgUnit === filters.orgUnit : true))
    .filter((d) => (filters.handoffStage ? d.handoffStage === filters.handoffStage : true))
    .filter((d) => {
      if (!filters.noApps) return true
      if (d.status !== '进行中') return false
      return (appsByDemandId.get(d.id) || []).length === 0
    })
    .filter((d) => {
      if (!q) return true
      return [d.title, d.orgUnit, d.location, d.id].some((x) => String(x || '').toLowerCase().includes(q.toLowerCase()))
    })
})

const stats = computed(() => {
  const appsByDemandId = new Map()
  store.applications.forEach((item) => {
    if (!appsByDemandId.has(item.demandId)) appsByDemandId.set(item.demandId, [])
    appsByDemandId.get(item.demandId).push(item)
  })

  return {
    ongoing: scopedDemands.value.filter((item) => item.status === '进行中').length,
    pending: scopedDemands.value.filter((item) => item.status === '待审批').length,
    noApps: scopedDemands.value.filter((item) => item.status === '进行中' && (appsByDemandId.get(item.id) || []).length === 0).length,
    pendingHr: scopedDemands.value.filter((item) => item.handoffStage === 'HR处理中').length,
    pendingVendorSync: scopedDemands.value.filter((item) => (item.vendorSyncs || []).some((row) => ['待同步', '未启用', '已暂停'].includes(row.status))).length
  }
})

watch(
  () => route.query,
  (q) => {
    filters.status = typeof q.status === 'string' ? q.status : ''
    filters.employment = typeof q.employment === 'string' ? q.employment : ''
    filters.orgUnit = typeof q.orgUnit === 'string' ? q.orgUnit : ''
    filters.handoffStage = typeof q.handoffStage === 'string' ? q.handoffStage : ''
    filters.noApps = q.noApps === '1'
    filters.q = typeof q.q === 'string' ? q.q : ''
  },
  { immediate: true }
)

function statusType(status) {
  if (status === '进行中') return 'success'
  if (status === '待审批') return 'warning'
  if (status === '已关闭') return 'info'
  return 'default'
}

function handoffType(stage) {
  if (stage === '招聘中') return 'success'
  if (stage === 'HR处理中') return 'warning'
  return 'info'
}

function userName(userId) {
  return store.users.find((u) => u.id === userId)?.name || userId || '-'
}

function publishedChannelText(row) {
  const total = (row.publishChannels || []).length
  const published = (row.publishChannels || []).filter((item) => item.status === '已发布').length
  return `${published}/${total}`
}

function syncedVendorText(row) {
  const syncRows = currentUserRoles.value.includes('Vendor')
    ? (row.vendorSyncs || []).filter((item) => item.vendorId === currentUserVendorId.value)
    : row.vendorSyncs || []
  const total = syncRows.length
  const synced = syncRows.filter((item) => item.status === '已同步').length
  return `${synced}/${total}`
}

function goDetail(id) {
  router.push(`/demands/${id}`)
}

function goDemandApplications(id) {
  router.push(`/demands/${id}`)
}

async function createDraftDemand() {
  if (creating.value) return
  creating.value = true
  try {
    const id = `D-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000 + 1000)}`
    const hrOwner = store.users.find((item) => item.role === 'HR') || store.users[0]
    const ownerUserId = currentUser.value?.id || 'U-002'
    const ownerOrgUnit = store.users.find((u) => u.id === ownerUserId)?.orgUnits?.[0] || scopedDemands.value[0]?.orgUnit || ''
    const defaultVendorIds = store.vendors.map((item) => item.id)
    const defaultPublishChannels = ['Boss直聘', '猎聘', '内部推荐'].map((name) => ({
      id: `CH-${Math.floor(Math.random() * 9000 + 1000)}`,
      name,
      status: '待发布',
      ownerUserId: hrOwner.id,
      publishedAt: null,
      closedAt: null,
      url: '',
      resumeCount: 0
    }))
    store.demands.unshift({
      id,
      roleTemplateId: '',
      title: '',
      demandType: '新增',
      headcount: 1,
      orgUnit: ownerOrgUnit,
      location: '',
      targetStartDate: new Date().toISOString().slice(0, 10),
      employmentIntent: '外包',
      positionSequence: '',
      positionLevel: '',
      reportTo: '',
      teamContext: '',
      jobResponsibilities: [],
      mustRequirements: [],
      plusRequirements: [],
      educationRequirement: '',
      experienceRequirement: '',
      skillTags: [],
      interviewFocuses: [],
      nonNegotiables: [],
      staffingStatus: '待确认',
      budgetRange: '',
      travelRequired: false,
      travelFrequency: '',
      preferredChannels: ['Boss直聘'],
      vendorSyncEnabled: true,
      vendorIds: defaultVendorIds,
      vendorRequirement: '',
      vendorSla: '',
      status: '草稿',
      requesterUserId: ownerUserId,
      recruitmentOwnerUserId: ownerUserId,
      hrOwnerUserId: hrOwner.id,
      resumeReceiverUserId: ownerUserId,
      handoffStage: null,
      requestConfirmedAt: null,
      handedToHrAt: null,
      hrReceivedAt: null,
      publishChannels: defaultPublishChannels,
      vendorSyncs: defaultVendorIds.map((vendorId) => ({
        vendorId,
        status: '待同步',
        syncedAt: null,
        pausedAt: null,
        ownerUserId: hrOwner.id,
        note: ''
      })),
      timeline: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    })
    ElMessage.success('已创建草稿需求，请先完善岗位画像与任职要求后提交审批')
    await nextTick()
    await router.push({ name: 'demandDetail', params: { id } })
  } catch (e) {
    ElMessage.warning('已创建草稿需求，但跳转失败，请在列表中点击“详情”进入编辑')
  }
  finally {
    creating.value = false
  }
}
</script>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
}

.heading {
  display: flex;
  flex-direction: column;
}

.eyebrow {
  color: var(--brand-primary);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.title {
  margin-top: 4px;
  font-size: 18px;
  font-weight: 800;
  color: #1f2340;
}

.sub {
  margin-top: 4px;
  font-size: 13px;
  color: #7b8097;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.header-pill {
  padding: 8px 12px;
  border: 1px solid rgba(123, 82, 254, 0.14);
  border-radius: 999px;
  color: #5f4ab5;
  background: rgba(123, 82, 254, 0.08);
  font-size: 12px;
  font-weight: 600;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.summary-card {
  padding: 10px 12px;
  border: 1px solid rgba(123, 82, 254, 0.08);
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(123, 82, 254, 0.06) 0%, rgba(255, 255, 255, 0.92) 100%);
}

.summary-label {
  color: #6b7280;
  font-size: 12px;
}

.summary-value {
  margin-top: 6px;
  color: var(--brand-primary);
  font-size: 24px;
  font-weight: 800;
  line-height: 1;
}

.summary-value.warning {
  color: #f59e0b;
}

.summary-value.danger {
  color: #ef4444;
}

.summary-meta {
  margin-top: 8px;
  color: #8a90a5;
  font-size: 12px;
  line-height: 18px;
}

.filter-shell {
  margin-bottom: 14px;
  padding: 14px 16px 4px;
  border: 1px solid rgba(123, 82, 254, 0.08);
  border-radius: 14px;
  background: linear-gradient(180deg, #fbfaff 0%, #ffffff 100%);
}

.filter-title {
  margin-bottom: 12px;
  color: #4f3f7f;
  font-size: 13px;
  font-weight: 700;
}

.filters {
  margin-bottom: 0;
}

.list-table {
  margin-top: 2px;
}

@media (max-width: 1280px) {
  .summary-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .header {
    flex-direction: column;
  }

  .actions {
    width: 100%;
    justify-content: space-between;
  }
}

@media (max-width: 640px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }
}
</style>
