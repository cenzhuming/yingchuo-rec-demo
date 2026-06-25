<template>
  <div class="app-page">
    <el-card class="app-card">
      <template #header>
        <div class="header">
          <div class="heading">
            <div class="eyebrow">人才管理中心</div>
            <div class="title">候选人库</div>
            <div class="sub">{{ pageSubtext }}</div>
          </div>
          <div class="actions">
            <div class="header-pill">总数 {{ stats.total }}</div>
            <el-button v-if="canCreateCandidate" type="primary" @click="openCreateDialog">新增候选人</el-button>
          </div>
        </div>
      </template>

      <div class="summary-grid">
        <div class="summary-card">
          <div class="summary-label">候选人总量</div>
          <div class="summary-value">{{ stats.total }}</div>
          <div class="summary-meta">当前列表共沉淀 {{ stats.total }} 份人才档案</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">供应商来源</div>
          <div class="summary-value">{{ stats.vendor }}</div>
          <div class="summary-meta">需要重点关注外部渠道质量与重复投递</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">黑名单人数</div>
          <div class="summary-value danger">{{ stats.blacklisted }}</div>
          <div class="summary-meta">用于风险识别与重复录入拦截</div>
        </div>
      </div>

      <div class="filter-shell">
        <div class="filter-title">筛选条件</div>
        <el-form :inline="true" class="filters" label-width="70px">
          <el-form-item label="渠道">
            <el-select v-model="filters.channel" placeholder="全部" clearable style="width: 160px">
              <el-option label="Boss直聘" value="Boss直聘" />
              <el-option label="拉勾" value="拉勾" />
              <el-option label="猎聘" value="猎聘" />
              <el-option label="内推" value="内推" />
              <el-option label="供应商" value="供应商" />
            </el-select>
          </el-form-item>
          <el-form-item label="阶段">
            <el-select v-model="filters.stageGroup" placeholder="全部" clearable style="width: 160px">
              <el-option label="待分配需求" value="pendingAssign" />
              <el-option label="待需求负责人处理" value="pendingReview" />
              <el-option label="待安排面试" value="pendingArrange" />
              <el-option label="面试中" value="interview" />
            </el-select>
          </el-form-item>
          <el-form-item label="关键字">
            <el-input v-model="filters.q" placeholder="姓名/手机号/标签" clearable style="width: 240px" />
          </el-form-item>
        </el-form>
      </div>

      <el-table :data="rows" class="list-table" style="width: 100%">
        <el-table-column label="姓名" min-width="120">
          <template #default="{ row }">
            <div class="candidate-cell">
              <el-button link type="primary" @click="goDetail(row.id)">{{ row.name }}</el-button>
              <el-tag v-if="row.isBlacklisted" type="danger">黑名单</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="手机号" prop="mobile" width="130" />
        <el-table-column label="邮箱" prop="email" min-width="180" />
        <el-table-column label="来源" width="100">
          <template #default="{ row }">
            <el-tag :type="row.sourceChannel === '供应商' ? 'warning' : 'info'">{{ row.sourceChannel }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="归属部门" min-width="180" prop="intakeOrgUnit" />
        <el-table-column label="供应商" min-width="120">
          <template #default="{ row }">
            {{ row.vendorId ? vendorName(row.vendorId) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="标签" min-width="180">
          <template #default="{ row }">
            <el-space wrap>
              <el-tag v-for="t in row.tags" :key="t" type="info">{{ t }}</el-tag>
            </el-space>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="goDetail(row.id)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-dialog v-model="createDialogVisible" title="新增候选人" width="560px" :close-on-click-modal="false">
        <el-form label-width="90px">
          <el-form-item label="姓名">
            <el-input v-model="createForm.name" placeholder="请输入" clearable />
          </el-form-item>
          <el-form-item label="手机号">
            <el-input v-model="createForm.mobile" placeholder="11 位手机号" clearable />
          </el-form-item>
          <el-form-item label="邮箱">
            <el-input v-model="createForm.email" placeholder="可选" clearable />
          </el-form-item>
          <el-form-item label="来源渠道">
            <el-select v-model="createForm.sourceChannel" placeholder="请选择" style="width: 100%" :disabled="isVendorUser">
              <el-option v-for="item in sourceChannelOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="归属部门" required>
            <el-select v-model="createForm.intakeOrgUnit" filterable placeholder="请选择" style="width: 100%">
              <el-option v-for="item in store.orgUnits" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="createForm.sourceChannel === '供应商'" label="供应商">
            <el-select v-model="createForm.vendorId" placeholder="请选择" style="width: 100%" :disabled="isVendorUser">
              <el-option v-for="v in store.vendors" :key="v.id" :label="v.name" :value="v.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="学历">
            <el-select v-model="createForm.educationLevel" placeholder="可选" clearable style="width: 100%">
              <el-option label="中专" value="中专" />
              <el-option label="大专" value="大专" />
              <el-option label="本科" value="本科" />
              <el-option label="硕士" value="硕士" />
              <el-option label="博士" value="博士" />
            </el-select>
          </el-form-item>
          <el-form-item label="上传简历" required>
            <div class="resume-upload">
              <input
                ref="createResumeInputRef"
                class="resume-input"
                type="file"
                accept=".pdf,.doc,.docx"
                @change="handleCreateResumeChange"
              />
              <div class="resume-actions">
                <el-button type="primary" plain @click="triggerCreateResumeUpload">选择简历</el-button>
                <span class="resume-tip">仅支持 PDF/DOC/DOCX，大小不超过 20MB</span>
              </div>
              <div v-if="createForm.resumeName" class="resume-file">
                <span>{{ createForm.resumeName }}</span>
                <el-button link type="danger" @click="clearCreateResume">删除</el-button>
              </div>
              <div v-else class="resume-empty">请先上传简历后再创建候选人</div>
            </div>
          </el-form-item>
          <el-form-item label="标签">
            <el-input v-model="createForm.tagsInput" placeholder="多个标签用逗号分隔，如：安保, 物业管家" clearable />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="createDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitCreateCandidate">创建</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useDemoStore } from '../../stores/demo'

const router = useRouter()
const route = useRoute()
const store = useDemoStore()

// 支持由外部链接（如缺口提醒）触发自动打开新增弹窗
onMounted(() => {
  if (route.query.autoCreate === 'true') {
    nextTick(() => openCreateDialog())
  }
})
const currentUser = computed(() => store.currentUser)
const currentUserRoles = computed(() => store.currentUserRoles)
const currentUserVendorId = computed(() => store.currentUserVendorId)
const isVendorUser = computed(() => currentUserRoles.value.includes('Vendor'))
const canCreateCandidate = computed(() =>
  currentUserRoles.value.includes('Admin') ||
  ['HR', 'Vendor', 'Manager', 'HiringLead'].some((role) => currentUserRoles.value.includes(role))
)
const pageSubtext = computed(() => {
  if (currentUserRoles.value.includes('Vendor')) return '仅展示本供应商推荐的人才档案'
  if (currentUserRoles.value.includes('Interviewer')) return '仅展示与本人面试任务相关的候选人'
  return '统一人才档案与来源口径'
})

const sourceChannelOptions = ['Boss直聘', '拉勾', '猎聘', '内推', '供应商']

const filters = reactive({
  channel: '',
  q: '',
  stageGroup: ''
})

const rows = computed(() => {
  const q = filters.q.trim().toLowerCase()
  return store.scopedCandidates
    .filter((c) => (filters.channel ? c.sourceChannel === filters.channel : true))
    .filter((c) => {
      if (!filters.stageGroup) return true
      const apps = store.scopedApplications.filter((a) => a.candidateId === c.id)
      if (filters.stageGroup === 'pendingAssign') {
        return !!c.intakeOrgUnit && !apps.some((a) => a.stage !== '淘汰')
      }
      if (filters.stageGroup === 'pendingReview') {
        return apps.some((a) => a.stage === '待需求负责人处理')
      }
      if (filters.stageGroup === 'pendingArrange') {
        return apps.some((a) => a.stage === '待安排面试')
      }
      if (filters.stageGroup === 'interview') {
        return apps.some((a) => ['一面', '终面'].includes(a.stage))
      }
      return true
    })
    .filter((c) => {
      if (!q) return true
      return [c.name, c.mobile, c.email, ...(c.tags || [])].some((x) => String(x || '').toLowerCase().includes(q))
    })
})

const stats = computed(() => ({
  total: store.scopedCandidates.length,
  vendor: store.scopedCandidates.filter((item) => item.sourceChannel === '供应商').length,
  blacklisted: store.scopedCandidates.filter((item) => item.isBlacklisted).length
}))

watch(
  () => route.query,
  (q) => {
    filters.channel = typeof q.channel === 'string' ? q.channel : ''
    filters.q = typeof q.q === 'string' ? q.q : ''
    filters.stageGroup = typeof q.stageGroup === 'string' ? q.stageGroup : ''
  },
  { immediate: true }
)

function vendorName(id) {
  return store.vendorById(id)?.name || id
}

function goDetail(id) {
  router.push(`/candidates/${id}`)
}

const createDialogVisible = ref(false)
const createResumeInputRef = ref(null)
const createForm = reactive({
  name: '',
  mobile: '',
  email: '',
  sourceChannel: '内推',
  intakeOrgUnit: '',
  vendorId: null,
  educationLevel: '',
  resumeName: '',
  tagsInput: ''
})

function openCreateDialog() {
  createForm.name = ''
  createForm.mobile = ''
  createForm.email = ''
  createForm.educationLevel = ''
  createForm.resumeName = ''
  createForm.tagsInput = ''
  // 如果从工作台/需求详情带入 demandId，自动填入需求部门
  const demandId = typeof route.query.demandId === 'string' ? route.query.demandId : ''
  const demand = demandId ? store.demandById(demandId) : null
  createForm.intakeOrgUnit = demand?.orgUnit || ''
  if (isVendorUser.value) {
    createForm.sourceChannel = '供应商'
    createForm.vendorId = currentUserVendorId.value || null
  } else {
    createForm.sourceChannel = '内推'
    createForm.vendorId = null
  }
  createDialogVisible.value = true
  clearCreateResumeInput()
}

function normalizeTags(text) {
  return String(text || '')
    .split(/[,，;；\n]/g)
    .map((x) => x.trim())
    .filter(Boolean)
}

function generateCandidateId() {
  const used = new Set(store.candidates.map((c) => String(c.id)))
  for (let i = 1; i < 99999; i += 1) {
    const id = `C-${String(i).padStart(4, '0')}`
    if (!used.has(id)) return id
  }
  return `C-${Math.floor(Math.random() * 9000 + 1000)}`
}

function clearCreateResumeInput() {
  if (createResumeInputRef.value) {
    createResumeInputRef.value.value = ''
  }
}

function clearCreateResume() {
  createForm.resumeName = ''
  clearCreateResumeInput()
}

function triggerCreateResumeUpload() {
  createResumeInputRef.value?.click()
}

function handleCreateResumeChange(event) {
  const [file] = event?.target?.files || []
  if (!file) return

  const lowerName = String(file.name || '').toLowerCase()
  const validExt = ['.pdf', '.doc', '.docx'].some((ext) => lowerName.endsWith(ext))
  if (!validExt) {
    clearCreateResume()
    ElMessage.warning('仅支持上传 PDF/DOC/DOCX 简历')
    return
  }
  if (file.size > 20 * 1024 * 1024) {
    clearCreateResume()
    ElMessage.warning('简历大小不能超过 20MB')
    return
  }

  createForm.resumeName = file.name
}

function submitCreateCandidate() {
  const name = String(createForm.name || '').trim()
  const mobile = String(createForm.mobile || '').trim()
  const email = String(createForm.email || '').trim()
  const sourceChannel = String(createForm.sourceChannel || '').trim()
  const intakeOrgUnit = String(createForm.intakeOrgUnit || '').trim()
  const vendorId = createForm.sourceChannel === '供应商' ? (createForm.vendorId || null) : null
  const educationLevel = String(createForm.educationLevel || '').trim()
  const resumeName = String(createForm.resumeName || '').trim()
  const tags = normalizeTags(createForm.tagsInput)
  const demandId = typeof route.query.demandId === 'string' ? route.query.demandId : ''

  if (!name) return ElMessage.warning('请填写姓名')
  if (!/^\d{11}$/.test(mobile)) return ElMessage.warning('请填写 11 位手机号')
  if (!sourceChannel) return ElMessage.warning('请选择来源渠道')
  if (!intakeOrgUnit) return ElMessage.warning('请选择归属部门')
  if (sourceChannel === '供应商' && !vendorId) return ElMessage.warning('请选择供应商')
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return ElMessage.warning('邮箱格式不正确')
  if (!resumeName) return ElMessage.warning('请先上传简历后再保存候选人')

  const exists = store.candidates.some((c) => String(c.mobile || '') === mobile)
  if (exists) return ElMessage.warning('手机号已存在，请检查是否重复录入')

  const id = generateCandidateId()
  const now = new Date().toISOString()
  store.candidates.unshift({
    id,
    name,
    mobile,
    email,
    sourceChannel,
    intakeOrgUnit,
    vendorId,
    educationLevel,
    resumeName,
    resumeUploadedAt: now,
    tags,
    isBlacklisted: false,
    createdAt: now,
    updatedAt: now
  })
  createDialogVisible.value = false

  // 如果从工作台/需求详情带入 demandId，自动分配候选人到该需求
  if (demandId) {
    const app = store.assignCandidateToDemand(id, demandId, {
      sourceType: sourceChannel === '供应商' ? '外包推荐' : '内推',
      sourceName: vendorId ? store.vendorById(vendorId)?.name || sourceChannel : sourceChannel
    })
    if (app) {
      ElMessage.success('已新增候选人并分配到需求，可在列表中查看或后续安排面试')
      return
    }
    ElMessage.warning('候选人已创建，但分配需求失败')
  }

  ElMessage.success('已新增候选人')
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

.resume-upload {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.resume-input {
  display: none;
}

.resume-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.resume-tip,
.resume-empty {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.resume-file {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 32px;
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.summary-card {
  padding: 16px 18px;
  border: 1px solid rgba(123, 82, 254, 0.08);
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(123, 82, 254, 0.06) 0%, rgba(255, 255, 255, 0.92) 100%);
}

.summary-label {
  color: #6b7280;
  font-size: 12px;
}

.summary-value {
  margin-top: 8px;
  color: var(--brand-primary);
  font-size: 28px;
  font-weight: 800;
  line-height: 1;
}

.summary-value.danger {
  color: #ef4444;
}

.summary-meta {
  margin-top: 10px;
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

.candidate-cell {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.list-table {
  margin-top: 2px;
}

@media (max-width: 960px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .header {
    flex-direction: column;
  }

  .actions {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
