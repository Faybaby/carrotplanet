# Carrot Planet 搜索维护

先读[变更边界](policies.md)、[证据口径](methodology.md)和[本次审计](reports/audits/2026-12-15.md)。本目录只供开发使用。发布目录仅限 dist。操作从项目根目录执行，安装开发依赖，选择 carrot-planet-mixed 配置。

## 本地构建与复查

```sh
npm ci
node seo/run.mjs ci
```

- npm run build 完成原有校验后，离线核对 Carrot 的旧入口、canonical、索引候选资格、重定向、链接、结构化数据与体积。其他站点配置不运行这些专项检查。
- ci 还会核对保存的报告、知识库、基准和测试。已有构建可直接运行 `node seo/run.mjs check`。没有自动发布或定时任务。
- 修改内容或组件后，先构建并检查差异。发生缺页、规范网址、重定向或索引规则报警时先复查旧入口。不得通过刷新基线掩盖问题。经审核的变化才运行 `node seo/run.mjs refresh`，逐项审查 knowledge、mapping、geo、technical、experiments 的差异，更新[日志](changelog.md)，再运行 check。
- 只做技术修复时，用上次可信构建与当前 dist 比较。下列命令分别核对入口与搜索信号、两种视口的可见内容和交互。浏览器报告写入 technical/browser-audit.json，需本机 Chromium。

```sh
node seo/tests/regression/search-surface.mjs ../previous/dist
CHROME_PATH=/path/to/chromium node seo/run.mjs browser ../previous/dist
```

## 公开站点与私有证据

明确运行 `node seo/run.mjs live` 才会串行请求 9 个公开地址，需安装支持 %header 的 curl。差异会导致命令非零退出。检查部署版本、路由、状态码及缓存后再判定原因。保留变更前构建用于回滚。

[Search Console](performance/search-console/README.md) 单独核查历史落地页与实测查询。[GEO 基准](geo/strategy.md) 按平台与地区记录可验证结果，`node seo/run.mjs geo /private/evaluations.json` 接受仓库外的人工记录数组，字段见[测试用例](tests/mapping/geo.test.mjs)。只输出到本地终端，不将结果写入站点。
