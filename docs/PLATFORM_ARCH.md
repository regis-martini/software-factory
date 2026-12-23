# PLATFORM_ARCH.md

_To be written after Part 2 (first factory run on the Platform Specification)._

Input spec: [`specs/part2-platform-specification.md`](../specs/part2-platform-specification.md)
(home-contents insurance backend: accounts, products from JSON config, quotes, policies,
payments; integer-cent money; monthly installments with remainder on the first installment;
mocked payment provider; audit trail; OpenAPI; one-command start).

The first live run (`./factory-run run --spec specs/part2-platform-specification.md --live`)
will record the generated architecture here via the designer agent (stack choice Go vs
TypeScript/NestJS + rationale included). `platform/` stays empty until that run.
