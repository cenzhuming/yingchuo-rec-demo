package com.yingchuo.recruitment.workflow.dto;

import java.util.Collections;
import java.util.List;

/**
 * 状态流转结果
 */
public class TransitionResult {

    /** 是否流转成功 */
    private boolean success;

    /** 新状态编码 */
    private String newState;

    /** 新状态显示名 */
    private String newStateName;

    /** 当前节点编码 */
    private String currentNodeCode;

    /** 当前节点名称 */
    private String currentNodeName;

    /** 失败原因(success=false时) */
    private String errorMessage;

    /** 错误码: ROLE_DENIED/GUARD_FAILED/TRANSITION_NOT_FOUND/ALREADY_FINAL */
    private String errorCode;

    /** 流转后可用的下一步动作 */
    private List<AvailableAction> nextActions;

    public static TransitionResult fail(String errorCode, String message) {
        TransitionResult r = new TransitionResult();
        r.success = false;
        r.errorCode = errorCode;
        r.errorMessage = message;
        r.nextActions = Collections.emptyList();
        return r;
    }

    public static TransitionResult ok(String newState, String newStateName,
                                      String nodeCode, String nodeName,
                                      List<AvailableAction> nextActions) {
        TransitionResult r = new TransitionResult();
        r.success = true;
        r.newState = newState;
        r.newStateName = newStateName;
        r.currentNodeCode = nodeCode;
        r.currentNodeName = nodeName;
        r.nextActions = nextActions;
        return r;
    }

    /**
     * 可用动作(前端据此渲染操作按钮)
     */
    public static class AvailableAction {
        private String actionCode;
        private String actionLabel;
        private String actionPath;
        private String toState;
        private String toStateName;

        public AvailableAction(String actionCode, String actionLabel, String actionPath,
                               String toState, String toStateName) {
            this.actionCode = actionCode;
            this.actionLabel = actionLabel;
            this.actionPath = actionPath;
            this.toState = toState;
            this.toStateName = toStateName;
        }

        // getters omitted for brevity
    }

    // getters omitted for brevity
}
