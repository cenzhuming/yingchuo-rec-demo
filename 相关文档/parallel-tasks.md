# 并行开发任务包规约

> **定位**：本文件是 AI 多实例并行开发的行为规约——告诉 AI "如何领取任务、如何避免冲突、如何协作集成"。
> **适用阶段**：M2/M3 AI并行冲刺期（D10-D17, 07/03-07/10）
> **AI 实例数**：2~3个 CodeBuddy 会话 + 1个 CI 集成实例

---

## 一、角色定义

| 角色 | 数量 | 职责 |
|------|:---:|------|
| **CI 集成实例** | 1 | M2-01~04 脚手架+公共组件产出；每日 `yc code-run` 全量验证；合并各分支代码 |
| **A组实例** | 1 | M2-05 需求 + M2-07 定薪 + M2-09 在岗离场（后端）+ 对应前端模块联调 |
| **B组实例** | 1 | M2-06 候选人面试 + M2-08 录用入职 + M2-10 流程引擎（后端）+ 对应前端模块联调 |
| **C组实例** | 0~1（备用） | 如W2周末产出不足，D13起补位分担模块 |

---

## 二、任务领取规则

### 2.1 领取声明格式

每个AI实例在开始工作前，必须声明：

```
[实例A] 领取模块：M2-05 RecRequisition + M2-07 CompensationDecision + M2-09 Engagement
[依赖] M2-03 common模块（CI产出）
[预计完成] D14
[分支] feat/module-group-a
```

### 2.2 核心规则

| 规则 | 说明 |
|------|------|
| **模块独享** | 同一模块同一时间只允许一个AI实例开发 |
| **无依赖并行** | 跨模块无强依赖可并行（如 Requisition 和 Candidate 无依赖） |
| **依赖声明** | 领取任务时必须声明依赖模块，CI 实例确认依赖已就绪后开始 |
| **分支隔离** | 每实例一个 Git 分支（`feat/module-group-a` / `feat/module-group-b`） |
| **CI 统一合并** | 各实例完成后通知 CI，由 CI 实例合并到集成分支并做全量验证 |

### 2.3 并行组分配（M2后端）

| 并行组 | 模块 | 文件范围 | 分支 |
|--------|------|---------|------|
| A组 | RecRequisition + CompensationDecision + Engagement | `rec/requisition/` + `rec/compensation/` + `rec/engagement/` + `rec/offboarding/` | `feat/module-group-a` |
| B组 | Candidate + InterviewRound + Offer + OnboardingPackage + WorkflowConfig | `rec/candidate/` + `rec/interview/` + `rec/offer/` + `rec/onboarding/` + `rec/workflow/` | `feat/module-group-b` |
| CI | Common + Engine + 脚手架 | `common/` + `engine/` + `config/` | `saas-docker-sit`（主分支） |

### 2.4 并行组分配（M3前端，与后端对应）

| 并行组 | 前端模块 | 文件范围 |
|--------|---------|---------|
| A组 | 需求管理 + 定薪管理 + 在岗离场管理 | `src/views/requisition/` + `src/views/compensation/` + `src/views/engagement/` |
| B组 | 候选人管理 + 面试管理 + 录用管理 + 入职管理 + 流程配置 | `src/views/candidate/` + `src/views/interview/` + `src/views/offer/` + `src/views/onboarding/` + `src/views/workflow/` |

---

## 三、yc 命令冲突规避

### 3.1 关键约束

| 场景 | 规则 | 理由 |
|------|------|------|
| `yc code-run` | 同名服务只保留一份运行实例；多实例**错峰**推送验证 | yc-integration 已约束 |
| `yc code-scaffold` | **仅 CI 实例执行一次**，后续 AI 实例在 CI 产出脚手架上开发 | 避免覆盖 |
| `yc frontend-build` | 同一服务同一时间只允许一个实例触发 | 构建排队 |
| `yc frontend-deploy` | 由 CI 实例在联调收尾阶段统一执行 | 避免多次部署覆盖 |

### 3.2 错峰验证时间窗

M2后端模块开发期间，各实例按以下时间窗推送 `yc code-run`：

| 时间窗 | 实例 | 说明 |
|--------|------|------|
| 上午 10:00-10:30 | A组 | A组模块编译验证 |
| 下午 14:00-14:30 | B组 | B组模块编译验证 |
| 下午 17:00-17:30 | CI | CI 全量集成验证 |

### 3.3 前端构建验证

| 时间窗 | 实例 | 说明 |
|--------|------|------|
| 下午 16:00-16:30 | A组 | A组前端模块构建验证 |
| 下午 16:30-17:00 | B组 | B组前端模块构建验证 |

---

## 四、文件冲突规避规则

### 4.1 不允许跨组编辑的文件

| 文件 | 编辑权限 | 说明 |
|------|:--------:|------|
| `pom.xml` | **仅 CI** | 依赖管理统一由 CI 维护 |
| `application.yml` | **仅 CI** | 配置统一由 CI 维护 |
| `common/**` | **仅 CI** | 公共组件 |
| `engine/**` | **仅 CI** | 状态机引擎 |
| `src/router/modules/*.ts` | 各组编辑各自模块路由文件 | 路由文件按模块分开，不会冲突 |
| `src/api/<module>/**` | A组/A模块，B组/B模块 | 按模块目录隔离 |
| `package.json` | **仅 CI** | 前端依赖统一管理 |
| `vite.config.ts` | **仅 CI** | 构建配置统一管理 |

### 4.2 允许并行编辑的文件

| 文件类型 | 规则 |
|---------|------|
| `src/views/<module>/**/*.vue` | 各模块独立目录，不冲突 |
| `src/api/<module>/index.ts` | 各模块独立目录，不冲突 |
| `src/api/<module>/types.ts` | 各模块独立目录，不冲突 |
| `src/composables/useXxx*.ts` | 按模块前缀区分，不冲突 |
| `src/**/Controller.java` | 按模块包路径区分，不冲突 |
| `src/**/Service.java` | 按模块包路径区分，不冲突 |
| `src/**/DAO.java` | 按模块包路径区分，不冲突 |
| `src/test/**` | 按模块包路径区分，不冲突 |

### 4.3 冲突应急处理

如出现不可避免的文件冲突（两个实例都需要编辑同一文件）：
1. 先完成的实例通知 CI
2. CI 合并后通知后完成的实例
3. 后完成的实例基于 CI 合并结果 rebase 后继续

---

## 五、任务完成标准（每模块）

### 5.1 后端模块完成标准

```
[ ] Controller + Service + DAO 全部完成（CRUD+业务逻辑）
[ ] 单测编写（核心 Service 逻辑覆盖）
[ ] yc code-run 编译通过（在所属时间窗推送验证）
[ ] yc code-logs 无异常日志
[ ] 规约校验通过：
    [ ] check-terminology 无禁用术语
    [ ] check-ddl 审计字段完整（如涉及DDL变更）
    [ ] 使用 IdGenerator.nextId()（非自增/手动赋值）
    [ ] API 返回 Result<T> 统一包装
[ ] 通知 CI 实例：模块完成，等待合并
```

### 5.2 前端模块完成标准

```
[ ] views/<module>/ 页面组件完成
[ ] src/api/<module>/index.ts + types.ts 完成
[ ] Pinia Store 切换为真实 API（非 Mock）
[ ] 禁止 any / 裸数字 / 裸字符串状态判断
[ ] 使用 yc-pro-components（非裸 el-table/el-dialog 等）
[ ] yc frontend-build 构建通过
[ ] 通知 CI 实例：模块完成，等待联调
```

### 5.3 CI 集成验证标准

```
[ ] 合并所有分支到集成分支无冲突
[ ] yc code-run 全量编译通过
[ ] yc code-logs 无异常
[ ] 全量 verify 脚本通过
[ ] 通知各组：集成通过 / 需修复项列表
```

---

## 六、EARS 需求并行标签规范

需求初稿中每条 EARS 需求增加元数据标签，AI 实例按标签领取：

```
[REQ-001] [模块:Requisition] [依赖:无] [可并行:是]
WHEN HR发起招聘需求, THE 招聘系统 SHALL 校验必填字段并生成雪花ID

[REQ-002] [模块:Candidate] [依赖:Requisition.id] [可并行:否]
WHEN 招聘需求审批通过, THE 招聘系统 SHALL 允许HR关联候选人
```

| 标签 | 值 | 说明 |
|------|-----|------|
| `[模块]` | Requisition/Candidate/InterviewRound/CompensationDecision/Offer/OnboardingPackage/Engagement/Workflow | 所属业务模块 |
| `[依赖]` | 无 / 模块名.字段 | 前置依赖（`[可并行:否]` 的必须声明依赖） |
| `[可并行]` | 是/否 | 是否可以与其他模块并行开发 |

> AI 实例只能领取 `[可并行:是]` 且 `[依赖]` 已满足的需求。`[可并行:否]` 的需求按依赖顺序串行执行。

---

## 七、每日站会节奏（D10-D17）

| 时间 | 事项 | 参与者 |
|------|------|--------|
| 09:30 | CI 发布今日集成基线状态 | CI |
| 09:45 | 各组声明今日任务 + 预估完成 | A组/B组 |
| 10:00 | A组 code-run 验证窗口 | A组 |
| 14:00 | B组 code-run 验证窗口 | B组 |
| 16:00-17:00 | 前端构建验证窗口 | A组/B组 |
| 17:00 | CI 全量集成验证 | CI |
| 17:30 | 各组汇报进度 + 阻塞项 | 全体 |

---

## 八、异常处理

| 异常场景 | 处理方式 |
|---------|---------|
| A组/B组延误超过半天 | CI评估是否启动C组实例补位 |
| code-run 编译失败 | 本组优先排查（`yc code-logs`），30分钟无法解决升级到架构师 |
| 分支合并冲突 | CI 协调两组，按 4.3 冲突应急处理流程 |
| yc 平台不可用 | 继续本地写代码，平台恢复后集中推送验证；超过2小时升级到YC平台团队 |
| 需求变更（评审意见注入） | CI 评估影响范围，仅涉及单模块的增量分配给该组，跨模块的由架构师重新分配 |

---

*本文件随并行开发实践持续优化。M2/M3冲刺结束后归档到规约仓库 openspec/specs/。*
