<template>
  <el-dialog
    v-model="visible"
    title="上传资料"
    width="720px"
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <!-- 上下文信息 -->
    <div class="dialog-context">
      <div class="dialog-context__title">{{ rowInfo?.candidateName || '-' }} · {{ rowInfo?.demandTitle || rowInfo?.jobTitle || '-' }}</div>
      <div class="dialog-context__meta">
        <span v-if="rowInfo?.vendorName">供应商：{{ rowInfo.vendorName }}</span>
        <span v-if="rowInfo?.currentStage">当前阶段：{{ rowInfo.currentStage }}</span>
      </div>
    </div>

    <!-- 各资料类型栏目 -->
    <div class="material-columns">
      <div
        v-for="item in materialColumns"
        :key="item.type"
        class="material-column"
      >
        <div class="column-header">
          <span class="column-header__title">
            <el-icon :size="16" :color="item.required ? '#f56c6c' : '#909399'"><StarFilled v-if="item.required" /></el-icon>
            {{ item.type }}
          </span>
          <span class="column-header__hint">{{ item.hint }}</span>
        </div>

        <!-- 已有文件 -->
        <div v-if="getColumnFiles(item.type).length > 0" class="column-files">
          <div v-for="(file, fIdx) in getColumnFiles(item.type)" :key="fIdx" class="file-tag">
            <el-icon :size="14" color="#67c23a"><CircleCheckFilled /></el-icon>
            <span class="file-tag__name">{{ file }}</span>
            <el-button link class="file-tag__remove" @click="removeColumnFile(item.type, fIdx)">&times;</el-button>
          </div>
        </div>

        <!-- 待上传文件 -->
        <div v-if="getPendingFiles(item.type).length > 0" class="column-files">
          <div v-for="(file, pIdx) in getPendingFiles(item.type)" :key="'p-' + pIdx" class="file-tag pending">
            <el-icon :size="14" color="#7b68ee"><Document /></el-icon>
            <span class="file-tag__name">{{ file.name }}</span>
            <span class="file-tag__size">{{ formatFileSize(file.size) }}</span>
            <el-button link class="file-tag__remove" @click="removePendingFile(item.type, pIdx)">&times;</el-button>
          </div>
        </div>

        <!-- 上传按钮 -->
        <button class="column-upload-btn" @click="triggerFileInput(item.type)">
          <input
            :ref="(el) => setInputRef(item.type, el)"
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
            class="upload-input"
            @change="(e) => handleFileChange(item.type, e)"
          />
          <el-icon :size="18"><UploadFilled /></el-icon>
          <span>上传文件</span>
        </button>
      </div>
    </div>

    <!-- 备注 -->
    <div class="remark-section">
      <span class="remark-label">备注：</span>
      <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="可填写补充说明" maxlength="200" show-word-limit />
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="uploading" @click="submitUpload">
        确认上传
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { UploadFilled, Document, CircleCheckFilled, StarFilled } from '@element-plus/icons-vue'
import { useDemoStore } from '../stores/demo'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  rowData: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['update:modelValue', 'uploaded'])

const store = useDemoStore()
const visible = ref(false)
const uploading = ref(false)
const rowInfo = ref({})

const form = reactive({
  remark: ''
})

// 固定的资料栏目
const materialColumns = [
  { type: '薪资流水', hint: '近6个月银行/支付宝/微信流水', required: true },
  { type: '社保记录', hint: '社保缴纳记录截图或凭证', required: true },
  { type: '公积金记录', hint: '公积金缴纳记录截图或凭证', required: true },
  { type: '学历证明', hint: '学历、学位证书', required: true },
  { type: '身份证', hint: '正反面复印件', required: true },
  { type: '离职证明', hint: '上一家单位离职证明', required: true },
  { type: '体检报告', hint: '近3个月内体检报告', required: false },
  { type: '银行流水', hint: '工资卡银行流水', required: false },
  { type: '其他附件', hint: '其他需要补充的材料', required: false }
]

// 已存在文件（来自 store），按类型分组：{ '薪资流水': ['a.pdf'], '学历证明': ['b.pdf'] }
const existingFilesByType = ref({})

// 待上传文件，按类型分组：{ '薪资流水': [File, File], '学历证明': [] }
const pendingFilesByType = ref({})

// 每个类型对应的 file input ref
const inputRefs = {}

function setInputRef(type, el) {
  if (el) {
    inputRefs[type] = el
  }
}

watch(
  () => props.modelValue,
  (val) => {
    visible.value = val
    if (val) {
      initDialog()
    }
  }
)

watch(visible, (val) => {
  if (!val) {
    emit('update:modelValue', false)
  }
})

function initDialog() {
  rowInfo.value = { ...props.rowData }
  form.remark = ''

  // 初始化待上传文件为空
  const emptyPending = {}
  materialColumns.forEach((col) => {
    emptyPending[col.type] = []
  })
  pendingFilesByType.value = emptyPending

  // 从 store 读取已有文件并尝试按前缀分类
  const existing = {}
  materialColumns.forEach((col) => {
    existing[col.type] = []
  })

  const rawFiles = Array.isArray(rowInfo.value.attachments)
    ? [...rowInfo.value.attachments]
    : rowInfo.value.attachmentsText && rowInfo.value.attachmentsText !== '暂无附件'
      ? rowInfo.value.attachmentsText.split('、')
      : []

  rawFiles.forEach((file) => {
    let matched = false
    for (const col of materialColumns) {
      if (file.startsWith(`[${col.type}]`)) {
        existing[col.type].push(file.replace(`[${col.type}] `, ''))
        matched = true
        break
      }
    }
    if (!matched) {
      // 未匹配的归入"其他附件"
      existing['其他附件'].push(file)
    }
  })

  existingFilesByType.value = existing
}

function getColumnFiles(type) {
  return existingFilesByType.value[type] || []
}

function getPendingFiles(type) {
  return pendingFilesByType.value[type] || []
}

function triggerFileInput(type) {
  if (inputRefs[type]) {
    inputRefs[type].click()
  }
}

function handleFileChange(type, e) {
  const files = Array.from(e.target.files || [])
  const maxSize = 20 * 1024 * 1024

  const validFiles = files.filter((file) => {
    const ext = file.name.split('.').pop().toLowerCase()
    const allowed = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png']
    if (!allowed.includes(ext)) {
      ElMessage.warning(`${file.name} 格式不支持，已跳过`)
      return false
    }
    if (file.size > maxSize) {
      ElMessage.warning(`${file.name} 超过 20MB 限制，已跳过`)
      return false
    }
    return true
  })

  if (validFiles.length > 0) {
    pendingFilesByType.value[type] = [...pendingFilesByType.value[type], ...validFiles]
  }

  // 重置 input
  if (inputRefs[type]) {
    inputRefs[type].value = ''
  }
}

function removeColumnFile(type, idx) {
  existingFilesByType.value[type].splice(idx, 1)
  syncAttachmentsToStore()
}

function removePendingFile(type, idx) {
  pendingFilesByType.value[type].splice(idx, 1)
}

function syncAttachmentsToStore() {
  if (!rowInfo.value.caseId) return
  const item = store.salaryCases.find((row) => row.id === rowInfo.value.caseId)
  if (!item) return

  const allAttachments = []
  materialColumns.forEach((col) => {
    ;(existingFilesByType.value[col.type] || []).forEach((name) => {
      allAttachments.push(`[${col.type}] ${name}`)
    })
  })

  if (allAttachments.length === 0) {
    item.attachments = []
    item.attachmentsText = '暂无附件'
    item.salaryProofStatus = '待上传'
  } else {
    item.attachments = allAttachments
    item.attachmentsText = allAttachments.join('、')
  }
  store.touch(item)
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return ''
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function submitUpload() {
  uploading.value = true

  // 统计所有待上传文件
  let totalFiles = 0
  const allNewFiles = []

  materialColumns.forEach((col) => {
    const pending = pendingFilesByType.value[col.type] || []
    pending.forEach((file) => {
      totalFiles++
      allNewFiles.push({ type: col.type, name: file.name })
      // 移入已有列表
      existingFilesByType.value[col.type].push(file.name)
    })
  })

  if (totalFiles === 0) {
    uploading.value = false
    ElMessage.warning('请至少选择一个文件上传')
    return
  }

  // 模拟上传延迟
  setTimeout(() => {
    // 同步到 store
    allNewFiles.forEach(({ name }) => {
      if (rowInfo.value.caseId) {
        store.uploadSalaryAttachment(rowInfo.value.caseId, name)
      }
    })

    // 整体同步 attachments
    syncAttachmentsToStore()

    // 关联供应商任务完成
    const linkedTask = store.vendorTasks.find(
      (item) => item.relatedType === 'salaryCase' && item.relatedId === rowInfo.value.caseId && item.type === '上传薪资流水'
    )
    if (linkedTask) store.completeVendorTask(linkedTask.id)

    ElMessage.success(`已上传 ${totalFiles} 个文件`)
    uploading.value = false
    visible.value = false
    emit('uploaded', { caseId: rowInfo.value.caseId, files: allNewFiles.map((f) => f.name) })
  }, 800)
}

function handleClosed() {
  form.remark = ''
  existingFilesByType.value = {}
  pendingFilesByType.value = {}
}
</script>

<style scoped>
.dialog-context {
  margin-bottom: 18px;
  padding: 14px 16px;
  border-radius: 12px;
  background: #f8fafc;
}

.dialog-context__title {
  color: #1f2937;
  font-weight: 700;
  font-size: 15px;
}

.dialog-context__meta {
  display: flex;
  gap: 16px;
  margin-top: 6px;
  color: #64748b;
  font-size: 12px;
  flex-wrap: wrap;
}

/* 资料栏目布局 */
.material-columns {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
  max-height: 420px;
  overflow-y: auto;
  padding-right: 4px;
}

.material-column {
  padding: 12px 14px;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  background: #fff;
  transition: border-color 0.2s;
}

.material-column:hover {
  border-color: #c0c4cc;
}

.column-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.column-header__title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 4px;
}

.column-header__hint {
  font-size: 11px;
  color: #909399;
  max-width: 60%;
  text-align: right;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.column-files {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.file-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 6px;
  background: #f0f9eb;
  border: 1px solid #c2e7b0;
  font-size: 12px;
  color: #303133;
  max-width: 220px;
}

.file-tag.pending {
  background: #f4f0ff;
  border-color: #d4c5f9;
}

.file-tag__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 120px;
}

.file-tag__size {
  color: #909399;
  flex-shrink: 0;
}

.file-tag__remove {
  color: #909399;
  font-size: 14px;
  padding: 0;
  min-height: auto;
  line-height: 1;
  flex-shrink: 0;
}

.file-tag__remove:hover {
  color: #f56c6c;
}

.column-upload-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  background: #fafafa;
  color: #606266;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.column-upload-btn:hover {
  border-color: #7b68ee;
  color: #7b68ee;
  background: rgba(123, 104, 238, 0.04);
}

.upload-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
  width: 100%;
  height: 100%;
}

.remark-section {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding-top: 4px;
  border-top: 1px solid #f0f0f0;
}

.remark-label {
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
  padding-top: 6px;
}
</style>
