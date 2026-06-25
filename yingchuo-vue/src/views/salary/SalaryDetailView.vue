<template>
  <div class="app-page">
    <!-- Sticky 吸顶工具栏 -->
    <div class="sticky-header-bar">
      <div class="header">
        <div class="left">
          <div class="title">
            {{ candidate?.name || '-' }}
            <el-tag v-if="salaryCase" size="small" effect="dark" :type="stageTagType(salaryCase.currentStage)" style="margin-left: 8px">{{ salaryCase.currentStage }}</el-tag>
            <el-tag v-if="salaryCase" size="small" effect="plain" type="info" style="margin-left: 6px">{{ salaryCase.employmentType }}</el-tag>
          </div>
          <div class="meta">
            <span>定薪单：{{ caseId }}</span>
            <span v-if="demand">需求：{{ demand.title }}</span>
            <span v-if="demand">部门：{{ demand.orgUnit }}</span>
          </div>
          <div v-if="isVendorUser" class="scope-tip">当前为供应商视角，仅展示与该定薪单相关的薪资流水上传与谈薪操作。</div>
        </div>
        <div class="right">
          <div class="nav-anchors">
            <el-button size="small" @click="scrollToSection('salary-proof')">薪资流水</el-button>
            <el-button size="small" @click="scrollToSection('candidate-profile')">候选人画像</el-button>
            <el-button size="small" @click="scrollToSection('interview-summary')">面试情况</el-button>
          </div>
          <div class="action-buttons">
          <!-- 动态操作按钮：仅显示当前阶段当前用户有权操作的 -->
          <el-button
            v-if="isVendorUser && salaryCase?.currentStage === '待上传薪资流水' && salaryCase?.salaryProofStatus !== '已上传'"
            type="primary"
            @click="handleUploadProof"
          >上传薪资流水</el-button>
          <el-button
            v-if="isVendorUser && salaryCase?.currentStage === '供应商谈薪中'"
            type="success"
            @click="handleMarkNegotiation(true)"
          >谈薪成功</el-button>
          <el-button
            v-if="isVendorUser && salaryCase?.currentStage === '供应商谈薪中'"
            type="danger"
            plain
            @click="handleMarkNegotiation(false)"
          >退回重议</el-button>
          <el-button
            v-if="isHrUser && salaryCase?.currentStage === '待上传薪资流水' && salaryCase?.salaryProofStatus === '已上传'"
            type="primary"
            @click="handleConfirmSalaryProof"
          >确认收到薪资流水</el-button>
          <el-button
            v-if="isHrUser && salaryCase?.currentStage === '待HR定薪'"
            type="primary"
            @click="openSubmitProposalDialog"
          >HR定薪</el-button>
          <el-button
            v-if="canConfirmFinalSalary"
            type="primary"
            @click="openConfirmSalaryDialog"
          >确认最终薪资</el-button>
          <el-button
            v-if="isHrUser && salaryCase?.currentStage === '待同步供应商'"
            type="primary"
            @click="handleSyncToVendor"
          >同步供应商</el-button>
          <el-button
            v-if="isHrUser && salaryCase?.currentStage === 'HR谈薪中'"
            type="success"
            @click="handleMarkNegotiation(true)"
          >谈薪成功</el-button>
          <el-button
            v-if="isHrUser && salaryCase?.currentStage === 'HR谈薪中'"
            type="danger"
            plain
            @click="handleMarkNegotiation(false)"
          >退回重议</el-button>
          <el-button
            v-if="salaryCase?.currentStage === '待候选人确认' && offerId"
            type="primary"
            @click="go(`/offers/${offerId}`)"
          >查看录用单</el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 阶段流转进度 -->
    <el-card class="app-card stage-progress-card">
      <div class="stage-progress">
        <div
          v-for="(step, idx) in stageSteps"
          :key="step.key"
          class="stage-step"
          :class="{
            'stage-step--completed': step.status === 'completed',
            'stage-step--active': step.status === 'active',
            'stage-step--pending': step.status === 'pending',
            'stage-step--failed': step.status === 'failed'
          }"
        >
          <div class="stage-dot">
            <el-icon v-if="step.status === 'completed'"><Check /></el-icon>
            <el-icon v-else-if="step.status === 'failed'"><Close /></el-icon>
            <span v-else>{{ idx + 1 }}</span>
          </div>
          <div class="stage-label">{{ step.label }}</div>
          <div v-if="idx < stageSteps.length - 1" class="stage-line" :class="{ 'stage-line--done': step.status === 'completed' }" />
        </div>
      </div>
    </el-card>

    <!-- 风险提示 -->
    <el-alert
      v-if="interviewRisks.length"
      :title="'面试风险提示'"
      type="warning"
      :closable="false"
      show-icon
      style="margin-bottom: 12px"
    >
      <ul class="risk-list">
        <li v-for="(risk, idx) in interviewRisks" :key="idx">{{ risk }}</li>
      </ul>
    </el-alert>

    <!-- 定薪方案 -->
    <el-card id="salary-decision" class="app-card" style="margin-bottom: 12px">
      <template #header>
        <div class="card-header-row">
          <div class="card-title">定薪方案</div>
        </div>
      </template>

      <!-- 非供应商视角：展示完整定薪信息 -->
      <template v-if="!isVendorUser">
        <el-row :gutter="16" class="salary-compare">
          <el-col :span="8">
            <div class="salary-card salary-card--expected">
              <div class="salary-card__label">候选人期望薪资</div>
              <div class="salary-card__value">{{ salaryCase?.requestedSalary || app?.expectedSalary || '-' }}</div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="salary-card salary-card--proposed">
              <div class="salary-card__label">HR 建议方案</div>
              <div class="salary-card__value" :class="{ 'text-muted': !salaryCase?.proposedSalary }">{{ salaryCase?.proposedSalary || '待填写' }}</div>
              <div class="salary-card__sub" v-if="salaryCase?.levelSuggestion">建议职级：{{ salaryCase.levelSuggestion }}</div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="salary-card salary-card--final">
              <div class="salary-card__label">最终薪资</div>
              <div class="salary-card__value" :class="{ 'text-success': salaryCase?.finalSalary, 'text-muted': !salaryCase?.finalSalary }">{{ salaryCase?.finalSalary || '待确认' }}</div>
            </div>
          </el-col>
        </el-row>

        <el-descriptions :column="3" border style="margin-top: 12px">
          <el-descriptions-item label="建议职级">
            {{ salaryCase?.levelSuggestion || demand?.positionLevel || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="供应商同步">
            <el-tag v-if="salaryCase?.syncStatus" size="small" effect="plain" :type="syncStatusTag(salaryCase.syncStatus)">{{ salaryCase?.syncStatus }}</el-tag>
            <span v-else>-</span>
          </el-descriptions-item>
          <el-descriptions-item label="外包单位" v-if="salaryCase?.vendorId">
            {{ vendor?.name || salaryCase.vendorId }}
          </el-descriptions-item>
          <el-descriptions-item label="负责人">
            {{ userName(salaryCase?.ownerUserId) }}
          </el-descriptions-item>
          <el-descriptions-item label="审批领导">
            {{ userName(salaryCase?.leaderUserId) }}
          </el-descriptions-item>
          <el-descriptions-item label="备注说明" :span="3">
            {{ salaryCase?.note || '暂无备注' }}
          </el-descriptions-item>
        </el-descriptions>
      </template>

      <!-- 供应商视角：仅展示必要信息 -->
      <template v-else>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="候选人期望薪资">
            {{ salaryCase?.requestedSalary || app?.expectedSalary || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="最终薪资">
            <span :class="{ 'text-success': salaryCase?.finalSalary }">{{ salaryCase?.finalSalary || '待确认' }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="用工形式">
            {{ salaryCase?.employmentType || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="同步状态">
            <el-tag v-if="salaryCase?.syncStatus" size="small" effect="plain" :type="syncStatusTag(salaryCase.syncStatus)">{{ salaryCase?.syncStatus }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="备注说明" :span="2">
            {{ salaryCase?.note || '暂无备注' }}
          </el-descriptions-item>
        </el-descriptions>
      </template>

      <!-- 等待他人处理时展示当前状态说明 -->
      <div v-if="waitingForOthers" class="waiting-hint">
        <el-alert :title="waitingForOthers" type="info" :closable="false" show-icon />
      </div>
    </el-card>

    <!-- 候选人画像 + 面试评价 -->
    <el-row :gutter="12">
      <el-col :xs="24" :md="12">
        <el-card id="candidate-profile" class="app-card detail-card">
          <template #header>
            <div class="card-title">候选人画像</div>
          </template>
          <div class="kv-grid">
            <div>姓名</div><div>{{ candidate?.name || '-' }}</div>
            <div>手机</div><div>{{ candidate?.mobile || '-' }}</div>
            <div>邮箱</div><div>{{ candidate?.email || '-' }}</div>
            <div>学历</div><div>{{ candidate?.educationLevel || '-' }}</div>
            <div>来源渠道</div><div>{{ candidate?.sourceChannel || '-' }}</div>
            <div v-if="candidate?.tags?.length">标签</div>
            <div v-if="candidate?.tags?.length">
              <el-tag v-for="t in candidate.tags" :key="t" size="small" effect="plain" style="margin-right: 4px">{{ t }}</el-tag>
            </div>
            <div>期望薪资</div><div>{{ app?.expectedSalary || '-' }}</div>
            <div>可入职时间</div><div>{{ app?.availableDate || '-' }}</div>
            <div>供应商</div><div>{{ vendor?.name || '-' }}</div>
            <div>应聘来源</div><div>{{ app?.sourceName || app?.sourceType || '-' }}</div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="12">
        <el-card id="interview-summary" class="app-card detail-card">
          <template #header>
            <div class="card-title">面试评价摘要</div>
          </template>
          <div v-if="completedInterviews.length" class="interview-list">
            <div v-for="iv in completedInterviews" :key="iv.id" class="interview-item">
              <div class="interview-item__header">
                <span class="interview-item__round">{{ iv.round }}</span>
                <el-tag size="small" :type="iv.result === '通过' ? 'success' : iv.result === '淘汰' ? 'danger' : 'info'">{{ iv.result }}</el-tag>
                <span class="interview-item__score">评分：{{ iv.score ?? '-' }}</span>
                <span class="interview-item__interviewer">{{ interviewerLabels(iv) }}</span>
              </div>
              <div class="interview-item__summary">{{ iv.summary || '暂无评价摘要' }}</div>
              <div v-if="iv.risks" class="interview-item__risks">
                <el-icon><WarningFilled /></el-icon> {{ iv.risks }}
              </div>
            </div>
          </div>
          <div v-else class="empty">暂无已完成面试记录</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 定薪决策区 - 拆分区块 -->
    <!-- 1. 薪资流水 -->
    <el-card id="salary-proof" class="app-card" style="margin-top: 12px">
      <template #header>
        <div class="card-title">薪资流水</div>
      </template>
      <el-row :gutter="12">
        <el-col :span="8">
          <div class="info-block">
            <div class="info-label">流水状态</div>
            <div class="info-value">
              <el-tag v-if="salaryCase?.salaryProofStatus" size="default" effect="plain" :type="proofStatusTag(salaryCase.salaryProofStatus)">{{ salaryCase.salaryProofStatus }}</el-tag>
              <span v-else>-</span>
            </div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="info-block">
            <div class="info-label">用工形式</div>
            <div class="info-value">{{ salaryCase?.employmentType || '-' }}</div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="info-block">
            <div class="info-label">期望完成</div>
            <div class="info-value">{{ salaryCase?.dueDate || '-' }}</div>
          </div>
        </el-col>
      </el-row>
      <div style="margin-top: 12px">
        <div class="info-label">附件资料</div>
        <div v-if="salaryCase?.attachments?.length" class="attachment-list">
          <div v-for="(file, idx) in salaryCase.attachments" :key="idx" class="attachment-item">
            <el-icon><Document /></el-icon>
            <span>{{ file }}</span>
          </div>
        </div>
        <span v-else class="text-muted">暂无附件</span>
      </div>
      <div v-if="isVendorUser && salaryCase?.currentStage === '待上传薪资流水' && salaryCase?.salaryProofStatus !== '已上传'" class="proof-upload-hint">
        <el-alert title="请上传候选人薪资流水（含社保、公积金），上传后HR将据此定薪。" type="info" :closable="false" show-icon />
      </div>
    </el-card>

    <!-- 2. 录用单链接（谈薪成功后） -->
    <el-card v-if="offerId" id="salary-offer" class="app-card" style="margin-top: 12px">
      <template #header>
        <div class="card-title">关联录用单</div>
      </template>
      <div class="offer-link-section">
        <div class="offer-info">
          <el-icon :size="20"><CircleCheckFilled /></el-icon>
          <span>录用单已生成，候选人待确认</span>
        </div>
        <el-button type="primary" @click="go(`/offers/${offerId}`)">查看录用单 {{ offerId }}</el-button>
      </div>
    </el-card>

    <!-- 操作时间线 -->
    <el-card id="salary-timeline" class="app-card" style="margin-top: 12px">
      <template #header>
        <div class="card-title">操作时间线</div>
      </template>
      <div v-if="salaryTimeline.length" class="timeline">
        <div v-for="(item, idx) in salaryTimeline" :key="item.id" class="timeline-item">
          <div class="timeline-dot">{{ salaryTimeline.length - idx }}</div>
          <div class="timeline-body">
            <div class="timeline-title">{{ item.action }}<span v-if="item.note" class="timeline-note"> — {{ item.note }}</span></div>
            <div class="timeline-meta">{{ formatDate(item.at) }} · {{ userName(item.byUserId) }}</div>
          </div>
        </div>
      </div>
      <div v-else class="empty">暂无操作记录</div>
    </el-card>

    <!-- HR定薪弹窗 -->
    <el-dialog v-model="proposalDialogVisible" title="HR定薪" width="460px" :close-on-click-modal="false">
      <el-form label-width="110px">
        <el-form-item label="候选人">
          <span class="form-readonly">{{ candidate?.name || '-' }}</span>
        </el-form-item>
        <el-form-item label="岗位">
          <span class="form-readonly">{{ demand?.title || '-' }}</span>
        </el-form-item>
        <el-form-item label="人选期望薪资">
          <span class="form-readonly">{{ salaryCase?.requestedSalary || app?.expectedSalary || '-' }}</span>
        </el-form-item>
        <el-form-item label="面试建议薪资">
          <span class="form-readonly">{{ salaryCase?.leaderSuggestedSalary || '暂无' }}</span>
        </el-form-item>
        <el-form-item label="HR建议薪资" required>
          <el-input v-model="proposalForm.proposedSalary" placeholder="如：税前12k" clearable />
        </el-form-item>
        <el-form-item label="建议职级">
          <el-input v-model="proposalForm.levelSuggestion" placeholder="如：工程师 / P5" clearable />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="proposalDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitProposal">确认提交</el-button>
      </template>
    </el-dialog>

    <!-- 确认最终薪资弹窗 -->
    <el-dialog v-model="confirmDialogVisible" title="确认最终薪资" width="460px" :close-on-click-modal="false">
      <el-form label-width="110px">
        <el-form-item label="候选人">
          <span class="form-readonly">{{ candidate?.name || '-' }}</span>
        </el-form-item>
        <el-form-item label="岗位">
          <span class="form-readonly">{{ demand?.title || '-' }}</span>
        </el-form-item>
        <el-form-item label="人选期望薪资">
          <span class="form-readonly">{{ salaryCase?.requestedSalary || app?.expectedSalary || '-' }}</span>
        </el-form-item>
        <el-form-item label="面试建议薪资">
          <span class="form-readonly">{{ salaryCase?.leaderSuggestedSalary || '暂无' }}</span>
        </el-form-item>
        <el-form-item label="HR建议薪资">
          <span class="form-readonly">{{ salaryCase?.proposedSalary || '暂无' }}</span>
        </el-form-item>
        <el-form-item label="建议职级">
          <span class="form-readonly">{{ salaryCase?.levelSuggestion || '-' }}</span>
        </el-form-item>
        <el-form-item label="最终薪资" required>
          <el-input v-model="confirmForm.finalSalary" placeholder="如：税前12k" clearable />
        </el-form-item>
        <el-alert
          v-if="salaryCase?.vendorId"
          title="确认后将进入「待同步供应商」阶段，需进一步同步给供应商谈薪。"
          type="info"
          :closable="false"
          show-icon
        />
        <el-alert
          v-else
          title="确认后将进入「HR谈薪中」阶段，由招聘运营与候选人沟通薪资。"
          type="info"
          :closable="false"
          show-icon
        />
      </el-form>
      <template #footer>
        <el-button @click="confirmDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitConfirm">确认</el-button>
      </template>
    </el-dialog>

    <!-- 上传薪资流水弹窗（供应商） -->
    <el-dialog v-model="uploadDialogVisible" title="上传薪资流水" width="450px" :close-on-click-modal="false">
      <el-form label-width="110px">
        <el-form-item label="附件名称" required>
          <el-input v-model="uploadForm.fileName" placeholder="如：张三-薪资流水.pdf" clearable />
        </el-form-item>
        <el-alert
          title="请上传含社保、公积金的薪资流水材料"
          type="info"
          :closable="false"
          show-icon
        />
      </el-form>
      <template #footer>
        <el-button @click="uploadDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitUploadProof">确认上传</el-button>
      </template>
    </el-dialog>

    <el-backtop target=".main" :right="40" :bottom="40" />
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { WarningFilled, Document, Check, Close, CircleCheckFilled } from '@element-plus/icons-vue'
import { useDemoStore } from '../../stores/demo'

const route = useRoute()
const router = useRouter()
const store = useDemoStore()

// ---- 角色权限 ----
const currentUserRoles = computed(() => store.currentUserRoles)
const isHrUser = computed(() => currentUserRoles.value.includes('Admin') || currentUserRoles.value.includes('HR'))
const isVendorUser = computed(() => currentUserRoles.value.includes('Vendor') && !currentUserRoles.value.includes('Admin'))
const isManagerUser = computed(() => isHrUser.value || currentUserRoles.value.includes('Manager') || currentUserRoles.value.includes('HiringLead'))
const canConfirmFinalSalary = computed(() => isManagerUser.value && salaryCase.value?.currentStage === '待领导确认')

// ---- 数据获取 ----
const caseId = computed(() => String(route.params.caseId))
const salaryCase = computed(() => store.salaryCaseById(caseId.value))
const app = computed(() => salaryCase.value ? store.applicationById(salaryCase.value.applicationId) : null)
const candidate = computed(() => app.value ? store.candidateById(app.value.candidateId) : null)
const demand = computed(() => app.value ? store.demandById(app.value.demandId) : null)
const vendor = computed(() => salaryCase.value?.vendorId ? store.vendorById(salaryCase.value.vendorId) : null)
const offerId = computed(() => {
  if (!app.value) return ''
  const offer = store.offers.find((o) => o.applicationId === app.value.id && o.status !== '关闭')
  return offer?.id || ''
})

// 已完成的面试（有反馈的）
const completedInterviews = computed(() => {
  return (app.value?.interviews || []).filter((iv) => iv.status === '已完成' && iv.feedbackStatus === '已提交')
})

// 面试风险汇总
const interviewRisks = computed(() => {
  return completedInterviews.value
    .filter((iv) => iv.risks)
    .map((iv) => `[${iv.round}] ${iv.risks}`)
})

// ---- 阶段进度步骤 ----
const ALL_SALARY_STAGES = [
  { key: 'PENDING_PROOF', label: '薪资流水', stages: ['待上传薪资流水'] },
  { key: 'PENDING_HR', label: 'HR定薪', stages: ['待HR定薪'] },
  { key: 'PENDING_LEADER', label: '领导确认', stages: ['待领导确认'] },
  { key: 'PENDING_SYNC', label: '同步供应商', stages: ['待同步供应商'] },
  { key: 'NEGOTIATING', label: '谈薪', stages: ['供应商谈薪中', 'HR谈薪中'] },
  { key: 'PENDING_CANDIDATE', label: '候选人确认', stages: ['待候选人确认'] },
]

const FINAL_STAGES = ['待候选人确认']
const FAILED_STAGES = ['谈薪失败待重议']

const currentStageIndex = computed(() => {
  if (!salaryCase.value) return -1
  const stage = salaryCase.value.currentStage
  if (FAILED_STAGES.includes(stage)) {
    // find which step failed
    for (let i = ALL_SALARY_STAGES.length - 1; i >= 0; i--) {
      if (ALL_SALARY_STAGES[i].stages.includes(stage)) return i
    }
  }
  for (let i = 0; i < ALL_SALARY_STAGES.length; i++) {
    if (ALL_SALARY_STAGES[i].stages.includes(stage)) return i
  }
  return -1
})

const stageSteps = computed(() => {
  if (!salaryCase.value) return []
  const idx = currentStageIndex.value
  const isFailed = FAILED_STAGES.includes(salaryCase.value.currentStage)
  const isFinal = FINAL_STAGES.includes(salaryCase.value.currentStage)

  return ALL_SALARY_STAGES.map((step, i) => {
    let status = 'pending'
    if (i < idx || (isFinal && i <= idx)) status = 'completed'
    else if (i === idx) status = isFailed ? 'failed' : 'active'
    return { ...step, status }
  })
})

// ---- 时间线 ----
const salaryTimeline = computed(() => {
  if (!salaryCase.value?.timeline) return []
  return [...salaryCase.value.timeline].sort((a, b) => String(b.at).localeCompare(String(a.at)))
})

// ---- 等待他人处理提示 ----
const waitingForOthers = computed(() => {
  if (!salaryCase.value) return ''
  const stage = salaryCase.value.currentStage
  if (stage === '待上传薪资流水') {
    if (salaryCase.value.salaryProofStatus !== '已上传') {
      const v = vendor.value?.name || '外包单位'
      return `等待 ${v} 上传薪资流水（含社保、公积金），上传后 HR 可确认并进入定薪。`
    }
    return ''
  }
  if (stage === '待领导确认') return '当前定薪单正在等待部门领导确认最终薪资，无需操作。'
  if (stage === '供应商谈薪中') {
    const v = vendor.value?.name || '供应商'
    return `已同步给 ${v} 进行谈薪，等待供应商反馈结果。`
  }
  if (stage === '待候选人确认') return '候选人正在确认录用薪资，等待反馈。'
  if (stage === '谈薪失败待重议') return '谈薪失败，需重新确认薪资方案后重新发起。'
  return ''
})

// ---- 工具函数 ----
function userName(userId) {
  if (!userId) return '-'
  return store.users.find((u) => u.id === userId)?.name || userId || '-'
}

function interviewerLabels(iv) {
  if (!iv) return '-'
  const ids = Array.isArray(iv.interviewerUserIds) && iv.interviewerUserIds.length
    ? iv.interviewerUserIds
    : (iv.interviewerUserId ? [iv.interviewerUserId] : [])
  return ids.map((id) => store.users.find((u) => u.id === id)?.name || id).join('、') || '-'
}

function stageTagType(stage) {
  if (!stage) return 'info'
  if (['待上传薪资流水', '待HR定薪', '待领导确认'].includes(stage)) return 'warning'
  if (['HR谈薪中', '供应商谈薪中', '待同步供应商'].includes(stage)) return 'primary'
  if (stage === '待候选人确认') return 'success'
  if (['谈薪失败待重议', '已关闭'].includes(stage)) return 'danger'
  return 'info'
}

function proofStatusTag(status) {
  if (status === '已上传') return 'success'
  if (status === '待上传') return 'danger'
  return 'info'
}

function syncStatusTag(status) {
  if (status === '已同步' || status === '供应商已接收') return 'success'
  if (status === '待同步') return 'warning'
  return 'info'
}

function formatDate(iso) {
  if (!iso) return '-'
  return String(iso).slice(0, 19).replace('T', ' ')
}

function go(target) {
  router.push(target)
}

function scrollToSection(id) {
  const el = document.getElementById(id)
  const container = document.querySelector('.main')
  if (el && container) {
    const elTop = el.getBoundingClientRect().top
    const containerTop = container.getBoundingClientRect().top
    const offset = 150
    container.scrollTo({ top: container.scrollTop + elTop - containerTop - offset, behavior: 'smooth' })
  }
}

// ---- 确认收到薪资流水 ----
function handleConfirmSalaryProof() {
  store.confirmSalaryProof(caseId.value)
  ElMessage.success('已确认收到薪资流水，可进入定薪')
}

// ---- 供应商上传薪资流水 ----
const uploadDialogVisible = ref(false)
const uploadForm = reactive({ fileName: '' })

function handleUploadProof() {
  uploadForm.fileName = `${candidate.value?.name || ''}-薪资流水.pdf`
  uploadDialogVisible.value = true
}

function submitUploadProof() {
  const fileName = String(uploadForm.fileName || '').trim()
  if (!fileName) return ElMessage.warning('请填写附件名称')
  store.uploadSalaryAttachment(caseId.value, fileName)
  uploadDialogVisible.value = false
  ElMessage.success('薪资流水已上传')
}

// ---- 提交方案 ----
const proposalDialogVisible = ref(false)
const proposalForm = reactive({
  proposedSalary: '',
  levelSuggestion: '',
  leaderSuggestedSalary: ''
})

function openSubmitProposalDialog() {
  proposalForm.proposedSalary = salaryCase.value?.proposedSalary || salaryCase.value?.requestedSalary || app.value?.expectedSalary || ''
  proposalForm.levelSuggestion = salaryCase.value?.levelSuggestion || demand.value?.positionLevel || ''
  proposalForm.leaderSuggestedSalary = salaryCase.value?.leaderSuggestedSalary || ''
  proposalDialogVisible.value = true
}

function submitProposal() {
  const proposedSalary = String(proposalForm.proposedSalary || '').trim()
  if (!proposedSalary) return ElMessage.warning('请填写HR建议薪资')
  store.submitSalaryProposal(caseId.value, proposedSalary, proposalForm.levelSuggestion, proposalForm.leaderSuggestedSalary)
  proposalDialogVisible.value = false
  ElMessage.success('已提交给领导确认')
}

// ---- 确认最终薪资 ----
const confirmDialogVisible = ref(false)
const confirmForm = reactive({ finalSalary: '' })

function openConfirmSalaryDialog() {
  confirmForm.finalSalary = salaryCase.value?.finalSalary || salaryCase.value?.proposedSalary || salaryCase.value?.requestedSalary || ''
  confirmDialogVisible.value = true
}

function submitConfirm() {
  const finalSalary = String(confirmForm.finalSalary || '').trim()
  if (!finalSalary) return ElMessage.warning('请填写最终薪资')
  store.confirmSalaryCase(caseId.value, finalSalary)
  confirmDialogVisible.value = false
  ElMessage.success('最终薪资已确认')
}

// ---- 同步供应商 ----
function handleSyncToVendor() {
  store.syncSalaryCase(caseId.value)
  ElMessage.success('已同步给供应商谈薪')
}

// ---- 谈薪反馈 ----
function handleMarkNegotiation(success) {
  store.markVendorNegotiationResult(caseId.value, success)
  ElMessage.success(success ? '已标记谈薪成功' : '已退回重议')
}
</script>

<style scoped>
/* ===== Sticky Header Bar ===== */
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

.nav-anchors {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}

.action-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.title {
  font-size: 16px;
  font-weight: 800;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.meta {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.scope-tip {
  margin-top: 8px;
  font-size: 12px;
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 999px;
  display: inline-flex;
  padding: 4px 10px;
}

.right {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
}

/* ===== Stage Progress ===== */
.stage-progress-card {
  margin-bottom: 12px;
}

.stage-progress {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 8px 16px;
  position: relative;
}

.stage-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  flex: 1;
  position: relative;
  z-index: 1;
}

.stage-dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  background: #e5e7eb;
  color: #9ca3af;
  transition: all 0.3s;
}

.stage-step--active .stage-dot {
  background: var(--brand-primary, #7b52fe);
  color: #fff;
}

.stage-step--completed .stage-dot {
  background: #22c55e;
  color: #fff;
}

.stage-step--failed .stage-dot {
  background: #ef4444;
  color: #fff;
}

.stage-label {
  font-size: 11px;
  color: #9ca3af;
  font-weight: 600;
  white-space: nowrap;
}

.stage-step--active .stage-label {
  color: var(--brand-primary, #7b52fe);
  font-weight: 700;
}

.stage-step--completed .stage-label {
  color: #22c55e;
}

.stage-step--failed .stage-label {
  color: #ef4444;
}

.stage-line {
  position: absolute;
  top: 14px;
  left: calc(50% + 18px);
  width: calc(100% - 36px);
  height: 2px;
  background: #e5e7eb;
  z-index: -1;
}

.stage-line--done {
  background: #22c55e;
}

/* ===== Risk List ===== */
.risk-list {
  margin: 8px 0 0;
  padding-left: 18px;
  line-height: 1.8;
}

/* ===== Card Title ===== */
.card-title {
  font-size: 14px;
  font-weight: 700;
  color: #1f2340;
}

.detail-card {
  height: 100%;
}

.card-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

/* ===== KV Grid ===== */
.kv-grid {
  display: grid;
  grid-template-columns: 80px 1fr;
  gap: 10px 12px;
  font-size: 13px;
  color: #64748b;
}

.kv-grid div:nth-child(odd) {
  color: #334155;
  font-weight: 700;
}

/* ===== Interview List ===== */
.interview-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.interview-item {
  padding: 10px 12px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
}

.interview-item__header {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.interview-item__round {
  font-weight: 700;
  color: #1f2937;
  font-size: 13px;
}

.interview-item__score {
  font-size: 12px;
  color: #64748b;
}

.interview-item__interviewer {
  font-size: 12px;
  color: #94a3b8;
  margin-left: auto;
}

.interview-item__summary {
  margin-top: 6px;
  font-size: 13px;
  color: #334155;
  line-height: 1.5;
}

.interview-item__risks {
  margin-top: 6px;
  font-size: 12px;
  color: #b45309;
  display: flex;
  align-items: flex-start;
  gap: 4px;
}

/* ===== Info Block ===== */
.info-block {
  padding: 8px 0;
}

.info-label {
  font-size: 12px;
  color: #64748b;
  font-weight: 600;
  margin-bottom: 4px;
}

.info-value {
  font-size: 14px;
  color: #1f2937;
}

.text-muted {
  color: #94a3b8;
  font-size: 13px;
}

.text-success {
  color: #15803d;
}

/* ===== Attachment List ===== */
.attachment-list {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.attachment-item {
  font-size: 13px;
  color: #334155;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: var(--el-fill-color-light);
  border-radius: 6px;
}

.proof-upload-hint {
  margin-top: 12px;
}

/* ===== Salary Compare Cards ===== */
.salary-compare {
  margin-bottom: 4px;
}

.salary-card {
  padding: 14px 16px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  text-align: center;
}

.salary-card--expected {
  background: #fefce8;
  border-color: #fde68a;
}

.salary-card--proposed {
  background: #f0f4ff;
  border-color: #c7d2fe;
}

.salary-card--final {
  background: #f0fdf4;
  border-color: #bbf7d0;
}

.salary-card__label {
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 6px;
}

.salary-card__value {
  font-size: 18px;
  font-weight: 800;
  color: #1f2937;
}

.salary-card__sub {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
}

/* ===== Offer Section ===== */
.offer-link-section {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.offer-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #15803d;
  font-weight: 600;
}

/* ===== Timeline ===== */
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

.timeline-note {
  font-weight: 400;
  color: #64748b;
}

.timeline-meta {
  margin-top: 2px;
  color: #64748b;
  font-size: 12px;
}

.form-readonly {
  font-size: 14px;
  color: #334155;
}

.empty {
  padding: 24px 0;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
}

.waiting-hint {
  margin-top: 12px;
}

@media (max-width: 1200px) {
  .stage-progress {
    flex-wrap: wrap;
    gap: 8px;
  }

  .stage-line {
    display: none;
  }
}

@media (max-width: 960px) {
  .header {
    flex-direction: column;
  }

  .right {
    width: 100%;
    justify-content: flex-start;
  }
}

@media (max-width: 768px) {
  .salary-compare .el-col {
    margin-bottom: 12px;
  }

  .offer-link-section {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
