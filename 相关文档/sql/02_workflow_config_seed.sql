-- =============================================================================
-- 盈绰招聘系统 — 状态机与流程引擎 种子数据
-- 基于demo.js梳理的全部状态流转逻辑，转化为配置驱动
-- 约定：tenant_id=0 表示系统默认种子数据，各租户初始化时复制一份
--       create_by=0/create_time=NOW() 为系统数据
-- =============================================================================

-- =============================================================================
-- 一、状态字典 rec_state_def
-- =============================================================================

-- 1. REQUISITION 招聘需求
INSERT INTO rec_state_def (id, tenant_id, entity_type, state_code, state_name, phase, is_initial, is_final, ui_style, sort_order, create_by, create_time, update_by, update_time) VALUES
(1001, 0, 'REQUISITION', 'DRAFT',             '草稿',   'REQUISITION', 1, 0, 'info',    1, 0, NOW(), 0, NOW()),
(1002, 0, 'REQUISITION', 'PENDING_APPROVAL',  '待审批', 'REQUISITION', 0, 0, 'warning', 2, 0, NOW(), 0, NOW()),
(1003, 0, 'REQUISITION', 'IN_PROGRESS',       '进行中', 'REQUISITION', 0, 0, 'success', 3, 0, NOW(), 0, NOW()),
(1004, 0, 'REQUISITION', 'CLOSED',            '已关闭', 'REQUISITION', 0, 1, 'info',    4, 0, NOW(), 0, NOW());

-- 2. DEMAND_CHANNEL 发布渠道
INSERT INTO rec_state_def (id, tenant_id, entity_type, state_code, state_name, phase, is_initial, is_final, ui_style, sort_order, create_by, create_time, update_by, update_time) VALUES
(1101, 0, 'DEMAND_CHANNEL', 'UNPUBLISHED', '未发布', 'SOURCING', 1, 0, 'info',    1, 0, NOW(), 0, NOW()),
(1102, 0, 'DEMAND_CHANNEL', 'PUBLISHED',   '已发布', 'SOURCING', 0, 0, 'success', 2, 0, NOW(), 0, NOW()),
(1103, 0, 'DEMAND_CHANNEL', 'OFFLINE',     '已下线', 'SOURCING', 0, 1, 'info',    3, 0, NOW(), 0, NOW());

-- 3. VENDOR_SYNC 供应商同步
INSERT INTO rec_state_def (id, tenant_id, entity_type, state_code, state_name, phase, is_initial, is_final, ui_style, sort_order, create_by, create_time, update_by, update_time) VALUES
(1201, 0, 'VENDOR_SYNC', 'PENDING_SYNC', '待同步', 'SOURCING', 1, 0, 'warning', 1, 0, NOW(), 0, NOW()),
(1202, 0, 'VENDOR_SYNC', 'SYNCED',       '已同步', 'SOURCING', 0, 0, 'success', 2, 0, NOW(), 0, NOW()),
(1203, 0, 'VENDOR_SYNC', 'PAUSED',       '已暂停', 'SOURCING', 0, 0, 'danger',  3, 0, NOW(), 0, NOW());

-- 4. CANDIDATE 候选人/应聘单阶段
INSERT INTO rec_state_def (id, tenant_id, entity_type, state_code, state_name, phase, is_initial, is_final, ui_style, sort_order, create_by, create_time, update_by, update_time) VALUES
(1301, 0, 'CANDIDATE', 'PENDING_SCREENING',  '待需求负责人处理', 'SOURCING',   1, 0, 'warning', 1, 0, NOW(), 0, NOW()),
(1302, 0, 'CANDIDATE', 'PENDING_INTERVIEW',  '待安排面试',      'INTERVIEW',  0, 0, 'primary', 2, 0, NOW(), 0, NOW()),
(1303, 0, 'CANDIDATE', 'FIRST_INTERVIEW',    '一面',            'INTERVIEW',  0, 0, 'primary', 3, 0, NOW(), 0, NOW()),
(1304, 0, 'CANDIDATE', 'FINAL_INTERVIEW',    '终面',            'INTERVIEW',  0, 0, 'primary', 4, 0, NOW(), 0, NOW()),
(1305, 0, 'CANDIDATE', 'PASSED',             '通过',            'INTERVIEW',  0, 1, 'success', 5, 0, NOW(), 0, NOW()),
(1306, 0, 'CANDIDATE', 'REJECTED',           '淘汰',            'INTERVIEW',  0, 1, 'danger',  6, 0, NOW(), 0, NOW()),
(1307, 0, 'CANDIDATE', 'ON_HOLD',            '保留',            'INTERVIEW',  0, 0, 'warning', 7, 0, NOW(), 0, NOW());

-- 5. INTERVIEW_ROUND 面试轮次
INSERT INTO rec_state_def (id, tenant_id, entity_type, state_code, state_name, phase, is_initial, is_final, ui_style, sort_order, create_by, create_time, update_by, update_time) VALUES
(1401, 0, 'INTERVIEW_ROUND', 'PENDING_ARRANGE', '待安排', 'INTERVIEW', 1, 0, 'info',    1, 0, NOW(), 0, NOW()),
(1402, 0, 'INTERVIEW_ROUND', 'SCHEDULED',       '待开始', 'INTERVIEW', 0, 0, 'warning', 2, 0, NOW(), 0, NOW()),
(1403, 0, 'INTERVIEW_ROUND', 'COMPLETED',       '已完成', 'INTERVIEW', 0, 1, 'success', 3, 0, NOW(), 0, NOW()),
(1404, 0, 'INTERVIEW_ROUND', 'CANCELED',        '已取消', 'INTERVIEW', 0, 1, 'info',    4, 0, NOW(), 0, NOW());

-- 6. COMPENSATION_DECISION 定薪决策
INSERT INTO rec_state_def (id, tenant_id, entity_type, state_code, state_name, phase, is_initial, is_final, ui_style, sort_order, create_by, create_time, update_by, update_time) VALUES
(1501, 0, 'COMPENSATION_DECISION', 'PENDING_PROOF',            '待上传薪资流水',   'COMPENSATION', 1, 0, 'warning', 1, 0, NOW(), 0, NOW()),
(1502, 0, 'COMPENSATION_DECISION', 'PENDING_HR_DECIDE',        '待HR定薪',         'COMPENSATION', 1, 0, 'primary', 2, 0, NOW(), 0, NOW()),
(1503, 0, 'COMPENSATION_DECISION', 'PENDING_LEADER_CONFIRM',   '待领导确认',       'COMPENSATION', 0, 0, 'warning', 3, 0, NOW(), 0, NOW()),
(1504, 0, 'COMPENSATION_DECISION', 'PENDING_VENDOR_SYNC',      '待同步供应商',     'COMPENSATION', 0, 0, 'warning', 4, 0, NOW(), 0, NOW()),
(1505, 0, 'COMPENSATION_DECISION', 'VENDOR_NEGOTIATING',       '供应商谈薪中',     'COMPENSATION', 0, 0, 'primary', 5, 0, NOW(), 0, NOW()),
(1506, 0, 'COMPENSATION_DECISION', 'HR_NEGOTIATING',           'HR谈薪中',         'COMPENSATION', 0, 0, 'primary', 6, 0, NOW(), 0, NOW()),
(1507, 0, 'COMPENSATION_DECISION', 'PENDING_CANDIDATE_CONFIRM','待候选人确认',     'COMPENSATION', 0, 0, 'warning', 7, 0, NOW(), 0, NOW()),
(1508, 0, 'COMPENSATION_DECISION', 'NEGOTIATION_FAILED',       '谈薪失败待重议',   'COMPENSATION', 0, 1, 'danger',  8, 0, NOW(), 0, NOW());

-- 7. OFFER 录用单
INSERT INTO rec_state_def (id, tenant_id, entity_type, state_code, state_name, phase, is_initial, is_final, ui_style, sort_order, create_by, create_time, update_by, update_time) VALUES
(1601, 0, 'OFFER', 'PENDING_APPROVAL', '待审批', 'OFFER', 1, 0, 'warning', 1, 0, NOW(), 0, NOW()),
(1602, 0, 'OFFER', 'PENDING_ACCEPT',   '待接受', 'OFFER', 0, 0, 'primary', 2, 0, NOW(), 0, NOW()),
(1603, 0, 'OFFER', 'ACCEPTED',         '已接受', 'OFFER', 0, 1, 'success', 3, 0, NOW(), 0, NOW()),
(1604, 0, 'OFFER', 'CLOSED',           '关闭',   'OFFER', 0, 1, 'info',    4, 0, NOW(), 0, NOW());

-- 8. ONBOARDING_PACKAGE 入职资料包
INSERT INTO rec_state_def (id, tenant_id, entity_type, state_code, state_name, phase, is_initial, is_final, ui_style, sort_order, create_by, create_time, update_by, update_time) VALUES
(1701, 0, 'ONBOARDING_PACKAGE', 'PENDING_DOCS',          '待补件', 'ONBOARDING', 1, 0, 'warning', 1, 0, NOW(), 0, NOW()),
(1702, 0, 'ONBOARDING_PACKAGE', 'PENDING_REVIEW',        '待审核', 'ONBOARDING', 0, 0, 'primary', 2, 0, NOW(), 0, NOW()),
(1703, 0, 'ONBOARDING_PACKAGE', 'APPROVED',              '已通过', 'ONBOARDING', 0, 0, 'success', 3, 0, NOW(), 0, NOW()),
(1704, 0, 'ONBOARDING_PACKAGE', 'ONBOARDING_STARTED',    '已发起', 'ONBOARDING', 0, 0, 'primary', 4, 0, NOW(), 0, NOW()),
(1705, 0, 'ONBOARDING_PACKAGE', 'ONBOARDED',             '已入职', 'ONBOARDING', 0, 1, 'success', 5, 0, NOW(), 0, NOW());

-- 9. ENGAGEMENT 在岗台账
INSERT INTO rec_state_def (id, tenant_id, entity_type, state_code, state_name, phase, is_initial, is_final, ui_style, sort_order, create_by, create_time, update_by, update_time) VALUES
(1801, 0, 'ENGAGEMENT', 'ACTIVE', '在岗', 'ENGAGEMENT', 1, 0, 'success', 1, 0, NOW(), 0, NOW()),
(1802, 0, 'ENGAGEMENT', 'LEFT',   '离职', 'ENGAGEMENT', 0, 1, 'info',    2, 0, NOW(), 0, NOW());

-- 10. VENDOR_TASK 供应商任务
INSERT INTO rec_state_def (id, tenant_id, entity_type, state_code, state_name, phase, is_initial, is_final, ui_style, sort_order, create_by, create_time, update_by, update_time) VALUES
(1901, 0, 'VENDOR_TASK', 'PENDING',     '待处理', 'SOURCING', 1, 0, 'warning', 1, 0, NOW(), 0, NOW()),
(1902, 0, 'VENDOR_TASK', 'IN_PROGRESS', '进行中', 'SOURCING', 0, 0, 'primary', 2, 0, NOW(), 0, NOW()),
(1903, 0, 'VENDOR_TASK', 'DONE',        '已完成', 'SOURCING', 0, 1, 'success', 3, 0, NOW(), 0, NOW());


-- =============================================================================
-- 二、状态流转规则 rec_state_transition
--    workflow_id=NULL 表示该entity_type的通用流转规则
-- =============================================================================

-- 1. REQUISITION 招聘需求流转
INSERT INTO rec_state_transition (id, tenant_id, entity_type, workflow_id, from_state, to_state, action_code, action_label, guard_expr, allowed_roles, priority, remark, create_by, create_time, update_by, update_time) VALUES
(2001, 0, 'REQUISITION', NULL, 'DRAFT',            'PENDING_APPROVAL', 'SUBMIT_APPROVAL', '提交审批', NULL,                                  '["HIRING_MANAGER","HR"]',    0, '草稿→待审批', 0, NOW(), 0, NOW()),
(2002, 0, 'REQUISITION', NULL, 'PENDING_APPROVAL', 'IN_PROGRESS',      'APPROVE',          '审批通过', NULL,                                  '["HR_ADMIN","HR"]',          0, '待审批→进行中', 0, NOW(), 0, NOW()),
(2003, 0, 'REQUISITION', NULL, 'PENDING_APPROVAL', 'DRAFT',            'REJECT',           '审批驳回', NULL,                                  '["HR_ADMIN","HR"]',          0, '待审批→草稿', 0, NOW(), 0, NOW()),
(2004, 0, 'REQUISITION', NULL, 'IN_PROGRESS',      'CLOSED',           'CLOSE',            '关闭需求', NULL,                                  '["HR_ADMIN","HR"]',          0, '进行中→已关闭', 0, NOW(), 0, NOW());

-- 2. DEMAND_CHANNEL 发布渠道流转
INSERT INTO rec_state_transition (id, tenant_id, entity_type, workflow_id, from_state, to_state, action_code, action_label, guard_expr, allowed_roles, priority, remark, create_by, create_time, update_by, update_time) VALUES
(2101, 0, 'DEMAND_CHANNEL', NULL, 'UNPUBLISHED', 'PUBLISHED', 'PUBLISH', '发布', NULL, '["HR"]', 0, '未发布→已发布', 0, NOW(), 0, NOW()),
(2102, 0, 'DEMAND_CHANNEL', NULL, 'PUBLISHED',   'OFFLINE',   'OFFLINE', '下线', NULL, '["HR"]', 0, '已发布→已下线', 0, NOW(), 0, NOW());

-- 3. VENDOR_SYNC 供应商同步流转
INSERT INTO rec_state_transition (id, tenant_id, entity_type, workflow_id, from_state, to_state, action_code, action_label, guard_expr, allowed_roles, priority, remark, create_by, create_time, update_by, update_time) VALUES
(2201, 0, 'VENDOR_SYNC', NULL, 'PENDING_SYNC', 'SYNCED', 'SYNC',   '同步', NULL, '["HR"]', 0, '待同步→已同步', 0, NOW(), 0, NOW()),
(2202, 0, 'VENDOR_SYNC', NULL, 'SYNCED',       'PAUSED', 'PAUSE',  '暂停', NULL, '["HR"]', 0, '已同步→已暂停', 0, NOW(), 0, NOW()),
(2203, 0, 'VENDOR_SYNC', NULL, 'PAUSED',       'SYNCED', 'RESUME', '恢复', NULL, '["HR"]', 0, '已暂停→已同步', 0, NOW(), 0, NOW());

-- 4. CANDIDATE 候选人/应聘阶段流转
INSERT INTO rec_state_transition (id, tenant_id, entity_type, workflow_id, from_state, to_state, action_code, action_label, guard_expr, allowed_roles, priority, remark, create_by, create_time, update_by, update_time) VALUES
(2301, 0, 'CANDIDATE', NULL, 'PENDING_SCREENING', 'PENDING_INTERVIEW', 'SCREEN_PASS',  '初筛通过', NULL, '["HIRING_MANAGER","HR"]', 0, '待处理→待安排面试', 0, NOW(), 0, NOW()),
(2302, 0, 'CANDIDATE', NULL, 'PENDING_SCREENING', 'REJECTED',          'SCREEN_REJECT','初筛淘汰', NULL, '["HIRING_MANAGER","HR"]', 0, '待处理→淘汰', 0, NOW(), 0, NOW()),
(2303, 0, 'CANDIDATE', NULL, 'PENDING_INTERVIEW', 'FIRST_INTERVIEW',   'ARRANGE_FIRST','安排一面', NULL, '["HR","HIRING_MANAGER"]', 0, '待安排→一面', 0, NOW(), 0, NOW()),
(2304, 0, 'CANDIDATE', NULL, 'FIRST_INTERVIEW',   'FINAL_INTERVIEW',   'FIRST_PASS',   '一面通过', NULL, '["HIRING_MANAGER"]',      0, '一面→终面', 0, NOW(), 0, NOW()),
(2305, 0, 'CANDIDATE', NULL, 'FIRST_INTERVIEW',   'REJECTED',          'FIRST_REJECT', '一面淘汰', NULL, '["HIRING_MANAGER"]',      0, '一面→淘汰', 0, NOW(), 0, NOW()),
(2306, 0, 'CANDIDATE', NULL, 'FIRST_INTERVIEW',   'ON_HOLD',           'HOLD',         '保留',     NULL, '["HIRING_MANAGER"]',      0, '一面→保留', 0, NOW(), 0, NOW()),
(2307, 0, 'CANDIDATE', NULL, 'FINAL_INTERVIEW',   'PASSED',            'FINAL_PASS',   '终面通过', NULL, '["HIRING_MANAGER"]',      0, '终面→通过', 0, NOW(), 0, NOW()),
(2308, 0, 'CANDIDATE', NULL, 'FINAL_INTERVIEW',   'REJECTED',          'FINAL_REJECT', '终面淘汰', NULL, '["HIRING_MANAGER"]',      0, '终面→淘汰', 0, NOW(), 0, NOW()),
(2309, 0, 'CANDIDATE', NULL, 'PASSED',            'REJECTED',          'REJECT',       '淘汰',     NULL, '["HR","HIRING_MANAGER"]', 0, '通过→淘汰', 0, NOW(), 0, NOW());

-- 5. INTERVIEW_ROUND 面试轮次流转
INSERT INTO rec_state_transition (id, tenant_id, entity_type, workflow_id, from_state, to_state, action_code, action_label, guard_expr, allowed_roles, priority, remark, create_by, create_time, update_by, update_time) VALUES
(2401, 0, 'INTERVIEW_ROUND', NULL, 'PENDING_ARRANGE', 'SCHEDULED',  'ARRANGE',  '安排面试', NULL, '["HR","HIRING_MANAGER"]', 0, '待安排→待开始', 0, NOW(), 0, NOW()),
(2402, 0, 'INTERVIEW_ROUND', NULL, 'SCHEDULED',       'COMPLETED',  'COMPLETE', '完成面试', NULL, '["INTERVIEWER","HR"]',    0, '待开始→已完成', 0, NOW(), 0, NOW()),
(2403, 0, 'INTERVIEW_ROUND', NULL, 'SCHEDULED',       'CANCELED',   'CANCEL',   '取消',     NULL, '["HR","HIRING_MANAGER"]', 0, '待开始→已取消', 0, NOW(), 0, NOW()),
(2404, 0, 'INTERVIEW_ROUND', NULL, 'PENDING_ARRANGE', 'CANCELED',   'CANCEL',   '取消',     NULL, '["HR","HIRING_MANAGER"]', 0, '待安排→已取消', 0, NOW(), 0, NOW());

-- 6. COMPENSATION_DECISION 定薪决策流转（含外包/正编守卫分支）
INSERT INTO rec_state_transition (id, tenant_id, entity_type, workflow_id, from_state, to_state, action_code, action_label, guard_expr, allowed_roles, priority, remark, create_by, create_time, update_by, update_time) VALUES
-- 外包路径：待上传流水→待HR定薪
(2501, 0, 'COMPENSATION_DECISION', NULL, 'PENDING_PROOF',          'PENDING_HR_DECIDE',      'UPLOAD_PROOF',        '上传薪资流水', '#ctx.employmentType == ''OUTSOURCE''', '["VENDOR","HR"]',         0, '外包:待流水→待定薪', 0, NOW(), 0, NOW()),
-- 通用：待HR定薪→待领导确认
(2502, 0, 'COMPENSATION_DECISION', NULL, 'PENDING_HR_DECIDE',      'PENDING_LEADER_CONFIRM', 'SUBMIT_PROPOSAL',     '提交定薪方案', NULL,                                     '["HR"]',                   0, '待定薪→待领导确认', 0, NOW(), 0, NOW()),
-- 外包：待领导确认→待同步供应商
(2503, 0, 'COMPENSATION_DECISION', NULL, 'PENDING_LEADER_CONFIRM', 'PENDING_VENDOR_SYNC',    'CONFIRM',             '确认谈薪基准', '#ctx.employmentType == ''OUTSOURCE''',  '["HIRING_MANAGER"]',       0, '外包:待确认→待同步供应商', 0, NOW(), 0, NOW()),
-- 正编：待领导确认→HR谈薪中
(2504, 0, 'COMPENSATION_DECISION', NULL, 'PENDING_LEADER_CONFIRM', 'HR_NEGOTIATING',         'CONFIRM',             '确认谈薪基准', '#ctx.employmentType == ''DIRECT_HIRE''','["HIRING_MANAGER"]',       0, '正编:待确认→HR谈薪', 0, NOW(), 0, NOW()),
-- 外包：待同步供应商→供应商谈薪中
(2505, 0, 'COMPENSATION_DECISION', NULL, 'PENDING_VENDOR_SYNC',    'VENDOR_NEGOTIATING',     'SYNC_VENDOR',         '同步供应商',   '#ctx.employmentType == ''OUTSOURCE''',  '["HR"]',                   0, '待同步→供应商谈薪', 0, NOW(), 0, NOW()),
-- 供应商谈薪成功→待候选人确认
(2506, 0, 'COMPENSATION_DECISION', NULL, 'VENDOR_NEGOTIATING',     'PENDING_CANDIDATE_CONFIRM','NEGOTIATE_SUCCESS',  '谈薪成功',     NULL,                                     '["VENDOR","HR"]',          0, '供应商谈薪→待确认', 0, NOW(), 0, NOW()),
(2507, 0, 'COMPENSATION_DECISION', NULL, 'VENDOR_NEGOTIATING',     'NEGOTIATION_FAILED',     'NEGOTIATE_FAIL',      '谈薪失败',     NULL,                                     '["VENDOR","HR"]',          0, '供应商谈薪→失败', 0, NOW(), 0, NOW()),
-- HR谈薪(正编)成功→待候选人确认
(2508, 0, 'COMPENSATION_DECISION', NULL, 'HR_NEGOTIATING',         'PENDING_CANDIDATE_CONFIRM','NEGOTIATE_SUCCESS',  '谈薪成功',     NULL,                                     '["HR"]',                   0, 'HR谈薪→待确认', 0, NOW(), 0, NOW()),
(2509, 0, 'COMPENSATION_DECISION', NULL, 'HR_NEGOTIATING',         'NEGOTIATION_FAILED',     'NEGOTIATE_FAIL',      '谈薪失败',     NULL,                                     '["HR"]',                   0, 'HR谈薪→失败', 0, NOW(), 0, NOW());

-- 7. OFFER 录用单流转
INSERT INTO rec_state_transition (id, tenant_id, entity_type, workflow_id, from_state, to_state, action_code, action_label, guard_expr, allowed_roles, priority, remark, create_by, create_time, update_by, update_time) VALUES
(2601, 0, 'OFFER', NULL, 'PENDING_APPROVAL', 'PENDING_ACCEPT', 'APPROVE', '审批通过', NULL, '["HR_ADMIN","HR"]',         0, '待审批→待接受', 0, NOW(), 0, NOW()),
(2602, 0, 'OFFER', NULL, 'PENDING_ACCEPT',   'ACCEPTED',       'ACCEPT',  '接受录用', NULL, '["HR","HIRING_MANAGER"]',   0, '待接受→已接受', 0, NOW(), 0, NOW()),
(2603, 0, 'OFFER', NULL, 'PENDING_ACCEPT',   'CLOSED',         'REJECT',  '拒绝录用', NULL, '["HR","HIRING_MANAGER"]',   0, '待接受→关闭', 0, NOW(), 0, NOW());

-- 8. ONBOARDING_PACKAGE 入职资料包流转
INSERT INTO rec_state_transition (id, tenant_id, entity_type, workflow_id, from_state, to_state, action_code, action_label, guard_expr, allowed_roles, priority, remark, create_by, create_time, update_by, update_time) VALUES
(2701, 0, 'ONBOARDING_PACKAGE', NULL, 'PENDING_DOCS',       'PENDING_REVIEW',     'SUBMIT_REVIEW',    '提交审核', NULL, '["HR","VENDOR"]',     0, '待补件→待审核', 0, NOW(), 0, NOW()),
(2702, 0, 'ONBOARDING_PACKAGE', NULL, 'PENDING_REVIEW',     'APPROVED',            'REVIEW_PASS_ALL',  '审核通过', NULL, '["HR"]',              0, '待审核→已通过', 0, NOW(), 0, NOW()),
(2703, 0, 'ONBOARDING_PACKAGE', NULL, 'PENDING_REVIEW',     'PENDING_DOCS',        'REVIEW_REJECT',    '审核驳回', NULL, '["HR"]',              0, '待审核→待补件', 0, NOW(), 0, NOW()),
(2704, 0, 'ONBOARDING_PACKAGE', NULL, 'APPROVED',            'ONBOARDING_STARTED',  'START_ONBOARDING', '发起入职', NULL, '["HR"]',              0, '已通过→已发起', 0, NOW(), 0, NOW()),
(2705, 0, 'ONBOARDING_PACKAGE', NULL, 'ONBOARDING_STARTED',  'ONBOARDED',           'COMPLETE_ONBOARDING','完成入职',NULL, '["HR"]',              0, '已发起→已入职', 0, NOW(), 0, NOW());

-- 9. ENGAGEMENT 在岗台账流转
INSERT INTO rec_state_transition (id, tenant_id, entity_type, workflow_id, from_state, to_state, action_code, action_label, guard_expr, allowed_roles, priority, remark, create_by, create_time, update_by, update_time) VALUES
(2801, 0, 'ENGAGEMENT', NULL, 'ACTIVE', 'LEFT', 'OFFBOARD', '离场', NULL, '["HR"]', 0, '在岗→离职', 0, NOW(), 0, NOW());

-- 10. VENDOR_TASK 供应商任务流转
INSERT INTO rec_state_transition (id, tenant_id, entity_type, workflow_id, from_state, to_state, action_code, action_label, guard_expr, allowed_roles, priority, remark, create_by, create_time, update_by, update_time) VALUES
(2901, 0, 'VENDOR_TASK', NULL, 'PENDING',     'IN_PROGRESS', 'START',    '开始处理', NULL, '["VENDOR","HR"]', 0, '待处理→进行中', 0, NOW(), 0, NOW()),
(2902, 0, 'VENDOR_TASK', NULL, 'IN_PROGRESS', 'DONE',        'COMPLETE', '完成',     NULL, '["VENDOR","HR"]', 0, '进行中→已完成', 0, NOW(), 0, NOW());


-- =============================================================================
-- 三、流程定义 rec_workflow_def — 应聘全流程（标准变体 + 外包变体）
-- =============================================================================

-- 标准应聘流程（正编路径）
INSERT INTO rec_workflow_def (id, tenant_id, entity_type, variant_code, variant_name, version, status, description, is_default, create_by, create_time, update_by, update_time) VALUES
(3001, 0, 'CANDIDATE', 'DIRECT_HIRE', '正编应聘流程', 1, 'RUNNING', '正编路径：简历→初筛→一面→终面→定薪→录用→入职', 1, 0, NOW(), 0, NOW());

-- 外包应聘流程（供应商协同路径）
INSERT INTO rec_workflow_def (id, tenant_id, entity_type, variant_code, variant_name, version, status, description, is_default, create_by, create_time, update_by, update_time) VALUES
(3002, 0, 'CANDIDATE', 'OUTSOURCE', '外包应聘流程', 1, 'RUNNING', '外包路径：含供应商上传薪资流水、供应商谈薪等额外节点', 0, 0, NOW(), 0, NOW());

-- 招聘需求流程
INSERT INTO rec_workflow_def (id, tenant_id, entity_type, variant_code, variant_name, version, status, description, is_default, create_by, create_time, update_by, update_time) VALUES
(3003, 0, 'REQUISITION', 'DEFAULT', '招聘需求流程', 1, 'RUNNING', '需求提出→审批→发布→寻访', 1, 0, NOW(), 0, NOW());

-- 定薪流程-资深岗变体（示例：同一租户多套流程并行）
INSERT INTO rec_workflow_def (id, tenant_id, entity_type, variant_code, variant_name, version, status, description, is_default, create_by, create_time, update_by, update_time) VALUES
(3004, 0, 'COMPENSATION_DECISION', 'SENIOR', '资深岗定薪流程', 1, 'RUNNING', '资深岗(M5+/P6+)需额外CTO审批节点', 0, 0, NOW(), 0, NOW());


-- =============================================================================
-- 四、流程节点 rec_workflow_node — 应聘全流程17节点（对应ApplicationProcessFlow.vue）
--    workflow_id=3001 正编路径 | workflow_id=3002 外包路径
-- =============================================================================

-- ===== 正编路径节点(3001) =====
INSERT INTO rec_workflow_node (id, tenant_id, workflow_id, node_code, node_name, phase, role_key, is_required, is_enabled, sort_order, action_code, action_label, action_path, sla_hours, completion_desc, description, create_by, create_time, update_by, update_time) VALUES
(4001, 0, 3001, 'RESUME_INTAKE',       '简历入库',                'SOURCING',      'HR',              1, 1, 10, 'CREATE_APPLICATION', '收录简历',     '/applications/:id', 24, '候选人形成应聘记录',           '人选进入系统的起点', 0, NOW(), 0, NOW()),
(4002, 0, 3001, 'SCREENING',           '初筛确认',                'SOURCING',      'HIRING_MANAGER',  1, 1, 20, 'SCREEN_PASS',        '初筛通过',     '/applications/:id', 24, '形成通过或淘汰结论',           '完成岗位匹配度判断', 0, NOW(), 0, NOW()),
(4003, 0, 3001, 'ARRANGE_FIRST',       '安排一面',                'INTERVIEW',     'HR',              1, 1, 30, 'ARRANGE_FIRST',      '安排一面',     '/applications/:id', 48, '一面任务创建成功',             '正式送入面试流程', 0, NOW(), 0, NOW()),
(4004, 0, 3001, 'FIRST_FEEDBACK',      '一面反馈',                'INTERVIEW',     'INTERVIEWER',     1, 1, 40, 'SUBMIT_FEEDBACK',    '提交反馈',     '/applications/:id', 24, '一面反馈已提交',               '录入结构化面试评价', 0, NOW(), 0, NOW()),
(4005, 0, 3001, 'FIRST_CONCLUSION',    '一面结论确认',            'INTERVIEW',     'HIRING_MANAGER',  1, 1, 50, 'FIRST_PASS',         '确认结论',     '/applications/:id', 24, '一面结论明确',                 '决定是否进入终面', 0, NOW(), 0, NOW()),
(4006, 0, 3001, 'ARRANGE_FINAL',       '安排终面',                'INTERVIEW',     'HR',              1, 1, 60, 'ARRANGE_FINAL',      '安排终面',     '/applications/:id', 48, '终面任务创建成功',             '安排终面时间与面试官', 0, NOW(), 0, NOW()),
(4007, 0, 3001, 'FINAL_FEEDBACK',      '终面反馈',                'INTERVIEW',     'INTERVIEWER',     1, 1, 70, 'SUBMIT_FEEDBACK',    '提交反馈',     '/applications/:id', 24, '终面反馈已提交',               '录入终面评价', 0, NOW(), 0, NOW()),
(4008, 0, 3001, 'FINAL_CONCLUSION',    '用人部门确认面试结果',    'INTERVIEW',     'HIRING_MANAGER',  1, 1, 80, 'FINAL_PASS',         '确认通过',     '/applications/:id', 24, '形成录用意见+建议薪资+分组',   '综合评价/分配到组/建议薪资', 0, NOW(), 0, NOW()),
-- 正编路径跳过通知外包和薪资流水上传
(4009, 0, 3001, 'HR_COMPENSATION',     'HR定薪',                  'COMPENSATION',  'HR',              1, 1, 110, 'SUBMIT_PROPOSAL',   '提交定薪方案', '/salary-board/:id', 48, '形成拟定薪资方案',             'HR根据建议薪资形成方案', 0, NOW(), 0, NOW()),
(4010, 0, 3001, 'LEADER_CONFIRM',      '确认谈薪基准',            'COMPENSATION',  'HIRING_MANAGER',  1, 1, 120, 'CONFIRM',           '确认基准',     '/salary-board/:id', 24, '谈薪基准已确认',               '业务领导确认后进入谈薪', 0, NOW(), 0, NOW()),
(4011, 0, 3001, 'HR_NEGOTIATION',      '谈薪推进',                'COMPENSATION',  'HR',              1, 1, 130, 'NEGOTIATE_SUCCESS', '推进谈薪',     '/salary-board/:id', 48, '谈薪成功或失败已明确',         'HR与候选人谈薪', 0, NOW(), 0, NOW()),
(4012, 0, 3001, 'ACCEPT_CONFIRM',      '接受确认',                'OFFER',         'HR',              1, 1, 140, 'ACCEPT',            '确认接受',     '/offers/:id',       72, '接受结果明确',                 '确认接受或拒绝录用', 0, NOW(), 0, NOW()),
(4013, 0, 3001, 'ONBOARDING_DOCS',     '入职资料',                'ONBOARDING',    'HR',              1, 1, 150, 'SUBMIT_REVIEW',     '提交资料',     '/onboarding/:id',   72, '资料审核通过',                 '上传资料/审核/补件', 0, NOW(), 0, NOW()),
(4014, 0, 3001, 'START_ONBOARDING',    '发起入职',                'ONBOARDING',    'HR',              1, 1, 160, 'START_ONBOARDING',  '发起入职',     '/onboarding/:id',   24, '入职办理已发起',               '发起入职等待到岗', 0, NOW(), 0, NOW()),
(4015, 0, 3001, 'COMPLETE',            '录用完成',                'ONBOARDING',    'HR',              1, 1, 170, 'COMPLETE_ONBOARDING','标记完成',    '/onboarding/:id',   24, '人选进入最终完成态',           '流程终点', 0, NOW(), 0, NOW());

-- ===== 外包路径节点(3002) =====
INSERT INTO rec_workflow_node (id, tenant_id, workflow_id, node_code, node_name, phase, role_key, is_required, is_enabled, sort_order, action_code, action_label, action_path, sla_hours, completion_desc, description, create_by, create_time, update_by, update_time) VALUES
(4101, 0, 3002, 'RESUME_INTAKE',       '简历入库',                'SOURCING',      'HR',              1, 1, 10, 'CREATE_APPLICATION', '收录简历',     '/applications/:id', 24, '候选人形成应聘记录',           '人选进入系统的起点', 0, NOW(), 0, NOW()),
(4102, 0, 3002, 'SCREENING',           '初筛确认',                'SOURCING',      'HIRING_MANAGER',  1, 1, 20, 'SCREEN_PASS',        '初筛通过',     '/applications/:id', 24, '形成通过或淘汰结论',           '完成岗位匹配度判断', 0, NOW(), 0, NOW()),
(4103, 0, 3002, 'ARRANGE_FIRST',       '安排一面',                'INTERVIEW',     'HR',              1, 1, 30, 'ARRANGE_FIRST',      '安排一面',     '/applications/:id', 48, '一面任务创建成功',             '正式送入面试流程', 0, NOW(), 0, NOW()),
(4104, 0, 3002, 'FIRST_FEEDBACK',      '一面反馈',                'INTERVIEW',     'INTERVIEWER',     1, 1, 40, 'SUBMIT_FEEDBACK',    '提交反馈',     '/applications/:id', 24, '一面反馈已提交',               '录入结构化面试评价', 0, NOW(), 0, NOW()),
(4105, 0, 3002, 'FIRST_CONCLUSION',    '一面结论确认',            'INTERVIEW',     'HIRING_MANAGER',  1, 1, 50, 'FIRST_PASS',         '确认结论',     '/applications/:id', 24, '一面结论明确',                 '决定是否进入终面', 0, NOW(), 0, NOW()),
(4106, 0, 3002, 'ARRANGE_FINAL',       '安排终面',                'INTERVIEW',     'HR',              1, 1, 60, 'ARRANGE_FINAL',      '安排终面',     '/applications/:id', 48, '终面任务创建成功',             '安排终面时间与面试官', 0, NOW(), 0, NOW()),
(4107, 0, 3002, 'FINAL_FEEDBACK',      '终面反馈',                'INTERVIEW',     'INTERVIEWER',     1, 1, 70, 'SUBMIT_FEEDBACK',    '提交反馈',     '/applications/:id', 24, '终面反馈已提交',               '录入终面评价', 0, NOW(), 0, NOW()),
(4108, 0, 3002, 'FINAL_CONCLUSION',    '用人部门确认面试结果',    'INTERVIEW',     'HIRING_MANAGER',  1, 1, 80, 'FINAL_PASS',         '确认通过',     '/applications/:id', 24, '形成录用意见+建议薪资+分组',   '综合评价/分配到组/建议薪资', 0, NOW(), 0, NOW()),
-- 外包路径特有：通知外包单位 + 薪资流水上传
(4109, 0, 3002, 'NOTIFY_VENDOR',       '通知外包单位',            'COMPENSATION',  'HR',              1, 1, 90, 'SYNC_VENDOR',        '同步供应商',   '/role-workbench',    24, '供应商收到待办',               '同步供应商协同任务', 0, NOW(), 0, NOW()),
(4110, 0, 3002, 'PROOF_UPLOAD',        '薪资流水上传',            'COMPENSATION',  'VENDOR',          1, 1, 100, 'UPLOAD_PROOF',      '上传流水',     '/role-workbench',    48, 'HR确认薪资流水可用于定薪',     '供应商上传薪资流水/社保/公积金', 0, NOW(), 0, NOW()),
(4111, 0, 3002, 'HR_COMPENSATION',     'HR定薪',                  'COMPENSATION',  'HR',              1, 1, 110, 'SUBMIT_PROPOSAL',   '提交定薪方案', '/salary-board/:id', 48, '形成拟定薪资方案',             'HR根据流水材料形成方案', 0, NOW(), 0, NOW()),
(4112, 0, 3002, 'LEADER_CONFIRM',      '确认谈薪基准',            'COMPENSATION',  'HIRING_MANAGER',  1, 1, 120, 'CONFIRM',           '确认基准',     '/salary-board/:id', 24, '谈薪基准已确认',               '业务领导确认后同步供应商', 0, NOW(), 0, NOW()),
(4113, 0, 3002, 'VENDOR_NEGOTIATION',  '谈薪推进',                'COMPENSATION',  'VENDOR',          1, 1, 130, 'NEGOTIATE_SUCCESS', '推进谈薪',     '/role-workbench',    48, '谈薪成功或失败已明确',         '供应商谈薪并回写结果', 0, NOW(), 0, NOW()),
(4114, 0, 3002, 'ACCEPT_CONFIRM',      '接受确认',                'OFFER',         'HR',              1, 1, 140, 'ACCEPT',            '确认接受',     '/offers/:id',       72, '接受结果明确',                 '确认接受或拒绝录用', 0, NOW(), 0, NOW()),
(4115, 0, 3002, 'ONBOARDING_DOCS',     '入职资料',                'ONBOARDING',    'VENDOR',          1, 1, 150, 'SUBMIT_REVIEW',     '提交资料',     '/onboarding/:id',   72, '资料审核通过',                 '供应商/HR上传资料/审核/补件', 0, NOW(), 0, NOW()),
(4116, 0, 3002, 'START_ONBOARDING',    '发起入职',                'ONBOARDING',    'HR',              1, 1, 160, 'START_ONBOARDING',  '发起入职',     '/onboarding/:id',   24, '入职办理已发起',               '发起入职等待到岗', 0, NOW(), 0, NOW()),
(4117, 0, 3002, 'COMPLETE',            '录用完成',                'ONBOARDING',    'HR',              1, 1, 170, 'COMPLETE_ONBOARDING','标记完成',    '/onboarding/:id',   24, '人选进入最终完成态',           '流程终点', 0, NOW(), 0, NOW());

-- ===== 招聘需求流程节点(3003) =====
INSERT INTO rec_workflow_node (id, tenant_id, workflow_id, node_code, node_name, phase, role_key, is_required, is_enabled, sort_order, action_code, action_label, action_path, sla_hours, completion_desc, description, create_by, create_time, update_by, update_time) VALUES
(4201, 0, 3003, 'DEMAND_DRAFT',        '需求录入',                'REQUISITION',   'HIRING_MANAGER',  1, 1, 10, 'SUBMIT_APPROVAL',    '提交审批',     '/demands/:id',      48, '需求草稿已提交审批',           '录入需求基本信息', 0, NOW(), 0, NOW()),
(4202, 0, 3003, 'DEMAND_APPROVAL',     '需求审批',                'REQUISITION',   'HR_ADMIN',        1, 1, 20, 'APPROVE',            '审批通过',     '/demands/:id',      24, '需求审批通过',                 'HR审批需求', 0, NOW(), 0, NOW()),
(4203, 0, 3003, 'CHANNEL_PUBLISH',     '渠道发布',                'SOURCING',      'HR',              0, 1, 30, 'PUBLISH',            '发布渠道',     '/demands/:id',      24, '招聘网站已发布',               '发布到招聘网站(可跳过)', 0, NOW(), 0, NOW()),
(4204, 0, 3003, 'VENDOR_SYNC',         '供应商同步',              'SOURCING',      'HR',              0, 1, 40, 'SYNC',               '同步供应商',   '/demands/:id',      24, '供应商已同步',                 '同步给外包单位(可跳过)', 0, NOW(), 0, NOW());

-- ===== 资深岗定薪流程额外节点(3004) — 演示多版本流程 =====
INSERT INTO rec_workflow_node (id, tenant_id, workflow_id, node_code, node_name, phase, role_key, is_required, is_enabled, sort_order, action_code, action_label, action_path, sla_hours, completion_desc, description, create_by, create_time, update_by, update_time) VALUES
(4301, 0, 3004, 'HR_PROPOSAL',         'HR定薪方案',              'COMPENSATION',  'HR',              1, 1, 10, 'SUBMIT_PROPOSAL',    '提交方案',     '/salary-board/:id', 48, '拟定薪资方案已提交',           'HR形成定薪方案', 0, NOW(), 0, NOW()),
(4302, 0, 3004, 'DEPT_LEADER_CONFIRM', '部门负责人确认',          'COMPENSATION',  'HIRING_MANAGER',  1, 1, 20, 'CONFIRM',            '部门确认',     '/salary-board/:id', 24, '部门负责人已确认',             '部门负责人确认薪资', 0, NOW(), 0, NOW()),
(4303, 0, 3004, 'CTO_APPROVAL',        'CTO审批',                 'COMPENSATION',  'HR_ADMIN',        1, 1, 30, 'APPROVE',            'CTO审批',      '/salary-board/:id', 48, 'CTO审批通过',                  '资深岗需CTO额外审批', 0, NOW(), 0, NOW()),
(4304, 0, 3004, 'FINAL_CONFIRM',       '最终确认',                'COMPENSATION',  'HIRING_MANAGER',  1, 1, 40, 'CONFIRM',            '最终确认',     '/salary-board/:id', 24, '最终薪资已确认',               '进入谈薪环节', 0, NOW(), 0, NOW());
