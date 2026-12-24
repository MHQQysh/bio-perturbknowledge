# bio-perturbknowledge · ECE449 Benchmark 1 科研工作台

面向单细胞 CRISPRi 扰动知识库构建的端到端双 Skill 科研 Agent 与可视化运行台。

## 🎬 Live System Demos（打开 README 即自动播放）

### 1. 端到端实时运行演示：Topic Query → 全屏 Mind-Map + 右侧指令流 → 13/13 全绿导出
![Live End-to-End Dual-Skill Mind-Map Demo](media/demo_mindmap_live.gif)

> 📺 原生 2K 超清原版视频（`2560×1440`, `01:05`）：[`media/ECE449_MindMap_LiveRun_EN.mp4`](media/ECE449_MindMap_LiveRun_EN.mp4)

### 2. 扰动因素两层溯源与最终产物 8 项实机点击验证（`<30s`）
![8-Item Perturbation Provenance & Outputs Click Audit](media/demo_outputs_audit.gif)

> 📺 原生 2K 超清原版视频（`2560×1440`, `00:28`）：[`media/ECE449_Outputs_Provenance_Tour_EN.mp4`](media/ECE449_Outputs_Provenance_Tour_EN.mp4)

## 核心亮点（Benchmark 1 重构版）

- **实时双 Skill 运行台 (`01 · Live Studio`)**：动态 SVG 拓扑图（含 Skill 2 ↩ Skill 1 缺证退回回路）、实时 SSE 工具调用与回执流、本机单细胞 CP10K + `log1p` 响应重算，以及基于 33,756 维真实 CSV 自动绘制的 Top 上/下调差异表达基因图谱。
- **16 条扰动知识图谱与课堂随机抽查 (`02 · Atlas`)**：整合全部 13 条归档验证记录（10 项研究）与 3 条 Lalli 实时验收记录，支持按细胞系、准入层级与基因搜索，点击即进入答辩“三问抽查视图”。
- **交互式对照与消融实验室 (`03 · Experiments Lab`)**：纯离线 SVG 图表直读真实 CSV，内置可交互切换的**准入规则消融模拟器（4 → 0 误放行）**、**30 次 NTC 对照子集敏感性分布图**、以及 **三臂 Agent 盲测（26 → 30）差异字段热力诊断**。
- **双 Skill 架构与防泄漏防火墙 (`04 · Architecture`)**：可视化呈现 `retrieve-link v1.1` ↔ `validate-compare-export v1.1` 交接契约与模型 `Input / Target` 防泄漏白名单。
- **Benchmark 1 交付与答辩工具箱 (`05 · Benchmark Kit`)**：对齐课程 40% / 35% / 25% 评分权重，内置源码、Schema、验收记录与答辩页一键预览。

## Windows 一键启动

```powershell
git clone --depth 1 https://github.com/MHQQysh/bio-perturbknowledge.git
cd bio-perturbknowledge
.\Start-ECE449.cmd
```

启动器会自动通过 `uv` 准备 Python 3.12 与科学计算依赖，并打开本机工作台：[http://127.0.0.1:8895/#studio](http://127.0.0.1:8895/#studio)。首次实跑会自动下载并校验约 26 MB 的公开 GEO `GSM4219576` 原文件。

## 本机专属 Bohr API（DeepSeek V4.1）配置（绝不上传 Git）

如果希望在本机使用你的 **Bohr API (`deepseek-v4.1`)** 执行论文与样本初审：

1. 将根目录下的 [`bohr.env.example`](bohr.env.example) 复制一份并重命名为 `.env.local`：
   ```env
   BOHR_API_BASE=https://openapi.dp.tech/openapi/v1/chat/completions
   BOHR_API_KEY=你的本机Bohr_API_Key
   BOHR_MODEL=deepseek-v4.1
   ```
2. `.env.local` 已被 `.gitignore` 中的 `.env*` 规则严格忽略，**永远不会被 `git add` 或推送到远程仓库**，且后端日志与 `/api/status` 均不会泄露密钥内容。
3. 启动工作台后，页面会自动检测到本机 `.env.local` 就绪状态，直接点击 **启动 Lalli 端到端实跑** 即可。无 Key 环境下也可随时切换至 **课堂固定流程** 完成全流程本机矩阵实算。

## 数据与开源来源

- 实时演示案例：[Lalli et al. (PMC7545139)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7545139/) · [GEO GSM4219576](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSM4219576)
- 归档对照与验证记录：见 `data/records.json`、`reports/response/control_sensitivity.csv`、`reports/workflow_runs/acceptance-20261118/` 与 `reports/workflow_runs/agent-blind-retest-20261118/`。
