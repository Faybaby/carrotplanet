# 维护记录

## 2026-12-15 · 补齐研究和回归检查

- 新增[策略](strategy.md)、[研究日志](research-log.md)、[搜索样本](research/competitor-analysis/search-sample.json)和[竞品对照](research/competitor-analysis/observations.json)。本站位置只记录一次抽样。
- 记录[31 项线上检查](technical/live-audit.json)和[历史入口排查步骤](reports/recommendations/hosting.md)。原有 9 项外新增旧路径和 www 首跳检查，完整模式覆盖 24 个站点地图地址。
- 新增暂存区离线检查、构建产物一致性脚本和回归用例。没有安装 Git 钩子、发布站点或修改公开路径。

## 2026-12-15 · 首次审计

- 对齐游戏实体、15 张卡片与升级清单结构化数据，修正分组内卡片标题层次和未知首发日期的处理。
- 建立组件、问题、段落、来源与主题映射，增加本地基准、旧入口保护及仓库外观测分析。未改公开路径或索引策略。
- [构建审计、线上差异与回退方式](reports/audits/2026-12-15.md)。
