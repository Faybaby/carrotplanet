# 维护记录

## 2026-12-16 · Carrot Planet 攻略站 V14

- 首页先展示攻略和升级清单入口。15 篇攻略可按 7 个主题筛选，关闭脚本仍可访问所有文章。分类页沿用同一套缩略图和标题层级。
- 沿用站内游戏原图。夜间用星空，日间用农场，手机端将主标题放到图下。Fredoka 用于标题，Inter 用于正文，进度使用等宽数字。启用减少动态效果时关闭过渡。
- 修复手机固定导航遮挡、搜索空结果无法收起和连续阅读工具控件关联。清单沿用原存储键，方向键及 Home、End 可切换分类。
- 卡片图片以 512 × 288 WebP 保存，使用已有截图。更换正文远程图片时，复核原文件尺寸与 SHA-256 后同步更新 `scripts/carrot-steam-images.json`。构建不请求外部图片。
- 用 `node seo/run.mjs ci` 与 `CHROME_PATH=/path/to/chromium node seo/run.mjs browser` 验证。用 `node seo/tests/regression/search-surface.mjs <旧版构建目录>` 对比 26 个 HTML 入口、元数据、链接及站点地图。线上审计与本地验证独立记录。

## 2026-12-15 · 补齐研究和回归检查

- 新增[策略](strategy.md)、[研究日志](research-log.md)、[搜索样本](research/competitor-analysis/search-sample.json)和[竞品对照](research/competitor-analysis/observations.json)。本站位置只记录一次抽样。
- 记录[31 项线上检查](technical/live-audit.json)和[历史入口排查步骤](reports/recommendations/hosting.md)。原有 9 项外新增旧路径和 www 首跳检查，完整模式覆盖 24 个站点地图地址。
- 新增暂存区离线检查、构建产物一致性脚本和回归用例。没有安装 Git 钩子、发布站点或修改公开路径。

## 2026-12-15 · 首次审计

- 对齐游戏实体、15 张卡片与升级清单结构化数据，修正分组内卡片标题层次和未知首发日期的处理。
- 建立组件、问题、段落、来源与主题映射，增加本地基准、旧入口保护及仓库外观测分析。未改公开路径或索引策略。
- [构建审计、线上差异与回退方式](reports/audits/2026-12-15.md)。
