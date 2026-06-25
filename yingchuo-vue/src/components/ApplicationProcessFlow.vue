<template>
  <div class="process-flow">
    <div class="process-summary">
      <div class="summary-top">
        <div>
          <div class="summary-title">人选全流程</div>
          <div class="summary-subtitle">
            从入库到录用完成，展示全部节点、当前所处环节和后续待处理动作。
          </div>
        </div>
        <div class="summary-tags">
          <el-tag :type="isVendorRoute ? 'warning' : 'success'">{{ isVendorRoute ? '外包路径' : '正编路径' }}</el-tag>
          <el-tag :type="blockedCount ? 'danger' : 'info'">{{ blockedCount ? '存在阻塞' : '流程正常' }}</el-tag>
          <el-tag :type="overdueCount ? 'danger' : 'info'">{{ overdueCount ? `${overdueCount} 个节点超时` : '暂无超时' }}</el-tag>
        </div>
      </div>

      <el-steps :active="macroActiveIndex" finish-status="success" process-status="process" align-center class="macro-steps">
        <el-step v-for="item in macroSteps" :key="item.id" :title="item.title" :description="item.description" />
      </el-steps>


    </div>

    <div class="process-layout">
      <div class="process-main">
        <slot />
      </div>

      <aside class="process-side">
        <div class="current-card">
          <div class="card-head">
            <div>
              <div class="card-title">当前处理</div>
              <div class="card-subtitle">{{ currentNode?.name || '流程完成' }}</div>
            </div>
            <div class="card-tags">
              <el-tag :type="statusTagType(currentNode?.status)">{{ statusLabel(currentNode?.status) }}</el-tag>
              <el-tag size="small" :type="currentNode?.overdueDays > 0 ? 'danger' : 'info'">{{ currentSlaText }}</el-tag>
            </div>
          </div>
          <div class="current-copy">{{ currentMessage }}</div>
          <div class="current-meta">
            <div><span>责任方</span><strong :class="{ 'mine-text': currentNode?.isMine }">{{ currentResponsibilityText }}</strong></div>
            <div><span>完成条件</span><strong>{{ currentNode?.completion || '-' }}</strong></div>
            <div><span>进入时间</span><strong>{{ formatDateText(currentNode?.enteredAt) }}</strong></div>
            <div><span>下一步</span><strong>{{ nextNode?.name || '流程结束' }}</strong></div>
          </div>
          <div v-if="currentNode?.blockedReason" class="warning-panel">
            <div class="warning-title">阻塞原因</div>
            <div>{{ currentNode.blockedReason }}</div>
          </div>
          <div v-if="currentNodeAction" class="card-actions">
            <el-button type="primary" @click="go(currentNodeAction.path)">{{ currentNodeAction.label }}</el-button>
          </div>
        </div>
      </aside>
    </div>

    <div class="nodes-list">
      <div
        v-for="node in nodes"
        :key="node.id"
        :class="['node-row', `node-row--${node.status}`, { 'is-expanded': node.id === selectedNodeId }]"
      >
        <div class="node-row__bar" @click="toggleNode(node.id)">
          <div class="node-row__left">
            <span class="node-row__code">STEP {{ node.code }}</span>
            <span class="node-row__name">{{ node.name }}</span>
            <span class="node-row__owner">{{ node.assignee || node.owner }}</span>
            <el-tag v-if="node.isMine" size="small" type="primary">我可处理</el-tag>
            <el-tag size="small" :type="statusTagType(node.status)">{{ statusLabel(node.status) }}</el-tag>
            <span class="node-row__sla">{{ formatSla(node) }}</span>
          </div>
          <span class="node-row__chevron" :class="{ 'is-open': node.id === selectedNodeId }">▸</span>
        </div>
        <div v-if="node.id === selectedNodeId" class="node-row__body">
          <div class="node-row__desc">{{ node.description }}</div>
          <div class="node-row__grid">
            <div class="node-row__cell">
              <span>责任方</span>
              <strong :class="{ 'mine-text': node.isMine }">{{ node.assignee || node.owner || '-' }}</strong>
            </div>
            <div class="node-row__cell">
              <span>节点动作</span>
              <strong>{{ node.action || '-' }}</strong>
            </div>
            <div class="node-row__cell">
              <span>完成条件</span>
              <strong>{{ node.completion || '-' }}</strong>
            </div>
            <div class="node-row__cell">
              <span>关联单据</span>
              <strong>{{ node.relatedDoc || '-' }}</strong>
            </div>
            <div class="node-row__cell">
              <span>进入时间</span>
              <strong>{{ formatDateText(node.enteredAt) }}</strong>
            </div>
            <div class="node-row__cell">
              <span>阻塞原因</span>
              <strong>{{ node.blockedReason || '无' }}</strong>
            </div>
          </div>
          <div v-if="node.blockedReason" class="node-row__reason">{{ node.blockedReason }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useDemoStore } from '../stores/demo'
import { useWorkflowStore } from '../stores/workflow'

const props = defineProps({
  application: { type: Object, default: null },
  candidate: { type: Object, default: null },
  demand: { type: Object, default: null },
  salaryCase: { type: Object, default: null },
  offer: { type: Object, default: null },
  onboardingPackage: { type: Object, default: null },
  /** 是否启用流程引擎驱动模式（一期默认false，可通过配置页开启） */
  engineMode: { type: Boolean, default: false }
})

const router = useRouter()
const store = useDemoStore()
const workflowStore = useWorkflowStore()
const selectedNodeId = ref('')

const routeType = computed(() => {
  if (props.salaryCase?.employmentType) return props.salaryCase.employmentType
  if (props.offer?.employmentType) return props.offer.employmentType
  if (props.demand?.employmentIntent) return props.demand.employmentIntent
  return props.candidate?.vendorId ? '外包' : '正编'
})

const isVendorRoute = computed(() => routeType.value === '外包')

// ==================== 流程引擎驱动模式 ====================
// 引擎模式下，节点和当前状态由 workflowStore 配置驱动，而非硬编码rawNodes
const engineVariantCode = computed(() => isVendorRoute.value ? 'OUTSOURCE' : 'DIRECT_HIRE')

const engineProcessInst = computed(() => {
  if (!props.engineMode || !props.application?.id) return null
  return workflowStore.processInstByEntity('CANDIDATE', props.application.id)
})

// 确保引擎模式下流程实例存在（自动启动）
watch(
  () => [props.engineMode, props.application?.id],
  ([enabled, appId]) => {
    if (!enabled || !appId) return
    if (!workflowStore.processInstByEntity('CANDIDATE', appId)) {
      const operator = {
        userId: store.currentUserId,
        userName: store.currentUser?.name || '系统',
        roles: store.currentUserRoles || []
      }
      workflowStore.startProcess('CANDIDATE', appId, engineVariantCode.value, operator)
    }
  },
  { immediate: true }
)

// 引擎节点：从 workflowStore 获取，映射为组件兼容格式
const engineRawNodes = computed(() => {
  if (!props.engineMode || !engineProcessInst.value) return []
  const nodes = workflowStore.allNodesByWorkflow(engineProcessInst.value.workflowId)
  return nodes.map((n) => ({
    id: n.nodeCode,
    code: String(n.sortOrder).padStart(2, '0'),
    name: n.nodeName,
    owner: n.roleKey || '-',
    ownerRoles: n.roleKey ? [n.roleKey] : [],
    action: n.actionLabel || n.completionDesc || '',
    actionLabel: n.actionLabel,
    actionPath: n.actionPath,
    completion: n.completionDesc || '',
    description: n.description || '',
    relatedDoc: n.actionPath || '',
    slaDays: n.slaHours ? Math.ceil(n.slaHours / 24) : null,
    externalOnly: n.roleKey === 'VENDOR',
    _engineNode: n
  }))
})

// 引擎当前状态：从流程实例获取
const engineCurrentState = computed(() => {
  if (!props.engineMode || !engineProcessInst.value) return null
  const inst = engineProcessInst.value
  const stateDef = workflowStore.stateDefByCode('CANDIDATE', inst.currentState)
  const isFinal = stateDef?.isFinal === 1
  const isRejected = inst.currentState === 'REJECTED'
  return {
    id: inst.currentNodeCode || 'RESUME_INTAKE',
    blocked: isRejected,
    completedAll: inst.currentState === 'PASSED' || (props.onboardingPackage?.packageStatus === '已入职'),
    message: stateDef ? `当前状态：${stateDef.stateName}` : '流程进行中'
  }
})

const firstInterview = computed(() => {
  return (props.application?.interviews || []).find((item) => item.round === '一面') || null
})

const finalInterview = computed(() => {
  return (props.application?.interviews || []).find((item) => item.round === '终面') || null
})

const rawNodes = computed(() => [
  {
    id: 'n01',
    code: '01',
    name: '简历入库',
    owner: '招聘运营',
    ownerRoles: ['HR'],
    action: '收录简历并关联到应聘单',
    completion: '候选人形成应聘记录',
    description: '人选进入系统的起点，简历来源可以是网站投递、内推或供应商推荐。',
    relatedDoc: '应聘详情',
    slaDays: 1
  },
  {
    id: 'n02',
    code: '02',
    name: '初筛确认',
    owner: '需求负责人',
    ownerRoles: ['Manager', 'HiringLead'],
    action: '确认是否继续推进',
    completion: '形成通过或淘汰结论',
    description: '完成岗位匹配度与基础条件判断，确认后直接安排面试。',
    relatedDoc: '应聘详情',
    slaDays: 1
  },
  {
    id: 'n03',
    code: '03',
    name: '安排一面',
    owner: '招聘负责人',
    ownerRoles: ['HR', 'HiringLead', 'Manager'],
    action: '安排面试官、时间和方式',
    completion: '一面任务创建成功',
    description: '把筛选通过的人选正式送入面试流程，沉淀时间、面试官和轮次信息。',
    relatedDoc: '应聘详情',
    slaDays: 2
  },
  {
    id: 'n04',
    code: '04',
    name: '一面反馈',
    owner: '面试官',
    ownerRoles: ['Interviewer'],
    action: '录入评价、评分和风险点',
    completion: '一面反馈已提交',
    description: '提交结构化面试反馈，避免流程卡在线下口头沟通。',
    relatedDoc: '应聘详情',
    slaDays: 1
  },
  {
    id: 'n05',
    code: '05',
    name: '一面结论确认',
    owner: '需求负责人',
    ownerRoles: ['Manager', 'HiringLead'],
    action: '确认通过、保留或淘汰',
    completion: '一面结论明确',
    description: '基于面试反馈决定是否进入终面或结束流程。',
    relatedDoc: '应聘详情',
    slaDays: 1
  },
  {
    id: 'n06',
    code: '06',
    name: '安排终面',
    owner: '招聘负责人',
    ownerRoles: ['HR', 'HiringLead', 'Manager'],
    action: '安排终面时间与面试官',
    completion: '终面任务创建成功',
    description: '终面安排完成后，人选进入最终业务确认阶段。',
    relatedDoc: '应聘详情',
    slaDays: 2
  },
  {
    id: 'n07',
    code: '07',
    name: '终面反馈',
    owner: '终面面试官',
    ownerRoles: ['Interviewer', 'Manager', 'HiringLead'],
    action: '录入终面评价',
    completion: '终面反馈已提交',
    description: '沉淀终面评价，为后续录用决策提供依据。',
    relatedDoc: '应聘详情',
    slaDays: 1
  },
  {
    id: 'n08',
    code: '08',
    name: '用人部门领导确认面试结果',
    owner: '用人部门领导',
    ownerRoles: ['Manager', 'HiringLead'],
    action: '录入综合评价、分配到组、建议薪资、建议职级、用工形式，确认通过/保留/淘汰',
    completion: '通过则形成录用意见+建议薪资+分组信息，自动提交HR定薪；不通过则流程结束',
    description: '用人部门领导在确认面试结果时一次性完成：综合评价、分配到组、建议薪资与职级、用工形式偏好（默认外包），通过时自动生成定薪单。',
    relatedDoc: '应聘详情 / 定薪总览',
    slaDays: 1
  },
  {
    id: 'n09',
    code: '09',
    name: '通知外包单位',
    owner: '招聘运营',
    ownerRoles: ['HR'],
    action: '同步供应商协同任务',
    completion: '供应商收到待办',
    description: '仅外包路径适用，正编路径下会显示为不适用。',
    relatedDoc: '供应商工作台',
    externalOnly: true,
    slaDays: 1
  },
  {
    id: 'n10',
    code: '10',
    name: '薪资流水上传',
    owner: '外包单位',
    ownerRoles: ['Vendor'],
    action: '上传薪资流水、社保及公积金记录',
    completion: 'HR确认薪资流水材料可用于定薪',
    description: '外包单位上传候选人薪资流水、社保缴纳记录和公积金缴纳记录，HR 据此进行定薪决策。这是外包流程中最容易卡顿的节点，建议在演示中突出材料状态和责任方。',
    relatedDoc: '供应商工作台 / 定薪总览',
    externalOnly: true,
    slaDays: 2
  },
  {
    id: 'n11',
    code: '11',
    name: 'HR 定薪',
    owner: '招聘运营',
    ownerRoles: ['HR'],
    action: '提交定薪方案',
    completion: '形成拟定薪资方案',
    description: 'HR 根据用人部门建议薪资与薪资流水材料形成正式方案，进入领导确认。',
    relatedDoc: '定薪总览',
    slaDays: 2
  },
  {
    id: 'n12',
    code: '12',
    name: '确认谈薪基准',
    owner: '部门负责人',
    ownerRoles: ['Manager', 'HiringLead'],
    action: '确认最终谈薪口径',
    completion: '谈薪基准已确认',
    description: '业务领导确认后，系统才能进入正式谈薪环节。',
    relatedDoc: '定薪总览',
    slaDays: 1
  },
  {
    id: 'n13',
    code: '13',
    name: '谈薪推进',
    owner: isVendorRoute.value ? '外包单位 / HR' : 'HR',
    ownerRoles: isVendorRoute.value ? ['Vendor', 'HR'] : ['HR'],
    action: '推进谈薪并回写结果',
    completion: '谈薪成功或失败已明确',
    description: '无论是供应商谈薪还是 HR 直谈，都需要在系统中回写结果。',
    relatedDoc: isVendorRoute.value ? '供应商工作台 / 定薪总览' : '录用单 / 定薪总览',
    slaDays: 2
  },
  {
    id: 'n14',
    code: '14',
    name: '接受确认',
    owner: '候选人 / HR',
    ownerRoles: ['HR'],
    action: '确认接受或拒绝录用',
    completion: '接受结果明确',
    description: '这是业务最关心的节点，应与面试通过严格区分。',
    relatedDoc: '录用单',
    slaDays: 3
  },
  {
    id: 'n15',
    code: '15',
    name: '入职资料',
    owner: isVendorRoute.value ? '供应商 / HR' : '候选人 / HR',
    ownerRoles: isVendorRoute.value ? ['Vendor', 'HR'] : ['HR'],
    action: '上传资料、审核、补件',
    completion: '资料审核通过',
    description: '录用已被接受后，继续准备入职资料和补件流程。',
    relatedDoc: '入职资料单',
    slaDays: 3
  },
  {
    id: 'n16',
    code: '16',
    name: '发起入职',
    owner: 'HR',
    ownerRoles: ['HR'],
    action: '发起入职并等待外部系统回填',
    completion: '入职办理已发起',
    description: '此节点用于表达从资料通过到正式入职之间的异步办理过程。',
    relatedDoc: '入职资料单',
    slaDays: 1
  },
  {
    id: 'n17',
    code: '17',
    name: '录用完成',
    owner: 'HR',
    ownerRoles: ['HR'],
    action: '标记入职或录用完成',
    completion: '人选进入最终完成态',
    description: '用于对业务演示"这位人选已经真正落地"的最终确认。',
    relatedDoc: '入职资料单 / 在岗台账',
    slaDays: 1
  }
])

const currentState = computed(() => {
  if (!props.application) return { id: 'n01', blocked: false, completedAll: false, message: '等待建立应聘记录。' }

  // 引擎模式：优先使用 workflowStore 驱动的状态
  if (props.engineMode && engineCurrentState.value) {
    return engineCurrentState.value
  }

  if (props.onboardingPackage?.packageStatus === '已入职') {
    return { id: 'n17', blocked: false, completedAll: true, message: '资料包已入职，人选流程已完成。' }
  }

  if (props.onboardingPackage?.hrOnboardingStatus === '已发起') {
    return { id: 'n16', blocked: false, completedAll: false, message: 'HR 已发起入职，等待外部系统或到岗确认。' }
  }

  if (props.onboardingPackage) {
    return { id: 'n15', blocked: false, completedAll: false, message: '候选人已进入资料准备阶段。' }
  }

  if (props.offer?.acceptanceStatus === '拒绝' || props.offer?.status === '关闭') {
    return { id: 'n14', blocked: true, completedAll: false, message: props.offer?.rejectReason || '候选人已拒绝录用，流程终止。' }
  }

  if (props.offer?.acceptanceStatus === '已接受' || props.offer?.status === '已接受') {
    return { id: 'n15', blocked: false, completedAll: false, message: '候选人已接受录用，进入资料准备。' }
  }

  if (props.offer) {
    return { id: 'n14', blocked: false, completedAll: false, message: '录用单已生成，等待候选人确认是否接受。' }
  }

  if (props.salaryCase) {
    const currentStage = props.salaryCase.currentStage
    if (currentStage === '谈薪失败待重议') {
      return { id: 'n13', blocked: true, completedAll: false, message: props.salaryCase.note || '谈薪失败，等待重新确认方案。' }
    }
    if (currentStage === '待候选人确认') {
      return { id: 'n14', blocked: false, completedAll: false, message: props.salaryCase.note || '谈薪已完成，等待候选人确认。' }
    }
    if (['待同步供应商', '供应商谈薪中', 'HR谈薪中'].includes(currentStage)) {
      return { id: 'n13', blocked: false, completedAll: false, message: props.salaryCase.note || '当前正在推进谈薪。' }
    }
    if (currentStage === '待领导确认') {
      return { id: 'n12', blocked: false, completedAll: false, message: '等待业务领导确认谈薪基准。' }
    }
    if (currentStage === '待上传薪资流水') {
      if (props.salaryCase.salaryProofStatus !== '已上传') {
        return { id: 'n10', blocked: false, completedAll: false, message: '等待外包单位上传薪资流水（含社保、公积金）。' }
      }
      return { id: 'n10', blocked: false, completedAll: false, message: '薪资流水已上传，等待 HR 确认后进入定薪。' }
    }
    if (currentStage === '待HR定薪') {
      return { id: 'n11', blocked: false, completedAll: false, message: 'HR 正在处理定薪方案。' }
    }
    if (currentStage === '待提交HR定薪') {
      return { id: 'n08', blocked: false, completedAll: false, message: '等待用人部门领导确认面试结果并提交录用意见。' }
    }
  }

  if (props.application.stage === '淘汰') {
    const prevStage = [...(props.application.stageHistory || [])].reverse().find((item) => item.stage !== '淘汰')?.stage
    const stageMap = {
      入库: 'n01',
      初筛: 'n02',
      待需求负责人处理: 'n02',
      待安排面试: 'n03',
      一面: 'n04',
      终面: 'n08',
      通过: 'n08'
    }
    return {
      id: stageMap[prevStage] || 'n02',
      blocked: true,
      completedAll: false,
      message: props.application.rejectReason || '该人选已被淘汰。'
    }
  }

  if (props.application.stage === '通过') {
    return { id: 'n08', blocked: false, completedAll: false, message: '终面已通过，用人部门领导已确认面试结果并自动提交 HR 定薪。' }
  }

  if (props.application.stage === '终面') {
    if (!finalInterview.value || finalInterview.value.status === '待安排') {
      return { id: 'n06', blocked: false, completedAll: false, message: '终面待安排，请尽快落实面试官和时间。' }
    }
    if (finalInterview.value.status === '待开始') {
      return { id: 'n07', blocked: false, completedAll: false, message: '终面已安排，等待完成并回填反馈。' }
    }
    return { id: 'n08', blocked: false, completedAll: false, message: '终面反馈已回填，等待用人部门领导确认面试结果（综合评价、分配到组、建议薪资、用工形式）。' }
  }

  if (props.application.stage === '一面') {
    if (!firstInterview.value || firstInterview.value.status === '待安排') {
      return { id: 'n03', blocked: false, completedAll: false, message: '一面待安排，请确认面试资源。' }
    }
    if (firstInterview.value.status === '待开始') {
      return { id: 'n04', blocked: false, completedAll: false, message: '一面已安排，等待面试官提交反馈。' }
    }
    return { id: 'n05', blocked: false, completedAll: false, message: '一面反馈已提交，等待需求负责人确认是否继续推进。' }
  }

  if (props.application.stage === '待安排面试') {
    return { id: 'n03', blocked: false, completedAll: false, message: '初筛已通过，当前待安排一面。' }
  }

  if (['入库', '初筛', '待需求负责人处理'].includes(props.application.stage)) {
    return { id: 'n02', blocked: false, completedAll: false, message: '当前由需求负责人初筛确认并安排面试。' }
  }

  return { id: 'n01', blocked: false, completedAll: false, message: '人选已入库，等待进入初筛。' }
})

const currentUserName = computed(() => store.currentUser?.name || '当前用户')
const currentUserRoles = computed(() => store.currentUserRoles || [])

function stageEnteredAt(targetStage) {
  const history = Array.isArray(props.application?.stageHistory) ? [...props.application.stageHistory] : []
  const matched = history.reverse().find((item) => item.stage === targetStage)
  return matched?.at || null
}

function diffDays(from, to = new Date().toISOString()) {
  const fromTime = from ? new Date(from).getTime() : 0
  const toTime = to ? new Date(to).getTime() : 0
  if (!fromTime || !toTime) return 0
  return Math.max(0, Math.floor((toTime - fromTime) / (24 * 60 * 60 * 1000)))
}

function buildNodeMeta(nodeId) {
  const salaryDue = props.salaryCase?.dueDate ? `${props.salaryCase.dueDate}前` : ''
  switch (nodeId) {
    case 'n01':
      return {
        assignee: '招聘运营',
        enteredAt: props.application?.receivedAt || props.application?.createdAt,
        actionLabel: props.application?.id ? '打开应聘单' : '',
        actionPath: props.application?.id ? `/applications/${props.application.id}` : '',
        blockedReason: ''
      }
    case 'n02':
      return {
        assignee: props.demand?.requesterUserId ? userNameById(props.demand.requesterUserId) : '需求负责人',
        enteredAt: stageEnteredAt('待需求负责人处理') || stageEnteredAt('初筛') || props.application?.receivedAt,
        actionLabel: props.application?.id ? '去确认是否推进' : '',
        actionPath: props.application?.id ? `/applications/${props.application.id}` : '',
        blockedReason: props.application?.stage === '淘汰' ? props.application?.rejectReason || '初筛未通过' : ''
      }
    case 'n03':
      return {
        assignee: props.application?.ownerUserId ? userNameById(props.application.ownerUserId) : '招聘负责人',
        enteredAt: stageEnteredAt('待安排面试') || props.application?.screeningAt,
        actionLabel: props.application?.id ? '去安排面试' : '',
        actionPath: props.application?.id ? `/applications/${props.application.id}` : '',
        blockedReason: ''
      }
    case 'n04':
      return {
        assignee: (() => { const ids = Array.isArray(firstInterview.value?.interviewerUserIds) && firstInterview.value.interviewerUserIds.length ? firstInterview.value.interviewerUserIds : (firstInterview.value?.interviewerUserId ? [firstInterview.value.interviewerUserId] : []); return ids.length ? ids.map(userNameById).join('、') : '一面面试官' })(),
        enteredAt: firstInterview.value?.scheduledAt || stageEnteredAt('一面'),
        actionLabel: props.application?.id ? '查看一面安排' : '',
        actionPath: props.application?.id ? `/applications/${props.application.id}` : '',
        blockedReason: ''
      }
    case 'n05':
      return {
        assignee: props.demand?.requesterUserId ? userNameById(props.demand.requesterUserId) : '需求负责人',
        enteredAt: firstInterview.value?.submittedAt || stageEnteredAt('一面'),
        actionLabel: props.application?.id ? '确认一面结论' : '',
        actionPath: props.application?.id ? `/applications/${props.application.id}` : '',
        blockedReason: ''
      }
    case 'n06':
      return {
        assignee: props.application?.ownerUserId ? userNameById(props.application.ownerUserId) : '招聘负责人',
        enteredAt: stageEnteredAt('终面') || props.application?.updatedAt,
        actionLabel: props.application?.id ? '去安排终面' : '',
        actionPath: props.application?.id ? `/applications/${props.application.id}` : '',
        blockedReason: ''
      }
    case 'n07':
      return {
        assignee: (() => { const ids = Array.isArray(finalInterview.value?.interviewerUserIds) && finalInterview.value.interviewerUserIds.length ? finalInterview.value.interviewerUserIds : (finalInterview.value?.interviewerUserId ? [finalInterview.value.interviewerUserId] : []); return ids.length ? ids.map(userNameById).join('、') : '终面面试官' })(),
        enteredAt: finalInterview.value?.scheduledAt || stageEnteredAt('终面'),
        actionLabel: props.application?.id ? '查看终面安排' : '',
        actionPath: props.application?.id ? `/applications/${props.application.id}` : '',
        blockedReason: ''
      }
    case 'n08':
      return {
        assignee: props.demand?.requesterUserId ? userNameById(props.demand.requesterUserId) : '用人部门领导',
        enteredAt: finalInterview.value?.submittedAt || stageEnteredAt('终面') || stageEnteredAt('通过') || props.application?.updatedAt,
        actionLabel: props.application?.id ? '确认面试结果' : '',
        actionPath: props.application?.id ? `/applications/${props.application.id}` : '',
        blockedReason: props.salaryCase?.currentStage === '待提交HR定薪' ? '等待用人部门领导提交录用意见' : ''
      }
    case 'n09':
      return {
        assignee: props.salaryCase?.ownerUserId ? userNameById(props.salaryCase.ownerUserId) : '招聘运营',
        enteredAt: props.salaryCase?.createdAt,
        actionLabel: '查看供应商任务',
        actionPath: '/vendor-tasks',
        blockedReason: ''
      }
    case 'n10':
      return {
        assignee: vendorOwnerName.value,
        enteredAt: props.salaryCase?.createdAt,
        actionLabel: '查看供应商任务',
        actionPath: '/vendor-tasks',
        blockedReason: props.salaryCase?.salaryProofStatus !== '已上传' ? '待上传薪资流水、社保及公积金记录' : ''
      }
    case 'n11':
      return {
        assignee: props.salaryCase?.ownerUserId ? userNameById(props.salaryCase.ownerUserId) : '招聘运营',
        enteredAt: props.salaryCase?.updatedAt || props.salaryCase?.createdAt,
        actionLabel: '去定薪总览',
        actionPath: salaryBoardLocation.value,
        blockedReason: salaryDue ? `定薪建议需在 ${salaryDue}` : ''
      }
    case 'n12':
      return {
        assignee: props.salaryCase?.leaderUserId ? userNameById(props.salaryCase.leaderUserId) : '部门负责人',
        enteredAt: props.salaryCase?.updatedAt,
        actionLabel: '去确认基准',
        actionPath: salaryBoardLocation.value,
        blockedReason: ''
      }
    case 'n13':
      return {
        assignee: isVendorRoute.value ? `${vendorOwnerName.value} / ${props.salaryCase?.ownerUserId ? userNameById(props.salaryCase.ownerUserId) : 'HR'}` : (props.salaryCase?.ownerUserId ? userNameById(props.salaryCase.ownerUserId) : 'HR'),
        enteredAt: props.salaryCase?.updatedAt,
        actionLabel: props.offer?.id ? '查看录用单' : '去处理谈薪',
        actionPath: props.offer?.id ? `/offers/${props.offer.id}` : salaryBoardLocation.value,
        blockedReason: props.salaryCase?.currentStage === '谈薪失败待重议' ? (props.salaryCase?.note || '谈薪失败，等待重新确认方案') : ''
      }
    case 'n14':
      return {
        assignee: props.offer?.negotiationOwner === '供应商' ? `${vendorOwnerName.value} / HR` : 'HR',
        enteredAt: props.offer?.updatedAt || props.salaryCase?.updatedAt,
        actionLabel: props.offer?.id ? '去录用单处理' : '',
        actionPath: props.offer?.id ? `/offers/${props.offer.id}` : '',
        blockedReason: props.offer?.acceptanceStatus === '拒绝' || props.offer?.status === '关闭' ? (props.offer?.rejectReason || '候选人拒绝录用') : ''
      }
    case 'n15':
      return {
        assignee: props.onboardingPackage?.reviewerUserId ? userNameById(props.onboardingPackage.reviewerUserId) : 'HR',
        enteredAt: props.onboardingPackage?.createdAt || props.offer?.updatedAt,
        actionLabel: props.onboardingPackage?.id ? '查看资料单' : '',
        actionPath: props.onboardingPackage?.id ? `/onboarding/${props.onboardingPackage.id}` : '',
        blockedReason: props.onboardingPackage?.packageStatus === '待补件' ? '存在资料缺失或被驳回，待补件' : ''
      }
    case 'n16':
      return {
        assignee: props.onboardingPackage?.reviewerUserId ? userNameById(props.onboardingPackage.reviewerUserId) : 'HR',
        enteredAt: props.onboardingPackage?.submitAt || props.onboardingPackage?.updatedAt,
        actionLabel: props.onboardingPackage?.id ? '去发起入职' : '',
        actionPath: props.onboardingPackage?.id ? `/onboarding/${props.onboardingPackage.id}` : '',
        blockedReason: ''
      }
    case 'n17':
      return {
        assignee: 'HR',
        enteredAt: props.onboardingPackage?.actualJoinDate || props.onboardingPackage?.updatedAt || props.offer?.updatedAt,
        actionLabel: props.onboardingPackage?.id ? '查看完成单据' : '',
        actionPath: props.onboardingPackage?.id ? `/onboarding/${props.onboardingPackage.id}` : '',
        blockedReason: ''
      }
    default:
      return {
        assignee: '待分配',
        enteredAt: props.application?.updatedAt,
        actionLabel: '',
        actionPath: '',
        blockedReason: ''
      }
  }
}

const vendorOwnerName = computed(() => {
  const vendorId = props.salaryCase?.vendorId || props.candidate?.vendorId
  if (!vendorId) return '供应商'
  const user = store.users.find((item) => item.vendorId === vendorId)
  return user?.name || store.vendorById(vendorId)?.name || '供应商'
})

const salaryBoardLocation = computed(() => {
  return {
    path: '/salary-board',
    query: { q: props.candidate?.name || props.salaryCase?.id || '' }
  }
})

function userNameById(userId) {
  return store.users.find((item) => item.id === userId)?.name || userId || '-'
}

const nodes = computed(() => {
  // 引擎模式：使用 workflowStore 配置驱动的节点
  if (props.engineMode && engineRawNodes.value.length) {
    const sourceNodes = engineRawNodes.value
    const applicableNodes = sourceNodes.filter((node) => !(node.externalOnly && !isVendorRoute.value))
    const currentIndex = applicableNodes.findIndex((node) => node.id === currentState.value.id)

    return sourceNodes.map((node) => {
      const enteredAt = null
      const overdueDays = 0
      const isMine = Array.isArray(node.ownerRoles) && node.ownerRoles.some((role) => currentUserRoles.value.includes(role))

      if (node.externalOnly && !isVendorRoute.value) {
        return { ...node, enteredAt, overdueDays, isMine, status: 'na' }
      }
      if (currentState.value.completedAll) {
        return { ...node, enteredAt, overdueDays, isMine, status: 'done' }
      }
      const index = applicableNodes.findIndex((item) => item.id === node.id)
      if (index < currentIndex) return { ...node, enteredAt, overdueDays, isMine, status: 'done' }
      if (index === currentIndex) return { ...node, enteredAt, overdueDays, isMine, status: currentState.value.blocked ? 'blocked' : 'current' }
      return { ...node, enteredAt, overdueDays, isMine, status: 'pending' }
    })
  }

  // 硬编码模式（原逻辑，fallback）
  const applicableNodes = rawNodes.value.filter((node) => !(node.externalOnly && !isVendorRoute.value))
  const currentIndex = applicableNodes.findIndex((node) => node.id === currentState.value.id)

  return rawNodes.value.map((node) => {
    const meta = buildNodeMeta(node.id)
    const enteredAt = meta.enteredAt || null
    const overdueDays = node.slaDays ? Math.max(0, diffDays(enteredAt) - node.slaDays) : 0
    const isMine = Array.isArray(node.ownerRoles) && node.ownerRoles.some((role) => currentUserRoles.value.includes(role))
    if (node.externalOnly && !isVendorRoute.value) {
      return { ...node, ...meta, enteredAt, overdueDays, isMine, status: 'na' }
    }

    if (currentState.value.completedAll) {
      return { ...node, ...meta, enteredAt, overdueDays, isMine, status: 'done' }
    }

    const index = applicableNodes.findIndex((item) => item.id === node.id)
    if (index < currentIndex) return { ...node, ...meta, enteredAt, overdueDays, isMine, status: 'done' }
    if (index === currentIndex) return { ...node, ...meta, enteredAt, overdueDays, isMine, status: currentState.value.blocked ? 'blocked' : 'current' }
    return { ...node, ...meta, enteredAt, overdueDays, isMine, status: 'pending' }
  })
})

const selectedNode = computed(() => {
  return nodes.value.find((item) => item.id === selectedNodeId.value) || currentNode.value || nodes.value[0] || null
})

const currentNode = computed(() => {
  return nodes.value.find((item) => item.id === currentState.value.id) || null
})

const nextNode = computed(() => {
  const currentIndex = nodes.value.findIndex((item) => item.id === currentState.value.id)
  return nodes.value.slice(currentIndex + 1).find((item) => item.status !== 'na') || null
})

const doneCount = computed(() => nodes.value.filter((item) => item.status === 'done').length)
const pendingCount = computed(() => nodes.value.filter((item) => item.status === 'pending').length)
const blockedCount = computed(() => nodes.value.filter((item) => item.status === 'blocked').length)
const overdueCount = computed(() => nodes.value.filter((item) => item.overdueDays > 0 && ['current', 'pending', 'blocked'].includes(item.status)).length)

const macroSteps = computed(() => {
  // 引擎模式：按 phase 分组
  if (props.engineMode && engineRawNodes.value.length) {
    const phaseGroups = [
      { id: 'm1', title: '入库初筛', description: '入库与筛选确认', phases: ['SOURCING'] },
      { id: 'm2', title: '面试推进', description: '一面与终面协同', phases: ['INTERVIEW'] },
      { id: 'm3', title: '录用推进', description: '定薪与谈薪', phases: ['COMPENSATION'] },
      { id: 'm4', title: '接受确认', description: '确认是否接受录用', phases: ['OFFER'] },
      { id: 'm5', title: '入职准备', description: '资料与入职办理', phases: ['ONBOARDING'] }
    ]
    return phaseGroups.map((group) => {
      const groupNodes = nodes.value.filter((item) =>
        group.phases.includes(item._engineNode?.phase) && item.status !== 'na'
      )
      const allDone = groupNodes.length && groupNodes.every((item) => item.status === 'done')
      const hasCurrent = groupNodes.some((item) => item.status === 'current' || item.status === 'blocked')
      return { ...group, complete: allDone, current: hasCurrent }
    })
  }

  // 硬编码模式（原逻辑）
  const groups = [
    { id: 'm1', title: '入库初筛', description: '入库与筛选确认', nodeIds: ['n01', 'n02'] },
    { id: 'm2', title: '面试推进', description: '一面与终面协同', nodeIds: ['n03', 'n04', 'n05', 'n06', 'n07'] },
    { id: 'm3', title: '录用推进', description: '领导确认、定薪、谈薪', nodeIds: ['n08', 'n09', 'n10', 'n11', 'n12', 'n13'] },
    { id: 'm4', title: '接受确认', description: '确认是否接受录用', nodeIds: ['n14'] },
    { id: 'm5', title: '入职准备', description: '资料与入职办理', nodeIds: ['n15', 'n16'] },
    { id: 'm6', title: '录用完成', description: '流程最终完成', nodeIds: ['n17'] }
  ]

  return groups.map((group) => {
    const groupNodes = nodes.value.filter((item) => group.nodeIds.includes(item.id) && item.status !== 'na')
    const allDone = groupNodes.length && groupNodes.every((item) => item.status === 'done')
    const hasCurrent = groupNodes.some((item) => item.status === 'current' || item.status === 'blocked')
    return {
      ...group,
      complete: allDone,
      current: hasCurrent
    }
  })
})

const macroActiveIndex = computed(() => {
  const idx = macroSteps.value.findIndex((item) => item.current)
  if (idx >= 0) return idx + 1
  const completed = macroSteps.value.filter((item) => item.complete).length
  return completed >= macroSteps.value.length ? macroSteps.value.length : completed + 1
})

const currentMessage = computed(() => currentState.value.message)
const currentNodeAction = computed(() => {
  if (!currentNode.value?.actionPath) return null
  return {
    label: currentNode.value.actionLabel || '去处理当前节点',
    path: currentNode.value.actionPath
  }
})

const selectedNodeAction = computed(() => {
  if (!selectedNode.value?.actionPath) return null
  return {
    label: selectedNode.value.actionLabel || '去处理该节点',
    path: selectedNode.value.actionPath
  }
})

const currentResponsibilityText = computed(() => {
  if (!currentNode.value) return '-'
  return currentNode.value.isMine
    ? `${currentNode.value.assignee || currentNode.value.owner}，当前账号 ${currentUserName.value} 可直接处理`
    : (currentNode.value.assignee || currentNode.value.owner || '-')
})

const currentSlaText = computed(() => formatSla(currentNode.value))

const quickLinks = computed(() => {
  const links = []
  if (props.application?.id) links.push({ key: 'application', label: '查看应聘单', path: `/applications/${props.application.id}` })
  if (props.salaryCase?.id) links.push({ key: 'salary', label: '查看定薪总览', path: '/salary-board' })
  if (props.offer?.id) links.push({ key: 'offer', label: '查看录用单', path: `/offers/${props.offer.id}` })
  if (props.onboardingPackage?.id) links.push({ key: 'onboarding', label: '查看入职资料', path: `/onboarding/${props.onboardingPackage.id}` })
  return links
})

watch(
  () => nodes.value,
  (list) => {
    const exists = list.some((item) => item.id === selectedNodeId.value)
    if (!exists) {
      selectedNodeId.value = currentState.value.id
    }
  },
  { immediate: true, deep: true }
)

function statusLabel(status) {
  const map = {
    done: '已完成',
    current: '进行中',
    pending: '待处理',
    blocked: '阻塞',
    na: '不适用'
  }
  return map[status] || '待处理'
}

function statusTagType(status) {
  if (status === 'done') return 'success'
  if (status === 'current') return 'primary'
  if (status === 'blocked') return 'danger'
  if (status === 'na') return 'info'
  return 'info'
}

function go(path) {
  if (!path) return
  router.push(path)
}

function toggleNode(id) {
  selectedNodeId.value = selectedNodeId.value === id ? '' : id
}

function formatDateText(value) {
  if (!value) return '-'
  return String(value).slice(0, 19).replace('T', ' ')
}

function formatSla(node) {
  if (!node || !node.slaDays) return '未配置'
  if (node.status === 'done') return `SLA ${node.slaDays} 天`
  if (node.overdueDays > 0) return `已超时 ${node.overdueDays} 天`
  return `SLA ${node.slaDays} 天`
}
</script>

<style scoped>
.process-flow {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.process-summary {
  padding: 16px 18px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 14px;
  background: linear-gradient(180deg, #f8fbff 0%, #ffffff 100%);
}

.summary-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.summary-title {
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
}

.summary-subtitle {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
}

.summary-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.macro-steps {
  margin-top: 16px;
}

.process-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 16px;
  align-items: start;
}

.process-main {
  min-width: 0;
}

.process-side {
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: sticky;
  top: 16px;
}

.current-card {
  border: 1px solid #bfdbfe;
  border-left: 4px solid #3b82f6;
  border-radius: 14px;
  background: linear-gradient(135deg, #eff6ff 0%, #ffffff 100%);
  padding: 14px;
}

.card-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.card-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.card-title {
  font-size: 13px;
  font-weight: 700;
  color: #334155;
}

.card-subtitle {
  margin-top: 4px;
  font-size: 15px;
  font-weight: 800;
  color: #0f172a;
}

.current-copy {
  margin-top: 10px;
  font-size: 13px;
  line-height: 1.7;
  color: #475569;
}

.current-meta {
  margin-top: 12px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.current-meta div {
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.current-meta span {
  font-size: 12px;
  color: #64748b;
}

.current-meta strong {
  font-size: 13px;
  color: #0f172a;
  line-height: 1.6;
}

.mine-text {
  color: #2563eb;
}

.warning-panel {
  margin-top: 12px;
  padding: 12px;
  border-radius: 12px;
  background: #fff7ed;
  border: 1px solid #fed7aa;
  font-size: 12px;
  color: #9a3412;
  line-height: 1.7;
}

.warning-title {
  font-weight: 800;
  margin-bottom: 4px;
}

.card-actions {
  margin-top: 12px;
}

.quick-links {
  margin-top: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* -- accordion node list -- */
.nodes-list {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.node-row {
  border: 1px solid var(--el-border-color-light);
  border-radius: 12px;
  background: #fff;
  transition: all .2s ease;
}

.node-row--current {
  background: #eff6ff;
  border-color: #93c5fd;
}

.node-row--blocked {
  background: #fff7f7;
  border-color: #fecaca;
}

.node-row.is-expanded {
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, .10);
}

.node-row__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  cursor: pointer;
  user-select: none;
  gap: 12px;
}

.node-row__left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex-wrap: wrap;
}

.node-row__code {
  font-size: 11px;
  font-weight: 700;
  color: #94a3b8;
  flex-shrink: 0;
}

.node-row__name {
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}

.node-row__owner {
  font-size: 12px;
  color: #64748b;
}

.node-row__sla {
  font-size: 11px;
  color: #94a3b8;
  margin-left: auto;
}

.node-row__chevron {
  font-size: 14px;
  color: #94a3b8;
  transition: transform .2s ease;
  flex-shrink: 0;
}

.node-row__chevron.is-open {
  transform: rotate(90deg);
  color: #3b82f6;
}

.node-row__body {
  padding: 0 16px 14px;
  border-top: 1px solid var(--el-border-color-lighter);
  padding-top: 12px;
}

.node-row__desc {
  font-size: 13px;
  line-height: 1.7;
  color: #475569;
  margin-bottom: 12px;
}

.node-row__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.node-row__cell {
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.node-row__cell span {
  font-size: 12px;
  color: #64748b;
}

.node-row__cell strong {
  font-size: 13px;
  color: #0f172a;
  line-height: 1.6;
}

.node-row__reason {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fff7ed;
  font-size: 12px;
  color: #9a3412;
  line-height: 1.6;
}

@media (max-width: 1200px) {
  .process-layout {
    grid-template-columns: 1fr;
  }

  .process-side {
    position: static;
  }

  .node-row__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .summary-top {
    flex-direction: column;
  }

  .node-row__grid {
    grid-template-columns: 1fr;
  }

  .node-row__left {
    gap: 6px;
  }

  .node-row__name {
    font-size: 12px;
  }
}
</style>
