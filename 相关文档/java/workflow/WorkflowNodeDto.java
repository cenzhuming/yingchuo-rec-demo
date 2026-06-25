package com.yingchuo.recruitment.workflow.dto;

/**
 * 流程节点DTO(前端展示用)
 */
public class WorkflowNodeDto {

    private String nodeCode;
    private String nodeName;
    private String phase;
    private String roleKey;
    private Integer isRequired;
    private Integer sortOrder;
    private Integer slaHours;
    private String completionDesc;
    private String actionPath;
    /** 节点状态: done/current/pending/na */
    private String status;
    /** 超时天数(>0表示超时) */
    private Integer overdueDays;
    /** 进入时间 */
    private String enteredAt;

    // getters/setters omitted for brevity
}
