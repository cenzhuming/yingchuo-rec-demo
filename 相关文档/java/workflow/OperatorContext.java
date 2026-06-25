package com.yingchuo.recruitment.workflow.dto;

import java.util.List;

/**
 * 操作人上下文(从SecurityContext或请求头解析)
 */
public class OperatorContext {

    /** 操作人用户ID */
    private Long userId;

    /** 操作人姓名 */
    private String userName;

    /** 租户ID */
    private Long tenantId;

    /** 操作人拥有的角色key列表(如HR/HIRING_MANAGER/INTERVIEWER/VENDOR) */
    private List<String> roles;

    public boolean hasRole(String roleKey) {
        return roles != null && roles.contains(roleKey);
    }

    public boolean hasAnyRole(List<String> roleKeys) {
        if (roles == null || roleKeys == null) return false;
        return roleKeys.stream().anyMatch(roles::contains);
    }

    // getters/setters omitted for brevity
}
