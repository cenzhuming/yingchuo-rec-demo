<template>
  <el-container class="layout">
    <el-aside class="sidebar-container aside" :class="{ 'is-collapsed': isCollapsed }" :width="isCollapsed ? '64px' : '210px'">
      <div class="brand">
        <div class="brand-left">
          <img class="brand-logo" src="/yingchuo-logo.png" alt="盈绰数科 logo" />
          <div class="brand-title" v-show="!isCollapsed">盈绰数科招聘系统</div>
        </div>
        <div class="collapse-button" @click="toggleCollapse">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" aria-hidden="false" width="16px" height="16px" style="width: 16px; height: 16px; outline: none">
            <path
              fill="currentColor"
              d="M896 192H128v128h768zm0 256H384v128h512zm0 256H128v128h768zM320 384 128 512l192 128z"
            />
          </svg>
        </div>
      </div>

      <el-menu :default-active="active" router class="menu" :collapse="isCollapsed" :collapse-transition="false">
        <el-menu-item index="/dashboard">
          <el-icon><House /></el-icon>
          <span>管理看板</span>
        </el-menu-item>
        <el-menu-item v-if="canAccessWorkbench" index="/role-workbench">
          <el-icon><Document /></el-icon>
          <span>工作台</span>
        </el-menu-item>
        <el-menu-item v-if="canAccessDemands" index="/demands">
          <el-icon><Document /></el-icon>
          <span>招聘需求</span>
        </el-menu-item>
        <el-menu-item v-if="canAccessCandidates" index="/candidates">
          <el-icon><User /></el-icon>
          <span>候选人</span>
        </el-menu-item>
        <el-menu-item v-if="canAccessInterviewBoard" index="/interview-board">
          <el-icon><Calendar /></el-icon>
          <span>面试台账</span>
        </el-menu-item>
        <el-menu-item v-if="canAccessSalaryOverview" index="/salary-board">
          <el-icon><Document /></el-icon>
          <span>定薪总览</span>
        </el-menu-item>
        <el-menu-item v-if="canAccessOffers" index="/offers">
          <el-icon><Checked /></el-icon>
          <span>录用入职</span>
        </el-menu-item>
        <el-menu-item v-if="canAccessEngagements" index="/engagements">
          <el-icon><Suitcase /></el-icon>
          <span>在岗台账</span>
        </el-menu-item>
        <el-sub-menu v-if="canAccessSettings" index="/settings">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>系统配置</span>
          </template>
          <el-menu-item v-if="canAccessRoleTemplates" index="/settings/role-templates">
            <el-icon><Document /></el-icon>
            <span>岗位模板</span>
          </el-menu-item>
          <el-menu-item v-if="canAccessWorkflowConfig" index="/settings/workflow-config">
            <el-icon><Tools /></el-icon>
            <span>流程引擎配置</span>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <el-container class="main-container content" :class="{ 'is-collapsed': isCollapsed }">
      <el-header class="navbar header fixed-header" :class="{ 'is-collapsed': isCollapsed }" height="60px">
        <div class="tags-view tag-container header-left">
          <span class="arrow-left" :style="{ display: showArrowLeft ? 'inline-flex' : 'none' }" @click="scrollLeft">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" aria-hidden="false" width="16px" height="16px" style="width: 16px; height: 16px; outline: none">
              <path
                fill="currentColor"
                d="M609.408 149.376 277.76 489.6a32 32 0 0 0 0 44.672l331.648 340.352a29.12 29.12 0 0 0 41.728 0 30.59 30.59 0 0 0 0-42.752L339.264 511.936l311.872-319.872a30.59 30.59 0 0 0 0-42.688 29.12 29.12 0 0 0-41.728 0"
              />
            </svg>
          </span>

          <div ref="scrollContainerRef" class="scroll-container" @wheel.prevent="onWheel">
            <div ref="tabListRef" class="tab select-none" :style="tabTransformStyle">
              <div
                v-for="tab in tabs"
                :key="tab.key"
                class="scroll-item"
                :class="{ 'is-closable': !tab.affix, 'is-active': tab.key === activeKey }"
                @click="goTab(tab.key)"
                @contextmenu.prevent="openContextMenu($event, tab.key)"
              >
                <span class="tag-title">{{ tab.label }}</span>
                <span v-if="!tab.affix" class="tag-close" @click.stop="closeTab(tab.key)">×</span>
              </div>
            </div>
          </div>

          <span class="arrow-right" :style="{ display: showArrowRight ? 'inline-flex' : 'none' }" @click="scrollRight">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" aria-hidden="false" width="16px" height="16px" style="width: 16px; height: 16px; outline: none">
              <path
                fill="currentColor"
                d="M340.864 149.312a30.59 30.59 0 0 0 0 42.752L652.736 512 340.864 831.872a30.59 30.59 0 0 0 0 42.752 29.12 29.12 0 0 0 41.728 0L714.24 534.336a32 32 0 0 0 0-44.672L382.592 149.376a29.12 29.12 0 0 0-41.728 0z"
              />
            </svg>
          </span>

          <ul v-show="contextMenu.visible" class="contextmenu" :style="contextMenuStyle">
            <li @click="reloadPage">重新加载</li>
            <li @click="closeCurrent">关闭当前标签页</li>
            <li @click="closeOthers">关闭其他标签页</li>
            <li @click="closeAll">关闭全部标签页</li>
          </ul>
        </div>
        <div class="header-right">
          <el-dropdown class="user-switch" trigger="click" placement="bottom-end" @command="changeCurrentUser">
            <button class="user-switch__trigger" type="button">
              <span class="user-switch__label">{{ currentUser?.name || '请选择用户' }}</span>
              <el-icon class="user-switch__icon"><ArrowDown /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu class="user-switch__menu">
                <el-dropdown-item
                  v-for="user in userOptions"
                  :key="user.id"
                  :command="user.id"
                  :disabled="user.id === store.currentUserId"
                >
                  <div class="user-option">
                    <div class="user-option__header">
                      <span class="user-option__name">{{ user.name }}</span>
                      <el-tag v-if="user.id === store.currentUserId" size="small" type="success" effect="plain">当前</el-tag>
                    </div>
                    <div class="user-option__meta">
                      {{ user.roleLabel }}
                      <template v-if="user.orgName"> · {{ user.orgName }}</template>
                    </div>
                  </div>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { House, Document, User, Suitcase, Checked, ArrowDown, Calendar, Setting, Tools } from '@element-plus/icons-vue'
import { useDemoStore } from '../stores/demo'
import { useTabsStore } from '../stores/tabs'

const route = useRoute()
const router = useRouter()
const store = useDemoStore()
const tabsStore = useTabsStore()

const isCollapsed = ref(false)

const active = computed(() => {
  const p = route.path
  if (p.startsWith('/role-workbench')) return '/role-workbench'
  if (p.startsWith('/hiring-board')) return '/role-workbench'
  if (p.startsWith('/interviewer-board')) return '/role-workbench'
  if (p.startsWith('/hr-board')) return '/role-workbench'
  if (p.startsWith('/demands')) return '/demands'
  if (p.startsWith('/candidates')) return '/candidates'
  if (p.startsWith('/interview-board')) return '/interview-board'
  if (p.startsWith('/settings/role-templates')) return '/settings/role-templates'
  if (p.startsWith('/settings/workflow-config')) return '/settings/workflow-config'
  if (p.startsWith('/salary-board')) return '/salary-board'
  if (p.startsWith('/offers')) return '/offers'
  if (p.startsWith('/onboarding')) return '/role-workbench'
  if (p.startsWith('/engagements')) return '/engagements'
  if (p.startsWith('/vendor-tasks')) return '/role-workbench'
  return '/dashboard'
})

const currentUser = computed(() => store.currentUser)
const currentUserRoles = computed(() => store.currentUserRoles)
const userOptions = computed(() =>
  store.users.map((user) => ({
    id: user.id,
    name: user.name,
    roleLabel: store.userDisplayRoleById(user.id),
    orgName: user.orgName || ''
  }))
)
const tabs = computed(() => tabsStore.tabs)
const activeKey = computed(() => resolveTabIdentity(route).key)

const scrollContainerRef = ref(null)
const tabListRef = ref(null)
const scrollOffset = ref(0)
const maxOffset = ref(0)
const showArrowLeft = computed(() => scrollOffset.value > 0)
const showArrowRight = computed(() => scrollOffset.value < maxOffset.value - 1)
const tabTransformStyle = computed(() => ({
  transform: `translateX(-${scrollOffset.value}px)`,
  transition: 'transform 0.2s ease'
}))

const contextMenu = ref({ visible: false, x: 0, y: 0, tabKey: '' })
const contextMenuStyle = computed(() => ({ left: `${contextMenu.value.x}px`, top: `${contextMenu.value.y}px` }))

function hasAnyRole(roles) {
  return currentUserRoles.value.includes('Admin') || roles.some((role) => currentUserRoles.value.includes(role))
}

const canAccessHiringBoard = computed(() => hasAnyRole(['Manager', 'HiringLead']))
const canAccessInterviewerBoard = computed(() => hasAnyRole(['Interviewer']))
const canAccessHrBoard = computed(() => hasAnyRole(['HR']))
const canAccessCandidates = computed(() => hasAnyRole(['Manager', 'HiringLead', 'Interviewer', 'HR', 'Vendor']))
const canAccessRoleTemplates = computed(() => hasAnyRole(['Admin', 'HR', 'HiringLead']))
const canAccessWorkflowConfig = computed(() => hasAnyRole(['Admin', 'HR']))
const canAccessSettings = computed(() => canAccessRoleTemplates.value || canAccessWorkflowConfig.value)
const canAccessSalaryOverview = computed(() => hasAnyRole(['HR', 'HiringLead']))
const canAccessInterviewBoard = computed(() => hasAnyRole(['Manager', 'HiringLead', 'Interviewer', 'HR']))
const canAccessVendorBoard = computed(() => hasAnyRole(['HR', 'Vendor']))
const canAccessDemands = computed(() => hasAnyRole(['Manager', 'HiringLead', 'HR', 'Vendor']))
const canAccessOffers = computed(() => hasAnyRole(['Manager', 'HiringLead', 'HR', 'Vendor']))
const canAccessEngagements = computed(() => hasAnyRole(['Manager', 'HiringLead', 'HR', 'Vendor']))
const canAccessWorkbench = computed(() => canAccessHiringBoard.value || canAccessInterviewerBoard.value || canAccessHrBoard.value || canAccessVendorBoard.value)
const defaultWorkbenchPath = computed(() => {
  if (canAccessWorkbench.value) return '/role-workbench'
  if (canAccessDemands.value) return '/demands'
  if (canAccessCandidates.value) return '/candidates'
  return '/dashboard'
})

function resolveTabIdentity(r) {
  if (String(r?.path || '').startsWith('/role-workbench')) {
    return { key: '/role-workbench', path: r.fullPath || '/role-workbench', label: '工作台' }
  }
  return { key: r.fullPath, path: r.fullPath, label: routeTabLabel(r) }
}

function routeTabLabel(r) {
  const name = String(r?.name || '')
  const id = r?.params?.id ? String(r.params.id) : ''

  if (name === 'dashboard') return '管理看板'
  if (name === 'hiringWorkbench') return '工作台'
  if (name === 'interviewerWorkbench') return '工作台'
  if (name === 'hrWorkbench') return '工作台'
  if (name === 'roleWorkbench') return '工作台'
  if (name === 'demands') return '招聘需求'
  if (name === 'demandDetail') {
    const demand = store.demandById(id)
    return demand ? `需求 ${demand.id} · ${demand.title}` : `需求 ${id || '详情'}`
  }
  if (name === 'candidates') return '候选人'
  if (name === 'candidateDetail') {
    const candidate = store.candidateById(id)
    return candidate ? `候选人 ${candidate.name}` : `候选人 ${id || '详情'}`
  }
  if (name === 'roleTemplates') return '岗位模板'
  if (name === 'workflowConfig') return '流程引擎配置'
  if (name === 'interviewBoard') return '面试台账'
  if (name === 'salaryBoard') return '定薪总览'
  if (name === 'applicationDetail') return `应聘 ${id || '详情'}`
  if (name === 'offers') return '录用入职'
  if (name === 'offerDetail') return `录用单 ${id || '详情'}`
  if (name === 'onboardingDetail') return `入职资料 ${id || '详情'}`
  if (name === 'engagements') return '在岗台账'
  if (name === 'engagementDetail') return `台账 ${id || '详情'}`
  if (name === 'vendorTasks') return '工作台'

  return '页面'
}

watch(
  () => route.fullPath,
  () => {
    if (route.path === '/' || !route.name) {
      tabsStore.remove('/')
      return
    }
    const affix = route.path === '/dashboard'
    const tab = resolveTabIdentity(route)
    tabsStore.upsert({ key: tab.key, path: tab.path, label: tab.label, affix })
  },
  { immediate: true }
)

function goTab(key) {
  const k = String(key || '')
  if (!k || k === activeKey.value) return
  const target = tabsStore.tabs.find((tab) => tab.key === k)?.path || k
  router.push(target).catch(() => {})
}

function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value
}

function routeAllowedByRole(targetRoute) {
  const allowedRoles = Array.isArray(targetRoute?.meta?.allowedRoles) ? targetRoute.meta.allowedRoles : []
  if (!allowedRoles.length) return true
  return currentUserRoles.value.includes('Admin') || allowedRoles.some((role) => currentUserRoles.value.includes(role))
}

function resolveRouteAfterUserSwitch() {
  if (!routeAllowedByRole(route)) return defaultWorkbenchPath.value
  if (route.name === 'demandDetail' && !store.scopedDemandById(String(route.params?.id || ''))) return '/demands'
  return route.fullPath
}

function changeCurrentUser(userId) {
  const nextUserId = String(userId || '')
  if (!nextUserId || nextUserId === store.currentUserId) return
  store.setCurrentUser(nextUserId)
  tabsStore.clearToAffix()
  const target = resolveRouteAfterUserSwitch()
  router.replace(target).catch(() => {})
}

function closeTab(key) {
  onTabRemove(key)
}

function onTabRemove(key) {
  const k = String(key || '')
  const list = tabsStore.tabs
  const idx = list.findIndex((t) => t.key === k)
  if (idx < 0) return
  if (list[idx]?.affix) return

  const isActive = k === route.fullPath
  let next = ''
  if (isActive) {
    next = list[idx + 1]?.key || list[idx - 1]?.key || '/dashboard'
  }

  tabsStore.remove(k)

  if (isActive && next && next !== route.fullPath) {
    router.push(next).catch(() => {})
  }
}

function updateMaxOffset() {
  const container = scrollContainerRef.value
  const list = tabListRef.value
  if (!container || !list) return
  const max = Math.max(0, list.scrollWidth - container.clientWidth)
  maxOffset.value = max
  if (scrollOffset.value > max) scrollOffset.value = max
}

function ensureActiveVisible() {
  const container = scrollContainerRef.value
  const list = tabListRef.value
  if (!container || !list) return
  const activeEl = list.querySelector('.scroll-item.is-active')
  if (!activeEl) return
  const c = container.getBoundingClientRect()
  const a = activeEl.getBoundingClientRect()
  const leftOverflow = a.left - c.left
  const rightOverflow = a.right - c.right
  if (leftOverflow < 0) {
    scrollOffset.value = Math.max(0, scrollOffset.value + leftOverflow - 12)
  } else if (rightOverflow > 0) {
    scrollOffset.value = Math.min(maxOffset.value, scrollOffset.value + rightOverflow + 12)
  }
}

function scrollLeft() {
  scrollOffset.value = Math.max(0, scrollOffset.value - 200)
}

function scrollRight() {
  scrollOffset.value = Math.min(maxOffset.value, scrollOffset.value + 200)
}

function onWheel(e) {
  const delta = e?.deltaY || e?.deltaX || 0
  if (!delta) return
  scrollOffset.value = Math.min(maxOffset.value, Math.max(0, scrollOffset.value + delta))
}

function openContextMenu(e, tabKey) {
  const k = String(tabKey || '')
  if (!k) return
  contextMenu.value = { visible: true, x: e.clientX, y: e.clientY, tabKey: k }
}

function closeContextMenu() {
  if (!contextMenu.value.visible) return
  contextMenu.value = { visible: false, x: 0, y: 0, tabKey: '' }
}

function reloadPage() {
  closeContextMenu()
  window.location.reload()
}

function closeCurrent() {
  const k = contextMenu.value.tabKey
  closeContextMenu()
  onTabRemove(k)
}

function closeOthers() {
  const k = contextMenu.value.tabKey
  closeContextMenu()
  const list = tabsStore.tabs.slice()
  for (const tab of list) {
    if (tab.affix) continue
    if (tab.key === k) continue
    tabsStore.remove(tab.key)
  }
  if (route.fullPath !== k) router.push(k).catch(() => {})
}

function closeAll() {
  closeContextMenu()
  tabsStore.clearToAffix()
  if (route.path !== '/dashboard') router.push('/dashboard').catch(() => {})
}

watch(
  () => [tabs.value.length, activeKey.value],
  async () => {
    await nextTick()
    updateMaxOffset()
    ensureActiveVisible()
  },
  { immediate: true }
)

function onResize() {
  updateMaxOffset()
  ensureActiveVisible()
}

function onDocClick() {
  closeContextMenu()
}

onMounted(() => {
  window.addEventListener('resize', onResize)
  document.addEventListener('click', onDocClick)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  document.removeEventListener('click', onDocClick)
})

const breadcrumbs = computed(() => {
  const p = route.path

  if (p === '/dashboard') return [{ label: '管理看板', path: '/dashboard' }]
  if (p.startsWith('/hiring-board')) return [{ label: '工作台', path: defaultWorkbenchPath.value }]
  if (p.startsWith('/interviewer-board')) return [{ label: '工作台', path: defaultWorkbenchPath.value }]
  if (p.startsWith('/hr-board')) return [{ label: '工作台', path: defaultWorkbenchPath.value }]
  if (p.startsWith('/role-workbench')) return [{ label: '工作台', path: '/role-workbench' }]

  if (/^\/demands\/[^/]+$/.test(p)) {
    return [
      { label: '招聘需求', path: '/demands' },
      { label: '需求详情', path: route.fullPath }
    ]
  }
  if (p.startsWith('/demands')) return [{ label: '招聘需求', path: '/demands' }]

  if (/^\/candidates\/[^/]+$/.test(p)) {
    return [
      { label: '候选人', path: '/candidates' },
      { label: '候选人详情', path: route.fullPath }
    ]
  }
  if (p.startsWith('/candidates')) return [{ label: '候选人', path: '/candidates' }]

  if (p.startsWith('/settings/role-templates')) return [{ label: '岗位模板', path: '/settings/role-templates' }]
  if (p.startsWith('/settings/workflow-config')) return [{ label: '流程引擎配置', path: '/settings/workflow-config' }]

  if (p.startsWith('/interview-board')) return [{ label: '面试台账', path: '/interview-board' }]

  if (p.startsWith('/salary-board')) return [{ label: '定薪总览', path: '/salary-board' }]

  if (p === '/offers') return [{ label: '录用入职', path: '/offers' }]
  if (p.startsWith('/offers/')) {
    return [
      { label: '录用入职', path: '/offers' },
      { label: '录用单', path: route.fullPath }
    ]
  }

  if (p.startsWith('/onboarding/')) {
    return [{ label: '入职详情', path: route.fullPath }]
  }

  if (p === '/engagements') return [{ label: '在岗台账', path: '/engagements' }]
  if (p.startsWith('/engagements/')) {
    return [
      { label: '在岗台账', path: '/engagements' },
      { label: '台账详情', path: route.fullPath }
    ]
  }

  if (p.startsWith('/vendor-tasks')) return [{ label: '工作台', path: '/role-workbench' }]

  if (p.startsWith('/applications/')) return [{ label: '应聘详情', path: route.fullPath }]

  return [{ label: '管理看板', path: '/dashboard' }]
})
</script>

<style scoped>
.layout {
  height: 100%;
  padding: 0;
  gap: 0;
}

.aside {
  background: var(--pure-theme-menu-bg) !important;
  color: var(--el-text-color-primary);
  border-right: none;
  overflow: hidden;
}

.brand {
  height: 60px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: transparent;
  border-bottom: none;
}

.content {
  overflow: hidden;
  background: transparent;
  height: 100%;
  min-height: 100%;
}

.brand-left {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.brand-logo {
  width: 28px;
  height: 28px;
  object-fit: contain;
  flex: 0 0 auto;
}

.brand-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--pure-theme-menu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.collapse-button {
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  cursor: pointer;
  color: var(--pure-theme-menu-title-hover);
  flex: 0 0 auto;
}

.collapse-button:hover {
  background: var(--pure-theme-menu-hover);
}

.menu {
  border-right: none;
  background: transparent;
}

.menu :deep(.el-menu--inline) {
  background: transparent !important;
}

.menu :deep(.el-sub-menu__title) {
  background: transparent !important;
}

.menu :deep(.el-menu-item) {
  color: var(--pure-theme-menu-text);
  border-radius: 4px;
  margin: 4px 8px;
  position: relative;
  background: transparent !important;
}

.menu :deep(.el-menu-item.is-active) {
  color: var(--pure-theme-sub-menu-active-text);
  font-weight: 600;
}

.menu :deep(.el-menu-item.is-active)::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 8px;
  background: linear-gradient(90deg, var(--pure-bg-gradient-start) 0, var(--pure-bg-gradient-end) 100%) !important;
  z-index: 0;
}

.menu :deep(.el-menu-item.is-active > *) {
  position: relative;
  z-index: 1;
  color: var(--pure-theme-sub-menu-active-text) !important;
}

.menu :deep(.el-menu-item.is-active .el-icon) {
  color: var(--pure-theme-sub-menu-active-text) !important;
}

.menu :deep(.el-menu-item:hover) {
  background: var(--pure-theme-menu-hover, var(--el-color-primary-light-9)) !important;
  color: var(--pure-theme-menu-title-hover);
}

.menu :deep(.el-menu-item .el-icon) {
  color: inherit;
}

.header {
  background: var(--pure-theme-menu-bg) !important;
  border-bottom: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 0 16px;
}

.fixed-header {
  background: var(--pure-theme-menu-bg) !important;
}

.fixed-header::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background:
    linear-gradient(
      90deg,
      rgb(var(--pure-bg-gradient-start-rgb) / var(--pure-bg-gradient-opacity)) 0%,
      rgb(var(--pure-bg-gradient-end-rgb) / var(--pure-bg-gradient-opacity)) 100%
    ),
    var(--el-bg-color-page);
}

.header-left {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  align-items: center;
}

.tags-view {
  background: transparent !important;
}

.tag-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  position: relative;
}

.arrow-left,
.arrow-right {
  width: 32px;
  height: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--el-text-color-regular);
  flex: 0 0 auto;
  background: transparent;
}

.scroll-container {
  flex: 1;
  min-width: 0;
  height: 100%;
  overflow: hidden;
  display: flex;
  align-items: center;
  background: transparent !important;
}

.tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  will-change: transform;
}

.scroll-item {
  height: 32px;
  padding: 0 12px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
  color: var(--el-text-color-secondary);
  background: transparent;
  white-space: nowrap;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;
}

.scroll-item:hover {
  color: var(--el-color-primary);
  background: rgba(255, 255, 255, 0.12);
}

.scroll-item.is-active {
  color: var(--el-color-primary);
  background: transparent;
  font-weight: 600;
}

.tag-title {
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tag-close {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary);
}

.tag-close:hover {
  background: rgba(0, 0, 0, 0.06);
  color: var(--el-text-color-primary);
}

.contextmenu {
  position: fixed;
  z-index: 9999;
  list-style: none;
  margin: 0;
  padding: 6px;
  width: 170px;
  border-radius: 8px;
  border: 1px solid var(--el-border-color-lighter);
  background: var(--el-bg-color);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
}

.contextmenu li {
  height: 32px;
  line-height: 32px;
  border-radius: 8px;
  padding: 0 10px;
  cursor: pointer;
  color: var(--el-text-color-regular);
}

.contextmenu li:hover {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}

.header-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 100%;
  background: transparent;
}

.user-switch {
  min-width: 0;
}

.user-switch__trigger {
  min-width: 0;
  max-width: 320px;
  height: 36px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  text-align: left;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background-color 0.2s ease;
}

.user-switch__trigger:hover {
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow: none;
  background: rgba(255, 255, 255, 0.08);
}

.user-switch__icon {
  flex: 0 0 auto;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.user-switch__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--el-text-color-regular);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
}

.header-right :deep(.user-switch__menu) {
  min-width: 272px;
}

.user-option {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 2px 0;
}

.user-option__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.user-option__name {
  color: var(--el-text-color-primary);
  font-size: 13px;
  font-weight: 600;
}

.user-option__meta {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.5;
}

.header-right :deep(.el-tag:first-child) {
  color: var(--el-color-primary);
  border-color: var(--el-color-primary-light-8);
  background: var(--el-color-primary-light-9);
}

.main {
  height: 100vh;
  overflow: auto;
  padding: 60px 0 0;
  background: transparent;
  min-height: 0;
}
</style>
