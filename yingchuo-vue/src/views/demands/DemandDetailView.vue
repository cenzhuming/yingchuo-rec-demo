<template>
  <div class="app-page">
    <div class="sticky-header-bar">
      <div class="header">
        <div class="left">
          <div class="title">
            {{ displayTitle }}
            <el-tag
              v-if="demand"
              :type="demand?.handoffStage && demand?.status === '进行中' ? handoffType(demand.handoffStage) : statusType(demand.status)"
              :effect="demand?.handoffStage && demand?.status === '进行中' ? 'plain' : 'default'"
              style="margin-left: 8px"
            >
              {{ (demand?.handoffStage && demand?.status === '进行中') ? demand.handoffStage : demand.status }}
            </el-tag>
          </div>
          <div v-if="isVendorUser" class="scope-tip">当前为供应商视角，仅展示已同步给当前供应商的需求和该供应商推荐的候选人。</div>
        </div>
        <div class="right">
          <el-button v-if="canEditDraft" type="primary" @click="saveDraft">保存</el-button>
          <el-button v-if="canEditDraft" @click="resetDraft">重置</el-button>
          <el-button v-if="canSubmitApproval" type="primary" @click="submitApproval">提交审批</el-button>
          <el-button v-if="canApproveDemand" type="success" @click="approve">审批通过</el-button>
          <el-button v-if="canRejectDemand" @click="reject">驳回</el-button>
          <el-button v-if="canCloseDemand" type="warning" @click="close">关闭需求</el-button>
          <el-button v-if="showHrQuickNav" @click="scrollToPublish">
            <el-icon><Memo /></el-icon>
            招聘网站发布
          </el-button>
          <el-button v-if="showHrQuickNav" @click="scrollToVendorSync">
            <el-icon><Connection /></el-icon>
            外包单位同步
          </el-button>
          <el-button v-if="showHrQuickNav" @click="scrollToCandidates">
            <el-icon><UserFilled /></el-icon>
            录入候选人
          </el-button>
        </div>
      </div>
    </div>
    <el-card class="app-card">

      <div v-if="!isDraft" class="summary-grid">
        <div class="summary-card summary-card--clickable" @click="scrollToPublish">
          <div class="summary-label">招聘网站发布</div>
          <div class="summary-value">{{ publishStats.published }}/{{ publishStats.total }}</div>
          <div class="summary-meta">已发布 {{ publishStats.published }} 个，待处理 {{ publishStats.pending }} 个</div>
        </div>
        <div class="summary-card summary-card--clickable" @click="scrollToVendorSync">
          <div class="summary-label">外包同步</div>
          <div class="summary-value">{{ vendorStats.synced }}/{{ vendorStats.total }}</div>
          <div class="summary-meta">已同步 {{ vendorStats.synced }} 家，待同步 {{ vendorStats.pending }} 家</div>
        </div>
        <div class="summary-card summary-card--clickable" @click="scrollToCandidates">
          <div class="summary-label">候选人</div>
          <div class="summary-value">{{ sourceSummaryText }}</div>
          <div class="summary-meta">点击查看关联候选人（应聘记录）</div>
        </div>
      </div>

      <el-form v-if="canEditDraft" :model="draftForm" label-width="110px" class="draft-form">
        <div class="draft-banner">
          <div>
            <div class="draft-banner-title">先明确岗位画像，再交给 HR 发布</div>
            <div class="draft-banner-sub">用人部门需要补充岗位职责、任职要求、评估维度和供应商说明，系统才允许提交审批。</div>
          </div>
          <div class="draft-progress">
            <div class="draft-progress-label">岗位画像完成度 {{ profileCompletion }}%</div>
            <el-progress :percentage="profileCompletion" :stroke-width="10" />
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">模板与基础信息</div>
          <el-row :gutter="12">
            <el-col :span="12">
              <el-form-item>
                <template #label>
                  <span>岗位模板</span>
                </template>
                <div class="template-field">
                  <el-select v-model="draftForm.roleTemplateId" class="template-select" filterable placeholder="选择物业常见岗位模板" @change="applyRoleTemplate">
                    <el-option v-for="item in roleTemplateOptions" :key="item.id" :label="item.label" :value="item.id" />
                  </el-select>
                  <el-button v-if="canManageRoleTemplates" link type="primary" @click="goRoleTemplates">维护模板</el-button>
                </div>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="需求类型" required>
                <el-select v-model="draftForm.demandType" placeholder="请选择">
                  <el-option label="新增" value="新增" />
                  <el-option label="替换" value="替换" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="岗位" required>
                <el-select v-model="draftForm.title" filterable placeholder="请选择岗位名称" clearable>
                  <el-option v-for="item in POSITION_TITLE_OPTIONS" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="需求人数" required>
                <el-input-number v-model="draftForm.headcount" :min="1" :max="999" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="职级/级别" required>
                <el-select v-model="draftForm.positionLevel" filterable multiple collapse-tags collapse-tags-tooltip placeholder="请选择职级/级别">
                  <el-option label="不限" value="不限" />
                  <el-option v-for="item in availableLevels" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="部门/组织" required>
                <el-select v-model="draftForm.orgUnit" filterable placeholder="请选择">
                  <el-option v-for="o in orgOptions" :key="o" :label="o" :value="o" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="汇报对象" required>
                <el-input v-model="draftForm.reportTo" placeholder="如：部门负责人 / 业务负责人" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="地点" required>
                <el-input v-model="draftForm.location" placeholder="如：上海浦东" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="到岗日" required>
                <el-input v-model="draftForm.targetStartDate" type="date" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="用工方式" required>
                <el-select v-model="draftForm.employmentIntent" placeholder="请选择">
                  <el-option label="不限" value="不限" />
                  <el-option label="正编" value="正编" />
                  <el-option label="外包" value="外包" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="编制状态" required>
                <el-select v-model="draftForm.staffingStatus" placeholder="请选择">
                  <el-option label="已有编制" value="已有编制" />
                  <el-option label="新增申请" value="新增申请" />
                  <el-option label="待确认" value="待确认" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="薪酬区间">
                <el-input v-model="draftForm.budgetRange" placeholder="如：6K-8K / 8K-10K" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="差旅需求">
                <el-switch v-model="draftForm.travelRequired" />
              </el-form-item>
            </el-col>
            <el-col v-if="draftForm.travelRequired" :span="12">
              <el-form-item label="差旅频次" required>
                <el-input v-model="draftForm.travelFrequency" placeholder="如：每周 1-2 次巡场" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="招聘负责人" required>
                <el-select v-model="draftForm.recruitmentOwnerUserId" filterable placeholder="请选择">
                  <el-option v-for="u in ownerOptions" :key="u.id" :label="u.label" :value="u.id" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="HR负责人" required>
                <el-select v-model="draftForm.hrOwnerUserId" filterable placeholder="请选择">
                  <el-option v-for="u in hrOptions" :key="u.id" :label="u.label" :value="u.id" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="简历接收人" required>
                <el-select v-model="draftForm.resumeReceiverUserId" filterable placeholder="请选择">
                  <el-option v-for="u in ownerOptions" :key="u.id" :label="u.label" :value="u.id" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <div class="form-section">
          <div class="form-section-title">岗位画像</div>
          <el-row :gutter="12">
            <el-col :span="12">
              <el-form-item label="学历要求">
                <el-input v-model="draftForm.educationRequirement" placeholder="如：大专及以上" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="经验要求">
                <el-input v-model="draftForm.experienceRequirement" placeholder="如：2年以上相关经验" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="团队背景">
                <el-input
                  v-model="draftForm.teamContext"
                  type="textarea"
                  :rows="3"
                  placeholder="说明该岗位所在项目、业务场景和本次招聘的业务背景，便于 HR 直接生成对外 JD。"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="岗位职责" required>
                <el-input
                  v-model="draftForm.jobResponsibilitiesText"
                  type="textarea"
                  :rows="6"
                  placeholder="每行 1 条，建议至少 3 条。例如：负责业主接待与报事报修闭环。"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="必须条件" required>
                <el-input
                  v-model="draftForm.mustRequirementsText"
                  type="textarea"
                  :rows="6"
                  placeholder="每行 1 条。例如：1年以上住宅项目客服经验。"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="加分项">
                <el-input
                  v-model="draftForm.plusRequirementsText"
                  type="textarea"
                  :rows="5"
                  placeholder="每行 1 条。例如：有高端住宅项目经验。"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="关键技能" required>
                <el-input
                  v-model="draftForm.skillTagsText"
                  type="textarea"
                  :rows="5"
                  placeholder="使用换行、逗号或顿号分隔，建议至少 3 个。例如：客户服务、投诉处理、收费跟进"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="评估维度" required>
                <el-input
                  v-model="draftForm.interviewFocusesText"
                  type="textarea"
                  :rows="5"
                  placeholder="每行 1 条，建议至少 3 条。例如：服务意识、沟通表达、抗压能力"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <div class="form-section">
          <div class="form-section-title">招聘协同</div>
          <el-row :gutter="12">
            <el-col :span="12">
              <el-form-item label="推荐渠道" required>
                <el-select v-model="draftForm.preferredChannels" multiple collapse-tags collapse-tags-tooltip placeholder="请选择推荐渠道">
                  <el-option v-for="item in CHANNEL_OPTIONS" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="外包同步">
                <el-switch v-model="draftForm.vendorSyncEnabled" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="外包单位">
                <el-select
                  v-model="draftForm.vendorIds"
                  multiple
                  collapse-tags
                  collapse-tags-tooltip
                  :disabled="!draftForm.vendorSyncEnabled"
                  placeholder="请选择需要同步的外包单位"
                >
                  <el-option v-for="item in vendorOptions" :key="item.id" :label="item.label" :value="item.id" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="供应商 SLA">
                <el-input v-model="draftForm.vendorSla" :disabled="!draftForm.vendorSyncEnabled" placeholder="如：3个工作日内推荐3份简历" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="供应商说明">
                <el-input
                  v-model="draftForm.vendorRequirement"
                  type="textarea"
                  :rows="3"
                  :disabled="!draftForm.vendorSyncEnabled"
                  placeholder="说明优先推荐画像、筛选口径、需重点核实的信息。"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <div class="draft-tip">提交审批至少需填写 3 条岗位职责、3 个关键技能、3 项面试评估维度；外包岗位需选择同步单位并补充筛选口径。</div>
      </el-form>

      <template v-else>
        <div class="section-title">需求基本信息</div>
        <el-descriptions :column="4" border>
          <el-descriptions-item label="需求编号">{{ demand?.id || '-' }}</el-descriptions-item>
          <el-descriptions-item label="岗位">{{ demand?.title || '-' }}</el-descriptions-item>
          <el-descriptions-item label="需求类型">{{ demand?.demandType || '-' }}</el-descriptions-item>
          <el-descriptions-item label="需求人数">{{ demand?.headcount }}</el-descriptions-item>
          <el-descriptions-item label="地点">{{ demand?.location || '-' }}</el-descriptions-item>
          <el-descriptions-item label="到岗日">{{ demand?.targetStartDate || '-' }}</el-descriptions-item>
          <el-descriptions-item label="职级/级别">
            <div class="tag-list">
              <el-tag v-for="item in toArray(demand?.positionLevel)" :key="item" effect="plain" size="small">{{ item }}</el-tag>
              <span v-if="!toArray(demand?.positionLevel).length">-</span>
            </div>
          </el-descriptions-item>
          <el-descriptions-item label="汇报对象">{{ demand?.reportTo || '-' }}</el-descriptions-item>
          <el-descriptions-item label="用工方式">
            <el-tag :type="demand?.employmentIntent === '外包' ? 'warning' : 'success'">{{ demand?.employmentIntent }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="编制状态">{{ demand?.staffingStatus || '-' }}</el-descriptions-item>
          <el-descriptions-item label="薪酬区间">{{ demand?.budgetRange || '-' }}</el-descriptions-item>
          <el-descriptions-item label="学历要求">{{ demand?.educationRequirement || '-' }}</el-descriptions-item>
          <el-descriptions-item label="经验要求">{{ demand?.experienceRequirement || '-' }}</el-descriptions-item>
          <el-descriptions-item label="差旅需求">{{ demand?.travelRequired ? (demand?.travelFrequency || '需要') : '无' }}</el-descriptions-item>
          <el-descriptions-item label="推荐渠道" :span="3">
            <div class="tag-list">
              <el-tag v-for="item in demand?.preferredChannels || []" :key="item" effect="plain">{{ item }}</el-tag>
              <span v-if="!(demand?.preferredChannels || []).length">-</span>
            </div>
          </el-descriptions-item>
        </el-descriptions>

        <div class="section-title">协作分工</div>
        <el-descriptions :column="4" border>
          <el-descriptions-item label="需求提出人">{{ userName(demand?.requesterUserId) }}</el-descriptions-item>
          <el-descriptions-item label="招聘负责人">{{ userName(demand?.recruitmentOwnerUserId) }}</el-descriptions-item>
          <el-descriptions-item label="HR负责人">{{ userName(demand?.hrOwnerUserId) }}</el-descriptions-item>
          <el-descriptions-item label="简历接收人">{{ userName(demand?.resumeReceiverUserId) }}</el-descriptions-item>
        </el-descriptions>

        <div class="section-title">岗位画像</div>
        <div class="profile-grid">
          <div class="profile-card profile-card--wide">
            <div class="profile-card-title">岗位背景</div>
            <div class="profile-card-body">{{ demand?.teamContext || '-' }}</div>
          </div>
          <div class="profile-card">
            <div class="profile-card-title">岗位职责</div>
            <ul v-if="hasItems(demand?.jobResponsibilities)" class="profile-list">
              <li v-for="item in demand?.jobResponsibilities || []" :key="item">{{ item }}</li>
            </ul>
            <div v-else class="profile-empty">-</div>
          </div>
          <div class="profile-card">
            <div class="profile-card-title">必须条件</div>
            <ul v-if="hasItems(demand?.mustRequirements)" class="profile-list">
              <li v-for="item in demand?.mustRequirements || []" :key="item">{{ item }}</li>
            </ul>
            <div v-else class="profile-empty">-</div>
          </div>
          <div class="profile-card">
            <div class="profile-card-title">加分项</div>
            <ul v-if="hasItems(demand?.plusRequirements)" class="profile-list">
              <li v-for="item in demand?.plusRequirements || []" :key="item">{{ item }}</li>
            </ul>
            <div v-else class="profile-empty">-</div>
          </div>
          <div class="profile-card">
            <div class="profile-card-title">关键技能</div>
            <div class="tag-list">
              <el-tag v-for="item in demand?.skillTags || []" :key="item">{{ item }}</el-tag>
              <span v-if="!(demand?.skillTags || []).length">-</span>
            </div>
          </div>
          <div class="profile-card">
            <div class="profile-card-title">面试评估维度</div>
            <ul v-if="hasItems(demand?.interviewFocuses)" class="profile-list">
              <li v-for="item in demand?.interviewFocuses || []" :key="item">{{ item }}</li>
            </ul>
            <div v-else class="profile-empty">-</div>
          </div>
          <div class="profile-card">
            <div class="profile-card-title">供应商同步要求</div>
            <div class="profile-card-body">
              {{ demand?.vendorSyncEnabled ? '已启用外包同步' : '未启用外包同步' }}
              <br />
              同步单位：{{ selectedVendorNames || '-' }}
              <br />
              SLA：{{ demand?.vendorSla || '-' }}
            </div>
          </div>
          <div class="profile-card profile-card--wide">
            <div class="profile-card-title">供应商口径</div>
            <div class="profile-card-body">{{ demand?.vendorRequirement || '-' }}</div>
          </div>
        </div>
      </template>

      <div id="publish-channels" v-if="!isDraft" class="section-title">招聘网站发布</div>
      <el-table v-if="!isDraft" :data="demand?.publishChannels || []" style="width: 100%">
        <el-table-column label="渠道" prop="name" min-width="140" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="publishType(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="负责人" width="120">
          <template #default="{ row }">{{ userName(row.ownerUserId) }}</template>
        </el-table-column>
        <el-table-column label="发布时间" width="170">
          <template #default="{ row }">{{ formatDate(row.publishedAt) }}</template>
        </el-table-column>
        <el-table-column label="链接/编号" min-width="220">
          <template #default="{ row }">{{ row.url || '-' }}</template>
        </el-table-column>
        <el-table-column label="投递简历" width="100">
          <template #default="{ row }">{{ row.resumeCount || 0 }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canPublishOrCloseChannel && row.status !== '已发布'" link type="primary" @click="publishChannel(row.id)">发布</el-button>
            <el-button v-if="canPublishOrCloseChannel && row.status === '已发布'" link @click="closeChannel(row.id)">下线</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div id="vendor-sync" v-if="!isDraft" class="section-title">外包单位同步</div>
      <el-table v-if="!isDraft" :data="visibleVendorSyncs" style="width: 100%">
        <el-table-column label="外包单位" min-width="140">
          <template #default="{ row }">{{ vendorName(row.vendorId) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="vendorSyncType(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="同步时间" width="170">
          <template #default="{ row }">{{ formatDate(row.syncedAt) }}</template>
        </el-table-column>
        <el-table-column label="负责人" width="120">
          <template #default="{ row }">{{ userName(row.ownerUserId) }}</template>
        </el-table-column>
        <el-table-column label="说明" min-width="220">
          <template #default="{ row }">{{ row.note || demand?.vendorRequirement || '-' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canSyncVendorAction && ['待同步', '未启用', '已暂停'].includes(row.status)" link type="primary" @click="syncVendor(row.vendorId)">同步</el-button>
            <el-button v-if="canSyncVendorAction && row.status === '已同步'" link @click="pauseVendor(row.vendorId)">暂停</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="section-title">流程时间线</div>
      <div class="timeline">
        <div v-for="(item, idx) in timelineRows" :key="item.id" class="timeline-item">
          <div class="timeline-dot">{{ timelineRows.length - idx }}</div>
          <div class="timeline-body">
            <div class="timeline-title">{{ item.action }}<span v-if="item.note" class="timeline-note"> — {{ item.note }}</span></div>
            <div class="timeline-meta">{{ formatDate(item.at) }} · {{ userName(item.byUserId) }}</div>
          </div>
        </div>
      </div>

      <div v-if="!isDraft" id="candidates" class="candidate-section-header">
        <span class="section-title">关联候选人（应聘记录）</span>
        <el-button v-if="canAddCandidate" type="primary" plain size="small" @click="goAddCandidate">录入候选人</el-button>
      </div>
      <el-table v-if="!isDraft" :data="apps" style="width: 100%">
        <el-table-column label="应聘ID" prop="id" width="140" />
        <el-table-column label="候选人" min-width="140">
          <template #default="{ row }">
            <el-button link type="primary" @click="goCandidate(row.candidateId)">{{ candidateName(row.candidateId) }}</el-button>
          </template>
        </el-table-column>
        <el-table-column label="来源" width="110">
          <template #default="{ row }">
            <el-tag :type="sourceType(row.sourceType)">{{ row.sourceType || '-' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="来源明细" min-width="120">
          <template #default="{ row }">{{ row.sourceName || '-' }}</template>
        </el-table-column>
        <el-table-column label="简历接收人" width="120">
          <template #default="{ row }">{{ userName(row.receiverUserId) }}</template>
        </el-table-column>
        <el-table-column label="接收时间" width="170">
          <template #default="{ row }">{{ formatDate(row.receivedAt) }}</template>
        </el-table-column>
        <el-table-column label="阶段" width="110">
          <template #default="{ row }">
            <el-tag :type="stageType(row.stage)">{{ row.stage }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="负责人" width="110">
          <template #default="{ row }">{{ userName(row.ownerUserId) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="goApplication(row.id)">查看应聘</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-backtop target=".main" :right="40" :bottom="40" />
  </div>
</template>

<script setup>
import { computed, reactive, watch, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Memo, Connection, UserFilled } from '@element-plus/icons-vue'
import { useDemoStore } from '../../stores/demo'
import { POSITION_TITLE_OPTIONS, TITLE_TO_CATEGORY_MAP, POSITION_CATEGORY_LEVELS } from '../../constants/roleTemplates'

const CHANNEL_OPTIONS = ['Boss直聘', '猎聘', '内部推荐', '公众号招聘', '小红书招聘', '外包供应商']

const props = defineProps({
  id: { type: String, required: true }
})

const router = useRouter()
const route = useRoute()
const store = useDemoStore()

onMounted(() => {
  if (route.hash === '#vendor-sync') {
    nextTick(() => {
      const el = document.getElementById('vendor-sync')
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }
})
const currentUser = computed(() => store.currentUser)
const currentUserRoles = computed(() => store.currentUserRoles)
const currentUserVendorId = computed(() => store.currentUserVendorId)
const demand = computed(() => store.scopedDemandById(props.id))
const displayTitle = computed(() => {
  const d = demand.value
  const title = d?.title || '新建招聘需求'
  const org = d?.orgUnit
  return org ? `${title}（${org}）` : title
})
const isVendorUser = computed(() => currentUserRoles.value.includes('Vendor'))
const isAdmin = computed(() => currentUserRoles.value.includes('Admin'))
const canManageApproval = computed(() => isAdmin.value || ['HR', 'Manager', 'HiringLead'].some((role) => currentUserRoles.value.includes(role)))
const canCreateOrCoordinate = computed(() => isAdmin.value || ['HR', 'Manager', 'HiringLead'].some((role) => currentUserRoles.value.includes(role)))
const canHrOperate = computed(() => isAdmin.value || currentUserRoles.value.includes('HR'))
const canManageRoleTemplates = computed(() => isAdmin.value || ['HR', 'HiringLead'].some((role) => currentUserRoles.value.includes(role)))
const isRecruitmentOwner = computed(() => demand.value && demand.value.recruitmentOwnerUserId === currentUser.value?.id)
const isRequester = computed(() => demand.value && demand.value.requesterUserId === currentUser.value?.id)
const apps = computed(() => {
  const rows = store.applications.filter((a) => a.demandId === props.id)
  if (!isVendorUser.value) return rows
  return rows.filter((item) => store.candidateById(item.candidateId)?.vendorId === currentUserVendorId.value)
})
const visibleVendorSyncs = computed(() => {
  const rows = demand.value?.vendorSyncs || []
  if (!isVendorUser.value) return rows
  return rows.filter((item) => item.vendorId === currentUserVendorId.value)
})
const timelineRows = computed(() => (demand.value?.timeline || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at))))
const canSubmitApproval = computed(() => canCreateOrCoordinate.value && demand.value?.status === '草稿')
const canApproveDemand = computed(() => canManageApproval.value && demand.value?.status === '待审批')
const canRejectDemand = computed(() => canManageApproval.value && demand.value?.status === '待审批')
const canPublishOrCloseChannel = computed(() => canHrOperate.value && demand.value?.status === '进行中')
const canSyncVendorAction = computed(() => canHrOperate.value && demand.value?.status === '进行中')
const canCloseDemand = computed(() => canCreateOrCoordinate.value && demand.value?.status === '进行中')
// HR 快速操作导航栏：HR 进入进行中的需求详情页时，显示跳转按钮
const showHrQuickNav = computed(() => canHrOperate.value && !isDraft.value && demand.value?.status === '进行中')
// 录入候选人：供应商（需已同步）、招聘负责人、HR运营均可操作
const isVendorSynced = computed(() => {
  if (!isVendorUser.value || !demand.value) return false
  return (demand.value.vendorSyncs || []).some((row) => row.vendorId === currentUserVendorId.value && row.status === '已同步')
})
const canAddCandidate = computed(() => {
  if (!demand.value || demand.value.status !== '进行中') return false
  // 供应商：只有已同步给该供应商后才能录入候选人
  if (isVendorUser.value) return isVendorSynced.value
  // 用人部门（招聘负责人/需求提出人/Manager/HiringLead）和 HR 均可录入候选人
  return isAdmin.value || isRecruitmentOwner.value || isRequester.value || ['HR', 'Manager', 'HiringLead'].some((role) => currentUserRoles.value.includes(role))
})
const isDraft = computed(() => demand.value?.status === '草稿')
const canEditDraft = computed(() => {
  if (!isDraft.value) return false
  if (isVendorUser.value) return false
  if (!canCreateOrCoordinate.value) return false
  return isAdmin.value || isRequester.value || isRecruitmentOwner.value
})

const draftForm = reactive({
  roleTemplateId: '',
  title: '',
  demandType: '新增',
  headcount: 1,
  orgUnit: '',
  location: '',
  targetStartDate: '',
  employmentIntent: '外包',
  positionSequence: '',
  positionLevel: [],
  reportTo: '',
  teamContext: '',
  educationRequirement: '',
  experienceRequirement: '',
  staffingStatus: '待确认',
  budgetRange: '',
  travelRequired: false,
  travelFrequency: '',
  preferredChannels: [],
  vendorSyncEnabled: true,
  vendorIds: [],
  vendorRequirement: '',
  vendorSla: '',
  recruitmentOwnerUserId: '',
  hrOwnerUserId: '',
  resumeReceiverUserId: '',
  jobResponsibilitiesText: '',
  mustRequirementsText: '',
  plusRequirementsText: '',
  skillTagsText: '',
  interviewFocusesText: '',
  nonNegotiablesText: ''
})

const orgOptions = computed(() => {
  return store.orgUnits
})

const ownerOptions = computed(() => {
  return store.users
    .filter((u) => !normalizeRoles(u).includes('Vendor'))
    .map((u) => ({ id: u.id, label: `${u.name}（${u.displayRoleName || u.role || u.id}）` }))
})

const hrOptions = computed(() => {
  return store.users
    .filter((u) => normalizeRoles(u).includes('HR'))
    .map((u) => ({ id: u.id, label: `${u.name}（${u.displayRoleName || u.role || u.id}）` }))
})

const vendorOptions = computed(() => store.vendors.map((item) => ({ id: item.id, label: item.name })))
const roleTemplateOptions = computed(() =>
  store.activeRoleTemplates.map((item) => ({
    id: item.id,
    label: item.category ? `${item.label} · ${item.category}` : item.label
  }))
)

const availableLevels = computed(() => {
  const cat = draftForm.positionSequence
  if (!cat) return Object.values(POSITION_CATEGORY_LEVELS).flat().filter((v, i, a) => a.indexOf(v) === i)
  return POSITION_CATEGORY_LEVELS[cat] || []
})

// 选择岗位名称后，自动推导岗位类别
watch(() => draftForm.title, (newTitle) => {
  if (!newTitle) {
    draftForm.positionSequence = ''
    return
  }
  draftForm.positionSequence = TITLE_TO_CATEGORY_MAP[newTitle] || ''
})

// 岗位类别变更时，清除不在当前类别范围内的已选级别
watch(() => draftForm.positionSequence, (newCat) => {
  if (!newCat) return
  const allowed = POSITION_CATEGORY_LEVELS[newCat] || []
  draftForm.positionLevel = (draftForm.positionLevel || []).filter((item) => allowed.includes(item))
})


watch(
  () => demand.value,
  (d) => {
    if (!d) return
    draftForm.roleTemplateId = d.roleTemplateId || ''
    draftForm.title = d.title || ''
    draftForm.demandType = d.demandType || '新增'
    draftForm.headcount = Number(d.headcount || 1)
    draftForm.orgUnit = d.orgUnit || ''
    draftForm.location = d.location || ''
    draftForm.targetStartDate = d.targetStartDate || ''
    draftForm.employmentIntent = d.employmentIntent || '外包'
    draftForm.positionSequence = d.positionSequence || ''
    draftForm.positionLevel = toArray(d.positionLevel)
    draftForm.reportTo = d.reportTo || ''
    draftForm.teamContext = d.teamContext || ''
    draftForm.educationRequirement = d.educationRequirement || ''
    draftForm.experienceRequirement = d.experienceRequirement || ''
    draftForm.staffingStatus = d.staffingStatus || '待确认'
    draftForm.budgetRange = d.budgetRange || ''
    draftForm.travelRequired = Boolean(d.travelRequired)
    draftForm.travelFrequency = d.travelFrequency || ''
    draftForm.preferredChannels = Array.isArray(d.preferredChannels) ? [...d.preferredChannels] : []
    draftForm.vendorSyncEnabled = typeof d.vendorSyncEnabled === 'boolean' ? d.vendorSyncEnabled : d.employmentIntent === '外包'
    draftForm.vendorIds = Array.isArray(d.vendorIds) ? [...d.vendorIds] : []
    draftForm.vendorRequirement = d.vendorRequirement || ''
    draftForm.vendorSla = d.vendorSla || ''
    draftForm.recruitmentOwnerUserId = d.recruitmentOwnerUserId || store.currentUserId
    draftForm.hrOwnerUserId = d.hrOwnerUserId || ''
    draftForm.resumeReceiverUserId = d.resumeReceiverUserId || store.currentUserId
    draftForm.jobResponsibilitiesText = linesToText(d.jobResponsibilities)
    draftForm.mustRequirementsText = linesToText(d.mustRequirements)
    draftForm.plusRequirementsText = linesToText(d.plusRequirements)
    draftForm.skillTagsText = linesToText(d.skillTags)
    draftForm.interviewFocusesText = linesToText(d.interviewFocuses)
    draftForm.nonNegotiablesText = linesToText(d.nonNegotiables)
  },
  { immediate: true }
)

const publishStats = computed(() => {
  const rows = demand.value?.publishChannels || []
  return {
    total: rows.length,
    published: rows.filter((item) => item.status === '已发布').length,
    pending: rows.filter((item) => item.status !== '已发布').length
  }
})

const vendorStats = computed(() => {
  const rows = visibleVendorSyncs.value
  return {
    total: rows.length,
    synced: rows.filter((item) => item.status === '已同步').length,
    pending: rows.filter((item) => ['待同步', '未启用', '已暂停'].includes(item.status)).length
  }
})

const sourceStats = computed(() => {
  return apps.value.reduce(
    (acc, item) => {
      if (item.sourceType === '网站投递') acc.website += 1
      else if (item.sourceType === '外包推荐') acc.vendor += 1
      else acc.other += 1
      return acc
    },
    { website: 0, vendor: 0, other: 0 }
  )
})

const sourceSummaryText = computed(() => {
  const parts = [`网站 ${sourceStats.value.website}`, `外包 ${sourceStats.value.vendor}`]
  if (sourceStats.value.other) parts.push(`其他 ${sourceStats.value.other}`)
  return parts.join(' / ')
})

const profileCompletion = computed(() => {
  const checks = [
    Boolean(String(draftForm.title || '').trim()),
    Boolean(String(draftForm.positionSequence || '').trim()),
    Array.isArray(draftForm.positionLevel) && draftForm.positionLevel.length > 0,
    Boolean(String(draftForm.reportTo || '').trim()),
    Boolean(String(draftForm.teamContext || '').trim()),
    parseMultilineText(draftForm.jobResponsibilitiesText).length >= 3,
    parseMultilineText(draftForm.mustRequirementsText).length >= 3,
    parseTagsText(draftForm.skillTagsText).length >= 3,
    parseMultilineText(draftForm.interviewFocusesText).length >= 3,
    Array.isArray(draftForm.preferredChannels) && draftForm.preferredChannels.length > 0
  ]
  const completed = checks.filter(Boolean).length
  return Math.round((completed / checks.length) * 100)
})

const selectedVendorNames = computed(() => {
  const vendorIds = Array.isArray(demand.value?.vendorIds) && demand.value?.vendorIds.length
    ? demand.value.vendorIds
    : (demand.value?.vendorSyncs || []).filter((item) => item.status !== '未启用').map((item) => item.vendorId)
  return vendorIds.map((item) => vendorName(item)).join('、')
})

function normalizeRoles(user) {
  if (!user) return []
  if (Array.isArray(user.roles) && user.roles.length) return user.roles.map(String)
  if (user.role) return [String(user.role)]
  return []
}

function statusType(status) {
  if (status === '进行中') return 'success'
  if (status === '待审批') return 'warning'
  if (status === '已关闭') return 'info'
  return 'default'
}

function handoffType(stage) {
  if (stage === '招聘中') return 'success'
  if (stage === 'HR处理中') return 'warning'
  return 'info'
}

function publishType(status) {
  if (status === '已发布') return 'success'
  if (status === '待发布') return 'warning'
  if (status === '已下线') return 'info'
  return 'default'
}

function vendorSyncType(status) {
  if (status === '已同步') return 'success'
  if (status === '待同步') return 'warning'
  if (status === '已暂停') return 'danger'
  return 'info'
}

function sourceType(type) {
  if (type === '网站投递') return 'success'
  if (type === '外包推荐') return 'warning'
  return 'info'
}

function stageType(stage) {
  if (stage === '通过') return 'success'
  if (stage === '淘汰') return 'danger'
  if (['一面', '终面'].includes(stage)) return 'warning'
  return 'info'
}

function formatDate(iso) {
  if (!iso) return '-'
  return String(iso).slice(0, 19).replace('T', ' ')
}

function candidateName(candidateId) {
  return store.candidateById(candidateId)?.name || candidateId
}

function userName(userId) {
  return store.users.find((u) => u.id === userId)?.name || userId || '-'
}

function vendorName(vendorId) {
  return store.vendorById(vendorId)?.name || vendorId || '-'
}

function hasItems(list) {
  return Array.isArray(list) && list.length > 0
}

function toArray(value) {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value === 'string' && value.trim()) return value.split(/[、,，\n]/).map((s) => s.trim()).filter(Boolean)
  return []
}

function linesToText(list) {
  return Array.isArray(list) ? list.join('\n') : ''
}

function parseMultilineText(value) {
  return Array.from(
    new Set(
      String(value || '')
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  )
}

function parseTagsText(value) {
  return Array.from(
    new Set(
      String(value || '')
        .split(/[\r\n,，、；;]/)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  )
}

function applyRoleTemplate(templateId) {
  const template = store.roleTemplateById(templateId)
  if (!template) return
  draftForm.title = template.title
  draftForm.demandType = template.demandType
  draftForm.positionSequence = template.positionSequence
  draftForm.positionLevel = toArray(template.positionLevel)
  draftForm.reportTo = template.reportTo
  draftForm.employmentIntent = template.employmentIntent
  draftForm.teamContext = template.teamContext
  draftForm.educationRequirement = template.educationRequirement
  draftForm.experienceRequirement = template.experienceRequirement
  draftForm.staffingStatus = template.staffingStatus
  draftForm.budgetRange = template.budgetRange
  draftForm.travelRequired = template.travelRequired
  draftForm.travelFrequency = template.travelFrequency
  draftForm.preferredChannels = [...template.preferredChannels]
  draftForm.vendorSyncEnabled = template.vendorSyncEnabled
  draftForm.vendorIds = template.vendorSyncEnabled ? store.vendors.map((item) => item.id) : []
  draftForm.vendorRequirement = template.vendorRequirement
  draftForm.vendorSla = template.vendorSla
  draftForm.jobResponsibilitiesText = linesToText(template.jobResponsibilities)
  draftForm.mustRequirementsText = linesToText(template.mustRequirements)
  draftForm.plusRequirementsText = linesToText(template.plusRequirements)
  draftForm.skillTagsText = linesToText(template.skillTags)
  draftForm.interviewFocusesText = linesToText(template.interviewFocuses)
  draftForm.nonNegotiablesText = linesToText(template.nonNegotiables)
  ElMessage.success(`已套用${template.label}模板`)
}

function goRoleTemplates() {
  router.push('/settings/role-templates')
}

function resetDraft() {
  const d = demand.value
  if (!d) return
  draftForm.roleTemplateId = d.roleTemplateId || ''
  draftForm.title = d.title || ''
  draftForm.demandType = d.demandType || '新增'
  draftForm.headcount = Number(d.headcount || 1)
  draftForm.orgUnit = d.orgUnit || ''
  draftForm.location = d.location || ''
  draftForm.targetStartDate = d.targetStartDate || ''
  draftForm.employmentIntent = d.employmentIntent || '外包'
  draftForm.positionSequence = d.positionSequence || ''
  draftForm.positionLevel = toArray(d.positionLevel)
  draftForm.reportTo = d.reportTo || ''
  draftForm.teamContext = d.teamContext || ''
  draftForm.educationRequirement = d.educationRequirement || ''
  draftForm.experienceRequirement = d.experienceRequirement || ''
  draftForm.staffingStatus = d.staffingStatus || '待确认'
  draftForm.budgetRange = d.budgetRange || ''
  draftForm.travelRequired = Boolean(d.travelRequired)
  draftForm.travelFrequency = d.travelFrequency || ''
  draftForm.preferredChannels = Array.isArray(d.preferredChannels) ? [...d.preferredChannels] : []
  draftForm.vendorSyncEnabled = typeof d.vendorSyncEnabled === 'boolean' ? d.vendorSyncEnabled : d.employmentIntent === '外包'
  draftForm.vendorIds = Array.isArray(d.vendorIds) ? [...d.vendorIds] : []
  draftForm.vendorRequirement = d.vendorRequirement || ''
  draftForm.vendorSla = d.vendorSla || ''
  draftForm.recruitmentOwnerUserId = d.recruitmentOwnerUserId || store.currentUserId
  draftForm.hrOwnerUserId = d.hrOwnerUserId || ''
  draftForm.resumeReceiverUserId = d.resumeReceiverUserId || store.currentUserId
  draftForm.jobResponsibilitiesText = linesToText(d.jobResponsibilities)
  draftForm.mustRequirementsText = linesToText(d.mustRequirements)
  draftForm.plusRequirementsText = linesToText(d.plusRequirements)
  draftForm.skillTagsText = linesToText(d.skillTags)
  draftForm.interviewFocusesText = linesToText(d.interviewFocuses)
  draftForm.nonNegotiablesText = linesToText(d.nonNegotiables)
}

function buildDraftPatch() {
  const preferredChannels = Array.isArray(draftForm.preferredChannels)
    ? Array.from(new Set(draftForm.preferredChannels.filter(Boolean)))
    : []
  const vendorIds = draftForm.vendorSyncEnabled
    ? Array.from(new Set((draftForm.vendorIds || []).filter(Boolean)))
    : []

  return {
    roleTemplateId: String(draftForm.roleTemplateId || '').trim(),
    title: String(draftForm.title || '').trim(),
    demandType: String(draftForm.demandType || '新增').trim(),
    headcount: Number(draftForm.headcount || 1),
    orgUnit: String(draftForm.orgUnit || '').trim(),
    location: String(draftForm.location || '').trim(),
    targetStartDate: String(draftForm.targetStartDate || '').trim(),
    employmentIntent: draftForm.employmentIntent,
    positionSequence: String(draftForm.positionSequence || '').trim(),
    positionLevel: (Array.isArray(draftForm.positionLevel) ? draftForm.positionLevel.filter(Boolean).join('、') : ''),
    reportTo: String(draftForm.reportTo || '').trim(),
    teamContext: String(draftForm.teamContext || '').trim(),
    educationRequirement: String(draftForm.educationRequirement || '').trim(),
    experienceRequirement: String(draftForm.experienceRequirement || '').trim(),
    staffingStatus: String(draftForm.staffingStatus || '').trim(),
    budgetRange: String(draftForm.budgetRange || '').trim(),
    travelRequired: Boolean(draftForm.travelRequired),
    travelFrequency: draftForm.travelRequired ? String(draftForm.travelFrequency || '').trim() : '',
    preferredChannels,
    vendorSyncEnabled: Boolean(draftForm.vendorSyncEnabled),
    vendorIds,
    vendorRequirement: draftForm.vendorSyncEnabled ? String(draftForm.vendorRequirement || '').trim() : '',
    vendorSla: draftForm.vendorSyncEnabled ? String(draftForm.vendorSla || '').trim() : '',
    recruitmentOwnerUserId: draftForm.recruitmentOwnerUserId,
    hrOwnerUserId: draftForm.hrOwnerUserId,
    resumeReceiverUserId: draftForm.resumeReceiverUserId,
    jobResponsibilities: parseMultilineText(draftForm.jobResponsibilitiesText),
    mustRequirements: parseMultilineText(draftForm.mustRequirementsText),
    plusRequirements: parseMultilineText(draftForm.plusRequirementsText),
    skillTags: parseTagsText(draftForm.skillTagsText),
    interviewFocuses: parseMultilineText(draftForm.interviewFocusesText),
    nonNegotiables: parseMultilineText(draftForm.nonNegotiablesText)
  }
}

function validateDraftPatch(patch, strict = false) {
  if (!patch.title) return ElMessage.warning('请填写岗位')
  if (!patch.positionLevel) return ElMessage.warning('请选择职级/级别')
  if (!patch.orgUnit) return ElMessage.warning('请选择部门/组织')
  if (!patch.reportTo) return ElMessage.warning('请填写汇报对象')
  if (!patch.location) return ElMessage.warning('请填写地点')
  if (!patch.targetStartDate) return ElMessage.warning('请选择到岗日')
  if (!patch.staffingStatus) return ElMessage.warning('请选择编制状态')
  if (!patch.recruitmentOwnerUserId) return ElMessage.warning('请选择招聘负责人')
  if (!patch.hrOwnerUserId) return ElMessage.warning('请选择HR负责人')
  if (!patch.resumeReceiverUserId) return ElMessage.warning('请选择简历接收人')
  if (patch.travelRequired && !patch.travelFrequency) return ElMessage.warning('请填写差旅频次')

  if (!strict) return true

  if (patch.jobResponsibilities.length < 3) return ElMessage.warning('请至少填写 3 条岗位职责')
  if (patch.skillTags.length < 3) return ElMessage.warning('请至少填写 3 个关键技能')
  if (patch.interviewFocuses.length < 3) return ElMessage.warning('请至少填写 3 项面试评估维度')
  if (patch.preferredChannels.length === 0) return ElMessage.warning('请至少选择 1 个推荐渠道')
  if (patch.employmentIntent === '外包' && !patch.vendorSyncEnabled) return ElMessage.warning('外包岗位请开启外包同步或改为正编')
  if (patch.vendorSyncEnabled && patch.vendorIds.length === 0) return ElMessage.warning('请至少选择 1 家外包单位')
  if (patch.vendorSyncEnabled && !patch.vendorRequirement) return ElMessage.warning('请补充供应商说明，明确筛选口径')

  return true
}

function saveDraft() {
  if (!canEditDraft.value) return
  const patch = buildDraftPatch()
  if (validateDraftPatch(patch) !== true) return
  store.updateDemandBasics(props.id, patch)
  ElMessage.success('已保存草稿')
}

async function submitApproval() {
  const patch = buildDraftPatch()
  if (validateDraftPatch(patch, true) !== true) return
  store.updateDemandBasics(props.id, patch)
  store.submitDemandApproval(props.id)
  ElMessage.success('已提交审批')
}

async function approve() {
  store.approveDemand(props.id)
  ElMessage.success('审批通过，需求已自动转交HR')
}

async function reject() {
  await ElMessageBox.confirm('确认驳回该需求？将回到草稿状态。', '提示', { type: 'warning' })
  store.rejectDemand(props.id)
  ElMessage.success('已驳回')
}

async function publishChannel(channelId) {
  store.publishDemandChannel(props.id, channelId)
  ElMessage.success('已发布招聘网站')
}

async function closeChannel(channelId) {
  store.closeDemandChannel(props.id, channelId)
  ElMessage.success('已下线招聘网站')
}

async function syncVendor(vendorId) {
  store.syncDemandVendor(props.id, vendorId)
  ElMessage.success('已同步外包单位')
}

async function pauseVendor(vendorId) {
  store.pauseDemandVendorSync(props.id, vendorId)
  ElMessage.success('已暂停外包同步')
}

async function close() {
  await ElMessageBox.confirm('确认关闭该需求？关闭后不可再新增应聘。', '提示', { type: 'warning' })
  store.closeDemand(props.id)
  ElMessage.success('已关闭需求')
}

function goApplication(appId) {
  router.push(`/applications/${appId}`)
}

function goCandidate(candidateId) {
  router.push(`/candidates/${candidateId}`)
}
function goAddCandidate() {
  router.push({ path: '/candidates', query: { autoCreate: 'true', demandId: demand.value?.id } })
}

function scrollToCandidates() {
  const el = document.getElementById('candidates')
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function scrollToPublish() {
  const el = document.getElementById('publish-channels')
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function scrollToVendorSync() {
  const el = document.getElementById('vendor-sync')
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<style scoped>
.sticky-header-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  padding: 18px 20px;
  background: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-light);
  border-radius: 12px 12px 0 0;
  margin-bottom: 12px;
}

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

.scope-tip {
  margin-top: 8px;
  font-size: 12px;
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 999px;
  display: inline-flex;
  padding: 4px 10px;
}

.right {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}



.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.draft-form {
  margin-bottom: 12px;
  padding: 16px;
  border: 1px solid rgba(123, 82, 254, 0.08);
  border-radius: 14px;
  background: linear-gradient(180deg, #fbfaff 0%, #ffffff 100%);
}

.draft-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 16px;
  padding: 14px 16px;
  border: 1px solid rgba(123, 82, 254, 0.12);
  border-radius: 12px;
  background: rgba(123, 82, 254, 0.05);
}

.draft-banner-title {
  font-size: 15px;
  font-weight: 800;
  color: #312e81;
}

.draft-banner-sub {
  margin-top: 4px;
  font-size: 12px;
  line-height: 18px;
  color: #6b7280;
}

.draft-progress {
  min-width: 220px;
}

.draft-progress-label {
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 700;
  color: #4f46e5;
  text-align: right;
}

.template-field {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.template-select {
  flex: 1;
}

.form-section + .form-section {
  margin-top: 16px;
}

.form-section-title {
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 800;
  color: #312e81;
}

.draft-tip {
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8fafc;
  color: #64748b;
  font-size: 12px;
  line-height: 18px;
}

.summary-card {
  padding: 16px 18px;
  border: 1px solid rgba(123, 82, 254, 0.08);
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(123, 82, 254, 0.06) 0%, rgba(255, 255, 255, 0.92) 100%);
}

.summary-card--clickable {
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.summary-card--clickable:hover {
  border-color: rgba(123, 82, 254, 0.4);
  box-shadow: 0 2px 12px rgba(123, 82, 254, 0.12);
}

.summary-label {
  color: #6b7280;
  font-size: 12px;
}

.summary-value {
  margin-top: 8px;
  color: var(--brand-primary);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.2;
}

.summary-meta {
  margin-top: 8px;
  color: #8a90a5;
  font-size: 12px;
  line-height: 18px;
}

.section-title {
  margin-top: 18px;
  margin-bottom: 8px;
  font-weight: 800;
  scroll-margin-top: 150px;
}

.candidate-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 18px;
  margin-bottom: 8px;
  gap: 12px;
  scroll-margin-top: 150px;
}

.candidate-section-header .section-title {
  margin: 0;
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 8px;
}

.profile-card {
  padding: 14px 16px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #fcfcff;
}

.profile-card--wide {
  grid-column: span 2;
}

.profile-card-title {
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 800;
  color: #1f2937;
}

.profile-card-body,
.profile-empty {
  color: #475569;
  font-size: 13px;
  line-height: 20px;
}

.profile-list {
  margin: 0;
  padding-left: 18px;
  color: #475569;
  font-size: 13px;
  line-height: 20px;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.timeline {
  display: grid;
  gap: 10px;
}

.timeline-item {
  display: flex;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #fcfcff;
}

.timeline-dot {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: var(--brand-primary);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
  flex: 0 0 auto;
}

.timeline-body {
  min-width: 0;
}

.timeline-title {
  font-weight: 700;
  color: #1f2937;
  font-size: 13px;
}

.timeline-note {
  font-weight: 400;
  color: #64748b;
}

.timeline-meta {
  margin-top: 2px;
  color: #64748b;
  font-size: 12px;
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

@media (max-width: 1200px) {
  .summary-grid,
  .profile-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .draft-banner {
    flex-direction: column;
    align-items: flex-start;
  }

  .draft-progress {
    width: 100%;
    min-width: 0;
  }

  .draft-progress-label {
    text-align: left;
  }
}

@media (max-width: 768px) {
  .header {
    flex-direction: column;
  }

  .right {
    width: 100%;
    justify-content: flex-start;
  }

  .summary-grid,
  .profile-grid {
    grid-template-columns: 1fr;
  }

  .profile-card--wide {
    grid-column: span 1;
  }
}
</style>
