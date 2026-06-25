package com.yingchuo.recruitment.workflow.service;

import com.yingchuo.recruitment.workflow.dto.OperatorContext;
import java.util.Map;

/**
 * 状态流转钩子注册中心
 * <p>
 * 业务副作用通过Hook解耦，避免状态机引擎包含业务逻辑。
 * 如: 提交审批后发站内消息、审批通过后初始化供应商同步记录等。
 */
public interface TransitionHookRegistry {

    /**
     * 执行流转前的钩子(如参数校验、前置数据准备)
     */
    void executeBeforeHooks(String entityType, String actionCode, Long entityId,
                           Map<String, Object> params, OperatorContext operator);

    /**
     * 执行流转后的钩子(如发通知、创建关联单据)
     */
    void executeAfterHooks(String entityType, String actionCode, Long entityId,
                          String toState, Map<String, Object> params, OperatorContext operator);
}
