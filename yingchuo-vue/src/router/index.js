import { createRouter, createWebHashHistory } from 'vue-router'
import { useDemoStore } from '../stores/demo'

const routes = [
  { path: '/', redirect: '/dashboard' },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('../views/DashboardView.vue')
  },
  {
    path: '/role-workbench',
    name: 'roleWorkbench',
    component: () => import('../views/RoleWorkbenchView.vue'),
    meta: {
      label: '工作台',
      allowedRoles: ['Manager', 'HiringLead', 'Interviewer', 'HR', 'Vendor']
    }
  },
  {
    path: '/hiring-board',
    name: 'hiringWorkbench',
    redirect: (to) => ({
      path: '/role-workbench',
      query: { ...to.query, view: 'hiring' }
    }),
    meta: {
      label: '用人部门工作台',
      allowedRoles: ['Manager', 'HiringLead']
    }
  },
  {
    path: '/interviewer-board',
    name: 'interviewerWorkbench',
    redirect: (to) => ({
      path: '/role-workbench',
      query: { ...to.query, view: 'interviewer' }
    }),
    meta: {
      label: '面试官工作台',
      allowedRoles: ['Interviewer']
    }
  },
  {
    path: '/hr-board',
    name: 'hrWorkbench',
    redirect: (to) => ({
      path: '/role-workbench',
      query: { ...to.query, view: 'hr' }
    }),
    meta: {
      label: '招聘运营工作台',
      allowedRoles: ['HR']
    }
  },
  {
    path: '/demands',
    name: 'demands',
    component: () => import('../views/demands/DemandListView.vue'),
    meta: {
      label: '招聘需求',
      allowedRoles: ['Manager', 'HiringLead', 'HR', 'Vendor']
    }
  },
  {
    path: '/demands/:id',
    name: 'demandDetail',
    component: () => import('../views/demands/DemandDetailView.vue'),
    props: true,
    meta: {
      allowedRoles: ['Manager', 'HiringLead', 'Interviewer', 'HR', 'Vendor']
    }
  },
  {
    path: '/candidates',
    name: 'candidates',
    component: () => import('../views/candidates/CandidateListView.vue'),
    meta: {
      allowedRoles: ['Manager', 'HiringLead', 'Interviewer', 'HR', 'Vendor']
    }
  },
  {
    path: '/candidates/:id',
    name: 'candidateDetail',
    component: () => import('../views/candidates/CandidateDetailView.vue'),
    props: true,
    meta: {
      label: '候选人详情',
      allowedRoles: ['Manager', 'HiringLead', 'Interviewer', 'HR', 'Vendor']
    }
  },
  {
    path: '/applications/:id',
    name: 'applicationDetail',
    component: () => import('../views/applications/ApplicationDetailView.vue'),
    props: true,
    meta: {
      label: '应聘详情',
      allowedRoles: ['Manager', 'HiringLead', 'Interviewer', 'HR', 'Vendor']
    }
  },
  {
    path: '/offers',
    name: 'offers',
    component: () => import('../views/offers/OfferListView.vue'),
    meta: {
      allowedRoles: ['Manager', 'HiringLead', 'HR', 'Vendor']
    }
  },
  {
    path: '/interview-board',
    name: 'interviewBoard',
    component: () => import('../views/interviews/InterviewBoardView.vue'),
    meta: {
      label: '面试台账',
      allowedRoles: ['Manager', 'HiringLead', 'Interviewer', 'HR']
    }
  },
  {
    path: '/salary-board',
    name: 'salaryBoard',
    component: () => import('../views/salary/SalaryBoardView.vue'),
    meta: {
      allowedRoles: ['HR', 'HiringLead', 'Vendor']
    }
  },
  {
    path: '/salary-board/:caseId',
    name: 'salaryDetail',
    component: () => import('../views/salary/SalaryDetailView.vue'),
    props: true,
    meta: {
      label: '定薪详情',
      allowedRoles: ['HR', 'HiringLead', 'Vendor']
    }
  },
  {
    path: '/offers/:id',
    name: 'offerDetail',
    component: () => import('../views/offers/OfferDetailView.vue'),
    props: true,
    meta: {
      label: '录用单',
      allowedRoles: ['Manager', 'HiringLead', 'HR', 'Vendor']
    }
  },
  {
    path: '/onboarding/:id',
    name: 'onboardingDetail',
    component: () => import('../views/onboarding/OnboardingDetailView.vue'),
    props: true,
    meta: {
      label: '入职资料详情',
      allowedRoles: ['Manager', 'HiringLead', 'HR', 'Vendor']
    }
  },
  {
    path: '/engagements',
    name: 'engagements',
    component: () => import('../views/engagements/EngagementListView.vue'),
    meta: {
      label: '在岗台账',
      allowedRoles: ['Manager', 'HiringLead', 'HR', 'Vendor']
    }
  },
  {
    path: '/engagements/:id',
    name: 'engagementDetail',
    component: () => import('../views/engagements/EngagementDetailView.vue'),
    props: true,
    meta: {
      label: '台账详情',
      allowedRoles: ['Manager', 'HiringLead', 'HR', 'Vendor']
    }
  },
  {
    path: '/settings/role-templates',
    name: 'roleTemplates',
    component: () => import('../views/settings/RoleTemplateListView.vue'),
    meta: {
      label: '岗位模板',
      allowedRoles: ['Admin', 'HR', 'HiringLead']
    }
  },
  {
    path: '/settings/workflow-config',
    name: 'workflowConfig',
    component: () => import('../views/settings/WorkflowConfigListView.vue'),
    meta: {
      label: '流程引擎配置',
      allowedRoles: ['Admin', 'HR']
    }
  },
  {
    path: '/vendor-tasks',
    name: 'vendorTasks',
    component: () => import('../views/vendor/VendorTaskListView.vue'),
    meta: {
      label: '供应商工作台',
      allowedRoles: ['HR', 'Vendor']
    }
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to) => {
  const store = useDemoStore()
  const allowedRoles = Array.isArray(to.meta?.allowedRoles) ? to.meta.allowedRoles : []
  const currentRoles = store.currentUserRoles || []

  if (allowedRoles.length) {
    const hasAccess = currentRoles.includes('Admin') || allowedRoles.some((role) => currentRoles.includes(role))
    if (!hasAccess) {
      return '/dashboard'
    }
  }

  if (to.name === 'candidateDetail') {
    const id = String(to.params?.id || '')
    if (!store.scopedCandidateById(id)) {
      return '/candidates'
    }
  }
  if (to.name === 'applicationDetail') {
    const id = String(to.params?.id || '')
    if (!store.scopedApplicationById(id)) {
      return '/role-workbench'
    }
  }
  if (to.name === 'offerDetail') {
    const id = String(to.params?.id || '')
    if (!store.scopedOfferById(id)) {
      return '/offers'
    }
  }
  if (to.name === 'onboardingDetail') {
    const id = String(to.params?.id || '')
    if (!store.scopedOnboardingById(id)) {
      return '/role-workbench'
    }
  }
  if (to.name === 'engagementDetail') {
    const id = String(to.params?.id || '')
    if (!store.scopedEngagementById(id)) {
      return '/engagements'
    }
  }
  if (to.name === 'demandDetail') {
    const id = String(to.params?.id || '')
    if (!store.scopedDemandById(id)) {
      return '/demands'
    }
  }
  if (to.name === 'salaryDetail') {
    const id = String(to.params?.caseId || '')
    if (!store.salaryCaseById(id)) {
      return '/salary-board'
    }
  }

  return true
})

export default router
