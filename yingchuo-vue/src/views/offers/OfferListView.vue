<template>
  <div class="app-page">
    <el-card class="app-card">
      <template #header>
        <div class="header">
          <div>
            <div class="title">录用单</div>
            <div class="sub">审批录用、确认候选人接受状态，衔接入职资料包</div>
          </div>
        </div>
      </template>

      <!-- 统计摘要 -->
      <el-row :gutter="12" class="stats-row">
        <el-col :span="6">
          <div class="stat-card stat-pending-approval" @click="activeTab = '待审批'">
            <div class="stat-num">{{ countByStatus('待审批') }}</div>
            <div class="stat-label">待审批</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card stat-pending-accept" @click="activeTab = '待接受'">
            <div class="stat-num">{{ countByStatus('待接受') }}</div>
            <div class="stat-label">待接受</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card stat-accepted" @click="activeTab = '已接受'">
            <div class="stat-num">{{ countByStatus('已接受') }}</div>
            <div class="stat-label">已接受</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card stat-closed" @click="activeTab = '关闭'">
            <div class="stat-num">{{ countByStatus('关闭') }}</div>
            <div class="stat-label">已关闭</div>
          </div>
        </el-col>
      </el-row>

      <!-- Tab 切换 -->
      <el-tabs v-model="activeTab" class="offer-tabs">
        <el-tab-pane label="全部" name="全部" />
        <el-tab-pane :label="`待审批 · ${countByStatus('待审批')}`" name="待审批" />
        <el-tab-pane :label="`待接受 · ${countByStatus('待接受')}`" name="待接受" />
        <el-tab-pane :label="`已接受 · ${countByStatus('已接受')}`" name="已接受" />
        <el-tab-pane :label="`已关闭 · ${countByStatus('关闭')}`" name="关闭" />
      </el-tabs>

      <el-table :data="offerRows" style="width: 100%">
        <el-table-column label="录用单" width="130">
          <template #default="{ row }">
            <el-button link type="primary" @click="goOffer(row.id)">{{ row.id }}</el-button>
          </template>
        </el-table-column>
        <el-table-column label="候选人" min-width="120">
          <template #default="{ row }">{{ candidateNameByOffer(row) }}</template>
        </el-table-column>
        <el-table-column label="岗位" min-width="140">
          <template #default="{ row }">{{ demandTitleByOffer(row) }}</template>
        </el-table-column>
        <el-table-column label="用工方式" width="90">
          <template #default="{ row }">
            <el-tag :type="row.employmentType === '外包' ? 'warning' : 'success'" size="small">{{ row.employmentType }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="offerStatusType(row.status)" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="停留" width="80">
          <template #default="{ row }">
            <span :class="stayClass(row)">{{ stayDaysText(row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="入职资料" width="110">
          <template #default="{ row }">
            <el-button v-if="packageByOffer(row.id)" link type="primary" size="small" @click="goOnboarding(packageByOffer(row.id).id)">
              {{ packageByOffer(row.id).packageStatus }}
            </el-button>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <template v-if="row.status === '待审批'">
              <el-button type="primary" size="small" @click="approveQuick(row.id)">审批通过</el-button>
            </template>
            <template v-else-if="row.status === '待接受'">
              <el-button type="success" size="small" @click="acceptQuick(row.id)">已接受</el-button>
              <el-button type="danger" size="small" plain @click="rejectQuick(row.id)">拒绝</el-button>
            </template>
            <template v-else>
              <el-button size="small" @click="goOffer(row.id)">查看</el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>

      <div class="list-footer">
        <span class="count-text">共 {{ offerRows.length }} 条录用单</span>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useDemoStore } from '../../stores/demo'

const router = useRouter()
const store = useDemoStore()

const activeTab = ref('全部')

const allOffers = computed(() => store.scopedOffers)

const offerRows = computed(() => {
  if (activeTab.value === '全部') return allOffers.value
  return allOffers.value.filter((o) => o.status === activeTab.value)
})

function countByStatus(status) {
  return allOffers.value.filter((o) => o.status === status).length
}

function candidateNameByOffer(offer) {
  const app = store.scopedApplicationById(offer.applicationId)
  return app ? store.candidateById(app.candidateId)?.name || '-' : '-'
}

function demandTitleByOffer(offer) {
  const app = store.scopedApplicationById(offer.applicationId)
  if (!app) return '-'
  const demand = store.scopedDemandById(app.demandId)
  return demand?.title || '-'
}

function packageByOffer(offerId) {
  return store.scopedOnboardingPackages.find((p) => p.offerId === offerId) || null
}

function offerStatusType(status) {
  if (status === '已接受') return 'success'
  if (status === '待审批') return 'warning'
  if (status === '待接受') return 'info'
  return 'default'
}

function stayDays(offer) {
  const refDate = offer.status === '待审批' ? (offer.createdAt || offer.updatedAt) : offer.updatedAt
  if (!refDate) return 0
  const today = new Date()
  const d = new Date(refDate)
  if (!Number.isFinite(d.getTime())) return 0
  return Math.floor((today.getTime() - d.getTime()) / (24 * 60 * 60 * 1000))
}

function stayDaysText(offer) {
  if (offer.status === '已接受' || offer.status === '关闭') return '-'
  const days = stayDays(offer)
  if (days <= 0) return '今日'
  return `${days}天`
}

function stayClass(offer) {
  const days = stayDays(offer)
  if (days >= 5) return 'stay-danger'
  if (days >= 3) return 'stay-warning'
  return 'stay-normal'
}

function goOffer(id) {
  router.push(`/offers/${id}`)
}

function goOnboarding(id) {
  router.push(`/onboarding/${id}`)
}

async function approveQuick(id) {
  try {
    await ElMessageBox.confirm('确认审批通过此录用单？审批后将进入"待接受"状态。', '审批录用单', {
      type: 'warning',
      confirmButtonText: '审批通过'
    })
  } catch {
    return
  }
  store.approveOffer(id)
  ElMessage.success('录用单已审批通过，进入待接受')
}

async function acceptQuick(id) {
  try {
    await ElMessageBox.confirm('确认候选人已接受录用？将自动创建入职资料包。', '确认接受', {
      type: 'warning',
      confirmButtonText: '确认接受'
    })
  } catch {
    return
  }
  const created = store.markOfferAccepted(id)
  ElMessage.success('已标记接受，入职资料包已生成')
  if (created) router.push(`/onboarding/${created.id}`)
}

async function rejectQuick(id) {
  try {
    await ElMessageBox.confirm('确认候选人拒绝了录用？录用单将被关闭。', '确认拒绝', {
      type: 'warning',
      confirmButtonText: '确认拒绝'
    })
  } catch {
    return
  }
  store.markOfferRejected(id, '候选人拒绝')
  ElMessage.success('录用单已关闭')
}
</script>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.title {
  font-size: 16px;
  font-weight: 800;
}

.sub {
  margin-top: 2px;
  font-size: 12px;
  color: #64748b;
}

.stats-row {
  margin-bottom: 16px;
}

.stat-card {
  padding: 12px;
  border-radius: 10px;
  cursor: pointer;
  text-align: center;
  transition: transform 0.15s, box-shadow 0.15s;
}

.stat-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}

.stat-pending-approval {
  background: #fef3c7;
}
.stat-pending-accept {
  background: #dbeafe;
}
.stat-accepted {
  background: #d1fae5;
}
.stat-closed {
  background: #f3f4f6;
}

.stat-num {
  font-size: 24px;
  font-weight: 800;
}

.stat-label {
  font-size: 12px;
  color: #64748b;
  margin-top: 2px;
}

.offer-tabs {
  margin-bottom: 8px;
}

.stay-normal {
  color: #64748b;
  font-size: 12px;
}

.stay-warning {
  color: #d97706;
  font-weight: 600;
  font-size: 12px;
}

.stay-danger {
  color: #dc2626;
  font-weight: 700;
  font-size: 12px;
}

.list-footer {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}

.count-text {
  font-size: 12px;
  color: #94a3b8;
}
</style>
