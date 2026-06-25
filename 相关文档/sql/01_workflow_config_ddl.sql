-- =============================================================================
-- 盈绰招聘系统 — 状态机与流程引擎配置表 DDL（6张配置表，独立于13张业务表）
-- 技术栈：Spring Boot 3 + jOOQ + YingchuoOrm（禁止MyBatis）
-- 约定：雪花ID主键、多租户隔离(tenant_id)、逻辑删除(is_deleted)、审计字段
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. rec_workflow_def — 流程定义表
--    作用：定义某个实体类型(如REQUISITION)的一套流程，支持多变体(variant_code)
--    多变体示例：COMPENSATION_DEFAULT / COMPENSATION_SENIOR / COMPENSATION_INTERN
-- -----------------------------------------------------------------------------
CREATE TABLE rec_workflow_def (
    id              BIGINT          NOT NULL COMMENT '雪花ID',
    tenant_id       BIGINT          NOT NULL COMMENT '租户ID',
    entity_type     VARCHAR(40)     NOT NULL COMMENT '实体类型: REQUISITION/CANDIDATE/INTERVIEW_ROUND/COMPENSATION_DECISION/OFFER/ONBOARDING_PACKAGE/ENGAGEMENT',
    variant_code    VARCHAR(60)     NOT NULL DEFAULT 'DEFAULT' COMMENT '流程变体编码，实现同租户多套流程并行(如SENIOR/INTERN)',
    variant_name    VARCHAR(120)    NOT NULL DEFAULT '默认流程' COMMENT '变体显示名称',
    version         INT             NOT NULL DEFAULT 1 COMMENT '版本号，每次发布+1',
    status          VARCHAR(20)     NOT NULL DEFAULT 'DRAFT' COMMENT 'DRAFT/RUNNING/SUSPENDED/ARCHIVED',
    description     VARCHAR(500)        NULL COMMENT '流程说明',
    is_default      TINYINT         NOT NULL DEFAULT 0 COMMENT '是否该entity_type下的默认流程(同entity+tenant仅一个为1)',
    effective_from  DATETIME            NULL COMMENT '生效开始时间',
    effective_until DATETIME            NULL COMMENT '生效结束时间',
    create_by       BIGINT          NOT NULL COMMENT '创建人',
    create_time     DATETIME        NOT NULL COMMENT '创建时间',
    update_by       BIGINT          NOT NULL COMMENT '更新人',
    update_time     DATETIME        NOT NULL COMMENT '更新时间',
    is_deleted      TINYINT         NOT NULL DEFAULT 0 COMMENT '逻辑删除: 0未删 1已删',
    PRIMARY KEY (id),
    UNIQUE KEY uk_workflow_def (tenant_id, entity_type, variant_code, version, is_deleted),
    KEY idx_workflow_entity (tenant_id, entity_type, status, is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='流程定义表';


-- -----------------------------------------------------------------------------
-- 2. rec_workflow_node — 流程节点表
--    作用：定义流程包含哪些节点、顺序、责任角色、是否必经、SLA
--    一期支持：增删节点、调整顺序、启用/停用节点
-- -----------------------------------------------------------------------------
CREATE TABLE rec_workflow_node (
    id              BIGINT          NOT NULL COMMENT '雪花ID',
    tenant_id       BIGINT          NOT NULL COMMENT '租户ID',
    workflow_id     BIGINT          NOT NULL COMMENT '关联rec_workflow_def.id',
    node_code       VARCHAR(40)     NOT NULL COMMENT '节点编码(如RESUME_INTAKE/SCREENING/FIRST_INTERVIEW)',
    node_name       VARCHAR(120)    NOT NULL COMMENT '节点显示名称',
    phase           VARCHAR(40)     NOT NULL COMMENT '所属阶段: REQUISITION/SOURCING/INTERVIEW/COMPENSATION/OFFER/ONBOARDING/ENGAGEMENT/OFFBOARDING',
    role_key        VARCHAR(60)         NULL COMMENT '责任角色key(如HR/HIRING_MANAGER/INTERVIEWER/VENDOR)',
    is_required     TINYINT         NOT NULL DEFAULT 1 COMMENT '是否必经节点: 0可跳过 1必经',
    is_enabled      TINYINT         NOT NULL DEFAULT 1 COMMENT '是否启用: 0停用 1启用',
    sort_order      INT             NOT NULL DEFAULT 0 COMMENT '排序(从小到大)',
    action_code     VARCHAR(40)         NULL COMMENT '完成本节点对应的动作编码(如ARRANGE/SUBMIT_FEEDBACK)',
    action_label    VARCHAR(120)        NULL COMMENT '动作按钮显示文案',
    action_path     VARCHAR(200)        NULL COMMENT '前端跳转路径(如/applications/:id)',
    sla_hours       INT                 NULL COMMENT 'SLA时限(小时)，用于超时预警',
    completion_desc VARCHAR(200)        NULL COMMENT '完成条件描述',
    description     VARCHAR(500)        NULL COMMENT '节点说明',
    create_by       BIGINT          NOT NULL COMMENT '创建人',
    create_time     DATETIME        NOT NULL COMMENT '创建时间',
    update_by       BIGINT          NOT NULL COMMENT '更新人',
    update_time     DATETIME        NOT NULL COMMENT '更新时间',
    is_deleted      TINYINT         NOT NULL DEFAULT 0 COMMENT '逻辑删除: 0未删 1已删',
    PRIMARY KEY (id),
    UNIQUE KEY uk_workflow_node (tenant_id, workflow_id, node_code, is_deleted),
    KEY idx_node_workflow (tenant_id, workflow_id, is_enabled, sort_order, is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='流程节点表';


-- -----------------------------------------------------------------------------
-- 3. rec_state_def — 状态字典表
--    作用：定义各实体类型的状态枚举及UI样式
--    状态编码用英文(便于SpEL/代码引用)，state_name存中文显示
-- -----------------------------------------------------------------------------
CREATE TABLE rec_state_def (
    id              BIGINT          NOT NULL COMMENT '雪花ID',
    tenant_id       BIGINT          NOT NULL COMMENT '租户ID',
    entity_type     VARCHAR(40)     NOT NULL COMMENT '实体类型',
    state_code      VARCHAR(40)     NOT NULL COMMENT '状态编码(英文: DRAFT/PENDING_APPROVAL/IN_PROGRESS/CLOSED等)',
    state_name      VARCHAR(60)     NOT NULL COMMENT '状态显示名(中文: 草稿/待审批/进行中/已关闭)',
    phase           VARCHAR(40)         NULL COMMENT '所属阶段',
    is_initial      TINYINT         NOT NULL DEFAULT 0 COMMENT '是否初始状态',
    is_final        TINYINT         NOT NULL DEFAULT 0 COMMENT '是否终态(终态不可再流转)',
    ui_style        VARCHAR(20)         NULL COMMENT 'UI标签样式: primary/success/warning/danger/info',
    sort_order      INT             NOT NULL DEFAULT 0 COMMENT '排序',
    create_by       BIGINT          NOT NULL COMMENT '创建人',
    create_time     DATETIME        NOT NULL COMMENT '创建时间',
    update_by       BIGINT          NOT NULL COMMENT '更新人',
    update_time     DATETIME        NOT NULL COMMENT '更新时间',
    is_deleted      TINYINT         NOT NULL DEFAULT 0 COMMENT '逻辑删除: 0未删 1已删',
    PRIMARY KEY (id),
    UNIQUE KEY uk_state_def (tenant_id, entity_type, state_code, is_deleted),
    KEY idx_state_entity (tenant_id, entity_type, is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='状态字典表';


-- -----------------------------------------------------------------------------
-- 4. rec_state_transition — 状态流转规则表
--    作用：定义 from_state + action_code → to_state 的流转规则
--    guard_expr用Spring SpEL实现条件守卫
--    allowed_roles用JSON数组限制可操作角色
-- -----------------------------------------------------------------------------
CREATE TABLE rec_state_transition (
    id              BIGINT          NOT NULL COMMENT '雪花ID',
    tenant_id       BIGINT          NOT NULL COMMENT '租户ID',
    entity_type     VARCHAR(40)     NOT NULL COMMENT '实体类型',
    workflow_id     BIGINT              NULL COMMENT '关联流程定义ID(NULL表示该entity_type通用规则)',
    from_state      VARCHAR(40)     NOT NULL COMMENT '源状态编码',
    to_state        VARCHAR(40)     NOT NULL COMMENT '目标状态编码',
    action_code     VARCHAR(40)     NOT NULL COMMENT '动作编码(如SUBMIT/APPROVE/REJECT/CLOSE)',
    action_label    VARCHAR(60)         NULL COMMENT '动作显示名',
    guard_expr      VARCHAR(500)        NULL COMMENT '守卫表达式(SpEL,如 #ctx.employmentType == ''DIRECT_HIRE'')',
    allowed_roles   JSON                NULL COMMENT '允许操作的角色key数组(如["HR","HIRING_MANAGER"])',
    priority        INT             NOT NULL DEFAULT 0 COMMENT '优先级(同from+action多条规则时取最高)',
    is_enabled      TINYINT         NOT NULL DEFAULT 1 COMMENT '是否启用',
    remark          VARCHAR(200)        NULL COMMENT '备注',
    create_by       BIGINT          NOT NULL COMMENT '创建人',
    create_time     DATETIME        NOT NULL COMMENT '创建时间',
    update_by       BIGINT          NOT NULL COMMENT '更新人',
    update_time     DATETIME        NOT NULL COMMENT '更新时间',
    is_deleted      TINYINT         NOT NULL DEFAULT 0 COMMENT '逻辑删除: 0未删 1已删',
    PRIMARY KEY (id),
    KEY idx_transition_lookup (tenant_id, entity_type, from_state, action_code, is_enabled, is_deleted),
    KEY idx_transition_workflow (tenant_id, workflow_id, is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='状态流转规则表';


-- -----------------------------------------------------------------------------
-- 5. rec_entity_process_inst — 实体流程实例表
--    作用：记录某个业务实体(如某个应聘单)当前走的哪套流程、当前在哪个节点
-- -----------------------------------------------------------------------------
CREATE TABLE rec_entity_process_inst (
    id                  BIGINT          NOT NULL COMMENT '雪花ID',
    tenant_id           BIGINT          NOT NULL COMMENT '租户ID',
    entity_type         VARCHAR(40)     NOT NULL COMMENT '实体类型',
    entity_id           BIGINT       NOT NULL COMMENT '业务实体ID(如rec_requisition.id)',
    workflow_id         BIGINT          NOT NULL COMMENT '关联流程定义ID',
    workflow_variant    VARCHAR(60)     NOT NULL COMMENT '冗余变体编码(便于查询)',
    current_node_id     BIGINT              NULL COMMENT '当前节点ID(rec_workflow_node.id)',
    current_node_code   VARCHAR(40)         NULL COMMENT '当前节点编码(冗余)',
    current_state       VARCHAR(40)         NULL COMMENT '当前状态编码(冗余,便于查询)',
    status              VARCHAR(20)     NOT NULL DEFAULT 'RUNNING' COMMENT '实例状态: RUNNING/COMPLETED/TERMINATED',
    started_at          DATETIME        NOT NULL COMMENT '流程启动时间',
    completed_at        DATETIME            NULL COMMENT '流程完成时间',
    terminated_at       DATETIME            NULL COMMENT '流程终止时间',
    terminate_reason    VARCHAR(200)        NULL COMMENT '终止原因',
    create_by           BIGINT          NOT NULL COMMENT '创建人',
    create_time         DATETIME        NOT NULL COMMENT '创建时间',
    update_by           BIGINT          NOT NULL COMMENT '更新人',
    update_time         DATETIME        NOT NULL COMMENT '更新时间',
    is_deleted          TINYINT         NOT NULL DEFAULT 0 COMMENT '逻辑删除: 0未删 1已删',
    PRIMARY KEY (id),
    UNIQUE KEY uk_process_inst (tenant_id, entity_type, entity_id, is_deleted),
    KEY idx_inst_workflow (tenant_id, workflow_id, is_deleted),
    KEY idx_inst_state (tenant_id, entity_type, current_state, is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='实体流程实例表';


-- -----------------------------------------------------------------------------
-- 6. rec_state_history — 状态变更历史表
--    作用：记录每次状态流转的审计日志(from→to/动作/操作人/时间/备注)
-- -----------------------------------------------------------------------------
CREATE TABLE rec_state_history (
    id              BIGINT          NOT NULL COMMENT '雪花ID',
    tenant_id       BIGINT          NOT NULL COMMENT '租户ID',
    entity_type     VARCHAR(40)     NOT NULL COMMENT '实体类型',
    entity_id       BIGINT       NOT NULL COMMENT '业务实体ID',
    process_inst_id BIGINT              NULL COMMENT '关联流程实例ID',
    from_state      VARCHAR(40)         NULL COMMENT '源状态(NULL表示初始创建)',
    to_state        VARCHAR(40)     NOT NULL COMMENT '目标状态',
    action_code     VARCHAR(40)     NOT NULL COMMENT '动作编码',
    action_label    VARCHAR(60)         NULL COMMENT '动作显示名',
    node_code       VARCHAR(40)         NULL COMMENT '关联节点编码',
    operator_id     BIGINT          NOT NULL COMMENT '操作人ID',
    operator_name   VARCHAR(60)         NULL COMMENT '操作人姓名(冗余)',
    operator_roles  VARCHAR(200)        NULL COMMENT '操作人角色(逗号分隔)',
    guard_passed    TINYINT         NOT NULL DEFAULT 1 COMMENT '守卫是否通过',
    remark          VARCHAR(500)        NULL COMMENT '备注/审批意见',
    extra_data      JSON                NULL COMMENT '附加数据(如面试评分/薪资方案快照)',
    occurred_at     DATETIME        NOT NULL COMMENT '状态变更发生时间',
    create_by       BIGINT          NOT NULL COMMENT '创建人',
    create_time     DATETIME        NOT NULL COMMENT '创建时间',
    update_by       BIGINT          NOT NULL COMMENT '更新人',
    update_time     DATETIME        NOT NULL COMMENT '更新时间',
    is_deleted      TINYINT         NOT NULL DEFAULT 0 COMMENT '逻辑删除: 0未删 1已删',
    PRIMARY KEY (id),
    KEY idx_history_entity (tenant_id, entity_type, entity_id, occurred_at, is_deleted),
    KEY idx_history_inst (tenant_id, process_inst_id, is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='状态变更历史表';
