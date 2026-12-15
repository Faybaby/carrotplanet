# 私有搜索报告

将导出数据和整理结果放在仓库外，仅在本地执行。脚本不请求 API，不保存登录信息，不参与站点构建。

```sh
node seo/run.mjs gsc /private/pages.json > /private/landing-review.json
node seo/run.mjs gsc /private/query-pages.json > /private/query-review.json
```

每个输入是单个 JSON 对象。siteUrl 使用 sc-domain:carrotplanetguide.com 或 https://carrotplanetguide.com/ 。startDate 与 endDate 使用 YYYY-MM-DD，type 为 web。scope 为 overall 或 generativeAi，各范围和时间窗分开处理。rows 中每行包含按 dimensions 排列的 keys、clicks、impressions 及可用的 position。仅传入有展示的行，页面使用完整网址。保留原始导出和过滤条件。

| dimensions | 适用范围 |
| --- | --- |
| ["page"] | 允许缺少 position。逐个核对历史路径、www、参数、文件别名、重定向和本地 canonical。核对线上响应与 Google 选定网址后再作决定。 |
| ["query","page"] | 必须提供 position。按查询文本识别 wiki、清单、Bunnybots、Demo、联机、发售主题，归一化后与候选问题库精确匹配。多主题可能重叠。 |

readingLanding 单列 /read/ 的可见查询。页面点击不能分配给未披露的搜索词。未命中可能来自隐私过滤、截断、措辞差异或时间窗。不得将这些数据用作全市场搜索量或其他平台的引用率。
