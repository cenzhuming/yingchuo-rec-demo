<template>
  <div class="app-page">
    <el-card class="app-card">
      <template #header>
        <div class="header">
          <div class="heading">
            <div class="eyebrow">系统配置</div>
            <div class="title">流程引擎配置</div>
            <div class="sub">状态机配置化 + 流程节点可增删，支持同租户多套流程并行（如正编/外包/资深岗走不同定薪流程）。</div>
          </div>
          <div class="actions">
            <el-button @click="handleReset">重置为默认配置</el-button>
          </div>
        </div>
      </template>

      <div class="summary-grid">
        <div class="summary-card">
          <div class="summary-label">流程定义</div>
          <div class="summary-value">{{ store.workflowDefs.length }}</div>
          <div class="summary-meta">含 {{ store.workflowDefs.filter((w) => w.isDefault).length }} 个默认流程</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">流程节点</div>
          <div class="summary-value">{{ store.workflowNodes.length }}</div>
          <div class="summary-meta">启用 {{ store.workflowNodes.filter((n) => n.isEnabled).length }} / 停用 {{ store.workflowNodes.filter((n) => !n.isEnabled).length }}</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">状态字典</div>
          <div class="summary-value">{{ store.stateDefs.length }}</div>
          <div class="summary-meta">覆盖 {{ store.entityTypes.length }} 个实体类型</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">流转规则</div>
          <div class="summary-value">{{ store.stateTransitions.length }}</div>
          <div class="summary-meta">含守卫分支规则</div>
        </div>
      </div>

      <el-tabs v-model="activeTab" class="config-tabs">
        <!-- ==================== 流程定义 ==================== -->
        <el-tab-pane label="流程定义" name="workflows">
          <div class="tab-toolbar">
            <el-select v-model="wfFilter.entityType" placeholder="全部实体" clearable style="width: 200px">
              <el-option v-for="et in store.entityTypes" :key="et.code" :label="et.name" :value="et.code" />
            </el-select>
            <el-button type="primary" @click="openWfCreate">新建流程定义</el-button>
          </div>
          <el-table :data="filteredWorkflowDefs" style="width: 100%">
            <el-table-column label="实体类型" width="140">
              <template #default="{ row }">{{ entityTypeName(row.entityType) }}</template>
            </el-table-column>
            <el-table-column label="变体编码" prop="variantCode" width="160" />
            <el-table-column label="变体名称" prop="variantName" min-width="160" />
            <el-table-column label="版本" prop="version" width="80" />
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'RUNNING' ? 'success' : 'info'">{{ row.status === 'RUNNING' ? '运行中' : '草稿' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="默认" width="80">
              <template #default="{ row }">
                <el-tag v-if="row.isDefault" type="primary">默认</el-tag>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="节点数" width="80">
              <template #default="{ row }">{{ store.allNodesByWorkflow(row.id).length }}</template>
            </el-table-column>
            <el-table-column label="说明" prop="description" min-width="200" show-overflow-tooltip />
            <el-table-column label="操作" width="280" fixed="right">
              <template #default="{ row }">
                <el-button size="small" @click="openNodeManager(row)">节点管理</el-button>
                <el-button size="small" @click="setDefaultWf(row.id)" :disabled="row.isDefault === 1">设默认</el-button>
                <el-button size="small" @click="publishWf(row.id)" :disabled="row.status === 'RUNNING'">发布</el-button>
                <el-button size="small" type="danger" @click="deleteWf(row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- ==================== 流程节点 ==================== -->
        <el-tab-pane label="流程节点" name="nodes">
          <div v-if="!selectedWorkflow" class="empty-hint">
            <el-empty description="请先在「流程定义」中点击「节点管理」选择一个流程" />
          </div>
          <template v-else>
            <div class="tab-toolbar">
              <div class="workflow-context">
                <el-tag type="primary">{{ entityTypeName(selectedWorkflow.entityType) }}</el-tag>
                <span class="wf-name">{{ selectedWorkflow.variantName }}（{{ selectedWorkflow.variantCode }}）</span>
              </div>
              <el-button type="primary" @click="openNodeCreate">新增节点</el-button>
            </div>
            <el-table :data="nodeList" style="width: 100%">
              <el-table-column label="排序" prop="sortOrder" width="80" />
              <el-table-column label="节点编码" prop="nodeCode" width="160" />
              <el-table-column label="节点名称" prop="nodeName" min-width="160" />
              <el-table-column label="阶段" width="120">
                <template #default="{ row }">{{ phaseName(row.phase) }}</template>
              </el-table-column>
              <el-table-column label="责任角色" prop="roleKey" width="140" />
              <el-table-column label="必经" width="70">
                <template #default="{ row }">
                  <el-tag :type="row.isRequired ? 'danger' : 'info'" size="small">{{ row.isRequired ? '必经' : '可跳' }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="启用" width="70">
                <template #default="{ row }">
                  <el-switch :model-value="row.isEnabled === 1" @change="toggleNode(row.id)" />
                </template>
              </el-table-column>
              <el-table-column label="动作编码" prop="actionCode" width="160" />
              <el-table-column label="SLA(时)" prop="slaHours" width="90" />
              <el-table-column label="操作" width="240" fixed="right">
                <template #default="{ row }">
                  <el-button size="small" @click="moveNode(row.id, 'up')">上移</el-button>
                  <el-button size="small" @click="moveNode(row.id, 'down')">下移</el-button>
                  <el-button size="small" @click="openNodeEdit(row)">编辑</el-button>
                  <el-button size="small" type="danger" @click="deleteNode(row.id)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </template>
        </el-tab-pane>

        <!-- ==================== 状态字典 ==================== -->
        <el-tab-pane label="状态字典" name="states">
          <div class="tab-toolbar">
            <el-select v-model="stateFilter.entityType" placeholder="全部实体" clearable style="width: 200px">
              <el-option v-for="et in store.entityTypes" :key="et.code" :label="et.name" :value="et.code" />
            </el-select>
            <el-button type="primary" @click="openStateCreate">新增状态</el-button>
          </div>
          <el-table :data="filteredStateDefs" style="width: 100%">
            <el-table-column label="实体类型" width="160">
              <template #default="{ row }">{{ entityTypeName(row.entityType) }}</template>
            </el-table-column>
            <el-table-column label="状态编码" prop="stateCode" width="200" />
            <el-table-column label="状态名称" prop="stateName" width="140" />
            <el-table-column label="阶段" width="120">
              <template #default="{ row }">{{ phaseName(row.phase) }}</template>
            </el-table-column>
            <el-table-column label="初始" width="70">
              <template #default="{ row }">
                <el-tag v-if="row.isInitial" type="success" size="small">初始</el-tag>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="终态" width="70">
              <template #default="{ row }">
                <el-tag v-if="row.isFinal" type="danger" size="small">终态</el-tag>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="UI样式" width="100">
              <template #default="{ row }">
                <el-tag :type="row.uiStyle" size="small">{{ row.uiStyle }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="排序" prop="sortOrder" width="80" />
            <el-table-column label="操作" width="220" fixed="right">
              <template #default="{ row }">
                <el-button size="small" @click="setInitial(row)" :disabled="row.isInitial === 1">设初始</el-button>
                <el-button size="small" @click="openStateEdit(row)">编辑</el-button>
                <el-button size="small" type="danger" @click="deleteState(row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- ==================== 流转规则 ==================== -->
        <el-tab-pane label="流转规则" name="transitions">
          <div class="tab-toolbar">
            <el-select v-model="trFilter.entityType" placeholder="全部实体" clearable style="width: 200px">
              <el-option v-for="et in store.entityTypes" :key="et.code" :label="et.name" :value="et.code" />
            </el-select>
            <el-button type="primary" @click="openTrCreate">新增规则</el-button>
          </div>
          <el-table :data="filteredTransitions" style="width: 100%">
            <el-table-column label="实体类型" width="160">
              <template #default="{ row }">{{ entityTypeName(row.entityType) }}</template>
            </el-table-column>
            <el-table-column label="源状态" width="160">
              <template #default="{ row }">{{ stateNameOf(row.entityType, row.fromState) }}</template>
            </el-table-column>
            <el-table-column label="→" width="40" align="center"><span>→</span></el-table-column>
            <el-table-column label="目标状态" width="160">
              <template #default="{ row }">{{ stateNameOf(row.entityType, row.toState) }}</template>
            </el-table-column>
            <el-table-column label="动作编码" prop="actionCode" width="180" />
            <el-table-column label="动作名称" prop="actionLabel" width="120" />
            <el-table-column label="守卫表达式" min-width="200" show-overflow-tooltip>
              <template #default="{ row }">
                <code v-if="row.guardExpr" class="guard-expr">{{ row.guardExpr }}</code>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="允许角色" min-width="160">
              <template #default="{ row }">
                <el-tag v-for="r in (row.allowedRoles || [])" :key="r" size="small" class="role-tag">{{ r }}</el-tag>
                <span v-if="!row.allowedRoles?.length">不限</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="160" fixed="right">
              <template #default="{ row }">
                <el-button size="small" @click="openTrEdit(row)">编辑</el-button>
                <el-button size="small" type="danger" @click="deleteTr(row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- ==================== 流程定义对话框 ==================== -->
    <el-dialog v-model="wfDialog.visible" :title="wfDialog.isEdit ? '编辑流程定义' : '新建流程定义'" width="560px">
      <el-form :model="wfDialog.form" label-width="100px">
        <el-form-item label="实体类型">
          <el-select v-model="wfDialog.form.entityType" :disabled="wfDialog.isEdit" style="width: 100%">
            <el-option v-for="et in store.entityTypes" :key="et.code" :label="et.name" :value="et.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="变体编码">
          <el-input v-model="wfDialog.form.variantCode" placeholder="如 DIRECT_HIRE / OUTSOURCE / SENIOR" />
        </el-form-item>
        <el-form-item label="变体名称">
          <el-input v-model="wfDialog.form.variantName" placeholder="如 正编应聘流程" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="wfDialog.form.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="wfDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveWf">保存</el-button>
      </template>
    </el-dialog>

    <!-- ==================== 节点对话框 ==================== -->
    <el-dialog v-model="nodeDialog.visible" :title="nodeDialog.isEdit ? '编辑节点' : '新增节点'" width="640px">
      <el-form :model="nodeDialog.form" label-width="100px">
        <el-form-item label="节点编码">
          <el-input v-model="nodeDialog.form.nodeCode" placeholder="如 RESUME_INTAKE / SCREENING" />
        </el-form-item>
        <el-form-item label="节点名称">
          <el-input v-model="nodeDialog.form.nodeName" placeholder="如 简历入库" />
        </el-form-item>
        <el-form-item label="所属阶段">
          <el-select v-model="nodeDialog.form.phase" style="width: 100%">
            <el-option v-for="p in store.phases" :key="p.code" :label="p.name" :value="p.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="责任角色">
          <el-select v-model="nodeDialog.form.roleKey" clearable style="width: 100%">
            <el-option v-for="r in store.roleKeys" :key="r" :label="r" :value="r" />
          </el-select>
        </el-form-item>
        <el-form-item label="动作编码">
          <el-input v-model="nodeDialog.form.actionCode" placeholder="如 SCREEN_PASS / ARRANGE_FIRST" />
        </el-form-item>
        <el-form-item label="动作按钮">
          <el-input v-model="nodeDialog.form.actionLabel" placeholder="如 初筛通过" />
        </el-form-item>
        <el-form-item label="跳转路径">
          <el-input v-model="nodeDialog.form.actionPath" placeholder="如 /applications/:id" />
        </el-form-item>
        <el-form-item label="SLA(小时)">
          <el-input-number v-model="nodeDialog.form.slaHours" :min="1" :max="720" />
        </el-form-item>
        <el-form-item label="是否必经">
          <el-switch v-model="nodeDialog.form.isRequired" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="排序值">
          <el-input-number v-model="nodeDialog.form.sortOrder" :min="0" :step="10" />
        </el-form-item>
        <el-form-item label="完成条件">
          <el-input v-model="nodeDialog.form.completionDesc" placeholder="如 一面反馈已提交" />
        </el-form-item>
        <el-form-item label="节点说明">
          <el-input v-model="nodeDialog.form.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="nodeDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveNode">保存</el-button>
      </template>
    </el-dialog>

    <!-- ==================== 状态对话框 ==================== -->
    <el-dialog v-model="stateDialog.visible" :title="stateDialog.isEdit ? '编辑状态' : '新增状态'" width="520px">
      <el-form :model="stateDialog.form" label-width="100px">
        <el-form-item label="实体类型">
          <el-select v-model="stateDialog.form.entityType" :disabled="stateDialog.isEdit" style="width: 100%">
            <el-option v-for="et in store.entityTypes" :key="et.code" :label="et.name" :value="et.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态编码">
          <el-input v-model="stateDialog.form.stateCode" placeholder="如 DRAFT / PENDING_APPROVAL（英文）" />
        </el-form-item>
        <el-form-item label="状态名称">
          <el-input v-model="stateDialog.form.stateName" placeholder="如 草稿 / 待审批（中文）" />
        </el-form-item>
        <el-form-item label="所属阶段">
          <el-select v-model="stateDialog.form.phase" clearable style="width: 100%">
            <el-option v-for="p in store.phases" :key="p.code" :label="p.name" :value="p.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否终态">
          <el-switch v-model="stateDialog.form.isFinal" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="UI样式">
          <el-select v-model="stateDialog.form.uiStyle" style="width: 100%">
            <el-option v-for="s in ['primary', 'success', 'warning', 'danger', 'info']" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="stateDialog.form.sortOrder" :min="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="stateDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveState">保存</el-button>
      </template>
    </el-dialog>

    <!-- ==================== 流转规则对话框 ==================== -->
    <el-dialog v-model="trDialog.visible" :title="trDialog.isEdit ? '编辑流转规则' : '新增流转规则'" width="640px">
      <el-form :model="trDialog.form" label-width="100px">
        <el-form-item label="实体类型">
          <el-select v-model="trDialog.form.entityType" :disabled="trDialog.isEdit" style="width: 100%" @change="onTrEntityChange">
            <el-option v-for="et in store.entityTypes" :key="et.code" :label="et.name" :value="et.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="源状态">
          <el-select v-model="trDialog.form.fromState" style="width: 100%">
            <el-option v-for="s in store.stateDefsByEntity(trDialog.form.entityType)" :key="s.stateCode" :label="`${s.stateName} (${s.stateCode})`" :value="s.stateCode" />
          </el-select>
        </el-form-item>
        <el-form-item label="目标状态">
          <el-select v-model="trDialog.form.toState" style="width: 100%">
            <el-option v-for="s in store.stateDefsByEntity(trDialog.form.entityType)" :key="s.stateCode" :label="`${s.stateName} (${s.stateCode})`" :value="s.stateCode" />
          </el-select>
        </el-form-item>
        <el-form-item label="动作编码">
          <el-input v-model="trDialog.form.actionCode" placeholder="如 SUBMIT_APPROVAL / APPROVE / REJECT" />
        </el-form-item>
        <el-form-item label="动作名称">
          <el-input v-model="trDialog.form.actionLabel" placeholder="如 提交审批" />
        </el-form-item>
        <el-form-item label="守卫表达式">
          <el-input v-model="trDialog.form.guardExpr" type="textarea" :rows="2" placeholder="SpEL/JS表达式，如 ctx.employmentType == 'OUTSOURCE'。留空表示无守卫" />
          <div class="form-tip">用于条件分支：如定薪流程中，外包走"同步供应商"、正编走"HR谈薪"，通过守卫区分</div>
        </el-form-item>
        <el-form-item label="允许角色">
          <el-select v-model="trDialog.form.allowedRoles" multiple style="width: 100%">
            <el-option v-for="r in store.roleKeys" :key="r" :label="r" :value="r" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-input-number v-model="trDialog.form.priority" :min="0" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="trDialog.form.remark" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="trDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveTr">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useWorkflowStore } from '../../stores/workflow'

const store = useWorkflowStore()

const activeTab = ref('workflows')
const selectedWorkflow = ref(null)

// ---- 筛选 ----
const wfFilter = reactive({ entityType: '' })
const stateFilter = reactive({ entityType: '' })
const trFilter = reactive({ entityType: '' })

const filteredWorkflowDefs = computed(() => {
  if (!wfFilter.entityType) return store.workflowDefs
  return store.workflowDefs.filter((w) => w.entityType === wfFilter.entityType)
})
const filteredStateDefs = computed(() => {
  if (!stateFilter.entityType) return store.stateDefs
  return store.stateDefs.filter((s) => s.entityType === stateFilter.entityType)
})
const filteredTransitions = computed(() => {
  if (!trFilter.entityType) return store.stateTransitions
  return store.stateTransitions.filter((t) => t.entityType === trFilter.entityType)
})
const nodeList = computed(() => {
  if (!selectedWorkflow.value) return []
  return store.allNodesByWorkflow(selectedWorkflow.value.id)
})

// ---- 工具方法 ----
const entityTypeName = (code) => store.entityTypes.find((e) => e.code === code)?.name || code
const phaseName = (code) => store.phases.find((p) => p.code === code)?.name || code || '-'
const stateNameOf = (entityType, stateCode) => {
  const def = store.stateDefByCode(entityType, stateCode)
  return def ? `${def.stateName}` : stateCode
}

// ==================== 流程定义 CRUD ====================
const wfDialog = reactive({
  visible: false,
  isEdit: false,
  editId: null,
  form: { entityType: '', variantCode: '', variantName: '', description: '' }
})

const openWfCreate = () => {
  wfDialog.isEdit = false
  wfDialog.editId = null
  wfDialog.form = { entityType: 'CANDIDATE', variantCode: '', variantName: '', description: '' }
  wfDialog.visible = true
}
const saveWf = () => {
  if (!wfDialog.form.entityType || !wfDialog.form.variantCode || !wfDialog.form.variantName) {
    ElMessage.warning('请填写实体类型、变体编码和变体名称')
    return
  }
  if (wfDialog.isEdit) {
    store.updateWorkflowDef(wfDialog.editId, { ...wfDialog.form })
  } else {
    store.createWorkflowDef({ ...wfDialog.form })
  }
  wfDialog.visible = false
  ElMessage.success(wfDialog.isEdit ? '已更新' : '已创建')
}
const setDefaultWf = (id) => {
  store.setDefaultWorkflowDef(id)
  ElMessage.success('已设为默认流程')
}
const publishWf = (id) => {
  store.publishWorkflowDef(id)
  ElMessage.success('流程已发布')
}
const deleteWf = (id) => {
  ElMessageBox.confirm('删除流程定义将同时删除其下所有节点，确认？', '提示', { type: 'warning' })
    .then(() => {
      store.deleteWorkflowDef(id)
      if (selectedWorkflow.value?.id === id) selectedWorkflow.value = null
      ElMessage.success('已删除')
    })
    .catch(() => {})
}

// ==================== 节点管理 ====================
const openNodeManager = (wf) => {
  selectedWorkflow.value = wf
  activeTab.value = 'nodes'
}

const nodeDialog = reactive({
  visible: false,
  isEdit: false,
  editId: null,
  form: {}
})

const openNodeCreate = () => {
  nodeDialog.isEdit = false
  nodeDialog.editId = null
  nodeDialog.form = {
    nodeCode: '', nodeName: '', phase: 'INTERVIEW', roleKey: 'HR',
    isRequired: 1, sortOrder: store._nextSortOrder(selectedWorkflow.value.id),
    actionCode: '', actionLabel: '', actionPath: '', slaHours: 24,
    completionDesc: '', description: ''
  }
  nodeDialog.visible = true
}
const openNodeEdit = (row) => {
  nodeDialog.isEdit = true
  nodeDialog.editId = row.id
  nodeDialog.form = { ...row }
  nodeDialog.visible = true
}
const saveNode = () => {
  if (!nodeDialog.form.nodeCode || !nodeDialog.form.nodeName) {
    ElMessage.warning('请填写节点编码和节点名称')
    return
  }
  if (nodeDialog.isEdit) {
    store.updateWorkflowNode(nodeDialog.editId, { ...nodeDialog.form })
  } else {
    store.createWorkflowNode(selectedWorkflow.value.id, { ...nodeDialog.form })
  }
  nodeDialog.visible = false
  ElMessage.success(nodeDialog.isEdit ? '已更新' : '已创建')
}
const toggleNode = (id) => { store.toggleNodeEnabled(id) }
const moveNode = (id, dir) => { store.moveNode(id, dir) }
const deleteNode = (id) => {
  ElMessageBox.confirm('确认删除该节点？', '提示', { type: 'warning' })
    .then(() => {
      store.deleteWorkflowNode(id)
      ElMessage.success('已删除')
    })
    .catch(() => {})
}

// ==================== 状态字典 CRUD ====================
const stateDialog = reactive({
  visible: false,
  isEdit: false,
  editId: null,
  form: {}
})

const openStateCreate = () => {
  stateDialog.isEdit = false
  stateDialog.editId = null
  stateDialog.form = {
    entityType: 'CANDIDATE', stateCode: '', stateName: '', phase: '',
    isFinal: 0, uiStyle: 'info', sortOrder: 99
  }
  stateDialog.visible = true
}
const openStateEdit = (row) => {
  stateDialog.isEdit = true
  stateDialog.editId = row.id
  stateDialog.form = { ...row }
  stateDialog.visible = true
}
const saveState = () => {
  if (!stateDialog.form.entityType || !stateDialog.form.stateCode || !stateDialog.form.stateName) {
    ElMessage.warning('请填写实体类型、状态编码和状态名称')
    return
  }
  if (stateDialog.isEdit) {
    store.updateStateDef(stateDialog.editId, { ...stateDialog.form })
  } else {
    store.createStateDef({ ...stateDialog.form })
  }
  stateDialog.visible = false
  ElMessage.success(stateDialog.isEdit ? '已更新' : '已创建')
}
const setInitial = (row) => {
  store.setInitialState(row.entityType, row.stateCode)
  ElMessage.success(`已设为 ${entityTypeName(row.entityType)} 的初始状态`)
}
const deleteState = (id) => {
  ElMessageBox.confirm('删除状态可能影响已有流转规则，确认？', '提示', { type: 'warning' })
    .then(() => {
      store.deleteStateDef(id)
      ElMessage.success('已删除')
    })
    .catch(() => {})
}

// ==================== 流转规则 CRUD ====================
const trDialog = reactive({
  visible: false,
  isEdit: false,
  editId: null,
  form: {}
})

const openTrCreate = () => {
  trDialog.isEdit = false
  trDialog.editId = null
  trDialog.form = {
    entityType: 'CANDIDATE', fromState: '', toState: '',
    actionCode: '', actionLabel: '', guardExpr: '',
    allowedRoles: [], priority: 0, remark: ''
  }
  trDialog.visible = true
}
const openTrEdit = (row) => {
  trDialog.isEdit = true
  trDialog.editId = row.id
  trDialog.form = { ...row, allowedRoles: [...(row.allowedRoles || [])] }
  trDialog.visible = true
}
const onTrEntityChange = () => {
  trDialog.form.fromState = ''
  trDialog.form.toState = ''
}
const saveTr = () => {
  if (!trDialog.form.entityType || !trDialog.form.fromState || !trDialog.form.toState || !trDialog.form.actionCode) {
    ElMessage.warning('请填写实体类型、源状态、目标状态和动作编码')
    return
  }
  if (trDialog.isEdit) {
    store.updateStateTransition(trDialog.editId, { ...trDialog.form })
  } else {
    store.createStateTransition({ ...trDialog.form })
  }
  trDialog.visible = false
  ElMessage.success(trDialog.isEdit ? '已更新' : '已创建')
}
const deleteTr = (id) => {
  ElMessageBox.confirm('确认删除该流转规则？', '提示', { type: 'warning' })
    .then(() => {
      store.deleteStateTransition(id)
      ElMessage.success('已删除')
    })
    .catch(() => {})
}

// ---- 重置 ----
const handleReset = () => {
  ElMessageBox.confirm('将重置所有流程配置为系统默认数据，自定义内容将丢失，确认？', '重置确认', { type: 'warning' })
    .then(() => {
      store.resetToSeed()
      selectedWorkflow.value = null
      ElMessage.success('已重置为默认配置')
    })
    .catch(() => {})
}
</script>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.heading .eyebrow {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 4px;
}
.heading .title {
  font-size: 18px;
  font-weight: 600;
}
.heading .sub {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
}
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}
.summary-card {
  background: var(--el-fill-color-light);
  border-radius: 8px;
  padding: 16px;
}
.summary-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.summary-value {
  font-size: 24px;
  font-weight: 700;
  margin: 4px 0;
}
.summary-meta {
  font-size: 11px;
  color: var(--el-text-color-placeholder);
}
.config-tabs {
  margin-top: 8px;
}
.tab-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.workflow-context {
  display: flex;
  align-items: center;
  gap: 8px;
}
.wf-name {
  font-weight: 600;
}
.empty-hint {
  padding: 40px 0;
}
.guard-expr {
  font-family: monospace;
  font-size: 12px;
  background: var(--el-fill-color);
  padding: 2px 6px;
  border-radius: 4px;
}
.role-tag {
  margin-right: 4px;
}
.form-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
  line-height: 1.5;
}
</style>
