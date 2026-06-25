package com.yingchuo.recruitment.workflow.service;

import com.yingchuo.recruitment.workflow.dto.OperatorContext;
import java.util.Map;

/**
 * 实体状态访问器
 * <p>
 * 抽象对业务实体的读写操作，避免状态机引擎直接依赖具体实体Repository。
 * 各实体类型(Requisition/Candidate/Offer等)需提供对应实现。
 */
public interface EntityStateAccessor {

    /**
     * 获取实体的初始状态编码
     */
    String getInitialState(String entityType, Long tenantId);

    /**
     * 读取实体属性(供SpEL守卫表达式求值)
     * 返回的Map key为实体属性名(如employmentType/salary/vendorId)
     */
    Map<String, Object> getEntityAttributes(String entityType, Long entityId);

    /**
     * 更新实体状态字段
     *
     * @param entityType 实体类型
     * @param entityId   实体ID
     * @param newState   新状态编码
     * @param params     业务参数(可能包含需要回写的字段)
     * @param operator   操作人
     */
    void updateState(String entityType, Long entityId, String newState,
                     Map<String, Object> params, OperatorContext operator);
}
