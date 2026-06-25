<template>
  <div class="app-page">
    <section class="page-hero">
      <div class="page-hero__content">
        <div class="page-hero__eyebrow">{{ currentWorkbenchConfig.eyebrow }}</div>
        <div class="page-hero__title">{{ currentWorkbenchConfig.title }}</div>
        <div class="page-hero__sub">{{ currentWorkbenchConfig.sub }}</div>
        <div v-if="focusSwitches.length > 1" class="page-hero__focus">
          <span class="focus-label">当前焦点</span>
          <div class="focus-switcher">
            <el-button
              v-for="item in focusSwitches"
              :key="item.key"
              size="small"
              :type="activeWorkbench === item.key ? 'primary' : 'default'"
              :plain="activeWorkbench !== item.key"
              @click="setActiveWorkbench(item.key)"
            >
              {{ item.label }}
            </el-button>
          </div>
        </div>
      </div>
      <div class="page-hero__actions">
        <el-button @click="go({ path: '/dashboard' })">返回管理看板</el-button>
      </div>
    </section>

    <section class="section-block">
      <section v-if="activeWorkbench === 'hiring'">
        <el-row :gutter="12">
          <el-col :span="24">
            <el-card class="app-card card-fill">
              <template #header>
                <div class="card-header">
                  <div>
                    <div class="section-title">部门推进总览</div>
                    <div class="section-sub">先看整体推进，再按责任方识别待我处理、等待他人处理和可直接操作的事项。</div>
                  </div>
                  <el-button link type="primary" @click="go({ path: '/candidates' })">查看全部候选人</el-button>
                </div>
              </template>

              <div class="insight-grid">
                <div
                  v-for="item in departmentOverviewSummaryCards"
                  :key="item.label"
                  class="insight-item"
                >
                  <div class="insight-item__label">{{ item.label }}</div>
                  <div class="insight-item__value" :class="item.emphasis">{{ item.value }}</div>
                  <div class="insight-item__meta">{{ item.meta }}</div>
                </div>
              </div>

              <div class="overview-toolbar">
                <el-radio-group v-model="hiringOverviewFilter" size="small">
                  <el-radio-button label="mine">待我处理 {{ departmentOverviewMineCount }}</el-radio-button>
                  <el-radio-button label="all">全部推进 {{ departmentOverviewRows.length }}</el-radio-button>
                  <el-radio-button label="completed">已完成 {{ completedOverviewRows.length }}</el-radio-button>
                </el-radio-group>
              </div>

              <template v-if="hiringOverviewFilter !== 'completed'">
                <el-table :data="filteredDepartmentOverviewRows" size="small" style="width: 100%" class="clickable-table" @row-click="handleRowClick">
                  <el-table-column label="业务说明" min-width="260">
                    <template #default="{ row }">
                      <!-- 有 applicationId 则是候选人推进，否则是需求推进 -->
                      <template v-if="row.applicationId">
                        <div class="entity-title entity-title--link">候选人：{{ row.candidateName }}</div>
                        <div class="entity-sub">{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                      <template v-else>
                        <div class="entity-title entity-title--link">招聘需求：{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                    </template>
                  </el-table-column>
                  <el-table-column label="业务类型" width="130">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="bizTypeTag(row.actionType)">{{ bizTypeLabel(row.actionType) }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="currentStage" label="当前节点" min-width="120" />
                  <el-table-column label="责任方" min-width="140">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="ownerTagType(row.ownerType)">{{ row.ownerLabel }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="nextAction" label="下一步 / 说明" min-width="240" />
                </el-table>
                <div v-if="!filteredDepartmentOverviewRows.length" class="empty">{{ departmentOverviewEmptyText }}</div>
              </template>
              <template v-if="hiringOverviewFilter === 'completed'">
                <div class="overview-toolbar">
                  <el-radio-group v-model="completedTimeFilter" size="small">
                    <el-radio-button label="week">本周 {{ completedWeekCount }}</el-radio-button>
                    <el-radio-button label="month">本月 {{ completedMonthCount }}</el-radio-button>
                    <el-radio-button label="quarter">三个月 {{ completedQuarterCount }}</el-radio-button>
                    <el-radio-button label="all">全部 {{ completedOverviewRows.length }}</el-radio-button>
                  </el-radio-group>
                </div>
                <el-table :data="filteredCompletedOverviewRows" size="small" style="width: 100%" class="clickable-table" @row-click="handleRowClick">
                  <el-table-column label="完成时间" width="120">
                    <template #default="{ row }">
                      <span class="entity-sub">{{ row.completedAt ? row.completedAt.slice(0, 10) : '-' }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="业务说明" min-width="260">
                    <template #default="{ row }">
                      <template v-if="row.applicationId">
                        <div class="entity-title entity-title--link">候选人：{{ row.candidateName }}</div>
                        <div class="entity-sub">{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                      <template v-else>
                        <div class="entity-title entity-title--link">招聘需求：{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                    </template>
                  </el-table-column>
                  <el-table-column label="分类" width="110">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="completedTypeTag(row.completedType)">{{ completedTypeLabel(row.completedType) }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="最终结果" width="100">
                    <template #default="{ row }">
                      <el-tag size="small" :type="outcomeTagType(row.outcome)">{{ row.outcome }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="note" label="备注说明" min-width="240" />
                </el-table>
                <div v-if="!filteredCompletedOverviewRows.length" class="empty">{{ completedOverviewEmptyText }}</div>
              </template>
            </el-card>
          </el-col>
        </el-row>
      </section>

      <section v-else-if="activeWorkbench === 'interviewer'">
        <el-row :gutter="12">
          <el-col :span="24">
            <el-card class="app-card card-fill">
              <template #header>
                <div class="card-header">
                  <div>
                    <div class="section-title">面试推进总览</div>
                    <div class="section-sub">集中查看面试安排、评价录入和结论确认，先全局再聚焦待我处理的事项。</div>
                  </div>
                  <el-button link type="primary" @click="go({ path: '/candidates' })">查看全部候选人</el-button>
                </div>
              </template>

              <div class="insight-grid">
                <div v-for="item in interviewerOverviewSummaryCards" :key="item.label" class="insight-item">
                  <div class="insight-item__label">{{ item.label }}</div>
                  <div class="insight-item__value" :class="item.emphasis">{{ item.value }}</div>
                  <div class="insight-item__meta">{{ item.meta }}</div>
                </div>
              </div>

              <div class="overview-toolbar">
                <el-radio-group v-model="interviewerOverviewFilter" size="small">
                  <el-radio-button label="mine">待我处理 {{ interviewerOverviewMineCount }}</el-radio-button>
                  <el-radio-button label="all">全部推进 {{ interviewerOverviewRows.length }}</el-radio-button>
                  <el-radio-button label="completed">已完成 {{ completedOverviewRows.length }}</el-radio-button>
                </el-radio-group>
              </div>

              <template v-if="interviewerOverviewFilter !== 'completed'">
                <el-table :data="filteredInterviewerOverviewRows" size="small" style="width: 100%" class="clickable-table" @row-click="handleRowClick">
                  <el-table-column label="业务说明" min-width="260">
                    <template #default="{ row }">
                      <div class="entity-title entity-title--link">候选人：{{ row.candidateName }}</div>
                      <div class="entity-sub">{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                    </template>
                  </el-table-column>
                  <el-table-column label="业务类型" width="130">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="bizTypeTag(row.actionType)">{{ bizTypeLabel(row.actionType) }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="currentStage" label="当前节点" min-width="120" />
                  <el-table-column label="责任方" min-width="140">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="ownerTagType(row.ownerType)">{{ row.ownerLabel }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="nextAction" label="下一步 / 说明" min-width="240" />
                </el-table>
                <div v-if="!filteredInterviewerOverviewRows.length" class="empty">{{ interviewerOverviewEmptyText }}</div>
              </template>
              <template v-if="interviewerOverviewFilter === 'completed'">
                <div class="overview-toolbar">
                  <el-radio-group v-model="completedTimeFilter" size="small">
                    <el-radio-button label="week">本周 {{ completedWeekCount }}</el-radio-button>
                    <el-radio-button label="month">本月 {{ completedMonthCount }}</el-radio-button>
                    <el-radio-button label="quarter">三个月 {{ completedQuarterCount }}</el-radio-button>
                    <el-radio-button label="all">全部 {{ completedOverviewRows.length }}</el-radio-button>
                  </el-radio-group>
                </div>
                <el-table :data="filteredCompletedOverviewRows" size="small" style="width: 100%" class="clickable-table" @row-click="handleRowClick">
                  <el-table-column label="完成时间" width="120">
                    <template #default="{ row }">
                      <span class="entity-sub">{{ row.completedAt ? row.completedAt.slice(0, 10) : '-' }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="业务说明" min-width="260">
                    <template #default="{ row }">
                      <template v-if="row.applicationId">
                        <div class="entity-title entity-title--link">候选人：{{ row.candidateName }}</div>
                        <div class="entity-sub">{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                      <template v-else>
                        <div class="entity-title entity-title--link">招聘需求：{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                    </template>
                  </el-table-column>
                  <el-table-column label="分类" width="110">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="completedTypeTag(row.completedType)">{{ completedTypeLabel(row.completedType) }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="最终结果" width="100">
                    <template #default="{ row }">
                      <el-tag size="small" :type="outcomeTagType(row.outcome)">{{ row.outcome }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="note" label="备注说明" min-width="240" />
                </el-table>
                <div v-if="!filteredCompletedOverviewRows.length" class="empty">{{ completedOverviewEmptyText }}</div>
              </template>
            </el-card>
          </el-col>
        </el-row>
      </section>

      <section v-else-if="activeWorkbench === 'hr'">
        <el-row :gutter="12">
          <el-col :span="24">
            <el-card class="app-card card-fill">
              <template #header>
                <div class="card-header">
                  <div>
                    <div class="section-title">运营推进总览</div>
                    <div class="section-sub">集中展示需求交接、定薪推进、协同提醒和入职资料，先看全局再聚焦待我处理。</div>
                  </div>
                  <div class="card-header-actions">
                    <el-button v-if="canAccessSalaryOverview" link type="primary" @click="go({ path: '/salary-board' })">定薪总览</el-button>
                    <el-button link type="primary" @click="go({ path: '/demands' })">全部需求</el-button>
                  </div>
                </div>
              </template>

              <div class="insight-grid">
                <div v-for="item in hrOverviewSummaryCards" :key="item.label" class="insight-item">
                  <div class="insight-item__label">{{ item.label }}</div>
                  <div class="insight-item__value" :class="item.emphasis">{{ item.value }}</div>
                  <div class="insight-item__meta">{{ item.meta }}</div>
                </div>
              </div>

              <div class="overview-toolbar">
                <el-radio-group v-model="hrOverviewFilter" size="small">
                  <el-radio-button label="mine">待我处理 {{ hrOverviewMineCount }}</el-radio-button>
                  <el-radio-button label="all">全部推进 {{ hrOverviewRows.length }}</el-radio-button>
                  <el-radio-button label="completed">已完成 {{ completedOverviewRows.length }}</el-radio-button>
                </el-radio-group>
              </div>

              <template v-if="hrOverviewFilter !== 'completed'">
                <el-table :data="filteredHrOverviewRows" size="small" style="width: 100%" class="clickable-table" @row-click="handleRowClick">
                  <el-table-column label="业务说明" min-width="260">
                    <template #default="{ row }">
                      <!-- 有 applicationId 则是候选人推进，否则是需求推进 -->
                      <template v-if="row.applicationId">
                        <div class="entity-title entity-title--link">候选人：{{ row.candidateName }}</div>
                        <div class="entity-sub">{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                      <template v-else>
                        <div class="entity-title entity-title--link">招聘需求：{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                    </template>
                  </el-table-column>
                  <el-table-column label="业务类型" width="130">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="bizTypeTag(row.actionType)">{{ bizTypeLabel(row.actionType) }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="currentStage" label="当前节点" min-width="120" />
                  <el-table-column label="责任方" min-width="140">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="ownerTagType(row.ownerType)">{{ row.ownerLabel }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="nextAction" label="下一步 / 说明" min-width="240" />
                </el-table>
                <div v-if="!filteredHrOverviewRows.length" class="empty">{{ hrOverviewEmptyText }}</div>
              </template>
              <template v-if="hrOverviewFilter === 'completed'">
                <div class="overview-toolbar">
                  <el-radio-group v-model="completedTimeFilter" size="small">
                    <el-radio-button label="week">本周 {{ completedWeekCount }}</el-radio-button>
                    <el-radio-button label="month">本月 {{ completedMonthCount }}</el-radio-button>
                    <el-radio-button label="quarter">三个月 {{ completedQuarterCount }}</el-radio-button>
                    <el-radio-button label="all">全部 {{ completedOverviewRows.length }}</el-radio-button>
                  </el-radio-group>
                </div>
                <el-table :data="filteredCompletedOverviewRows" size="small" style="width: 100%" class="clickable-table" @row-click="handleRowClick">
                  <el-table-column label="完成时间" width="120">
                    <template #default="{ row }">
                      <span class="entity-sub">{{ row.completedAt ? row.completedAt.slice(0, 10) : '-' }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="业务说明" min-width="260">
                    <template #default="{ row }">
                      <template v-if="row.applicationId">
                        <div class="entity-title entity-title--link">候选人：{{ row.candidateName }}</div>
                        <div class="entity-sub">{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                      <template v-else>
                        <div class="entity-title entity-title--link">招聘需求：{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                    </template>
                  </el-table-column>
                  <el-table-column label="分类" width="110">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="completedTypeTag(row.completedType)">{{ completedTypeLabel(row.completedType) }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="最终结果" width="100">
                    <template #default="{ row }">
                      <el-tag size="small" :type="outcomeTagType(row.outcome)">{{ row.outcome }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="note" label="备注说明" min-width="240" />
                </el-table>
                <div v-if="!filteredCompletedOverviewRows.length" class="empty">{{ completedOverviewEmptyText }}</div>
              </template>
            </el-card>
          </el-col>
        </el-row>
      </section>

      <section v-else-if="activeWorkbench === 'vendor'">
        <el-row :gutter="12">
          <el-col :span="24">
            <el-card class="app-card card-fill">
              <template #header>
                <div class="card-header">
                  <div>
                    <div class="section-title">供应商推进总览</div>
                    <div class="section-sub">集中展示待办任务、薪资资料、定薪结果与需求同步，先看全局再聚焦待我处理。</div>
                  </div>
                  <div class="card-header-actions">
                    <el-button link type="primary" @click="go({ path: '/candidates', query: { autoCreate: 'true' } })">录入候选人</el-button>
                    <el-button link type="primary" @click="go({ path: '/demands' })">查看全部需求</el-button>
                  </div>
                </div>
              </template>

              <div class="insight-grid">
                <div v-for="item in vendorOverviewSummaryCards" :key="item.label" class="insight-item">
                  <div class="insight-item__label">{{ item.label }}</div>
                  <div class="insight-item__value" :class="item.emphasis">{{ item.value }}</div>
                  <div class="insight-item__meta">{{ item.meta }}</div>
                </div>
              </div>

              <div class="overview-toolbar">
                <el-radio-group v-model="vendorOverviewFilter" size="small">
                  <el-radio-button label="mine">待我处理 {{ vendorOverviewMineCount }}</el-radio-button>
                  <el-radio-button label="all">全部推进 {{ vendorOverviewRows.length }}</el-radio-button>
                  <el-radio-button label="completed">已完成 {{ completedOverviewRows.length }}</el-radio-button>
                </el-radio-group>
              </div>

              <template v-if="vendorOverviewFilter !== 'completed'">
                <el-table :data="filteredVendorOverviewRows" size="small" style="width: 100%" class="clickable-table" @row-click="handleRowClick">
                  <el-table-column label="业务说明" min-width="260">
                    <template #default="{ row }">
                      <!-- 有 applicationId 则是候选人推进，否则是需求推进 -->
                      <template v-if="row.applicationId">
                        <div class="entity-title entity-title--link">候选人：{{ row.candidateName }}</div>
                        <div class="entity-sub">{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                      <template v-else>
                        <div class="entity-title entity-title--link">招聘需求：{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                    </template>
                  </el-table-column>
                  <el-table-column label="业务类型" width="130">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="bizTypeTag(row.actionType)">{{ bizTypeLabel(row.actionType) }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="currentStage" label="当前节点" min-width="120" />
                  <el-table-column label="责任方" min-width="140">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="ownerTagType(row.ownerType)">{{ row.ownerLabel }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="nextAction" label="下一步 / 说明" min-width="240" />
                </el-table>
                <div v-if="!filteredVendorOverviewRows.length" class="empty">当前筛选下暂无事项</div>
              </template>
              <template v-if="vendorOverviewFilter === 'completed'">
                <div class="overview-toolbar">
                  <el-radio-group v-model="completedTimeFilter" size="small">
                    <el-radio-button label="week">本周 {{ completedWeekCount }}</el-radio-button>
                    <el-radio-button label="month">本月 {{ completedMonthCount }}</el-radio-button>
                    <el-radio-button label="quarter">三个月 {{ completedQuarterCount }}</el-radio-button>
                    <el-radio-button label="all">全部 {{ completedOverviewRows.length }}</el-radio-button>
                  </el-radio-group>
                </div>
                <el-table :data="filteredCompletedOverviewRows" size="small" style="width: 100%" class="clickable-table" @row-click="handleRowClick">
                  <el-table-column label="完成时间" width="120">
                    <template #default="{ row }">
                      <span class="entity-sub">{{ row.completedAt ? row.completedAt.slice(0, 10) : '-' }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="业务说明" min-width="260">
                    <template #default="{ row }">
                      <template v-if="row.applicationId">
                        <div class="entity-title entity-title--link">候选人：{{ row.candidateName }}</div>
                        <div class="entity-sub">{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                      <template v-else>
                        <div class="entity-title entity-title--link">招聘需求：{{ row.orgUnit }} · {{ row.demandTitle }}</div>
                      </template>
                    </template>
                  </el-table-column>
                  <el-table-column label="分类" width="110">
                    <template #default="{ row }">
                      <el-tag size="small" effect="plain" :type="completedTypeTag(row.completedType)">{{ completedTypeLabel(row.completedType) }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="最终结果" width="100">
                    <template #default="{ row }">
                      <el-tag size="small" :type="outcomeTagType(row.outcome)">{{ row.outcome }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="note" label="备注说明" min-width="240" />
                </el-table>
                <div v-if="!filteredCompletedOverviewRows.length" class="empty">{{ completedOverviewEmptyText }}</div>
              </template>
            </el-card>
          </el-col>
        </el-row>
      </section>


    </section>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useDemoStore } from '../stores/demo'

const route = useRoute()
const router = useRouter()
const store = useDemoStore()

const workbenchConfigs = {
  hiring: {
    title: '用人部门工作台',
    eyebrow: '用人部门视角',
    sub: '聚焦候选人分配、需求负责人确认、面试安排与结论确认，把部门侧必须拍板的动作收敛到首页。'
  },
  interviewer: {
    title: '面试官工作台',
    eyebrow: '面试执行视角',
    sub: '聚焦我的面试任务、待录入评价和反馈沉淀，帮助面试官快速完成当日协同。'
  },
  hr: {
    title: '招聘运营工作台',
    eyebrow: '招聘运营视角',
    sub: '聚焦定薪推进、资料审核和跨角色协同，帮助招聘运营先看到卡点再进入专题处理。'
  },
  vendor: {
    title: '供应商工作台',
    eyebrow: '供应商协同视角',
    sub: '集中处理供应商任务、材料上传与谈薪反馈，只保留供应商侧的协同内容。'
  }
}

const workbenchRoleMap = {
  hiring: ['Manager', 'HiringLead'],
  interviewer: ['Interviewer'],
  hr: ['HR'],
  vendor: ['HR', 'Vendor']
}
const workbenchStorageKey = 'role-workbench:last-view'
const workbenchLabels = {
  hiring: '用人部门',
  interviewer: '面试官',
  hr: 'HR',
  vendor: '供应商'
}

const activeWorkbench = ref('hr')
const hiringOverviewFilter = ref('mine')
const interviewerOverviewFilter = ref('mine')
const hrOverviewFilter = ref('mine')
const vendorOverviewFilter = ref('mine')
const completedTimeFilter = ref('month')
const currentUserRoles = computed(() => store.currentUserRoles)
const canAccessSalaryOverview = computed(() => currentUserRoles.value.includes('Admin') || ['HR', 'HiringLead'].some((role) => currentUserRoles.value.includes(role)))
const interviewStageOrder = ['一面', '终面']
const requestedWorkbench = computed(() => {
  const view = String(route.query.view || '')
  return workbenchConfigs[view] ? view : ''
})
const accessibleWorkbenchKeys = computed(() => {
  if (currentUserRoles.value.includes('Admin')) return Object.keys(workbenchConfigs)
  return Object.keys(workbenchConfigs).filter((key) => workbenchRoleMap[key]?.some((role) => currentUserRoles.value.includes(role)))
})
const currentWorkbenchConfig = computed(() => workbenchConfigs[activeWorkbench.value] || workbenchConfigs[accessibleWorkbenchKeys.value[0]] || workbenchConfigs.hr)
const focusSwitches = computed(() => accessibleWorkbenchKeys.value.map((key) => ({ key, label: workbenchLabels[key] || key })))

watch(
  () => [requestedWorkbench.value, accessibleWorkbenchKeys.value.join('|')],
  ([view, keyString]) => {
    const accessible = keyString ? keyString.split('|').filter(Boolean) : []
    const storedView = typeof window !== 'undefined' ? window.localStorage.getItem(workbenchStorageKey) || '' : ''
    const nextView = [view, storedView, accessible[0], 'hr'].find((item) => item && accessible.includes(item)) || accessible[0] || 'hr'
    activeWorkbench.value = nextView
    if (nextView && view !== nextView) {
      router.replace({ path: '/role-workbench', query: { ...route.query, view: nextView } }).catch(() => {})
    }
  },
  { immediate: true }
)

watch(
  () => activeWorkbench.value,
  (view) => {
    if (!view || typeof window === 'undefined') return
    window.localStorage.setItem(workbenchStorageKey, view)
  }
)

watch(
  () => [activeWorkbench.value, currentUserRoles.value.join('|')],
  ([view]) => {
    if (view !== 'hiring') return
    hiringOverviewFilter.value = ['Admin', 'HR'].some((role) => currentUserRoles.value.includes(role)) ? 'all' : 'mine'
  },
  { immediate: true }
)

const scopeOrgUnits = computed(() => (Array.isArray(store.currentUserOrgUnits) && store.currentUserOrgUnits.length ? store.currentUserOrgUnits : store.orgUnits))
const scopeSet = computed(() => new Set(scopeOrgUnits.value))
const salaryCaseMap = computed(() => new Map(store.salaryCases.map((item) => [item.applicationId, item])))

function nextInterviewStage(app, round) {
  const currentIndex = interviewStageOrder.indexOf(round)
  if (currentIndex < 0) return '通过'
  const remainingRounds = interviewStageOrder.slice(currentIndex + 1)
  const nextRound = remainingRounds.find((stage) => (app?.interviews || []).some((item) => item.round === stage))
  return nextRound || '通过'
}

function isInterviewDecisionPending(app, interview) {
  if (!app || !interview) return false
  if (interview.status !== '已完成' || interview.feedbackStatus !== '已提交') return false
  if (!['通过', '保留', '不通过'].includes(interview.result)) return false
  return app.stage === interview.round
}

function demandByApp(app) {
  return store.demandById(app?.demandId)
}

function candidateByApp(app) {
  return store.candidateById(app?.candidateId)
}

function userName(userId) {
  return store.users.find((item) => item.id === userId)?.name || userId || '-'
}

function vendorName(vendorId) {
  return vendorId ? store.vendorById(vendorId)?.name || vendorId : '-'
}

function todayValue() {
  return new Date().toISOString().slice(0, 10)
}

function daysUntil(date) {
  if (!date) return 999
  const today = new Date(todayValue()).getTime()
  const target = new Date(date).getTime()
  if (!Number.isFinite(target)) return 999
  return Math.floor((target - today) / (24 * 60 * 60 * 1000))
}

function daysSince(date) {
  const diff = daysUntil(date)
  return diff <= 0 ? Math.abs(diff) : 0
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

function hoursSince(date) {
  const value = parseDateTimeLike(date)
  if (!Number.isFinite(value)) return null
  return Math.floor((Date.now() - value) / (60 * 60 * 1000))
}

function slaStatus(date, limitHours) {
  const elapsed = hoursSince(date)
  if (!Number.isFinite(elapsed)) {
    return {
      dueLabel: '持续关注',
      priority: 'low',
      overdue: false,
      overtimeHours: 0
    }
  }

  const remaining = limitHours - elapsed
  if (remaining <= 0) {
    return {
      dueLabel: `已超时 ${Math.abs(remaining)}h`,
      priority: 'high',
      overdue: true,
      overtimeHours: Math.abs(remaining)
    }
  }

  if (remaining <= 12) {
    return {
      dueLabel: `剩余 ${remaining}h`,
      priority: 'high',
      overdue: false,
      overtimeHours: 0
    }
  }

  if (remaining <= 24) {
    return {
      dueLabel: `剩余 ${remaining}h`,
      priority: 'medium',
      overdue: false,
      overtimeHours: 0
    }
  }

  return {
    dueLabel: `剩余 ${Math.ceil(remaining / 24)}天`,
    priority: 'low',
    overdue: false,
    overtimeHours: 0
  }
}

function dueText(date) {
  const diff = daysUntil(date)
  if (!date) return '持续关注'
  if (diff < 0) return `已逾期 ${Math.abs(diff)} 天`
  if (diff === 0) return '今日截止'
  if (diff === 1) return '明日截止'
  return date
}

function bizTypeLabel(actionType) {
  const map = {
    approveDemand: '需求审批',
    assignDemand: '候选人分配',
    screening: '候选人确认',
    arrangeInterview: '面试安排',
    decision: '面试决策',
    submitHr: '提交HR',
    confirmBaseline: '定薪确认',
    openSalaryBoard: '薪酬查看',
    // interviewer
    interviewArrange: '面试安排',
    interviewFeedback: '面试评价',
    interviewDecision: '面试决策',
    // hiring demand progress after handoff
    demandHrProgress: '需求推进中',
    // hr
    hrDemandHandoff: '需求交接',
    hrSalary: '定薪推进',
    hrCollaboration: '协同提醒',
    hrOnboarding: '入职资料',
    hrDemandSync: '渠道同步',
    // vendor
    vendorTask: '补件任务',
    vendorMaterial: '薪资材料',
    vendorResult: '谈薪反馈',
    vendorDemandSync: '需求同步',
    gapAlert: '缺口提醒'
  }
  return map[actionType] || actionType
}

function bizTypeTag(actionType) {
  const map = {
    approveDemand: 'danger',
    assignDemand: 'primary',
    screening: 'info',
    arrangeInterview: 'success',
    decision: 'warning',
    submitHr: 'primary',
    confirmBaseline: 'danger',
    openSalaryBoard: 'info',
    // interviewer
    interviewArrange: 'success',
    interviewFeedback: 'warning',
    interviewDecision: 'danger',
    // hiring demand progress after handoff
    demandHrProgress: 'info',
    // hr
    hrDemandHandoff: 'primary',
    hrSalary: 'warning',
    hrCollaboration: 'info',
    hrOnboarding: 'danger',
    hrDemandSync: 'success',
    // vendor
    vendorTask: 'warning',
    vendorMaterial: 'danger',
    vendorResult: 'success',
    vendorDemandSync: 'info',
    gapAlert: 'danger'
  }
  return map[actionType] || ''
}

function priorityTagType(priority) {
  if (priority === 'high') return 'danger'
  if (priority === 'medium') return 'warning'
  return 'info'
}

function levelTagType(level) {
  if (level === 'danger') return 'danger'
  if (level === 'warning') return 'warning'
  return 'info'
}

function ownerTagType(ownerType) {
  if (ownerType === '部门') return 'danger'
  if (ownerType === 'HR') return 'warning'
  if (ownerType === '面试官') return 'success'
  if (ownerType === '供应商') return 'info'
  if (ownerType === '部门+供应商') return 'danger'
  return ''
}

function workbenchLink(view) {
  return { path: '/role-workbench', query: { view } }
}

function setActiveWorkbench(view) {
  if (!accessibleWorkbenchKeys.value.includes(view)) return
  activeWorkbench.value = view
  if (typeof window !== 'undefined') window.localStorage.setItem(workbenchStorageKey, view)
  router.replace({ path: '/role-workbench', query: { ...route.query, view } }).catch(() => {})
}

function compareByDue(a, b) {
  const priorityOrder = { high: 0, medium: 1, low: 2 }
  const aPriority = priorityOrder[a.priority] ?? 9
  const bPriority = priorityOrder[b.priority] ?? 9
  if (aPriority !== bPriority) return aPriority - bPriority
  return String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'))
}

function stageEnteredAt(app, stage) {
  const row = (app?.stageHistory || []).slice().reverse().find((item) => item.stage === stage)
  return row?.at || null
}

const scopedApplications = computed(() => store.scopedApplications.filter((app) => scopeSet.value.has(demandByApp(app)?.orgUnit)))
const activeDemandCount = computed(() => store.scopedDemands.filter((item) => item.status !== '已关闭').length)
const activeApplicationCount = computed(() => store.scopedApplications.filter((item) => item.stage !== '淘汰').length)
const unassignedCandidateRows = computed(() => {
  return store.scopedCandidates
    .filter((candidate) => scopeSet.value.has(candidate.intakeOrgUnit))
    .filter((candidate) => !store.applications.some((app) => app.candidateId === candidate.id && app.stage !== '淘汰'))
    .map((candidate) => {
      const createdAt = candidate.updatedAt || candidate.createdAt
      const sla = slaStatus(createdAt, 24)
      return {
        key: `candidate-${candidate.id}`,
        candidateId: candidate.id,
        candidateName: candidate.name || '-',
        demandTitle: '待分配需求',
        orgUnit: candidate.intakeOrgUnit || '-',
        sourceLabel: candidate.sourceChannel || '-',
        currentStage: '待分配需求',
        ownerType: '部门',
        ownerLabel: '部门招聘负责人',
        nextAction: sla.overdue ? '已超过 24h 未分配，请立即分派到具体需求' : '请先分派到具体需求，再由需求负责人安排面试或淘汰',
        dueDate: createdAt,
        dueLabel: sla.dueLabel,
        priority: sla.priority,
        actionType: 'assignDemand',
        bucket: currentUserRoles.value.includes('HiringLead') ? 'mine' : 'others',
        sortRank: sla.overdue ? 0 : 1,
        overdue: sla.overdue,
        overtimeHours: sla.overtimeHours,
        slaLimitHours: 24,
        processTime: candidate.updatedAt || candidate.createdAt || new Date().toISOString()
      }
    })
    .sort(compareByDue)
})

const allInterviewRows = computed(() => {
  // 依赖 dataMutationKey 确保面试状态变更（完成面试/录入评价）后视图刷新
  const _key = store.dataMutationKey
  void _key
  return store.scopedApplications
    .flatMap((app) => {
      const candidate = candidateByApp(app)
      const demand = demandByApp(app)
      return (app.interviews || []).map((interview) => ({
        applicationId: app.id,
        interviewId: interview.id,
        candidateName: candidate?.name || '-',
        demandTitle: demand?.title || '-',
        orgUnit: demand?.orgUnit || '-',
        interviewerUserIds: Array.isArray(interview.interviewerUserIds) && interview.interviewerUserIds.length ? [...interview.interviewerUserIds] : (interview.interviewerUserId ? [interview.interviewerUserId] : []),
        interviewerName: (Array.isArray(interview.interviewerUserIds) && interview.interviewerUserIds.length ? interview.interviewerUserIds : (interview.interviewerUserId ? [interview.interviewerUserId] : [])).map(userName).join('、') || '-',
        round: interview.round,
        scheduledAt: interview.scheduledAt,
        appStage: app.stage,
        feedbackStatus: interview.feedbackStatus,
        interviewStatus: interview.status,
        result: interview.result,
        taskStatus: interview.feedbackStatus === '待填写' ? '待录入评价' : interview.status,
        canEvaluate: interview.status === '已完成' && interview.feedbackStatus !== '已提交',
        decisionPending: isInterviewDecisionPending(app, interview),
        summary: interview.summary || ''
      }))
    })
    .sort((a, b) => String(a.scheduledAt).localeCompare(String(b.scheduledAt)))
})

const interviewerFocusRows = computed(() => {
  if (currentUserRoles.value.includes('Interviewer')) {
    return allInterviewRows.value.filter((row) => (Array.isArray(row.interviewerUserIds) ? row.interviewerUserIds : []).includes(store.currentUserId))
  }
  return allInterviewRows.value
})

const pendingInterviewRows = computed(() => interviewerFocusRows.value.filter((row) => row.interviewStatus === '待开始'))
const pendingFeedbackRows = computed(() => interviewerFocusRows.value.filter((row) => row.canEvaluate))
const pendingDecisionRows = computed(() => interviewerFocusRows.value.filter((row) => row.decisionPending))
const interviewerActionRows = computed(() =>
  interviewerFocusRows.value
    .map((row) => ({
      ...row,
      workStatus:
        row.interviewStatus === '待开始'
          ? '待面试'
          : row.canEvaluate
            ? '待录入评价'
            : row.decisionPending
              ? '待确认结论'
              : '已完成'
    }))
    .filter((row) => row.workStatus !== '已完成')
    .sort((a, b) => {
      const rank = { '待确认结论': 0, '待录入评价': 1, '待面试': 2, '已完成': 9 }
      const aRank = rank[rowStatusKey(a.workStatus)] ?? 9
      const bRank = rank[rowStatusKey(b.workStatus)] ?? 9
      if (aRank !== bRank) return aRank - bRank
      return String(a.scheduledAt || '').localeCompare(String(b.scheduledAt || ''))
    })
)

function rowStatusKey(status) {
  return status
}

const hiringCandidateRows = computed(() => {
  return scopedApplications.value
    .map((app) => {
      const candidate = candidateByApp(app)
      const demand = demandByApp(app)
      const salaryCase = salaryCaseMap.value.get(app.id)
      return {
        applicationId: app.id,
        orgUnit: demand?.orgUnit || '-',
        candidateName: candidate?.name || '-',
        demandTitle: demand?.title || '-',
        stage: app.stage,
        sourceLabel: candidate?.sourceChannel || '-',
        nextAction: salaryCase
          ? salaryCase.currentStage
          : app.stage === '通过'
            ? '提交招聘运营定薪'
            : app.stage === '初筛'
              ? '等待用人方初筛'
              : ['一面', '终面'].includes(app.stage)
              ? '推进面试并沉淀反馈'
              : '等待进入初筛'
      }
    })
    .sort((a, b) => {
      const orgCompare = a.orgUnit.localeCompare(b.orgUnit)
      if (orgCompare !== 0) return orgCompare
      const demandCompare = a.demandTitle.localeCompare(b.demandTitle)
      if (demandCompare !== 0) return demandCompare
      return a.candidateName.localeCompare(b.candidateName)
    })
})

const departmentInterviewRows = computed(() => {
  return scopedApplications.value
    .flatMap((app) => {
      const candidate = candidateByApp(app)
      return (app.interviews || []).map((interview) => ({
        applicationId: app.id,
        interviewId: interview.id,
        candidateName: candidate?.name || '-',
        round: interview.round,
        scheduledAt: interview.scheduledAt,
        taskStatus: interview.feedbackStatus === '待填写' ? '待反馈' : interview.status
      }))
    })
    .filter((row) => ['待开始', '待反馈'].includes(row.taskStatus))
    .sort((a, b) => String(a.scheduledAt).localeCompare(String(b.scheduledAt)))
})

const hiringSalaryRows = computed(() => {
  return scopedApplications.value
    .filter((app) => app.stage === '通过')
    .map((app) => {
      const candidate = candidateByApp(app)
      const demand = demandByApp(app)
      const salaryCase = salaryCaseMap.value.get(app.id)
      if (!salaryCase) {
        return {
          applicationId: app.id,
          candidateName: candidate?.name || '-',
          demandTitle: demand?.title || '-',
          employmentType: demand?.employmentIntent || '-',
          currentStage: '待提交HR定薪',
          nextAction: '用人部门领导确认面试结果（评价、分组、建议薪资、用工形式）并提交给 HR',
          action: 'submitHr'
        }
      }
      return {
        applicationId: app.id,
        candidateName: candidate?.name || '-',
        demandTitle: demand?.title || '-',
        employmentType: salaryCase.employmentType,
        currentStage: salaryCase.currentStage,
        nextAction: salaryCase.currentStage === '待领导确认' ? '确认谈薪基准' : '进入定薪总览继续推进',
        action: salaryCase.currentStage === '待领导确认' ? 'confirmBaseline' : 'viewBoard'
      }
    })
    .sort((a, b) => a.candidateName.localeCompare(b.candidateName))
})

const departmentOverviewRows = computed(() => {
  const applicationRows = scopedApplications.value
    .map((app) => {
      const candidate = candidateByApp(app)
      const demand = demandByApp(app)
      const salaryCase = salaryCaseMap.value.get(app.id)
      const currentInterview = (app.interviews || []).find((item) => item.round === app.stage)
      const decisionInterview = (app.interviews || []).find((item) => isInterviewDecisionPending(app, item))
      const common = {
        key: app.id,
        applicationId: app.id,
        candidateName: candidate?.name || '-',
        demandTitle: demand?.title || '-',
        orgUnit: demand?.orgUnit || '-',
        sourceLabel: candidate?.sourceChannel || '-',
        processTime: app.updatedAt || app.createdAt || new Date().toISOString()
      }

      if (decisionInterview) {
        return {
          ...common,
          interviewId: decisionInterview.id,
          currentStage: `${decisionInterview.round}待确认结论`,
          ownerType: '部门',
          ownerLabel: userName(demand?.requesterUserId) || '需求负责人',
          nextAction: '面试评价已提交，请直接确认是否继续推进',
          dueDate: decisionInterview.scheduledAt,
          dueLabel: dueText(decisionInterview.scheduledAt),
          priority: daysUntil(decisionInterview.scheduledAt) <= 0 ? 'high' : 'medium',
          actionType: 'decision',
          bucket: demand?.requesterUserId === store.currentUserId || demand?.recruitmentOwnerUserId === store.currentUserId ? 'mine' : 'others',
          sortRank: 1
        }
      }

      if (['待需求负责人处理', '初筛'].includes(app.stage)) {
        return {
          ...common,
          currentStage: '待需求负责人处理',
          ownerType: '部门',
          ownerLabel: userName(demand?.requesterUserId) || '需求负责人',
          nextAction: '需求负责人确认推进并安排面试',
          dueDate: app.availableDate,
          dueLabel: dueText(app.availableDate),
          priority: daysUntil(app.availableDate) <= 7 ? 'high' : 'medium',
          actionType: 'screening',
          bucket: demand?.requesterUserId === store.currentUserId || demand?.recruitmentOwnerUserId === store.currentUserId ? 'mine' : 'others',
          sortRank: 1
        }
      }

      if (app.stage === '待安排面试') {
        const enteredAt = app.screeningAt || stageEnteredAt(app, '待安排面试') || app.updatedAt
        const sla = slaStatus(enteredAt, 48)
        return {
          ...common,
          currentStage: '待安排面试',
          ownerType: '部门',
          ownerLabel: userName(demand?.requesterUserId) || '需求负责人',
          nextAction: sla.overdue ? '已超过 48h 未安排面试，请立即落实面试官与时间' : '需求负责人需安排面试官、时间和轮次',
          dueDate: enteredAt,
          dueLabel: sla.dueLabel,
          priority: sla.priority,
          actionType: 'arrangeInterview',
          bucket: demand?.requesterUserId === store.currentUserId || demand?.recruitmentOwnerUserId === store.currentUserId ? 'mine' : 'others',
          sortRank: sla.overdue ? 0 : 1,
          overdue: sla.overdue,
          overtimeHours: sla.overtimeHours,
          slaLimitHours: 48
        }
      }

      if (['一面', '终面'].includes(app.stage) && currentInterview) {
        const feedbackPending = currentInterview.status === '已完成' && currentInterview.feedbackStatus !== '已提交'
        const waitingStart = currentInterview.status === '待开始'
        const interviewerIds = Array.isArray(currentInterview.interviewerUserIds) && currentInterview.interviewerUserIds.length ? currentInterview.interviewerUserIds : (currentInterview.interviewerUserId ? [currentInterview.interviewerUserId] : [])
        const isMyInterview = interviewerIds.includes(store.currentUserId)
        const actionType = isMyInterview && feedbackPending ? 'interviewFeedback' : isMyInterview && waitingStart ? 'interviewArrange' : 'openApplication'
        const bucket = isMyInterview ? 'mine' : 'others'
        const nextAction = isMyInterview && feedbackPending
          ? '面试已结束，请录入结构化评价'
          : isMyInterview && waitingStart
            ? '我的面试待开始，完成后需录入评价'
            : waitingStart
              ? '等待面试按计划开始并完成反馈'
              : '等待面试官补充并提交结构化评价'
        return {
          ...common,
          interviewId: currentInterview.id,
          candidateName: candidate?.name || '-',
          demandTitle: demand?.title || '-',
          orgUnit: demand?.orgUnit || '-',
          currentStage: waitingStart ? `${currentInterview.round}待开始` : `${currentInterview.round}待反馈`,
          ownerType: '面试官',
          ownerLabel: interviewerIds.map(userName).join('、') || '-',
          nextAction,
          dueDate: currentInterview.scheduledAt,
          dueLabel: dueText(currentInterview.scheduledAt),
          priority: feedbackPending || daysUntil(currentInterview.scheduledAt) <= 0 ? 'high' : 'medium',
          actionType,
          bucket,
          sortRank: isMyInterview && feedbackPending ? 0 : 1
        }
      }

      if (app.stage === '通过') {
        if (!salaryCase || salaryCase.currentStage === '待提交HR定薪') {
          return {
            ...common,
            currentStage: '通过待发起定薪',
            ownerType: '部门',
            ownerLabel: '用人部门',
            nextAction: '补齐建议薪资并直接提交给 HR',
            dueDate: app.availableDate,
            dueLabel: dueText(app.availableDate),
            priority: daysUntil(app.availableDate) <= 2 ? 'high' : 'medium',
            actionType: 'submitHr',
            bucket: 'mine',
            sortRank: 0
          }
        }

        if (salaryCase.currentStage === '待领导确认') {
          return {
            ...common,
            caseId: salaryCase.id,
            currentStage: salaryCase.currentStage,
            ownerType: '部门',
            ownerLabel: '部门负责人',
            nextAction: '确认谈薪基准后继续流转到后续协同',
            dueDate: salaryCase.dueDate,
            dueLabel: dueText(salaryCase.dueDate),
            priority: daysUntil(salaryCase.dueDate) <= 1 ? 'high' : 'medium',
            actionType: 'confirmBaseline',
            bucket: 'mine',
            sortRank: 0,
            processTime: salaryCase.updatedAt || common.processTime
          }
        }

        if (salaryCase.currentStage === '待HR定薪' || salaryCase.currentStage === '待同步供应商') {
          return {
            ...common,
            caseId: salaryCase.id,
            currentStage: salaryCase.currentStage,
            ownerType: 'HR',
            ownerLabel: 'HR',
            nextAction: salaryCase.currentStage === '待HR定薪' ? '等待招聘运营完成定薪方案' : '等待招聘运营同步给供应商',
            dueDate: salaryCase.dueDate,
            dueLabel: dueText(salaryCase.dueDate),
            priority: daysUntil(salaryCase.dueDate) <= 1 ? 'high' : 'medium',
            actionType: 'openSalaryBoard',
            salaryBoardQuery: { q: candidate?.name || salaryCase.id },
            bucket: 'others',
            sortRank: 2,
            processTime: salaryCase.updatedAt || common.processTime
          }
        }

        if (salaryCase.currentStage === 'HR谈薪中' || salaryCase.currentStage === '供应商谈薪中' || salaryCase.currentStage === '谈薪失败待重议' || salaryCase.currentStage === '待候选人确认') {
          return {
            ...common,
            caseId: salaryCase.id,
            currentStage: salaryCase.currentStage,
            ownerType: ['HR谈薪中', '待候选人确认'].includes(salaryCase.currentStage) ? 'HR' : '供应商',
            ownerLabel: ['HR谈薪中', '待候选人确认'].includes(salaryCase.currentStage) ? '招聘运营 / 录用协同' : vendorName(salaryCase.vendorId),
            nextAction: salaryCase.currentStage === '谈薪失败待重议' ? '等待供应商反馈后决定是否重议' : salaryCase.note || '等待谈薪反馈',
            dueDate: salaryCase.dueDate,
            dueLabel: dueText(salaryCase.dueDate),
            priority: daysUntil(salaryCase.dueDate) <= 1 ? 'high' : 'medium',
            actionType: 'openSalaryBoard',
            salaryBoardQuery: { q: candidate?.name || salaryCase.id },
            bucket: 'others',
            sortRank: 3,
            processTime: salaryCase.updatedAt || common.processTime
          }
        }
      }

      return {
        ...common,
        currentStage: app.stage,
        ownerType: 'HR',
        ownerLabel: '招聘运营 / 招聘',
        nextAction: '等待招聘流程继续推进',
        dueDate: app.availableDate,
        dueLabel: dueText(app.availableDate),
        priority: daysUntil(app.availableDate) <= 2 ? 'medium' : 'low',
        actionType: 'openApplication',
        bucket: 'others',
        sortRank: 4
      }
    })
    .filter((row) => row && row.currentStage !== '淘汰')
    .sort((a, b) => String(b.processTime || '').localeCompare(String(a.processTime || '')))
  const demandTodoRows = []

  store.scopedDemands
    .filter((d) => d.status === '待审批')
    .forEach((d) => {
      demandTodoRows.push({
        id: `demand-todo-approve-${d.id}`,
        candidateName: '-',
        orgUnit: d.orgUnit || '-',
        demandTitle: d.title,
        demandId: d.id,
        currentStage: '待审批',
        ownerType: 'mine',
        ownerLabel: '用人部门',
        nextAction: '需求审批通过后进入交接流程',
        dueDate: d.targetStartDate,
        dueLabel: dueText(d.targetStartDate),
        priority: daysUntil(d.targetStartDate) <= 2 ? 'high' : 'medium',
        actionType: 'approveDemand',
        bucket: 'mine',
        sortRank: 0,
        processTime: d.updatedAt || new Date().toISOString()
      })
    })

  // 审批通过后自动转交HR，需求进入 HR处理中 / 招聘中，用人部门在"全部推进"中仍可见
  const demandHrProcessingRows = []
  store.scopedDemands
    .filter((d) => d.status === '进行中' && ['HR处理中', '招聘中'].includes(d.handoffStage || ''))
    .forEach((d) => {
      const isHrProcessing = d.handoffStage === 'HR处理中'
      demandHrProcessingRows.push({
        id: `demand-hr-progress-${d.id}`,
        candidateName: '-',
        orgUnit: d.orgUnit || '-',
        demandTitle: d.title,
        demandId: d.id,
        currentStage: isHrProcessing ? 'HR处理中' : '招聘中',
        ownerType: 'HR',
        ownerLabel: '招聘运营',
        nextAction: isHrProcessing ? 'HR正在发布招聘渠道并同步外包单位' : '招聘进行中，等待候选人应聘',
        dueDate: d.targetStartDate,
        dueLabel: dueText(d.targetStartDate),
        priority: 'medium',
        actionType: 'demandHrProgress',
        bucket: 'others',
        sortRank: 1,
        processTime: d.updatedAt || new Date().toISOString()
      })
    })

  // 管线缺口预警：进行中的需求如需继续收集简历则提醒
  const gapRows = store.demandPipelineSnapshot
    .filter((snap) => snap.needsResumes)
    .map((snap) => ({
      id: `gap-dept-${snap.demandId}`,
      applicationId: null,
      candidateName: '-',
      demandTitle: snap.demandTitle,
      demandId: snap.demandId,
      orgUnit: snap.orgUnit,
      currentStage: `缺口提醒`,
      ownerType: '部门',
      ownerLabel: userName(snap.recruitmentOwnerUserId) || '招聘负责人',
      nextAction: `需求 ${snap.headcount} 人，候选人 ${snap.totalCandidates} 人，面试通过 ${snap.pipelineCount} 人、已入职 ${snap.onboardedCount} 人，仍需 ${snap.gap} 人，请继续收集简历`,
      dueLabel: '',
      priority: snap.gap >= 2 ? 'high' : 'medium',
      actionType: 'gapAlert',
      bucket: snap.requesterUserId === store.currentUserId || snap.recruitmentOwnerUserId === store.currentUserId ? 'mine' : 'others',
      sortRank: 0,
      processTime: snap.updatedAt || new Date().toISOString()
    }))

  return [...gapRows, ...demandTodoRows, ...demandHrProcessingRows, ...unassignedCandidateRows.value, ...applicationRows]
    .sort((a, b) => String(b.processTime || '').localeCompare(String(a.processTime || '')))
})

const departmentOverviewMineCount = computed(() => departmentOverviewRows.value.filter((row) => row.bucket === 'mine').length)
const assignOverdueCount = computed(() => unassignedCandidateRows.value.filter((row) => row.overdue).length)
const arrangeOverdueCount = computed(() => departmentOverviewRows.value.filter((row) => row.actionType === 'arrangeInterview' && row.overdue).length)
const filteredDepartmentOverviewRows = computed(() => {
  if (hiringOverviewFilter.value === 'mine') return departmentOverviewRows.value.filter((row) => row.bucket === 'mine')
  return departmentOverviewRows.value
})
const departmentOverviewEmptyText = computed(() => {
  if (hiringOverviewFilter.value === 'mine') {
    const othersCount = departmentOverviewRows.value.filter((row) => row.bucket === 'others').length
    if (othersCount > 0) return `当前仅展示待我处理，可切换到“全部推进”查看另外 ${othersCount} 条事项`
  }
  return '当前筛选下暂无事项'
})
const departmentOverviewSummaryCards = computed(() => {
  const base = hiringOverviewFilter.value === 'mine'
    ? departmentOverviewRows.value.filter((row) => row.bucket === 'mine')
    : departmentOverviewRows.value
  return [
    {
      label: '待审批需求',
      value: base.filter((row) => row.actionType === 'approveDemand').length,
      emphasis: base.some((row) => row.actionType === 'approveDemand') ? 'danger' : '',
      meta: '需求待审批，通过后进入交接流程'
    },
    {
      label: '待分配需求',
      value: base.filter((row) => row.actionType === 'assignDemand').length,
      emphasis: base.some((row) => row.actionType === 'assignDemand') ? 'danger' : '',
      meta: '候选人已录入，待分派到具体需求'
    },
    {
      label: '待需求负责人处理',
      value: base.filter((row) => row.actionType === 'screening').length,
      emphasis: base.some((row) => row.actionType === 'screening') ? 'warning' : '',
      meta: '已分配到需求，待安排面试或淘汰'
    },
    {
      label: '待安排面试',
      value: base.filter((row) => row.actionType === 'arrangeInterview').length,
      emphasis: base.some((row) => row.actionType === 'arrangeInterview') ? 'warning' : '',
      meta: '已确认推进，待安排面试官和时间'
    },
    {
      label: '待确认结论',
      value: base.filter((row) => row.actionType === 'decision').length,
      emphasis: base.some((row) => row.actionType === 'decision') ? 'warning' : '',
      meta: '评价已提交，待确认是否继续推进'
    },
    {
      label: '待提交招聘运营定薪',
      value: base.filter((row) => row.actionType === 'submitHr').length,
      emphasis: base.some((row) => row.actionType === 'submitHr') ? 'warning' : '',
      meta: '终面通过后，由部门发起定薪'
    },
    {
      label: '需补充简历',
      value: base.filter((row) => row.actionType === 'gapAlert').length,
      emphasis: base.some((row) => row.actionType === 'gapAlert') ? 'danger' : '',
      meta: '需求人数未满，需继续收集候选人简历'
    },
    {
      label: '等待他人处理',
      value: base.filter((row) => row.bucket === 'others').length,
      emphasis: '',
      meta: 'HR、面试官或供应商正在推进'
    }
  ]
})

const hrSalaryRows = computed(() => {
  return store.salaryCases
    .map((item) => {
      const app = store.applicationById(item.applicationId)
      const candidate = candidateByApp(app)
      return {
        ...item,
        candidateName: candidate?.name || '-',
        requestedSalary: item.requestedSalary || '-'
      }
    })
    .filter((item) => ['待HR定薪', '待领导确认', '待同步供应商', '供应商谈薪中', 'HR谈薪中', '待候选人确认', '谈薪失败待重议'].includes(item.currentStage))
})

const hrCollaborationRows = computed(() => {
  const vendorRows = store.vendorTasks
    .filter((item) => item.status !== '已完成')
    .map((item) => ({
      id: item.id,
      type: '供应商',
      title: `${vendorName(item.vendorId)}：${item.title}`,
      status: item.status,
      link: workbenchLink('vendor')
    }))
  const packageRows = store.scopedOnboardingPackages
    .filter((item) => ['待补件', '待审核'].includes(item.packageStatus))
    .map((item) => ({
      id: item.id,
      type: '资料包',
      title: `资料包 ${item.id} ${item.packageStatus}`,
      status: item.packageStatus,
      link: { path: `/onboarding/${item.id}` }
    }))
  return [...vendorRows, ...packageRows].slice(0, 8)
})

const vendorTaskRows = computed(() =>
  store.vendorTasks
    .map((item) => ({
      ...item,
      vendorName: vendorName(item.vendorId)
    }))
    .sort((a, b) => String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31')))
)

const vendorMaterialRows = computed(() => {
  const vendorId = store.currentUserVendorId
  return store.salaryCases
    .filter((item) => item.vendorId)
    .filter((item) => !vendorId || item.vendorId === vendorId)
    .map((item) => {
      // 使用非 scope 版本的查找，定薪单可见性由 salaryCase.vendorId 决定
      const app = store.applicationById(item.applicationId)
      const demand = app ? store.demandById(app.demandId) : null
      const candidate = app ? store.candidateById(app.candidateId) : null
      return {
        ...item,
        caseId: item.id,
        candidateName: candidate?.name || '-',
        demandTitle: demand?.title || '-',
        vendorName: vendorName(item.vendorId),
        attachmentsText: (item.attachments || []).length ? item.attachments.join('、') : '暂无附件'
      }
    })
})

const vendorResultRows = computed(() =>
  vendorMaterialRows.value.filter((item) => ['待同步供应商', '供应商谈薪中', '待候选人确认', '谈薪失败待重议'].includes(item.currentStage))
)

const vendorDemandSyncRows = computed(() => {
  const vendorId = store.currentUserVendorId
  if (!vendorId) return []
  return store.scopedDemands
    .map((d) => {
      const syncRow = (d.vendorSyncs || []).find((row) => row.vendorId === vendorId)
      if (!syncRow) return null
      return {
        demandId: d.id,
        demandTitle: d.title,
        orgUnit: d.orgUnit || '-',
        syncStatus: syncRow.status,
        syncedAt: syncRow.syncedAt ? syncRow.syncedAt.slice(0, 10) : null
      }
    })
    .filter(Boolean)
})

const onboardingPackageRows = computed(() => {
  return store.scopedOnboardingPackages.map((pkg) => {
    const offer = store.scopedOfferById(pkg.offerId)
    const app = offer ? store.scopedApplicationById(offer.applicationId) : null
    const candidate = app ? store.candidateById(app.candidateId) : null
    return {
      ...pkg,
      candidateName: candidate?.name || '-'
    }
  })
})

function onboardingPkgType(status) {
  if (status === '已入职' || status === '已通过') return 'success'
  if (status === '待审核') return 'warning'
  if (status === '入职失败') return 'danger'
  return 'info'
}

const globalSummaryCards = computed(() => [
  {
    label: '在招需求',
    value: activeDemandCount.value,
    meta: '',
    onClick: () => go({ path: '/demands' })
  },
  {
    label: '推进中候选人',
    value: activeApplicationCount.value,
    meta: '覆盖初筛、一面、终面、通过和录用前各阶段',
    onClick: () => go({ path: '/candidates' })
  },
  {
    label: '待推进面试',
    value: allInterviewRows.value.filter((row) => ['待开始', '待录入评价'].includes(row.taskStatus)).length,
    emphasis: 'warning',
    meta: '包括待开始面试与已结束待录入评价'
  },
  {
    label: '定薪协同中',
    value: store.salaryCases.filter((item) => ['待HR定薪', '待领导确认', '待同步供应商', '供应商谈薪中'].includes(item.currentStage)).length,
    emphasis: 'warning',
    meta: '只保留需要跨角色推进的定薪阶段',
    onClick: () => (canAccessSalaryOverview.value ? go({ path: '/salary-board' }) : null)
  },
  {
    label: '供应商待办',
    value: store.vendorTasks.filter((item) => item.status !== '已完成').length,
    meta: '补件、薪资流水、谈薪反馈统一汇总',
    onClick: () => go(workbenchLink('vendor'))
  },
  {
    label: '高优先风险',
    value: riskRows.value.length,
    emphasis: 'danger',
    meta: '首页只保留最值得立即处理的异常'
  }
])

const aggregatedTodoRows = computed(() => {
  const rows = []

  store.scopedDemands
    .filter((item) => item.status === '待审批')
    .forEach((item) => {
      rows.push({
        id: `todo-demand-${item.id}`,
        title: `审批需求 ${item.id}（${item.title}）`,
        type: '需求审批',
        roleLabel: '用人部门',
        status: item.status,
        dueDate: item.targetStartDate,
        dueText: dueText(item.targetStartDate),
        priority: daysUntil(item.targetStartDate) <= 2 ? 'high' : 'medium',
        link: { path: `/demands/${item.id}` },
        actionLabel: '审批'
      })
    })

  store.scopedDemands.forEach((item) => {
    ;(item.vendorSyncs || [])
      .filter((row) => ['待同步', '未启用', '已暂停'].includes(row.status))
      .forEach((row) => {
        rows.push({
          id: `todo-demand-vendor-${item.id}-${row.vendorId}`,
          title: `同步需求 ${item.id} 给 ${vendorName(row.vendorId)}`,
          type: '供应商协同',
          roleLabel: userName(item.hrOwnerUserId) || '招聘运营',
          status: row.status,
          dueDate: item.targetStartDate,
          dueText: dueText(item.targetStartDate),
          priority: daysUntil(item.targetStartDate) <= 2 ? 'high' : 'medium',
          link: { path: `/demands/${item.id}` },
          actionLabel: '同步'
        })
      })
  })

  unassignedCandidateRows.value.forEach((item) => {
    rows.push({
      id: `todo-assign-${item.candidateId}`,
      title: `${item.candidateName} 待分配需求`,
      type: '候选人分配',
      roleLabel: item.orgUnit || '用人部门',
      status: item.currentStage,
      dueDate: item.dueDate,
      dueText: item.dueLabel,
      priority: item.priority,
      link: { path: `/candidates/${item.candidateId}` },
      actionLabel: '分配'
    })
  })

  scopedApplications.value
    .filter((item) => item.stage === '待需求负责人处理')
    .forEach((item) => {
      const candidate = candidateByApp(item)
      const demand = demandByApp(item)
      rows.push({
        id: `todo-screening-${item.id}`,
        title: `${candidate?.name || item.id} 待需求负责人确认`,
        type: '部门确认',
        roleLabel: userName(demand?.requesterUserId) || demand?.orgUnit || '需求负责人',
        status: item.screeningStatus || item.stage,
        dueDate: item.availableDate,
        dueText: dueText(item.availableDate),
        priority: daysUntil(item.availableDate) <= 7 ? 'high' : 'medium',
        link: { path: `/applications/${item.id}` },
        actionLabel: '确认'
      })
    })

  scopedApplications.value
    .filter((item) => item.stage === '待安排面试')
    .forEach((item) => {
      const candidate = candidateByApp(item)
      const demand = demandByApp(item)
      const enteredAt = item.screeningAt || stageEnteredAt(item, '待安排面试') || item.updatedAt
      const sla = slaStatus(enteredAt, 48)
      rows.push({
        id: `todo-arrange-${item.id}`,
        title: `${candidate?.name || item.id} ${sla.overdue ? '安排面试已超时' : '待安排面试'}`,
        type: '面试安排',
        roleLabel: userName(demand?.requesterUserId) || demand?.orgUnit || '需求负责人',
        status: item.stage,
        dueDate: enteredAt,
        dueText: sla.dueLabel,
        priority: sla.priority,
        link: { path: `/applications/${item.id}` },
        actionLabel: '安排'
      })
    })

  allInterviewRows.value
    .filter((row) => ['待开始', '待录入评价'].includes(row.taskStatus))
    .forEach((row) => {
      rows.push({
        id: `todo-interview-${row.interviewId}`,
        title: `${row.candidateName} ${row.round} ${row.taskStatus}`,
        type: '面试推进',
        roleLabel: row.interviewerName,
        status: row.taskStatus,
        dueDate: row.scheduledAt,
        dueText: dueText(row.scheduledAt),
        priority: row.taskStatus === '待录入评价' || daysUntil(row.scheduledAt) <= 0 ? 'high' : 'medium',
        link: { path: `/applications/${row.applicationId}` },
        actionLabel: row.canEvaluate ? '评价' : '查看'
      })
    })

  store.salaryCases
    .filter((item) => ['待提交HR定薪', '待HR定薪', '待领导确认', '待同步供应商'].includes(item.currentStage))
    .forEach((item) => {
      const app = store.applicationById(item.applicationId)
      const candidate = candidateByApp(app)
      rows.push({
        id: `todo-salary-${item.id}`,
        title: `${candidate?.name || item.id} ${item.currentStage}`,
        type: '定薪协同',
        roleLabel: item.currentStage === '待提交HR定薪' ? '用人部门' : item.currentStage === '待HR定薪' ? '招聘运营' : '跨角色',
        status: item.syncStatus || item.currentStage,
        dueDate: item.dueDate,
        dueText: dueText(item.dueDate),
        priority: daysUntil(item.dueDate) <= 0 ? 'high' : 'medium',
        link: canAccessSalaryOverview.value ? { path: '/salary-board', query: { q: candidate?.name || item.id } } : { path: `/applications/${item.applicationId}` },
        actionLabel: '处理'
      })
    })

  store.vendorTasks
    .filter((item) => item.status !== '已完成')
    .forEach((item) => {
      rows.push({
        id: `todo-vendor-${item.id}`,
        title: item.title,
        type: '供应商协同',
        roleLabel: vendorName(item.vendorId),
        status: item.status,
        dueDate: item.dueDate,
        dueText: dueText(item.dueDate),
        priority: daysUntil(item.dueDate) <= 1 ? 'high' : 'medium',
        link: workbenchLink('vendor'),
        actionLabel: '查看'
      })
    })

  // 录用单待审批 — HR/领导
  store.scopedOffers
    .filter((o) => o.status === '待审批')
    .forEach((o) => {
      const app = store.scopedApplicationById(o.applicationId)
      const candidate = app ? candidateByApp(app) : null
      const createdAt = o.createdAt || o.updatedAt
      rows.push({
        id: `todo-offer-approve-${o.id}`,
        title: `录用单 ${o.id}（${candidate?.name || '候选人'}）待审批`,
        type: '录用审批',
        roleLabel: 'HR / 部门领导',
        status: '待审批',
        dueDate: createdAt,
        dueText: dueText(createdAt),
        priority: daysSince(createdAt) >= 2 ? 'high' : 'medium',
        link: { path: `/offers/${o.id}` },
        actionLabel: '审批'
      })
    })

  // 录用单待接受 — HR 确认候选人是否接受
  store.scopedOffers
    .filter((o) => o.status === '待接受')
    .forEach((o) => {
      const app = store.scopedApplicationById(o.applicationId)
      const candidate = app ? candidateByApp(app) : null
      const updatedAt = o.updatedAt
      rows.push({
        id: `todo-offer-accept-${o.id}`,
        title: `录用单 ${o.id}（${candidate?.name || '候选人'}）待确认接受`,
        type: '录用确认',
        roleLabel: 'HR',
        status: '待接受',
        dueDate: updatedAt,
        dueText: dueText(updatedAt),
        priority: daysSince(updatedAt) >= 5 ? 'high' : 'medium',
        link: { path: `/offers/${o.id}` },
        actionLabel: '确认'
      })
    })

  store.scopedOnboardingPackages
    .filter((item) => ['待补件', '待审核'].includes(item.packageStatus))
    .forEach((item) => {
      rows.push({
        id: `todo-package-${item.id}`,
        title: `资料包 ${item.id} ${item.packageStatus}`,
        type: '入职资料',
        roleLabel: '招聘运营 / 供应商',
        status: item.packageStatus,
        dueDate: '',
        dueText: '持续关注',
        priority: item.packageStatus === '待审核' ? 'medium' : 'low',
        link: { path: `/onboarding/${item.id}` },
        actionLabel: '查看'
      })
    })

  return rows.sort(compareByDue).slice(0, 8)
})

// 需求待办已合并到 departmentOverviewRows 中，不再单独展示待办审批卡片

const riskRows = computed(() => {
  const items = store.dashboardRisks.map((item) => ({
    ...item,
    roleLabel: item.type
  }))

  unassignedCandidateRows.value
    .filter((row) => row.overdue)
    .forEach((row) => {
      items.push({
        id: `risk-assign-${row.candidateId}`,
        level: 'danger',
        type: '分配SLA',
        orgUnit: row.orgUnit,
        title: `${row.candidateName} 已超过 24h 未分配需求`,
        link: { path: `/candidates/${row.candidateId}` }
      })
    })

  departmentOverviewRows.value
    .filter((row) => row.actionType === 'arrangeInterview' && row.overdue)
    .forEach((row) => {
      items.push({
        id: `risk-arrange-${row.applicationId}`,
        level: 'danger',
        type: '安排SLA',
        orgUnit: row.orgUnit,
        title: `${row.candidateName} 已超过 48h 未安排面试`,
        link: { path: `/applications/${row.applicationId}` }
      })
    })

  allInterviewRows.value
    .filter((row) => row.canEvaluate && row.scheduledAt < todayValue())
    .forEach((row) => {
      items.push({
        id: `risk-interview-${row.interviewId}`,
        level: 'danger',
        type: '面试反馈',
        orgUnit: row.orgUnit,
        title: `${row.candidateName} ${row.round} 已结束仍未提交评价`,
        link: { path: `/applications/${row.applicationId}` }
      })
    })

  store.salaryCases
    .filter((item) => ['待HR定薪', '待领导确认', '待同步供应商'].includes(item.currentStage))
    .filter((item) => daysUntil(item.dueDate) <= 1)
    .forEach((item) => {
      const app = store.applicationById(item.applicationId)
      const candidate = candidateByApp(app)
      items.push({
        id: `risk-salary-${item.id}`,
        level: daysUntil(item.dueDate) < 0 ? 'danger' : 'warning',
        type: '定薪',
        orgUnit: demandByApp(app)?.orgUnit || '-',
        title: `${candidate?.name || item.id} ${item.currentStage} 临近截止`,
        link: canAccessSalaryOverview.value ? { path: '/salary-board', query: { q: candidate?.name || item.id } } : { path: `/applications/${item.applicationId}` }
      })
    })

  store.vendorTasks
    .filter((item) => item.status !== '已完成' && daysUntil(item.dueDate) <= 1)
    .forEach((item) => {
      items.push({
        id: `risk-vendor-${item.id}`,
        level: daysUntil(item.dueDate) < 0 ? 'danger' : 'warning',
        type: '供应商',
        orgUnit: vendorName(item.vendorId),
        title: `${item.title} ${daysUntil(item.dueDate) < 0 ? '已逾期' : '即将到期'}`,
        link: workbenchLink('vendor')
      })
    })

  return items
    .sort((a, b) => {
      const rank = { danger: 0, warning: 1, info: 2 }
      const aRank = rank[a.level] ?? 9
      const bRank = rank[b.level] ?? 9
      if (aRank !== bRank) return aRank - bRank
      return String(a.title || '').localeCompare(String(b.title || ''))
    })
    .slice(0, 8)
})

const roleOverviewCards = computed(() => [
  {
    key: 'hiring',
    title: '用人部门',
    desc: '从岗位补员和候选人推进视角看结果与卡点。',
    actionText: '查看部门焦点',
    metrics: [
      { label: '在招需求', value: activeDemandCount.value },
      { label: '待分配需求', value: departmentOverviewRows.value.filter((row) => row.actionType === 'assignDemand').length, emphasis: 'danger' },
      { label: '分配已超时', value: assignOverdueCount.value, emphasis: assignOverdueCount.value ? 'danger' : '' },
      { label: '安排已超时', value: arrangeOverdueCount.value, emphasis: arrangeOverdueCount.value ? 'danger' : '' }
    ]
  },
  {
    key: 'interviewer',
    title: '面试官',
    desc: '从面试执行和评价回填视角看时效与质量。',
    actionText: '查看面试焦点',
    metrics: [
      { label: '今日面试', value: allInterviewRows.value.filter((row) => row.scheduledAt === todayValue()).length },
      { label: '待录入评价', value: allInterviewRows.value.filter((row) => row.canEvaluate).length, emphasis: 'warning' },
      { label: '逾期未填', value: allInterviewRows.value.filter((row) => row.canEvaluate && row.scheduledAt < todayValue()).length, emphasis: 'danger' }
    ]
  },
  {
    key: 'hr',
    title: '招聘运营',
    desc: '从定薪推进和跨角色协同视角看流程堵点。',
    actionText: '查看招聘运营焦点',
    metrics: [
      { label: '待招聘运营定薪', value: store.salaryCases.filter((item) => item.currentStage === '待HR定薪').length, emphasis: 'warning' },
      { label: '待领导确认', value: store.salaryCases.filter((item) => item.currentStage === '待领导确认').length, emphasis: 'danger' },
      { label: '资料待审核', value: store.scopedOnboardingPackages.filter((item) => item.packageStatus === '待审核').length }
    ]
  },
  {
    key: 'vendor',
    title: '供应商',
    desc: '从补件、材料上传和谈薪反馈视角看协同透明度。',
    actionText: '查看供应商焦点',
    metrics: [
      { label: '待处理任务', value: store.vendorTasks.filter((item) => item.status !== '已完成').length, emphasis: 'warning' },
      { label: '待上传流水', value: vendorMaterialRows.value.filter((row) => row.salaryProofStatus !== '已上传').length, emphasis: 'danger' },
      { label: '谈薪进行中', value: vendorResultRows.value.filter((row) => row.currentStage === '供应商谈薪中').length }
    ]
  }
].filter((item) => accessibleWorkbenchKeys.value.includes(item.key)))

const quickActions = computed(() => {
  if (activeWorkbench.value === 'hiring') {
    const rows = [
      { label: '需求列表', link: { path: '/demands' } },
      { label: '候选人池', link: { path: '/candidates' } }
    ]
    if (canAccessSalaryOverview.value) rows.push({ label: '定薪总览', link: { path: '/salary-board' } })
    return rows
  }
  if (activeWorkbench.value === 'interviewer') {
    return [{ label: '候选人池', link: { path: '/candidates' } }]
  }
  if (activeWorkbench.value === 'hr') {
    const rows = [
      { label: '供应商视角', link: workbenchLink('vendor') }
    ]
    if (canAccessSalaryOverview.value) rows.unshift({ label: '定薪总览', link: { path: '/salary-board' } })
    return rows
  }
  const rows = canAccessSalaryOverview.value ? [{ label: '定薪总览', link: { path: '/salary-board' } }] : []
  rows.unshift({ label: '录入候选人', link: { path: '/candidates', query: { autoCreate: 'true' } } })
  if (accessibleWorkbenchKeys.value.includes('hr')) rows.unshift({ label: '招聘运营视角', link: workbenchLink('hr') })
  return rows
})

function go(target) {
  router.push(target)
}

// 工作台行点击导航：按 actionType 映射到对应详情页
function rowLink(row) {
  if (!row) return null
  // 已完成记录导航
  if (row.completedType) {
    if (row.completedType === 'demandClosed' && row.demandId) return { path: `/demands/${row.demandId}` }
    if ((row.completedType === 'eliminated' || row.completedType === 'onboarded') && row.applicationId) return { path: `/applications/${row.applicationId}` }
    if (row.completedType === 'salarySettled' && row.caseId) return { path: `/salary-board/${row.caseId}` }
    if (row.completedType === 'packageCompleted' && row.refId) return { path: `/onboarding/${row.refId}` }
    if (row.completedType === 'taskCompleted' && row.refId) return { path: '/vendor-tasks', query: { tab: 'tasks' } }
    if (row.applicationId) return { path: `/applications/${row.applicationId}` }
    if (row.demandId) return { path: `/demands/${row.demandId}` }
    return null
  }
  if (['confirmBaseline', 'openSalaryBoard', 'hrSalary'].includes(row.actionType)) {
    if (row.caseId) return { path: `/salary-board/${row.caseId}` }
    return { path: '/salary-board', query: row.salaryBoardQuery || {} }
  }
  if (row.actionType === 'hrOnboarding' && row.refId) return { path: `/onboarding/${row.refId}` }
  if (row.actionType === 'vendorTask') return { path: '/vendor-tasks', query: { tab: 'tasks', caseId: row.caseId } }
  if (row.actionType === 'vendorMaterial') return { path: '/vendor-tasks', query: { tab: 'materials', caseId: row.caseId } }
  if (row.actionType === 'vendorResult') return { path: '/vendor-tasks', query: { tab: 'results', caseId: row.caseId } }
  if (row.actionType === 'gapAlert') return { path: '/candidates', query: { autoCreate: 'true', demandId: row.demandId } }
  if (row.actionType === 'assignDemand' && row.candidateId) return { path: `/candidates/${row.candidateId}` }
  if (['screening', 'arrangeInterview', 'decision', 'submitHr', 'openApplication', 'interviewArrange', 'interviewFeedback', 'interviewDecision', 'demandHrProgress'].includes(row.actionType) || row.applicationId) {
    if (row.applicationId) return { path: `/applications/${row.applicationId}` }
    if (row.demandId) return { path: `/demands/${row.demandId}` }
  }
  if (row.applicationId) return { path: `/applications/${row.applicationId}` }
  if (row.demandId) return { path: `/demands/${row.demandId}` }
  if (row.link) return row.link
  return null
}

function handleRowClick(row) {
  const target = rowLink(row)
  if (!target) return
  router.push(target).catch((err) => {
    // 路由守卫拦截或重复导航时静默处理
    if (err && err.name !== 'NavigationDuplicated' && !String(err).includes('redirected')) {
      console.warn('工作台导航失败:', err)
    }
  })
}

// HR工作台 - 需求交接（保留兼容）
const hrDemandHandoffRows = computed(() => {
  return store.scopedDemands
    .filter((d) => d.status === '进行中' && d.handoffStage === 'HR处理中')
    .map((d) => ({
      demandId: d.id,
      demandTitle: d.title,
      orgUnit: d.orgUnit || '-',
      currentStage: 'HR处理中',
      dueLabel: dueText(d.targetStartDate),
      priority: daysUntil(d.targetStartDate) <= 2 ? 'high' : 'medium'
    }))
})

// ==================== 面试官推进总览 ====================
const interviewerOverviewRows = computed(() => {
  const rows = []
  const currentUserId = store.currentUserId

  allInterviewRows.value.forEach((row) => {
    const app = store.scopedApplicationById(row.applicationId)
    const demand = app ? store.scopedDemandById(app.demandId) : null
    const common = {
      applicationId: row.applicationId,
      interviewId: row.interviewId,
      candidateName: row.candidateName || '-',
      orgUnit: demand?.orgUnit || row.orgUnit || '-',
      demandTitle: demand?.title || row.demandTitle || '-',
      dueDate: row.scheduledAt,
      dueLabel: dueText(row.scheduledAt),
      priority: row.taskStatus === '待录入评价' || daysUntil(row.scheduledAt) <= 0 ? 'high' : 'medium',
      processTime: app?.updatedAt || row.updatedAt || new Date().toISOString()
    }

    if (row.taskStatus === '待开始') {
      rows.push({
        ...common,
        id: `iv-over-${row.interviewId}-start`,
        currentStage: `${row.round}待开始`,
        ownerType: '面试官',
        ownerLabel: row.interviewerName || '面试官',
        nextAction: `等待 ${row.round} 按计划开始`,
        actionType: 'interviewArrange',
        bucket: (Array.isArray(row.interviewerUserIds) ? row.interviewerUserIds : []).includes(currentUserId) ? 'mine' : 'others',
        sortRank: 0
      })
    } else if (row.taskStatus === '待录入评价') {
      rows.push({
        ...common,
        id: `iv-over-${row.interviewId}-feedback`,
        currentStage: `${row.round}待反馈`,
        ownerType: '面试官',
        ownerLabel: row.interviewerName || '面试官',
        nextAction: '面试已结束，请录入结构化评价',
        actionType: 'interviewFeedback',
        bucket: (Array.isArray(row.interviewerUserIds) ? row.interviewerUserIds : []).includes(currentUserId) ? 'mine' : 'others',
        sortRank: 0
      })
    }

    if (isInterviewDecisionPending(app, (app?.interviews || []).find((iv) => iv.id === row.interviewId))) {
      const interview = (app?.interviews || []).find((iv) => iv.id === row.interviewId)
      rows.push({
        ...common,
        id: `iv-over-${row.interviewId}-decision`,
        currentStage: `${row.round}待确认结论`,
        ownerType: '部门',
        ownerLabel: '用人部门',
        nextAction: '评价已提交，需确认是否推进下一轮、保留或淘汰',
        actionType: 'interviewDecision',
        bucket: demand?.requesterUserId === currentUserId || demand?.recruitmentOwnerUserId === currentUserId ? 'mine' : 'others',
        sortRank: 1
      })
    }
  })

  return rows.sort((a, b) => String(b.processTime || '').localeCompare(String(a.processTime || '')))
})

const interviewerOverviewMineCount = computed(() => interviewerOverviewRows.value.filter((r) => r.bucket === 'mine').length)
const filteredInterviewerOverviewRows = computed(() => {
  if (interviewerOverviewFilter.value === 'mine') return interviewerOverviewRows.value.filter((r) => r.bucket === 'mine')
  return interviewerOverviewRows.value
})
const interviewerOverviewEmptyText = computed(() => {
  if (interviewerOverviewFilter.value === 'mine') {
    const others = interviewerOverviewRows.value.filter((r) => r.bucket === 'others').length
    if (others > 0) return `当前仅展示待我处理，可切换到"全部推进"查看另外 ${others} 条事项`
  }
  return '当前筛选下暂无事项'
})
const interviewerOverviewSummaryCards = computed(() => {
  const base = interviewerOverviewFilter.value === 'mine'
    ? interviewerOverviewRows.value.filter((r) => r.bucket === 'mine')
    : interviewerOverviewRows.value
  return [
    { label: '待面试', value: base.filter((r) => r.actionType === 'interviewArrange').length, emphasis: '', meta: '等待面试按计划开始' },
    { label: '待录入评价', value: base.filter((r) => r.actionType === 'interviewFeedback').length, emphasis: 'warning', meta: '面试结束后需补录评价' },
    { label: '待确认结论', value: base.filter((r) => r.actionType === 'interviewDecision').length, emphasis: 'danger', meta: '推动下一轮或淘汰' },
    { label: '等待他人', value: base.filter((r) => r.bucket === 'others').length, emphasis: '', meta: '其他面试官或部门正在推进' }
  ]
})

// ==================== HR 运营推进总览 ====================
const hrOverviewRows = computed(() => {
  const rows = []

  // 需求交接
  store.scopedDemands
    .filter((d) => d.status === '进行中' && d.handoffStage === 'HR处理中')
    .forEach((d) => {
      rows.push({
        id: `hr-over-handoff-${d.id}`,
        candidateName: '-',
        orgUnit: d.orgUnit || '-',
        demandTitle: d.title,
        demandId: d.id,
        currentStage: 'HR处理中',
        ownerType: 'HR',
        ownerLabel: '招聘运营',
        nextAction: '发布到网站并同步外包单位',
        dueLabel: dueText(d.targetStartDate),
        priority: daysUntil(d.targetStartDate) <= 2 ? 'high' : 'medium',
        actionType: 'hrDemandHandoff',
        bucket: 'mine',
        sortRank: 0,
        processTime: d.updatedAt || new Date().toISOString()
      })
    })

  // 定薪推进
  store.salaryCases
    .filter((item) => ['待HR定薪', '待领导确认', '待同步供应商', '供应商谈薪中', 'HR谈薪中', '待候选人确认', '谈薪失败待重议'].includes(item.currentStage))
    .forEach((item) => {
      const app = store.applicationById(item.applicationId)
      const candidate = candidateByApp(app)
      const demand = demandByApp(app)
      const isVendorNegotiating = item.currentStage === '供应商谈薪中'
      const isHrNegotiating = item.currentStage === 'HR谈薪中'
      const isCandidateConfirming = item.currentStage === '待候选人确认'
      const isFailedRetry = item.currentStage === '谈薪失败待重议'
      const hrIsOwner = !isVendorNegotiating && !isFailedRetry
      rows.push({
        id: `hr-over-salary-${item.id}`,
        caseId: item.id,
        applicationId: item.applicationId,
        candidateName: candidate?.name || '-',
        orgUnit: demand?.orgUnit || '-',
        demandTitle: demand?.title || '-',
        currentStage: item.currentStage,
        ownerType: hrIsOwner ? 'HR' : '供应商',
        ownerLabel: hrIsOwner ? '招聘运营' : (store.vendorById(item.vendorId)?.name || '供应商'),
        nextAction: item.currentStage === '待HR定薪' ? '制定定薪方案'
          : item.currentStage === '待领导确认' ? '等待领导确认基准'
          : item.currentStage === '待同步供应商' ? '同步给供应商'
          : isVendorNegotiating ? '等待供应商反馈谈薪结果'
          : isHrNegotiating ? '与候选人沟通薪资方案'
          : isCandidateConfirming ? '等待候选人确认薪资'
          : '与供应商协商重议',
        dueLabel: dueText(item.dueDate),
        priority: daysUntil(item.dueDate) <= 1 ? 'high' : 'medium',
        actionType: 'hrSalary',
        bucket: isVendorNegotiating ? 'others' : 'mine',
        sortRank: 1,
        processTime: item.updatedAt || new Date().toISOString()
      })
    })

  // 协同提醒
  store.vendorTasks
    .filter((item) => item.status !== '已完成')
    .forEach((item) => {
      // 级联查找 applicationId
      let collabAppId = null
      let collabCandidate = null
      if (item.relatedType === 'salaryCase') {
        const sc = store.salaryCaseById(item.relatedId)
        collabAppId = sc?.applicationId
        const app = sc ? store.applicationById(sc.applicationId) : null
        collabCandidate = app ? store.candidateById(app.candidateId) : null
      } else if (item.relatedType === 'onboardingPackage') {
        const pkg = store.onboardingById(item.relatedId)
        const offer = pkg ? store.offerById(pkg.offerId) : null
        collabAppId = offer?.applicationId
        const app = offer ? store.applicationById(offer.applicationId) : null
        collabCandidate = app ? store.candidateById(app.candidateId) : null
      }
      rows.push({
        id: `hr-over-vendor-${item.id}`,
        applicationId: collabAppId,
        candidateName: collabCandidate?.name || '-',
        orgUnit: vendorName(item.vendorId) || '-',
        demandTitle: item.title,
        currentStage: item.status,
        ownerType: '供应商',
        ownerLabel: vendorName(item.vendorId) || '供应商',
        nextAction: `等待供应商完成：${item.title}`,
        dueLabel: dueText(item.dueDate),
        priority: daysUntil(item.dueDate) <= 1 ? 'high' : 'medium',
        actionType: 'hrCollaboration',
        bucket: 'others',
        link: workbenchLink('vendor'),
        sortRank: 2,
        processTime: item.updatedAt || new Date().toISOString()
      })
    })

  // 入职资料包
  store.scopedOnboardingPackages
    .filter((item) => ['待补件', '待审核'].includes(item.packageStatus))
    .forEach((pkg) => {
      const offer = store.scopedOfferById(pkg.offerId)
      const app = offer ? store.scopedApplicationById(offer.applicationId) : null
      const candidate = app ? store.candidateById(app.candidateId) : null
      const demand = app ? store.scopedDemandById(app.demandId) : null
      rows.push({
        id: `hr-over-pkg-${pkg.id}`,
        applicationId: app?.id,
        candidateName: candidate?.name || '-',
        orgUnit: demand?.orgUnit || '-',
        demandTitle: demand?.title || '-',
        currentStage: pkg.packageStatus,
        ownerType: '供应商',
        ownerLabel: '供应商 / 外部HR',
        nextAction: pkg.packageStatus === '待补件' ? '等待供应商补齐材料' : '审核入职资料',
        dueLabel: '持续关注',
        priority: pkg.packageStatus === '待审核' ? 'medium' : 'low',
        actionType: 'hrOnboarding',
        bucket: 'mine',
        refId: pkg.id,
        sortRank: 3,
        processTime: pkg.updatedAt || new Date().toISOString()
      })
    })

  // 渠道同步（待同步/未启用的供应商）
  store.scopedDemands
    .filter((d) => d.status === '进行中')
    .forEach((d) => {
      ;(d.vendorSyncs || [])
        .filter((row) => ['待同步', '未启用'].includes(row.status))
        .forEach((row) => {
          rows.push({
            id: `hr-over-sync-${d.id}-${row.vendorId}`,
            candidateName: '-',
            orgUnit: d.orgUnit || '-',
            demandTitle: `${d.title} · ${vendorName(row.vendorId)}`,
            demandId: d.id,
            currentStage: row.status,
            ownerType: 'HR',
            ownerLabel: '招聘运营',
            nextAction: '将需求同步给该供应商',
            dueLabel: dueText(d.targetStartDate),
            priority: 'medium',
            actionType: 'hrDemandSync',
            bucket: 'others',
            sortRank: 4,
            processTime: d.updatedAt || new Date().toISOString()
          })
        })
    })

  // 管线缺口预警：需求人数未满则提醒推进简历收集
  store.demandPipelineSnapshot
    .filter((snap) => snap.needsResumes)
    .forEach((snap) => {
      const hasVendorSync = (snap.vendorSyncs || []).some((row) => row.status === '已同步')
      rows.push({
        id: `gap-hr-${snap.demandId}`,
        candidateName: '-',
        orgUnit: snap.orgUnit || '-',
        demandTitle: snap.demandTitle,
        demandId: snap.demandId,
        currentStage: '缺口提醒',
        ownerType: '部门+供应商',
        ownerLabel: hasVendorSync ? '招聘负责人 / 供应商' : '招聘负责人',
        nextAction: `需求 ${snap.headcount} 人，候选人 ${snap.totalCandidates} 人，面试通过 ${snap.pipelineCount} 人、已入职 ${snap.onboardedCount} 人，仍需 ${snap.gap} 人，可督促继续收集简历`,
        dueLabel: '',
        priority: snap.gap >= 2 ? 'high' : 'medium',
        actionType: 'gapAlert',
        bucket: 'others',
        sortRank: 0,
        processTime: snap.updatedAt || new Date().toISOString()
      })
    })

  return rows.sort((a, b) => String(b.processTime || '').localeCompare(String(a.processTime || '')))
})

const hrOverviewMineCount = computed(() => hrOverviewRows.value.filter((r) => r.bucket === 'mine').length)
const filteredHrOverviewRows = computed(() => {
  if (hrOverviewFilter.value === 'mine') return hrOverviewRows.value.filter((r) => r.bucket === 'mine')
  return hrOverviewRows.value
})
const hrOverviewEmptyText = computed(() => {
  if (hrOverviewFilter.value === 'mine') {
    const others = hrOverviewRows.value.filter((r) => r.bucket === 'others').length
    if (others > 0) return `当前仅展示待我处理，可切换到"全部推进"查看另外 ${others} 条事项`
  }
  return '当前筛选下暂无事项'
})
const hrOverviewSummaryCards = computed(() => {
  const base = hrOverviewFilter.value === 'mine'
    ? hrOverviewRows.value.filter((r) => r.bucket === 'mine')
    : hrOverviewRows.value
  return [
    { label: '待交接需求', value: base.filter((r) => r.actionType === 'hrDemandHandoff').length, emphasis: 'danger', meta: '审批通过自动转交HR，待发布同步' },
    { label: '待定薪推进', value: base.filter((r) => r.actionType === 'hrSalary').length, emphasis: 'warning', meta: '待HR定薪/领导确认/同步供应商' },
    { label: '需补充简历', value: base.filter((r) => r.actionType === 'gapAlert').length, emphasis: base.some((r) => r.actionType === 'gapAlert') ? 'danger' : '', meta: '需求人数未满，督促补充候选人' },
    { label: '待协同处理', value: base.filter((r) => r.actionType === 'hrCollaboration').length, emphasis: '', meta: '供应商任务等待完成' },
    { label: '待入职资料', value: base.filter((r) => r.actionType === 'hrOnboarding').length, emphasis: 'danger', meta: '资料待补件或待审核' },
    { label: '待渠道同步', value: base.filter((r) => r.actionType === 'hrDemandSync').length, emphasis: '', meta: '未启用的供应商待同步' }
  ]
})

// ==================== 供应商推进总览 ====================
const vendorOverviewRows = computed(() => {
  const rows = []
  const vendorId = store.currentUserVendorId

  // 待办任务（仅当前供应商的）
  store.vendorTasks
    .filter((item) => !vendorId || item.vendorId === vendorId)
    .forEach((item) => {
    // 根据 relatedType/relatedId 级联查找候选人
    let candidate = null
    let demand = null
    let app = null
    if (item.relatedType === 'salaryCase') {
      const salaryCase = store.salaryCaseById(item.relatedId)
      app = salaryCase ? store.applicationById(salaryCase.applicationId) : null
      candidate = app ? store.candidateById(app.candidateId) : null
      demand = app ? store.scopedDemandById(app.demandId) : null
    } else if (item.relatedType === 'onboardingPackage') {
      const pkg = store.onboardingById(item.relatedId)
      const offer = pkg ? store.offerById(pkg.offerId) : null
      app = offer ? store.applicationById(offer.applicationId) : null
      candidate = app ? store.candidateById(app.candidateId) : null
      demand = app ? store.scopedDemandById(app.demandId) : null
    }
    rows.push({
      id: `ven-over-task-${item.id}`,
      applicationId: app?.id,
      candidateName: candidate?.name || '-',
      orgUnit: demand?.orgUnit || vendorName(item.vendorId) || '-',
      demandTitle: item.title,
      refId: item.id,
      currentStage: item.status,
      status: item.status,
      ownerType: '供应商',
      ownerLabel: vendorName(item.vendorId) || '供应商',
      nextAction: item.status === '已完成' ? '任务已完成' : `需完成：${item.title}`,
      dueLabel: dueText(item.dueDate),
      priority: daysUntil(item.dueDate) <= 1 ? 'high' : 'medium',
      actionType: 'vendorTask',
      bucket: item.status !== '已完成' ? 'mine' : 'others',
      relatedType: item.relatedType,
      relatedId: item.relatedId,
      sortRank: 0,
      processTime: item.updatedAt || new Date().toISOString()
    })
  })

  // 薪资资料
  store.salaryCases
    .filter((item) => item.vendorId && (!vendorId || item.vendorId === vendorId) && item.currentStage === '待上传薪资流水')
    .forEach((item) => {
      const app = store.applicationById(item.applicationId)
      const demand = app ? store.demandById(app.demandId) : null
      const candidate = app ? store.candidateById(app.candidateId) : null
      rows.push({
        id: `ven-over-mat-${item.id}`,
        applicationId: item.applicationId,
        candidateName: candidate?.name || '-',
        orgUnit: demand?.orgUnit || '-',
        demandTitle: demand?.title || '-',
        caseId: item.id,
        currentStage: item.salaryProofStatus || '待上传',
        ownerType: '供应商',
        ownerLabel: vendorName(item.vendorId) || '供应商',
        nextAction: item.salaryProofStatus === '已上传' ? '薪资资料已上传' : '需上传薪资流水及附件',
        dueLabel: dueText(item.dueDate),
        priority: item.salaryProofStatus !== '已上传' && daysUntil(item.dueDate) <= 1 ? 'high' : 'medium',
        actionType: 'vendorMaterial',
        bucket: item.salaryProofStatus !== '已上传' ? 'mine' : 'others',
        salaryProofStatus: item.salaryProofStatus,
        attachmentsText: (item.attachments || []).length ? item.attachments.join('、') : '暂无附件',
        sortRank: 1,
        processTime: item.updatedAt || new Date().toISOString()
      })
    })

  // 定薪结果/谈薪反馈
  vendorMaterialRows.value
    .filter((item) => ['待同步供应商', '供应商谈薪中', '待候选人确认', '谈薪失败待重议'].includes(item.currentStage))
    .forEach((item) => {
      rows.push({
        id: `ven-over-result-${item.caseId || item.id}`,
        applicationId: item.applicationId,
        candidateName: item.candidateName || '-',
        orgUnit: item.demandTitle || '-',
        demandTitle: item.vendorName || '-',
        caseId: item.caseId || item.id,
        currentStage: item.currentStage,
        syncStatus: item.syncStatus,
        ownerType: '供应商',
        ownerLabel: vendorName(item.vendorId) || '供应商',
        nextAction: item.currentStage === '待同步供应商' ? '等待接收定薪结果' : item.currentStage === '供应商谈薪中' ? '与候选人谈薪并反馈结果' : item.currentStage === '待候选人确认' ? '等待候选人确认' : '谈薪失败，等待重议',
        dueLabel: dueText(item.dueDate),
        priority: daysUntil(item.dueDate) <= 1 ? 'high' : 'medium',
        actionType: 'vendorResult',
        bucket: item.currentStage === '供应商谈薪中' || item.syncStatus === '已同步' ? 'mine' : 'others',
        sortRank: 2,
        processTime: item.updatedAt || new Date().toISOString()
      })
    })

  // 需求同步
  if (vendorId) {
    store.scopedDemands.forEach((d) => {
      const syncRow = (d.vendorSyncs || []).find((row) => row.vendorId === vendorId)
      if (syncRow) {
        rows.push({
          id: `ven-over-sync-${d.id}`,
          candidateName: '-',
          orgUnit: d.orgUnit || '-',
          demandTitle: d.title,
          demandId: d.id,
          currentStage: syncRow.status,
          ownerType: 'HR',
          ownerLabel: '招聘运营',
          nextAction: syncRow.status === '已同步' ? '需求已同步，可推荐候选人' : '等待HR同步该需求',
          dueLabel: dueText(d.targetStartDate),
          priority: 'medium',
          actionType: 'vendorDemandSync',
          bucket: syncRow.status === '已同步' ? 'others' : 'mine',
          syncStatus: syncRow.status,
          syncedAt: syncRow.syncedAt ? syncRow.syncedAt.slice(0, 10) : null,
          sortRank: 3,
          processTime: d.updatedAt || new Date().toISOString()
        })
      }
    })
  }

  // 管线缺口预警：已同步的需求人数未满则提醒供应商继续推荐简历
  if (vendorId) {
    store.demandPipelineSnapshot
      .filter((snap) => snap.needsResumes && (snap.vendorSyncs || []).some((row) => row.vendorId === vendorId && row.status === '已同步'))
      .forEach((snap) => {
        rows.push({
          id: `gap-ven-${snap.demandId}`,
          candidateName: '-',
          orgUnit: snap.orgUnit || '-',
          demandTitle: snap.demandTitle,
          demandId: snap.demandId,
          currentStage: '缺口提醒',
          ownerType: '供应商',
          ownerLabel: vendorName(vendorId) || '供应商',
          nextAction: `需求 ${snap.headcount} 人，候选人 ${snap.totalCandidates} 人，面试通过 ${snap.pipelineCount} 人、已入职 ${snap.onboardedCount} 人，仍需 ${snap.gap} 人，请继续推荐简历`,
          dueLabel: '',
          priority: snap.gap >= 2 ? 'high' : 'medium',
          actionType: 'gapAlert',
          bucket: 'mine',
          sortRank: 0,
          processTime: snap.updatedAt || new Date().toISOString()
        })
      })
  }

  return rows.sort((a, b) => String(b.processTime || '').localeCompare(String(a.processTime || '')))
})

const vendorOverviewMineCount = computed(() => vendorOverviewRows.value.filter((r) => r.bucket === 'mine').length)
const filteredVendorOverviewRows = computed(() => {
  if (vendorOverviewFilter.value === 'mine') return vendorOverviewRows.value.filter((r) => r.bucket === 'mine')
  return vendorOverviewRows.value
})
const vendorOverviewEmptyText = computed(() => {
  if (vendorOverviewFilter.value === 'mine') {
    const others = vendorOverviewRows.value.filter((r) => r.bucket === 'others').length
    if (others > 0) return `当前仅展示待我处理，可切换到"全部推进"查看另外 ${others} 条事项`
  }
  return '当前筛选下暂无事项'
})
const vendorOverviewSummaryCards = computed(() => {
  const base = vendorOverviewFilter.value === 'mine'
    ? vendorOverviewRows.value.filter((r) => r.bucket === 'mine')
    : vendorOverviewRows.value
  return [
    { label: '待处理任务', value: base.filter((r) => r.actionType === 'vendorTask' && r.bucket === 'mine').length, emphasis: 'warning', meta: '补件、上传流水、谈薪反馈' },
    { label: '待上传流水', value: base.filter((r) => r.actionType === 'vendorMaterial' && r.bucket === 'mine').length, emphasis: 'danger', meta: '候选人薪资流水待补齐' },
    { label: '谈薪进行中', value: base.filter((r) => r.actionType === 'vendorResult' && r.currentStage === '供应商谈薪中').length, emphasis: 'warning', meta: '等待反馈候选人谈薪结果' },
    { label: '待接收定薪', value: base.filter((r) => r.actionType === 'vendorResult' && r.syncStatus === '已同步').length, emphasis: '', meta: '收到定薪结果后确认接收' },
    { label: '需推荐简历', value: base.filter((r) => r.actionType === 'gapAlert').length, emphasis: base.some((r) => r.actionType === 'gapAlert') ? 'danger' : '', meta: '需求人数未满，请继续推荐候选人' },
    { label: '需求同步', value: base.filter((r) => r.actionType === 'vendorDemandSync').length, emphasis: '', meta: '招聘运营同步的需求' }
  ]
})

// ==================== 已完成记录 ====================

function completedTypeLabel(type) {
  const map = {
    demandClosed: '需求关闭',
    eliminated: '候选人淘汰',
    onboarded: '候选人入职',
    salarySettled: '定薪完成',
    taskCompleted: '任务完成',
    packageCompleted: '资料办结'
  }
  return map[type] || type
}

function completedTypeTag(type) {
  const map = {
    demandClosed: 'info',
    eliminated: 'danger',
    onboarded: 'success',
    salarySettled: '',
    taskCompleted: 'warning',
    packageCompleted: 'primary'
  }
  return map[type] || ''
}

function outcomeTagType(outcome) {
  const map = {
    '已关闭': 'info',
    '已淘汰': 'danger',
    '已入职': 'success',
    '已接受': 'success',
    '已拒绝': 'warning',
    '已完成': 'success',
    '已办结': ''
  }
  return map[outcome] || ''
}

function withinCompletedDays(completedAt, days) {
  if (!completedAt) return false
  const t = parseDateTimeLike(completedAt)
  if (!t) return false
  const elapsed = Date.now() - t
  return elapsed >= 0 && elapsed <= days * 24 * 60 * 60 * 1000
}

const completedOverviewRows = computed(() => {
  const rows = []

  // 1. 已关闭需求
  store.scopedDemands
    .filter((d) => d.status === '已关闭')
    .forEach((d) => {
      const lastTimeline = (d.timeline || []).slice(-1)[0]
      rows.push({
        id: `comp-demand-${d.id}`,
        completedType: 'demandClosed',
        completedAt: d.updatedAt || lastTimeline?.at || d.createdAt,
        title: `招聘需求：${d.orgUnit} · ${d.title}`,
        orgUnit: d.orgUnit,
        demandTitle: d.title,
        demandId: d.id,
        outcome: '已关闭',
        note: lastTimeline?.note || `需求 ${d.title} 已完成招聘并关闭`
      })
    })

  // 2. 已淘汰候选人
  store.scopedApplications
    .filter((app) => app.stage === '淘汰')
    .forEach((app) => {
      const candidate = candidateByApp(app)
      const demand = demandByApp(app)
      rows.push({
        id: `comp-elim-${app.id}`,
        completedType: 'eliminated',
        completedAt: app.updatedAt || app.createdAt,
        applicationId: app.id,
        candidateName: candidate?.name || '-',
        title: `候选人：${candidate?.name || '-'}`,
        orgUnit: demand?.orgUnit || '-',
        demandTitle: demand?.title || '-',
        outcome: '已淘汰',
        note: app.rejectReason || '面试评估不通过，已从流程中移除'
      })
    })

  // 3. 已入职候选人（通过 + 定薪已接受/已有 offer 已接受）
  const onboardedAppIds = new Set()
  // 通过 offer 已接受判断
  store.offers
    .filter((o) => o.status === '已接受' || o.acceptanceStatus === '已接受')
    .forEach((o) => onboardedAppIds.add(o.applicationId))
  // 通过定薪单已接受判断
  store.salaryCases
    .filter((s) => s.currentStage === '已接受')
    .forEach((s) => onboardedAppIds.add(s.applicationId))
  // 通过在岗 engagement 判断
  store.engagements
    .filter((e) => e.status === '在岗' && e.relatedOfferId)
    .forEach((e) => {
      const offer = store.offerById(e.relatedOfferId)
      if (offer) onboardedAppIds.add(offer.applicationId)
    })

  store.scopedApplications
    .filter((app) => app.stage === '通过' && onboardedAppIds.has(app.id))
    .forEach((app) => {
      const candidate = candidateByApp(app)
      const demand = demandByApp(app)
      const salaryCase = store.salaryCases.find((s) => s.applicationId === app.id && s.currentStage === '已接受')
      const engagement = store.engagements.find((e) => {
        const offer = e.relatedOfferId ? store.offerById(e.relatedOfferId) : null
        return offer?.applicationId === app.id && e.status === '在岗'
      })
      rows.push({
        id: `comp-onboard-${app.id}`,
        completedType: 'onboarded',
        completedAt: engagement?.startDate || salaryCase?.updatedAt || app.updatedAt,
        applicationId: app.id,
        candidateName: candidate?.name || '-',
        caseId: salaryCase?.id,
        engagementId: engagement?.id,
        title: `候选人：${candidate?.name || '-'}`,
        orgUnit: demand?.orgUnit || engagement?.orgUnit || '-',
        demandTitle: demand?.title || '-',
        outcome: '已入职',
        note: salaryCase
          ? `定薪完成：${salaryCase.finalSalary || '-'}（${salaryCase.employmentType || '-'}），${engagement ? '已到岗' : '待确认到岗'}`
          : '已完成录用流程'
      })
    })

  // 4. 已完成定薪
  store.salaryCases
    .filter((s) => ['已接受', '已拒绝', '已关闭'].includes(s.currentStage))
    .forEach((s) => {
      const app = store.applicationById(s.applicationId)
      const candidate = app ? candidateByApp(app) : null
      const demand = (() => {
        if (app) return demandByApp(app)
        // 对无 application 的定薪单，通过 engagements 反向查找
        return null
      })()
      const lastTimeline = (s.timeline || []).slice(-1)[0]
      rows.push({
        id: `comp-salary-${s.id}`,
        completedType: 'salarySettled',
        completedAt: s.updatedAt || lastTimeline?.at || s.createdAt,
        applicationId: s.applicationId,
        candidateName: candidate?.name || '-',
        caseId: s.id,
        title: `定薪：${candidate?.name || '-'}`,
        orgUnit: demand?.orgUnit || '-',
        demandTitle: demand?.title || '-',
        outcome: s.currentStage === '已接受' ? '已接受' : s.currentStage === '已拒绝' ? '已拒绝' : '已关闭',
        note: `定薪方案：${s.finalSalary || s.proposedSalary || '-'}（${s.employmentType || '-'}），${lastTimeline?.note || s.note || ''}`
      })
    })

  // 5. 已完成供应商任务
  store.vendorTasks
    .filter((t) => t.status === '已完成')
    .forEach((t) => {
      let orgUnitVal = vendorName(t.vendorId) || '-'
      let demandTitleVal = ''
      let applicationIdVal = null
      let candidateNameVal = '-'
      if (t.relatedType === 'salaryCase') {
        const sc = store.salaryCaseById(t.relatedId)
        const appVal = sc ? store.applicationById(sc.applicationId) : null
        const cand = appVal ? store.candidateById(appVal.candidateId) : null
        const dem = appVal ? store.demandById(appVal.demandId) : null
        applicationIdVal = appVal?.id || null
        candidateNameVal = cand?.name || '-'
        orgUnitVal = dem?.orgUnit || orgUnitVal
        demandTitleVal = dem?.title || ''
      } else if (t.relatedType === 'onboardingPackage') {
        const pkg = store.onboardingById(t.relatedId)
        const offer = pkg ? store.offerById(pkg.offerId) : null
        const appVal = offer ? store.applicationById(offer.applicationId) : null
        const cand = appVal ? store.candidateById(appVal.candidateId) : null
        const dem = appVal ? store.demandById(appVal.demandId) : null
        applicationIdVal = appVal?.id || null
        candidateNameVal = cand?.name || '-'
        orgUnitVal = dem?.orgUnit || orgUnitVal
        demandTitleVal = dem?.title || ''
      }
      rows.push({
        id: `comp-task-${t.id}`,
        completedType: 'taskCompleted',
        completedAt: t.updatedAt || t.createdAt,
        applicationId: applicationIdVal,
        candidateName: candidateNameVal,
        refId: t.id,
        title: `${vendorName(t.vendorId) || '供应商'}：${t.title}`,
        orgUnit: orgUnitVal,
        demandTitle: demandTitleVal,
        outcome: '已完成',
        note: formatCompletedTaskNote(t)
      })
    })

  // 6. 已完成入职资料包
  store.scopedOnboardingPackages
    .filter((p) => ['已通过', '已入职'].includes(p.packageStatus))
    .forEach((p) => {
      const offer = store.scopedOfferById(p.offerId)
      const app = offer ? store.scopedApplicationById(offer.applicationId) : null
      const candidate = app ? store.candidateById(app.candidateId) : null
      const demand = app ? store.scopedDemandById(app.demandId) : null
      rows.push({
        id: `comp-pkg-${p.id}`,
        completedType: 'packageCompleted',
        completedAt: p.updatedAt || p.submitAt || p.createdAt,
        applicationId: app?.id,
        candidateName: candidate?.name || '-',
        refId: p.id,
        title: `入职资料：${candidate?.name || '-'}`,
        orgUnit: demand?.orgUnit || '-',
        demandTitle: demand?.title || '-',
        outcome: p.packageStatus === '已入职' ? '已入职' : '已办结',
        note: p.packageStatus === '已入职'
          ? `入职日期：${p.actualJoinDate || '-'}，全部资料已审核通过`
          : '全部资料已审核通过，待确认入职'
      })
    })

  return rows.sort((a, b) => String(b.completedAt || '').localeCompare(String(a.completedAt || '')))
})

function formatCompletedTaskNote(task) {
  if (task.type === '材料补充') {
    return `材料补充任务完成`
  }
  return `任务完成`
}

const completedWeekCount = computed(() => completedOverviewRows.value.filter((r) => withinCompletedDays(r.completedAt, 7)).length)
const completedMonthCount = computed(() => completedOverviewRows.value.filter((r) => withinCompletedDays(r.completedAt, 30)).length)
const completedQuarterCount = computed(() => completedOverviewRows.value.filter((r) => withinCompletedDays(r.completedAt, 90)).length)

const filteredCompletedOverviewRows = computed(() => {
  const all = completedOverviewRows.value
  if (completedTimeFilter.value === 'week') return all.filter((r) => withinCompletedDays(r.completedAt, 7))
  if (completedTimeFilter.value === 'month') return all.filter((r) => withinCompletedDays(r.completedAt, 30))
  if (completedTimeFilter.value === 'quarter') return all.filter((r) => withinCompletedDays(r.completedAt, 90))
  return all
})

const completedOverviewSummaryCards = computed(() => {
  const base = filteredCompletedOverviewRows.value
  return [
    { label: '需求关闭', value: base.filter((r) => r.completedType === 'demandClosed').length, emphasis: '', meta: '已完成招聘并关闭的需求' },
    { label: '已入职', value: base.filter((r) => r.completedType === 'onboarded').length, emphasis: '', meta: '已完成录用并到岗' },
    { label: '已淘汰', value: base.filter((r) => r.completedType === 'eliminated').length, emphasis: 'danger', meta: '面试评估不通过' },
    { label: '定薪完成', value: base.filter((r) => r.completedType === 'salarySettled').length, emphasis: '', meta: '定薪方案已确认或拒绝' },
    { label: '任务完成', value: base.filter((r) => r.completedType === 'taskCompleted').length, emphasis: '', meta: '供应商补件/反馈完成' },
    { label: '资料办结', value: base.filter((r) => r.completedType === 'packageCompleted').length, emphasis: '', meta: '入职资料已审核通过' }
  ]
})

const completedOverviewEmptyText = computed(() => {
  const all = completedOverviewRows.value
  if (!all.length) return '暂无已完成记录'
  const labelMap = { week: '本周', month: '本月', quarter: '近三个月', all: '全部' }
  return `筛选"${labelMap[completedTimeFilter.value] || ''}"下暂无已完成的记录，全部共有 ${all.length} 条`
})

</script>

<style scoped>
.page-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.page-hero__eyebrow {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.page-hero__title {
  margin-top: 4px;
  color: var(--el-text-color-primary);
  font-size: 22px;
  font-weight: 700;
}

.page-hero__sub {
  margin-top: 6px;
  max-width: 860px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 1.7;
}

.page-hero__focus {
  margin-top: 14px;
}

.focus-label {
  display: block;
  margin-bottom: 8px;
  color: #7b8097;
  font-size: 12px;
  font-weight: 700;
}

.focus-switcher {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.page-hero__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.summary-row,
.workspace-row,
.section-block {
  margin-bottom: 12px;
}

.summary-card,
.card-fill,
.role-card {
  height: 100%;
}

.summary-label {
  font-size: 12px;
  color: #7b8097;
  font-weight: 700;
}

.summary-value {
  margin-top: 10px;
  font-size: 28px;
  line-height: 1;
  font-weight: 800;
  color: #2b2370;
}

.summary-value.warning,
.role-metric__value.warning,
.insight-item__value.warning {
  color: #b45309;
}

.summary-value.danger,
.role-metric__value.danger,
.insight-item__value.danger {
  color: #b91c1c;
}

.summary-meta {
  margin-top: 10px;
  color: #64748b;
  font-size: 12px;
  line-height: 1.6;
}

.card-header,
.section-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.card-header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-shrink: 0;
}

.section-title {
  color: #1f2340;
  font-size: 16px;
  font-weight: 700;
}

.section-sub {
  margin-top: 4px;
  color: #7b8097;
  font-size: 12px;
  line-height: 1.6;
}

.section-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.clickable,
.role-card {
  cursor: pointer;
}

.risk-list,
.submitted-list {
  display: grid;
  gap: 10px;
}

.risk-item,
.submitted-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid rgba(123, 82, 254, 0.08);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.72);
}

.risk-item__main {
  min-width: 0;
}

.risk-item__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #64748b;
  font-size: 12px;
}

.risk-item__title,
.submitted-item__title,
.entity-title {
  color: #1f2937;
  font-weight: 700;
}

.submitted-item__meta,
.entity-sub {
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
  line-height: 1.6;
}

.submitted-item__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.role-card {
  border: 1px solid transparent;
  transition: border-color 0.2s ease, transform 0.2s ease;
}

.role-card:hover,
.role-card--active {
  border-color: rgba(123, 82, 254, 0.18);
  transform: translateY(-2px);
}

.role-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.role-card__title {
  color: #1f2340;
  font-size: 16px;
  font-weight: 700;
}

.role-card__desc {
  margin-top: 4px;
  color: #7b8097;
  font-size: 12px;
  line-height: 1.6;
}

.role-card__metrics {
  display: grid;
  gap: 10px;
  margin-top: 16px;
}

.role-metric {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px dashed rgba(148, 163, 184, 0.3);
}

.role-metric:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.role-metric__label {
  color: #64748b;
  font-size: 12px;
}

.role-metric__value,
.insight-item__value {
  color: #2b2370;
  font-size: 18px;
  font-weight: 700;
}

.role-card__footer {
  margin-top: 12px;
}

.insight-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px;
}

.insight-item {
  padding: 12px;
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(123, 82, 254, 0.05), rgba(123, 82, 254, 0.01));
  min-width: 0;
}

.insight-item__label {
  color: #7b8097;
  font-size: 12px;
  line-height: 1.5;
}

.insight-item__value {
  margin-top: 8px;
}

.insight-item__meta {
  margin-top: 6px;
  color: #7b8097;
  font-size: 12px;
  line-height: 1.5;
}

.overview-toolbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: 16px 0 12px;
  flex-wrap: wrap;
}

.dialog-context {
  margin-bottom: 14px;
  padding: 12px 14px;
  border-radius: 12px;
  background: #f8fafc;
}

.dialog-context__title {
  color: #1f2937;
  font-weight: 700;
}

.dialog-context__meta {
  display: flex;
  gap: 12px;
  margin-top: 6px;
  color: #64748b;
  font-size: 12px;
  flex-wrap: wrap;
}

.empty {
  padding: 14px 0 4px;
  color: #94a3b8;
  font-size: 13px;
}

@media (max-width: 960px) {
  .page-hero,
  .card-header,
  .section-header,
  .risk-item,
  .submitted-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .insight-grid {
    grid-template-columns: 1fr;
  }
}

/* ========== 可点击表格行 ========== */
.clickable-table :deep(.el-table__row) {
  cursor: pointer;
}

.clickable-table :deep(.el-table__row:hover) .entity-title--link {
  color: #409eff;
}

.entity-title--link {
  transition: color 0.15s;
}

/* ========== 决策确认弹窗（已迁移至应聘详情页，以下保留兼容样式） ========== */
.decision-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.decision-section__title {
  margin-bottom: 10px;
  color: #1f2937;
  font-weight: 700;
  font-size: 14px;
}

.decision-candidate__name {
  font-size: 18px;
  font-weight: 700;
  color: #1f2937;
}

.decision-candidate__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
  color: #64748b;
  font-size: 13px;
}

.decision-candidate__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.decision-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px;
}

.decision-info-item__label {
  display: block;
  color: #94a3b8;
  font-size: 12px;
  margin-bottom: 2px;
}

.decision-info-item__value {
  color: #1f2937;
  font-size: 13px;
  font-weight: 500;
}

.decision-evaluations {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.decision-eval-card {
  padding: 12px 14px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.decision-eval-card__header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.decision-eval-card__score {
  color: #7b8097;
  font-size: 13px;
  font-weight: 600;
}

.decision-eval-card__interviewer {
  color: #94a3b8;
  font-size: 12px;
  margin-left: auto;
}

.decision-eval-card__summary {
  margin-top: 8px;
  color: #334155;
  font-size: 13px;
  line-height: 1.6;
}

.decision-eval-card__risks {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #fef3c7;
  color: #92400e;
  font-size: 12px;
  line-height: 1.5;
}

.decision-eval-card__risk-icon {
  flex-shrink: 0;
}

.decision-eval-empty {
  padding: 20px 0;
  color: #94a3b8;
  font-size: 13px;
  text-align: center;
}

.decision-actions {
  margin-bottom: 10px;
}

.decision-comment {
  margin-top: 4px;
}
</style>
