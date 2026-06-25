package com.yingchuo.recruitment.workflow.service;

import java.util.Map;

/**
 * 守卫表达式评估器
 * <p>
 * 使用Spring SpEL解析 guard_expr，返回是否通过。
 * 示例表达式: #ctx.employmentType == 'OUTSOURCE'
 */
public interface GuardEvaluator {

    Result evaluate(String guardExpr, Map<String, Object> context);

    class Result {
        private final boolean passed;
        private final String reason;

        private Result(boolean passed, String reason) {
            this.passed = passed;
            this.reason = reason;
        }

        public static Result pass() {
            return new Result(true, null);
        }

        public static Result fail(String reason) {
            return new Result(false, reason);
        }

        public boolean isPassed() { return passed; }
        public String getReason() { return reason; }
    }
}
