# Carrot Planet 搜索维护

先读[变更边界](policies.md)、[证据口径](methodology.md)和[首次构建审计](reports/audits/2026-12-15.md)。本目录只供开发使用。发布目录仅限 dist。操作从项目根目录执行，安装开发依赖，选择 carrot-planet-mixed 配置。

## 维护入口

- [总体策略](strategy.md) · [研究日志](research-log.md) · [竞品观察](research/competitor-analysis/observations.json) · [搜索样本](research/competitor-analysis/search-sample.json)
- [线上审计](technical/live-audit.json) · [托管排查及回退](reports/recommendations/hosting.md) · [变更记录](changelog.md)

## 本地构建和复查

```sh
npm ci
node seo/run.mjs ci
```

- npm run build 完成原有校验后，离线核对 Carrot 的旧入口、canonical、索引候选资格、重定向、链接、结构化数据与体积。其他站点配置不运行这些专项检查。
- ci 还会核对保存的报告、知识库、基准和测试。已有构建可直接运行 `node seo/run.mjs check`。没有自动发布或定时任务。
- 修改内容或组件后，先构建并检查差异。发生缺页、规范网址、重定向或索引规则报警时先复查旧入口。不得通过刷新基线掩盖问题。经审核的变化才运行 `node seo/run.mjs refresh`，逐项审查 knowledge、mapping、geo、technical、experiments 的差异，更新[日志](changelog.md)，再运行 check。
- 只做技术修复时，用上次可信构建和当前 dist 比较。第一条对照命令用于要求公开产物完全不变的内部改动。它逐个检查文件路径和内容，只忽略合法配对的搜索框随机实例 ID。后两条分别核对搜索入口、两种视口的可见内容和交互。浏览器报告写入 technical/browser-audit.json，需本机 Chromium。

```sh
node seo/run.mjs parity ../previous/dist
node seo/tests/regression/search-surface.mjs ../previous/dist
CHROME_PATH=/path/to/chromium node seo/run.mjs browser ../previous/dist
```

## 提交前检查

先用 Node 24 在本地执行一次 `npm ci` 备好缓存，然后暂存准备提交的文件，运行 `sh seo/scripts/validation/pre-commit`。脚本将当前 Git 暂存区导出到临时目录，按暂存的锁文件离线安装依赖并运行完整检查，退出时清理。未暂存的工作区修改不会混入结果。缓存不全时先确认依赖修改，再用 `npm ci` 补齐。本次仅提供脚本，未改 Git 钩子配置。

## 公开站点和私有证据

手动执行 `node seo/run.mjs live` 串行抽查 14 个地址，需支持 %header 的 curl。使用 `node seo/run.mjs live --full --json` 增加全部已审核候选路径，本次共 31 项。遇到差异返回非零，详情见[部署排查](reports/recommendations/hosting.md)。构建和提交检查不请求正式网站。保留变更前构建用于回滚。

[Search Console](performance/search-console/README.md) 单独核查历史落地页和实测查询。[GEO 基准](geo/strategy.md) 按平台和地区记录可验证结果，`node seo/run.mjs geo /private/evaluations.json` 接受仓库外的人工记录数组，字段见[测试用例](tests/mapping/geo.test.mjs)。只输出到本地终端，不将结果写入站点。
