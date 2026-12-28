# Verification failure (injected into retry context)
```
{
  "passed": false,
  "checks": [
    {
      "check": "float_money",
      "status": "PASS",
      "detail": "0 finding(s)"
    },
    {
      "check": "acceptance_criteria",
      "status": "PASS",
      "detail": "9 criteria, missing evidence: []"
    },
    {
      "check": "tests",
      "status": "SKIP",
      "detail": "not configured in factory/config/factory.yaml"
    },
    {
      "check": "lint",
      "status": "SKIP",
      "detail": "not configured in factory/config/factory.yaml"
    },
    {
      "check": "typecheck",
      "status": "SKIP",
      "detail": "not configured in factory/config/factory.yaml"
    },
    {
      "check": "coverage",
      "status": "SKIP",
      "detail": "no coverage.json"
    },
    {
      "check": "diff_size",
      "status": "PASS",
      "detail": "platform files=14/50 diff lines=8/2000"
    },
    {
      "check": "allowlist",
      "status": "FAIL",
      "detail": "violations: ['platform/test/cancellation_notice_period_test.js', 'platform/test/cancellation_valid_request_test.js', 'platform/test/earned_premium_calculation_test.js', 'platform/test/installment_waiver_test.js', 'platform/test/refund_calculation_test.js', 'platform/test/test_ac-1.js', 'platform/test/test_ac-2.js', 'platform/test/test_ac-3.js', 'platform/test/test_ac-4.js', 'platform/test/test_ac-5.js', 'platform/test/test_ac-6.js', 'platform/test/test_ac-7.js', 'platform/test/test_ac-8.js', 'platform/test/test_ac-9.js']"
    }
  ],
  "note": "SKIP = not applicable/configured; FAIL blocks the human gate."
}

```
