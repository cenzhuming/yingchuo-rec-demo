<template>
  <div class="app-page">
    <el-card class="app-card">
      <template #header>
        <div class="header">
          <div class="heading">
            <div class="eyebrow">系统配置</div>
            <div class="title">岗位模板维护</div>
            <div class="sub">维护招聘需求填写时的一键带出模板，支持新增、编辑、删除。</div>
          </div>
          <div class="actions">
            <div class="header-pill">当前 {{ rows.length }} 个模板</div>
            <el-button type="primary" @click="openCreateDialog">新增模板</el-button>
          </div>
        </div>
      </template>

      <div class="summary-grid">
        <div class="summary-card">
          <div class="summary-label">模板总数</div>
          <div class="summary-value">{{ stats.total }}</div>
          <div class="summary-meta">可在招聘需求页直接选择并带出默认信息</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">正编模板</div>
          <div class="summary-value">{{ stats.internal }}</div>
          <div class="summary-meta">适合内部招聘或编制岗位</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">外包模板</div>
          <div class="summary-value warning">{{ stats.vendor }}</div>
          <div class="summary-meta">默认携带外包同步口径和 SLA</div>
        </div>
      </div>

      <div class="filter-shell">
        <div class="filter-title">筛选条件</div>
        <el-form :inline="true" class="filters" label-width="80px">
          <el-form-item label="岗位类别">
            <el-select v-model="filters.category" placeholder="全部" clearable style="width: 180px">
              <el-option v-for="item in categoryOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="用工方式">
            <el-select v-model="filters.employmentIntent" placeholder="全部" clearable style="width: 160px">
              <el-option label="正编" value="正编" />
              <el-option label="外包" value="外包" />
            </el-select>
          </el-form-item>
          <el-form-item label="关键字">
            <el-input v-model="filters.q" placeholder="模板名称 / 岗位 / 岗位类别" clearable style="width: 240px" />
          </el-form-item>
        </el-form>
      </div>

      <el-table :data="rows" class="list-table" style="width: 100%">
        <el-table-column label="模板名称" min-width="180">
          <template #default="{ row }">
            <div class="name-cell">
              <div class="name-main">{{ row.label }}</div>
              <div class="name-sub">{{ row.title }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="岗位类别" prop="category" width="120" />
        <el-table-column label="岗位类别" prop="positionSequence" width="120" />
        <el-table-column label="职级" prop="positionLevel" width="100" />
        <el-table-column label="用工方式" width="100">
          <template #default="{ row }">
            <el-tag :type="row.employmentIntent === '外包' ? 'warning' : 'success'">{{ row.employmentIntent }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="推荐渠道" min-width="180">
          <template #default="{ row }">
            <span>{{ (row.preferredChannels || []).join('、') || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="170">
          <template #default="{ row }">{{ formatDate(row.updatedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEditDialog(row.id)">编辑</el-button>
            <el-button link type="danger" @click="removeTemplate(row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增岗位模板' : '编辑岗位模板'" width="960px" :close-on-click-modal="false">
        <el-form :model="form" label-width="96px">
          <div class="dialog-section">
            <div class="dialog-section-title">基础信息</div>
            <el-row :gutter="12">
              <el-col :span="24">
                <el-form-item label="模板名称" required>
                  <el-input v-model="form.label" placeholder="如：物业管家" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="岗位名称" required>
                  <el-select v-model="form.title" filterable placeholder="请选择岗位名称" clearable style="width: 100%">
                    <el-option v-for="item in POSITION_TITLE_OPTIONS" :key="item" :label="item" :value="item" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="需求类型">
                  <el-select v-model="form.demandType" style="width: 100%">
                    <el-option label="新增" value="新增" />
                    <el-option label="替换" value="替换" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="职级/级别" required>
                <el-select v-model="form.positionLevel" filterable multiple collapse-tags collapse-tags-tooltip placeholder="请选择职级/级别" style="width: 100%">
                  <el-option v-for="item in dialogAvailableLevels" :key="item" :label="item" :value="item" />
                </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="汇报对象">
                  <el-input v-model="form.reportTo" placeholder="如：项目总监" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="用工方式">
                  <el-select v-model="form.employmentIntent" style="width: 100%">
                    <el-option label="正编" value="正编" />
                    <el-option label="外包" value="外包" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="编制状态">
                  <el-input v-model="form.staffingStatus" placeholder="如：已有编制 / 新增申请" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="薪酬区间">
                  <el-input v-model="form.budgetRange" placeholder="如：6K-8K" />
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div class="dialog-section">
            <div class="dialog-section-title">岗位画像</div>
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="学历要求">
                  <el-input v-model="form.educationRequirement" placeholder="如：大专及以上" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="经验要求">
                  <el-input v-model="form.experienceRequirement" placeholder="如：2年以上相关经验" />
                </el-form-item>
              </el-col>
              <el-col :span="24">
                <el-form-item label="团队背景">
                  <el-input v-model="form.teamContext" type="textarea" :rows="3" placeholder="说明岗位场景和业务背景" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="岗位职责" required>
                  <el-input v-model="form.jobResponsibilitiesText" type="textarea" :rows="6" placeholder="每行 1 条" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="必须条件" required>
                  <el-input v-model="form.mustRequirementsText" type="textarea" :rows="6" placeholder="每行 1 条" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="加分项">
                  <el-input v-model="form.plusRequirementsText" type="textarea" :rows="5" placeholder="每行 1 条" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="关键技能" required>
                  <el-input v-model="form.skillTagsText" type="textarea" :rows="5" placeholder="可用换行、逗号或顿号分隔" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="评估维度" required>
                  <el-input v-model="form.interviewFocusesText" type="textarea" :rows="5" placeholder="每行 1 条" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="不可妥协项">
                  <el-input v-model="form.nonNegotiablesText" type="textarea" :rows="5" placeholder="每行 1 条" />
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div class="dialog-section">
            <div class="dialog-section-title">协同默认值</div>
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="推荐渠道">
                  <el-select v-model="form.preferredChannels" multiple collapse-tags collapse-tags-tooltip style="width: 100%">
                    <el-option v-for="item in CHANNEL_OPTIONS" :key="item" :label="item" :value="item" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="外包同步">
                  <el-switch v-model="form.vendorSyncEnabled" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="差旅需求">
                  <el-switch v-model="form.travelRequired" />
                </el-form-item>
              </el-col>
              <el-col v-if="form.travelRequired" :span="12">
                <el-form-item label="差旅频次">
                  <el-input v-model="form.travelFrequency" placeholder="如：每周 1 次巡场" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="供应商 SLA">
                  <el-input v-model="form.vendorSla" :disabled="!form.vendorSyncEnabled" placeholder="如：3个工作日内推荐3份简历" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="供应商说明">
                  <el-input v-model="form.vendorRequirement" :disabled="!form.vendorSyncEnabled" placeholder="简要说明筛选口径" />
                </el-form-item>
              </el-col>
            </el-row>
          </div>
        </el-form>
        <template #footer>
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitDialog">保存模板</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useDemoStore } from '../../stores/demo'
import { cloneRoleTemplate, POSITION_CATEGORY_LEVELS, POSITION_LEVEL_OPTIONS, POSITION_TITLE_OPTIONS, TITLE_TO_CATEGORY_MAP } from '../../constants/roleTemplates'

const CHANNEL_OPTIONS = ['Boss直聘', '猎聘', '内部推荐', '公众号招聘', '小红书招聘', '外包供应商']

const store = useDemoStore()

const filters = reactive({
  category: '',
  employmentIntent: '',
  q: ''
})

const rows = computed(() => {
  const q = String(filters.q || '').trim().toLowerCase()
  return store.activeRoleTemplates
    .filter((item) => (filters.category ? item.category === filters.category : true))
    .filter((item) => (filters.employmentIntent ? item.employmentIntent === filters.employmentIntent : true))
    .filter((item) => {
      if (!q) return true
      return [item.label, item.title, item.positionSequence, item.positionLevel]
        .some((value) => String(value || '').toLowerCase().includes(q))
    })
})

const stats = computed(() => ({
  total: store.roleTemplates.length,
  internal: store.roleTemplates.filter((item) => item.employmentIntent === '正编').length,
  vendor: store.roleTemplates.filter((item) => item.employmentIntent === '外包').length
}))

const categoryOptions = computed(() =>
  Array.from(new Set(store.roleTemplates.map((item) => item.category).filter(Boolean))).sort((a, b) => String(a).localeCompare(String(b)))
)

const dialogAvailableLevels = computed(() => {
  const cat = form.positionSequence
  if (!cat) return Array.from(new Set(Object.values(POSITION_CATEGORY_LEVELS).flat()))
  return POSITION_CATEGORY_LEVELS[cat] || []
})

const dialogVisible = ref(false)
const dialogMode = ref('create')
const editingTemplateId = ref('')
const form = reactive(createEmptyForm())

// 选择岗位名称后，自动推导 category 和 positionSequence
watch(() => form.title, (newTitle) => {
  if (!newTitle) {
    form.category = ''
    form.positionSequence = ''
    return
  }
  const cat = TITLE_TO_CATEGORY_MAP[newTitle] || ''
  form.category = cat
  form.positionSequence = cat
})

// 岗位类别变更时，清除不在范围内的已选级别
watch(() => form.positionSequence, (newCat) => {
  if (!newCat) return
  const allowed = POSITION_CATEGORY_LEVELS[newCat] || []
  form.positionLevel = (form.positionLevel || []).filter((item) => allowed.includes(item))
})

function createEmptyForm() {
  return {
    label: '',
    category: '',
    title: '',
    demandType: '新增',
    positionSequence: '',
    positionLevel: [],
    reportTo: '',
    employmentIntent: '正编',
    staffingStatus: '待确认',
    budgetRange: '',
    educationRequirement: '',
    experienceRequirement: '',
    teamContext: '',
    jobResponsibilitiesText: '',
    mustRequirementsText: '',
    plusRequirementsText: '',
    skillTagsText: '',
    interviewFocusesText: '',
    nonNegotiablesText: '',
    preferredChannels: [],
    vendorSyncEnabled: false,
    vendorSla: '',
    vendorRequirement: '',
    travelRequired: false,
    travelFrequency: ''
  }
}

function resetForm(template = null) {
  const next = template ? toFormState(template) : createEmptyForm()
  Object.assign(form, next)
}

function toFormState(template) {
  const source = cloneRoleTemplate(template)
  return {
    label: source.label,
    category: source.category,
    title: source.title,
    demandType: source.demandType,
    positionSequence: source.positionSequence,
    positionLevel: toArray(source.positionLevel),
    reportTo: source.reportTo,
    employmentIntent: source.employmentIntent,
    staffingStatus: source.staffingStatus,
    budgetRange: source.budgetRange,
    educationRequirement: source.educationRequirement,
    experienceRequirement: source.experienceRequirement,
    teamContext: source.teamContext,
    jobResponsibilitiesText: linesToText(source.jobResponsibilities),
    mustRequirementsText: linesToText(source.mustRequirements),
    plusRequirementsText: linesToText(source.plusRequirements),
    skillTagsText: linesToText(source.skillTags),
    interviewFocusesText: linesToText(source.interviewFocuses),
    nonNegotiablesText: linesToText(source.nonNegotiables),
    preferredChannels: [...source.preferredChannels],
    vendorSyncEnabled: source.vendorSyncEnabled,
    vendorSla: source.vendorSla,
    vendorRequirement: source.vendorRequirement,
    travelRequired: source.travelRequired,
    travelFrequency: source.travelFrequency
  }
}

function linesToText(list) {
  return Array.isArray(list) ? list.join('\n') : ''
}

function toArray(value) {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value === 'string' && value.trim()) return value.split(/[、,，\n]/).map((s) => s.trim()).filter(Boolean)
  return []
}

function parseMultilineText(value) {
  return Array.from(
    new Set(
      String(value || '')
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  )
}

function parseTagsText(value) {
  return Array.from(
    new Set(
      String(value || '')
        .split(/[\r\n,，、；;]/)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  )
}

function buildPayload() {
  return {
    label: String(form.label || '').trim(),
    category: String(form.category || '').trim(),
    title: String(form.title || '').trim(),
    demandType: String(form.demandType || '新增').trim(),
    positionSequence: String(form.positionSequence || '').trim(),
    positionLevel: Array.isArray(form.positionLevel) ? form.positionLevel.filter(Boolean).join('、') : '',
    reportTo: String(form.reportTo || '').trim(),
    employmentIntent: String(form.employmentIntent || '正编').trim(),
    staffingStatus: String(form.staffingStatus || '').trim(),
    budgetRange: String(form.budgetRange || '').trim(),
    educationRequirement: String(form.educationRequirement || '').trim(),
    experienceRequirement: String(form.experienceRequirement || '').trim(),
    teamContext: String(form.teamContext || '').trim(),
    jobResponsibilities: parseMultilineText(form.jobResponsibilitiesText),
    mustRequirements: parseMultilineText(form.mustRequirementsText),
    plusRequirements: parseMultilineText(form.plusRequirementsText),
    skillTags: parseTagsText(form.skillTagsText),
    interviewFocuses: parseMultilineText(form.interviewFocusesText),
    nonNegotiables: parseMultilineText(form.nonNegotiablesText),
    preferredChannels: Array.from(new Set((form.preferredChannels || []).filter(Boolean))),
    vendorSyncEnabled: Boolean(form.vendorSyncEnabled),
    vendorSla: form.vendorSyncEnabled ? String(form.vendorSla || '').trim() : '',
    vendorRequirement: form.vendorSyncEnabled ? String(form.vendorRequirement || '').trim() : '',
    travelRequired: Boolean(form.travelRequired),
    travelFrequency: form.travelRequired ? String(form.travelFrequency || '').trim() : ''
  }
}

function validatePayload(payload) {
  if (!payload.label) return ElMessage.warning('请填写模板名称')
  if (!payload.title) return ElMessage.warning('请填写岗位名称')
  if (!payload.positionLevel) return ElMessage.warning('请选择职级/级别')
  if (payload.jobResponsibilities.length === 0) return ElMessage.warning('请至少填写 1 条岗位职责')
  if (payload.mustRequirements.length === 0) return ElMessage.warning('请至少填写 1 条必须条件')
  if (payload.skillTags.length === 0) return ElMessage.warning('请至少填写 1 个关键技能')
  return true
}

function openCreateDialog() {
  dialogMode.value = 'create'
  editingTemplateId.value = ''
  resetForm()
  dialogVisible.value = true
}

function openEditDialog(templateId) {
  const template = store.roleTemplateById(templateId)
  if (!template) return
  dialogMode.value = 'edit'
  editingTemplateId.value = templateId
  resetForm(template)
  dialogVisible.value = true
}

function submitDialog() {
  const payload = buildPayload()
  if (validatePayload(payload) !== true) return
  if (dialogMode.value === 'create') {
    store.createRoleTemplate(payload)
    ElMessage.success('已新增岗位模板')
  } else {
    store.updateRoleTemplate(editingTemplateId.value, payload)
    ElMessage.success('已更新岗位模板')
  }
  dialogVisible.value = false
}

async function removeTemplate(templateId) {
  const template = store.roleTemplateById(templateId)
  if (!template) return
  await ElMessageBox.confirm(`确认删除“${template.label}”模板？`, '提示', { type: 'warning' })
  store.deleteRoleTemplate(templateId)
  ElMessage.success('已删除岗位模板')
}

function formatDate(value) {
  if (!value) return '-'
  return String(value).slice(0, 19).replace('T', ' ')
}
</script>

<style scoped>
.header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.heading {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.eyebrow {
  font-size: 12px;
  color: #6366f1;
  font-weight: 700;
}

.title {
  font-size: 20px;
  font-weight: 800;
  color: #111827;
}

.sub {
  font-size: 13px;
  color: #6b7280;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-pill {
  min-width: 120px;
  height: 36px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: #eef2ff;
  color: #4338ca;
  font-size: 13px;
  font-weight: 700;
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
  font-size: 22px;
  font-weight: 800;
  line-height: 1.2;
}

.summary-value.warning {
  color: #d97706;
}

.summary-meta {
  margin-top: 8px;
  color: #6b7280;
  font-size: 12px;
}

.filter-shell {
  margin-bottom: 16px;
  padding: 14px 16px 4px;
  border-radius: 14px;
  background: #f8fafc;
}

.filter-title {
  margin-bottom: 12px;
  font-size: 13px;
  font-weight: 700;
  color: #334155;
}

.name-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.name-main {
  font-weight: 700;
  color: #111827;
}

.name-sub {
  font-size: 12px;
  color: #6b7280;
}

.dialog-section + .dialog-section {
  margin-top: 16px;
}

.dialog-section-title {
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 800;
  color: #312e81;
}
</style>
