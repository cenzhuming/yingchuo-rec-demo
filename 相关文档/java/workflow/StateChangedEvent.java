package com.yingchuo.recruitment.workflow.service;

import com.yingchuo.recruitment.workflow.dto.OperatorContext;
import org.springframework.context.ApplicationEvent;

/**
 * 状态变更领域事件
 * <p>
 * 流转完成后发布，业务模块可监听此事件执行异步副作用：
 * - 发送站内消息通知
 * - 触发SLA计时
 * - 同步外部系统
 */
public class StateChangedEvent extends ApplicationEvent {

    private final String entityType;
    private final Long entityId;
    private final String fromState;
    private final String toState;
    private final String actionCode;
    private final OperatorContext operator;

    public StateChangedEvent(String entityType, Long entityId, String fromState,
                             String toState, String actionCode, OperatorContext operator) {
        super(entityType + ":" + entityId);
        this.entityType = entityType;
        this.entityId = entityId;
        this.fromState = fromState;
        this.toState = toState;
        this.actionCode = actionCode;
        this.operator = operator;
    }

    public String getEntityType() { return entityType; }
    public Long getEntityId() { return entityId; }
    public String getFromState() { return fromState; }
    public String getToState() { return toState; }
    public String getActionCode() { return actionCode; }
    public OperatorContext getOperator() { return operator; }
}
