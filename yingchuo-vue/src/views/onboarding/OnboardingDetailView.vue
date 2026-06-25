<template>
  <div class="app-page">
    <el-card class="app-card">
      <template #header>
        <div class="header">
          <div class="left">
            <div class="title">
              入职资料包 {{ pkg?.id || '' }}
              <el-tag v-if="pkg" :type="pkgType(pkg.packageStatus)" style="margin-left: 8px">{{ pkg.packageStatus }}</el-tag>
            </div>
            <div class="meta">
              <span>关联录用：<el-button link type="primary" @click="goOffer(pkg?.offerId)">{{ pkg?.offerId }}</el-button></span>
              <span>候选人：<el-button link type="primary" @click="goCandidate(candidateId)">{{ candidate?.name }}</el-button></span>
              <span>审核人：{{ reviewerName }}</span>
            </div>
          </div>
          <div class="right">
            <el-button v-if="canVendorUpload && pkg?.packageStatus === '待补件'" type="primary" @click="submitReview">提交审核</el-button>
            <el-button v-if="canHrOnboard && pkg?.packageStatus === '已通过' && pkg.hrOnboardingStatus !== '已入职'" type="success" @click="startOnboarding">发起入职</el-button>
            <el-button v-if="canHrOnboard && pkg?.hrOnboardingStatus === '已发起'" type="success" plain @click="completeOnboarding">标记入职完成</el-button>
            <el-button v-if="engagement" @click="goEngagement(engagement.id)">查看在岗</el-button>
          </div>
        </div>
      </template>

      <ApplicationProcessFlow
        :application="app"
        :candidate="candidate"
        :demand="demand"
        :salary-case="salaryCase"
        :offer="offer"
        :onboarding-package="pkg"
      >
        <el-descriptions :column="3" border>
          <el-descriptions-item label="资料包状态">
            <el-tag :type="pkgType(pkg?.packageStatus)">{{ pkg?.packageStatus }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="外部HR状态">{{ pkg?.hrOnboardingStatus || '-' }}</el-descriptions-item>
          <el-descriptions-item label="实际入职日">{{ pkg?.actualJoinDate || '-' }}</el-descriptions-item>
          <el-descriptions-item label="提交审核时间">{{ formatDate(pkg?.submitAt) }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatDate(pkg?.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ formatDate(pkg?.updatedAt) }}</el-descriptions-item>
        </el-descriptions>

        <div class="section-title">资料清单</div>
        <el-table :data="pkg?.items || []" style="width: 100%">
          <el-table-column label="资料" min-width="160">
            <template #default="{ row }">
              <div class="doc-name">
                <div class="doc-title">
                  {{ row.name }}
                  <el-tag v-if="row.required" type="danger" size="small" style="margin-left: 8px">必交</el-tag>
                </div>
                <div class="doc-sub">附件：{{ row.attachmentNames.length ? row.attachmentNames.join('、') : '无' }}</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="110">
            <template #default="{ row }">
              <el-tag :type="docType(row.status)">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="驳回原因" min-width="160">
            <template #default="{ row }">{{ row.rejectReason || '-' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="upload(row.id)" :disabled="!canVendorUpload || pkg?.packageStatus === '已入职'">上传附件</el-button>
              <el-button link type="success" @click="approve(row.id)" :disabled="!canHrReview || row.status !== '待审核'">通过</el-button>
              <el-button link type="danger" @click="reject(row.id)" :disabled="!canHrReview || row.status !== '待审核'">驳回</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="note">
          说明：“上传/审核/驳回”当前为前端状态模拟。资料包状态由资料项状态汇总：必交项全部通过后变为“已通过”。“标记入职完成”会生成在岗记录。
        </div>
      </ApplicationProcessFlow>
    </el-card>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useDemoStore } from '../../stores/demo'
import ApplicationProcessFlow from '../../components/ApplicationProcessFlow.vue'

const props = defineProps({
  id: { type: String, required: true }
})

const router = useRouter()
const store = useDemoStore()

const currentUserRoles = computed(() => store.currentUserRoles)
const canVendorUpload = computed(() => currentUserRoles.value.includes('Admin') || currentUserRoles.value.includes('Vendor'))
const canHrReview = computed(() => currentUserRoles.value.includes('Admin') || currentUserRoles.value.includes('HR'))
const canHrOnboard = computed(() => currentUserRoles.value.includes('Admin') || currentUserRoles.value.includes('HR'))

const pkg = computed(() => store.scopedOnboardingById(props.id))
const offer = computed(() => (pkg.value ? store.scopedOfferById(pkg.value.offerId) : null))
const app = computed(() => (offer.value ? store.scopedApplicationById(offer.value.applicationId) : null))
const candidateId = computed(() => app.value?.candidateId || null)
const candidate = computed(() => (candidateId.value ? store.scopedCandidateById(candidateId.value) : null))
const demand = computed(() => (app.value ? store.scopedDemandById(app.value.demandId) : null))
const salaryCase = computed(() => (app.value ? store.salaryCases.find((item) => item.applicationId === app.value.id) || null : null))
const reviewerName = computed(() => store.users.find((u) => u.id === pkg.value?.reviewerUserId)?.name || '-')
const engagement = computed(() => store.scopedEngagements.find((e) => e.relatedPackageId === props.id) || null)

function pkgType(status) {
  if (status === '已入职') return 'success'
  if (status === '已通过') return 'success'
  if (status === '待审核') return 'warning'
  if (status === '待补件') return 'info'
  if (status === '入职失败') return 'danger'
  return 'info'
}

function docType(status) {
  if (status === '通过') return 'success'
  if (status === '驳回') return 'danger'
  if (status === '待审核') return 'warning'
  return 'info'
}

function formatDate(iso) {
  if (!iso) return '-'
  return String(iso).slice(0, 19).replace('T', ' ')
}

function goOffer(id) {
  if (!id) return
  router.push(`/offers/${id}`)
}

function goCandidate(id) {
  if (!id) return
  router.push(`/candidates/${id}`)
}

function goEngagement(id) {
  if (!id) return
  router.push(`/engagements/${id}`)
}

function upload(itemId) {
  store.uploadOnboardingAttachment(props.id, itemId, `${candidate.value?.name || '候选人'}-附件.pdf`)
  ElMessage.success('已上传附件')
}

function approve(itemId) {
  store.reviewOnboardingItem(props.id, itemId, true)
  ElMessage.success('已审核通过')
}

async function reject(itemId) {
  const { value, action } = await ElMessageBox.prompt('请输入驳回原因', '驳回资料', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputPlaceholder: '例如：证件不清晰',
    inputValue: '证件不清晰'
  }).catch(() => ({ value: '', action: 'cancel' }))
  if (action !== 'confirm') return
  store.reviewOnboardingItem(props.id, itemId, false, value)
  ElMessage.success('已驳回并要求补件')
}

function submitReview() {
  store.submitPackageReview(props.id)
  ElMessage.success('已提交审核')
}

function startOnboarding() {
  const ok = store.startOnboarding(props.id)
  if (!ok) {
    ElMessage.warning('当前资料包状态不可发起入职')
    return
  }
  ElMessage.success('已发起入职')
}

async function completeOnboarding() {
  const ok = await ElMessageBox.confirm('确认标记入职完成？将生成在岗记录。', '提示', { type: 'warning' }).then(
    () => true,
    () => false
  )
  if (!ok) return
  const engagement = store.completeOnboarding(props.id)
  ElMessage.success('已标记入职完成')
  if (engagement?.id) router.push(`/engagements/${engagement.id}`)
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

.doc-title {
  font-weight: 800;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.doc-sub {
  margin-top: 2px;
  color: #64748b;
  font-size: 12px;
}

.note {
  margin-top: 12px;
  font-size: 13px;
  color: #64748b;
  padding: 10px 12px;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  background: #fbfdff;
}
</style>
