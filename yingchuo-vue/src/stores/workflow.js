import { defineStore } from 'pinia'
import { useDemoStore } from './demo'

/**
 * 流程引擎 Store
 * 三层架构第2/3层的前端实现：
 *   - 状态机配置化（rec_state_def / rec_state_transition）
 *   - 流程节点可增删（rec_workflow_def / rec_workflow_node）
 *   - 实体流程实例与历史（rec_entity_process_inst / rec_state_history）
 *
 * 一期目标：状态机配置化 + 流程节点可增删，不做可视化拖拽。
 */

// ============ 种子数据（与后端 02_workflow_config_seed.sql 对应）============

const ENTITY_TYPES = [
  { code: 'REQUISITION', name: '招聘需求' },
  { code: 'DEMAND_CHANNEL', name: '发布渠道' },
  { code: 'VENDOR_SYNC', name: '供应商同步' },
  { code: 'CANDIDATE', name: '候选人/应聘' },
  { code: 'INTERVIEW_ROUND', name: '面试轮次' },
  { code: 'COMPENSATION_DECISION', name: '定薪决策' },
  { code: 'OFFER', name: '录用单' },
  { code: 'ONBOARDING_PACKAGE', name: '入职资料包' },
  { code: 'ENGAGEMENT', name: '在岗台账' },
  { code: 'VENDOR_TASK', name: '供应商任务' }
]

const PHASES = [
  { code: 'REQUISITION', name: '需求阶段' },
  { code: 'SOURCING', name: '寻访阶段' },
  { code: 'INTERVIEW', name: '面试阶段' },
  { code: 'COMPENSATION', name: '定薪阶段' },
  { code: 'OFFER', name: '录用阶段' },
  { code: 'ONBOARDING', name: '入职阶段' },
  { code: 'ENGAGEMENT', name: '在岗阶段' },
  { code: 'OFFBOARDING', name: '离场阶段' }
]

const ROLE_KEYS = ['HR_ADMIN', 'HR', 'HIRING_MANAGER', 'INTERVIEWER', 'VENDOR', 'CANDIDATE']

// ---- 状态字典种子 ----
const SEED_STATE_DEFS = [
  // REQUISITION
  { id: 'sd-1001', entityType: 'REQUISITION', stateCode: 'DRAFT', stateName: '草稿', phase: 'REQUISITION', isInitial: 1, isFinal: 0, uiStyle: 'info', sortOrder: 1 },
  { id: 'sd-1002', entityType: 'REQUISITION', stateCode: 'PENDING_APPROVAL', stateName: '待审批', phase: 'REQUISITION', isInitial: 0, isFinal: 0, uiStyle: 'warning', sortOrder: 2 },
  { id: 'sd-1003', entityType: 'REQUISITION', stateCode: 'IN_PROGRESS', stateName: '进行中', phase: 'REQUISITION', isInitial: 0, isFinal: 0, uiStyle: 'success', sortOrder: 3 },
  { id: 'sd-1004', entityType: 'REQUISITION', stateCode: 'CLOSED', stateName: '已关闭', phase: 'REQUISITION', isInitial: 0, isFinal: 1, uiStyle: 'info', sortOrder: 4 },
  // CANDIDATE
  { id: 'sd-1301', entityType: 'CANDIDATE', stateCode: 'PENDING_SCREENING', stateName: '待需求负责人处理', phase: 'SOURCING', isInitial: 1, isFinal: 0, uiStyle: 'warning', sortOrder: 1 },
  { id: 'sd-1302', entityType: 'CANDIDATE', stateCode: 'PENDING_INTERVIEW', stateName: '待安排面试', phase: 'INTERVIEW', isInitial: 0, isFinal: 0, uiStyle: 'primary', sortOrder: 2 },
  { id: 'sd-1303', entityType: 'CANDIDATE', stateCode: 'FIRST_INTERVIEW', stateName: '一面', phase: 'INTERVIEW', isInitial: 0, isFinal: 0, uiStyle: 'primary', sortOrder: 3 },
  { id: 'sd-1304', entityType: 'CANDIDATE', stateCode: 'FINAL_INTERVIEW', stateName: '终面', phase: 'INTERVIEW', isInitial: 0, isFinal: 0, uiStyle: 'primary', sortOrder: 4 },
  { id: 'sd-1305', entityType: 'CANDIDATE', stateCode: 'PASSED', stateName: '通过', phase: 'INTERVIEW', isInitial: 0, isFinal: 1, uiStyle: 'success', sortOrder: 5 },
  { id: 'sd-1306', entityType: 'CANDIDATE', stateCode: 'REJECTED', stateName: '淘汰', phase: 'INTERVIEW', isInitial: 0, isFinal: 1, uiStyle: 'danger', sortOrder: 6 },
  { id: 'sd-1307', entityType: 'CANDIDATE', stateCode: 'ON_HOLD', stateName: '保留', phase: 'INTERVIEW', isInitial: 0, isFinal: 0, uiStyle: 'warning', sortOrder: 7 },
  // INTERVIEW_ROUND
  { id: 'sd-1401', entityType: 'INTERVIEW_ROUND', stateCode: 'PENDING_ARRANGE', stateName: '待安排', phase: 'INTERVIEW', isInitial: 1, isFinal: 0, uiStyle: 'info', sortOrder: 1 },
  { id: 'sd-1402', entityType: 'INTERVIEW_ROUND', stateCode: 'SCHEDULED', stateName: '待开始', phase: 'INTERVIEW', isInitial: 0, isFinal: 0, uiStyle: 'warning', sortOrder: 2 },
  { id: 'sd-1403', entityType: 'INTERVIEW_ROUND', stateCode: 'COMPLETED', stateName: '已完成', phase: 'INTERVIEW', isInitial: 0, isFinal: 1, uiStyle: 'success', sortOrder: 3 },
  { id: 'sd-1404', entityType: 'INTERVIEW_ROUND', stateCode: 'CANCELED', stateName: '已取消', phase: 'INTERVIEW', isInitial: 0, isFinal: 1, uiStyle: 'info', sortOrder: 4 },
  // COMPENSATION_DECISION
  { id: 'sd-1501', entityType: 'COMPENSATION_DECISION', stateCode: 'PENDING_PROOF', stateName: '待上传薪资流水', phase: 'COMPENSATION', isInitial: 1, isFinal: 0, uiStyle: 'warning', sortOrder: 1 },
  { id: 'sd-1502', entityType: 'COMPENSATION_DECISION', stateCode: 'PENDING_HR_DECIDE', stateName: '待HR定薪', phase: 'COMPENSATION', isInitial: 1, isFinal: 0, uiStyle: 'primary', sortOrder: 2 },
  { id: 'sd-1503', entityType: 'COMPENSATION_DECISION', stateCode: 'PENDING_LEADER_CONFIRM', stateName: '待领导确认', phase: 'COMPENSATION', isInitial: 0, isFinal: 0, uiStyle: 'warning', sortOrder: 3 },
  { id: 'sd-1504', entityType: 'COMPENSATION_DECISION', stateCode: 'PENDING_VENDOR_SYNC', stateName: '待同步供应商', phase: 'COMPENSATION', isInitial: 0, isFinal: 0, uiStyle: 'warning', sortOrder: 4 },
  { id: 'sd-1505', entityType: 'COMPENSATION_DECISION', stateCode: 'VENDOR_NEGOTIATING', stateName: '供应商谈薪中', phase: 'COMPENSATION', isInitial: 0, isFinal: 0, uiStyle: 'primary', sortOrder: 5 },
  { id: 'sd-1506', entityType: 'COMPENSATION_DECISION', stateCode: 'HR_NEGOTIATING', stateName: 'HR谈薪中', phase: 'COMPENSATION', isInitial: 0, isFinal: 0, uiStyle: 'primary', sortOrder: 6 },
  { id: 'sd-1507', entityType: 'COMPENSATION_DECISION', stateCode: 'PENDING_CANDIDATE_CONFIRM', stateName: '待候选人确认', phase: 'COMPENSATION', isInitial: 0, isFinal: 0, uiStyle: 'warning', sortOrder: 7 },
  { id: 'sd-1508', entityType: 'COMPENSATION_DECISION', stateCode: 'NEGOTIATION_FAILED', stateName: '谈薪失败待重议', phase: 'COMPENSATION', isInitial: 0, isFinal: 1, uiStyle: 'danger', sortOrder: 8 },
  // OFFER
  { id: 'sd-1601', entityType: 'OFFER', stateCode: 'PENDING_APPROVAL', stateName: '待审批', phase: 'OFFER', isInitial: 1, isFinal: 0, uiStyle: 'warning', sortOrder: 1 },
  { id: 'sd-1602', entityType: 'OFFER', stateCode: 'PENDING_ACCEPT', stateName: '待接受', phase: 'OFFER', isInitial: 0, isFinal: 0, uiStyle: 'primary', sortOrder: 2 },
  { id: 'sd-1603', entityType: 'OFFER', stateCode: 'ACCEPTED', stateName: '已接受', phase: 'OFFER', isInitial: 0, isFinal: 1, uiStyle: 'success', sortOrder: 3 },
  { id: 'sd-1604', entityType: 'OFFER', stateCode: 'CLOSED', stateName: '关闭', phase: 'OFFER', isInitial: 0, isFinal: 1, uiStyle: 'info', sortOrder: 4 },
  // ONBOARDING_PACKAGE
  { id: 'sd-1701', entityType: 'ONBOARDING_PACKAGE', stateCode: 'PENDING_DOCS', stateName: '待补件', phase: 'ONBOARDING', isInitial: 1, isFinal: 0, uiStyle: 'warning', sortOrder: 1 },
  { id: 'sd-1702', entityType: 'ONBOARDING_PACKAGE', stateCode: 'PENDING_REVIEW', stateName: '待审核', phase: 'ONBOARDING', isInitial: 0, isFinal: 0, uiStyle: 'primary', sortOrder: 2 },
  { id: 'sd-1703', entityType: 'ONBOARDING_PACKAGE', stateCode: 'APPROVED', stateName: '已通过', phase: 'ONBOARDING', isInitial: 0, isFinal: 0, uiStyle: 'success', sortOrder: 3 },
  { id: 'sd-1704', entityType: 'ONBOARDING_PACKAGE', stateCode: 'ONBOARDING_STARTED', stateName: '已发起', phase: 'ONBOARDING', isInitial: 0, isFinal: 0, uiStyle: 'primary', sortOrder: 4 },
  { id: 'sd-1705', entityType: 'ONBOARDING_PACKAGE', stateCode: 'ONBOARDED', stateName: '已入职', phase: 'ONBOARDING', isInitial: 0, isFinal: 1, uiStyle: 'success', sortOrder: 5 },
  // ENGAGEMENT
  { id: 'sd-1801', entityType: 'ENGAGEMENT', stateCode: 'ACTIVE', stateName: '在岗', phase: 'ENGAGEMENT', isInitial: 1, isFinal: 0, uiStyle: 'success', sortOrder: 1 },
  { id: 'sd-1802', entityType: 'ENGAGEMENT', stateCode: 'LEFT', stateName: '离职', phase: 'ENGAGEMENT', isInitial: 0, isFinal: 1, uiStyle: 'info', sortOrder: 2 }
]

// ---- 流程定义种子 ----
const SEED_WORKFLOW_DEFS = [
  { id: 'wf-3001', entityType: 'CANDIDATE', variantCode: 'DIRECT_HIRE', variantName: '正编应聘流程', version: 1, status: 'RUNNING', description: '正编路径：简历→初筛→一面→终面→定薪→录用→入职', isDefault: 1 },
  { id: 'wf-3002', entityType: 'CANDIDATE', variantCode: 'OUTSOURCE', variantName: '外包应聘流程', version: 1, status: 'RUNNING', description: '外包路径：含供应商上传薪资流水、供应商谈薪等额外节点', isDefault: 0 },
  { id: 'wf-3003', entityType: 'REQUISITION', variantCode: 'DEFAULT', variantName: '招聘需求流程', version: 1, status: 'RUNNING', description: '需求提出→审批→发布→寻访', isDefault: 1 },
  { id: 'wf-3004', entityType: 'COMPENSATION_DECISION', variantCode: 'SENIOR', variantName: '资深岗定薪流程', version: 1, status: 'RUNNING', description: '资深岗(M5+/P6+)需额外CTO审批节点', isDefault: 0 }
]

// ---- 流程节点种子（应聘全流程）----
const SEED_WORKFLOW_NODES = [
  // 正编路径 wf-3001
  { id: 'wn-4001', workflowId: 'wf-3001', nodeCode: 'RESUME_INTAKE', nodeName: '简历入库', phase: 'SOURCING', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 10, actionCode: 'CREATE_APPLICATION', actionLabel: '收录简历', actionPath: '/applications/:id', slaHours: 24, completionDesc: '候选人形成应聘记录', description: '人选进入系统的起点' },
  { id: 'wn-4002', workflowId: 'wf-3001', nodeCode: 'SCREENING', nodeName: '初筛确认', phase: 'SOURCING', roleKey: 'HIRING_MANAGER', isRequired: 1, isEnabled: 1, sortOrder: 20, actionCode: 'SCREEN_PASS', actionLabel: '初筛通过', actionPath: '/applications/:id', slaHours: 24, completionDesc: '形成通过或淘汰结论', description: '完成岗位匹配度判断' },
  { id: 'wn-4003', workflowId: 'wf-3001', nodeCode: 'ARRANGE_FIRST', nodeName: '安排一面', phase: 'INTERVIEW', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 30, actionCode: 'ARRANGE_FIRST', actionLabel: '安排一面', actionPath: '/applications/:id', slaHours: 48, completionDesc: '一面任务创建成功', description: '正式送入面试流程' },
  { id: 'wn-4004', workflowId: 'wf-3001', nodeCode: 'FIRST_FEEDBACK', nodeName: '一面反馈', phase: 'INTERVIEW', roleKey: 'INTERVIEWER', isRequired: 1, isEnabled: 1, sortOrder: 40, actionCode: 'SUBMIT_FEEDBACK', actionLabel: '提交反馈', actionPath: '/applications/:id', slaHours: 24, completionDesc: '一面反馈已提交', description: '录入结构化面试评价' },
  { id: 'wn-4005', workflowId: 'wf-3001', nodeCode: 'FIRST_CONCLUSION', nodeName: '一面结论确认', phase: 'INTERVIEW', roleKey: 'HIRING_MANAGER', isRequired: 1, isEnabled: 1, sortOrder: 50, actionCode: 'FIRST_PASS', actionLabel: '确认结论', actionPath: '/applications/:id', slaHours: 24, completionDesc: '一面结论明确', description: '决定是否进入终面' },
  { id: 'wn-4006', workflowId: 'wf-3001', nodeCode: 'ARRANGE_FINAL', nodeName: '安排终面', phase: 'INTERVIEW', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 60, actionCode: 'ARRANGE_FINAL', actionLabel: '安排终面', actionPath: '/applications/:id', slaHours: 48, completionDesc: '终面任务创建成功', description: '安排终面时间与面试官' },
  { id: 'wn-4007', workflowId: 'wf-3001', nodeCode: 'FINAL_FEEDBACK', nodeName: '终面反馈', phase: 'INTERVIEW', roleKey: 'INTERVIEWER', isRequired: 1, isEnabled: 1, sortOrder: 70, actionCode: 'SUBMIT_FEEDBACK', actionLabel: '提交反馈', actionPath: '/applications/:id', slaHours: 24, completionDesc: '终面反馈已提交', description: '录入终面评价' },
  { id: 'wn-4008', workflowId: 'wf-3001', nodeCode: 'FINAL_CONCLUSION', nodeName: '用人部门确认面试结果', phase: 'INTERVIEW', roleKey: 'HIRING_MANAGER', isRequired: 1, isEnabled: 1, sortOrder: 80, actionCode: 'FINAL_PASS', actionLabel: '确认通过', actionPath: '/applications/:id', slaHours: 24, completionDesc: '形成录用意见+建议薪资+分组', description: '综合评价/分配到组/建议薪资' },
  { id: 'wn-4009', workflowId: 'wf-3001', nodeCode: 'HR_COMPENSATION', nodeName: 'HR定薪', phase: 'COMPENSATION', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 110, actionCode: 'SUBMIT_PROPOSAL', actionLabel: '提交定薪方案', actionPath: '/salary-board/:id', slaHours: 48, completionDesc: '形成拟定薪资方案', description: 'HR根据建议薪资形成方案' },
  { id: 'wn-4010', workflowId: 'wf-3001', nodeCode: 'LEADER_CONFIRM', nodeName: '确认谈薪基准', phase: 'COMPENSATION', roleKey: 'HIRING_MANAGER', isRequired: 1, isEnabled: 1, sortOrder: 120, actionCode: 'CONFIRM', actionLabel: '确认基准', actionPath: '/salary-board/:id', slaHours: 24, completionDesc: '谈薪基准已确认', description: '业务领导确认后进入谈薪' },
  { id: 'wn-4011', workflowId: 'wf-3001', nodeCode: 'HR_NEGOTIATION', nodeName: '谈薪推进', phase: 'COMPENSATION', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 130, actionCode: 'NEGOTIATE_SUCCESS', actionLabel: '推进谈薪', actionPath: '/salary-board/:id', slaHours: 48, completionDesc: '谈薪成功或失败已明确', description: 'HR与候选人谈薪' },
  { id: 'wn-4012', workflowId: 'wf-3001', nodeCode: 'ACCEPT_CONFIRM', nodeName: '接受确认', phase: 'OFFER', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 140, actionCode: 'ACCEPT', actionLabel: '确认接受', actionPath: '/offers/:id', slaHours: 72, completionDesc: '接受结果明确', description: '确认接受或拒绝录用' },
  { id: 'wn-4013', workflowId: 'wf-3001', nodeCode: 'ONBOARDING_DOCS', nodeName: '入职资料', phase: 'ONBOARDING', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 150, actionCode: 'SUBMIT_REVIEW', actionLabel: '提交资料', actionPath: '/onboarding/:id', slaHours: 72, completionDesc: '资料审核通过', description: '上传资料/审核/补件' },
  { id: 'wn-4014', workflowId: 'wf-3001', nodeCode: 'START_ONBOARDING', nodeName: '发起入职', phase: 'ONBOARDING', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 160, actionCode: 'START_ONBOARDING', actionLabel: '发起入职', actionPath: '/onboarding/:id', slaHours: 24, completionDesc: '入职办理已发起', description: '发起入职等待到岗' },
  { id: 'wn-4015', workflowId: 'wf-3001', nodeCode: 'COMPLETE', nodeName: '录用完成', phase: 'ONBOARDING', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 170, actionCode: 'COMPLETE_ONBOARDING', actionLabel: '标记完成', actionPath: '/onboarding/:id', slaHours: 24, completionDesc: '人选进入最终完成态', description: '流程终点' },
  // 外包路径 wf-3002（额外节点：NOTIFY_VENDOR + PROOF_UPLOAD）
  { id: 'wn-4101', workflowId: 'wf-3002', nodeCode: 'RESUME_INTAKE', nodeName: '简历入库', phase: 'SOURCING', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 10, actionCode: 'CREATE_APPLICATION', actionLabel: '收录简历', actionPath: '/applications/:id', slaHours: 24, completionDesc: '候选人形成应聘记录', description: '人选进入系统的起点' },
  { id: 'wn-4102', workflowId: 'wf-3002', nodeCode: 'SCREENING', nodeName: '初筛确认', phase: 'SOURCING', roleKey: 'HIRING_MANAGER', isRequired: 1, isEnabled: 1, sortOrder: 20, actionCode: 'SCREEN_PASS', actionLabel: '初筛通过', actionPath: '/applications/:id', slaHours: 24, completionDesc: '形成通过或淘汰结论', description: '完成岗位匹配度判断' },
  { id: 'wn-4103', workflowId: 'wf-3002', nodeCode: 'ARRANGE_FIRST', nodeName: '安排一面', phase: 'INTERVIEW', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 30, actionCode: 'ARRANGE_FIRST', actionLabel: '安排一面', actionPath: '/applications/:id', slaHours: 48, completionDesc: '一面任务创建成功', description: '正式送入面试流程' },
  { id: 'wn-4104', workflowId: 'wf-3002', nodeCode: 'FIRST_FEEDBACK', nodeName: '一面反馈', phase: 'INTERVIEW', roleKey: 'INTERVIEWER', isRequired: 1, isEnabled: 1, sortOrder: 40, actionCode: 'SUBMIT_FEEDBACK', actionLabel: '提交反馈', actionPath: '/applications/:id', slaHours: 24, completionDesc: '一面反馈已提交', description: '录入结构化面试评价' },
  { id: 'wn-4105', workflowId: 'wf-3002', nodeCode: 'FIRST_CONCLUSION', nodeName: '一面结论确认', phase: 'INTERVIEW', roleKey: 'HIRING_MANAGER', isRequired: 1, isEnabled: 1, sortOrder: 50, actionCode: 'FIRST_PASS', actionLabel: '确认结论', actionPath: '/applications/:id', slaHours: 24, completionDesc: '一面结论明确', description: '决定是否进入终面' },
  { id: 'wn-4106', workflowId: 'wf-3002', nodeCode: 'ARRANGE_FINAL', nodeName: '安排终面', phase: 'INTERVIEW', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 60, actionCode: 'ARRANGE_FINAL', actionLabel: '安排终面', actionPath: '/applications/:id', slaHours: 48, completionDesc: '终面任务创建成功', description: '安排终面时间与面试官' },
  { id: 'wn-4107', workflowId: 'wf-3002', nodeCode: 'FINAL_FEEDBACK', nodeName: '终面反馈', phase: 'INTERVIEW', roleKey: 'INTERVIEWER', isRequired: 1, isEnabled: 1, sortOrder: 70, actionCode: 'SUBMIT_FEEDBACK', actionLabel: '提交反馈', actionPath: '/applications/:id', slaHours: 24, completionDesc: '终面反馈已提交', description: '录入终面评价' },
  { id: 'wn-4108', workflowId: 'wf-3002', nodeCode: 'FINAL_CONCLUSION', nodeName: '用人部门确认面试结果', phase: 'INTERVIEW', roleKey: 'HIRING_MANAGER', isRequired: 1, isEnabled: 1, sortOrder: 80, actionCode: 'FINAL_PASS', actionLabel: '确认通过', actionPath: '/applications/:id', slaHours: 24, completionDesc: '形成录用意见+建议薪资+分组', description: '综合评价/分配到组/建议薪资' },
  { id: 'wn-4109', workflowId: 'wf-3002', nodeCode: 'NOTIFY_VENDOR', nodeName: '通知外包单位', phase: 'COMPENSATION', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 90, actionCode: 'SYNC_VENDOR', actionLabel: '同步供应商', actionPath: '/role-workbench', slaHours: 24, completionDesc: '供应商收到待办', description: '同步供应商协同任务' },
  { id: 'wn-4110', workflowId: 'wf-3002', nodeCode: 'PROOF_UPLOAD', nodeName: '薪资流水上传', phase: 'COMPENSATION', roleKey: 'VENDOR', isRequired: 1, isEnabled: 1, sortOrder: 100, actionCode: 'UPLOAD_PROOF', actionLabel: '上传流水', actionPath: '/role-workbench', slaHours: 48, completionDesc: 'HR确认薪资流水可用于定薪', description: '供应商上传薪资流水/社保/公积金' },
  { id: 'wn-4111', workflowId: 'wf-3002', nodeCode: 'HR_COMPENSATION', nodeName: 'HR定薪', phase: 'COMPENSATION', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 110, actionCode: 'SUBMIT_PROPOSAL', actionLabel: '提交定薪方案', actionPath: '/salary-board/:id', slaHours: 48, completionDesc: '形成拟定薪资方案', description: 'HR根据流水材料形成方案' },
  { id: 'wn-4112', workflowId: 'wf-3002', nodeCode: 'LEADER_CONFIRM', nodeName: '确认谈薪基准', phase: 'COMPENSATION', roleKey: 'HIRING_MANAGER', isRequired: 1, isEnabled: 1, sortOrder: 120, actionCode: 'CONFIRM', actionLabel: '确认基准', actionPath: '/salary-board/:id', slaHours: 24, completionDesc: '谈薪基准已确认', description: '业务领导确认后同步供应商' },
  { id: 'wn-4113', workflowId: 'wf-3002', nodeCode: 'VENDOR_NEGOTIATION', nodeName: '谈薪推进', phase: 'COMPENSATION', roleKey: 'VENDOR', isRequired: 1, isEnabled: 1, sortOrder: 130, actionCode: 'NEGOTIATE_SUCCESS', actionLabel: '推进谈薪', actionPath: '/role-workbench', slaHours: 48, completionDesc: '谈薪成功或失败已明确', description: '供应商谈薪并回写结果' },
  { id: 'wn-4114', workflowId: 'wf-3002', nodeCode: 'ACCEPT_CONFIRM', nodeName: '接受确认', phase: 'OFFER', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 140, actionCode: 'ACCEPT', actionLabel: '确认接受', actionPath: '/offers/:id', slaHours: 72, completionDesc: '接受结果明确', description: '确认接受或拒绝录用' },
  { id: 'wn-4115', workflowId: 'wf-3002', nodeCode: 'ONBOARDING_DOCS', nodeName: '入职资料', phase: 'ONBOARDING', roleKey: 'VENDOR', isRequired: 1, isEnabled: 1, sortOrder: 150, actionCode: 'SUBMIT_REVIEW', actionLabel: '提交资料', actionPath: '/onboarding/:id', slaHours: 72, completionDesc: '资料审核通过', description: '供应商/HR上传资料/审核/补件' },
  { id: 'wn-4116', workflowId: 'wf-3002', nodeCode: 'START_ONBOARDING', nodeName: '发起入职', phase: 'ONBOARDING', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 160, actionCode: 'START_ONBOARDING', actionLabel: '发起入职', actionPath: '/onboarding/:id', slaHours: 24, completionDesc: '入职办理已发起', description: '发起入职等待到岗' },
  { id: 'wn-4117', workflowId: 'wf-3002', nodeCode: 'COMPLETE', nodeName: '录用完成', phase: 'ONBOARDING', roleKey: 'HR', isRequired: 1, isEnabled: 1, sortOrder: 170, actionCode: 'COMPLETE_ONBOARDING', actionLabel: '标记完成', actionPath: '/onboarding/:id', slaHours: 24, completionDesc: '人选进入最终完成态', description: '流程终点' }
]

// ---- 流转规则种子 ----
const SEED_STATE_TRANSITIONS = [
  // REQUISITION
  { id: 'tr-2001', entityType: 'REQUISITION', workflowId: null, fromState: 'DRAFT', toState: 'PENDING_APPROVAL', actionCode: 'SUBMIT_APPROVAL', actionLabel: '提交审批', guardExpr: null, allowedRoles: ['HIRING_MANAGER', 'HR'], priority: 0 },
  { id: 'tr-2002', entityType: 'REQUISITION', workflowId: null, fromState: 'PENDING_APPROVAL', toState: 'IN_PROGRESS', actionCode: 'APPROVE', actionLabel: '审批通过', guardExpr: null, allowedRoles: ['HR_ADMIN', 'HR'], priority: 0 },
  { id: 'tr-2003', entityType: 'REQUISITION', workflowId: null, fromState: 'PENDING_APPROVAL', toState: 'DRAFT', actionCode: 'REJECT', actionLabel: '审批驳回', guardExpr: null, allowedRoles: ['HR_ADMIN', 'HR'], priority: 0 },
  { id: 'tr-2004', entityType: 'REQUISITION', workflowId: null, fromState: 'IN_PROGRESS', toState: 'CLOSED', actionCode: 'CLOSE', actionLabel: '关闭需求', guardExpr: null, allowedRoles: ['HR_ADMIN', 'HR'], priority: 0 },
  // CANDIDATE
  { id: 'tr-2301', entityType: 'CANDIDATE', workflowId: null, fromState: 'PENDING_SCREENING', toState: 'PENDING_INTERVIEW', actionCode: 'SCREEN_PASS', actionLabel: '初筛通过', guardExpr: null, allowedRoles: ['HIRING_MANAGER', 'HR'], priority: 0 },
  { id: 'tr-2302', entityType: 'CANDIDATE', workflowId: null, fromState: 'PENDING_SCREENING', toState: 'REJECTED', actionCode: 'SCREEN_REJECT', actionLabel: '初筛淘汰', guardExpr: null, allowedRoles: ['HIRING_MANAGER', 'HR'], priority: 0 },
  { id: 'tr-2303', entityType: 'CANDIDATE', workflowId: null, fromState: 'PENDING_INTERVIEW', toState: 'FIRST_INTERVIEW', actionCode: 'ARRANGE_FIRST', actionLabel: '安排一面', guardExpr: null, allowedRoles: ['HR', 'HIRING_MANAGER'], priority: 0 },
  { id: 'tr-2304', entityType: 'CANDIDATE', workflowId: null, fromState: 'FIRST_INTERVIEW', toState: 'FINAL_INTERVIEW', actionCode: 'FIRST_PASS', actionLabel: '一面通过', guardExpr: null, allowedRoles: ['HIRING_MANAGER'], priority: 0 },
  { id: 'tr-2305', entityType: 'CANDIDATE', workflowId: null, fromState: 'FIRST_INTERVIEW', toState: 'REJECTED', actionCode: 'FIRST_REJECT', actionLabel: '一面淘汰', guardExpr: null, allowedRoles: ['HIRING_MANAGER'], priority: 0 },
  { id: 'tr-2307', entityType: 'CANDIDATE', workflowId: null, fromState: 'FINAL_INTERVIEW', toState: 'PASSED', actionCode: 'FINAL_PASS', actionLabel: '终面通过', guardExpr: null, allowedRoles: ['HIRING_MANAGER'], priority: 0 },
  { id: 'tr-2308', entityType: 'CANDIDATE', workflowId: null, fromState: 'FINAL_INTERVIEW', toState: 'REJECTED', actionCode: 'FINAL_REJECT', actionLabel: '终面淘汰', guardExpr: null, allowedRoles: ['HIRING_MANAGER'], priority: 0 },
  { id: 'tr-2309', entityType: 'CANDIDATE', workflowId: null, fromState: 'PASSED', toState: 'REJECTED', actionCode: 'REJECT', actionLabel: '淘汰', guardExpr: null, allowedRoles: ['HR', 'HIRING_MANAGER'], priority: 0 },
  // INTERVIEW_ROUND
  { id: 'tr-2401', entityType: 'INTERVIEW_ROUND', workflowId: null, fromState: 'PENDING_ARRANGE', toState: 'SCHEDULED', actionCode: 'ARRANGE', actionLabel: '安排面试', guardExpr: null, allowedRoles: ['HR', 'HIRING_MANAGER'], priority: 0 },
  { id: 'tr-2402', entityType: 'INTERVIEW_ROUND', workflowId: null, fromState: 'SCHEDULED', toState: 'COMPLETED', actionCode: 'COMPLETE', actionLabel: '完成面试', guardExpr: null, allowedRoles: ['INTERVIEWER', 'HR'], priority: 0 },
  { id: 'tr-2403', entityType: 'INTERVIEW_ROUND', workflowId: null, fromState: 'SCHEDULED', toState: 'CANCELED', actionCode: 'CANCEL', actionLabel: '取消', guardExpr: null, allowedRoles: ['HR', 'HIRING_MANAGER'], priority: 0 },
  // COMPENSATION_DECISION（含守卫分支）
  { id: 'tr-2501', entityType: 'COMPENSATION_DECISION', workflowId: null, fromState: 'PENDING_PROOF', toState: 'PENDING_HR_DECIDE', actionCode: 'UPLOAD_PROOF', actionLabel: '上传薪资流水', guardExpr: "ctx.employmentType == 'OUTSOURCE'", allowedRoles: ['VENDOR', 'HR'], priority: 0 },
  { id: 'tr-2502', entityType: 'COMPENSATION_DECISION', workflowId: null, fromState: 'PENDING_HR_DECIDE', toState: 'PENDING_LEADER_CONFIRM', actionCode: 'SUBMIT_PROPOSAL', actionLabel: '提交定薪方案', guardExpr: null, allowedRoles: ['HR'], priority: 0 },
  { id: 'tr-2503', entityType: 'COMPENSATION_DECISION', workflowId: null, fromState: 'PENDING_LEADER_CONFIRM', toState: 'PENDING_VENDOR_SYNC', actionCode: 'CONFIRM', actionLabel: '确认谈薪基准', guardExpr: "ctx.employmentType == 'OUTSOURCE'", allowedRoles: ['HIRING_MANAGER'], priority: 0 },
  { id: 'tr-2504', entityType: 'COMPENSATION_DECISION', workflowId: null, fromState: 'PENDING_LEADER_CONFIRM', toState: 'HR_NEGOTIATING', actionCode: 'CONFIRM', actionLabel: '确认谈薪基准', guardExpr: "ctx.employmentType == 'DIRECT_HIRE'", allowedRoles: ['HIRING_MANAGER'], priority: 0 },
  { id: 'tr-2505', entityType: 'COMPENSATION_DECISION', workflowId: null, fromState: 'PENDING_VENDOR_SYNC', toState: 'VENDOR_NEGOTIATING', actionCode: 'SYNC_VENDOR', actionLabel: '同步供应商', guardExpr: "ctx.employmentType == 'OUTSOURCE'", allowedRoles: ['HR'], priority: 0 },
  { id: 'tr-2506', entityType: 'COMPENSATION_DECISION', workflowId: null, fromState: 'VENDOR_NEGOTIATING', toState: 'PENDING_CANDIDATE_CONFIRM', actionCode: 'NEGOTIATE_SUCCESS', actionLabel: '谈薪成功', guardExpr: null, allowedRoles: ['VENDOR', 'HR'], priority: 0 },
  { id: 'tr-2507', entityType: 'COMPENSATION_DECISION', workflowId: null, fromState: 'VENDOR_NEGOTIATING', toState: 'NEGOTIATION_FAILED', actionCode: 'NEGOTIATE_FAIL', actionLabel: '谈薪失败', guardExpr: null, allowedRoles: ['VENDOR', 'HR'], priority: 0 },
  { id: 'tr-2508', entityType: 'COMPENSATION_DECISION', workflowId: null, fromState: 'HR_NEGOTIATING', toState: 'PENDING_CANDIDATE_CONFIRM', actionCode: 'NEGOTIATE_SUCCESS', actionLabel: '谈薪成功', guardExpr: null, allowedRoles: ['HR'], priority: 0 },
  { id: 'tr-2509', entityType: 'COMPENSATION_DECISION', workflowId: null, fromState: 'HR_NEGOTIATING', toState: 'NEGOTIATION_FAILED', actionCode: 'NEGOTIATE_FAIL', actionLabel: '谈薪失败', guardExpr: null, allowedRoles: ['HR'], priority: 0 },
  // OFFER
  { id: 'tr-2601', entityType: 'OFFER', workflowId: null, fromState: 'PENDING_APPROVAL', toState: 'PENDING_ACCEPT', actionCode: 'APPROVE', actionLabel: '审批通过', guardExpr: null, allowedRoles: ['HR_ADMIN', 'HR'], priority: 0 },
  { id: 'tr-2602', entityType: 'OFFER', workflowId: null, fromState: 'PENDING_ACCEPT', toState: 'ACCEPTED', actionCode: 'ACCEPT', actionLabel: '接受录用', guardExpr: null, allowedRoles: ['HR', 'HIRING_MANAGER'], priority: 0 },
  { id: 'tr-2603', entityType: 'OFFER', workflowId: null, fromState: 'PENDING_ACCEPT', toState: 'CLOSED', actionCode: 'REJECT', actionLabel: '拒绝录用', guardExpr: null, allowedRoles: ['HR', 'HIRING_MANAGER'], priority: 0 },
  // ONBOARDING_PACKAGE
  { id: 'tr-2701', entityType: 'ONBOARDING_PACKAGE', workflowId: null, fromState: 'PENDING_DOCS', toState: 'PENDING_REVIEW', actionCode: 'SUBMIT_REVIEW', actionLabel: '提交审核', guardExpr: null, allowedRoles: ['HR', 'VENDOR'], priority: 0 },
  { id: 'tr-2702', entityType: 'ONBOARDING_PACKAGE', workflowId: null, fromState: 'PENDING_REVIEW', toState: 'APPROVED', actionCode: 'REVIEW_PASS_ALL', actionLabel: '审核通过', guardExpr: null, allowedRoles: ['HR'], priority: 0 },
  { id: 'tr-2703', entityType: 'ONBOARDING_PACKAGE', workflowId: null, fromState: 'PENDING_REVIEW', toState: 'PENDING_DOCS', actionCode: 'REVIEW_REJECT', actionLabel: '审核驳回', guardExpr: null, allowedRoles: ['HR'], priority: 0 },
  { id: 'tr-2704', entityType: 'ONBOARDING_PACKAGE', workflowId: null, fromState: 'APPROVED', toState: 'ONBOARDING_STARTED', actionCode: 'START_ONBOARDING', actionLabel: '发起入职', guardExpr: null, allowedRoles: ['HR'], priority: 0 },
  { id: 'tr-2705', entityType: 'ONBOARDING_PACKAGE', workflowId: null, fromState: 'ONBOARDING_STARTED', toState: 'ONBOARDED', actionCode: 'COMPLETE_ONBOARDING', actionLabel: '完成入职', guardExpr: null, allowedRoles: ['HR'], priority: 0 },
  // ENGAGEMENT
  { id: 'tr-2801', entityType: 'ENGAGEMENT', workflowId: null, fromState: 'ACTIVE', toState: 'LEFT', actionCode: 'OFFBOARD', actionLabel: '离场', guardExpr: null, allowedRoles: ['HR'], priority: 0 }
]

let nodeIdSeq = 5000
let workflowIdSeq = 5000
let stateIdSeq = 5000
let transitionIdSeq = 5000

function nextNodeId() { return 'wn-' + (++nodeIdSeq) }
function nextWorkflowId() { return 'wf-' + (++workflowIdSeq) }
function nextStateId() { return 'sd-' + (++stateIdSeq) }
function nextTransitionId() { return 'tr-' + (++transitionIdSeq) }

function nowISO() { return new Date().toISOString() }

/**
 * 简易守卫表达式评估器(前端版)
 * 支持: ctx.xxx == 'VALUE' / ctx.xxx != 'VALUE'
 */
function evaluateGuard(expr, context) {
  if (!expr || !expr.trim()) return { passed: true }
  try {
    const ctx = context || {}
    // 替换 ctx.xxx 为 context.xxx
    const jsExpr = expr.replace(/ctx\./g, 'ctx.')
    // eslint-disable-next-line no-new-func
    const fn = new Function('ctx', 'return (' + jsExpr + ')')
    const result = fn(ctx)
    return { passed: !!result, reason: result ? null : '守卫条件不满足: ' + expr }
  } catch (e) {
    return { passed: false, reason: '守卫表达式解析失败: ' + e.message }
  }
}

export const useWorkflowStore = defineStore('workflow', {
  state: () => ({
    entityTypes: ENTITY_TYPES,
    phases: PHASES,
    roleKeys: ROLE_KEYS,
    stateDefs: [...SEED_STATE_DEFS],
    workflowDefs: [...SEED_WORKFLOW_DEFS],
    workflowNodes: [...SEED_WORKFLOW_NODES],
    stateTransitions: [...SEED_STATE_TRANSITIONS],
    processInstances: [],
    stateHistories: []
  }),

  getters: {
    // ---- 状态字典查询 ----
    stateDefsByEntity: (state) => (entityType) => {
      return state.stateDefs
        .filter((s) => s.entityType === entityType)
        .sort((a, b) => a.sortOrder - b.sortOrder)
    },
    stateDefByCode: (state) => (entityType, stateCode) => {
      return state.stateDefs.find((s) => s.entityType === entityType && s.stateCode === stateCode) || null
    },
    initialStateCode: (state) => (entityType) => {
      const def = state.stateDefs.find((s) => s.entityType === entityType && s.isInitial === 1)
      return def ? def.stateCode : null
    },

    // ---- 流程定义查询 ----
    workflowDefsByEntity: (state) => (entityType) => {
      return state.workflowDefs.filter((w) => w.entityType === entityType)
    },
    defaultWorkflowDef: (state) => (entityType) => {
      return state.workflowDefs.find((w) => w.entityType === entityType && w.isDefault === 1) || null
    },
    workflowDefById: (state) => (id) => {
      return state.workflowDefs.find((w) => w.id === id) || null
    },

    // ---- 流程节点查询 ----
    nodesByWorkflow: (state) => (workflowId) => {
      return state.workflowNodes
        .filter((n) => n.workflowId === workflowId && n.isEnabled === 1)
        .sort((a, b) => a.sortOrder - b.sortOrder)
    },
    allNodesByWorkflow: (state) => (workflowId) => {
      return state.workflowNodes
        .filter((n) => n.workflowId === workflowId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
    },
    firstNodeOfWorkflow: (state) => (workflowId) => {
      const nodes = state.workflowNodes
        .filter((n) => n.workflowId === workflowId && n.isEnabled === 1)
        .sort((a, b) => a.sortOrder - b.sortOrder)
      return nodes[0] || null
    },

    // ---- 流转规则查询 ----
    transitionsByFromState: (state) => (entityType, fromState) => {
      return state.stateTransitions.filter(
        (t) => t.entityType === entityType && t.fromState === fromState && t.isEnabled !== 0
      )
    },
    findTransitions: (state) => (entityType, fromState, actionCode, workflowId) => {
      return state.stateTransitions.filter((t) => {
        if (t.entityType !== entityType || t.fromState !== fromState || t.actionCode !== actionCode) return false
        if (t.isEnabled === 0) return false
        // workflowId 绑定的规则优先，其次通用规则(workflowId === null)
        return t.workflowId === workflowId || t.workflowId === null
      }).sort((a, b) => {
        // workflowId 匹配的优先级高于 null
        if (a.workflowId === workflowId && b.workflowId !== workflowId) return -1
        if (b.workflowId === workflowId && a.workflowId !== workflowId) return 1
        return b.priority - a.priority
      })
    },

    // ---- 流程实例查询 ----
    processInstByEntity: (state) => (entityType, entityId) => {
      return state.processInstances.find(
        (p) => p.entityType === entityType && p.entityId === entityId
      ) || null
    },
    historyByEntity: (state) => (entityType, entityId) => {
      return state.stateHistories
        .filter((h) => h.entityType === entityType && h.entityId === entityId)
        .sort((a, b) => new Date(a.occurredAt) - new Date(b.occurredAt))
    }
  },

  actions: {
    // ==================== 状态机引擎核心 ====================

    /**
     * 统一状态流转入口
     * @param {string} entityType 实体类型
     * @param {string|number} entityId 实体ID
     * @param {string} actionCode 动作编码
     * @param {Object} operator 操作人 {userId, userName, roles:[]}
     * @param {Object} params 业务参数(含守卫求值上下文)
     * @returns {Object} {success, newState, newNodeCode, nextActions, error}
     */
    transition(entityType, entityId, actionCode, operator, params = {}) {
      const demoStore = useDemoStore()

      // Step 1: 加载流程实例
      let inst = this.processInstByEntity(entityType, entityId)
      if (!inst) {
        return { success: false, errorCode: 'PROCESS_NOT_FOUND', error: '实体未启动流程' }
      }

      const fromState = inst.currentState
      const fromStateDef = this.stateDefByCode(entityType, fromState)
      if (fromStateDef && fromStateDef.isFinal === 1) {
        return { success: false, errorCode: 'ALREADY_FINAL', error: `当前状态[${fromStateDef.stateName}]为终态` }
      }

      // Step 2: 查找流转规则
      const candidates = this.findTransitions(entityType, fromState, actionCode, inst.workflowId)
      if (!candidates.length) {
        return { success: false, errorCode: 'TRANSITION_NOT_FOUND', error: `未找到流转规则: ${fromState} + ${actionCode}` }
      }

      let matched = null
      let guardFailReason = null

      for (const t of candidates) {
        // Step 3: 角色校验
        if (t.allowedRoles && t.allowedRoles.length) {
          if (!operator.roles.some((r) => t.allowedRoles.includes(r))) continue
        }

        // Step 4: 守卫评估
        if (t.guardExpr && t.guardExpr.trim()) {
          const evalCtx = { ...params, ...(params.ctx || {}) }
          const gr = evaluateGuard(t.guardExpr, evalCtx)
          if (!gr.passed) {
            guardFailReason = gr.reason
            continue
          }
        }

        matched = t
        break
      }

      if (!matched) {
        if (guardFailReason) {
          return { success: false, errorCode: 'GUARD_FAILED', error: guardFailReason }
        }
        return { success: false, errorCode: 'ROLE_DENIED', error: '当前角色无权执行此操作' }
      }

      // Step 5: 执行流转(更新实例状态+当前节点)
      const toState = matched.toState
      const toStateDef = this.stateDefByCode(entityType, toState)

      // 查找下一节点(通过 actionCode 匹配节点)
      const nextNode = this.workflowNodes.find(
        (n) => n.workflowId === inst.workflowId && n.actionCode === actionCode && n.isEnabled === 1
      ) || null

      inst.currentState = toState
      inst.currentNodeCode = nextNode ? nextNode.nodeCode : inst.currentNodeCode
      inst.currentNodeId = nextNode ? nextNode.id : inst.currentNodeId
      inst.updatedAt = nowISO()

      // Step 6: 写入历史
      this.stateHistories.push({
        id: 'sh-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        entityType,
        entityId: String(entityId),
        processInstId: inst.id,
        fromState,
        toState,
        actionCode,
        actionLabel: matched.actionLabel,
        nodeCode: nextNode ? nextNode.nodeCode : null,
        operatorId: operator.userId,
        operatorName: operator.userName,
        operatorRoles: (operator.roles || []).join(','),
        remark: params.remark || '',
        occurredAt: nowISO()
      })

      // Step 7: 同步业务实体状态(桥接demoStore)
      this._syncEntityState(demoStore, entityType, entityId, toState, params)

      // Step 8: 返回结果
      const nextActions = this.getAvailableActions(entityType, entityId, operator)

      return {
        success: true,
        newState: toState,
        newStateName: toStateDef ? toStateDef.stateName : toState,
        newNodeCode: nextNode ? nextNode.nodeCode : null,
        newNodeName: nextNode ? nextNode.nodeName : null,
        nextActions
      }
    },

    /**
     * 查询可用动作(前端按钮渲染)
     */
    getAvailableActions(entityType, entityId, operator) {
      const inst = this.processInstByEntity(entityType, entityId)
      if (!inst) return []
      const transitions = this.transitionsByFromState(entityType, inst.currentState)
      return transitions
        .filter((t) => !t.allowedRoles || !t.allowedRoles.length || operator.roles.some((r) => t.allowedRoles.includes(r)))
        .map((t) => {
          const toDef = this.stateDefByCode(entityType, t.toState)
          const node = this.workflowNodes.find((n) => n.workflowId === inst.workflowId && n.actionCode === t.actionCode && n.isEnabled === 1)
          return {
            actionCode: t.actionCode,
            actionLabel: t.actionLabel,
            actionPath: node ? node.actionPath : null,
            toState: t.toState,
            toStateName: toDef ? toDef.stateName : t.toState
          }
        })
    },

    /**
     * 获取实体的流程节点(含状态标记 done/current/pending/na)
     */
    getProcessNodes(entityType, entityId) {
      const inst = this.processInstByEntity(entityType, entityId)
      if (!inst) return []
      const nodes = this.allNodesByWorkflow(inst.workflowId)
      const history = this.historyByEntity(entityType, entityId)

      return nodes.map((n) => {
        let status = 'pending'
        if (n.isEnabled === 0) {
          status = 'na'
        } else if (n.nodeCode === inst.currentNodeCode) {
          status = 'current'
        } else {
          // 检查历史中是否有该节点完成记录
          const done = history.some((h) => h.nodeCode === n.nodeCode)
          status = done ? 'done' : 'pending'
        }
        return { ...n, status }
      })
    },

    /**
     * 启动流程实例
     */
    startProcess(entityType, entityId, variantCode, operator) {
      const existing = this.processInstByEntity(entityType, entityId)
      if (existing) return existing

      let def
      if (variantCode) {
        def = this.workflowDefs.find((w) => w.entityType === entityType && w.variantCode === variantCode)
      }
      if (!def) {
        def = this.defaultWorkflowDef(entityType) || this.workflowDefs.find((w) => w.entityType === entityType)
      }
      if (!def) return null

      const initialState = this.initialStateCode(entityType)
      const firstNode = this.firstNodeOfWorkflow(def.id)

      const inst = {
        id: 'pi-' + Date.now(),
        entityType,
        entityId: String(entityId),
        workflowId: def.id,
        workflowVariant: def.variantCode,
        currentNodeId: firstNode ? firstNode.id : null,
        currentNodeCode: firstNode ? firstNode.nodeCode : null,
        currentState: initialState,
        status: 'RUNNING',
        startedAt: nowISO(),
        completedAt: null,
        terminatedAt: null,
        terminateReason: null,
        updatedAt: nowISO()
      }
      this.processInstances.push(inst)

      // 写入初始历史
      this.stateHistories.push({
        id: 'sh-' + Date.now() + '-init',
        entityType,
        entityId: String(entityId),
        processInstId: inst.id,
        fromState: null,
        toState: initialState,
        actionCode: 'INIT',
        actionLabel: '流程启动',
        nodeCode: firstNode ? firstNode.nodeCode : null,
        operatorId: operator?.userId || 'system',
        operatorName: operator?.userName || '系统',
        operatorRoles: (operator?.roles || []).join(','),
        remark: `启动流程: ${def.variantName}`,
        occurredAt: nowISO()
      })

      return inst
    },

    /**
     * 终止流程
     */
    terminateProcess(entityType, entityId, reason) {
      const inst = this.processInstByEntity(entityType, entityId)
      if (!inst) return
      inst.status = 'TERMINATED'
      inst.terminatedAt = nowISO()
      inst.terminateReason = reason
      inst.updatedAt = nowISO()
    },

    /**
     * 桥接：同步状态到demoStore实体（一期过渡，后续demoStore状态字段由引擎接管）
     */
    _syncEntityState(demoStore, entityType, entityId, toState, params) {
      // 状态编码 → 中文状态名 映射(与demo.js字面量对齐)
      const STATE_NAME_MAP = {
        REQUISITION: { DRAFT: '草稿', PENDING_APPROVAL: '待审批', IN_PROGRESS: '进行中', CLOSED: '已关闭' },
        CANDIDATE: { PENDING_SCREENING: '待需求负责人处理', PENDING_INTERVIEW: '待安排面试', FIRST_INTERVIEW: '一面', FINAL_INTERVIEW: '终面', PASSED: '通过', REJECTED: '淘汰', ON_HOLD: '保留' },
        OFFER: { PENDING_APPROVAL: '待审批', PENDING_ACCEPT: '待接受', ACCEPTED: '已接受', CLOSED: '关闭' },
        ENGAGEMENT: { ACTIVE: '在岗', LEFT: '离职' }
      }
      const stateName = STATE_NAME_MAP[entityType]?.[toState]
      if (!stateName) return

      if (entityType === 'REQUISITION') {
        const demand = demoStore.demands.find((d) => d.id === entityId)
        if (demand) {
          demand.status = stateName
          if (toState === 'IN_PROGRESS') demand.handoffStage = 'HR处理中'
        }
      } else if (entityType === 'CANDIDATE') {
        const app = demoStore.applications.find((a) => a.id === entityId)
        if (app) {
          app.stage = stateName
          app.stageHistory = app.stageHistory || []
          app.stageHistory.push({ at: nowISO(), stage: stateName, by: demoStore.currentUserId })
        }
      } else if (entityType === 'OFFER') {
        const offer = demoStore.offers.find((o) => o.id === entityId)
        if (offer) {
          offer.status = stateName
          if (toState === 'ACCEPTED') offer.acceptanceStatus = '已接受'
          if (toState === 'CLOSED') offer.acceptanceStatus = '拒绝'
        }
      }
    },

    // ==================== 配置CRUD（WorkflowConfigListView 使用）====================

    // ---- 流程定义 CRUD ----
    createWorkflowDef(payload) {
      const def = {
        id: nextWorkflowId(),
        entityType: payload.entityType,
        variantCode: payload.variantCode || 'DEFAULT',
        variantName: payload.variantName || '默认流程',
        version: 1,
        status: 'DRAFT',
        description: payload.description || '',
        isDefault: 0,
        ...auditFields()
      }
      this.workflowDefs.push(def)
      return def
    },
    updateWorkflowDef(id, patch) {
      const def = this.workflowDefs.find((w) => w.id === id)
      if (!def) return
      Object.assign(def, patch, auditFields())
    },
    deleteWorkflowDef(id) {
      this.workflowDefs = this.workflowDefs.filter((w) => w.id !== id)
      this.workflowNodes = this.workflowNodes.filter((n) => n.workflowId !== id)
    },
    setDefaultWorkflowDef(id) {
      const target = this.workflowDefs.find((w) => w.id === id)
      if (!target) return
      this.workflowDefs.forEach((w) => {
        w.isDefault = (w.id === id && w.entityType === target.entityType) ? 1 : 0
      })
    },
    publishWorkflowDef(id) {
      const def = this.workflowDefs.find((w) => w.id === id)
      if (def) def.status = 'RUNNING'
    },

    // ---- 流程节点 CRUD（一期核心：增删/排序/启停）----
    createWorkflowNode(workflowId, payload) {
      const node = {
        id: nextNodeId(),
        workflowId,
        nodeCode: payload.nodeCode,
        nodeName: payload.nodeName,
        phase: payload.phase,
        roleKey: payload.roleKey || null,
        isRequired: payload.isRequired ?? 1,
        isEnabled: 1,
        sortOrder: payload.sortOrder || this._nextSortOrder(workflowId),
        actionCode: payload.actionCode || null,
        actionLabel: payload.actionLabel || null,
        actionPath: payload.actionPath || null,
        slaHours: payload.slaHours || null,
        completionDesc: payload.completionDesc || '',
        description: payload.description || '',
        ...auditFields()
      }
      this.workflowNodes.push(node)
      return node
    },
    updateWorkflowNode(id, patch) {
      const node = this.workflowNodes.find((n) => n.id === id)
      if (!node) return
      Object.assign(node, patch, auditFields())
    },
    deleteWorkflowNode(id) {
      this.workflowNodes = this.workflowNodes.filter((n) => n.id !== id)
    },
    toggleNodeEnabled(id) {
      const node = this.workflowNodes.find((n) => n.id === id)
      if (node) node.isEnabled = node.isEnabled === 1 ? 0 : 1
    },
    moveNode(id, direction) {
      const node = this.workflowNodes.find((n) => n.id === id)
      if (!node) return
      const siblings = this.workflowNodes
        .filter((n) => n.workflowId === node.workflowId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
      const idx = siblings.findIndex((n) => n.id === id)
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1
      if (swapIdx < 0 || swapIdx >= siblings.length) return
      const swapNode = siblings[swapIdx]
      const tmp = node.sortOrder
      node.sortOrder = swapNode.sortOrder
      swapNode.sortOrder = tmp
    },
    _nextSortOrder(workflowId) {
      const nodes = this.workflowNodes.filter((n) => n.workflowId === workflowId)
      return nodes.length ? Math.max(...nodes.map((n) => n.sortOrder)) + 10 : 10
    },

    // ---- 状态字典 CRUD ----
    createStateDef(payload) {
      const def = {
        id: nextStateId(),
        entityType: payload.entityType,
        stateCode: payload.stateCode,
        stateName: payload.stateName,
        phase: payload.phase || null,
        isInitial: 0,
        isFinal: payload.isFinal ?? 0,
        uiStyle: payload.uiStyle || 'info',
        sortOrder: payload.sortOrder || this.stateDefsByEntity(payload.entityType).length + 1,
        ...auditFields()
      }
      this.stateDefs.push(def)
      return def
    },
    updateStateDef(id, patch) {
      const def = this.stateDefs.find((s) => s.id === id)
      if (!def) return
      Object.assign(def, patch, auditFields())
    },
    deleteStateDef(id) {
      this.stateDefs = this.stateDefs.filter((s) => s.id !== id)
    },
    setInitialState(entityType, stateCode) {
      this.stateDefs.forEach((s) => {
        if (s.entityType === entityType) {
          s.isInitial = s.stateCode === stateCode ? 1 : 0
        }
      })
    },

    // ---- 流转规则 CRUD ----
    createStateTransition(payload) {
      const tr = {
        id: nextTransitionId(),
        entityType: payload.entityType,
        workflowId: payload.workflowId || null,
        fromState: payload.fromState,
        toState: payload.toState,
        actionCode: payload.actionCode,
        actionLabel: payload.actionLabel || payload.actionCode,
        guardExpr: payload.guardExpr || null,
        allowedRoles: payload.allowedRoles || [],
        priority: payload.priority ?? 0,
        isEnabled: 1,
        remark: payload.remark || '',
        ...auditFields()
      }
      this.stateTransitions.push(tr)
      return tr
    },
    updateStateTransition(id, patch) {
      const tr = this.stateTransitions.find((t) => t.id === id)
      if (!tr) return
      Object.assign(tr, patch, auditFields())
    },
    deleteStateTransition(id) {
      this.stateTransitions = this.stateTransitions.filter((t) => t.id !== id)
    },

    /**
     * 重置为种子数据
     */
    resetToSeed() {
      this.stateDefs = [...SEED_STATE_DEFS]
      this.workflowDefs = [...SEED_WORKFLOW_DEFS]
      this.workflowNodes = [...SEED_WORKFLOW_NODES]
      this.stateTransitions = [...SEED_STATE_TRANSITIONS]
      this.processInstances = []
      this.stateHistories = []
    }
  }
})

function auditFields() {
  return { updatedAt: nowISO() }
}
