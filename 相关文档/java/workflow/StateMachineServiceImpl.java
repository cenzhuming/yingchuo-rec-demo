package com.yingchuo.recruitment.workflow.service.impl;

import com.yingchuo.recruitment.workflow.dto.OperatorContext;
import com.yingchuo.recruitment.workflow.dto.TransitionResult;
import com.yingchuo.recruitment.workflow.dto.WorkflowNodeDto;
import com.yingchuo.recruitment.workflow.service.StateMachineService;
import com.yingchuo.recruitment.workflow.service.StateTransitionRepository;
import com.yingchuo.recruitment.workflow.service.StateDefRepository;
import com.yingchuo.recruitment.workflow.service.WorkflowDefRepository;
import com.yingchuo.recruitment.workflow.service.WorkflowNodeRepository;
import com.yingchuo.recruitment.workflow.service.EntityProcessInstRepository;
import com.yingchuo.recruitment.workflow.service.StateHistoryRepository;
import com.yingchuo.recruitment.workflow.service.GuardEvaluator;
import com.yingchuo.recruitment.workflow.service.EntityStateAccessor;
import com.yingchuo.recruitment.workflow.service.TransitionHookRegistry;
import com.yingchuo.recruitment.workflow.entity.StateTransition;
import com.yingchuo.recruitment.workflow.entity.StateDef;
import com.yingchuo.recruitment.workflow.entity.WorkflowDef;
import com.yingchuo.recruitment.workflow.entity.WorkflowNode;
import com.yingchuo.recruitment.workflow.entity.EntityProcessInst;
import com.yingchuo.recruitment.workflow.entity.StateHistory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.expression.Expression;
import org.springframework.expression.ExpressionParser;
import org.springframework.expression.spel.standard.SpelExpressionParser;
import org.springframework.expression.spel.SpelParserConfiguration;
import org.springframework.expression.common.TemplateParserContext;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 状态机引擎实现
 * <p>
 * 核心职责：按配置表驱动状态流转，不包含业务逻辑。
 * 业务副作用通过 TransitionHook(Before/After) 和领域事件解耦。
 */
@Service
public class StateMachineServiceImpl implements StateMachineService {

    private static final Logger log = LoggerFactory.getLogger(StateMachineServiceImpl.class);

    private final StateTransitionRepository transitionRepo;
    private final StateDefRepository stateDefRepo;
    private final WorkflowDefRepository workflowDefRepo;
    private final WorkflowNodeRepository workflowNodeRepo;
    private final EntityProcessInstRepository processInstRepo;
    private final StateHistoryRepository historyRepo;
    private final GuardEvaluator guardEvaluator;
    private final EntityStateAccessor entityStateAccessor;
    private final TransitionHookRegistry hookRegistry;
    private final ApplicationEventPublisher eventPublisher;

    public StateMachineServiceImpl(StateTransitionRepository transitionRepo,
                                   StateDefRepository stateDefRepo,
                                   WorkflowDefRepository workflowDefRepo,
                                   WorkflowNodeRepository workflowNodeRepo,
                                   EntityProcessInstRepository processInstRepo,
                                   StateHistoryRepository historyRepo,
                                   GuardEvaluator guardEvaluator,
                                   EntityStateAccessor entityStateAccessor,
                                   TransitionHookRegistry hookRegistry,
                                   ApplicationEventPublisher eventPublisher) {
        this.transitionRepo = transitionRepo;
        this.stateDefRepo = stateDefRepo;
        this.workflowDefRepo = workflowDefRepo;
        this.workflowNodeRepo = workflowNodeRepo;
        this.processInstRepo = processInstRepo;
        this.historyRepo = historyRepo;
        this.guardEvaluator = guardEvaluator;
        this.entityStateAccessor = entityStateAccessor;
        this.hookRegistry = hookRegistry;
        this.eventPublisher = eventPublisher;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public TransitionResult transition(String entityType, Long entityId,
                                       String actionCode, OperatorContext operator,
                                       Map<String, Object> params) {

        // ---- Step 1: 加载实体当前状态 & 流程实例 ----
        EntityProcessInst inst = processInstRepo
                .findByEntity(entityType, entityId, operator.getTenantId())
                .orElse(null);

        if (inst == null) {
            return TransitionResult.fail("PROCESS_NOT_FOUND",
                    "实体未启动流程: " + entityType + "/" + entityId);
        }

        String fromState = inst.getCurrentState();
        if (fromState == null) {
            fromState = entityStateAccessor.getInitialState(entityType, operator.getTenantId());
        }

        // 终态校验
        StateDef fromStateDef = stateDefRepo
                .findByCode(entityType, fromState, operator.getTenantId())
                .orElse(null);
        if (fromStateDef != null && fromStateDef.getIsFinal() == 1) {
            return TransitionResult.fail("ALREADY_FINAL",
                    "当前状态[" + fromStateDef.getStateName() + "]为终态，不可再流转");
        }

        // ---- Step 2: 查找流转规则 ----
        // 优先查 workflow_id 绑定的规则，其次查 entity_type 通用规则
        List<StateTransition> candidates = transitionRepo
                .findCandidates(entityType, fromState, actionCode,
                        inst.getWorkflowId(), operator.getTenantId());

        if (candidates.isEmpty()) {
            return TransitionResult.fail("TRANSITION_NOT_FOUND",
                    String.format("未找到流转规则: %s/%s + %s", entityType, fromState, actionCode));
        }

        // 按 priority 降序，取第一个通过守卫的规则
        StateTransition matched = null;
        String guardFailReason = null;
        for (StateTransition t : candidates) {
            if (t.getIsEnabled() == 0) continue;

            // ---- Step 3: 角色校验 ----
            if (t.getAllowedRoles() != null && !t.getAllowedRoles().isEmpty()) {
                if (!operator.hasAnyRole(t.getAllowedRoles())) {
                    continue; // 角色不符，尝试下一条
                }
            }

            // ---- Step 4: 守卫评估 ----
            if (t.getGuardExpr() != null && !t.getGuardExpr().isBlank()) {
                Map<String, Object> evalCtx = buildEvalContext(entityType, entityId, params, operator);
                GuardEvaluator.Result gr = guardEvaluator.evaluate(t.getGuardExpr(), evalCtx);
                if (!gr.isPassed()) {
                    guardFailReason = gr.getReason();
                    continue; // 守卫未通过，尝试下一条
                }
            }

            matched = t;
            break;
        }

        if (matched == null) {
            if (guardFailReason != null) {
                return TransitionResult.fail("GUARD_FAILED", "守卫校验未通过: " + guardFailReason);
            }
            return TransitionResult.fail("ROLE_DENIED", "当前角色无权执行此操作");
        }

        // ---- Step 5: 执行 BeforeHook ----
        hookRegistry.executeBeforeHooks(entityType, actionCode, entityId, params, operator);

        // ---- Step 6: 更新实体状态 + 流程实例当前节点 ----
        String toState = matched.getToState();
        entityStateAccessor.updateState(entityType, entityId, toState, params, operator);

        // 更新流程实例
        WorkflowNode nextNode = findNodeByAction(inst.getWorkflowId(), matched.getActionCode(), operator.getTenantId());
        if (nextNode != null) {
            inst.setCurrentNodeId(nextNode.getId());
            inst.setCurrentNodeCode(nextNode.getNodeCode());
        }
        inst.setCurrentState(toState);
        processInstRepo.save(inst);

        // ---- Step 7: 写入状态历史 ----
        StateDef toStateDef = stateDefRepo
                .findByCode(entityType, toState, operator.getTenantId())
                .orElse(null);
        StateHistory history = new StateHistory();
        history.setTenantId(operator.getTenantId());
        history.setEntityType(entityType);
        history.setEntityId(entityId);
        history.setProcessInstId(inst.getId());
        history.setFromState(fromState);
        history.setToState(toState);
        history.setActionCode(actionCode);
        history.setActionLabel(matched.getActionLabel());
        history.setNodeCode(nextNode != null ? nextNode.getNodeCode() : null);
        history.setOperatorId(operator.getUserId());
        history.setOperatorName(operator.getUserName());
        history.setOperatorRoles(String.join(",", operator.getRoles()));
        history.setGuardPassed((byte) 1);
        history.setRemark(params != null ? (String) params.get("remark") : null);
        history.setOccurredAt(LocalDateTime.now());
        historyRepo.save(history);

        // ---- Step 8: 执行 AfterHook / 发布领域事件 ----
        hookRegistry.executeAfterHooks(entityType, actionCode, entityId, toState, params, operator);
        eventPublisher.publishEvent(
                new StateChangedEvent(entityType, entityId, fromState, toState, actionCode, operator));

        // ---- Step 9: 返回结果 ----
        List<TransitionResult.AvailableAction> nextActions = getAvailableActions(entityType, entityId, operator);
        String newStateName = toStateDef != null ? toStateDef.getStateName() : toState;
        String nodeName = nextNode != null ? nextNode.getNodeName() : null;
        String nodeCode = nextNode != null ? nextNode.getNodeCode() : null;

        log.info("状态流转成功: {}/{}/{} + {} → {} (by {})",
                entityType, entityId, fromState, actionCode, toState, operator.getUserId());

        return TransitionResult.ok(toState, newStateName, nodeCode, nodeName, nextActions);
    }

    @Override
    public List<TransitionResult.AvailableAction> getAvailableActions(String entityType, Long entityId,
                                                                      OperatorContext operator) {
        String currentState = getCurrentState(entityType, entityId);
        if (currentState == null) return Collections.emptyList();

        List<StateTransition> transitions = transitionRepo
                .findByFromState(entityType, currentState, operator.getTenantId());

        return transitions.stream()
                .filter(t -> t.getIsEnabled() == 1)
                .filter(t -> t.getAllowedRoles() == null || t.getAllowedRoles().isEmpty()
                        || operator.hasAnyRole(t.getAllowedRoles()))
                .map(t -> {
                    StateDef toDef = stateDefRepo
                            .findByCode(entityType, t.getToState(), operator.getTenantId())
                            .orElse(null);
                    return new TransitionResult.AvailableAction(
                            t.getActionCode(),
                            t.getActionLabel(),
                            null, // actionPath 由 WorkflowNode 提供
                            t.getToState(),
                            toDef != null ? toDef.getStateName() : t.getToState());
                })
                .collect(Collectors.toList());
    }

    @Override
    public String getCurrentState(String entityType, Long entityId) {
        return processInstRepo
                .findCurrentState(entityType, entityId)
                .orElse(null);
    }

    @Override
    public List<WorkflowNodeDto> getProcessNodes(String entityType, Long entityId) {
        EntityProcessInst inst = processInstRepo
                .findByEntity(entityType, entityId, null)
                .orElse(null);
        if (inst == null) return Collections.emptyList();

        List<WorkflowNode> nodes = workflowNodeRepo
                .findByWorkflowId(inst.getWorkflowId());
        String currentState = inst.getCurrentState();

        return nodes.stream()
                .map(n -> {
                    WorkflowNodeDto dto = new WorkflowNodeDto();
                    dto.setNodeCode(n.getNodeCode());
                    dto.setNodeName(n.getNodeName());
                    dto.setPhase(n.getPhase());
                    dto.setRoleKey(n.getRoleKey());
                    dto.setIsRequired(n.getIsRequired());
                    dto.setSortOrder(n.getSortOrder());
                    dto.setSlaHours(n.getSlaHours());
                    dto.setCompletionDesc(n.getCompletionDesc());
                    dto.setActionPath(n.getActionPath());
                    // 状态推断: done/current/pending
                    dto.setStatus(inferNodeStatus(n, inst));
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Override
    public WorkflowNodeDto getCurrentNode(String entityType, Long entityId) {
        return getProcessNodes(entityType, entityId).stream()
                .filter(n -> "current".equals(n.getStatus()))
                .findFirst()
                .orElse(null);
    }

    @Override
    public List<StateHistoryDto> getStateHistory(String entityType, Long entityId) {
        return historyRepo.findByEntity(entityType, entityId).stream()
                .map(h -> {
                    StateHistoryDto dto = new StateHistoryDto();
                    dto.setFromState(h.getFromState());
                    dto.setToState(h.getToState());
                    dto.setActionCode(h.getActionCode());
                    dto.setActionLabel(h.getActionLabel());
                    dto.setOperatorName(h.getOperatorName());
                    dto.setRemark(h.getRemark());
                    dto.setOccurredAt(h.getOccurredAt());
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void startProcess(String entityType, Long entityId, String variantCode, OperatorContext operator) {
        // 选择流程定义：优先按variantCode匹配，否则取默认
        WorkflowDef def;
        if (variantCode != null && !variantCode.isBlank()) {
            def = workflowDefRepo
                    .findByVariant(entityType, variantCode, operator.getTenantId())
                    .orElseGet(() -> workflowDefRepo.findDefault(entityType, operator.getTenantId())
                            .orElseThrow(() -> new IllegalStateException("无可用流程定义: " + entityType)));
        } else {
            def = workflowDefRepo.findDefault(entityType, operator.getTenantId())
                    .orElseThrow(() -> new IllegalStateException("无默认流程定义: " + entityType));
        }

        String initialState = stateDefRepo
                .findInitial(entityType, operator.getTenantId())
                .map(StateDef::getStateCode)
                .orElse(null);

        WorkflowNode firstNode = workflowNodeRepo
                .findFirstByWorkflowId(def.getId())
                .orElse(null);

        EntityProcessInst inst = new EntityProcessInst();
        inst.setTenantId(operator.getTenantId());
        inst.setEntityType(entityType);
        inst.setEntityId(entityId);
        inst.setWorkflowId(def.getId());
        inst.setWorkflowVariant(def.getVariantCode());
        inst.setCurrentNodeId(firstNode != null ? firstNode.getId() : null);
        inst.setCurrentNodeCode(firstNode != null ? firstNode.getNodeCode() : null);
        inst.setCurrentState(initialState);
        inst.setStatus("RUNNING");
        inst.setStartedAt(LocalDateTime.now());
        processInstRepo.save(inst);

        log.info("流程实例已启动: {}/{} → workflow={}, variant={}, initState={}",
                entityType, entityId, def.getId(), def.getVariantCode(), initialState);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void terminateProcess(String entityType, Long entityId, String reason, OperatorContext operator) {
        EntityProcessInst inst = processInstRepo
                .findByEntity(entityType, entityId, operator.getTenantId())
                .orElse(null);
        if (inst == null) return;
        inst.setStatus("TERMINATED");
        inst.setTerminatedAt(LocalDateTime.now());
        inst.setTerminateReason(reason);
        processInstRepo.save(inst);
        log.info("流程实例已终止: {}/{}, reason={}", entityType, entityId, reason);
    }

    // ==================== 内部方法 ====================

    private Map<String, Object> buildEvalContext(String entityType, Long entityId,
                                                 Map<String, Object> params, OperatorContext operator) {
        Map<String, Object> ctx = new HashMap<>();
        // 加载实体属性供SpEL引用
        Map<String, Object> entityAttrs = entityStateAccessor.getEntityAttributes(entityType, entityId);
        ctx.putAll(entityAttrs);
        ctx.put("ctx", entityAttrs); // guard_expr 格式: #ctx.employmentType == 'OUTSOURCE'
        if (params != null) ctx.putAll(params);
        ctx.put("operator", operator);
        return ctx;
    }

    private WorkflowNode findNodeByAction(Long workflowId, String actionCode, Long tenantId) {
        return workflowNodeRepo
                .findByWorkflowIdAndActionCode(workflowId, actionCode, tenantId)
                .stream()
                .findFirst()
                .orElse(null);
    }

    private String inferNodeStatus(WorkflowNode node, EntityProcessInst inst) {
        if (node.getIsEnabled() == 0) return "na";
        // 简化逻辑：按sort_order比较当前节点推断 done/current/pending
        // 实际实现可结合 state_history 判断节点是否已完成
        if (inst.getCurrentNodeCode() == null) return "pending";
        if (inst.getCurrentNodeCode().equals(node.getNodeCode())) return "current";
        // 查history判断该节点是否已完成
        boolean done = historyRepo.existsNodeCompletion(inst.getId(), node.getNodeCode());
        return done ? "done" : "pending";
    }
}
