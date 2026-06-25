<template>
  <div class="app-page">
    <el-card class="app-card">
      <template #header>
        <div class="header">
          <div class="left">
            <div class="title">
              在岗详情
              <el-tag v-if="engagement" :type="statusType(engagement.status)" style="margin-left: 8px">{{ engagement.status }}</el-tag>
            </div>
            <div class="meta">
              <span>记录ID：{{ engagement?.id }}</span>
              <span>人员：<el-button link type="primary" @click="goCandidate(engagement?.candidateId)">{{ candidate?.name }}</el-button></span>
            </div>
          </div>
          <div class="right">
            <el-button v-if="canApplyAccess && engagement?.badgeStatus !== '已申请'" type="primary" plain @click="applyBadge">申请工卡</el-button>
            <el-button v-if="canApplyAccess && engagement?.accessCardStatus !== '已申请'" type="primary" plain @click="applyAccess">申请门禁</el-button>
          </div>
        </div>
      </template>

      <el-descriptions :column="3" border>
        <el-descriptions-item label="组织">{{ engagement?.orgUnit }}</el-descriptions-item>
        <el-descriptions-item label="地点">{{ engagement?.location }}</el-descriptions-item>
        <el-descriptions-item label="用工方式">
          <el-tag :type="engagement?.employmentType === '外包' ? 'warning' : 'success'">{{ engagement?.employmentType }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="入职日">{{ engagement?.startDate || '-' }}</el-descriptions-item>
        <el-descriptions-item label="离场日">{{ engagement?.leftDate || '-' }}</el-descriptions-item>
        <el-descriptions-item label="试用期截止">{{ engagement?.probationEndDate || '-' }}</el-descriptions-item>
        <el-descriptions-item label="试用期状态">
          <el-tag :type="probationStatusType(probationStatus)">{{ probationStatus }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="工卡状态">{{ engagement?.badgeStatus }}</el-descriptions-item>
        <el-descriptions-item label="门禁状态">{{ engagement?.accessCardStatus }}</el-descriptions-item>
        <el-descriptions-item label="关联录用">
          <el-button v-if="engagement?.relatedOfferId" link type="primary" @click="goOffer(engagement.relatedOfferId)">
            {{ engagement.relatedOfferId }}
          </el-button>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="关联资料包">
          <el-button v-if="engagement?.relatedPackageId" link type="primary" @click="goPackage(engagement.relatedPackageId)">
            {{ engagement.relatedPackageId }}
          </el-button>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ formatDate(engagement?.updatedAt) }}</el-descriptions-item>
      </el-descriptions>

      <div class="note">
        说明：当前在岗台账只保留关键字段，用于支撑“入职后可追溯、可对账”的业务展示。后续可按物业场景增加项目、班组、班次、宿舍等字段。
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useDemoStore } from '../../stores/demo'

const props = defineProps({
  id: { type: String, required: true }
})

const router = useRouter()
const store = useDemoStore()

const currentUserRoles = computed(() => store.currentUserRoles)
const canApplyAccess = computed(() => currentUserRoles.value.includes('Admin') || ['HR', 'Manager', 'HiringLead'].some((role) => currentUserRoles.value.includes(role)))
const engagement = computed(() => store.scopedEngagementById(props.id))
const candidate = computed(() => (engagement.value ? store.scopedCandidateById(engagement.value.candidateId) : null))
const probationStatus = computed(() => probationStatusLabel(engagement.value))

function statusType(status) {
  if (status === '在岗') return 'success'
  if (status === '待到岗') return 'warning'
  return 'info'
}

function formatDate(iso) {
  if (!iso) return '-'
  return String(iso).slice(0, 19).replace('T', ' ')
}

function parseDate(dateStr) {
  if (!dateStr) return null
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr)) ? `${dateStr}T00:00:00` : dateStr
  const value = new Date(normalized)
  return Number.isFinite(value.getTime()) ? value : null
}

function isCurrentMonth(dateStr) {
  const date = parseDate(dateStr)
  if (!date) return false
  const now = new Date()
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
}

function probationStatusLabel(row) {
  if (!row) return '-'
  if (row.status === '待到岗' || !row.startDate) return '待入职'
  if (!row.probationEndDate) return '-'
  if (isCurrentMonth(row.probationEndDate)) return '本月试用期结束'
  const probationEnd = parseDate(row.probationEndDate)
  const today = parseDate(new Date().toISOString().slice(0, 10))
  if (probationEnd && today && probationEnd.getTime() < today.getTime()) return '已到期'
  return '试用中'
}

function probationStatusType(status) {
  if (status === '本月试用期结束') return 'warning'
  if (status === '已到期') return 'danger'
  if (status === '试用中') return 'success'
  return 'info'
}

function applyBadge() {
  if (!canApplyAccess.value) return
  engagement.value.badgeStatus = '已申请'
  engagement.value.updatedAt = new Date().toISOString()
  ElMessage.success('已申请工卡')
}

function applyAccess() {
  if (!canApplyAccess.value) return
  engagement.value.accessCardStatus = '已申请'
  engagement.value.updatedAt = new Date().toISOString()
  ElMessage.success('已申请门禁')
}

function goCandidate(id) {
  if (!id) return
  if (!store.scopedCandidateById(id)) return
  router.push(`/candidates/${id}`)
}

function goOffer(id) {
  if (!id) return
  router.push(`/offers/${id}`)
}

function goPackage(id) {
  if (!id) return
  router.push(`/onboarding/${id}`)
}
</script>

<style scoped>
.header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.title {
  font-size: 16px;
  font-weight: 800;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.meta {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.note {
  margin-top: 12px;
  font-size: 13px;
  color: #64748b;
  padding: 10px 12px;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  background: #fbfdff;
}
</style>
