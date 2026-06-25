---
name: yc
version: 2026-06-09.0245-frontend-independent-subapp
required_cli_version: 2026-06-09.0245-frontend-independent-subapp
skill_url: http://43.138.243.206:7420/download/yc-skill.md
cli_version_url: http://43.138.243.206:7420/v1/version
cli_download_base: http://43.138.243.206:7420/download
server: http://43.138.243.206:7420
---

# YC Skill

这是 YC 的唯一入口文件。把本文件分享给任何编程工具后，只需要让工具读取这个 `yc-skill.md`，不需要额外文件、压缩包或目录结构。

使用方式：

```text
读取这个 yc-skill.md，并严格按里面的协议使用 YC。
```

## 超级准则

### 第一准则：Wiki / 代码相关任务禁止省略模式

对于 Wiki、RepoWiki、代码分析、代码生成、代码检索、RCA 代码证据、架构分析、接口分析、数据库/表/字段分析等任何代码相关任务，除非用户明确说“使用 quick / 省略 / 抽样 / 概要 / 只验证链路 / 跳过部分内容”，否则禁止使用任何省略模式。

默认必须完整生成、完整读取、完整索引、完整验证，不得只生成概述、不得只取前 N 个文件/章节/仓库、不得只做抽样后宣称“全量完成”。如果因为时间、成本、上下文、模型调用量或系统限制需要降级，必须先明确说明降级范围、会遗漏什么、风险是什么，并得到用户确认后才能执行。

## 0. 自举协议

当用户要求使用 YC、更新 YC、更新 skill、升级 CLI，或遇到 `yc` 缺失/命令不存在/版本不一致时，必须先执行本节。

### 0.1 读取本文件版本

从当前正在读取的 `yc-skill.md` frontmatter 读取：

- `version`
- `required_cli_version`
- `skill_url`
- `cli_version_url`
- `cli_download_base`
- `server`

当前版本：

```text
skill version: 由 frontmatter version 决定
required cli: 由 frontmatter required_cli_version 决定
```

### 0.2 检查中央 skill 是否更新

下载中央 skill 到临时文件，并比较 frontmatter 的 `version`。

Mac / Linux / Git Bash：

```bash
tmp_skill="$(mktemp)"
curl -fsSL "http://43.138.243.206:7420/download/yc-skill.md" -o "$tmp_skill"
sed -n '1,20p' "$tmp_skill"
```

如果中央 `version` 与当前文件不同：用中央文件覆盖当前正在读取的 `yc-skill.md`，然后重新读取新文件再继续。

注意：

- 覆盖的是“当前工具正在读取的这个 yc-skill.md 文件路径”。
- 如果工具只支持粘贴文本、没有文件路径，则提示用户用下载到的新 `yc-skill.md` 替换旧文本。
- 不要把 token 写入 skill 文件。

### 0.3 检查/安装/更新 CLI

先检查：

```bash
command -v yc >/dev/null 2>&1 || echo NOT_FOUND
yc --json version 2>/dev/null || true
```

如果 `yc` 不存在，按平台安装。

Mac / Linux / Git Bash：

```bash
_OS=$(uname -s | tr '[:upper:]' '[:lower:]')
_ARCH=$(uname -m)
case "${_OS}-${_ARCH}" in
  darwin-arm64)   _FILE="yc-darwin-arm64";  _DEST="$HOME/.local/bin/yc" ;;
  darwin-x86_64)  _FILE="yc-darwin-amd64";  _DEST="$HOME/.local/bin/yc" ;;
  linux-x86_64|linux-amd64) _FILE="yc-linux-amd64"; _DEST="$HOME/.local/bin/yc" ;;
  mingw*|msys*|cygwin*) _FILE="yc-windows-amd64.exe"; _DEST="$HOME/bin/yc.exe" ;;
  *) _FILE="yc-linux-amd64"; _DEST="$HOME/.local/bin/yc" ;;
esac
mkdir -p "$(dirname "$_DEST")" "$HOME/.yc"
curl -fsSL "http://43.138.243.206:7420/download/$_FILE" -o "$_DEST"
chmod +x "$_DEST" 2>/dev/null || true
"$_DEST" config set server http://43.138.243.206:7420
if [ -n "${YC_TOKEN:-}" ]; then "$_DEST" config set token "$YC_TOKEN"; fi
"$_DEST" --json version
```

Windows PowerShell：

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\bin" | Out-Null
Invoke-WebRequest -Uri "http://43.138.243.206:7420/download/yc-windows-amd64.exe" -OutFile "$env:USERPROFILE\bin\yc.exe"
$env:Path = "$env:USERPROFILE\bin;$env:Path"
& "$env:USERPROFILE\bin\yc.exe" config set server http://43.138.243.206:7420
if ($env:YC_TOKEN) { & "$env:USERPROFILE\bin\yc.exe" config set token $env:YC_TOKEN }
& "$env:USERPROFILE\bin\yc.exe" --json version
```

如果 `yc` 存在但版本与 `required_cli_version` 不一致：

```bash
yc update
```

如果旧 CLI 不支持 `update`，按上面的平台安装命令重新下载覆盖。

只检查不更新：

```bash
yc update --check
```

最后必须确认：

```bash
yc status --json
yc --json version
```

通过标准：

- `yc status --json` 返回 `ok=true`
- `yc --json version` 返回的 `version` 等于本文件 `required_cli_version`

### 0.4 检查平台就绪 —— 自举必做，不可跳过

**CLI 装好/更新后立刻执行。** 编译运行都在 yc 服务器，**本地不需要 JDK/Maven**。
`yc check` 只验证 yc 平台连通和配置就绪。

```bash
yc check
```

通过标准：返回 `status: ready`、`server_reachable: true`，且服务器版本可读。

> 重要：编译/运行/联调全在 yc 服务器（它在云内网，能连 Nacos/MySQL/Redis 等中间件）。
> 开发机只负责本地写代码 + 用 yc 命令驱动，**不要在本地装 JDK/Maven、不要本地编译**。

自举完整顺序（缺一不可）：
1. 0.2 检查/更新中央 skill
2. 0.3 检查/安装/更新 CLI（更新后必须接 0.4 自检，不能停在"CLI 更新完成"）
3. **0.4 `yc check` 检查平台就绪** ← 更新 yc 后也要做，确认平台连通
4. 通过标准都满足后，才进入正常使用

## 1. 核心原则

凡是涉及公司 SaaS 后端、YC 平台、Nacos、TKE/K8s、Kong、CNB、PRD、RCA、ClickHouse/日志/SQL/traceId、接口响应体、发版部署的问题，必须先使用 `yc` CLI。

不要用手工 `find` / `grep` / SSH / 自己拼 SQL 替代 YC，除非 `yc` 明确不可用，并且已经按第 0 节完成更新/安装重试。

## 2. 两层能力体系

YC 只有两层：

1. `yc guide*`：流程导航和静态规范，告诉 AI 应该如何组合动作。
2. 原子能力命令：只做一类明确动作，便于多轮编排和验收。

旧命令已废弃（调用直接报错），一律使用本节的新命令树。

### 2.1 guide 导航

| 用户意图 | 先读 guide |
|---|---|
| 后端开发规范、项目结构、技术栈 | `yc guide-backend` |
| 前端协作、接口联调 | `yc guide frontend` |
| 创建新服务 | `yc guide newservice` |
| 改造已有服务 | `yc guide existing` |
| CNB 发版、推送、流水线 | `yc guide release` |
| TKE/K8s 部署 | `yc guide deploy-tke` |
| Nacos 配置 | `yc guide nacos` |
| Kong 网关 | `yc guide kong` |
| 线上异常 RCA | `yc guide rca` |
| trace/log/SQL 数据取证 | `yc guide data` |
| 架构分析 | `yc guide arch` |
| 查中心能力 | `yc guide capability` |
| 写操作安全边界 | `yc guide safety` |

查看全部 guide：

```bash
yc guide
```

### 2.2 原子能力命令

| 用户意图 | 必须优先使用 |
|---|---|
| 平台就绪检查（不查本地 JDK/Maven） | `yc check` |
| 创建服务、搭框架、开发规范、架构问答 | `yc code-ask "<问题>"` |
| 接口逻辑、调用链、线上异常根因 | `yc code-trace "<问题>"` |
| 查现成能力、工具类、公共组件 | `yc code-search "<关键词>"` |
| 查中文 RepoWiki / 代码知识库 | `yc wiki search "<关键词>"` 或 `yc wiki <服务>` |
| 生成/刷新中文 RepoWiki | `yc wiki-build <服务|--all> --quick` |
| 新建服务前查服务名是否重复 | `yc code-check-name <服务名>` |
| 脚手架生成 | `yc code-scaffold <服务名>` |
| **在 yc 服务器编译运行**（本地 push CNB → 服务器拉码+打 jar+连中间件+注册 Nacos） | `yc code-run <服务名> --dir <本地代码> confirmed=true` |
| 看服务器上跑的服务日志 | `yc code-logs <服务名>` |
| 查服务器上服务运行状态 | `yc code-status <服务名>` |
| 停止服务器上的服务 | `yc code-stop <服务名>` |
| 把代码拉到开发机查看 | `yc code-pull <repo>` |
| 前端技术栈/包管理器/脚本识别 | `yc frontend-stack <repo>` |
| 前端构建门禁 | `yc frontend-build <repo> confirmed=true` |
| **前端正式发版**（本地自动 commit/push CNB test → CNB K8s 构建 → TKE saas-sit） | `yc frontend-deploy <repo> --dir <本地代码> confirmed=true` |
| 前端静态预览发布/地址/回滚 | `yc frontend-publish <repo> --dir <本地代码> confirmed=true` / `yc frontend-url <repo>` / `yc frontend-rollback <repo> confirmed=true` |
| 从 YC 服务器复制前端源码快照到本地（不需要本机 CNB token） | `yc frontend-pull <repo> --dir <dir> overwrite=true` |
| 拉取 SaaS 前端模板基线 | `yc frontend-pull saas-app-template --dir ./yc-projects/saas-app-template overwrite=true` |
| 前端仓库拉取 | `yc frontend-clone <repo> --dir <dir>` |
| CNB 克隆/下载仓库 | `yc cnb-clone <repo> --dir <dir>` |
| CNB 推送/触发发版 | `yc cnb-push <repo> --dir <dir> --dry-run deploy=false` |
| CNB 仓库/流水线列表 | `yc cnb-list <repo>` |
| CNB 状态查询 | `yc cnb-status <repo>` |
| traceId、日志、ClickHouse、接口请求/响应体 | `yc data-ck "<问题>"` |
| MySQL/OceanBase/业务数据取证 | `yc data-mysql "<问题>"` |
| 自定义 DDL/DML（仅沙箱） | `yc db execute sql=<SQL> database=yc_sandbox confirmed=true` |
| PRD、需求、产品口径 | `yc prd "<问题>"` |
| Nacos 配置读写 | `yc ops-nacos ...` |
| TKE/K8s Pod、日志、事件、部署、重启 | `yc ops-k8s ...` |
| Kong 网关、路由、插件、租户鉴权 | `yc ops-kong ...` |
| 凭据/发版配置 | `yc ops-cred ...` |
| 运行时调试/服务状态 | `yc ops-debug ...` |
| 更新 YC / 更新 skill / 升级 CLI / CLI 缺命令 | 先执行第 0 节 |

> 旧命令（`yc dev` / `yc rca` / `yc cap` / `yc spec` / `yc k8s` / `yc kong` / `yc db` / `yc data`）已废弃，
> 调用会直接报错并提示新命令。一律使用上表的新命令树。

### 2.3 多轮组合规则

遇到复杂任务时，先读一个或多个 guide，再按原子能力逐步执行。例如：

```bash
yc guide newservice
yc check
yc code-check-name demo
yc code-scaffold demo
# 在 IDE 写业务后：
yc code-run demo --dir ./yc-projects/saas-demo confirmed=true
yc code-logs demo
```

前端示例：

```bash
yc guide frontend
yc frontend-stack saas-recruit-frontend
yc frontend-pull saas-app-template --dir ./yc-projects/saas-app-template overwrite=true
yc frontend-pull saas-recruit-frontend --dir ./yc-projects/saas-recruit-frontend overwrite=true
yc frontend-clone saas-recruit-frontend --dir ./yc-projects/saas-recruit-frontend
# 在 IDE 写页面/接口联调代码后：
yc frontend-build saas-recruit-frontend confirmed=true
yc frontend-deploy saas-recruit-frontend --dir ./yc-projects/saas-recruit-frontend confirmed=true
yc frontend-publish saas-recruit-frontend --dir ./yc-projects/saas-recruit-frontend confirmed=true  # 仅静态预览
yc frontend-url saas-recruit-frontend
```

RCA 示例：

```bash
yc guide rca
yc data-ck "查询 traceId=<trace_id> 的请求响应体、服务名、pod/ip"
yc code-trace "结合 traceId=<trace_id> 和接口路径分析根因"
yc ops-k8s status <service>
```

## 3. 数据取证协议

遇到这些关键词必须先走 `yc data-ck` 或 `yc data-mysql`：

```text
traceId, trace, CK, ClickHouse, otel, span, log, 日志, 请求体, 响应体,
服务版本, pod, ip, MySQL, OceanBase, SQL, 表数据
```

常用命令：

```bash
yc data-ck "查询 traceId=<trace_id> 的调用日志、请求路径、响应体、服务名、pod/ip"
yc data-ck "只解析 traceId=<trace_id> 中某接口 RES 响应日志里的指定字段 key/value"
yc data-mysql "查询 yc_sandbox 中某项目表数据"
yc db execute sql='CREATE TABLE IF NOT EXISTS recruit_demo(id BIGINT PRIMARY KEY)' database=yc_sandbox confirmed=true
```

如果返回结构化 evidence，例如 `catalog_fields`，直接使用结构化字段。不要因为 preview 截断就改 SSH；应该把问题改成“只解析/只输出字段”再问 `yc data-ck`。

## 4. 开发与运行流程（编译运行在 yc 服务器）

### 核心模型
- **代码在本地**（IDE 写，体验好，不用一直连服务器）。
- **编译/运行/联调在 yc 服务器**（它在云内网，能连 Nacos/MySQL/Redis；开发机连不到中间件，本地跑不起来）。
- **CNB 做冲突仲裁**：`yc code-run` 触发时本地 `git push` CNB `saas-docker-sit`，冲突由 git/CNB 拦截；服务器从 CNB 拉"已合并的最新代码"打 jar 运行。
- **快速联调 vs 正式发版共用同一 CNB 分支**：区别只是 jar（联调，快）vs 镜像（`yc cnb-push` 发版到 TKE）。

### 后端已知失败防线

`yc code-run` / `yc cnb-push` 会在推送前扫描并阻断以下已知编译坑：

- `@OpaBeforeOperation` import 必须是 `com.yc.saas.annotations.opa.OpaBeforeOperation`。
- `BusinessException` 必须使用 `new BusinessException(code, message)`，不能单参数。
- `PageResult<T>` 必须无参构造 + setter + `build()`，不能 `new PageResult<>(list,total,page,size)`。
- jOOQ 动态条件必须显式 `org.jooq.Condition cond = DSL.trueCondition()`，不能用 `var cond = DSL.trueCondition()` 后继续 `.and()`。

`yc code-run` 会在服务器运行前修正 Nacos：

- datasource 强制为 `yc_sandbox` / `yc_sandbox_*`，不使用 `saas_tenant_*`。
- SIT 新服务自动排除 `org.apache.seata.spring.boot.autoconfigure.SeataAutoConfiguration`，避免没有 Seata TC 时启动失败。
- 沙盒基础表如 `undo_log` 由服务器幂等创建。

### 新建服务
```bash
yc guide newservice
yc check                                  # 平台就绪（不查本地 JDK/Maven）
yc code-check-name <服务名>               # 先查重名（扫服务器 33 个仓库）
yc code-search "<要复用的能力>"           # 查现成中心能力
yc wiki search "OPA权限"                  # 查中文 RepoWiki
yc code-ask "创建后端服务的框架规范、技术栈"
yc code-scaffold <服务名>                 # 生成标准骨架
# 在 IDE 写业务，git commit
yc code-run <服务名> --dir <本地代码> confirmed=true   # push CNB → 服务器编译运行
yc code-logs <服务名>                     # 看运行日志
```

### 已有服务改造
```bash
yc guide existing
yc code-pull saas-sepc --dir ./yc-projects/saas-sepc   # 拉代码到开发机
# 在 IDE 改业务，git commit
yc code-run saas-sepc --dir ./yc-projects/saas-sepc confirmed=true
yc code-logs saas-sepc
```

### 前端改造/发布

前端开发必须先遵守 `yc guide frontend`，该 guide 已按 `saas系统开发规范.md` 固化公司 SaaS 前端规范。除非用户明确要求探索非 SaaS 前端，否则默认按以下基线开发：

- 技术框架：Vue 3 + TypeScript + Vite + qiankun + Vue Router + Pinia。
- 模板基线：`saas-app-template`。适用范围是所有基于该模板创建的前端独立子应用，与具体业务模块无关。CNB 地址是 `https://cnb.jinbizhihui.com/jinbizhihui/saas-platform-group/saas-app-template`；开发机不直接 clone，必须先用 `yc frontend-pull saas-app-template --dir ./yc-projects/saas-app-template overwrite=true` 从 YC 服务器拉取模板快照再对照。
- 模板默认分支是 `main`，普通业务前端发版仍默认走 `test` / SIT 安全分支。模板实勘基线包含 `package.json`、`pnpm-lock.yaml`、`vite.config.ts`、`src/utils/http.ts`、`src/router/modules/`、`src/router/layout.ts`、`src/layout/qiankun-layout.vue`、`.agents/workflows/component-splitting.md`。
- 模板脚本包含 `dev` / `dev:test` / `dev:uat` / `build` / `build:staging` / `build:uat` / `build:prod` / `typecheck` / `lint`；Node 要求 `^20.19.0 || >=22.13.0`，pnpm 要求 `>=9`。
- 组件基线：`yc-pro-components` 优先，`element-plus` 只作底层兜底。
- 页面组件：列表用 `RePlusPage`，表格用 `PlusTable`，弹窗/抽屉用 `PlusDialogForm` / `ReDialog` / `PlusDrawerForm`，下拉用 `ReSelectV2`，确认类用 `ReStatusDialog`。
- 禁止顶层直接写 `<el-table>` / `<el-form>` / `<el-dialog>` / `<el-drawer>` / `<el-button>`，禁止无复用价值地再封一层 `MyTable` / `MyDialog`。
- `views/<module>/<page>/index.vue` 只做组合；`<script setup>` 超 300 行必须抽 composable；列表、columns、dialog、actions 分别抽到 `composables/useXxx*.ts`。
- API 必须放在 `src/api/<module>/index.ts`，类型放在 `src/api/<module>/types.ts`；页面禁止直接 `http.post`，禁止 `any` / 裸数字 / 裸字符串状态判断。
- 权限按路由级、按钮级、接口级三层处理；业务按钮用 `v-fn-perm`，权限码格式 `fn_<module><Action>`。不再保留 `saas-basic-platform` 的特殊豁免结论。
- 微前端子应用路由必须使用统一公共前缀，前缀来自 Vite env/常量，并与平台宿主应用 qiankun `activeRule` 一致。

```bash
yc guide frontend
yc frontend-stack <repo>                         # 识别 Vue/Vite、包管理器、脚本、分支、CNB 发布入口
yc frontend-pull saas-app-template --dir ./yc-projects/saas-app-template overwrite=true
yc frontend-pull <repo> --dir ./yc-projects/<repo> overwrite=true
yc frontend-clone <repo> --dir ./yc-projects/<repo>
# 在 IDE 改前端代码，yc 会自动 git add/commit/push 到 CNB test
yc frontend-build <repo> confirmed=true
yc frontend-deploy <repo> --dir ./yc-projects/<repo> confirmed=true
yc frontend-publish <repo> --dir ./yc-projects/<repo> confirmed=true   # 仅静态预览
yc frontend-url <repo>
yc frontend-rollback <repo> confirmed=true
```

### frontend-deploy 内部
1. 本地传 `--dir` 时会先识别目录类型；如果只是纯 `src/` 业务模块、没有 `package.json` / `vite.config.ts`，必须先基于 `saas-app-template` 补成完整独立子应用，不能直接 `frontend-deploy`。
2. 本地传 `--dir` 且 `confirmed=true` 时，先执行前端 build 预检（本地已有 `node_modules` 时默认执行；可传 `frontend_install=true` 允许安装依赖），再 `git add -A`，有改动则自动 commit，最后 push 到 CNB `test` 分支（`yc-components`、`saas-app-template` 默认 `main`）。
3. `frontend-pull` 可从 YC 服务器现有 `/data/frontend-sync/repos/<repo>` 复制源码快照到本地，不需要本机 CNB token；快照不包含 `.git` / `node_modules` / 构建产物，最终推回 CNB 仍需 token。
4. 所有新前端都按独立子应用建仓、构建和发布，不再使用业务模块集成模式。
5. `frontend-deploy` 是默认正式发版链路：本地自动 commit/push CNB test → 服务器触发 CNB `web_trigger_test_k8s_build` → CNB 构建镜像并部署 TKE `saas-sit`。
   默认参数：`namespace=saas-sit`、`mode=stable`、`tag=v1.0.0-sit`；前端 TKE 配置来自 `/data/YC/capabilities/ops/saas-frontend-deploy/configs/<image_name>/saas-sit.properties`，模板来自同目录 `templates/`。
10. `frontend-publish` 仅用于 YC 服务器静态预览：服务器 pull → install → build → 发布到 `/data/YC/web/frontend/<repo>/`，稳定地址为 `http://43.138.243.206:7420/frontend/<repo>/`。
   发布时默认注入 `VITE_PUBLIC_PATH=/frontend/<repo>/`，特殊仓库可显式传 `public_path=/xxx/`。
11. `frontend-url` 查看当前静态预览版本；`frontend-rollback` 回滚上一版或指定 `version=<版本>`。

### code-run 内部
1. 本地 `git push origin saas-docker-sit`（冲突→失败→先解决冲突，同普通 git）。
2. 服务器用全局 token 从 CNB pull 最新代码到 `/data/sit/repos/saas-<服务>-backend`。
3. `mvn package` 打 jar → `java -jar`（profile=sit，读 Nacos，连 yc_sandbox 沙盒 + redis/rocketmq/cos，注册 Nacos）。
4. 同名服务只跑一份（跑的是合并后的最新代码）。
5. 局限：当前 TKE→yc 服务器网络反向不通，服务能主动调别人，但暂不被 Feign/Kong 调到（后续打通网络后即可）。

### 正式发版（完整镜像化部署 TKE）
```bash
yc cnb-push saas-sepc --dir ./yc-projects/saas-sepc --dry-run deploy=false     # 后端预演
yc cnb-push saas-sepc --dir ./yc-projects/saas-sepc confirmed=true             # 后端真发版
yc frontend-deploy saas-recruit-frontend --dir ./yc-projects/saas-recruit-frontend confirmed=true
```

## 5. 写操作确认规则

凡是数据库写入、Nacos set、K8s deploy/restart/scale、Kong 修改、CNB push/deploy、`yc cnb-push` 写步骤，都必须尊重 `needs_confirm`。

规则：

1. 先执行只读预检。
2. 如果返回 `needs_confirm`，把影响范围、目标环境、服务名、分支、配置名、diff 或动作列表讲清楚。
3. 没有用户明确确认，不加 `confirmed=true`。
4. 环境边界默认锁定 SIT / `saas-sit` / `saas-docker-sit` / `yc_sandbox%`；专用测试期间所有建表、改表、写入都只能进 `yc_sandbox` 或 `yc_sandbox_*`，不得触碰 `saas_*` 业务库。
5. `yc data-mysql` 只做 MySQL/OceanBase 数据取证，不执行自定义 DDL，不读取本地 `init.sql`。自定义建表用 `yc db execute sql=<SQL> database=yc_sandbox confirmed=true`，或服务内 `SchemaInitializer` + `CREATE TABLE IF NOT EXISTS`。

## 6. 凭据规则

- 不在回复里输出 token、密码、私钥、连接串。
- `YC_TOKEN` 可通过环境变量提供，用于首次 `yc config set token`。
- CNB clone/push 的仓库 token 放在 `~/.yc/credentials.env`，权限必须是 `600`。

示例：

```bash
mkdir -p ~/.yc
chmod 700 ~/.yc
cat > ~/.yc/credentials.env <<'EOF'
CNB_SAAS_SEPC_TOKEN=<repo token>
CNB_SAAS_SEPC_REPO_TOKEN=<repo token>
EOF
chmod 600 ~/.yc/credentials.env
```

## 7. 输出要求

- 先给短结论，再给证据。
- 说明命令实际返回的服务名、路径、traceId、pod、namespace、branch、repo、dataId。
- Nacos diff 用 diff 代码块。
- 多服务状态用表格。
- 不输出 token、密码、私钥、连接串。

## 8. 快速自测

```bash
yc status --json
yc --json version
yc update --check
yc guide
yc guide-backend
yc check --dir .
yc code-search "权限"
yc wiki search "多租户"
yc code-ask "创建后端服务的框架规范、项目结构、技术栈"
```
