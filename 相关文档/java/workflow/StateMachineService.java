package com.yingchuo.recruitment.workflow.service;

import com.yingchuo.recruitment.workflow.dto.OperatorContext;
import com.yingchuo.recruitment.workflow.dto.TransitionResult;
import com.yingchuo.recruitment.workflow.dto.WorkflowNodeDto;

import java.util.List;
import java.util.Map;

/**
 * 状态机统一引擎服务
 * <p>
 * 三层架构第2层：所有实体的状态流转必须经过本服务，禁止业务代码直接修改实体状态字段。
 * <p>
 * 执行流水线：
 * <pre>
 * 1. 加载实体当前状态 & 匹配流程定义(含变体选择逻辑)
 * 2. 查找 state_transition 配置: from_state + action_code → 唯一 to_state
 * 3. 角色校验: operator.role ∈ allowed_roles
 * 4. 守卫评估: SpEL 解析 guard_expr
 * 5. 执行 BeforeHook (如有)
 * 6. 更新实体状态 + 更新 process_inst 当前节点
 * 7. 写入 state_history 记录
 * 8. 执行 AfterHook / 发布领域事件
 * 9. 返回 TransitionResult(newState, nextActions)
 * </pre>
 */
public interface StateMachineService {

    /**
     * 统一状态流转入口
     *
     * @param entityType 实体类型 (REQUISITION/CANDIDATE/INTERVIEW_ROUND/COMPENSATION_DECISION/OFFER/ONBOARDING_PACKAGE/ENGAGEMENT)
     * @param entityId   业务实体ID
     * @param actionCode 动作编码 (SUBMIT_APPROVAL/APPROVE/REJECT/ARRANGE/COMPLETE等，见rec_state_transition.action_code)
     * @param operator   操作人上下文(含角色、租户)
     * @param params     业务参数(如审批意见、面试评分、薪资方案)，同时作为SpEL守卫表达式求值上下文
     * @return 流转结果(含新状态、下一步可用动作、当前节点信息)
     */
    TransitionResult transition(String entityType, Long entityId,
                                String actionCode, OperatorContext operator,
                                Map<String, Object> params);

    /**
     * 查询当前状态下可用的动作列表(用于前端渲染按钮)
     */
    List<TransitionResult.AvailableAction> getAvailableActions(String entityType, Long entityId, OperatorContext operator);

    /**
     * 获取实体当前状态编码
     */
    String getCurrentState(String entityType, Long entityId);

    /**
     * 获取实体所属流程的全部节点(用于前端流程图展示)
     */
    List<WorkflowNodeDto> getProcessNodes(String entityType, Long entityId);

    /**
     * 获取实体当前所在节点
     */
    WorkflowNodeDto getCurrentNode(String entityType, Long entityId);

    /**
     * 获取实体状态变更历史
     */
    List<StateHistoryDto> getStateHistory(String entityType, Long entityId);

    /**
     * 启动流程实例(实体创建时调用，绑定到具体的workflow_def)
     *
     * @param entityType   实体类型
     * @param entityId     实体ID
     * @param variantCode  流程变体(如DIRECT_HIRE/OUTSOURCE)，为null时使用默认流程
     * @param operator     操作人
     */
    void startProcess(String entityType, Long entityId, String variantCode, OperatorContext operator);

    /**
     * 终止流程实例(如候选人淘汰时)
     */
    void terminateProcess(String entityType, Long entityId, String reason, OperatorContext operator);
}
