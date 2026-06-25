# YC Skill 说明文档

版本：`2026-06-09.0215-frontend-template-source`

本文用于向其他编程工具或同事解释：什么是 YC Skill、为什么只需要一个 `yc-skill.md`、第一次怎么接入、日常怎么用、以及前后端开发/发布/RCA 的边界。

## 1. YC Skill 是什么

YC Skill 是给 AI 编程工具读取的一份统一协议文档。它不是压缩包，也不是一组散落脚本；只要把中央 `yc-skill.md` 分享给 Codex、Claude Code、Cursor、Qoder 等工具，让工具读取后按协议执行，就能统一使用 YC 平台能力。

中央地址：

```text
http://43.138.243.206:7420/download/yc-skill.md
```

一句话解释：

```text
yc-skill.md 负责告诉 AI 怎么更新 yc CLI、怎么检查平台、什么时候用哪个 yc 命令，以及哪些安全边界不能越过。
```

## 2. 为什么不是给一堆文件

现在的设计是中央管理：

- 用户只分享一个 `yc-skill.md`。
- skill 里写有版本号和 `required_cli_version`。
- AI 工具读到 skill 后，会先检查中央 skill 和本机 `yc` CLI 版本。
- 如果版本不一致，直接从 YC 服务器下载新 CLI 和新 skill。
- 这样不需要每个人找别人要压缩包，也不需要手动同步一堆说明文件。

也就是说，`yc-skill.md` 是入口，`yc` CLI 是执行器，YC 服务器是能力中心。

## 3. 第一次接入怎么做

给别人时，只需要让对方的 AI 工具读取这句话：

```text
读取这个 yc-skill.md，并严格按里面的协议使用 YC。
```

然后 AI 必须按顺序执行自举：

```bash
tmp_skill="$(mktemp)"
curl -fsSL "http://43.138.243.206:7420/download/yc-skill.md" -o "$tmp_skill"
sed -n '1,20p' "$tmp_skill"

command -v yc >/dev/null 2>&1 || echo NOT_FOUND
yc --json version 2>/dev/null || true
yc update --check
yc check
```

如果本机没有 `yc`，skill 里有 Mac、Linux、Windows 的安装命令。安装后必须跑：

```bash
yc status --json
yc --json version
yc check
```

通过标准：

- `yc status --json` 返回 `ok=true`
- `yc --json version` 等于 skill 的 `required_cli_version`
- `yc check` 返回 `status=ready`

## 4. 核心工作模型

YC 的模型是：

```text
本地 IDE 写代码
        ↓
yc CLI 推送/触发
        ↓
YC 服务器拉代码、构建、运行、查日志、查配置、查数据
        ↓
CNB / TKE / Nacos / Kong / ClickHouse / MySQL 等平台能力
```

关键点：

- 本地不需要装 JDK/Maven。
- 后端编译运行在 YC 服务器。
- 前端发布走 CNB K8s 构建和 TKE `saas-sit`。
- 数据取证、日志、trace、Nacos、K8s、Kong 都通过 `yc` 命令进入。
- 不推荐 AI 自己 SSH 上服务器乱翻，也不推荐手写 SQL 直连，除非 YC 明确不可用且已重试。

## 5. YC 能力分两层

### 5.1 guide：流程导航和规范

guide 用来告诉 AI “这个任务应该怎么做”。

常用 guide：

| 场景 | 命令 |
|---|---|
| 查看全部 guide | `yc guide` |
| 后端开发规范 | `yc guide-backend` |
| 前端开发/发布规范 | `yc guide frontend` |
| 新建服务 | `yc guide newservice` |
| 改造已有服务 | `yc guide existing` |
| CNB 发版 | `yc guide release` |
| TKE/K8s | `yc guide deploy-tke` |
| Nacos | `yc guide nacos` |
| Kong | `yc guide kong` |
| RCA | `yc guide rca` |
| 数据取证 | `yc guide data` |

### 5.2 原子命令：真正执行动作

原子命令只做一类明确动作，方便多轮组合和验收。

常用命令：

| 场景 | 命令 |
|---|---|
| 平台检查 | `yc check` |
| 代码/架构问答 | `yc code-ask "<问题>"` |
| 接口链路/根因分析 | `yc code-trace "<问题>"` |
| 搜中心能力 | `yc code-search "<关键词>"` |
| 查 Wiki | `yc wiki search "<关键词>"` |
| 新服务名查重 | `yc code-check-name <服务名>` |
| 生成后端骨架 | `yc code-scaffold <服务名>` |
| 后端编译运行 | `yc code-run <服务名> --dir <本地代码> confirmed=true` |
| 后端日志 | `yc code-logs <服务名>` |
| 拉后端代码 | `yc code-pull <repo>` |
| 前端技术栈识别 | `yc frontend-stack <repo>` |
| 前端源码快照拉本地 | `yc frontend-pull <repo> --dir <dir> overwrite=true` |
| 拉前端模板 | `yc frontend-pull saas-app-template --dir ./yc-projects/saas-app-template overwrite=true` |
| 前端构建门禁 | `yc frontend-build <repo> confirmed=true` |
| 前端正式发版 | `yc frontend-deploy <repo> --dir <本地代码> confirmed=true` |
| 前端静态预览 | `yc frontend-publish <repo> --dir <本地代码> confirmed=true` |
| 前端地址/回滚 | `yc frontend-url <repo>` / `yc frontend-rollback <repo> confirmed=true` |
| ClickHouse 日志/trace | `yc data-ck "<问题>"` |
| MySQL/OceanBase 取证 | `yc data-mysql "<问题>"` |
| 沙箱 SQL 写入 | `yc db execute sql=<SQL> database=yc_sandbox confirmed=true` |
| Nacos | `yc ops-nacos ...` |
| K8s/TKE | `yc ops-k8s ...` |
| Kong | `yc ops-kong ...` |

## 6. 后端开发怎么讲

后端标准流程：

```bash
yc guide newservice
yc check
yc code-check-name recruit
yc code-search "招聘相关公共能力"
yc code-scaffold recruit

# 本地 IDE 写业务代码后
yc code-run recruit --dir ./yc-projects/saas-recruit-backend confirmed=true
yc code-logs recruit
```

`yc code-run` 内部会做：

1. 本地代码推送 CNB 安全分支。
2. 服务器从 CNB 拉最新代码。
3. 服务器 Maven 打包，不用本地 Maven。
4. 服务器按 SIT 配置启动 jar。
5. 连接 Nacos、MySQL、Redis 等云内网中间件。
6. 同名服务只保留一份运行实例。

后端保护规则：

- 数据库默认只允许 `yc_sandbox` / `yc_sandbox_*`。
- 不允许误碰 uat/prod。
- Nacos、K8s、Kong 写操作都需要确认。
- 已知编译坑会在推送前预检拦截。

## 7. 前端开发怎么讲

当前前端标准是基于 `saas-app-template`。

模板 CNB：

```text
https://cnb.jinbizhihui.com/jinbizhihui/saas-platform-group/saas-app-template
```

注意：开发机不直接 clone 这个 CNB 仓库。标准做法是让 YC 服务器先拉，再用 `yc frontend-pull` 下载源码快照到本地。

前端模板基线：

- Vue 3
- TypeScript
- Vite
- qiankun
- Vue Router
- Pinia
- `yc-pro-components`
- pnpm
- Node `^20.19.0 || >=22.13.0`

模板关键结构：

```text
src/utils/http.ts
src/router/modules/
src/router/layout.ts
src/layout/qiankun-layout.vue
src/style/
.agents/workflows/component-splitting.md
```

前端标准流程：

```bash
yc guide frontend
yc frontend-stack saas-recruit-frontend
yc frontend-pull saas-app-template --dir ./yc-projects/saas-app-template overwrite=true
yc frontend-pull saas-recruit-frontend --dir ./yc-projects/saas-recruit-frontend overwrite=true

# 如果当前只有 src/，先按 saas-app-template 补齐完整独立子应用结构和独立仓库，再发版
yc frontend-build saas-recruit-frontend confirmed=true
yc frontend-deploy saas-recruit-frontend --dir ./yc-projects/saas-recruit-frontend confirmed=true
```

重要变化：

- `yc frontend-run` 已废弃，不再作为标准前端联调入口。
- 纯 `src/` 业务模块不能直接发版，也不再走业务模块集成模式；必须先基于 `saas-app-template` 补成完整独立子应用。
- `frontend-deploy` 是正式发版入口：本地自动 commit/push CNB `test`，再触发 CNB 前端 K8s 构建，最后部署 TKE `saas-sit`。
- `frontend-publish` 只做 YC 服务器静态预览，不是公司标准 TKE 发版。

## 8. RCA 和数据取证怎么讲

遇到 trace、日志、接口响应、线上异常时，先走数据证据，再看代码。

标准流程：

```bash
yc guide rca
yc data-ck "查询 traceId=<trace_id> 的请求路径、请求体、响应体、服务名、pod/ip"
yc code-trace "结合 traceId=<trace_id> 和接口路径分析根因"
yc ops-k8s status <service>
yc ops-k8s logs <service>
```

讲解重点：

- `yc data-ck` 查 ClickHouse / trace / 日志。
- `yc code-trace` 用代码知识和调用链分析。
- `yc ops-k8s` 查运行态。
- 结论要区分“已证实”和“更可能原因”。
- 如果 CK preview 被截断，不要直接 SSH，先改问题让 `yc data-ck` 只解析必要字段。

## 9. Wiki / 代码分析第一准则

这是 YC Skill 里最重要的约束：

```text
Wiki、RepoWiki、代码分析、代码生成、代码检索、RCA 代码证据、架构分析、接口分析、数据库/表/字段分析等任务，默认禁止省略模式。
```

也就是说，除非用户明确说：

```text
quick / 省略 / 抽样 / 概要 / 只验证链路 / 跳过部分内容
```

否则 AI 不能只取前 N 个文件，不能只抽样，不能只生成概述后说“全量完成”。

如果确实因为成本、时间、上下文、模型调用量需要降级，必须先说明：

- 降级范围是什么
- 会遗漏什么
- 风险是什么
- 得到用户确认后才能执行

## 10. 写操作安全边界

YC 默认锁定 SIT 和沙箱：

| 类型 | 默认边界 |
|---|---|
| Nacos | `saas-sit` 命名空间 |
| K8s/TKE | `saas-sit` namespace |
| 后端分支 | `saas-docker-sit` |
| 前端分支 | 普通前端 `test`，`saas-app-template` / `yc-components` 为 `main` |
| 数据库 | `yc_sandbox` / `yc_sandbox_*` |
| Kong | SIT 网关 |

写操作必须尊重 `needs_confirm`：

```text
先预检 → 说明影响范围 → 用户确认 → 加 confirmed=true 执行
```

不允许把 token、密码、私钥、数据库连接串写进回复。

## 11. 给别人讲时的推荐话术

可以这样讲：

```text
YC Skill 是公司 SaaS 开发和排查的 AI 操作协议。别人只需要拿到一个 yc-skill.md，
AI 会先按里面的版本号自动检查和更新 yc CLI，然后所有后端编译、前端发布、Nacos、K8s、
Kong、日志、trace、数据库取证都通过 yc 命令走统一入口。

本地只负责写代码，不需要本地装 JDK/Maven，也不需要开发机直连云内网中间件。
后端用 yc code-run 在服务器编译运行，前端用 yc frontend-deploy 走 CNB K8s 构建和 TKE，
RCA 用 yc data-ck + yc code-trace 查证据。

所有写操作默认锁 SIT 和沙箱，必须 confirmed=true 才会执行。
Wiki 和代码分析默认禁止抽样，除非用户明确要求 quick 或省略。
```

## 12. 一页速查

```bash
# 自举
curl -fsSL http://43.138.243.206:7420/download/yc-skill.md -o yc-skill.md
yc update --check
yc check

# 后端
yc guide newservice
yc code-check-name <服务名>
yc code-scaffold <服务名>
yc code-run <服务名> --dir <本地代码> confirmed=true
yc code-logs <服务名>

# 前端
yc guide frontend
yc frontend-pull saas-app-template --dir ./yc-projects/saas-app-template overwrite=true
yc frontend-pull <repo> --dir ./yc-projects/<repo> overwrite=true
yc frontend-build <repo> confirmed=true
yc frontend-deploy <repo> --dir ./yc-projects/<repo> confirmed=true

# RCA / 数据
yc guide rca
yc data-ck "查询 traceId=<trace_id> 的请求响应体、服务名、pod/ip"
yc code-trace "结合 traceId=<trace_id> 分析根因"

# 运维
yc ops-nacos ...
yc ops-k8s ...
yc ops-kong ...
```
