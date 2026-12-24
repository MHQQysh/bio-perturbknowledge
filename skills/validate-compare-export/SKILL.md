---
name: validate-compare-export
description: 接收单细胞扰动比较的证据包，核验实际细胞与对照关系，决策进入分析或退回补证，执行适用的比较及模型数据导出。
metadata:
  version: "1.1"
---

# 验证、比较与导出

根据[交接协议](../workflow-contract.md)接收证据包。Agent 在调用分析工具前写明判定及依据。

1. **结构化核验与状态检查**：调用 `scripts/read_record.py` 与 `scripts/classroom_lalli.py verify` 检查记录状态、细胞与对照互斥关系、数量一致性、源文件 SHA256 指纹及出处证据，并将执行记录写入 `events.jsonl`（由 `scripts/classroom_harness.py` 编排留档）；分别报告已存指纹检查、本次复读回执与作者原结论核对（严格分离存储）。
2. **准入闸门决策（先检查、再计算）**：分别判定联接可用性与分析可用性。身份或对照缺证时生成退回工单打回 Skill 1 并指出缺失字段；联接通过但尺度不明时判为**仅展示（`linked_only`）**并退回尺度字段，禁止进入下游统计；同条件且 counts 依据明确时进入描述性计算。独立重复不足时保持描述性范围，不得过度外推。
3. **响应统计与对照敏感性**：至少具备 3 个同设计可比较条件时，调用 `scripts/classroom_lalli.py compute` 计算基于 `CP10K` 与 `log1p` 的扰动–对照均值差并保留计数来源。同步以合并对照与单个非靶向对照（NTC）子集重算检验对照选择稳健性（如 `reports/response/control_sensitivity.csv`）。若做流程消融与盲测，使用共同材料和参考答案并在实际执行后记账。
4. **防泄漏模型导出与独立复算**：调用 `scripts/classroom_validate.py` 导出模型可用的 `Input / Target`（`.npz` + `lalli-validation.json`），使用严格字段白名单（`{"target_gene", "cell_line", "baseline_array", "row"}`）阻断一切实验后读数进入 `Input`，标注 `split_group` 防止共用对照泄漏，并完成逐文件 SHA256 比对、基因顺序对齐与逐基因零误差（$<10^{-12}$）独立复算。

交付前逐字段回查引用，确认每个位置直接支持该字段值或准入条件中的一个必要判断。把只解释背景、研究总量或额外核验过程的引用移到说明中。整数值检查可以支持数值核验，尺度仍由明确的矩阵来源支持。
