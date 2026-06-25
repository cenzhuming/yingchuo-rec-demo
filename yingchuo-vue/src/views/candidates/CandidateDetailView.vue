<template>
  <div class="app-page">
    <el-card class="app-card">
      <template #header>
        <div class="header">
          <div class="left">
            <div class="title">
              {{ candidate?.name || '-' }}
              <el-tag v-if="candidate?.isBlacklisted" type="danger" style="margin-left: 8px">黑名单</el-tag>
            </div>
            <div class="meta">
              <span>候选人ID：{{ candidate?.id }}</span>
              <span>手机号：{{ candidate?.mobile }}</span>
              <span>来源：{{ candidate?.sourceChannel }}</span>
              <span>供应商：{{ candidate?.vendorId ? vendorName(candidate.vendorId) : '-' }}</span>
            </div>
          </div>
          <div class="right">
            <template v-if="isEditing">
              <el-button @click="cancelEdit">取消</el-button>
              <el-button type="primary" @click="saveEdit">保存</el-button>
            </template>
            <template v-else>
              <el-button v-if="canAssignDemand && candidate" type="primary" plain @click="openArrangeDialog">分配到需求</el-button>
              <el-button v-if="canEditCandidate && candidate" type="primary" @click="startEdit">编辑</el-button>
              <el-button v-if="canToggleBlacklist && candidate && !candidate.isBlacklisted" type="danger" plain @click="blacklist">加入黑名单</el-button>
              <el-button v-if="canToggleBlacklist && candidate && candidate.isBlacklisted" type="success" plain @click="unblacklist">移出黑名单</el-button>
            </template>
          </div>
        </div>
      </template>

      <el-descriptions v-if="!isEditing" :column="3" border>
        <el-descriptions-item label="姓名">{{ candidate?.name }}</el-descriptions-item>
        <el-descriptions-item label="手机号">{{ candidate?.mobile }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ candidate?.email || '-' }}</el-descriptions-item>
        <el-descriptions-item label="来源渠道">
          <el-tag :type="candidate?.sourceChannel === '供应商' ? 'warning' : 'info'">{{ candidate?.sourceChannel }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="归属部门">{{ candidate?.intakeOrgUnit || '-' }}</el-descriptions-item>
        <el-descriptions-item label="学历">{{ candidate?.educationLevel || '-' }}</el-descriptions-item>
        <el-descriptions-item label="简历">
          <span>{{ candidate?.resumeName || '-' }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="标签">
          <el-space wrap>
            <el-tag v-for="t in candidate?.tags || []" :key="t" type="info">{{ t }}</el-tag>
          </el-space>
        </el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ formatDate(candidate?.updatedAt) }}</el-descriptions-item>
      </el-descriptions>

      <el-form v-else label-width="90px" style="max-width: 720px">
        <el-form-item label="姓名">
          <el-input v-model="editForm.name" placeholder="请输入" clearable />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="editForm.mobile" placeholder="11 位手机号" clearable />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="editForm.email" placeholder="可选" clearable />
        </el-form-item>
        <el-form-item label="来源渠道">
          <el-select v-model="editForm.sourceChannel" placeholder="请选择" style="width: 100%" :disabled="isVendorUser">
            <el-option v-for="item in sourceChannelOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item label="归属部门" required>
          <el-select v-model="editForm.intakeOrgUnit" filterable placeholder="请选择" style="width: 100%">
            <el-option v-for="item in store.orgUnits" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="editForm.sourceChannel === '供应商'" label="供应商">
          <el-select v-model="editForm.vendorId" placeholder="请选择" style="width: 100%" :disabled="isVendorUser">
            <el-option v-for="v in store.vendors" :key="v.id" :label="v.name" :value="v.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="学历">
          <el-select v-model="editForm.educationLevel" placeholder="可选" clearable style="width: 100%">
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
              ref="editResumeInputRef"
              class="resume-input"
              type="file"
              accept=".pdf,.doc,.docx"
              @change="handleEditResumeChange"
            />
            <div class="resume-actions">
              <el-button type="primary" plain @click="triggerEditResumeUpload">更换简历</el-button>
              <span class="resume-tip">仅支持 PDF/DOC/DOCX，大小不超过 20MB</span>
            </div>
            <div v-if="editForm.resumeName" class="resume-file">
              <span>{{ editForm.resumeName }}</span>
              <el-button link type="danger" @click="clearEditResume">删除</el-button>
            </div>
            <div v-else class="resume-empty">请先上传简历后再保存</div>
          </div>
        </el-form-item>
        <el-form-item label="标签">
          <el-input v-model="editForm.tagsInput" placeholder="多个标签用逗号分隔，如：前端, 产品" clearable />
        </el-form-item>
      </el-form>

      <div class="section-title">历史应聘</div>
      <el-table :data="apps" style="width: 100%">
        <el-table-column label="应聘ID" prop="id" width="140" />
        <el-table-column label="需求" min-width="160">
          <template #default="{ row }">
            <el-button link type="primary" @click="goDemand(row.demandId)">{{ demandTitle(row.demandId) }}</el-button>
          </template>
        </el-table-column>
        <el-table-column label="阶段" width="110">
          <template #default="{ row }">
            <el-tag :type="stageType(row.stage)">{{ row.stage }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="负责人" width="110">
          <template #default="{ row }">{{ userName(row.ownerUserId) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="goApplication(row.id)">应聘详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-dialog v-model="arrangeDialogVisible" title="分配到需求" width="560px" :close-on-click-modal="false">
        <el-form label-width="90px">
          <el-form-item label="关联需求" required>
            <el-select v-model="arrangeForm.demandId" filterable placeholder="请选择" style="width: 100%">
              <el-option v-for="d in demandOptions" :key="d.id" :label="`${d.title}（${d.id}）`" :value="d.id" />
            </el-select>
          </el-form-item>
          <el-alert
            :title="'分配后将进入\u201C待需求负责人处理\u201D，由需求负责人安排面试或淘汰。'"
            type="info"
            :closable="false"
            show-icon
          />
        </el-form>
        <template #footer>
          <el-button @click="arrangeDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitArrange">确认分配</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useDemoStore } from '../../stores/demo'

const props = defineProps({
  id: { type: String, required: true }
})

const router = useRouter()
const store = useDemoStore()

const currentUserRoles = computed(() => store.currentUserRoles)
const currentUserVendorId = computed(() => store.currentUserVendorId)
const isVendorUser = computed(() => currentUserRoles.value.includes('Vendor'))
const canToggleBlacklist = computed(() => currentUserRoles.value.includes('Admin') || currentUserRoles.value.includes('HR'))
const canAssignDemand = computed(() => currentUserRoles.value.includes('Admin') || ['HR', 'Manager', 'HiringLead'].some((role) => currentUserRoles.value.includes(role)))
const candidate = computed(() => store.scopedCandidateById(props.id))
const apps = computed(() => store.scopedApplications.filter((a) => a.candidateId === props.id))
const canEditCandidate = computed(() => {
  const roles = currentUserRoles.value
  if (roles.includes('Admin') || roles.includes('HR')) return true
  if (roles.includes('Manager') || roles.includes('HiringLead')) return true
  if (roles.includes('Vendor')) {
    if (!candidate.value) return false
    return candidate.value.sourceChannel === '供应商' && (candidate.value.vendorId || null) === (currentUserVendorId.value || null)
  }
  return false
})

const sourceChannelOptions = ['Boss直聘', '拉勾', '猎聘', '内推', '供应商']
const isEditing = ref(false)
const editResumeInputRef = ref(null)
const editForm = reactive({
  name: '',
  mobile: '',
  email: '',
  sourceChannel: '',
  intakeOrgUnit: '',
  vendorId: null,
  educationLevel: '',
  resumeName: '',
  tagsInput: ''
})

const arrangeDialogVisible = ref(false)
const arrangeForm = reactive({
  demandId: ''
})

const demandOptions = computed(() => {
  const intakeOrgUnit = candidate.value?.intakeOrgUnit || ''
  const rows = store.scopedDemands.filter((d) => d.status === '进行中')
  if (!intakeOrgUnit) return rows
  const matched = rows.filter((d) => d.orgUnit === intakeOrgUnit)
  return matched.length ? matched : rows
})

function normalizeUserRoles(user) {
  if (!user) return []
  if (Array.isArray(user.roles) && user.roles.length) return user.roles
  if (user.role) return [String(user.role)]
  return []
}

function vendorName(id) {
  return store.vendorById(id)?.name || id
}

function demandTitle(demandId) {
  const d = store.scopedDemandById(demandId)
  return d ? `${d.title}（${d.id}）` : demandId
}

function userName(userId) {
  return store.users.find((u) => u.id === userId)?.name || userId
}

function stageType(stage) {
  if (stage === '通过') return 'success'
  if (stage === '淘汰') return 'danger'
  if (['一面', '终面'].includes(stage)) return 'warning'
  return 'info'
}

function formatDate(iso) {
  if (!iso) return '-'
  return String(iso).slice(0, 19).replace('T', ' ')
}

function normalizeTags(text) {
  return String(text || '')
    .split(/[,，;；\n]/g)
    .map((x) => x.trim())
    .filter(Boolean)
}

function startEdit() {
  if (!candidate.value) return
  editForm.name = candidate.value.name || ''
  editForm.mobile = candidate.value.mobile || ''
  editForm.email = candidate.value.email || ''
  editForm.sourceChannel = candidate.value.sourceChannel || '内推'
  editForm.intakeOrgUnit = candidate.value.intakeOrgUnit || ''
  editForm.vendorId = candidate.value.vendorId || null
  editForm.educationLevel = candidate.value.educationLevel || ''
  editForm.resumeName = candidate.value.resumeName || ''
  editForm.tagsInput = Array.isArray(candidate.value.tags) ? candidate.value.tags.join(', ') : ''

  if (isVendorUser.value) {
    editForm.sourceChannel = '供应商'
    editForm.vendorId = currentUserVendorId.value || editForm.vendorId || null
  }
  isEditing.value = true
  clearEditResumeInput()
}

function cancelEdit() {
  isEditing.value = false
}

function clearEditResumeInput() {
  if (editResumeInputRef.value) {
    editResumeInputRef.value.value = ''
  }
}

function clearEditResume() {
  editForm.resumeName = ''
  clearEditResumeInput()
}

function triggerEditResumeUpload() {
  editResumeInputRef.value?.click()
}

function handleEditResumeChange(event) {
  const [file] = event?.target?.files || []
  if (!file) return

  const lowerName = String(file.name || '').toLowerCase()
  const validExt = ['.pdf', '.doc', '.docx'].some((ext) => lowerName.endsWith(ext))
  if (!validExt) {
    clearEditResume()
    ElMessage.warning('仅支持上传 PDF/DOC/DOCX 简历')
    return
  }
  if (file.size > 20 * 1024 * 1024) {
    clearEditResume()
    ElMessage.warning('简历大小不能超过 20MB')
    return
  }

  editForm.resumeName = file.name
}

function saveEdit() {
  if (!candidate.value) return
  const name = String(editForm.name || '').trim()
  const mobile = String(editForm.mobile || '').trim()
  const email = String(editForm.email || '').trim()
  const sourceChannel = String(editForm.sourceChannel || '').trim()
  const intakeOrgUnit = String(editForm.intakeOrgUnit || '').trim()
  const vendorId = sourceChannel === '供应商' ? (editForm.vendorId || null) : null
  const educationLevel = String(editForm.educationLevel || '').trim()
  const resumeName = String(editForm.resumeName || '').trim()
  const tags = normalizeTags(editForm.tagsInput)

  if (!name) return ElMessage.warning('请填写姓名')
  if (!/^\d{11}$/.test(mobile)) return ElMessage.warning('请填写 11 位手机号')
  if (!sourceChannel) return ElMessage.warning('请选择来源渠道')
  if (!intakeOrgUnit) return ElMessage.warning('请选择归属部门')
  if (sourceChannel === '供应商' && !vendorId) return ElMessage.warning('请选择供应商')
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return ElMessage.warning('邮箱格式不正确')
  if (!resumeName) return ElMessage.warning('请先上传简历后再保存候选人')

  const exists = store.candidates.some((c) => c.id !== candidate.value.id && String(c.mobile || '') === mobile)
  if (exists) return ElMessage.warning('手机号已存在，请检查是否重复录入')

  candidate.value.name = name
  candidate.value.mobile = mobile
  candidate.value.email = email
  candidate.value.sourceChannel = sourceChannel
  candidate.value.intakeOrgUnit = intakeOrgUnit
  candidate.value.vendorId = vendorId
  candidate.value.educationLevel = educationLevel
  candidate.value.resumeName = resumeName
  candidate.value.resumeUploadedAt = new Date().toISOString()
  candidate.value.tags = tags
  candidate.value.updatedAt = new Date().toISOString()

  isEditing.value = false
  ElMessage.success('已保存')
}

function openArrangeDialog() {
  arrangeForm.demandId = demandOptions.value[0]?.id || ''
  arrangeDialogVisible.value = true
}

function submitArrange() {
  if (!candidate.value) return
  const demandId = String(arrangeForm.demandId || '').trim()
  if (!demandId) return ElMessage.warning('请选择关联需求')
  const app = store.assignCandidateToDemand(candidate.value.id, demandId)
  if (!app) return ElMessage.warning('分配需求失败')

  arrangeDialogVisible.value = false
  ElMessage.success('已分配到需求，待需求负责人确认并安排面试')
  router.push(`/applications/${app.id}`)
}

watch(
  () => candidate.value?.id,
  () => {
    isEditing.value = false
  }
)

async function blacklist() {
  await ElMessageBox.confirm('确认将该候选人加入黑名单？', '提示', { type: 'warning' })
  candidate.value.isBlacklisted = true
  candidate.value.updatedAt = new Date().toISOString()
  ElMessage.success('已加入黑名单')
}

async function unblacklist() {
  await ElMessageBox.confirm('确认将该候选人移出黑名单？', '提示', { type: 'warning' })
  candidate.value.isBlacklisted = false
  candidate.value.updatedAt = new Date().toISOString()
  ElMessage.success('已移出黑名单')
}

function goApplication(id) {
  router.push(`/applications/${id}`)
}

function goDemand(id) {
  const d = store.scopedDemandById(id)
  if (!d) return
  router.push(`/demands/${id}`)
}
</script>

<style scoped>
.header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.title {
  font-size: 16px;
  font-weight: 800;
  display: flex;
  align-items: center;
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

.meta {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.section-title {
  margin-top: 16px;
  margin-bottom: 8px;
  font-weight: 800;
}
</style>
