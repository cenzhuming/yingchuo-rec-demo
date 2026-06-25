<template>
  <div class="app-page">
    <div class="sticky-header-bar">
      <div class="header">
        <div class="left">
          <div class="title">
            应聘详情
            <el-tag v-if="app" :type="stageType(app.stage)" style="margin-left: 8px">{{ app.stage }}</el-tag>
          </div>
        </div>
        <div class="right">
          <el-button v-if="canScreenPass" type="primary" @click="passScreening">安排面试</el-button>
          <el-button v-if="canScreenReject" type="danger" plain @click="rejectAtScreening">淘汰</el-button>
          <el-button v-if="canArrangeCurrentRound" type="primary" @click="openArrangeForCurrentStage">{{ arrangeBtnText }}</el-button>
          <el-button v-if="canTransferCurrent" type="primary" plain @click="openTransferDialog(currentActiveInterview)">转单</el-button>
          <el-button v-if="canCancelCurrent" type="danger" plain @click="cancelInterview(currentActiveInterview)">取消面试</el-button>
          <el-button v-if="canRescheduleCurrent" type="primary" plain @click="openRescheduleDialog(currentActiveInterview)">改期</el-button>
          <el-button v-if="canEvaluateCurrent" type="primary" @click="openFeedbackDialog(currentActiveInterview)">{{ evaluateBtnText }}</el-button>
          <el-button v-if="canReject" type="danger" plain @click="reject">淘汰</el-button>
          <el-button v-if="canAdvanceToFinalRound" type="success" @click="advanceToFinalRound">确认一面通过</el-button>
          <el-button v-if="canConfirmResult" type="success" @click="openConfirmResultDialog">{{ confirmResultBtnText }}</el-button>
          <el-button v-if="canSubmitSalaryCase" type="primary" @click="openSalaryCaseDialog">提交HR定薪</el-button>
          <el-button v-if="salaryCase" type="primary" plain @click="openSalaryBoard">查看定薪单</el-button>
          <el-button v-if="offer" @click="goOffer(offer.id)">查看录用单</el-button>
        </div>
      </div>
    </div>

    <el-card class="app-card">
      <div class="section-title">候选人信息</div>
      <el-descriptions :column="3" border>
        <el-descriptions-item label="应聘ID">{{ app?.id }}</el-descriptions-item>
        <el-descriptions-item label="候选人">
          <el-button link type="primary" @click="goCandidate(app?.candidateId)">{{ candidate?.name }}</el-button>
        </el-descriptions-item>
        <el-descriptions-item label="需求">
          <el-button link type="primary" @click="goDemand(app?.demandId)">{{ demand?.title }}</el-button>
        </el-descriptions-item>
        <el-descriptions-item label="归口负责人">{{ userName(app?.ownerUserId) }}</el-descriptions-item>
        <el-descriptions-item label="期望薪资">{{ app?.expectedSalary || '-' }}</el-descriptions-item>
        <el-descriptions-item label="可入职时间">{{ app?.availableDate || '-' }}</el-descriptions-item>
      </el-descriptions>

      <div class="section-title">筛选与面试</div>
      <el-card class="inner">
        <el-table :data="app?.interviews || []" size="small" style="width: 100%" highlight-current-row @row-click="openInterviewDetail">
          <el-table-column prop="round" label="轮次" width="80" />
          <el-table-column label="面试官" min-width="100">
            <template #default="{ row }">{{ interviewerNames(row) }}</template>
          </el-table-column>
          <el-table-column label="时间" min-width="140">
            <template #default="{ row }">{{ formatDate(row.scheduledAt) }}</template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="interviewStatusType(row.status)">{{ row.status || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="反馈" min-width="140">
            <template #default="{ row }">
              <span v-if="!hasEvaluations(row)" class="text-muted">待填写</span>
              <template v-else>
                <el-tag
                  v-if="evalSummary(row).allSubmitted"
                  type="success"
                  size="small"
                >已提交</el-tag>
                <el-tag
                  v-else-if="evalSummary(row).submittedCount > 0"
                  type="warning"
                  size="small"
                >{{ evalSummary(row).submittedCount }}/{{ evalSummary(row).totalCount }} 已提交</el-tag>
                <span v-else class="text-muted">待填写</span>
              </template>
            </template>
          </el-table-column>
          <el-table-column label="结论/评分" min-width="140">
            <template #default="{ row }">
              <span v-if="!hasEvaluations(row)" class="text-muted">-</span>
              <span v-else>{{ evalSummary(row).resultText || '-' }}</span>
            </template>
          </el-table-column>
        </el-table>

        <div v-if="shouldShowInterviewEmpty" class="empty">{{ interviewEmptyText }}</div>
      </el-card>

      <div class="section-title">录用与定薪协同</div>
      <el-card class="inner">
        <div class="salary-list">
          <div class="salary-row">
            <span class="salary-label">定薪单</span>
            <span class="salary-value">
              <el-button v-if="salaryCase" link type="primary" @click="openSalaryBoard">{{ salaryCase.id }}</el-button>
              <span v-else>-</span>
            </span>
            <span class="salary-label">定薪阶段</span>
            <span class="salary-value">{{ salaryCase?.currentStage || (app?.stage === '通过' ? '待提交HR定薪' : '-') }}</span>
          </div>
          <div class="salary-divider" />
          <div class="salary-row">
            <span class="salary-label">用工形式</span>
            <span class="salary-value">{{ salaryCase?.employmentType || demand?.employmentIntent || '-' }}</span>
            <span class="salary-label">建议薪资</span>
            <span class="salary-value">{{ salaryCase?.requestedSalary || '-' }}</span>
          </div>
          <div class="salary-row">
            <span class="salary-label">职级建议</span>
            <span class="salary-value">{{ salaryCase?.levelSuggestion || demand?.positionLevel || '-' }}</span>
          </div>
          <div class="salary-divider" />
          <div class="salary-row">
            <span class="salary-label">薪资流水状态</span>
            <span class="salary-value">{{ salaryCase?.salaryProofStatus || '-' }}</span>
            <span class="salary-label">供应商同步</span>
            <span class="salary-value">{{ salaryCase?.syncStatus || '-' }}</span>
          </div>
          <div class="salary-divider" />
          <div class="salary-row">
            <span class="salary-label">领导评价</span>
            <span class="salary-value salary-value--wide">{{ app?.leaderEvaluation || '-' }}</span>
          </div>
          <div class="salary-row">
            <span class="salary-label">分配到组</span>
            <span class="salary-value">{{ app?.assignedGroup || '-' }}</span>
          </div>
          <div class="salary-divider" />
          <div class="salary-row">
            <span class="salary-label">说明</span>
            <span class="salary-value salary-value--wide">{{ salaryCase?.note || '终面通过后，由用人部门领导一次性确认：综合评价、分配到组、建议薪资、建议职级、用工形式，并自动提交 HR 进入定薪流程。' }}</span>
          </div>
        </div>
      </el-card>

      <div class="section-title">流程轨迹</div>
      <div class="timeline">
        <div v-for="(item, idx) in timelineRows" :key="item.id" class="timeline-item">
          <div class="timeline-dot">{{ timelineRows.length - idx }}</div>
          <div class="timeline-body">
            <div class="timeline-title">{{ item.action }}<span v-if="item.note" class="timeline-note"> — {{ item.note }}</span></div>
            <div class="timeline-meta">{{ formatDate(item.at) }} · {{ userName(item.byUserId) }}</div>
          </div>
        </div>
      </div>
    </el-card>

      <el-dialog v-model="arrangeDialogVisible" title="安排面试" width="560px" :close-on-click-modal="false">
        <el-form label-width="90px">
          <el-form-item label="轮次">
            <el-input :model-value="arrangeTarget?.round || '-'" disabled />
          </el-form-item>
          <el-form-item label="面试时间" required>
            <el-date-picker
              v-model="arrangeForm.scheduledAt"
              type="datetime"
              value-format="YYYY-MM-DDTHH:mm:ss"
              format="YYYY-MM-DD HH:mm"
              placeholder="请选择"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="时长(分钟)" required>
            <el-input-number v-model="arrangeForm.durationMinutes" :min="15" :max="240" />
          </el-form-item>
          <el-form-item label="方式" required>
            <el-select v-model="arrangeForm.mode" style="width: 100%">
              <el-option label="现场" value="现场" />
              <el-option label="视频" value="视频" />
              <el-option label="电话" value="电话" />
            </el-select>
          </el-form-item>
          <el-form-item label="地点/链接">
            <el-input v-model="arrangeForm.location" placeholder="可选" clearable />
          </el-form-item>
          <el-form-item label="面试官" required>
            <el-select v-model="arrangeForm.interviewerUserIds" multiple filterable placeholder="请选择" style="width: 100%">
              <el-option v-for="u in interviewerOptions" :key="u.id" :label="u.label" :value="u.id" />
            </el-select>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="arrangeDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitArrange">确认安排</el-button>
        </template>
      </el-dialog>

      <el-dialog v-model="transferDialogVisible" title="转单" width="520px" :close-on-click-modal="false">
        <el-form label-width="90px">
          <el-form-item label="轮次">
            <el-input :model-value="transferTarget?.round || '-'" disabled />
          </el-form-item>
          <el-form-item v-if="transferCurrentInterviewerIds.length > 1" label="当前面试官" required>
            <el-select v-model="transferForm.fromInterviewerUserId" filterable placeholder="请选择要替换的面试官" style="width: 100%">
              <el-option v-for="id in transferCurrentInterviewerIds" :key="id" :label="userName(id)" :value="id" />
            </el-select>
          </el-form-item>
          <el-form-item label="新面试官" required>
            <el-select v-model="transferForm.toInterviewerUserId" filterable placeholder="请选择" style="width: 100%">
              <el-option v-for="u in interviewerOptions" :key="u.id" :label="u.label" :value="u.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="原因">
            <el-input v-model="transferForm.reason" placeholder="可选" clearable />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="transferDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitTransfer">确认转单</el-button>
        </template>
      </el-dialog>

      <el-dialog v-model="rescheduleDialogVisible" title="改期" width="520px" :close-on-click-modal="false">
        <el-form label-width="90px">
          <el-form-item label="轮次">
            <el-input :model-value="rescheduleTarget?.round || '-'" disabled />
          </el-form-item>
          <el-form-item label="新时间" required>
            <el-date-picker
              v-model="rescheduleForm.scheduledAt"
              type="datetime"
              value-format="YYYY-MM-DDTHH:mm:ss"
              format="YYYY-MM-DD HH:mm"
              placeholder="请选择"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="原因">
            <el-input v-model="rescheduleForm.reason" placeholder="可选" clearable />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="rescheduleDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitReschedule">确认改期</el-button>
        </template>
      </el-dialog>

      <el-dialog v-model="salaryDialogVisible" title="提交 HR 定薪" width="520px" :close-on-click-modal="false">
        <el-form label-width="100px">
          <el-form-item label="用工形式" required>
            <el-select v-model="salaryForm.employmentType" style="width: 100%">
              <el-option label="正编" value="正编" />
              <el-option label="外包" value="外包" />
            </el-select>
          </el-form-item>
          <el-form-item label="建议薪资" required>
            <el-input v-model="salaryForm.requestedSalary" placeholder="如：12k-13k / 税前14k" clearable />
          </el-form-item>
          <el-form-item label="建议职级" required>
            <el-input v-model="salaryForm.levelSuggestion" placeholder="如：工程师 / P5" clearable />
          </el-form-item>
          <el-form-item v-if="salaryForm.employmentType === '外包'" label="外包单位" required>
            <el-select v-model="salaryForm.vendorId" filterable placeholder="请选择" style="width: 100%">
              <el-option v-for="vendor in store.vendors" :key="vendor.id" :label="vendor.name" :value="vendor.id" />
            </el-select>
          </el-form-item>
          <el-alert
            title='提交后将生成定薪单；如为外包路径，系统会同时生成"上传薪资流水"供应商任务。'
            type="info"
            :closable="false"
            show-icon
          />
        </el-form>
        <template #footer>
          <el-button @click="salaryDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitSalaryCase">确认提交</el-button>
        </template>
      </el-dialog>

      <el-dialog v-model="confirmResultDialogVisible" title="用人部门领导确认面试结果" width="640px" :close-on-click-modal="false">
        <div class="decision-panel">
          <div class="decision-section">
            <div class="decision-candidate">
              <div class="decision-candidate__name">{{ candidate?.name || '-' }}</div>
              <div class="decision-candidate__meta">
                <el-tag size="small">{{ candidate?.educationLevel || '-' }}</el-tag>
                <el-tag size="small" type="info">{{ candidate?.sourceChannel || '-' }}</el-tag>
                <span v-if="candidate?.mobile">{{ candidate.mobile }}</span>
                <span v-if="candidate?.email">{{ candidate.email }}</span>
              </div>
              <div v-if="candidate?.tags?.length" class="decision-candidate__tags">
                <el-tag v-for="tag in candidate.tags" :key="tag" size="small" type="info" effect="plain">{{ tag }}</el-tag>
              </div>
            </div>
          </div>
          <div class="decision-section">
            <div class="decision-section__title">面试评价记录</div>
            <div v-if="decisionEvaluations.length" class="decision-evaluations">
              <div v-for="(ev, idx) in decisionEvaluations" :key="idx" class="decision-eval-card">
                <div class="decision-eval-card__header">
                  <el-tag :type="ev.result === '通过' ? 'success' : ev.result === '不通过' ? 'danger' : 'info'" size="small">{{ ev.round }} · {{ ev.result }}</el-tag>
                  <span class="decision-eval-card__score">评分 {{ ev.score }} 分</span>
                  <span class="decision-eval-card__interviewer">{{ ev.interviewerName }}</span>
                </div>
                <div class="decision-eval-card__summary">{{ ev.summary || '暂无评价摘要' }}</div>
                <div v-if="ev.risks" class="decision-eval-card__risks">
                  <span class="decision-eval-card__risk-icon">⚠</span>
                  <span>{{ ev.risks }}</span>
                </div>
              </div>
            </div>
            <div v-else class="decision-eval-empty">暂无面试评价记录</div>
          </div>
        </div>
        <el-form label-width="100px">
          <el-form-item label="面试结论" required>
            <el-select v-model="confirmResultForm.conclusion" style="width: 100%">
              <el-option label="通过" value="通过" />
              <el-option label="保留" value="保留" />
              <el-option label="淘汰" value="淘汰" />
            </el-select>
          </el-form-item>
          <el-form-item label="综合评价" required>
            <el-input v-model="confirmResultForm.evaluation" type="textarea" :rows="3" placeholder="综合各轮面试官反馈，形成部门评价结论" />
          </el-form-item>
          <el-form-item v-if="isConfirmForFinalRound" label="分配到组" required>
            <el-select v-model="confirmResultForm.assignedGroup" filterable placeholder="明确候选人拟分配的具体团队/小组" style="width: 100%">
              <el-option v-for="unit in orgUnitOptions" :key="unit" :label="unit" :value="unit" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="isConfirmForFinalRound" label="用工形式" required>
            <el-select v-model="confirmResultForm.employmentType" style="width: 100%">
              <el-option label="外包（默认）" value="外包" />
              <el-option label="正编" value="正编" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="isConfirmForFinalRound" label="建议薪资" required>
            <el-input v-model="confirmResultForm.requestedSalary" placeholder="如：12k-13k / 税前14k" clearable />
          </el-form-item>
          <el-form-item v-if="isConfirmForFinalRound" label="建议职级" required>
            <el-input v-model="confirmResultForm.levelSuggestion" placeholder="如：工程师 / P5" clearable />
          </el-form-item>
          <el-form-item v-if="isConfirmForFinalRound && confirmResultForm.employmentType === '外包'" label="外包单位" required>
            <el-select v-model="confirmResultForm.vendorId" filterable placeholder="请选择外包单位" style="width: 100%">
              <el-option v-for="vendor in store.vendors" :key="vendor.id" :label="vendor.name" :value="vendor.id" />
            </el-select>
          </el-form-item>
          <el-alert
            v-if="isConfirmForFinalRound"
            title="确认通过后，系统将同时标记面试通过并自动生成定薪单；如为外包路径，会同步通知外包单位收集薪资流水。"
            type="info"
            :closable="false"
            show-icon
          />
          <el-alert
            v-else
            title="本轮结论将推进候选人进入下一阶段或结束应聘流程。"
            type="info"
            :closable="false"
            show-icon
          />
        </el-form>
        <template #footer>
          <el-button @click="confirmResultDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitConfirmResult">确认提交</el-button>
        </template>
      </el-dialog>

      <el-dialog v-model="feedbackDialogVisible" title="录入面试评价" width="520px">
        <el-form label-width="90px">
          <el-form-item label="面试结论">
            <el-select v-model="feedbackForm.result" style="width: 100%">
              <el-option label="通过" value="通过" />
              <el-option label="保留" value="保留" />
              <el-option label="不通过" value="不通过" />
            </el-select>
          </el-form-item>
          <el-form-item label="综合评分">
            <el-input-number v-model="feedbackForm.score" :min="1" :max="100" style="width: 100%" />
          </el-form-item>
          <el-form-item label="评价摘要">
            <el-input v-model="feedbackForm.summary" type="textarea" :rows="4" placeholder="请录入结构化评价结论" />
          </el-form-item>
          <el-form-item label="风险提示">
            <el-input v-model="feedbackForm.risks" placeholder="如稳定性、沟通表达、到岗时间等" />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="feedbackDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitFeedback">提交评价</el-button>
        </template>
      </el-dialog>

      <!-- 面试详情 -->
      <el-dialog v-model="interviewDetailVisible" title="面试详情" width="560px">
        <template v-if="interviewDetailRow">
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="轮次">{{ interviewDetailRow.round }}</el-descriptions-item>
            <el-descriptions-item label="面试状态">
              <el-tag :type="interviewStatusType(interviewDetailRow.status)" size="small">{{ interviewDetailRow.status }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="面试官" :span="2">{{ interviewerNames(interviewDetailRow) }}</el-descriptions-item>
            <el-descriptions-item label="面试时间" :span="2">{{ formatDate(interviewDetailRow.scheduledAt) || '待定' }}</el-descriptions-item>
            <el-descriptions-item v-if="interviewDetailRow.mode" label="方式">{{ interviewDetailRow.mode }}</el-descriptions-item>
            <el-descriptions-item v-if="interviewDetailRow.location" label="地点">{{ interviewDetailRow.location }}</el-descriptions-item>
            <el-descriptions-item v-if="interviewDetailRow.durationMinutes" label="时长" :span="interviewDetailRow.mode ? 0 : 1">{{ interviewDetailRow.durationMinutes }}分钟</el-descriptions-item>
          </el-descriptions>

          <div v-if="hasEvaluations(interviewDetailRow) || interviewDetailRow.feedbackStatus === '已提交'" style="margin-top: 16px">
            <div class="section-title" style="font-size:14px;margin-bottom:8px">面试评价</div>
            <div v-if="interviewDetailEvalList.length" style="display:flex;flex-direction:column;gap:8px">
              <el-card v-for="(ev, idx) in interviewDetailEvalList" :key="idx" shadow="never" size="small">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
                  <span style="font-weight:600">{{ userName(ev.userId) }}</span>
                  <span>
                    <el-tag :type="ev.result === '通过' ? 'success' : ev.result === '保留' ? 'warning' : 'danger'" size="small">{{ ev.result }}</el-tag>
                    <span class="score-badge" style="margin-left:6px">{{ ev.score }}分</span>
                  </span>
                </div>
                <div style="font-size:13px;color:#606266;line-height:1.6">{{ ev.summary || '暂无评价摘要' }}</div>
                <div v-if="ev.risks" style="font-size:12px;color:#e6a23c;margin-top:4px">⚠ {{ ev.risks }}</div>
                <div style="font-size:12px;color:#909399;margin-top:4px">{{ formatDate(ev.submittedAt) }}</div>
              </el-card>
            </div>
            <el-descriptions v-else :column="2" border size="small">
              <el-descriptions-item label="结论">
                <el-tag :type="interviewDetailRow.result === '通过' ? 'success' : interviewDetailRow.result === '保留' ? 'warning' : 'danger'" size="small">{{ interviewDetailRow.result }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="综合评分">
                <span class="score-badge">{{ interviewDetailRow.score }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="评价摘要" :span="2">{{ interviewDetailRow.summary }}</el-descriptions-item>
              <el-descriptions-item v-if="interviewDetailRow.risks" label="风险点" :span="2">{{ interviewDetailRow.risks }}</el-descriptions-item>
              <el-descriptions-item label="提交时间" :span="2">{{ formatDate(interviewDetailRow.submittedAt) }}</el-descriptions-item>
            </el-descriptions>
          </div>

          <div v-if="(interviewDetailRow.timeline || []).length" style="margin-top: 16px">
            <div class="section-title" style="font-size:14px;margin-bottom:8px">操作记录</div>
            <el-timeline>
              <el-timeline-item
                v-for="tl in interviewDetailRow.timeline"
                :key="tl.id"
                :timestamp="formatDate(tl.at)"
                placement="top"
                size="small"
              >
                {{ tl.action }} — {{ tl.note || '' }}
                <span style="color:#909399;font-size:12px">（{{ userName(tl.byUserId) }}）</span>
              </el-timeline-item>
            </el-timeline>
          </div>
        </template>
        <template #footer>
          <el-button @click="interviewDetailVisible = false">关闭</el-button>
        </template>
      </el-dialog>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useDemoStore } from '../../stores/demo'

const props = defineProps({
  id: { type: String, required: true }
})

const router = useRouter()
const store = useDemoStore()

const currentUserRoles = computed(() => store.currentUserRoles)
const canOperateApplication = computed(() => currentUserRoles.value.includes('Admin') || ['HR', 'Manager', 'HiringLead'].some((role) => currentUserRoles.value.includes(role)))
const canAccessSalaryBoard = computed(() => currentUserRoles.value.includes('Admin') || ['HR', 'HiringLead', 'Vendor'].some((role) => currentUserRoles.value.includes(role)))

const app = computed(() => {
  // 显式依赖 dataMutationKey，确保 store 内 deep mutation 能被 Vue reactivity 追踪
  void store.dataMutationKey
  return store.scopedApplicationById(props.id)
})
const candidate = computed(() => (app.value ? store.scopedCandidateById(app.value.candidateId) : null))
const demand = computed(() => (app.value ? store.scopedDemandById(app.value.demandId) : null))
const salaryCase = computed(() => store.salaryCases.find((item) => item.applicationId === props.id) || null)
const offer = computed(() => store.scopedOffers.find((o) => o.applicationId === props.id && o.status !== '关闭') || null)

const isTerminal = computed(() => ['通过', '淘汰'].includes(app.value?.stage))

const canScreenPass = computed(() => canOperateApplication.value && ['初筛', '待需求负责人处理'].includes(app.value?.stage))
const canScreenReject = computed(() => canOperateApplication.value && ['初筛', '待需求负责人处理'].includes(app.value?.stage))
const canPass = computed(() => canOperateApplication.value && app.value?.stage === '终面')
const hasFinalRoundCompleted = computed(() => {
  const interviews = app.value?.interviews || []
  return interviews.some(iv => iv.round === '终面' && iv.status === '已完成')
})
const canAdvanceToFinalRound = computed(() => {
  if (!canOperateApplication.value || !app.value) return false
  if (app.value.stage !== '一面') return false
  const iv = currentActiveInterview.value
  if (!iv) return false
  const evals = Array.isArray(iv.evaluations) ? iv.evaluations : []
  const anySubmitted = evals.some((e) => e.status === '已提交')
  return anySubmitted && iv.feedbackStatus !== '待填写' && iv.feedbackStatus !== '未开始'
})
const canConfirmResult = computed(() => {
  if (!canOperateApplication.value || !app.value) return false
  return app.value.stage === '终面' && hasFinalRoundCompleted.value
})
const isConfirmForFinalRound = computed(() => app.value?.stage === '终面')
const confirmResultBtnText = '确认面试结果'
const canReject = computed(() => canOperateApplication.value && app.value && !isTerminal.value && !['初筛', '待需求负责人处理'].includes(app.value.stage))
const canSubmitSalaryCase = computed(() => canOperateApplication.value && app.value?.stage === '通过' && !salaryCase.value)

const canArrangeCurrentRound = computed(() => {
  if (!canOperateApplication.value || !app.value) return false
  if (app.value.stage === '待安排面试') return true
  if (app.value.stage === '一面') {
    // 已安排过一面（存在非待安排状态的记录）→ 不显示
    const firsts = (app.value.interviews || []).filter(iv => iv.round === '一面' && iv.status !== '已取消')
    if (firsts.length === 0) return true
    return firsts.every(iv => iv.status === '待安排')
  }
  if (app.value.stage === '终面') {
    const finals = (app.value.interviews || []).filter(iv => iv.round === '终面' && iv.status !== '已取消')
    if (finals.length === 0) return true
    return finals.every(iv => iv.status === '待安排')
  }
  return false
})
const arrangeBtnText = computed(() => {
  const stage = app.value?.stage
  const map = { '待安排面试': '安排一面', '一面': '安排一面', '终面': '安排终面' }
  return map[stage] || '安排面试'
})
const evaluateBtnText = computed(() => {
  const iv = currentActiveInterview.value
  const round = iv?.round
  return round === '一面' ? '录入一面评价' : round === '终面' ? '录入终面评价' : '录入评价'
})

// 当前活跃的面试轮次（唯一可操作的那条记录）
const currentActiveInterview = computed(() => {
  const stage = app.value?.stage
  if (!stage || !['一面', '终面'].includes(stage)) return null
  return (app.value?.interviews || []).find(iv => iv.round === stage && iv.status !== '已取消') || null
})

// 录入评价：待开始的面试点进来直接面完+填评价；已完成待填写的补录评价
// 多面试官：每人独立评价，已提交的不再显示按钮
const canEvaluateCurrent = computed(() => {
  const iv = currentActiveInterview.value
  if (!iv) return false
  // 权限判断
  const hasPermission = canOperateApplication.value || isMyInterview(iv)
  if (!hasPermission) return false
  // 面试需处于可评价状态
  if (!['待开始', '已完成'].includes(iv.status)) return false
  // 多面试官：检查当前用户是否已提交评价
  const evals = Array.isArray(iv.evaluations) ? iv.evaluations : []
  const myEval = evals.find((e) => e.userId === store.currentUserId)
  if (myEval && myEval.status === '已提交') return false
  return true
})

const canRescheduleCurrent = computed(() => {
  const iv = currentActiveInterview.value
  if (!iv || iv.status !== '待开始') return false
  return canOperateApplication.value || isMyInterview(iv)
})

const canTransferCurrent = computed(() => {
  const iv = currentActiveInterview.value
  if (!iv) return false
  if (!['待安排', '待开始'].includes(iv.status)) return false
  if (canOperateApplication.value) return true
  return isMyInterview(iv)
})

const canCancelCurrent = computed(() => {
  const iv = currentActiveInterview.value
  if (!iv) return false
  if (['已完成', '已取消'].includes(iv.status)) return false
  return canOperateApplication.value
})

const shouldShowInterviewEmpty = computed(() => !(app.value?.interviews || []).length)
const interviewEmptyText = computed(() => {
  if (!app.value) return '暂无数据'
  if (app.value.stage === '待需求负责人处理') return '需求负责人确认后，可直接安排一面面试官与时间。'
  if (app.value.stage === '初筛') return '当前暂无面试记录，需先完成需求负责人确认。'
  if (app.value.stage === '待安排面试') return '初筛已通过，请安排一面。'
  if (['一面', '终面'].includes(app.value.stage)) return '当前轮次待安排面试，请先点击"安排本轮"。'
  return '当前暂无面试记录。'
})

// 流程轨迹：合并 stageHistory + 各面试轮次 timeline
const timelineRows = computed(() => {
  const items = []
  const stageLabel = {
    '入库': '人选入库',
    '初筛': '进入初筛',
    '待需求负责人处理': '待需求负责人确认',
    '待安排面试': '初筛通过，待安排面试',
    '一面': '进入一面',
    '终面': '进入终面',
    '通过': '面试通过',
    '淘汰': '已淘汰',
    '初筛通过': '初筛确认通过',
    '保留': '标记为保留'
  }

  // 阶段变更历史
  for (const entry of (app.value?.stageHistory || [])) {
    items.push({
      id: `stage-${entry.at}-${entry.stage}`,
      at: entry.at,
      action: stageLabel[entry.stage] || `阶段变更：${entry.stage}`,
      note: '',
      byUserId: entry.by
    })
  }

  // 各面试轮次的操作时间线
  for (const interview of (app.value?.interviews || [])) {
    for (const tl of (interview.timeline || [])) {
      items.push({
        id: tl.id || `iv-${interview.round}-${tl.at}`,
        at: tl.at,
        action: `${interview.round} - ${tl.action}`,
        note: tl.note || '',
        byUserId: tl.byUserId || tl.by
      })
    }
  }

  // 定薪单事件
  if (salaryCase.value) {
    items.push({
      id: `salary-created-${salaryCase.value.id}`,
      at: salaryCase.value.createdAt,
      action: '创建定薪单',
      note: `用工形式：${salaryCase.value.employmentType || '-'}`,
      byUserId: salaryCase.value.createdByUserId || ''
    })
  }

  // 录用单事件
  if (offer.value) {
    items.push({
      id: `offer-${offer.value.id}`,
      at: offer.value.createdAt || offer.value.updatedAt,
      action: '生成录用单',
      note: offer.value.acceptanceStatus ? `状态：${offer.value.acceptanceStatus}` : '',
      byUserId: offer.value.ownerUserId || ''
    })
  }

  // 按时间倒序
  items.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
  return items
})

function normalizeUserRoles(user) {
  if (!user) return []
  if (Array.isArray(user.roles) && user.roles.length) return user.roles
  if (user.role) return [String(user.role)]
  return []
}

const interviewerOptions = computed(() => {
  const orgUnit = demand.value?.orgUnit || ''
  const interviewers = store.users
    .filter((u) => {
      const roles = normalizeUserRoles(u)
      return roles.includes('Interviewer') || roles.includes('HiringLead') || roles.includes('Manager')
    })
    .map((u) => ({
      id: u.id,
      name: u.name,
      label: `${u.name}（${store.userDisplayRoleById(u.id)}）`,
      orgUnits: Array.isArray(u.orgUnits) ? u.orgUnits : [],
      orgName: String(u.orgName || '')
    }))

  // 如果有有效 orgUnit（非空且非兜底值 '-'），先按组织匹配；匹配不到则退回全部面试官
  if (orgUnit && orgUnit !== '-') {
    const matched = interviewers.filter((u) =>
      u.orgUnits.includes(orgUnit) || u.orgName.includes(orgUnit)
    )
    if (matched.length) return matched.map(({ id, label }) => ({ id, label }))
  }

  // 无 orgUnit 或匹配不到时，展示全部面试官
  return interviewers.map(({ id, label }) => ({ id, label }))
})

const arrangeDialogVisible = ref(false)
const arrangeTarget = ref(null)
const arrangeForm = reactive({
  scheduledAt: '',
  durationMinutes: 60,
  mode: '现场',
  location: '',
  interviewerUserIds: []
})

const transferDialogVisible = ref(false)
const transferTarget = ref(null)
const transferForm = reactive({
  fromInterviewerUserId: '',
  toInterviewerUserId: '',
  reason: ''
})

const transferCurrentInterviewerIds = computed(() => {
  const row = transferTarget.value
  if (!row) return []
  return Array.isArray(row.interviewerUserIds) && row.interviewerUserIds.length ? row.interviewerUserIds : (row.interviewerUserId ? [row.interviewerUserId] : [])
})

const rescheduleDialogVisible = ref(false)
const rescheduleTarget = ref(null)
const rescheduleForm = reactive({
  scheduledAt: '',
  reason: ''
})

const salaryDialogVisible = ref(false)
const salaryForm = reactive({
  employmentType: '正编',
  requestedSalary: '',
  levelSuggestion: '',
  vendorId: ''
})

const confirmResultDialogVisible = ref(false)
const confirmResultForm = reactive({
  conclusion: '通过',
  evaluation: '',
  assignedGroup: '',
  employmentType: '外包',
  requestedSalary: '',
  levelSuggestion: '',
  vendorId: ''
})

const orgUnitOptions = computed(() => store.orgUnits || [])

function stageType(stage) {
  if (stage === '通过') return 'success'
  if (stage === '淘汰') return 'danger'
  if (['待安排面试', '一面', '终面'].includes(stage)) return 'warning'
  return 'info'
}

function userName(userId) {
  return store.users.find((u) => u.id === userId)?.name || userId || '-'
}

function interviewerNames(row) {
  if (!row) return '-'
  const ids = Array.isArray(row.interviewerUserIds) && row.interviewerUserIds.length ? row.interviewerUserIds : (row.interviewerUserId ? [row.interviewerUserId] : [])
  if (!ids.length) return '-'
  return ids.map((id) => store.users.find((u) => u.id === id)?.name || id).join('、')
}

function hasEvaluations(row) {
  if (!row) return false
  const evals = Array.isArray(row.evaluations) ? row.evaluations : []
  return evals.length > 0
}

function evalSummary(row) {
  const evals = Array.isArray(row.evaluations) ? row.evaluations : []
  if (!evals.length) {
    // fallback for old data
    if (row.feedbackStatus === '已提交') {
      return { totalCount: 1, submittedCount: 1, allSubmitted: true, resultText: `${row.result || '-'} / ${row.score != null ? row.score : '-'}分` }
    }
    return { totalCount: 0, submittedCount: 0, allSubmitted: false, resultText: '-' }
  }
  const total = evals.length
  const submitted = evals.filter((e) => e.status === '已提交')
  const submittedCount = submitted.length
  const resultParts = submitted.map((e) => {
    const name = store.users.find((u) => u.id === e.userId)?.name?.slice(0, 2) || e.userId
    return `${name}:${e.result}/${e.score}`
  })
  return {
    totalCount: total,
    submittedCount,
    allSubmitted: submittedCount >= total,
    resultText: resultParts.length ? resultParts.join(' ') : '-'
  }
}

function formatDate(iso) {
  if (!iso) return '-'
  return String(iso).slice(0, 19).replace('T', ' ')
}

function interviewStatusType(status) {
  if (status === '已完成') return 'success'
  if (status === '已取消') return 'info'
  if (status === '待安排') return 'warning'
  if (status === '待开始') return 'warning'
  return 'info'
}

function openArrangeForCurrentStage() {
  if (!app.value) return
  const round = app.value.stage === '待安排面试' ? '一面' : app.value.stage
  if (!['一面', '终面'].includes(round)) return
  const interview = store.ensureInterviewForStage(app.value.id, round)
  if (!interview) return
  openArrangeDialog(interview)
}

function isMyInterview(row) {
  if (!row) return false
  const ids = Array.isArray(row.interviewerUserIds) && row.interviewerUserIds.length ? row.interviewerUserIds : (row.interviewerUserId ? [row.interviewerUserId] : [])
  return ids.includes(store.currentUserId)
}

const decisionEvaluations = computed(() => {
  const interviews = app.value?.interviews || []
  const rows = []
  interviews
    .filter((iv) => iv.status === '已完成')
    .forEach((iv) => {
      const evals = Array.isArray(iv.evaluations) ? iv.evaluations : []
      if (evals.length) {
        evals.forEach((e) => {
          if (e.status === '已提交') {
            rows.push({
              round: iv.round,
              result: e.result || '-',
              score: e.score || 0,
              summary: e.summary || '',
              risks: e.risks || '',
              interviewerName: userName(e.userId)
            })
          }
        })
      } else if (iv.feedbackStatus === '已提交') {
        // fallback: old data without evaluations
        rows.push({
          round: iv.round,
          result: iv.result || '-',
          score: iv.score || 0,
          summary: iv.summary || '',
          risks: iv.risks || '',
          interviewerName: interviewerNames(iv)
        })
      }
    })
  return rows.reverse()
})

const feedbackDialogVisible = ref(false)
const currentFeedbackRow = ref(null)
const feedbackForm = reactive({
  result: '通过',
  score: 80,
  summary: '',
  risks: ''
})

const interviewDetailVisible = ref(false)
const interviewDetailRow = ref(null)

const interviewDetailEvalList = computed(() => {
  const row = interviewDetailRow.value
  if (!row) return []
  const evals = Array.isArray(row.evaluations) ? row.evaluations : []
  return evals.filter((e) => e.status === '已提交')
})

function openInterviewDetail(row) {
  if (!row) return
  interviewDetailRow.value = row
  interviewDetailVisible.value = true
}

function openFeedbackDialog(row) {
  currentFeedbackRow.value = row
  // Load current user's evaluation if exists, otherwise defaults
  const evals = Array.isArray(row?.evaluations) ? row.evaluations : []
  const myEval = evals.find((e) => e.userId === store.currentUserId)
  feedbackForm.result = myEval?.result || '通过'
  feedbackForm.score = myEval?.score != null ? myEval.score : 80
  feedbackForm.summary = myEval?.summary || ''
  feedbackForm.risks = myEval?.risks || ''
  feedbackDialogVisible.value = true
}

function submitFeedback() {
  const row = currentFeedbackRow.value
  if (!row) return
  store.submitInterviewFeedback(props.id, row.id, {
    result: feedbackForm.result,
    score: feedbackForm.score,
    summary: feedbackForm.summary,
    risks: feedbackForm.risks
  })
  feedbackDialogVisible.value = false
  ElMessage.success('面试评价已提交')
}

function advanceToFinalRound() {
  const iv = currentActiveInterview.value
  if (!iv) return
  store.applyInterviewDecision(props.id, iv.id, '通过')
  ElMessage.success('已确认一面通过，进入终面安排')
}

function openArrangeDialog(row) {
  arrangeTarget.value = row || null
  arrangeForm.scheduledAt = row?.scheduledAt || ''
  arrangeForm.durationMinutes = Number.isFinite(Number(row?.durationMinutes)) ? Number(row.durationMinutes) : 60
  arrangeForm.mode = row?.mode || '现场'
  arrangeForm.location = row?.location || ''
  arrangeForm.interviewerUserIds = Array.isArray(row?.interviewerUserIds) && row.interviewerUserIds.length ? [...row.interviewerUserIds] : (row?.interviewerUserId ? [row.interviewerUserId] : [])
  arrangeDialogVisible.value = true
}

function openTransferDialog(row) {
  transferTarget.value = row || null
  const ids = Array.isArray(row?.interviewerUserIds) && row.interviewerUserIds.length ? row.interviewerUserIds : (row?.interviewerUserId ? [row.interviewerUserId] : [])
  transferForm.fromInterviewerUserId = ids.length === 1 ? ids[0] : ''
  transferForm.toInterviewerUserId = ''
  transferForm.reason = ''
  transferDialogVisible.value = true
}

function openRescheduleDialog(row) {
  rescheduleTarget.value = row || null
  rescheduleForm.scheduledAt = row?.scheduledAt || ''
  rescheduleForm.reason = ''
  rescheduleDialogVisible.value = true
}

function submitArrange() {
  if (!app.value || !arrangeTarget.value) return
  const interviewerUserIds = (arrangeForm.interviewerUserIds || []).filter(Boolean)
  const scheduledAt = String(arrangeForm.scheduledAt || '').trim()
  const durationMinutes = Number(arrangeForm.durationMinutes || 0)
  if (!scheduledAt) return ElMessage.warning('请选择面试时间')
  if (!interviewerUserIds.length) return ElMessage.warning('请选择面试官')
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return ElMessage.warning('请填写面试时长')

  const updated = store.arrangeInterview(app.value.id, arrangeTarget.value.id, {
    interviewerUserIds,
    scheduledAt,
    durationMinutes,
    mode: arrangeForm.mode,
    location: arrangeForm.location
  })
  if (!updated) return ElMessage.warning('面试官该时间段可能有冲突，请更换时间或面试官')
  arrangeDialogVisible.value = false
  ElMessage.success('已安排面试')
}

function submitTransfer() {
  if (!app.value || !transferTarget.value) return
  const toInterviewerUserId = String(transferForm.toInterviewerUserId || '').trim()
  if (!toInterviewerUserId) return ElMessage.warning('请选择新面试官')
  const fromId = transferCurrentInterviewerIds.value.length > 1 ? String(transferForm.fromInterviewerUserId || '').trim() : transferCurrentInterviewerIds.value[0]
  if (transferCurrentInterviewerIds.value.length > 1 && !fromId) return ElMessage.warning('请选择要替换的面试官')
  const updated = store.transferInterview(app.value.id, transferTarget.value.id, toInterviewerUserId, transferForm.reason, fromId || undefined)
  if (!updated) return ElMessage.warning('新面试官该时间段可能有冲突，请更换人选或先改期')
  transferDialogVisible.value = false
  ElMessage.success('已转单')
}

function submitReschedule() {
  if (!app.value || !rescheduleTarget.value) return
  const scheduledAt = String(rescheduleForm.scheduledAt || '').trim()
  if (!scheduledAt) return ElMessage.warning('请选择新时间')
  const updated = store.rescheduleInterview(app.value.id, rescheduleTarget.value.id, scheduledAt, rescheduleForm.reason)
  if (!updated) return ElMessage.warning('面试官该时间段可能有冲突，请更换时间')
  rescheduleDialogVisible.value = false
  ElMessage.success('已改期')
}

async function cancelInterview(row) {
  if (!app.value || !row) return
  const result = await ElMessageBox.prompt('请输入取消原因', '取消面试', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputPlaceholder: '例如：候选人改期 / 用人方调整',
    inputValue: '取消'
  }).then(
    (res) => res?.value || '',
    () => null
  )
  if (result === null) return
  const updated = store.cancelInterview(app.value.id, row.id, result)
  if (!updated) return
  ElMessage.success('已取消面试')
}

function goCandidate(id) {
  if (!id) return
  if (!store.scopedCandidateById(id)) return
  router.push(`/candidates/${id}`)
}

function goDemand(id) {
  if (!id) return
  if (!store.scopedDemandById(id)) return
  router.push(`/demands/${id}`)
}

function goOffer(id) {
  if (!id) return
  router.push(`/offers/${id}`)
}

function openSalaryBoard() {
  if (!salaryCase.value) return
  if (canAccessSalaryBoard.value) {
    router.push({ path: '/salary-board', query: { q: candidate.value?.name || salaryCase.value.id } })
    return
  }
  ElMessage.info(`当前定薪阶段：${salaryCase.value.currentStage}`)
}

function openSalaryCaseDialog() {
  salaryForm.employmentType = demand.value?.employmentIntent || '正编'
  salaryForm.requestedSalary = app.value?.expectedSalary || ''
  salaryForm.levelSuggestion = demand.value?.positionLevel || ''
  salaryForm.vendorId = candidate.value?.vendorId || store.vendors[0]?.id || ''
  salaryDialogVisible.value = true
}

function openConfirmResultDialog() {
  confirmResultForm.conclusion = '通过'
  confirmResultForm.evaluation = ''
  if (isConfirmForFinalRound.value) {
    confirmResultForm.assignedGroup = demand.value?.orgUnit || ''
    confirmResultForm.employmentType = demand.value?.employmentIntent || '外包'
    confirmResultForm.requestedSalary = app.value?.expectedSalary || ''
    confirmResultForm.levelSuggestion = demand.value?.positionLevel || ''
    confirmResultForm.vendorId = candidate.value?.vendorId || store.vendors[0]?.id || ''
  }
  confirmResultDialogVisible.value = true
}

function submitConfirmResult() {
  const conclusion = String(confirmResultForm.conclusion || '').trim()
  const evaluation = String(confirmResultForm.evaluation || '').trim()

  if (!conclusion) return ElMessage.warning('请选择面试结论')

  const assignedGroup = String(confirmResultForm.assignedGroup || '').trim()
  if (conclusion === '通过') {
    if (!evaluation) return ElMessage.warning('请填写综合评价')
    if (!assignedGroup) return ElMessage.warning('请选择分配到组')

    const employmentType = String(confirmResultForm.employmentType || '').trim()
    const requestedSalary = String(confirmResultForm.requestedSalary || '').trim()
    const levelSuggestion = String(confirmResultForm.levelSuggestion || '').trim()
    const vendorId = employmentType === '外包' ? String(confirmResultForm.vendorId || '').trim() : ''

    if (!employmentType) return ElMessage.warning('请选择用工形式')
    if (!requestedSalary) return ElMessage.warning('请填写建议薪资')
    if (!levelSuggestion) return ElMessage.warning('请填写建议职级')
    if (employmentType === '外包' && !vendorId) return ElMessage.warning('请选择外包单位')

    const result = store.confirmInterviewResult(props.id, {
      evaluation,
      assignedGroup,
      employmentType,
      requestedSalary,
      levelSuggestion,
      vendorId: employmentType === '外包' ? vendorId : null
    })
    if (!result) return ElMessage.warning('操作失败，请检查当前状态')

    confirmResultDialogVisible.value = false
    ElMessage.success(employmentType === '外包' ? '已确认通过并提交 HR 定薪，通知外包单位收集薪资流水' : '已确认通过并提交 HR 定薪')
    if (salaryCase.value || result.salaryCase) {
      openSalaryBoard()
    }
  } else if (conclusion === '保留') {
    const result = store.confirmInterviewResult(props.id, {
      conclusion: '保留',
      evaluation,
      assignedGroup
    })
    if (!result) return ElMessage.warning('操作失败')
    confirmResultDialogVisible.value = false
    ElMessage.success('已标记为保留，候选人暂不推进')
  } else {
    store.rejectApplication(props.id, evaluation || '面试不通过')
    confirmResultDialogVisible.value = false
    ElMessage.success('已淘汰')
  }
}

function submitSalaryCase() {
  const employmentType = String(salaryForm.employmentType || '').trim()
  const requestedSalary = String(salaryForm.requestedSalary || '').trim()
  const levelSuggestion = String(salaryForm.levelSuggestion || '').trim()
  const vendorId = employmentType === '外包' ? String(salaryForm.vendorId || '').trim() : ''

  if (!employmentType) return ElMessage.warning('请选择用工形式')
  if (!requestedSalary) return ElMessage.warning('请填写建议薪资')
  if (!levelSuggestion) return ElMessage.warning('请填写建议职级')
  if (employmentType === '外包' && !vendorId) return ElMessage.warning('请选择外包单位')

  const created = store.createSalaryCaseFromApplication(props.id, {
    employmentType,
    requestedSalary,
    levelSuggestion,
    vendorId: employmentType === '外包' ? vendorId : null
  })
  if (!created) {
    ElMessage.warning('当前候选人暂不能提交定薪')
    return
  }
  salaryDialogVisible.value = false
  ElMessage.success(employmentType === '外包' ? '已提交 HR 定薪，并通知外包单位上传薪资流水' : '已提交 HR 定薪')
  openSalaryBoard()
}

function passScreening() {
  const updated = store.applyScreeningDecision(props.id, true)
  if (!updated) return
  openArrangeForCurrentStage()
}

function rejectAtScreening() {
  store.rejectApplication(props.id, '初筛不通过')
  if (app.value) {
    app.value.screeningStatus = '淘汰'
    app.value.screeningByUserId = store.currentUserId
    app.value.screeningAt = new Date().toISOString()
    app.value.screeningComment = '需求负责人确认暂不推进'
  }
  ElMessage.success('已确认暂不推进')
}

function markPassed() {
  store.markApplicationPassed(props.id)
  ElMessage.success('已标记通过，请继续提交 HR 定薪')
}

async function reject() {
  const ok = await ElMessageBox.confirm('确认淘汰该候选人？', '提示', { type: 'warning' }).then(
    () => true,
    () => false
  )
  if (!ok) return
  store.rejectApplication(props.id, '不匹配')
  ElMessage.success('已淘汰')
}

</script>

<style scoped>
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

.section-title {
  margin-top: 18px;
  margin-bottom: 8px;
  font-weight: 800;
}

.inner {
  border-radius: 12px;
}

.inner-title {
  font-weight: 800;
}

.inner-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.empty {
  padding: 12px 0 0;
  color: #94a3b8;
  font-size: 13px;
}

.inner-divider {
  height: 1px;
  background: var(--el-border-color-lighter);
  margin: 12px 0;
}

.kv {
  display: grid;
  grid-template-columns: 90px 1fr;
  gap: 8px 10px;
  font-size: 12px;
  color: #64748b;
}

.kv div:nth-child(odd) {
  color: #334155;
  font-weight: 700;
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

/* ========== 决策确认面板 ========== */
.decision-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.decision-section__title {
  margin-bottom: 10px;
  color: #1f2937;
  font-weight: 700;
  font-size: 14px;
}

.decision-candidate__name {
  font-size: 18px;
  font-weight: 700;
  color: #1f2937;
}

.decision-candidate__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
  color: #64748b;
  font-size: 13px;
}

.decision-candidate__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.decision-evaluations {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.decision-eval-card {
  padding: 12px 14px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.decision-eval-card__header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.decision-eval-card__score {
  color: #7b8097;
  font-size: 13px;
  font-weight: 600;
}

.decision-eval-card__interviewer {
  color: #94a3b8;
  font-size: 12px;
  margin-left: auto;
}

.decision-eval-card__summary {
  margin-top: 8px;
  color: #334155;
  font-size: 13px;
  line-height: 1.6;
}

.decision-eval-card__risks {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #fef3c7;
  color: #92400e;
  font-size: 12px;
  line-height: 1.5;
}

.decision-eval-card__risk-icon {
  flex-shrink: 0;
}

.decision-eval-empty {
  padding: 20px 0;
  color: #94a3b8;
  font-size: 13px;
  text-align: center;
}

.decision-actions {
  margin-bottom: 10px;
}

.decision-comment {
  margin-top: 4px;
}

.text-muted {
  color: #909399;
  font-size: 12px;
}

.score-badge {
  display: inline-block;
  min-width: 28px;
  padding: 0 6px;
  height: 22px;
  line-height: 22px;
  text-align: center;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  background: #409eff;
  border-radius: 11px;
}

.text-ellipsis {
  display: block;
  max-width: 160px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>
