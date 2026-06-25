import { defineStore } from 'pinia'
import { DEFAULT_ROLE_TEMPLATES, cloneRoleTemplate } from '../constants/roleTemplates'

const DEFAULT_CURRENT_USER_ID = 'U-001'
const STORE_VERSION = 4
const ROLE_DISPLAY_NAMES = {
  Admin: '平台管理员',
  HR: 'HRBP',
  Manager: '部门经理',
  Interviewer: '面试官',
  HiringLead: '用人部门负责人',
  Vendor: '供应商顾问'
}

const ORG_STRUCTURE = {
  name: '深圳盈绰数科科技集团有限公司',
  children: [
    {
      name: '市场发展中心',
      children: [
        { name: '科寰业务部' },
        { name: '科海业务部' },
        { name: '智宴业务部' },
        { name: '逸行业务部' },
        { name: '盈居业务部' },
        { name: '优易来业务部' }
      ]
    },
    {
      name: '产品技术中心',
      children: [
        { name: '产研一组（收费、人事）' },
        { name: '产研二组（财务）' },
        { name: '产研三组（品质、经营）' },
        { name: '产研四组（招采、法务、投拓、城服）' },
        { name: '产研五组（工程）' }
      ]
    },
    {
      name: '物业AI研究院',
      children: [{ name: '创新一组（AI）' }, { name: '创新二组（Data）' }, { name: '综合服务中心' }]
    }
  ]
}

function flattenOrgUnits(nodes, parents = []) {
  return (nodes || []).flatMap((node) => {
    const nextParents = [...parents, node.name].filter(Boolean)
    if (Array.isArray(node.children) && node.children.length) return flattenOrgUnits(node.children, nextParents)
    return [nextParents.join('-')]
  })
}

const ORG_UNITS = flattenOrgUnits(ORG_STRUCTURE.children)

function nowISO() {
  return new Date().toISOString()
}

function addDays(baseISO, days) {
  const d = baseISO ? new Date(baseISO) : new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

function addMonths(baseISO, months) {
  if (!baseISO) return null
  const d = new Date(`${baseISO}T00:00:00`)
  if (!Number.isFinite(d.getTime())) return null
  d.setMonth(d.getMonth() + months)
  return d.toISOString().slice(0, 10)
}

function pickId(prefix) {
  const rand = Math.floor(Math.random() * 9000 + 1000)
  return `${prefix}-${rand}`
}

function persistedCurrentUserId() {
  try {
    if (typeof window === 'undefined') return DEFAULT_CURRENT_USER_ID
    return window.localStorage.getItem('demo:currentUserId') || DEFAULT_CURRENT_USER_ID
  } catch {
    return DEFAULT_CURRENT_USER_ID
  }
}

function uniqSorted(list) {
  return Array.from(new Set(list.filter((x) => x))).sort((a, b) => String(a).localeCompare(String(b)))
}

function normalizeRoles(user) {
  if (!user) return []
  if (Array.isArray(user.roles) && user.roles.length) return uniqSorted(user.roles)
  if (user.role) return [String(user.role)]
  return []
}

function roleDisplayName(role) {
  return ROLE_DISPLAY_NAMES[String(role || '')] || String(role || '未配置角色')
}

function resolveUserDisplayRole(user) {
  if (!user) return '未配置角色'
  if (user.displayRoleName) return user.displayRoleName

  const roles = normalizeRoles(user)
  return roleDisplayName(roles[0] || user.role)
}

function parseTime(iso) {
  const t = new Date(iso || '').getTime()
  return Number.isFinite(t) ? t : 0
}

function parseDateTimeLike(value) {
  if (!value) return null
  if (value instanceof Date) {
    const t = value.getTime()
    return Number.isFinite(t) ? t : null
  }
  const text = String(value || '').trim()
  if (!text) return null
  const normalized = text.includes(' ') && !text.includes('T') ? text.replace(' ', 'T') : text
  const t = new Date(normalized).getTime()
  return Number.isFinite(t) ? t : null
}

function overlapsTimeRange(aStartMs, aEndMs, bStartMs, bEndMs) {
  if (!Number.isFinite(aStartMs) || !Number.isFinite(aEndMs) || !Number.isFinite(bStartMs) || !Number.isFinite(bEndMs)) return false
  return Math.max(aStartMs, bStartMs) < Math.min(aEndMs, bEndMs)
}

function diffDays(fromISO, toISO) {
  const a = parseTime(fromISO)
  const b = parseTime(toISO)
  if (!a || !b) return 0
  return Math.floor(Math.abs(b - a) / (24 * 60 * 60 * 1000))
}

function clampPercent(value) {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, Math.round(value)))
}

function salaryTextToNumber(text) {
  const source = String(text || '').toLowerCase()
  const matches = Array.from(source.matchAll(/(\d+(?:\.\d+)?)\s*k/g))
    .map((item) => Number(item[1]))
    .filter((value) => Number.isFinite(value))
  if (!matches.length) return 0
  const average = matches.reduce((sum, value) => sum + value, 0) / matches.length
  return Math.round(average * 1000)
}

const DEFAULT_PUBLISH_CHANNELS = ['Boss直聘', '猎聘', '内部推荐']

function createDemandPublishChannels(ownerUserId, existingRows = []) {
  const rowsByName = new Map((existingRows || []).map((item) => [item.name, item]))
  return DEFAULT_PUBLISH_CHANNELS.map((name) => {
    const existing = rowsByName.get(name)
    if (existing) {
      return {
        ...existing,
        ownerUserId: existing.ownerUserId || ownerUserId
      }
    }
    return {
      id: pickId('CH'),
      name,
      status: '待发布',
      ownerUserId,
      publishedAt: null,
      closedAt: null,
      url: '',
      resumeCount: 0
    }
  })
}

function createDemandVendorSyncs(vendors, demand, existingRows = []) {
  const rowsByVendorId = new Map((existingRows || []).map((item) => [item.vendorId, item]))
  const selectedVendorIds = Array.isArray(demand?.vendorIds) && demand.vendorIds.length
    ? demand.vendorIds.filter(Boolean)
    : (existingRows || []).filter((item) => item.status && item.status !== '未启用').map((item) => item.vendorId)
  const selectedSet = new Set(selectedVendorIds)
  const syncEnabled = typeof demand?.vendorSyncEnabled === 'boolean'
    ? demand.vendorSyncEnabled
    : (existingRows || []).some((item) => item.status && item.status !== '未启用')
  const ownerUserId = demand?.hrOwnerUserId || demand?.resumeReceiverUserId || demand?.recruitmentOwnerUserId || DEFAULT_CURRENT_USER_ID

  return (vendors || []).map((vendor) => {
    const existing = rowsByVendorId.get(vendor.id)
    const isSelected = syncEnabled && selectedSet.has(vendor.id)
    const nextStatus = isSelected
      ? (existing?.status && existing.status !== '未启用' ? existing.status : '待同步')
      : '未启用'

    return {
      vendorId: vendor.id,
      status: nextStatus,
      syncedAt: nextStatus === '已同步' ? existing?.syncedAt || null : null,
      pausedAt: nextStatus === '已暂停' ? existing?.pausedAt || null : null,
      ownerUserId: existing?.ownerUserId || ownerUserId,
      note: existing?.note || ''
    }
  })
}

function createRoleTemplateRecord(template = {}) {
  return {
    ...cloneRoleTemplate(template),
    updatedAt: template.updatedAt || nowISO()
  }
}

function buildInitialData() {
  const today = new Date().toISOString().slice(0, 10)
  const roleTemplates = DEFAULT_ROLE_TEMPLATES.map((item) => createRoleTemplateRecord(item))

  const vendors = [
    { id: 'V-001', name: '东湖人力伙伴', contact: '范海东', mobile: '13916001231' },
    { id: 'V-002', name: '城服优聘', contact: '袁梦洁', mobile: '13916004562' }
  ]

  const users = [
    {
      id: 'U-000',
      name: '顾承业',
      role: 'Admin',
      roles: ['Admin'],
      orgUnits: null,
      displayRoleName: '系统管理员',
      orgName: '产品技术中心-产研四组（招采、法务、投拓、城服）'
    },
    {
      id: 'U-001',
      name: '许静雯',
      role: 'HR',
      roles: ['HR'],
      orgUnits: null,
      displayRoleName: '招聘配置经理',
      orgName: '产品技术中心-产研一组（收费、人事）'
    },
    { id: 'U-002', name: '马会宾', role: 'Manager', orgUnits: ['市场发展中心-科寰业务部'], displayRoleName: '部门负责人', orgName: '市场发展中心-科寰业务部' },
    { id: 'U-003', name: '何安琪', role: 'Interviewer', orgUnits: ['市场发展中心-科海业务部'], displayRoleName: '业务面试官', orgName: '市场发展中心-科海业务部' },
    { id: 'U-004', name: '周柏成', role: 'HiringLead', roles: ['HiringLead', 'Interviewer'], orgUnits: ['市场发展中心-科寰业务部'], displayRoleName: '业务负责人', orgName: '市场发展中心-科寰业务部' },
    { id: 'U-006', name: '魏海峰', role: 'Vendor', roles: ['Vendor'], orgUnits: null, vendorId: 'V-001', displayRoleName: '东湖人力顾问', orgName: '东湖人力伙伴' },
    { id: 'U-007', name: '马会莲', role: 'Vendor', roles: ['Vendor'], orgUnits: null, vendorId: 'V-002', displayRoleName: '城服优聘顾问', orgName: '城服优聘' }
  ]

  const demands = [
    {
      id: 'D-2026-0001',
      roleTemplateId: 'frontend-engineer',
      title: '前端开发工程师',
      demandType: '新增',
      headcount: 2,
      orgUnit: '市场发展中心-科寰业务部',
      location: '上海浦东',
      targetStartDate: addDays(today, 14),
      priority: '紧急',
      employmentIntent: '正编',
      replacementTarget: '',
      replacementReason: '',
      positionSequence: '技术',
      positionLevel: '工程师',
      reportTo: '技术经理',
      teamContext: '负责业务系统的前端开发与体验优化，推进组件化、工程化与性能提升，保障迭代交付质量。',
      jobResponsibilities: [
        '负责业务页面与模块开发、联调与上线交付。',
        '推进组件封装、工程化改造与性能优化。',
        '配合产品与设计持续迭代，保障体验与可用性。',
        '沉淀开发规范与复用资产，提升团队效率。'
      ],
      mustRequirements: [
        '3年以上前端开发经验，具备中后台项目开发经历。',
        '具备良好的代码质量意识与问题定位能力。',
        '具备跨角色协作与需求拆解能力。'
      ],
      plusRequirements: [
        '有组件库/设计系统实践经验优先。',
        '有性能优化、可视化或低代码经验优先。'
      ],
      educationRequirement: '本科及以上',
      experienceRequirement: '3年以上前端开发经验',
      skillTags: ['前端开发', '工程化', '组件化', '性能优化'],
      interviewFocuses: ['工程能力', '组件设计', '问题定位', '交付协作'],
      nonNegotiables: ['具备可验证的项目经验'],
      staffingStatus: '新增申请',
      budgetRange: '面议',
      travelRequired: false,
      travelFrequency: '',
      preferredChannels: ['Boss直聘', '猎聘', '内部推荐'],
      vendorSyncEnabled: true,
      vendorIds: ['V-001'],
      vendorRequirement: '优先推荐有中后台/工程化经验的候选人，需核实项目背景',
      vendorSla: '3个工作日内推荐3份简历',
      status: '进行中',
      requesterUserId: 'U-004',
      recruitmentOwnerUserId: 'U-004',
      hrOwnerUserId: 'U-001',
      resumeReceiverUserId: 'U-004',
      handoffStage: '招聘中',
      requestConfirmedAt: addDays(today, -12),
      handedToHrAt: addDays(today, -11),
      hrReceivedAt: addDays(today, -11),
      publishChannels: [
        {
          id: 'CH-001',
          name: 'Boss直聘',
          status: '已发布',
          ownerUserId: 'U-001',
          publishedAt: addDays(today, -10),
          closedAt: null,
          url: 'https://www.zhipin.com/job_detail/jnwy-order-2026-0001',
          resumeCount: 5
        },
        {
          id: 'CH-002',
          name: '猎聘',
          status: '待发布',
          ownerUserId: 'U-001',
          publishedAt: null,
          closedAt: null,
          url: '',
          resumeCount: 0
        }
      ],
      vendorSyncs: [
        { vendorId: 'V-001', status: '已同步', syncedAt: addDays(today, -10), pausedAt: null, ownerUserId: 'U-001', note: '' },
        { vendorId: 'V-002', status: '未启用', syncedAt: null, pausedAt: null, ownerUserId: 'U-001', note: '' }
      ],
      timeline: [
        { id: 'TL-D-1', at: addDays(today, -12), byUserId: 'U-004', action: '提出招聘需求', note: '科寰业务部新增前端开发工程师正编需求 2 人' },
        { id: 'TL-D-2', at: addDays(today, -11), byUserId: 'U-004', action: '审批通过并自动转交HR', note: '明确以中后台交付经验与工程化能力为主要评估点' },
        { id: 'TL-D-3', at: addDays(today, -11), byUserId: 'U-001', action: '招聘运营接收需求', note: '开始准备渠道发布与供应商协同' },
        { id: 'TL-D-4', at: addDays(today, -10), byUserId: 'U-001', action: '发布招聘网站', note: 'Boss直聘已发布' },
        { id: 'TL-D-5', at: addDays(today, -10), byUserId: 'U-001', action: '同步外包单位', note: '已同步给东湖人力伙伴' }
      ],
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'D-2026-0002',
      roleTemplateId: 'product-manager',
      title: '产品经理',
      demandType: '新增',
      headcount: 3,
      orgUnit: '市场发展中心-科海业务部',
      location: '上海浦东',
      targetStartDate: addDays(today, 21),
      priority: '普通',
      employmentIntent: '正编',
      replacementTarget: '',
      replacementReason: '',
      positionSequence: '产品',
      positionLevel: '经理',
      reportTo: '总监',
      teamContext: '负责需求洞察与产品规划，输出PRD并推动研发测试上线闭环，持续关注数据与业务价值。',
      jobResponsibilities: [
        '负责需求调研与业务分析，形成产品方案。',
        '输出PRD、原型与交互说明，组织评审并推动落地。',
        '跟进研发测试上线全过程，协调资源与风险。',
        '关注上线数据与反馈，推动持续迭代优化。'
      ],
      mustRequirements: [
        '3年以上产品经验，具备中后台产品实践。',
        '具备结构化表达能力与跨团队推进能力。',
        '能够基于数据与业务目标进行迭代决策。'
      ],
      plusRequirements: [
        '有平台型产品、流程引擎或权限体系经验优先。',
        '有AI应用或数据产品经验优先。'
      ],
      educationRequirement: '本科及以上',
      experienceRequirement: '3年以上产品经验',
      skillTags: ['需求分析', 'PRD', '产品规划', '数据分析'],
      interviewFocuses: ['需求拆解', '业务理解', '推进能力', '数据意识'],
      nonNegotiables: ['具备可展示的产品作品或项目经历'],
      staffingStatus: '新增申请',
      budgetRange: '面议',
      travelRequired: false,
      travelFrequency: '',
      preferredChannels: ['Boss直聘', '猎聘', '内部推荐'],
      vendorSyncEnabled: true,
      vendorIds: ['V-001', 'V-002'],
      vendorRequirement: '具备平台型产品经验优先，需有可展示的产品作品',
      vendorSla: '5个工作日内推荐5份简历',
      status: '进行中',
      requesterUserId: 'U-002',
      recruitmentOwnerUserId: 'U-002',
      hrOwnerUserId: 'U-001',
      resumeReceiverUserId: 'U-002',
      handoffStage: 'HR处理中',
      requestConfirmedAt: null,
      handedToHrAt: null,
      hrReceivedAt: null,
      publishChannels: [
        {
          id: 'CH-003',
          name: 'Boss直聘',
          status: '待发布',
          ownerUserId: 'U-001',
          publishedAt: null,
          closedAt: null,
          url: '',
          resumeCount: 0
        }
      ],
      vendorSyncs: [
        { vendorId: 'V-001', status: '待同步', syncedAt: null, pausedAt: null, ownerUserId: 'U-001', note: '' },
        { vendorId: 'V-002', status: '待同步', syncedAt: null, pausedAt: null, ownerUserId: 'U-001', note: '' }
      ],
      timeline: [
        { id: 'TL-D-6', at: addDays(today, -1), byUserId: 'U-002', action: '提出招聘需求', note: '科海业务部新增产品经理正编需求 3 人，用于承接产品规划与交付推进' }
      ],
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'D-2026-0003',
      roleTemplateId: 'java-backend',
      title: 'Java 后端开发工程师',
      demandType: '新增',
      headcount: 1,
      orgUnit: '市场发展中心-科海业务部',
      location: '上海浦东',
      targetStartDate: addDays(today, -60),
      priority: '紧急',
      employmentIntent: '正编',
      replacementTarget: '',
      replacementReason: '',
      positionSequence: '技术',
      positionLevel: '工程师',
      reportTo: '技术经理',
      teamContext: '负责业务系统后端架构与开发，推进微服务化改造与性能优化，保障服务稳定性与交付质量。',
      jobResponsibilities: [
        '负责业务模块后端开发、联调与上线交付。',
        '推进微服务拆解与中间件治理优化。',
        '配合产品与前端持续迭代，保障接口质量与可用性。'
      ],
      mustRequirements: [
        '3 年以上 Java 后端开发经验，熟悉 Spring Boot。',
        '具备良好的系统设计意识与问题定位能力。'
      ],
      plusRequirements: [
        '有微服务/容器化实践经验优先。'
      ],
      educationRequirement: '本科及以上',
      experienceRequirement: '3 年以上后端开发经验',
      skillTags: ['Java', 'Spring Boot', '微服务', 'MySQL'],
      interviewFocuses: ['系统设计', '编码能力', '问题定位', '协作交付'],
      nonNegotiables: ['具备可验证的项目经验'],
      staffingStatus: '已完成招聘',
      budgetRange: '面议',
      travelRequired: false,
      travelFrequency: '',
      preferredChannels: ['Boss直聘', '猎聘', '内部推荐'],
      vendorSyncEnabled: true,
      vendorIds: ['V-001'],
      vendorRequirement: '有电商或中后台项目经验优先',
      vendorSla: '5 个工作日内推荐 3 份简历',
      status: '已关闭',
      requesterUserId: 'U-002',
      recruitmentOwnerUserId: 'U-002',
      hrOwnerUserId: 'U-001',
      resumeReceiverUserId: 'U-002',
      handoffStage: '已关闭',
      requestConfirmedAt: addDays(today, -70),
      handedToHrAt: addDays(today, -69),
      hrReceivedAt: addDays(today, -69),
      publishChannels: [
        { id: 'CH-004', name: 'Boss直聘', status: '已关闭', ownerUserId: 'U-001', publishedAt: addDays(today, -68), closedAt: addDays(today, -7), url: '', resumeCount: 12 }
      ],
      vendorSyncs: [
        { vendorId: 'V-001', status: '已同步', syncedAt: addDays(today, -68), pausedAt: null, ownerUserId: 'U-001', note: '' }
      ],
      timeline: [
        { id: 'TL-D-7', at: addDays(today, -70), byUserId: 'U-002', action: '提出招聘需求', note: '科海业务部新增 Java 后端开发正编需求 1 人' },
        { id: 'TL-D-8', at: addDays(today, -69), byUserId: 'U-002', action: '审批通过并自动转交HR', note: '明确以微服务架构与系统设计能力为主要评估点' },
        { id: 'TL-D-9', at: addDays(today, -69), byUserId: 'U-001', action: '招聘运营接收需求', note: '开始准备渠道发布与供应商协同' },
        { id: 'TL-D-10', at: addDays(today, -68), byUserId: 'U-001', action: '发布招聘网站并同步外包单位', note: 'Boss直聘已发布，已同步东湖人力伙伴' },
        { id: 'TL-D-11', at: addDays(today, -7), byUserId: 'U-001', action: '需求关闭', note: '已完成招聘 1 人并入职，需求关闭' }
      ],
      createdAt: addDays(nowISO(), -70),
      updatedAt: addDays(nowISO(), -7)
    }
  ]

  const candidates = [
    {
      id: 'C-0001',
      name: '蒋承泽',
      mobile: '13817020001',
      email: 'jiangchengze@163.com',
      intakeOrgUnit: '市场发展中心-科寰业务部',
      sourceChannel: 'Boss直聘',
      vendorId: null,
      educationLevel: '本科',
      tags: ['前端开发', 'Vue', '中后台'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0002',
      name: '马会敏',
      mobile: '13817020002',
      email: 'mahuimin@foxmail.com',
      intakeOrgUnit: '市场发展中心-科寰业务部',
      sourceChannel: '供应商',
      vendorId: 'V-001',
      educationLevel: '大专',
      tags: ['后端开发', '接口设计', '数据库'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0003',
      name: '沈嘉怡',
      mobile: '13817020003',
      email: 'shenjiayi@126.com',
      intakeOrgUnit: '市场发展中心-科海业务部',
      sourceChannel: '内推',
      vendorId: null,
      educationLevel: '本科',
      tags: ['产品经理', '需求分析', 'PRD'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0004',
      name: '唐志强',
      mobile: '13817020004',
      email: 'tangzhiqiang@qq.com',
      intakeOrgUnit: '市场发展中心-科寰业务部',
      sourceChannel: '供应商',
      vendorId: 'V-002',
      educationLevel: '大专',
      tags: ['系统运维', 'Linux', '监控告警'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0005',
      name: '郝梦洁',
      mobile: '13817020005',
      email: 'haomengjie@163.com',
      intakeOrgUnit: '市场发展中心-科寰业务部',
      sourceChannel: '供应商',
      vendorId: 'V-001',
      educationLevel: '本科',
      tags: ['系统测试', '用例设计', '缺陷管理'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0006',
      name: '熊国栋',
      mobile: '13817020006',
      email: 'xiongguodong@126.com',
      sourceChannel: '供应商',
      vendorId: 'V-002',
      educationLevel: '中专',
      tags: ['桌面运维', '终端支持', '工单管理'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0007',
      name: '梁雨桐',
      mobile: '13817020007',
      email: 'liangyutong@qq.com',
      sourceChannel: '内推',
      vendorId: null,
      educationLevel: '本科',
      tags: ['应用系统', '系统集成', '问题排查'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0008',
      name: '程海涛',
      mobile: '13817020008',
      email: 'chenghaitao@163.com',
      sourceChannel: '供应商',
      vendorId: 'V-001',
      educationLevel: '大专',
      tags: ['机器学习', '模型训练', 'Python'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0009',
      name: '朱梦涵',
      mobile: '13817020009',
      email: 'zhumenghan@foxmail.com',
      intakeOrgUnit: '市场发展中心-科海业务部',
      sourceChannel: 'Boss直聘',
      vendorId: null,
      educationLevel: '本科',
      tags: ['数据建模', '指标体系', 'SQL'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0010',
      name: '宋博文',
      mobile: '13817020010',
      email: 'songbowen@outlook.com',
      intakeOrgUnit: '市场发展中心-科寰业务部',
      sourceChannel: 'Boss直聘',
      vendorId: null,
      educationLevel: '本科',
      tags: ['项目管理', '跨团队协作', '风险控制'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0011',
      name: '余晓岚',
      mobile: '13817020011',
      email: 'yuxiaolan@qq.com',
      sourceChannel: '内推',
      vendorId: null,
      educationLevel: '大专',
      tags: ['UI设计', '视觉规范', '设计系统'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0012',
      name: '韩建伟',
      mobile: '13817020012',
      email: 'hanjianwei@163.com',
      sourceChannel: '供应商',
      vendorId: 'V-001',
      educationLevel: '大专',
      tags: ['技术管理', '架构设计', '工程效能'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0013',
      name: '马会婷',
      mobile: '13817020013',
      email: 'mahuiting@qq.com',
      sourceChannel: 'Boss直聘',
      vendorId: null,
      educationLevel: '大专',
      tags: ['管培生', '学习能力', '执行力'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0014',
      name: '葛志鹏',
      mobile: '13817020014',
      email: 'gezhipeng@163.com',
      sourceChannel: '供应商',
      vendorId: 'V-002',
      educationLevel: '大专',
      tags: ['交互设计', '原型', '用户体验'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0015',
      name: '袁思远',
      mobile: '13817020015',
      email: 'yuansiyuan@outlook.com',
      sourceChannel: '内推',
      vendorId: null,
      educationLevel: '本科',
      tags: ['团队管理', '项目推进', '目标管理'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0016',
      name: '罗丽娜',
      mobile: '13817020016',
      email: 'luolina@qq.com',
      sourceChannel: '供应商',
      vendorId: 'V-002',
      educationLevel: '大专',
      tags: ['管理', '战略规划', '资源协调'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0017',
      name: '严俊凯',
      mobile: '13817020017',
      email: 'yanjunkai@163.com',
      sourceChannel: '供应商',
      vendorId: 'V-001',
      educationLevel: '中专',
      tags: ['运维', 'DevOps', '故障处理'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0018',
      name: '许晨露',
      mobile: '13817020018',
      email: 'xuchenlu@foxmail.com',
      sourceChannel: '内推',
      vendorId: null,
      educationLevel: '本科',
      tags: ['技术战略', '组织管理', '架构治理'],
      isBlacklisted: false,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'C-0019',
      name: '赵远锋',
      mobile: '13817020019',
      email: 'zhaoyuanfeng@163.com',
      intakeOrgUnit: '市场发展中心-科寰业务部',
      sourceChannel: '猎聘',
      vendorId: null,
      educationLevel: '硕士',
      tags: ['前端开发', 'React', 'TypeScript', '工程化'],
      isBlacklisted: false,
      createdAt: addDays(nowISO(), -30),
      updatedAt: addDays(nowISO(), -12)
    },
    {
      id: 'C-0020',
      name: '林晓薇',
      mobile: '13817020020',
      email: 'linxiaowei@qq.com',
      intakeOrgUnit: '市场发展中心-科海业务部',
      sourceChannel: 'Boss直聘',
      vendorId: null,
      educationLevel: '本科',
      tags: ['Java', 'Spring Boot', 'MyBatis', 'Redis'],
      isBlacklisted: false,
      createdAt: addDays(nowISO(), -75),
      updatedAt: addDays(nowISO(), -10)
    }
  ]

  const normalizedCandidates = candidates.map((candidate) => ({
    ...candidate,
    intakeOrgUnit: candidate.intakeOrgUnit || '',
    resumeName: candidate.resumeName || `${candidate.name}-简历.pdf`,
    resumeUploadedAt: candidate.resumeUploadedAt || candidate.updatedAt || candidate.createdAt
  }))

  const applications = [
    {
      id: 'A-2026-0188',
      demandId: 'D-2026-0001',
      candidateId: 'C-0001',
      ownerUserId: 'U-001',
      sourceType: '网站投递',
      sourceName: 'Boss直聘',
      receiverUserId: 'U-004',
      receivedAt: addDays(today, -9),
      stage: '通过',
      screeningStatus: '通过',
      screeningByUserId: 'U-004',
      screeningAt: nowISO(),
      screeningComment: '前端中后台项目经验匹配，安排面试',
      stageHistory: [
        { at: nowISO(), stage: '入库', by: 'U-001' },
        { at: nowISO(), stage: '初筛', by: 'U-004' },
        { at: nowISO(), stage: '一面', by: 'U-004' },
        { at: nowISO(), stage: '终面', by: 'U-004' },
        { at: nowISO(), stage: '通过', by: 'U-004' }
      ],
      interviews: [
        {
          id: 'I-1001',
          round: '一面',
          interviewerUserIds: ['U-003'],
          scheduledAt: addDays(today, -8),
          status: '已完成',
          result: '通过',
          risks: '复杂组件抽象能力需要继续核实',
          feedbackStatus: '已提交',
          summary: '工程化与组件化经验扎实，建议进入终面',
          score: 86,
          submittedAt: nowISO()
        },
        {
          id: 'I-1002',
          round: '终面',
          interviewerUserIds: ['U-004'],
          scheduledAt: addDays(today, -5),
          status: '已完成',
          result: '通过',
          risks: '需确认近期到岗时间与交付节奏匹配',
          feedbackStatus: '已提交',
          summary: '综合稳定性较好，建议进入定薪',
          score: 89,
          submittedAt: nowISO()
        }
      ],
      expectedSalary: '13k-15k',
      availableDate: addDays(today, 10),
      rejectReason: null,
      leaderEvaluation: '',
      assignedGroup: '',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'A-2026-0210',
      demandId: 'D-2026-0001',
      candidateId: 'C-0002',
      ownerUserId: 'U-001',
      sourceType: '外包推荐',
      sourceName: '东湖人力伙伴',
      receiverUserId: 'U-004',
      receivedAt: addDays(today, -6),
      stage: '终面',
      screeningStatus: '通过',
      screeningByUserId: 'U-004',
      screeningAt: nowISO(),
      screeningComment: '后端开发经验匹配，安排面试',
      stageHistory: [
        { at: nowISO(), stage: '入库', by: 'U-001' },
        { at: nowISO(), stage: '初筛', by: 'U-004' },
        { at: nowISO(), stage: '一面', by: 'U-004' },
        { at: nowISO(), stage: '终面', by: 'U-004' }
      ],
      interviews: [
        {
          id: 'I-1003',
          round: '一面',
          interviewerUserIds: ['U-003'],
          scheduledAt: addDays(today, -2),
          status: '已完成',
          result: '通过',
          risks: '需要进一步确认数据库与性能优化经验深度',
          feedbackStatus: '已提交',
          summary: '一面表现稳健，建议进入终面',
          score: 82,
          submittedAt: nowISO()
        },
        {
          id: 'I-1004',
          round: '终面',
          interviewerUserIds: ['U-004'],
          scheduledAt: addDays(today, -1),
          durationMinutes: 60,
          mode: '现场',
          location: '3号会议室',
          status: '已完成',
          result: '-',
          risks: '',
          feedbackStatus: '待填写',
          summary: '',
          score: null,
          submittedAt: null
        }
      ],
      expectedSalary: '12k-13k',
      availableDate: addDays(today, 7),
      rejectReason: null,
      leaderEvaluation: '',
      assignedGroup: '',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'A-2026-0211',
      demandId: 'D-2026-0002',
      candidateId: 'C-0003',
      ownerUserId: 'U-001',
      sourceType: '内推',
      sourceName: '内部推荐',
      receiverUserId: 'U-002',
      receivedAt: addDays(today, -1),
      stage: '待需求负责人处理',
      screeningStatus: '待处理',
      screeningByUserId: null,
      screeningAt: null,
      screeningComment: '',
      stageHistory: [
        { at: nowISO(), stage: '入库', by: 'U-001' },
        { at: nowISO(), stage: '待需求负责人处理', by: 'U-001' }
      ],
      interviews: [],
      expectedSalary: '8k-9k',
      availableDate: addDays(today, 20),
      rejectReason: null,
      leaderEvaluation: '',
      assignedGroup: '',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'A-2026-0212',
      demandId: 'D-2026-0001',
      candidateId: 'C-0004',
      ownerUserId: 'U-001',
      sourceType: '外包推荐',
      sourceName: '城服优聘',
      receiverUserId: 'U-004',
      receivedAt: addDays(today, -7),
      stage: '终面',
      screeningStatus: '通过',
      screeningByUserId: 'U-004',
      screeningAt: nowISO(),
      screeningComment: '运维稳定性与故障处理经验匹配，推进面试',
      stageHistory: [
        { at: nowISO(), stage: '入库', by: 'U-001' },
        { at: nowISO(), stage: '初筛', by: 'U-004' },
        { at: nowISO(), stage: '一面', by: 'U-004' },
        { at: nowISO(), stage: '终面', by: 'U-004' }
      ],
      interviews: [
        {
          id: 'I-1006',
          round: '一面',
          interviewerUserId: 'U-003',
          scheduledAt: addDays(today, -6),
          status: '已完成',
          result: '通过',
          risks: '需确认容器化与自动化运维实践深度',
          feedbackStatus: '已提交',
          summary: '故障定位思路清晰，稳定性意识较强',
          score: 84,
          submittedAt: nowISO()
        },
        {
          id: 'I-1007',
          round: '终面',
          interviewerUserIds: ['U-004'],
          scheduledAt: addDays(today, -3),
          status: '已完成',
          result: '通过',
          risks: '需尽快确认值班安排与到岗时间',
          feedbackStatus: '已提交',
          summary: '终面通过，建议进入招聘运营定薪',
          score: 87,
          submittedAt: nowISO()
        }
      ],
      expectedSalary: '12k-13k',
      availableDate: addDays(today, 12),
      rejectReason: null,
      leaderEvaluation: '',
      assignedGroup: '',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'A-2026-0213',
      demandId: 'D-2026-0001',
      candidateId: 'C-0005',
      ownerUserId: 'U-001',
      sourceType: '外包推荐',
      sourceName: '东湖人力伙伴',
      receiverUserId: 'U-004',
      receivedAt: addDays(today, -4),
      stage: '终面',
      screeningStatus: '通过',
      screeningByUserId: 'U-004',
      screeningAt: nowISO(),
      screeningComment: '系统测试经验匹配，可直接安排面试',
      stageHistory: [
        { at: nowISO(), stage: '入库', by: 'U-001' },
        { at: nowISO(), stage: '初筛', by: 'U-004' },
        { at: nowISO(), stage: '一面', by: 'U-004' },
        { at: nowISO(), stage: '终面', by: 'U-004' }
      ],
      interviews: [
        {
          id: 'I-1008',
          round: '一面',
          interviewerUserIds: ['U-003'],
          scheduledAt: addDays(today, -3),
          status: '已完成',
          result: '通过',
          risks: '需确认自动化测试覆盖与落地经验',
          feedbackStatus: '已提交',
          summary: '测试方法论清晰，缺陷分析到位，建议进入终面',
          score: 81,
          submittedAt: nowISO()
        },
        {
          id: 'I-1009',
          round: '终面',
          interviewerUserIds: ['U-004'],
          scheduledAt: addDays(today, -1),
          status: '已完成',
          result: '通过',
          risks: '需结合入职时间与项目节奏进一步确认',
          feedbackStatus: '已提交',
          summary: '终面通过，进入定薪阶段',
          score: 85,
          submittedAt: nowISO()
        }
      ],
      expectedSalary: '11k-12k',
      availableDate: addDays(today, 9),
      rejectReason: null,
      leaderEvaluation: '',
      assignedGroup: '',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'A-2026-0214',
      demandId: 'D-2026-0001',
      candidateId: 'C-0010',
      ownerUserId: 'U-004',
      sourceType: '人才库',
      sourceName: 'Boss直聘',
      receiverUserId: 'U-004',
      receivedAt: addDays(today, -2),
      stage: '待安排面试',
      screeningStatus: '通过',
      screeningByUserId: 'U-004',
      screeningAt: nowISO(),
      screeningComment: '岗位匹配度较高，请安排一面',
      stageHistory: [
        { at: nowISO(), stage: '入库', by: 'U-001' },
        { at: nowISO(), stage: '待需求负责人处理', by: 'U-004' },
        { at: nowISO(), stage: '待安排面试', by: 'U-004' }
      ],
      interviews: [
        {
          id: 'I-1010',
          round: '一面',
          interviewerUserIds: [],
          scheduledAt: null,
          durationMinutes: 60,
          mode: '现场',
          location: '',
          status: '待安排',
          result: '-',
          risks: '',
          feedbackStatus: '未开始',
          summary: '',
          score: null,
          submittedAt: null
        }
      ],
      expectedSalary: '13k-14k',
      availableDate: addDays(today, 15),
      rejectReason: null,
      leaderEvaluation: '',
      assignedGroup: '',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    // ===== 已完成/终态 Applications =====
    {
      id: 'A-2026-0215',
      demandId: 'D-2026-0001',
      candidateId: 'C-0019',
      ownerUserId: 'U-001',
      sourceType: '网站投递',
      sourceName: '猎聘',
      receiverUserId: 'U-004',
      receivedAt: addDays(today, -20),
      stage: '淘汰',
      screeningStatus: '淘汰',
      screeningByUserId: 'U-004',
      screeningAt: addDays(today, -12),
      screeningComment: '终面不通过，技术深度与岗位要求存在明显差距',
      stageHistory: [
        { at: addDays(today, -20), stage: '入库', by: 'U-001' },
        { at: addDays(today, -19), stage: '待需求负责人处理', by: 'U-001' },
        { at: addDays(today, -18), stage: '待安排面试', by: 'U-004' },
        { at: addDays(today, -16), stage: '一面', by: 'U-004' },
        { at: addDays(today, -14), stage: '终面', by: 'U-004' },
        { at: addDays(today, -12), stage: '淘汰', by: 'U-004' }
      ],
      interviews: [
        {
          id: 'I-1011',
          round: '一面',
          interviewerUserIds: ['U-003'],
          scheduledAt: addDays(today, -16),
          status: '已完成',
          result: '通过',
          risks: 'React 迁移经验不足，建议终面再评估',
          feedbackStatus: '已提交',
          summary: '基础能力可，但深度待进一步验证，建议进入终面',
          score: 71,
          submittedAt: addDays(today, -16)
        },
        {
          id: 'I-1012',
          round: '终面',
          interviewerUserIds: ['U-004'],
          scheduledAt: addDays(today, -14),
          status: '已完成',
          result: '不通过',
          risks: '复杂组件抽象能力薄弱，工程化认知停留在表面',
          feedbackStatus: '已提交',
          summary: '技术深度与岗位要求差距较大，建议淘汰',
          score: 52,
          submittedAt: addDays(today, -13)
        }
      ],
      expectedSalary: '16k-18k',
      availableDate: addDays(today, -5),
      rejectReason: '终面技术评估不通过，前端架构与复杂组件抽象能力不足',
      leaderEvaluation: '不匹配，建议从候选池中移除',
      assignedGroup: '',
      createdAt: addDays(nowISO(), -20),
      updatedAt: addDays(nowISO(), -12)
    },
    {
      id: 'A-2026-0216',
      demandId: 'D-2026-0003',
      candidateId: 'C-0020',
      ownerUserId: 'U-001',
      sourceType: '网站投递',
      sourceName: 'Boss直聘',
      receiverUserId: 'U-002',
      receivedAt: addDays(today, -65),
      stage: '通过',
      screeningStatus: '通过',
      screeningByUserId: 'U-002',
      screeningAt: addDays(today, -63),
      screeningComment: 'Java 后端经验匹配，安排面试',
      stageHistory: [
        { at: addDays(today, -65), stage: '入库', by: 'U-001' },
        { at: addDays(today, -64), stage: '待需求负责人处理', by: 'U-001' },
        { at: addDays(today, -63), stage: '待安排面试', by: 'U-002' },
        { at: addDays(today, -55), stage: '一面', by: 'U-002' },
        { at: addDays(today, -45), stage: '终面', by: 'U-002' },
        { at: addDays(today, -40), stage: '通过', by: 'U-002' }
      ],
      interviews: [
        {
          id: 'I-1013',
          round: '一面',
          interviewerUserIds: ['U-003'],
          scheduledAt: addDays(today, -55),
          status: '已完成',
          result: '通过',
          risks: '',
          feedbackStatus: '已提交',
          summary: 'Spring Boot 经验扎实，微服务认知到位，建议进入终面',
          score: 88,
          submittedAt: addDays(today, -54)
        },
        {
          id: 'I-1014',
          round: '终面',
          interviewerUserIds: ['U-002'],
          scheduledAt: addDays(today, -45),
          status: '已完成',
          result: '通过',
          risks: '',
          feedbackStatus: '已提交',
          summary: '系统设计能力突出，沟通配合度高，建议录用',
          score: 91,
          submittedAt: addDays(today, -44)
        }
      ],
      expectedSalary: '15k-18k',
      availableDate: addDays(today, -30),
      rejectReason: null,
      leaderEvaluation: '能力突出，建议录用后直接对接微服务改造项目',
      assignedGroup: '技术中心-平台组',
      createdAt: addDays(nowISO(), -65),
      updatedAt: addDays(nowISO(), -10)
    }
  ]

  // Migration: add evaluations array to existing interviews; migrate old single-feedback to per-user evaluations
  applications.forEach((app) => {
    (app.interviews || []).forEach((iv) => {
      if (!Array.isArray(iv.evaluations)) iv.evaluations = []
      if (iv.feedbackStatus === '已提交' && iv.evaluations.length === 0 && iv.status === '已完成') {
        const ids = Array.isArray(iv.interviewerUserIds) && iv.interviewerUserIds.length ? iv.interviewerUserIds : (iv.interviewerUserId ? [iv.interviewerUserId] : [])
        if (ids.length) {
          iv.evaluations = ids.map((userId) => ({
            userId,
            status: '已提交',
            result: iv.result || '-',
            score: iv.score || 0,
            summary: iv.summary || '',
            risks: iv.risks || '',
            submittedAt: iv.submittedAt || iv.updatedAt
          }))
        }
      }
    })
  })

  const offers = [
    {
      id: 'O-2026-0032',
      applicationId: 'A-2026-0188',
      employmentType: '正编',
      levelSuggestion: '工程师',
      expectedJoinDate: addDays(today, 14),
      salaryBaseline: '税前14k',
      negotiationOwner: 'HR',
      negotiationStatus: '成功',
      acceptanceStatus: '待接受',
      status: '待接受',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    // 已完成录用单
    {
      id: 'O-2026-0034',
      applicationId: 'A-2026-0216',
      employmentType: '正编',
      levelSuggestion: '高级工程师',
      expectedJoinDate: addDays(today, -10),
      salaryBaseline: '税前17k',
      negotiationOwner: 'HR',
      negotiationStatus: '成功',
      acceptanceStatus: '已接受',
      status: '已接受',
      createdAt: addDays(nowISO(), -34),
      updatedAt: addDays(nowISO(), -10)
    }
  ]

  const onboardingPackages = [
    {
      id: 'P-2026-0015',
      offerId: 'O-2026-0032',
      packageStatus: '待补件',
      items: [
        { id: 'DOC-1', name: '入职信息表', required: true, status: '待审核', attachmentNames: ['入职信息表-蒋承泽.pdf'], rejectReason: null },
        { id: 'DOC-2', name: '身份证正反面', required: true, status: '未提交', attachmentNames: [], rejectReason: null },
        { id: 'DOC-3', name: '证件照', required: true, status: '未提交', attachmentNames: [], rejectReason: null },
        { id: 'DOC-4', name: '体检报告', required: false, status: '未提交', attachmentNames: [], rejectReason: null }
      ],
      reviewerUserId: 'U-001',
      submitAt: null,
      hrOnboardingStatus: null,
      actualJoinDate: null,
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    // 已完成入职资料包
    {
      id: 'P-2026-0016',
      offerId: 'O-2026-0034',
      packageStatus: '已入职',
      items: [
        { id: 'DOC-5', name: '入职信息表', required: true, status: '通过', attachmentNames: ['入职信息表-林晓薇.pdf'], rejectReason: null },
        { id: 'DOC-6', name: '身份证正反面', required: true, status: '通过', attachmentNames: ['身份证-林晓薇.pdf'], rejectReason: null },
        { id: 'DOC-7', name: '证件照', required: true, status: '通过', attachmentNames: ['证件照-林晓薇.jpg'], rejectReason: null },
        { id: 'DOC-8', name: '体检报告', required: false, status: '通过', attachmentNames: ['体检报告-林晓薇.pdf'], rejectReason: null },
        { id: 'DOC-9', name: '学历证书', required: true, status: '通过', attachmentNames: ['学历证书-林晓薇.pdf'], rejectReason: null }
      ],
      reviewerUserId: 'U-001',
      submitAt: addDays(today, -12),
      hrOnboardingStatus: '已确认入职',
      actualJoinDate: addDays(today, -10),
      createdAt: addDays(nowISO(), -30),
      updatedAt: addDays(nowISO(), -10)
    }
  ]

  const engagements = [
    {
      id: 'E-0001',
      candidateId: 'C-0001',
      orgUnit: '市场发展中心-科寰业务部',
      location: '上海浦东',
      employmentType: '正编',
      positionTitle: '前端开发工程师',
      vendorId: null,
      preTaxSalary: 14000,
      monthlyPackagePrice: 19500,
      regularizationStatus: '待入职',
      startDate: null,
      probationEndDate: null,
      status: '待到岗',
      relatedOfferId: 'O-2026-0032',
      relatedPackageId: 'P-2026-0015',
      badgeStatus: '未申请',
      accessCardStatus: '未申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0002',
      candidateId: 'C-0002',
      orgUnit: '市场发展中心-科寰业务部',
      location: '上海浦东',
      employmentType: '外包',
      positionTitle: '后端开发工程师',
      vendorId: 'V-001',
      preTaxSalary: 12800,
      monthlyPackagePrice: 17800,
      regularizationStatus: '外包在岗',
      startDate: addDays(today, -10),
      probationEndDate: addMonths(addDays(today, -10), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0003',
      candidateId: 'C-0003',
      orgUnit: '市场发展中心-科海业务部',
      location: '上海浦东',
      employmentType: '正编',
      positionTitle: '产品经理',
      vendorId: null,
      preTaxSalary: 8600,
      monthlyPackagePrice: 11200,
      regularizationStatus: '正编试用中',
      startDate: addDays(today, -60),
      probationEndDate: addMonths(addDays(today, -60), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0004',
      candidateId: 'C-0004',
      orgUnit: '市场发展中心-智宴业务部',
      location: '上海闵行',
      employmentType: '外包',
      positionTitle: '系统运维工程师',
      vendorId: 'V-002',
      preTaxSalary: 11800,
      monthlyPackagePrice: 16500,
      regularizationStatus: '外包在岗',
      startDate: addDays(today, -150),
      probationEndDate: addMonths(addDays(today, -150), 3),
      leftDate: addDays(today, 5),
      status: '待离职',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0005',
      candidateId: 'C-0005',
      orgUnit: '市场发展中心-科寰业务部',
      location: '上海浦东',
      employmentType: '外包',
      positionTitle: '系统测试工程师',
      vendorId: 'V-001',
      preTaxSalary: 11200,
      monthlyPackagePrice: 15600,
      regularizationStatus: '外包在岗',
      startDate: addDays(today, -35),
      probationEndDate: addMonths(addDays(today, -35), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0006',
      candidateId: 'C-0006',
      orgUnit: '产品技术中心-产研五组（工程）',
      location: '上海闵行',
      employmentType: '外包',
      positionTitle: '桌面运维工程师',
      vendorId: 'V-002',
      preTaxSalary: 8200,
      monthlyPackagePrice: 12000,
      regularizationStatus: '外包离场',
      startDate: addDays(today, -220),
      probationEndDate: addMonths(addDays(today, -220), 3),
      leftDate: addDays(today, -6),
      status: '离职',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已回收',
      accessCardStatus: '已回收',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0007',
      candidateId: 'C-0007',
      orgUnit: '市场发展中心-科海业务部',
      location: '上海浦东',
      employmentType: '正编',
      positionTitle: '应用系统工程师',
      vendorId: null,
      preTaxSalary: 11500,
      monthlyPackagePrice: 15000,
      regularizationStatus: '已转正编',
      startDate: addDays(today, -140),
      probationEndDate: addMonths(addDays(today, -140), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0008',
      candidateId: 'C-0008',
      orgUnit: '市场发展中心-盈居业务部',
      location: '上海杨浦',
      employmentType: '外包',
      positionTitle: '人工智能工程师',
      vendorId: 'V-001',
      preTaxSalary: 9800,
      monthlyPackagePrice: 13800,
      regularizationStatus: '外包在岗',
      startDate: addDays(today, -5),
      probationEndDate: addMonths(addDays(today, -5), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0009',
      candidateId: 'C-0009',
      orgUnit: '产品技术中心-产研三组（品质、经营）',
      location: '上海静安',
      employmentType: '正编',
      positionTitle: '数据智能工程师',
      vendorId: null,
      preTaxSalary: 10800,
      monthlyPackagePrice: 14100,
      regularizationStatus: '已转正编',
      startDate: addDays(today, -110),
      probationEndDate: addMonths(addDays(today, -110), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0010',
      candidateId: 'C-0010',
      orgUnit: '产品技术中心-产研二组（财务）',
      location: '上海静安',
      employmentType: '正编',
      positionTitle: '项目经理',
      vendorId: null,
      preTaxSalary: 12000,
      monthlyPackagePrice: 15800,
      regularizationStatus: '正编试用中',
      startDate: addDays(today, -45),
      probationEndDate: addMonths(addDays(today, -45), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0011',
      candidateId: 'C-0011',
      orgUnit: '市场发展中心-科海业务部',
      location: '上海浦东',
      employmentType: '正编',
      positionTitle: '界面设计工程师',
      vendorId: null,
      preTaxSalary: 7800,
      monthlyPackagePrice: 10300,
      regularizationStatus: '正编试用中',
      startDate: addDays(today, -15),
      probationEndDate: addMonths(addDays(today, -15), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0012',
      candidateId: 'C-0012',
      orgUnit: '产品技术中心-产研五组（工程）',
      location: '上海浦东',
      employmentType: '外包',
      positionTitle: '技术经理',
      vendorId: 'V-001',
      preTaxSalary: 14500,
      monthlyPackagePrice: 20500,
      regularizationStatus: '外包在岗',
      startDate: addDays(today, -65),
      probationEndDate: addMonths(addDays(today, -65), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0013',
      candidateId: 'C-0013',
      orgUnit: '市场发展中心-逸行业务部',
      location: '上海闵行',
      employmentType: '正编',
      positionTitle: '管培生',
      vendorId: null,
      preTaxSalary: 7200,
      monthlyPackagePrice: 9600,
      regularizationStatus: '正编试用中',
      startDate: addDays(today, -75),
      probationEndDate: addMonths(addDays(today, -75), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0014',
      candidateId: 'C-0014',
      orgUnit: '物业AI研究院-创新二组（Data）',
      location: '上海闵行',
      employmentType: '外包',
      positionTitle: '产品设计工程师',
      vendorId: 'V-002',
      preTaxSalary: 12500,
      monthlyPackagePrice: 17500,
      regularizationStatus: '外包在岗',
      startDate: addDays(today, -95),
      probationEndDate: addMonths(addDays(today, -95), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0015',
      candidateId: 'C-0015',
      orgUnit: '市场发展中心-优易来业务部',
      location: '上海浦东',
      employmentType: '正编',
      positionTitle: '副总监',
      vendorId: null,
      preTaxSalary: 11800,
      monthlyPackagePrice: 15500,
      regularizationStatus: '已转正编',
      startDate: addDays(today, -90),
      probationEndDate: addMonths(addDays(today, -90), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0016',
      candidateId: 'C-0016',
      orgUnit: '市场发展中心-科海业务部',
      location: '上海浦东',
      employmentType: '外包',
      positionTitle: '总监',
      vendorId: 'V-002',
      preTaxSalary: 9800,
      monthlyPackagePrice: 13600,
      regularizationStatus: '外包在岗',
      startDate: addDays(today, -55),
      probationEndDate: addMonths(addDays(today, -55), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0017',
      candidateId: 'C-0017',
      orgUnit: '产品技术中心-产研五组（工程）',
      location: '上海杨浦',
      employmentType: '外包',
      positionTitle: '系统运维工程师',
      vendorId: 'V-001',
      preTaxSalary: 8300,
      monthlyPackagePrice: 11900,
      regularizationStatus: '外包在岗',
      startDate: addDays(today, -25),
      probationEndDate: addMonths(addDays(today, -25), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'E-0018',
      candidateId: 'C-0018',
      orgUnit: '物业AI研究院-创新一组（AI）',
      location: '上海闵行',
      employmentType: '正编',
      positionTitle: '副总经理兼深圳市盈绰投资有限公司首席技术官（CTO）',
      vendorId: null,
      preTaxSalary: 11000,
      monthlyPackagePrice: 14500,
      regularizationStatus: '已转正编',
      startDate: addDays(today, -125),
      probationEndDate: addMonths(addDays(today, -125), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: null,
      relatedPackageId: null,
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    // 已完成入职 - 林晓薇（正编 Java 后端）
    {
      id: 'E-0019',
      candidateId: 'C-0020',
      orgUnit: '市场发展中心-科海业务部',
      location: '上海浦东',
      employmentType: '正编',
      positionTitle: 'Java 后端开发工程师',
      vendorId: null,
      preTaxSalary: 17000,
      monthlyPackagePrice: 22000,
      regularizationStatus: '正编试用中',
      startDate: addDays(today, -10),
      probationEndDate: addMonths(addDays(today, -10), 3),
      leftDate: null,
      status: '在岗',
      relatedOfferId: 'O-2026-0034',
      relatedPackageId: 'P-2026-0016',
      badgeStatus: '已申请',
      accessCardStatus: '已申请',
      createdAt: addDays(nowISO(), -30),
      updatedAt: addDays(nowISO(), -10)
    }
  ]

  const vendorTasks = [
    {
      id: 'T-0001',
      vendorId: 'V-001',
      type: '补件',
      title: '补齐蒋承泽入职资料（身份证/证件照）',
      status: '进行中',
      dueDate: addDays(today, 3),
      relatedType: 'onboardingPackage',
      relatedId: 'P-2026-0015',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'T-0002',
      vendorId: 'V-002',
      type: '上传薪资流水',
      title: '上传唐志强薪资流水、社保及公积金',
      status: '待处理',
      dueDate: addDays(today, 1),
      relatedType: 'salaryCase',
      relatedId: 'S-0002',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    {
      id: 'T-0003',
      vendorId: 'V-001',
      type: '谈薪反馈',
      title: '反馈郝梦洁谈薪结果并确认到岗时间',
      status: '进行中',
      dueDate: addDays(today, 2),
      relatedType: 'salaryCase',
      relatedId: 'S-0003',
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    // 已完成供应商任务
    {
      id: 'T-0004',
      vendorId: 'V-001',
      type: '材料补充',
      title: '补充林晓薇体检报告及学历证书',
      status: '已完成',
      dueDate: addDays(today, -5),
      relatedType: 'onboardingPackage',
      relatedId: 'P-2026-0016',
      createdAt: addDays(nowISO(), -12),
      updatedAt: addDays(nowISO(), -8)
    }
  ]

  const salaryCases = [
    {
      id: 'S-0001',
      applicationId: 'A-2026-0188',
      employmentType: '正编',
      currentStage: '待候选人确认',
      requestedSalary: '13k-15k',
      proposedSalary: '税前14k',
      finalSalary: '税前14k',
      levelSuggestion: '工程师',
      leaderSuggestedSalary: '税前13k',
      vendorId: null,
      salaryProofStatus: '已上传',
      attachments: ['蒋承泽-薪资流水.pdf'],
      syncStatus: '无需同步',
      ownerUserId: 'U-001',
      leaderUserId: 'U-004',
      dueDate: addDays(today, 1),
      note: '已生成录用单 O-2026-0032，等待候选人确认',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      timeline: [
        { id: 'STL-0001', at: addDays(today, -3), byUserId: 'U-001', action: '创建定薪单', note: '面试通过，进入HR定薪流程' },
        { id: 'STL-0002', at: addDays(today, -2), byUserId: 'U-001', action: 'HR提交定薪方案', note: '建议薪资：税前14k，职级：工程师' },
        { id: 'STL-0003', at: addDays(today, -2), byUserId: 'U-004', action: '领导确认最终薪资', note: '最终薪资：税前14k，下一步：HR谈薪' },
        { id: 'STL-0004', at: addDays(today, -1), byUserId: 'U-001', action: '谈薪成功', note: '候选人接受薪资方案，等待正式确认录用' },
        { id: 'STL-0005', at: addDays(today, -1), byUserId: 'U-001', action: '生成录用单', note: '录用单 O-2026-0032 已生成' }
      ]
    },
    {
      id: 'S-0002',
      applicationId: 'A-2026-0212',
      employmentType: '外包',
      currentStage: '待上传薪资流水',
      requestedSalary: '12k-13k',
      proposedSalary: '',
      finalSalary: '',
      levelSuggestion: '工程师',
      leaderSuggestedSalary: '',
      vendorId: 'V-002',
      salaryProofStatus: '待上传',
      attachments: [],
      syncStatus: '待同步',
      ownerUserId: 'U-001',
      leaderUserId: 'U-004',
      dueDate: addDays(today, 2),
      note: '等待外包单位上传薪资流水（含社保、公积金），HR 据此定薪',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      timeline: [
        { id: 'STL-0006', at: addDays(today, -1), byUserId: 'U-001', action: '创建定薪单', note: '面试通过，等待外包单位上传薪资流水' }
      ]
    },
    {
      id: 'S-0003',
      applicationId: 'A-2026-0213',
      employmentType: '外包',
      currentStage: '供应商谈薪中',
      requestedSalary: '11k-12k',
      proposedSalary: '税前11.5k',
      finalSalary: '税前11.5k',
      levelSuggestion: '工程师',
      leaderSuggestedSalary: '税前10k-12k',
      vendorId: 'V-001',
      salaryProofStatus: '已上传',
      attachments: ['郝梦洁-薪资流水.pdf', '郝梦洁-近12月收入证明.pdf'],
      syncStatus: '供应商已接收',
      ownerUserId: 'U-001',
      leaderUserId: 'U-004',
      dueDate: addDays(today, 3),
      note: '已同步供应商进行谈薪，等待反馈候选人接受结果',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      timeline: [
        { id: 'STL-0007', at: addDays(today, -5), byUserId: 'U-001', action: '创建定薪单', note: '面试通过，等待外包单位上传薪资流水' },
        { id: 'STL-0008', at: addDays(today, -4), byUserId: 'U-001', action: 'HR确认收到薪资流水', note: '薪资流水材料已确认，可进入定薪' },
        { id: 'STL-0009', at: addDays(today, -3), byUserId: 'U-001', action: 'HR提交定薪方案', note: '建议薪资：税前11.5k，职级：工程师' },
        { id: 'STL-0010', at: addDays(today, -3), byUserId: 'U-004', action: '领导确认最终薪资', note: '最终薪资：税前11.5k，下一步：同步供应商' },
        { id: 'STL-0011', at: addDays(today, -2), byUserId: 'U-001', action: '同步供应商', note: '已同步定薪方案给东湖人力伙伴' },
        { id: 'STL-0012', at: addDays(today, -2), byUserId: 'V-001', action: '供应商确认接收', note: '东湖人力伙伴 已接收定薪单' }
      ]
    },
    {
      id: 'S-0004',
      applicationId: 'A-2026-0211',
      employmentType: '正编',
      currentStage: '待提交HR定薪',
      requestedSalary: '8k-9k',
      proposedSalary: '',
      finalSalary: '',
      levelSuggestion: '经理',
      leaderSuggestedSalary: '税前9k',
      vendorId: null,
      salaryProofStatus: '不适用',
      attachments: [],
      syncStatus: '无需同步',
      ownerUserId: 'U-002',
      leaderUserId: 'U-002',
      dueDate: addDays(today, 2),
      note: '用人部门待确认产品经理编制和建议薪资后提交招聘配置',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      timeline: [
        { id: 'STL-0013', at: addDays(today, -1), byUserId: 'U-002', action: '创建定薪单', note: '面试通过，进入HR定薪流程' }
      ]
    },
    // 已完成定薪单
    {
      id: 'S-0005',
      applicationId: 'A-2026-0216',
      employmentType: '正编',
      currentStage: '已接受',
      requestedSalary: '15k-18k',
      proposedSalary: '税前17k',
      finalSalary: '税前17k',
      levelSuggestion: '高级工程师',
      leaderSuggestedSalary: '税前16k',
      vendorId: null,
      salaryProofStatus: '已上传',
      attachments: ['林晓薇-薪资流水.pdf'],
      syncStatus: '无需同步',
      ownerUserId: 'U-001',
      leaderUserId: 'U-002',
      dueDate: addDays(today, -20),
      note: '已完成谈薪并确认，候选人已入职',
      createdAt: addDays(nowISO(), -40),
      updatedAt: addDays(nowISO(), -10),
      timeline: [
        { id: 'STL-0014', at: addDays(today, -40), byUserId: 'U-002', action: '创建定薪单', note: '面试通过，进入HR定薪流程' },
        { id: 'STL-0015', at: addDays(today, -38), byUserId: 'U-001', action: 'HR提交定薪方案', note: '建议薪资：税前17k，职级：高级工程师' },
        { id: 'STL-0016', at: addDays(today, -37), byUserId: 'U-002', action: '领导确认最终薪资', note: '最终薪资：税前17k，下一步：HR谈薪' },
        { id: 'STL-0017', at: addDays(today, -35), byUserId: 'U-001', action: '谈薪成功', note: '候选人接受薪资方案' },
        { id: 'STL-0018', at: addDays(today, -34), byUserId: 'U-001', action: '候选人确认录用', note: '已确认接受 offer，进入入职流程' }
      ]
    }
  ]

  return {
    _version: STORE_VERSION,
    vendors,
    users,
    roleTemplates,
    currentUserId: persistedCurrentUserId(),
    dataMutationKey: 0,
    demands,
    candidates: normalizedCandidates,
    applications,
    offers,
    salaryCases,
    onboardingPackages,
    engagements,
    vendorTasks
  }
}

export const useDemoStore = defineStore('demo', {
  state: () => buildInitialData(),
  persist: {
    storage: localStorage,
    afterHydrate: (ctx) => {
      if (ctx.store._version !== STORE_VERSION) {
        ctx.store.$patch(buildInitialData())
      }
    }
  },
  getters: {
    currentUser(state) {
      return state.users.find((u) => u.id === state.currentUserId) || null
    },
    currentUserRoles(state) {
      const user = state.users.find((u) => u.id === state.currentUserId) || null
      return normalizeRoles(user)
    },
    currentUserDisplayRole(state) {
      const user = state.users.find((u) => u.id === state.currentUserId) || null
      return resolveUserDisplayRole(user)
    },
    currentUserOrgUnits(state) {
      const user = state.users.find((u) => u.id === state.currentUserId) || null
      return user?.orgUnits || null
    },
    currentUserVendorId(state) {
      const user = state.users.find((u) => u.id === state.currentUserId) || null
      return user?.vendorId || null
    },
    orgUnits(state) {
      return uniqSorted([...ORG_UNITS, ...state.demands.map((d) => d.orgUnit), ...state.engagements.map((e) => e.orgUnit)])
    },
    scopedDemands(state) {
      const user = state.users.find((u) => u.id === state.currentUserId) || null
      const roles = normalizeRoles(user)
      const orgUnits = Array.isArray(user?.orgUnits) ? user.orgUnits : []
      const vendorId = user?.vendorId || null

      if (!user) return state.demands
      if (roles.includes('Admin') || roles.includes('HR')) return state.demands
      if (roles.includes('Vendor')) {
        return state.demands.filter((d) =>
          (d.vendorSyncs || []).some((row) => row.vendorId === vendorId && ['已同步', '已暂停'].includes(row.status))
        )
      }
      if (roles.includes('Interviewer')) {
        const demandIds = new Set(
          state.applications
            .filter((a) => (a.interviews || []).some((i) => this.interviewerIdsForInterview(i).includes(user.id)))
            .map((a) => a.demandId)
        )
        return state.demands.filter((d) => demandIds.has(d.id))
      }
      if (roles.includes('Manager') || roles.includes('HiringLead')) {
        return state.demands.filter((d) => {
          if (orgUnits.length && orgUnits.includes(d.orgUnit)) return true
          return [d.requesterUserId, d.recruitmentOwnerUserId, d.resumeReceiverUserId].includes(user.id)
        })
      }
      return []
    },
    scopedDemandById() {
      return (id) => this.scopedDemands.find((d) => d.id === id) || null
    },
    scopedApplications(state) {
      const user = state.users.find((u) => u.id === state.currentUserId) || null
      const roles = normalizeRoles(user)
      const vendorId = user?.vendorId || null

      let apps = []
      if (!user) {
        apps = state.applications
      } else if (roles.includes('Admin') || roles.includes('HR')) {
        apps = state.applications
      } else if (roles.includes('Interviewer')) {
        apps = state.applications.filter((a) => (a.interviews || []).some((i) => this.interviewerIdsForInterview(i).includes(user.id)))
      } else {
        const visibleDemandIds = new Set(this.scopedDemands.map((d) => d.id))
        apps = state.applications.filter((a) => visibleDemandIds.has(a.demandId))
      }

      if (roles.includes('Vendor')) {
        apps = apps.filter((a) => (state.candidates.find((c) => c.id === a.candidateId)?.vendorId || null) === vendorId)
      }

      return apps
    },
    scopedApplicationById() {
      return (id) => this.scopedApplications.find((a) => a.id === id) || null
    },
    scopedCandidates(state) {
      const user = state.users.find((u) => u.id === state.currentUserId) || null
      const roles = normalizeRoles(user)
      const vendorId = user?.vendorId || null

      if (!user) return state.candidates
      if (roles.includes('Admin') || roles.includes('HR')) return state.candidates
      if (roles.includes('Vendor')) return state.candidates.filter((c) => (c.vendorId || null) === vendorId)
      if (roles.includes('Manager') || roles.includes('HiringLead')) {
        const candidateIds = new Set(this.scopedApplications.map((a) => a.candidateId))
        return state.candidates.filter((c) => {
          if (candidateIds.has(c.id)) return true
          if (!Array.isArray(user?.orgUnits) || !user.orgUnits.length) return false
          return user.orgUnits.includes(c.intakeOrgUnit)
        })
      }

      const candidateIds = new Set(this.scopedApplications.map((a) => a.candidateId))
      return state.candidates.filter((c) => candidateIds.has(c.id))
    },
    scopedCandidateById() {
      return (id) => this.scopedCandidates.find((c) => c.id === id) || null
    },
    scopedOffers(state) {
      const appIds = new Set(this.scopedApplications.map((a) => a.id))
      return state.offers.filter((o) => appIds.has(o.applicationId))
    },
    scopedOfferById() {
      return (id) => this.scopedOffers.find((o) => o.id === id) || null
    },
    scopedOnboardingPackages(state) {
      const offerIds = new Set(this.scopedOffers.map((o) => o.id))
      return state.onboardingPackages.filter((p) => offerIds.has(p.offerId))
    },
    scopedOnboardingById() {
      return (id) => this.scopedOnboardingPackages.find((p) => p.id === id) || null
    },
    scopedEngagements(state) {
      const user = state.users.find((u) => u.id === state.currentUserId) || null
      const roles = normalizeRoles(user)
      const vendorId = user?.vendorId || null

      if (!user) return state.engagements
      if (roles.includes('Admin') || roles.includes('HR')) return state.engagements
      if (roles.includes('Vendor')) return state.engagements.filter((e) => (e.vendorId || null) === vendorId)

      const offerIds = new Set(this.scopedOffers.map((o) => o.id))
      return state.engagements.filter((e) => e.relatedOfferId && offerIds.has(e.relatedOfferId))
    },
    scopedEngagementById() {
      return (id) => this.scopedEngagements.find((e) => e.id === id) || null
    },
    demandById: (state) => (id) => state.demands.find((d) => d.id === id) || null,
    candidateById: (state) => (id) => state.candidates.find((c) => c.id === id) || null,
    applicationById: (state) => (id) => state.applications.find((a) => a.id === id) || null,
    offerById: (state) => (id) => state.offers.find((o) => o.id === id) || null,
    salaryCaseById: (state) => (id) => state.salaryCases.find((item) => item.id === id) || null,
    onboardingById: (state) => (id) => state.onboardingPackages.find((p) => p.id === id) || null,
    engagementById: (state) => (id) => state.engagements.find((e) => e.id === id) || null,
    vendorById: (state) => (id) => state.vendors.find((v) => v.id === id) || null,
    roleTemplateById: (state) => (id) => state.roleTemplates.find((item) => item.id === id) || null,
    activeRoleTemplates(state) {
      return state.roleTemplates
        .slice()
        .sort((a, b) => String(a.label || '').localeCompare(String(b.label || '')))
    },
    vendorTaskById: (state) => (id) => state.vendorTasks.find((t) => t.id === id) || null,
    roleDisplayName: () => (role) => roleDisplayName(role),
    userDisplayRoleById: (state) => (userId) => {
      const user = state.users.find((u) => u.id === userId) || null
      return resolveUserDisplayRole(user)
    },
    allInterviewRounds(state) {
      const _key = state.dataMutationKey
      void _key
      const apps = this.scopedApplications
      const rows = []
      apps.forEach((app) => {
        const demand = state.demands.find((d) => d.id === app.demandId)
        const candidate = state.candidates.find((c) => c.id === app.candidateId)
        ;(app.interviews || []).forEach((interview) => {
          const ids = this.interviewerIdsForInterview(interview)
          const interviewerNames = ids.map((id) => state.users.find((u) => u.id === id)?.name || id).join('、')
          rows.push({
            ...interview,
            applicationId: app.id,
            demandId: app.demandId,
            candidateId: app.candidateId,
            candidateName: candidate?.name || '-',
            demandTitle: demand?.title || '-',
            orgUnit: demand?.orgUnit || '-',
            interviewerName: interviewerNames || '-'
          })
        })
      })
      return rows
    },
    stats(state) {
      const demandOpen = state.demands.filter((d) => d.status !== '已关闭').length
      const candidates = state.candidates.length
      const applications = state.applications.length
      const offers = state.offers.length
      const onboarding = state.onboardingPackages.length
      return { demandOpen, candidates, applications, offers, onboarding }
    },
    /** 每个进行中需求的管线缺口快照：headcount - pipeline - onboarded */
    demandPipelineSnapshot(state) {
      const demandById = new Map(state.demands.map((d) => [d.id, d]))
      const appsByDemand = new Map()
      state.applications.forEach((a) => {
        if (!appsByDemand.has(a.demandId)) appsByDemand.set(a.demandId, [])
        appsByDemand.get(a.demandId).push(a)
      })
      const salaryCasesByApp = new Map()
      state.salaryCases.forEach((item) => {
        if (item.applicationId) salaryCasesByApp.set(item.applicationId, item)
      })
      const onboardedByDemand = new Map()
      state.engagements
        .filter((e) => e.status === '在岗' || e.status === '待到岗')
        .forEach((e) => {
          const offer = e.relatedOfferId ? state.offers.find((o) => o.id === e.relatedOfferId) : null
          const app = offer ? state.applications.find((a) => a.id === offer.applicationId) : null
          const demandId = app?.demandId
          if (!demandId) return
          onboardedByDemand.set(demandId, (onboardedByDemand.get(demandId) || 0) + 1)
        })

      return state.demands
        .filter((d) => d.status === '进行中' && d.handoffStage === '招聘中')
        .map((d) => {
          const apps = appsByDemand.get(d.id) || []
          // 面试已通过（stage === '通过'）
          const passedApps = apps.filter((a) => a.stage === '通过')
          // 有活跃定薪单的（处于定薪/谈薪流程中，尚未入职）
          const activeSalaryAppIds = new Set()
          state.salaryCases
            .filter((item) => !['已接受', '已拒绝', '已关闭'].includes(item.currentStage))
            .forEach((item) => {
              if (item.applicationId) activeSalaryAppIds.add(item.applicationId)
            })
          const pipelineApps = apps.filter(
            (a) => a.stage === '通过' || activeSalaryAppIds.has(a.id)
          )
          const pipelineCount = new Set(pipelineApps.map((a) => a.id)).size
          const onboardedCount = onboardedByDemand.get(d.id) || 0
          const headcount = Number(d.headcount) || 0
          const gap = headcount - onboardedCount - pipelineCount
          const totalCandidates = apps.length
          return {
            demandId: d.id,
            demandTitle: d.title,
            orgUnit: d.orgUnit,
            headcount,
            totalCandidates,
            pipelineCount,
            onboardedCount,
            gap,
            needsResumes: gap > 0,
            updatedAt: d.updatedAt,
            recruitmentOwnerUserId: d.recruitmentOwnerUserId,
            requesterUserId: d.requesterUserId,
            hrOwnerUserId: d.hrOwnerUserId,
            vendorIds: d.vendorIds || [],
            vendorSyncs: d.vendorSyncs || []
          }
        })
    },
    dashboardSummaryByOrg(state) {
      const demandsByOrg = new Map()
      state.demands.forEach((d) => {
        const key = d.orgUnit || '-'
        if (!demandsByOrg.has(key)) demandsByOrg.set(key, [])
        demandsByOrg.get(key).push(d)
      })

      const appsByDemandId = new Map()
      state.applications.forEach((a) => {
        if (!appsByDemandId.has(a.demandId)) appsByDemandId.set(a.demandId, [])
        appsByDemandId.get(a.demandId).push(a)
      })

      const appById = new Map(state.applications.map((a) => [a.id, a]))
      const offersByAppId = new Map()
      state.offers.forEach((o) => {
        if (!offersByAppId.has(o.applicationId)) offersByAppId.set(o.applicationId, [])
        offersByAppId.get(o.applicationId).push(o)
      })
      const demandById = new Map(state.demands.map((d) => [d.id, d]))
      const offerById = new Map(state.offers.map((o) => [o.id, o]))

      const packagesByOfferId = new Map()
      state.onboardingPackages.forEach((p) => {
        if (!packagesByOfferId.has(p.offerId)) packagesByOfferId.set(p.offerId, [])
        packagesByOfferId.get(p.offerId).push(p)
      })

      const engagementsByDemandId = new Map()
      state.engagements.forEach((e) => {
        const offer = e.relatedOfferId ? offerById.get(e.relatedOfferId) : null
        const app = offer ? appById.get(offer.applicationId) : null
        const demand = app ? demandById.get(app.demandId) : null
        if (!demand) return
        if (!engagementsByDemandId.has(demand.id)) engagementsByDemandId.set(demand.id, [])
        engagementsByDemandId.get(demand.id).push(e)
      })

      const rows = uniqSorted(Array.from(demandsByOrg.keys())).map((orgUnit) => {
        const demands = demandsByOrg.get(orgUnit) || []
        const openDemands = demands.filter((d) => d.status !== '已关闭')
        const ongoingDemands = demands.filter((d) => d.status === '进行中')
        const pendingDemands = demands.filter((d) => d.status === '待审批')
        const openHeadcount = openDemands.reduce((sum, d) => sum + Number(d.headcount || 0), 0)

        const apps = []
        demands.forEach((d) => {
          const arr = appsByDemandId.get(d.id) || []
          arr.forEach((x) => apps.push(x))
        })

        const candidateIds = uniqSorted(apps.map((a) => a.candidateId))
        const offers = []
        apps.forEach((a) => {
          const arr = offersByAppId.get(a.id) || []
          arr.forEach((x) => offers.push(x))
        })

        const activeOffers = offers.filter((o) => o.status !== '关闭')
        const offerTodos = activeOffers.filter((o) => ['待审批', '待接受'].includes(o.status))

        const packages = []
        activeOffers.forEach((o) => {
          const arr = packagesByOfferId.get(o.id) || []
          arr.forEach((x) => packages.push(x))
        })

        const packageTodos = packages.filter((p) => ['待补件', '待审核'].includes(p.packageStatus))
        const noAppDemands = ongoingDemands.filter((d) => (appsByDemandId.get(d.id) || []).length === 0)
        const onboardedCount = demands.reduce((sum, d) => {
          const engagementRows = engagementsByDemandId.get(d.id) || []
          return sum + engagementRows.filter((e) => e.status === '在岗').length
        }, 0)

        const riskCount = pendingDemands.length + noAppDemands.length + offerTodos.length + packageTodos.length

        const positionsByTitle = new Map()
        demands.forEach((d) => {
          const key = d.title || '-'
          if (!positionsByTitle.has(key)) {
            positionsByTitle.set(key, {
              key: `${orgUnit}__${key}`,
              orgUnit,
              title: key,
              headcount: 0,
              demandIds: [],
              demandOngoing: 0,
              demandPending: 0,
              noApplicationsDemands: 0,
              candidatesSet: new Set(),
              applications: 0,
              offerTodos: 0,
              onboardingTodos: 0,
              onboarded: 0,
              flow: {
                screening: 0,
                interviewing: 0,
                passed: 0,
                offering: 0,
                onboarded: 0
              }
            })
          }

          const row = positionsByTitle.get(key)
          row.headcount += Number(d.status !== '已关闭' ? d.headcount || 0 : 0)
          row.demandIds.push(d.id)
          if (d.status === '进行中') row.demandOngoing += 1
          if (d.status === '待审批') row.demandPending += 1

          const demandApps = appsByDemandId.get(d.id) || []
          if (d.status === '进行中' && !demandApps.length) row.noApplicationsDemands += 1

          const engagementRows = engagementsByDemandId.get(d.id) || []
          const onboardedCountByDemand = engagementRows.filter((e) => e.status === '在岗').length
          row.onboarded += onboardedCountByDemand
          row.flow.onboarded += onboardedCountByDemand

          demandApps.forEach((a) => {
            row.candidatesSet.add(a.candidateId)
            row.applications += 1
            const activeOffersByApp = (offersByAppId.get(a.id) || []).filter((o) => o.status !== '关闭')
            const activeOffer = activeOffersByApp[0] || null
            const activePackages = activeOffer ? packagesByOfferId.get(activeOffer.id) || [] : []
            const hasOnboardedPackage = activePackages.some((p) => p.packageStatus === '已入职')

            if (hasOnboardedPackage) {
              return
            }

            if (activeOffer) {
              row.flow.offering += 1
              if (['待审批', '待接受'].includes(activeOffer.status)) row.offerTodos += 1
              row.onboardingTodos += activePackages.filter((p) => ['待补件', '待审核'].includes(p.packageStatus)).length
              return
            }

            if (a.stage === '通过') {
              row.flow.passed += 1
              return
            }

            if (['一面', '终面'].includes(a.stage)) {
              row.flow.interviewing += 1
              return
            }

            row.flow.screening += 1
          })
        })

        const positions = Array.from(positionsByTitle.values()).map((row) => {
          const candidates = row.candidatesSet.size
          const riskCount =
            row.demandPending + row.noApplicationsDemands + row.offerTodos + row.onboardingTodos + (row.headcount > row.onboarded ? 0 : 0)
          const totalFlow =
            row.flow.screening + row.flow.interviewing + row.flow.passed + row.flow.offering + row.flow.onboarded
          const progressPercent = clampPercent((row.onboarded / Math.max(row.headcount, 1)) * 100)
          const flowSegments = [
            { key: 'screening', label: '初筛', value: row.flow.screening, color: '#94a3b8' },
            { key: 'interviewing', label: '面试中', value: row.flow.interviewing, color: '#f59e0b' },
            { key: 'passed', label: '通过', value: row.flow.passed, color: '#60a5fa' },
            { key: 'offering', label: '录用中', value: row.flow.offering, color: '#a78bfa' },
            { key: 'onboarded', label: '已到岗', value: row.flow.onboarded, color: '#22c55e' }
          ].map((segment) => ({
            ...segment,
            percent: totalFlow ? clampPercent((segment.value / totalFlow) * 100) : 0
          }))

          return {
            key: row.key,
            orgUnit: row.orgUnit,
            title: row.title,
            headcount: row.headcount,
            demandOngoing: row.demandOngoing,
            demandPending: row.demandPending,
            noApplicationsDemands: row.noApplicationsDemands,
            candidates,
            applications: row.applications,
            offerTodos: row.offerTodos,
            onboardingTodos: row.onboardingTodos,
            onboarded: row.onboarded,
            progressPercent,
            progressText: `${row.onboarded}/${row.headcount || 0}`,
            flowTotal: totalFlow,
            flowSegments,
            flowSummary: `初筛 ${row.flow.screening} / 面试中 ${row.flow.interviewing} / 通过 ${row.flow.passed} / 录用中 ${row.flow.offering} / 已到岗 ${row.flow.onboarded}`,
            riskCount
          }
        })

        positions.sort((a, b) => b.riskCount - a.riskCount || b.progressPercent - a.progressPercent || a.title.localeCompare(b.title))

        return {
          orgUnit,
          demandOpen: openDemands.length,
          headcount: openHeadcount,
          demandOngoing: ongoingDemands.length,
          demandPending: pendingDemands.length,
          applications: apps.length,
          candidates: candidateIds.length,
          offers: activeOffers.length,
          offerTodos: offerTodos.length,
          onboardingTodos: packageTodos.length,
          noApplicationsDemands: noAppDemands.length,
          onboarded: onboardedCount,
          progressPercent: clampPercent((onboardedCount / Math.max(openHeadcount, 1)) * 100),
          progressText: `${onboardedCount}/${openHeadcount || 0}`,
          positions,
          riskCount
        }
      })

      rows.sort((a, b) => b.riskCount - a.riskCount || b.demandOngoing - a.demandOngoing || a.orgUnit.localeCompare(b.orgUnit))
      return rows
    },
    dashboardRisks(state) {
      const visibleDemands = this.scopedDemands
      const visibleDemandIds = new Set(visibleDemands.map((d) => d.id))
      const demandById = new Map(state.demands.map((d) => [d.id, d]))
      const appsByDemandId = new Map()
      state.applications.forEach((a) => {
        if (!appsByDemandId.has(a.demandId)) appsByDemandId.set(a.demandId, [])
        appsByDemandId.get(a.demandId).push(a)
      })

      const appById = new Map(state.applications.map((a) => [a.id, a]))
      const offerById = new Map(state.offers.map((o) => [o.id, o]))
      const now = nowISO()

      const items = []

      visibleDemands
        .filter((d) => d.status === '待审批')
        .forEach((d) => {
          const days = diffDays(d.updatedAt, now)
          items.push({
            id: `risk-demand-approve-${d.id}`,
            level: days >= 2 ? 'danger' : 'warning',
            type: '审批',
            orgUnit: d.orgUnit || '-',
            title: `待审批需求 ${d.id}（${d.title}）已停留 ${days} 天`,
            link: { path: `/demands/${d.id}` }
          })
        })

      visibleDemands
        .filter((d) => d.status === '进行中')
        .filter((d) => (appsByDemandId.get(d.id) || []).length === 0)
        .forEach((d) => {
          const days = diffDays(d.updatedAt, now)
          items.push({
            id: `risk-demand-empty-${d.id}`,
            level: days >= 3 ? 'danger' : 'warning',
            type: '渠道',
            orgUnit: d.orgUnit || '-',
            title: `需求 ${d.id}（${d.title}）暂无应聘记录，已停留 ${days} 天`,
            link: { path: `/demands/${d.id}` }
          })
        })

      visibleDemands.forEach((d) => {
        ;(d.vendorSyncs || [])
          .filter((row) => ['待同步', '未启用', '已暂停'].includes(row.status))
          .forEach((row) => {
            const days = diffDays(row.syncedAt || d.updatedAt, now)
            items.push({
              id: `risk-demand-vendor-${d.id}-${row.vendorId}`,
              level: days >= 2 ? 'warning' : 'info',
              type: '供应商',
              orgUnit: d.orgUnit || '-',
              title: `需求 ${d.id} 待同步 ${this.vendorById(row.vendorId)?.name || row.vendorId}`,
              link: { path: `/demands/${d.id}` }
            })
          })
      })

      state.offers
        .filter((o) => {
          const app = appById.get(o.applicationId) || null
          return app ? visibleDemandIds.has(app.demandId) : false
        })
        .filter((o) => o.status === '待审批')
        .forEach((o) => {
          const app = appById.get(o.applicationId) || null
          const demand = app ? demandById.get(app.demandId) : null
          const days = diffDays(o.updatedAt, now)
          items.push({
            id: `risk-offer-approve-${o.id}`,
            level: days >= 2 ? 'danger' : 'warning',
            type: '审批',
            orgUnit: demand?.orgUnit || '-',
            title: `待审批录用单 ${o.id} 已停留 ${days} 天`,
            link: { path: `/offers/${o.id}` }
          })
        })

      state.offers
        .filter((o) => {
          const app = appById.get(o.applicationId) || null
          return app ? visibleDemandIds.has(app.demandId) : false
        })
        .filter((o) => o.status === '待接受')
        .forEach((o) => {
          const app = appById.get(o.applicationId) || null
          const demand = app ? demandById.get(app.demandId) : null
          const days = diffDays(o.updatedAt, now)
          items.push({
            id: `risk-offer-accept-${o.id}`,
            level: days >= 7 ? 'danger' : days >= 3 ? 'warning' : 'info',
            type: '提醒',
            orgUnit: demand?.orgUnit || '-',
            title: `录用单 ${o.id} 待接受，已停留 ${days} 天`,
            link: { path: `/offers/${o.id}` }
          })
        })

      state.onboardingPackages
        .filter((p) => ['待补件', '待审核'].includes(p.packageStatus))
        .forEach((p) => {
          const offer = offerById.get(p.offerId) || null
          const app = offer ? appById.get(offer.applicationId) : null
          const demand = app ? demandById.get(app.demandId) : null
          if (app && !visibleDemandIds.has(app.demandId)) return
          const days = diffDays(p.updatedAt, now)
          items.push({
            id: `risk-package-${p.id}`,
            level: p.packageStatus === '待补件' ? (days >= 2 ? 'danger' : 'warning') : 'warning',
            type: '资料',
            orgUnit: demand?.orgUnit || '-',
            title: `资料包 ${p.id} ${p.packageStatus}，已停留 ${days} 天`,
            link: { path: `/onboarding/${p.id}` }
          })
        })

      return items.slice(0, 20)
    },
    todos(state) {
      const items = []

      this.scopedDemands
        .filter((d) => d.status === '待审批')
        .forEach((d) => {
          items.push({ id: `todo-demand-${d.id}`, type: '审批', title: `审批需求 ${d.id}（${d.title}）`, link: `/demands/${d.id}` })
        })

      this.scopedDemands.forEach((d) => {
        ;(d.vendorSyncs || [])
          .filter((row) => ['待同步', '未启用', '已暂停'].includes(row.status))
          .forEach((row) => {
            items.push({
              id: `todo-demand-vendor-${d.id}-${row.vendorId}`,
              type: '供应商',
              title: `同步需求 ${d.id} 给 ${this.vendorById(row.vendorId)?.name || row.vendorId}`,
              link: `/demands/${d.id}`
            })
          })
      })

      state.offers
        .filter((o) => o.status === '待审批')
        .forEach((o) => {
          items.push({ id: `todo-offer-approve-${o.id}`, type: '审批', title: `审批录用单 ${o.id}`, link: `/offers/${o.id}` })
        })

      state.offers
        .filter((o) => o.status === '待接受')
        .forEach((o) => {
          items.push({ id: `todo-offer-accept-${o.id}`, type: '确认', title: `确认录用单 ${o.id} 接受状态`, link: `/offers/${o.id}` })
        })

      state.onboardingPackages
        .filter((p) => p.packageStatus === '待审核')
        .forEach((p) => {
          items.push({ id: `todo-package-${p.id}`, type: '审核', title: `审核入职资料包 ${p.id}`, link: `/onboarding/${p.id}` })
        })

      state.vendorTasks
        .filter((t) => t.status !== '已完成')
        .forEach((t) => {
          items.push({ id: `todo-vendor-${t.id}`, type: '协同', title: `供应商任务：${t.title}`, link: '/vendor-tasks' })
        })

      return items.slice(0, 8)
    }
  },
  actions: {
    setCurrentUser(userId) {
      const exists = this.users.some((u) => u.id === userId)
      if (!exists) return
      this.currentUserId = userId
      this.dataMutationKey++
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('demo:currentUserId', userId)
        }
      } catch {}
    },
    touch(entity) {
      entity.updatedAt = nowISO()
    },
    createRoleTemplate(payload = {}) {
      const baseId = String(payload.id || payload.label || 'role-template')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || pickId('tpl').toLowerCase()
      const nextId = this.roleTemplates.some((item) => item.id === baseId) ? `${baseId}-${Date.now()}` : baseId
      const created = createRoleTemplateRecord({ ...payload, id: nextId, updatedAt: nowISO() })
      this.roleTemplates.unshift(created)
      return created
    },
    updateRoleTemplate(templateId, payload = {}) {
      const template = this.roleTemplates.find((item) => item.id === templateId)
      if (!template) return null
      const next = createRoleTemplateRecord({
        ...template,
        ...payload,
        id: template.id,
        updatedAt: nowISO()
      })
      Object.assign(template, next)
      return template
    },
    deleteRoleTemplate(templateId) {
      const index = this.roleTemplates.findIndex((item) => item.id === templateId)
      if (index < 0) return false
      this.roleTemplates.splice(index, 1)
      return true
    },
    updateDemandBasics(demandId, patch) {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return null
      const allowedKeys = [
        'roleTemplateId',
        'title',
        'demandType',
        'headcount',
        'orgUnit',
        'location',
        'targetStartDate',
        'priority',
        'employmentIntent',
        'replacementTarget',
        'replacementReason',
        'positionSequence',
        'positionLevel',
        'reportTo',
        'teamContext',
        'jobResponsibilities',
        'mustRequirements',
        'plusRequirements',
        'educationRequirement',
        'experienceRequirement',
        'skillTags',
        'interviewFocuses',
        'nonNegotiables',
        'staffingStatus',
        'budgetRange',
        'travelRequired',
        'travelFrequency',
        'preferredChannels',
        'vendorSyncEnabled',
        'vendorIds',
        'vendorRequirement',
        'vendorSla',
        'requesterUserId',
        'recruitmentOwnerUserId',
        'hrOwnerUserId',
        'resumeReceiverUserId'
      ]
      allowedKeys.forEach((key) => {
        if (Object.prototype.hasOwnProperty.call(patch || {}, key)) demand[key] = patch[key]
      })
      demand.publishChannels = createDemandPublishChannels(demand.hrOwnerUserId || this.currentUserId, demand.publishChannels)
      demand.vendorSyncs = createDemandVendorSyncs(this.vendors, demand, demand.vendorSyncs)
      this.touch(demand)
      return demand
    },
    pushDemandTimeline(demandId, action, note = '') {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return
      if (!Array.isArray(demand.timeline)) demand.timeline = []
      demand.timeline.unshift({
        id: pickId('TL'),
        at: nowISO(),
        byUserId: this.currentUserId,
        action,
        note
      })
      this.touch(demand)
    },
    submitDemandApproval(demandId) {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return
      if (demand.status !== '草稿') return
      demand.status = '待审批'
      this.pushDemandTimeline(demandId, '提交审批', '需求已提交审批流程')
      this.touch(demand)
    },
    approveDemand(demandId) {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return
      if (demand.status !== '待审批') return
      demand.status = '进行中'
      demand.handoffStage = 'HR处理中'
      demand.requestConfirmedAt = nowISO()
      demand.handedToHrAt = nowISO()
      demand.hrReceivedAt = nowISO()
      // 初始化外包同步记录，确保后续可直接同步
      if (!demand.vendorSyncs || !demand.vendorSyncs.length) {
        demand.vendorSyncs = createDemandVendorSyncs(this.vendors, demand, demand.vendorSyncs)
      }
      this.pushDemandTimeline(demandId, '审批通过', '需求已审批通过并自动转交HR，HR可直接发布网站并同步外包单位')
      this.touch(demand)
    },
    rejectDemand(demandId) {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return
      if (demand.status !== '待审批') return
      demand.status = '草稿'
      this.pushDemandTimeline(demandId, '审批驳回', '需求退回草稿待补充')
      this.touch(demand)
    },
    closeDemand(demandId) {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return
      if (demand.status !== '进行中') return
      demand.status = '已关闭'
      this.pushDemandTimeline(demandId, '关闭需求', '关闭后禁止新增应聘')
      this.touch(demand)
    },
    publishDemandChannel(demandId, channelId) {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return null
      const channel = (demand.publishChannels || []).find((item) => item.id === channelId)
      if (!channel) return null
      channel.status = '已发布'
      channel.publishedAt = nowISO()
      channel.closedAt = null
      this.pushDemandTimeline(demandId, '发布招聘网站', `${channel.name} 已发布`)
      if (demand.handoffStage === 'HR处理中') {
        demand.handoffStage = '招聘中'
      }
      this.touch(demand)
      return channel
    },
    closeDemandChannel(demandId, channelId) {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return null
      const channel = (demand.publishChannels || []).find((item) => item.id === channelId)
      if (!channel) return null
      if (channel.status !== '已发布') return null
      channel.status = '已下线'
      channel.closedAt = nowISO()
      this.pushDemandTimeline(demandId, '下线招聘网站', `${channel.name} 已下线`)
      this.touch(demand)
      return channel
    },
    syncDemandVendor(demandId, vendorId) {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return null
      const row = (demand.vendorSyncs || []).find((item) => item.vendorId === vendorId)
      if (!row) return null
      row.status = '已同步'
      row.syncedAt = nowISO()
      row.pausedAt = null
      this.pushDemandTimeline(demandId, '同步外包单位', `已同步给 ${this.vendorById(vendorId)?.name || vendorId}`)
      if (demand.handoffStage === 'HR处理中') {
        demand.handoffStage = '招聘中'
      }
      this.touch(demand)
      return row
    },
    pauseDemandVendorSync(demandId, vendorId) {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return null
      const row = (demand.vendorSyncs || []).find((item) => item.vendorId === vendorId)
      if (!row) return null
      if (row.status !== '已同步') return null
      row.status = '已暂停'
      row.pausedAt = nowISO()
      this.pushDemandTimeline(demandId, '暂停外包同步', `${this.vendorById(vendorId)?.name || vendorId} 已暂停同步`)
      this.touch(demand)
      return row
    },
    syncDemandToVendors(demandId) {
      const demand = this.demands.find((d) => d.id === demandId)
      if (!demand) return null
      // Ensure vendorSyncs is populated from current vendorIds
      if (!demand.vendorSyncs || !demand.vendorSyncs.length) {
        demand.vendorSyncs = createDemandVendorSyncs(this.vendors, demand, demand.vendorSyncs)
      }
      let syncedAny = false
      ;(demand.vendorSyncs || []).forEach((row) => {
        if (row.status === '待同步') {
          row.status = '已同步'
          row.syncedAt = nowISO()
          syncedAny = true
          this.pushDemandTimeline(demandId, '同步外包单位', `已同步给 ${this.vendorById(row.vendorId)?.name || row.vendorId}`)
        }
      })
      if (syncedAny && demand.handoffStage === 'HR处理中') {
        demand.handoffStage = '招聘中'
      }
      this.touch(demand)
      return demand
    },
    applyScreeningDecision(applicationId, passed, comment = '') {
      const app = this.applications.find((item) => item.id === applicationId)
      if (!app) return null
      if (!['入库', '初筛', '待需求负责人处理'].includes(app.stage)) return null
      app.screeningStatus = passed ? '通过' : '淘汰'
      app.screeningByUserId = this.currentUserId
      app.screeningAt = nowISO()
      app.screeningComment = comment || (passed ? '需求负责人已通过初筛，进入面试安排' : '需求负责人确认暂不推进')
      if (passed) {
        app.stage = '待安排面试'
        app.rejectReason = null
        this.ensureInterviewForStage(applicationId, '一面')
      } else {
        app.stage = '淘汰'
        app.rejectReason = '需求负责人确认不匹配'
      }
      app.stageHistory.push({ at: nowISO(), stage: app.stage, by: this.currentUserId })
      this.touch(app)
      return app
    },
    ensureInterviewForStage(applicationId, stage) {
      const app = this.applications.find((item) => item.id === applicationId)
      if (!app) return null
      if (!['一面', '终面'].includes(stage)) return null
      app.interviews = Array.isArray(app.interviews) ? app.interviews : []
      const existing = app.interviews.find((i) => i.round === stage && i.status !== '已取消') || null
      if (existing) {
        if (!existing.status) {
          existing.status = existing.scheduledAt && this.interviewerIdsForInterview(existing).length ? '待开始' : '待安排'
        }
        if (!existing.feedbackStatus) {
          existing.feedbackStatus = existing.status === '已完成' ? '待填写' : '未开始'
        }
        existing.result = existing.result || '-'
        existing.evaluations = Array.isArray(existing.evaluations) ? existing.evaluations : []
        return existing
      }

      const interview = {
        id: pickId('I'),
        round: stage,
        interviewerUserIds: [],
        scheduledAt: null,
        durationMinutes: 60,
        mode: '现场',
        location: '',
        status: '待安排',
        result: '-',
        risks: '',
        feedbackStatus: '未开始',
        summary: '',
        score: null,
        submittedAt: null,
        evaluations: [],
        createdByUserId: this.currentUserId,
        createdAt: nowISO(),
        updatedAt: nowISO(),
        timeline: []
      }
      app.interviews.push(interview)
      this.touch(app)
      return interview
    },
    createApplicationForCandidate(candidateId, demandId, patch = {}) {
      const candidate = this.candidateById(candidateId)
      const demand = this.demandById(demandId)
      if (!candidate || !demand) return null

      const existing = this.applications.find((a) => a.candidateId === candidateId && a.demandId === demandId) || null
      if (existing) return existing

      const now = nowISO()
      const id = `A-${new Date().getFullYear()}-${pickId('X').slice(2)}`
      const initialStage = patch.stage || '待需求负责人处理'
      const ownerUserId = patch.ownerUserId || demand.recruitmentOwnerUserId || this.currentUserId
      const receiverUserId = patch.receiverUserId || demand.requesterUserId || demand.resumeReceiverUserId || demand.recruitmentOwnerUserId || this.currentUserId
      const created = {
        id,
        demandId,
        candidateId,
        ownerUserId,
        sourceType: patch.sourceType || '人才库',
        sourceName: patch.sourceName || candidate.sourceChannel || '人才库',
        receiverUserId,
        receivedAt: patch.receivedAt || now.slice(0, 10),
        stage: initialStage,
        screeningStatus: patch.screeningStatus || '待处理',
        screeningByUserId: patch.screeningByUserId || null,
        screeningAt: patch.screeningAt || null,
        screeningComment: patch.screeningComment || '',
        assignedByUserId: patch.assignedByUserId || this.currentUserId,
        assignedAt: patch.assignedAt || now,
        stageHistory: [{ at: now, stage: initialStage, by: this.currentUserId }],
        interviews: [],
        expectedSalary: patch.expectedSalary || '',
        availableDate: patch.availableDate || null,
        rejectReason: null,
        leaderEvaluation: '',
        assignedGroup: '',
        createdAt: now,
        updatedAt: now
      }
      this.applications.unshift(created)
      return created
    },
    assignCandidateToDemand(candidateId, demandId, patch = {}) {
      const candidate = this.candidateById(candidateId)
      const demand = this.demandById(demandId)
      if (!candidate || !demand) return null

      // 如果当前用户是需求提出人/招聘负责人，自动跳过初筛，直接进入待安排面试
      const isDemandOwner = this.currentUserId === demand.requesterUserId || this.currentUserId === demand.recruitmentOwnerUserId
      const autoStage = isDemandOwner ? '待安排面试' : '待需求负责人处理'
      const autoScreeningStatus = isDemandOwner ? '通过' : '待处理'
      const autoScreeningComment = isDemandOwner ? '招聘负责人直接分配，跳过初筛' : (patch.comment || '')
      const now = nowISO()

      const existing = this.applications.find((item) => item.candidateId === candidateId && item.demandId === demandId) || null
      if (existing) {
        if (!['通过', '淘汰'].includes(existing.stage)) {
          existing.ownerUserId = patch.ownerUserId || demand.recruitmentOwnerUserId || existing.ownerUserId || this.currentUserId
          existing.receiverUserId = demand.requesterUserId || existing.receiverUserId || this.currentUserId
          existing.stage = autoStage
          existing.screeningStatus = autoScreeningStatus
          existing.screeningByUserId = isDemandOwner ? this.currentUserId : null
          existing.screeningAt = isDemandOwner ? now : null
          existing.screeningComment = autoScreeningComment
          existing.rejectReason = null
          existing.assignedByUserId = this.currentUserId
          existing.assignedAt = now
          existing.stageHistory = Array.isArray(existing.stageHistory) ? existing.stageHistory : []
          existing.stageHistory.push({ at: now, stage: autoStage, by: this.currentUserId })
          if (isDemandOwner) {
            existing.stageHistory.push({ at: now, stage: '初筛通过', by: this.currentUserId })
          }
          this.touch(existing)
        }
        candidate.intakeOrgUnit = demand.orgUnit || candidate.intakeOrgUnit || ''
        candidate.updatedAt = now
        return existing
      }

      candidate.intakeOrgUnit = demand.orgUnit || candidate.intakeOrgUnit || ''
      candidate.updatedAt = now
      return this.createApplicationForCandidate(candidateId, demandId, {
        ...patch,
        ownerUserId: patch.ownerUserId || demand.recruitmentOwnerUserId || this.currentUserId,
        receiverUserId: demand.requesterUserId || demand.resumeReceiverUserId || demand.recruitmentOwnerUserId || this.currentUserId,
        stage: autoStage,
        screeningStatus: autoScreeningStatus,
        screeningByUserId: isDemandOwner ? this.currentUserId : null,
        screeningAt: isDemandOwner ? now : null,
        screeningComment: autoScreeningComment,
        assignedByUserId: this.currentUserId,
        assignedAt: now
      })
    },
    changeApplicationStage(applicationId, stage) {
      const app = this.applications.find((a) => a.id === applicationId)
      if (!app) return
      if (app.stage === '通过' || app.stage === '淘汰') return
      app.stage = stage
      if (stage !== '淘汰') app.rejectReason = null
      if (['一面', '终面'].includes(stage)) {
        this.ensureInterviewForStage(applicationId, stage)
      }
      app.stageHistory.push({ at: nowISO(), stage, by: this.currentUserId })
      this.touch(app)
    },
    /**
     * 获取面试的面试官ID列表（兼容旧 interviewerUserId 和新 interviewerUserIds）
     */
    interviewerIdsForInterview(interview) {
      if (!interview) return []
      if (Array.isArray(interview.interviewerUserIds) && interview.interviewerUserIds.length) return interview.interviewerUserIds
      if (interview.interviewerUserId) return [interview.interviewerUserId]
      return []
    },

    isInterviewerAvailable(interviewerUserIdOrIds, scheduledAt, durationMinutes, ignoreApplicationId, ignoreInterviewId) {
      const startMs = parseDateTimeLike(scheduledAt)
      const ids = Array.isArray(interviewerUserIdOrIds) ? interviewerUserIdOrIds : (interviewerUserIdOrIds ? [interviewerUserIdOrIds] : [])
      if (!ids.length || !startMs) return true
      const minutes = Number.isFinite(Number(durationMinutes)) ? Number(durationMinutes) : 60
      const endMs = startMs + minutes * 60 * 1000

      return ids.every((id) => !this.applications.some((app) => {
        return (app.interviews || []).some((interview) => {
          if (ignoreApplicationId && app.id === ignoreApplicationId && ignoreInterviewId && interview.id === ignoreInterviewId) return false
          if (interview.status === '已取消') return false
          if (!this.interviewerIdsForInterview(interview).includes(id)) return false
          const otherStartMs = parseDateTimeLike(interview.scheduledAt)
          if (!otherStartMs) return false
          const otherMinutes = Number.isFinite(Number(interview.durationMinutes)) ? Number(interview.durationMinutes) : 60
          const otherEndMs = otherStartMs + otherMinutes * 60 * 1000
          return overlapsTimeRange(startMs, endMs, otherStartMs, otherEndMs)
        })
      }))
    },
    arrangeInterview(applicationId, interviewId, payload = {}) {
      const app = this.applications.find((item) => item.id === applicationId)
      if (!app) return null
      const interview = (app.interviews || []).find((item) => item.id === interviewId) || null
      if (!interview) return null
      if (['已完成', '已取消'].includes(interview.status)) return null

      const ids = Array.isArray(payload.interviewerUserIds) && payload.interviewerUserIds.length
        ? payload.interviewerUserIds
        : this.interviewerIdsForInterview(interview)
      const scheduledAt = payload.scheduledAt || interview.scheduledAt || null
      const durationMinutes = Number.isFinite(Number(payload.durationMinutes)) ? Number(payload.durationMinutes) : (Number.isFinite(Number(interview.durationMinutes)) ? Number(interview.durationMinutes) : 60)
      const mode = payload.mode || interview.mode || '现场'
      const location = payload.location ?? interview.location ?? ''

      if (!ids.length) return null
      if (!scheduledAt) return null
      if (!this.isInterviewerAvailable(ids, scheduledAt, durationMinutes, applicationId, interviewId)) return null

      interview.interviewerUserIds = ids
      interview.scheduledAt = scheduledAt
      interview.durationMinutes = durationMinutes
      interview.mode = mode
      interview.location = location
      interview.status = '待开始'
      interview.feedbackStatus = '未开始'
      interview.result = interview.result || '-'
      if (app.stage === '待安排面试' && interview.round === '一面') {
        app.stage = '一面'
        app.stageHistory = Array.isArray(app.stageHistory) ? app.stageHistory : []
        app.stageHistory.push({ at: nowISO(), stage: '一面', by: this.currentUserId })
      }
      interview.updatedAt = nowISO()
      interview.timeline = Array.isArray(interview.timeline) ? interview.timeline : []
      interview.timeline.push({
        id: pickId('ITL'),
        at: nowISO(),
        action: '安排面试',
        byUserId: this.currentUserId,
        note: `指派面试官 ${ids.join('、')}，时间 ${scheduledAt}`
      })
      this.dataMutationKey++
      this.touch(app)
      return interview
    },
    transferInterview(applicationId, interviewId, toInterviewerUserId, reason, fromUserId) {
      const app = this.applications.find((item) => item.id === applicationId)
      if (!app) return null
      const interview = (app.interviews || []).find((item) => item.id === interviewId) || null
      if (!interview) return null
      if (['已完成', '已取消'].includes(interview.status)) return null
      const allIds = this.interviewerIdsForInterview(interview)
      const targetUserId = toInterviewerUserId || null
      if (!targetUserId) return null
      if (interview.scheduledAt) {
        const minutes = Number.isFinite(Number(interview.durationMinutes)) ? Number(interview.durationMinutes) : 60
        if (!this.isInterviewerAvailable(targetUserId, interview.scheduledAt, minutes, applicationId, interviewId)) return null
      }

      const replaceId = fromUserId && allIds.length > 1 && allIds.includes(fromUserId) ? fromUserId : null
      if (replaceId) {
        // Replace one interviewer in a multi-person panel
        interview.interviewerUserIds = allIds.map((id) => id === replaceId ? targetUserId : id)
      } else {
        interview.interviewerUserIds = [targetUserId]
      }
      interview.status = interview.scheduledAt ? '待开始' : '待安排'
      // Remove old evaluation for replaced interviewer, keep others
      interview.evaluations = Array.isArray(interview.evaluations) ? interview.evaluations : []
      if (replaceId) {
        interview.evaluations = interview.evaluations.filter((e) => e.userId !== replaceId)
      } else {
        interview.evaluations = interview.evaluations.filter((e) => allIds.includes(e.userId))
      }
      interview.updatedAt = nowISO()
      interview.timeline = Array.isArray(interview.timeline) ? interview.timeline : []
      interview.timeline.push({
        id: pickId('ITL'),
        at: nowISO(),
        action: '转单',
        byUserId: this.currentUserId,
        note: `${replaceId ? (this.users.find((u) => u.id === replaceId)?.name || replaceId) + ' → ' : ''}${targetUserId}${reason ? `，原因：${reason}` : ''}`
      })
      this.dataMutationKey++
      this.touch(app)
      return interview
    },
    rescheduleInterview(applicationId, interviewId, scheduledAt, reason) {
      const app = this.applications.find((item) => item.id === applicationId)
      if (!app) return null
      const interview = (app.interviews || []).find((item) => item.id === interviewId) || null
      if (!interview) return null
      if (['已完成', '已取消'].includes(interview.status)) return null
      if (!scheduledAt) return null

      const ids = this.interviewerIdsForInterview(interview)
      const minutes = Number.isFinite(Number(interview.durationMinutes)) ? Number(interview.durationMinutes) : 60
      if (ids.length && !this.isInterviewerAvailable(ids, scheduledAt, minutes, applicationId, interviewId)) return null

      const old = interview.scheduledAt || null
      interview.scheduledAt = scheduledAt
      interview.status = ids.length ? '待开始' : '待安排'
      interview.updatedAt = nowISO()
      interview.timeline = Array.isArray(interview.timeline) ? interview.timeline : []
      interview.timeline.push({
        id: pickId('ITL'),
        at: nowISO(),
        action: '改期',
        byUserId: this.currentUserId,
        note: `${old || '-'} → ${scheduledAt}${reason ? `，原因：${reason}` : ''}`
      })
      this.dataMutationKey++
      this.touch(app)
      return interview
    },
    cancelInterview(applicationId, interviewId, reason) {
      const app = this.applications.find((item) => item.id === applicationId)
      if (!app) return null
      const interview = (app.interviews || []).find((item) => item.id === interviewId) || null
      if (!interview) return null
      if (['已完成', '已取消'].includes(interview.status)) return null

      interview.status = '已取消'
      interview.cancelReason = reason || '取消'
      interview.canceledAt = nowISO()
      interview.canceledByUserId = this.currentUserId
      interview.updatedAt = nowISO()
      interview.timeline = Array.isArray(interview.timeline) ? interview.timeline : []
      interview.timeline.push({
        id: pickId('ITL'),
        at: nowISO(),
        action: '取消',
        byUserId: this.currentUserId,
        note: interview.cancelReason
      })
      this.dataMutationKey++
      this.touch(app)
      return interview
    },
    markApplicationPassed(applicationId) {
      this.changeApplicationStage(applicationId, '通过')
    },
    confirmInterviewResult(applicationId, payload = {}) {
      const app = this.applications.find((a) => a.id === applicationId)
      if (!app) return null
      if (app.stage === '通过' || app.stage === '淘汰') return null

      const conclusion = payload.conclusion || '通过'

      if (conclusion === '淘汰') {
        app.stage = '淘汰'
        app.rejectReason = payload.evaluation || '面试不通过'
        app.stageHistory.push({ at: nowISO(), stage: '淘汰', by: this.currentUserId })
        this.touch(app)
        return { conclusion: '淘汰' }
      }

      if (conclusion === '保留') {
        app.leaderEvaluation = payload.evaluation || ''
        app.assignedGroup = payload.assignedGroup || ''
        app.holdStatus = '保留'
        app.stageHistory.push({ at: nowISO(), stage: app.stage + '(保留)', by: this.currentUserId })
        this.touch(app)
        return { conclusion: '保留' }
      }

      // 通过: mark passed + create salary case simultaneously
      this.changeApplicationStage(applicationId, '通过')
      app.leaderEvaluation = payload.evaluation || ''
      app.assignedGroup = payload.assignedGroup || ''

      // Auto-create salary case
      const existing = this.salaryCases.find((item) => item.applicationId === applicationId)
      if (!existing) {
        const demand = this.demands.find((item) => item.id === app.demandId)
        const candidate = this.candidates.find((item) => item.id === app.candidateId)
        const employmentType = payload.employmentType || demand?.employmentIntent || '外包'
        const useVendor = employmentType === '外包'
        const vendorId = useVendor
          ? (payload.vendorId || candidate?.vendorId || this.vendors[0]?.id || null)
          : null
        const requestedSalary = payload.requestedSalary || app.expectedSalary || '待补充'
        const levelSuggestion = payload.levelSuggestion || 'P4'

        const created = {
          id: pickId('SC'),
          applicationId,
          candidateId: app.candidateId,
          demandId: app.demandId,
          employmentType,
          requestedSalary,
          proposedSalary: null,
          finalSalary: null,
          levelSuggestion,
          salaryProofStatus: useVendor ? '待上传' : '无需',
          currentStage: useVendor ? '待上传薪资流水' : '待HR定薪',
          vendorId,
          vendorTaskStatus: useVendor ? '待同步' : null,
          attachments: [],
          syncStatus: useVendor ? '待同步' : '无需同步',
          ownerUserId: this.currentUserId,
          leaderUserId: demand?.orgUnit === '市场发展中心-科寰业务部' ? 'U-004' : 'U-002',
          dueDate: addDays(new Date().toISOString().slice(0, 10), 2),
          note: payload.evaluation || (useVendor ? '面试通过，等待外包单位上传薪资流水（含社保、公积金），HR 据此定薪' : '面试通过后已提交招聘运营进入定薪'),
          createdAt: nowISO(),
          updatedAt: nowISO()
        }

        this.salaryCases.unshift(created)
        this.dataMutationKey++
      }

      const salaryCase = this.salaryCases.find((item) => item.applicationId === applicationId)
      this.touch(app)
      return { conclusion: '通过', salaryCase }
    },
    rejectApplication(applicationId, reason) {
      const app = this.applications.find((a) => a.id === applicationId)
      if (!app) return
      if (app.stage === '通过' || app.stage === '淘汰') return
      app.stage = '淘汰'
      app.rejectReason = reason || '不匹配'
      app.stageHistory.push({ at: nowISO(), stage: '淘汰', by: this.currentUserId })
      this.dataMutationKey++
      this.touch(app)
    },
    createOfferFromApplication(applicationId) {
      const app = this.applications.find((a) => a.id === applicationId)
      if (!app) return null
      if (app.stage !== '通过') return null
      const existing = this.offers.find((o) => o.applicationId === applicationId && o.status !== '关闭')
      if (existing) return existing

      const demand = this.demands.find((d) => d.id === app.demandId)

      const offer = {
        id: `O-${new Date().getFullYear()}-${pickId('X').slice(2)}`,
        applicationId,
        employmentType: demand?.employmentIntent || '外包',
        levelSuggestion: 'P5',
        expectedJoinDate: addDays(new Date().toISOString().slice(0, 10), 14),
        salaryBaseline: '',
        negotiationOwner: demand?.employmentIntent === '外包' ? '供应商' : 'HR',
        negotiationStatus: '进行中',
        acceptanceStatus: '待接受',
        status: '待审批',
        createdAt: nowISO(),
        updatedAt: nowISO()
      }

      this.offers.unshift(offer)
      return offer
    },
    approveOffer(offerId) {
      const offer = this.offers.find((o) => o.id === offerId)
      if (!offer) return
      if (offer.status !== '待审批') return
      offer.status = '待接受'
      this.touch(offer)
    },
    markOfferAccepted(offerId) {
      const offer = this.offers.find((o) => o.id === offerId)
      if (!offer) return null
      if (offer.status !== '待接受') return null
      offer.status = '已接受'
      offer.acceptanceStatus = '已接受'
      offer.negotiationStatus = offer.negotiationStatus === '进行中' ? '成功' : offer.negotiationStatus
      this.touch(offer)

      const existing = this.onboardingPackages.find((p) => p.offerId === offerId)
      if (existing) return existing

      const pkg = {
        id: `P-${new Date().getFullYear()}-${pickId('X').slice(2)}`,
        offerId,
        packageStatus: '待补件',
        items: [
          { id: 'DOC-1', name: '入职信息表', required: true, status: '未提交', attachmentNames: [], rejectReason: null },
          { id: 'DOC-2', name: '身份证正反面', required: true, status: '未提交', attachmentNames: [], rejectReason: null },
          { id: 'DOC-3', name: '证件照', required: true, status: '未提交', attachmentNames: [], rejectReason: null }
        ],
        reviewerUserId: this.currentUserId,
        submitAt: null,
        hrOnboardingStatus: null,
        actualJoinDate: null,
        createdAt: nowISO(),
        updatedAt: nowISO()
      }

      this.onboardingPackages.unshift(pkg)
      return pkg
    },
    markOfferRejected(offerId, reason) {
      const offer = this.offers.find((o) => o.id === offerId)
      if (!offer) return
      if (offer.status !== '待接受') return
      offer.status = '关闭'
      offer.acceptanceStatus = '拒绝'
      offer.negotiationStatus = offer.negotiationStatus === '进行中' ? '失败' : offer.negotiationStatus
      offer.rejectReason = reason || '拒绝录用'
      this.touch(offer)
    },
    uploadOnboardingAttachment(packageId, itemId, fileName) {
      const pkg = this.onboardingPackages.find((p) => p.id === packageId)
      if (!pkg) return
      const item = pkg.items.find((i) => i.id === itemId)
      if (!item) return
      item.attachmentNames.push(fileName || '附件.pdf')
      item.status = '待审核'
      item.rejectReason = null
      pkg.packageStatus = pkg.items.some((i) => i.required && i.status !== '通过') ? '待补件' : pkg.packageStatus
      this.touch(pkg)
    },
    reviewOnboardingItem(packageId, itemId, passed, reason) {
      const pkg = this.onboardingPackages.find((p) => p.id === packageId)
      if (!pkg) return
      const item = pkg.items.find((i) => i.id === itemId)
      if (!item) return
      if (passed) {
        item.status = '通过'
        item.rejectReason = null
      } else {
        item.status = '驳回'
        item.rejectReason = reason || '资料不清晰'
      }

      const requiredAllPassed = pkg.items.filter((i) => i.required).every((i) => i.status === '通过')
      if (requiredAllPassed) {
        pkg.packageStatus = '已通过'
      } else {
        const hasAnyInReview = pkg.items.some((i) => i.status === '待审核')
        pkg.packageStatus = hasAnyInReview ? '待审核' : '待补件'
      }

      this.touch(pkg)
    },
    submitPackageReview(packageId) {
      const pkg = this.onboardingPackages.find((p) => p.id === packageId)
      if (!pkg) return
      if (pkg.packageStatus !== '待补件') return
      pkg.packageStatus = '待审核'
      pkg.submitAt = nowISO()
      this.touch(pkg)
    },
    startOnboarding(packageId) {
      const pkg = this.onboardingPackages.find((p) => p.id === packageId)
      if (!pkg) return null
      if (pkg.packageStatus !== '已通过') return null
      pkg.hrOnboardingStatus = '已发起'
      this.touch(pkg)
      return pkg
    },
    completeOnboarding(packageId, actualJoinDate) {
      const pkg = this.onboardingPackages.find((p) => p.id === packageId)
      if (!pkg) return null
      pkg.hrOnboardingStatus = '已入职'
      pkg.actualJoinDate = actualJoinDate || new Date().toISOString().slice(0, 10)
      pkg.packageStatus = '已入职'
      this.touch(pkg)

      const offer = this.offers.find((o) => o.id === pkg.offerId)
      const app = offer ? this.applications.find((a) => a.id === offer.applicationId) : null
      const candidateId = app?.candidateId || null

      if (candidateId) {
        const existing = this.engagements.find((e) => e.relatedPackageId === pkg.id)
        if (!existing) {
          const engagement = {
            id: pickId('E'),
            candidateId,
            orgUnit: this.demandById(app?.demandId)?.orgUnit || '市场发展中心-科寰业务部',
            location: this.demandById(app?.demandId)?.location || '上海',
            employmentType: offer?.employmentType || '外包',
            positionTitle: this.demandById(app?.demandId)?.title || '岗位待补充',
            vendorId: this.candidateById(candidateId)?.vendorId || null,
            preTaxSalary: salaryTextToNumber(offer?.salaryBaseline || app?.expectedSalary || ''),
            monthlyPackagePrice: Math.round(salaryTextToNumber(offer?.salaryBaseline || app?.expectedSalary || '') * 1.35),
            regularizationStatus: offer?.employmentType === '正编' ? '正编试用中' : '外包在岗',
            startDate: pkg.actualJoinDate,
            probationEndDate: addMonths(pkg.actualJoinDate, 3),
            leftDate: null,
            status: '在岗',
            relatedOfferId: offer?.id || null,
            relatedPackageId: pkg.id,
            badgeStatus: '已申请',
            accessCardStatus: '已申请',
            createdAt: nowISO(),
            updatedAt: nowISO()
          }
          this.engagements.unshift(engagement)
          return engagement
        }
      }

      return null
    },
        completeInterview(applicationId, interviewId) {
      const app = this.applications.find((item) => item.id === applicationId)
      if (!app) return null
      const interview = (app.interviews || []).find((item) => item.id === interviewId)
      if (!interview) return null
      interview.status = '已完成'
      interview.feedbackStatus = '待填写'
      // Ensure pending evaluations for all assigned interviewers
      interview.evaluations = Array.isArray(interview.evaluations) ? interview.evaluations : []
      const ids = this.interviewerIdsForInterview(interview)
      ids.forEach((userId) => {
        if (!interview.evaluations.some((e) => e.userId === userId)) {
          interview.evaluations.push({ userId, status: '待填写', result: null, score: null, summary: '', risks: '' })
        }
      })
      interview.updatedAt = nowISO()
      this.dataMutationKey++
      this.touch(app)
      return interview
    },
    submitInterviewFeedback(applicationId, interviewId, payload = {}) {
      const app = this.applications.find((item) => item.id === applicationId)
      if (!app) return null
      const interview = (app.interviews || []).find((item) => item.id === interviewId)
      if (!interview) return null

      interview.evaluations = Array.isArray(interview.evaluations) ? interview.evaluations : []
      let myEval = interview.evaluations.find((e) => e.userId === this.currentUserId) || null
      if (!myEval) {
        myEval = { userId: this.currentUserId, status: '待填写', result: null, score: null, summary: '', risks: '' }
        interview.evaluations.push(myEval)
      }

      myEval.status = '已提交'
      myEval.result = payload.result || '通过'
      myEval.score = Number.isFinite(payload.score) ? payload.score : 80
      myEval.summary = payload.summary || '已提交结构化面试评价'
      myEval.risks = payload.risks || ''
      myEval.submittedAt = nowISO()

      // Derive interview-level status from evaluations
      interview.status = '已完成'
      const allEvalCount = this.interviewerIdsForInterview(interview).length || interview.evaluations.length || 1
      const submittedCount = interview.evaluations.filter((e) => e.status === '已提交').length
      interview.feedbackStatus = submittedCount >= allEvalCount ? '已提交' : submittedCount > 0 ? '部分提交' : '待填写'

      // Derive interview-level result/summary from evaluations (for backward compat display)
      const submittedEvals = interview.evaluations.filter((e) => e.status === '已提交')
      if (submittedEvals.length) {
        const latestEval = submittedEvals[submittedEvals.length - 1]
        interview.result = latestEval.result || '-'
        interview.score = latestEval.score
        interview.summary = submittedEvals.map((e) => e.summary || '').filter(Boolean).join(' | ')
      }
      interview.risks = submittedEvals.map((e) => e.risks || '').filter(Boolean).join(' | ')
      interview.submittedAt = nowISO()

      this.dataMutationKey++
      this.touch(app)
      return interview
    },
    applyInterviewDecision(applicationId, interviewId, decision) {
      const app = this.applications.find((item) => item.id === applicationId)
      if (!app) return null
      const interview = (app.interviews || []).find((item) => item.id === interviewId)
      if (!interview) return null

      interview.result = decision || interview.result || '保留'

      if (decision === '不通过') {
        app.stage = '淘汰'
        app.rejectReason = '面试未通过'
      } else if (decision === '保留') {
        app.stage = interview.round
      } else {
        const roundOrder = ['一面', '终面']
        const currentIndex = roundOrder.indexOf(interview.round)
        const nextStage = currentIndex >= 0 ? roundOrder[currentIndex + 1] : null
        if (nextStage) {
          app.stage = nextStage
          this.ensureInterviewForStage(applicationId, nextStage)
        } else {
          app.stage = '通过'
        }
        app.rejectReason = null
      }

      app.stageHistory.push({ at: nowISO(), stage: app.stage, by: this.currentUserId })
      this.dataMutationKey++
      this.touch(app)
      return interview
    },
    createSalaryCaseFromApplication(applicationId, payload = {}) {
      const existing = this.salaryCases.find((item) => item.applicationId === applicationId)
      if (existing) return existing

      const app = this.applications.find((item) => item.id === applicationId)
      if (!app || app.stage !== '通过') return null

      const demand = this.demands.find((item) => item.id === app.demandId)
      const candidate = this.candidates.find((item) => item.id === app.candidateId)
      const employmentType = payload.employmentType || demand?.employmentIntent || '外包'
      const useVendor = employmentType === '外包'
      const vendorId = useVendor
        ? (payload.vendorId || candidate?.vendorId || this.vendors[0]?.id || null)
        : null
      const requestedSalary = payload.requestedSalary || app.expectedSalary || '待补充'
      const levelSuggestion = payload.levelSuggestion || 'P4'
      const leaderSuggestedSalary = payload.leaderSuggestedSalary || (demand?.leaderSuggestedSalary) || ''
      const created = {
        id: pickId('S'),
        applicationId,
        employmentType,
        currentStage: useVendor ? '待上传薪资流水' : '待HR定薪',
        requestedSalary,
        proposedSalary: '',
        finalSalary: '',
        levelSuggestion,
        leaderSuggestedSalary,
        vendorId,
        salaryProofStatus: useVendor ? '待上传' : '不适用',
        attachments: [],
        syncStatus: useVendor ? '待同步' : '无需同步',
        ownerUserId: this.currentUserId,
        leaderUserId: demand?.orgUnit === '市场发展中心-科寰业务部' ? 'U-004' : 'U-002',
        dueDate: addDays(new Date().toISOString().slice(0, 10), 2),
        note: payload.note || (useVendor ? '面试通过，等待外包单位上传薪资流水（含社保、公积金），HR 据此定薪' : '面试通过后已提交招聘运营进入定薪'),
        createdAt: nowISO(),
        updatedAt: nowISO(),
        timeline: [
          { id: pickId('STL'), at: nowISO(), byUserId: this.currentUserId, action: '创建定薪单', note: useVendor ? '面试通过，等待外包单位上传薪资流水' : '面试通过，进入HR定薪流程' }
        ]
      }

      this.salaryCases.unshift(created)
      if (useVendor) {
        const hasUploadTask = this.vendorTasks.some((task) => task.relatedType === 'salaryCase' && task.relatedId === created.id && task.type === '上传薪资流水')
        if (!hasUploadTask) {
          this.vendorTasks.unshift({
            id: pickId('T'),
            vendorId,
            type: '上传薪资流水',
            title: `上传 ${candidate?.name || created.id} 薪资流水、社保及公积金`,
            status: '待处理',
            dueDate: created.dueDate,
            relatedType: 'salaryCase',
            relatedId: created.id,
            createdAt: nowISO(),
            updatedAt: nowISO()
          })
        }
      }
      return created
    },
    pushSalaryTimeline(caseId, action, note = '') {
      const item = this.salaryCases.find((row) => row.id === caseId)
      if (!item) return
      if (!Array.isArray(item.timeline)) item.timeline = []
      item.timeline.unshift({
        id: pickId('STL'),
        at: nowISO(),
        byUserId: this.currentUserId,
        action,
        note
      })
      this.touch(item)
    },
    submitSalaryProposal(caseId, proposedSalary, levelSuggestion, leaderSuggestedSalary = '') {
      const item = this.salaryCases.find((row) => row.id === caseId)
      if (!item) return null
      item.proposedSalary = proposedSalary || item.proposedSalary || item.requestedSalary
      item.levelSuggestion = levelSuggestion || item.levelSuggestion
      if (leaderSuggestedSalary) item.leaderSuggestedSalary = leaderSuggestedSalary
      item.currentStage = '待领导确认'
      this.pushSalaryTimeline(caseId, 'HR提交定薪方案', `建议薪资：${item.proposedSalary}，职级：${item.levelSuggestion}`)
      return item
    },
    confirmSalaryCase(caseId, finalSalary) {
      const item = this.salaryCases.find((row) => row.id === caseId)
      if (!item) return null
      item.finalSalary = finalSalary || item.finalSalary || item.proposedSalary || item.requestedSalary
      item.currentStage = item.vendorId ? '待同步供应商' : 'HR谈薪中'
      item.syncStatus = item.vendorId ? '待同步' : '无需同步'
      item.note = item.vendorId ? '已确认最终薪资，待同步供应商谈薪' : '已确认最终薪资，待 HR 与候选人谈薪'
      this.pushSalaryTimeline(caseId, '领导确认最终薪资', `最终薪资：${item.finalSalary}，下一步：${item.vendorId ? '同步供应商' : 'HR谈薪'}`)
      return item
    },
    syncSalaryCase(caseId) {
      const item = this.salaryCases.find((row) => row.id === caseId)
      if (!item || !item.vendorId) return null
      item.syncStatus = '已同步'
      item.currentStage = '供应商谈薪中'
      this.pushSalaryTimeline(caseId, '同步供应商', `已同步定薪方案给 ${this.vendorById(item.vendorId)?.name || item.vendorId}`)
      this.touch(item)

      const existingTask = this.vendorTasks.find((task) => task.relatedType === 'salaryCase' && task.relatedId === caseId && task.type === '谈薪反馈')
      if (existingTask) {
        existingTask.status = '进行中'
        this.touch(existingTask)
        return item
      }

      this.vendorTasks.unshift({
        id: pickId('T'),
        vendorId: item.vendorId,
        type: '谈薪反馈',
        title: `处理 ${caseId} 的谈薪并反馈结果`,
        status: '进行中',
        dueDate: item.dueDate,
        relatedType: 'salaryCase',
        relatedId: caseId,
        createdAt: nowISO(),
        updatedAt: nowISO()
      })
      return item
    },
    acknowledgeSalaryCase(caseId) {
      const item = this.salaryCases.find((row) => row.id === caseId)
      if (!item) return null
      item.syncStatus = '供应商已接收'
      this.pushSalaryTimeline(caseId, '供应商确认接收', `${this.vendorById(item.vendorId)?.name || item.vendorId} 已接收定薪单`)
      return item
    },
    uploadSalaryAttachment(caseId, fileName) {
      const item = this.salaryCases.find((row) => row.id === caseId)
      if (!item) return null
      item.attachments = Array.isArray(item.attachments) ? item.attachments : []
      item.attachments.push(fileName || '薪资流水.pdf')
      item.salaryProofStatus = '已上传'
      if (item.currentStage === '待上传薪资流水') {
        item.currentStage = '待HR定薪'
        item.note = '薪资流水已上传，HR 可据此定薪'
      }
      this.pushSalaryTimeline(caseId, '上传薪资流水附件', `上传文件：${fileName || '薪资流水.pdf'}`)
      return item
    },
    confirmSalaryProof(caseId) {
      const item = this.salaryCases.find((row) => row.id === caseId)
      if (!item) return null
      if (item.currentStage !== '待上传薪资流水') return null
      item.salaryProofStatus = '已上传'
      item.currentStage = '待HR定薪'
      item.note = 'HR 已确认薪资流水材料可用于定薪'
      this.pushSalaryTimeline(caseId, 'HR确认收到薪资流水', '薪资流水材料已确认，可进入定薪')
      return item
    },
    createOfferFromSalaryCase(caseId) {
      const item = this.salaryCases.find((row) => row.id === caseId)
      if (!item) return null
      const existing = this.offers.find((offer) => offer.applicationId === item.applicationId && offer.status !== '关闭')
      if (existing) return existing

      const app = this.applicationById(item.applicationId)
      const demand = app ? this.demandById(app.demandId) : null
      if (!app || !demand) return null

      const offer = {
        id: `O-${new Date().getFullYear()}-${pickId('X').slice(2)}`,
        applicationId: item.applicationId,
        employmentType: item.employmentType || demand.employmentIntent || '外包',
        levelSuggestion: item.levelSuggestion || demand.positionLevel || 'P5',
        expectedJoinDate: addDays(new Date().toISOString().slice(0, 10), 14),
        salaryBaseline: item.finalSalary || item.proposedSalary || item.requestedSalary || '',
        negotiationOwner: item.vendorId ? '供应商' : 'HR',
        negotiationStatus: '成功',
        acceptanceStatus: '待接受',
        status: '待接受',
        createdAt: nowISO(),
        updatedAt: nowISO()
      }

      this.offers.unshift(offer)
      return offer
    },
    markVendorNegotiationResult(caseId, success) {
      const item = this.salaryCases.find((row) => row.id === caseId)
      if (!item) return null
      item.currentStage = success ? '待候选人确认' : '谈薪失败待重议'
      item.note = success ? '谈薪成功，等待候选人确认是否接受录用' : '谈薪失败，等待重新确认薪资方案'
      this.pushSalaryTimeline(caseId, success ? '谈薪成功' : '谈薪失败退回重议', success ? '候选人接受薪资方案，等待正式确认录用' : '候选人不接受当前方案，需重新商议')
      this.touch(item)
      if (success) {
        const offer = this.createOfferFromSalaryCase(caseId)
        if (offer) {
          item.note = `谈薪成功，已生成录用单 ${offer.id}，等待候选人确认`
          this.pushSalaryTimeline(caseId, '生成录用单', `录用单 ${offer.id} 已生成`)
        }
      }
      return item
    },
    completeVendorTask(taskId) {
      const task = this.vendorTasks.find((item) => item.id === taskId)
      if (!task) return null
      task.status = '已完成'
      this.touch(task)
      return task
    }
  }
})
