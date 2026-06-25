<template>
  <div class="app-page">
    <!-- Sticky 顶栏：标题 + 状态Tag + 操作按钮 -->
    <div class="sticky-header-bar">
      <div class="header">
        <div class="left">
          <div class="title">
            录用单 {{ offer?.id || '' }}
            <el-tag v-if="offer" :type="statusType(offer.status)" style="margin-left: 8px">{{ offer.status }}</el-tag>
          </div>
          <div class="meta">
            <span>用工方式：{{ offer?.employmentType || '-' }}</span>
            <span>职级：{{ offer?.levelSuggestion || '-' }}</span>
            <span>预计入职：{{ offer?.expectedJoinDate || '-' }}</span>
          </div>
        </div>
        <div class="right">
          <el-button v-if="offer?.status === '待审批' && canApproveOffer" type="success" @click="approve">审批通过，进入待接受</el-button>
          <el-button v-if="offer?.status === '待接受' && canMarkOfferAcceptance" type="primary" @click="accept">标记已接受</el-button>
          <el-button v-if="offer?.status === '待接受' && canMarkOfferAcceptance" type="danger" plain @click="reject">标记拒绝</el-button>
          <el-button v-if="pkg" plain @click="goPackage(pkg.id)">查看资料包</el-button>
          <el-button v-if="applicationId" plain @click="goApplication(applicationId)">回到应聘</el-button>
        </div>
      </div>
    </div>

    <el-card class="app-card">
      <!-- 录用基本信息 -->
      <div class="section-title">录用基本信息</div>
      <el-descriptions :column="3" border>
        <el-descriptions-item label="关联应聘">
          <el-button link type="primary" @click="goApplication(applicationId)">{{ applicationId || '-' }}</el-button>
        </el-descriptions-item>
        <el-descriptions-item label="候选人">
          <el-button link type="primary" @click="goCandidate(candidateId)">{{ candidate?.name || '-' }}</el-button>
        </el-descriptions-item>
        <el-descriptions-item label="需求">
          <el-button link type="primary" @click="goDemand(demandId)">{{ demand?.title || '-' }}</el-button>
        </el-descriptions-item>
        <el-descriptions-item label="谈薪责任方">
          <el-tag :type="offer?.negotiationOwner === '供应商' ? 'warning' : 'info'" size="small">{{ offer?.negotiationOwner || '-' }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="谈薪状态">{{ offer?.negotiationStatus || '-' }}</el-descriptions-item>
        <el-descriptions-item label="接受状态">
          <el-tag :type="offer?.acceptanceStatus === '已接受' ? 'success' : offer?.acceptanceStatus === '拒绝' ? 'danger' : 'info'" size="small">
            {{ offer?.acceptanceStatus || '-' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="薪资基准">{{ offer?.salaryBaseline || '-' }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ formatDate(offer?.createdAt) }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ formatDate(offer?.updatedAt) }}</el-descriptions-item>
      </el-descriptions>

      <!-- 定薪协同 -->
      <div class="section-title">定薪协同</div>
      <el-card class="inner" shadow="never">
        <div v-if="salaryCase" class="salary-list">
          <div class="salary-row">
            <span class="salary-label">定薪单</span>
            <span class="salary-value">{{ salaryCase.id }}</span>
            <span class="salary-label">定薪阶段</span>
            <span class="salary-value">{{ salaryCase.currentStage || '-' }}</span>
          </div>
          <div class="salary-divider" />
          <div class="salary-row">
            <span class="salary-label">用工形式</span>
            <span class="salary-value">{{ salaryCase.employmentType || '-' }}</span>
            <span class="salary-label">建议薪资</span>
            <span class="salary-value">{{ salaryCase.requestedSalary || '-' }}</span>
          </div>
          <div class="salary-row">
            <span class="salary-label">职级建议</span>
            <span class="salary-value">{{ salaryCase.levelSuggestion || '-' }}</span>
            <span class="salary-label">最终薪资</span>
            <span class="salary-value">{{ salaryCase.finalSalary || salaryCase.proposedSalary || '-' }}</span>
          </div>
          <div class="salary-divider" />
          <div class="salary-row">
            <span class="salary-label">薪资流水状态</span>
            <span class="salary-value">{{ salaryCase.salaryProofStatus || '-' }}</span>
            <span class="salary-label">供应商同步</span>
            <span class="salary-value">{{ salaryCase.syncStatus || '-' }}</span>
          </div>
          <div class="salary-divider" />
          <div class="salary-row">
            <span class="salary-label">说明</span>
            <span class="salary-value salary-value--wide">{{ salaryCase.note || '-' }}</span>
          </div>
        </div>
        <div v-else class="empty">暂无关联定薪单</div>
      </el-card>

      <!-- 录用流程（工作流引导） -->
      <div class="section-title">录用流程</div>
      <div v-if="offer" class="workflow-guide">
        <div class="guide-steps">
          <div class="guide-step" :class="{ active: offer.status === '待审批', done: offer.status !== '待审批' }">
            <div class="step-dot">{{ offer.status !== '待审批' ? '✓' : '1' }}</div>
            <div class="step-text">
              <div class="step-title">审批录用</div>
              <div class="step-desc">HR / 部门领导审批录用条件</div>
              <div class="step-info" v-if="offer.status === '待审批'">停留 {{ stayDaysText }} — 请尽快审批</div>
              <div class="step-info done-info" v-else>{{ formatDate(offer.updatedAt) }} 已审批通过</div>
            </div>
          </div>
          <div class="guide-arrow">→</div>
          <div class="guide-step" :class="{ active: offer.status === '待接受', done: offer.status === '已接受', rejected: offer.status === '关闭' }">
            <div class="step-dot">{{ offer.status === '已接受' ? '✓' : offer.status === '关闭' ? '✗' : '2' }}</div>
            <div class="step-text">
              <div class="step-title">确认接受</div>
              <div class="step-desc">候选人确认是否接受录用</div>
              <div class="step-info" v-if="offer.status === '待接受'">等待候选人反馈 — HR可代标记</div>
              <div class="step-info done-info" v-if="offer.status === '已接受'">{{ formatDate(offer.updatedAt) }} 已接受</div>
              <div class="step-info reject-info" v-if="offer.status === '关闭'">{{ formatDate(offer.updatedAt) }} 已拒绝</div>
            </div>
          </div>
          <div class="guide-arrow">→</div>
          <div class="guide-step" :class="{ active: pkg && ['待补件','待审核'].includes(pkg.packageStatus), done: pkg && pkg.packageStatus === '已通过' }">
            <div class="step-dot">{{ pkg && pkg.packageStatus === '已通过' ? '✓' : '3' }}</div>
            <div class="step-text">
              <div class="step-title">入职资料</div>
              <div class="step-desc">收集审核入职所需资料</div>
              <div class="step-info" v-if="pkg && ['待补件','待审核'].includes(pkg.packageStatus)">
                {{ pkg.packageStatus }}
                <el-button link type="primary" size="small" @click="goPackage(pkg.id)">前往处理</el-button>
              </div>
              <div class="step-info done-info" v-if="pkg && pkg.packageStatus === '已通过'">资料已审核通过</div>
              <div class="step-info" v-if="!pkg && offer.status === '已接受'">资料包已生成，请前往查看</div>
              <div class="step-info muted" v-if="!pkg && offer.status !== '已接受'">待录用接受后自动创建</div>
            </div>
          </div>
        </div>

        <!-- 当前步骤操作提示 -->
        <div v-if="offer.status === '待审批'" class="guide-action">
          <div class="action-hint">审批此录用单，确认薪酬、职级、入职日期等条件无误后通过</div>
          <div>
            <el-button v-if="canApproveOffer" type="success" @click="approve">审批通过，进入待接受</el-button>
          </div>
        </div>
        <div v-if="offer.status === '待接受'" class="guide-action">
          <div class="action-hint">等待候选人反馈。若候选人已明确表态，HR可代为标记接受或拒绝</div>
          <div>
            <el-button v-if="canMarkOfferAcceptance" type="primary" @click="accept">标记已接受</el-button>
            <el-button v-if="canMarkOfferAcceptance" type="danger" plain @click="reject">标记拒绝</el-button>
          </div>
        </div>
        <div v-if="offer.status === '已接受' && pkg" class="guide-action accepted-action">
          <div class="action-hint">录用已接受，入职资料包已创建</div>
          <div>
            <el-button type="primary" @click="goPackage(pkg.id)">查看入职资料包</el-button>
          </div>
        </div>
      </div>

      <!-- 人选全流程 -->
      <ApplicationProcessFlow
        :application="app"
        :candidate="candidate"
        :demand="demand"
        :salary-case="salaryCase"
        :offer="offer"
        :onboarding-package="pkg"
      >
        <div class="note">
          💡 录用单审批通过后进入"待接受"；标记已接受后自动创建入职资料包；入职资料审核通过后可发起入职，入职流程由金蝶HR系统处理。
        </div>
      </ApplicationProcessFlow>

      <!-- 审批轨迹 -->
      <div class="section-title">审批轨迹</div>
      <div class="timeline">
        <div v-for="(item, idx) in offerTimeline" :key="item.key" class="timeline-item">
          <div class="timeline-dot">{{ offerTimeline.length - idx }}</div>
          <div class="timeline-body">
            <div class="timeline-title">{{ item.label }}</div>
            <div class="timeline-meta">{{ item.time }}</div>
          </div>
        </div>
      </div>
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
const canApproveOffer = computed(() => currentUserRoles.value.includes('Admin') || ['HR', 'HiringLead'].some((role) => currentUserRoles.value.includes(role)))
const canMarkOfferAcceptance = computed(() => currentUserRoles.value.includes('Admin') || currentUserRoles.value.includes('HR'))

const offer = computed(() => store.scopedOfferById(props.id))
const applicationId = computed(() => offer.value?.applicationId || null)
const app = computed(() => (applicationId.value ? store.scopedApplicationById(applicationId.value) : null))
const candidateId = computed(() => app.value?.candidateId || null)
const demandId = computed(() => app.value?.demandId || null)
const candidate = computed(() => (candidateId.value ? store.scopedCandidateById(candidateId.value) : null))
const demand = computed(() => (demandId.value ? store.scopedDemandById(demandId.value) : null))
const pkg = computed(() => store.scopedOnboardingPackages.find((p) => p.offerId === props.id) || null)
const salaryCase = computed(() => (applicationId.value ? store.salaryCases.find((item) => item.applicationId === applicationId.value) || null : null))

const offerTimeline = computed(() => {
  const o = offer.value
  if (!o) return []
  const items = []
  items.push({ key: 'created', time: formatDate(o.createdAt), label: '录用单创建' })
  if (o.status === '待接受' || o.status === '已接受' || o.status === '关闭') {
    items.push({ key: 'approved', time: formatDate(o.updatedAt), label: '审批通过 → 待接受' })
  }
  if (o.status === '已接受') {
    items.push({ key: 'accepted', time: formatDate(o.updatedAt), label: '候选人已接受录用' })
    if (pkg.value) {
      items.push({ key: 'pkg-created', time: formatDate(pkg.value.createdAt), label: '入职资料包已创建' })
    }
  }
  if (o.status === '关闭') {
    items.push({ key: 'rejected', time: formatDate(o.updatedAt), label: `候选人拒绝录用${o.rejectReason ? ` — ${o.rejectReason}` : ''} — 已关闭` })
  }
  return items.reverse()
})

const stayDaysText = computed(() => {
  const o = offer.value
  if (!o) return ''
  const refDate = o.createdAt || o.updatedAt
  const today = new Date()
  const d = new Date(refDate)
  if (!Number.isFinite(d.getTime())) return ''
  const days = Math.floor((today.getTime() - d.getTime()) / (24 * 60 * 60 * 1000))
  if (days <= 0) return '今日'
  return `${days} 天`
})

function statusType(status) {
  if (status === '待审批') return 'warning'
  if (status === '待接受') return 'info'
  if (status === '已接受') return 'success'
  if (status === '关闭') return 'info'
  return 'default'
}

function formatDate(iso) {
  if (!iso) return '-'
  return String(iso).slice(0, 19).replace('T', ' ')
}

function goApplication(id) {
  if (!id) return
  router.push(`/applications/${id}`)
}

function goCandidate(id) {
  if (!id) return
  router.push(`/candidates/${id}`)
}

function goDemand(id) {
  if (!id) return
  router.push(`/demands/${id}`)
}

function goPackage(id) {
  if (!id) return
  router.push(`/onboarding/${id}`)
}

function approve() {
  store.approveOffer(props.id)
  ElMessage.success('已审批通过，进入待接受')
}

async function accept() {
  const ok = await ElMessageBox.confirm('确认候选人已接受录用？将自动创建入职资料包。', '提示', {
    type: 'warning',
    confirmButtonText: '确认接受'
  }).then(() => true, () => false)
  if (!ok) return
  const created = store.markOfferAccepted(props.id)
  ElMessage.success('已接受，入职资料包已生成')
  if (created) router.push(`/onboarding/${created.id}`)
}

async function reject() {
  const ok = await ElMessageBox.confirm('确认候选人拒绝了录用？录用单将被关闭。', '提示', {
    type: 'warning',
    confirmButtonText: '确认拒绝'
  }).then(() => true, () => false)
  if (!ok) return
  store.markOfferRejected(props.id, '候选人拒绝')
  ElMessage.success('已关闭录用单')
}
</script>

<style scoped>
/* ========== Sticky 顶栏 ========== */
.sticky-header-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  padding: 18px 20px;
  background: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-light);
  border-radius: 12px 12px 0 0;
  margin-bottom: 12px;
}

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

.right {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

/* ========== 分区标题 ========== */
.section-title {
  margin-top: 18px;
  margin-bottom: 8px;
  font-weight: 800;
}

/* ========== 内嵌卡片 ========== */
.inner {
  border-radius: 12px;
}

/* ========== 工作流引导卡片 ========== */
.workflow-guide {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px;
}

.guide-steps {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.guide-step {
  display: flex;
  gap: 10px;
  flex: 1;
  padding: 10px 12px;
  border-radius: 10px;
  min-height: 72px;
}

.guide-step.active {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
}

.guide-step.done {
  opacity: 0.7;
}

.guide-step.rejected {
  opacity: 0.7;
}

.step-dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #e2e8f0;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
  margin-top: 2px;
}

.guide-step.active .step-dot {
  background: #3b82f6;
  color: #fff;
}

.guide-step.done .step-dot {
  background: #22c55e;
  color: #fff;
}

.guide-step.rejected .step-dot {
  background: #ef4444;
  color: #fff;
}

.guide-arrow {
  display: flex;
  align-items: center;
  font-size: 20px;
  color: #cbd5e1;
  padding-top: 10px;
}

.step-text {
  flex: 1;
}

.step-title {
  font-size: 13px;
  font-weight: 700;
}

.step-desc {
  font-size: 12px;
  color: #64748b;
  margin-top: 2px;
}

.step-info {
  font-size: 12px;
  color: #d97706;
  font-weight: 600;
  margin-top: 4px;
}

.step-info.done-info {
  color: #22c55e;
}

.step-info.reject-info {
  color: #ef4444;
}

.step-info.muted {
  color: #94a3b8;
  font-weight: 400;
}

.guide-action {
  margin-top: 16px;
  padding: 12px 14px;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.guide-action.accepted-action {
  background: #f0fdf4;
  border-color: #bbf7d0;
}

.action-hint {
  font-size: 13px;
  color: #334155;
}

/* ========== 定薪协同列表 ========== */
.salary-list {
  font-size: 13px;
}

.salary-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 0;
}

.salary-label {
  flex: 0 0 80px;
  color: #64748b;
  font-weight: 600;
  white-space: nowrap;
  line-height: 24px;
}

.salary-value {
  flex: 0 0 calc(50% - 88px);
  color: #1f2937;
  font-weight: 500;
  line-height: 24px;
  word-break: break-all;
}

.salary-value--wide {
  flex: 1;
}

.salary-divider {
  height: 1px;
  background: var(--el-border-color-lighter);
}

.empty {
  padding: 12px 0;
  color: #94a3b8;
  font-size: 13px;
  text-align: center;
}

/* ========== 审批轨迹（卡片式） ========== */
.timeline {
  display: grid;
  gap: 10px;
}

.timeline-item {
  display: flex;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #fcfcff;
}

.timeline-dot {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: var(--brand-primary);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
  flex: 0 0 auto;
}

.timeline-body {
  min-width: 0;
}

.timeline-title {
  font-weight: 700;
  color: #1f2937;
  font-size: 13px;
}

.timeline-meta {
  margin-top: 2px;
  color: #64748b;
  font-size: 12px;
}

/* ========== 备注 ========== */
.note {
  margin-top: 12px;
  font-size: 13px;
  color: #64748b;
  padding: 10px 12px;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  background: #fbfdff;
  line-height: 1.6;
}
</style>
