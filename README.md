# Robin Benchmark

用公开评测数据比较模型选型和同模型的 Harness 表现。内置快照仅用于复现榜单，不代表 Multica 实测结果，也不包含线上对象存储的后续更新。

- 模型榜按厂商保留最新三款，保留各自推理配置，再按当前候选集计算成本与得分的帕累托前沿。默认权重为工程开发 35%、知识办公 25%、调研分析 20%、定量分析 20%。
- Harness 榜按模型查看不同工具环境的成绩、成本和时间。比较时需核对数据来源、模型版本和推理预算。

## 本地运行

推荐 Node.js 24。在根目录运行以下命令。

```sh
node scripts/verify-board.mjs
npm ci
npm run dev
```

验证脚本可独立运行，也可传入榜单 JSON 文件路径。构建使用 `npm run build`。筛选与前沿算法在 `app/catalog.ts`，内置数据在 `app/seed.ts` 和 `app/*-seed.json`。

## 部署

项目使用 Vinext 和 Cloudflare Workers。需提供 R2 绑定 `BUCKET`，并根据目标环境配置运行时及访问控制。

## 自动同步

请求 `GET /api/board` 会检查缓存。服务器只从固定的公开地址拉取数据，不接收客户端提交的成绩，POST 返回 405。成功缓存 6 小时，失败保留对应来源的上次结果，30 分钟后可重试。独立部署时，可用外部定时任务每天请求两次并检查顶层及 `kimi` 的 `failed` 与 `checked`。仓库不包含原站的定时任务或访问凭据。

- [LiveBench 2.0](https://livebench.ai/) 提供全套成绩、子项、推理档位及成本。服务器从发布资源读取版本和模型信息，使用套件权重计算官方综合分。每成功任务成本为全部套件总费用除以任务总数，再除以换算到 0–1 的官方综合分。Robin 四维得分根据公开子项按权重计算，每维保留一位小数。
- [Artificial Analysis](https://artificialanalysis.ai/models/kimi-k3-2-flash) 单独提供 Kimi K3.2 Flash 的参考指标。AA 单任务成本与 LiveBench 成功任务成本口径不同。LiveBench 收录完整数据后，该模型自动进入相同的候选筛选流程。
- 执行 `node scripts/verify-sync.mjs` 在线检查数据格式和异常用例。页面结构或指标更名导致验证失败时，需先核对新口径再修改解析器。
