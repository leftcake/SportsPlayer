# PaddleLab 运动装备实验室

## 器材资料与报价管理

网站保留内置器材目录作为初始资料。配置 PostgreSQL 后，管理员可在
`/admin` 编辑或停用器材、导入器材及商家报价 CSV、审核纠错、
查看修改记录并导出或恢复管理数据。器材详情使用 `/equipment/{id}`，
显示独立报价、检查日期和购买入口。无数据库时配置器仍可使用内置资料，
管理、纠错及备份功能需要数据库。

部署前设置环境变量 `DATABASE_URL` 和足够长的随机 `CATALOG_ADMIN_TOKEN`。
令牌仅由服务器验证，在管理页面输入。请勿提交令牌或数据库密码。
现有数据库请先备份并审查 `prisma/migrations/202612200001_catalog_management/migration.sql`，
再通过 Prisma 的迁移流程应用。已有未纳入迁移历史的数据库需先完成基线登记。
开发用全新数据库可运行 `npx prisma db push` 和 `npx prisma generate`。
管理页导出的是目录覆盖、报价、价格历史、纠错及审计记录。完整数据库备份仍需
PostgreSQL 备份工具，内置目录和图片地址随项目文件备份。

CSV 模板可从管理页下载。器材的 `specifications` 为 JSON 对象，
CSV 中按标准规则用双引号包裹并转义。缺失重量和报价留空。
报价需要唯一的 `id`、关联的 `equipmentId`、有效商品网址和 ISO 检查日期。
`shippingIncluded` 使用 Yes、No 或 Unknown。请人工核对来源及图片使用授权。
商家价格会变化，报价仅供参考。首次导入前建议先导出备份。

多运动装备配置、适配、比较和维护平台。使用 Next.js App Router、TypeScript、SVG 与本地存储。需要 Node.js 22.13 或更高版本。

## 安装和运行

运行 `npm install` 安装依赖，`npm run dev` 启动开发服务器，访问 http://localhost:3000。`npm run build` 生成生产构建，`npm start` 启动生产服务器。第一阶段无需数据库、登录或 API 密钥，可部署到支持 Next.js 的 Node 主机。

## 器材数据库

`lib/equipment/official.json` 是所有运动共用的真实产品目录，现有 211 条记录。乒乓球 111、羽毛球 41、网球 33、自行车 5、滑板 3、轮滑 5、高尔夫 4、跑步 4、足球 2、滑雪 3。包装与型号变体按官网产品页单独保留。

每条记录包含官方公开规格、产品图片、来源链接和核验日期。数据来源包括 Butterfly、Yonex、Shimano、Independent、Rollerblade、TaylorMade、Brooks、adidas 和 Burton。图片使用官方远程地址，未复制图片到仓库，版权归原权利人。发布到商业环境前应确认对应品牌的使用条件。

产品目录已移除程序生成的价格、重量、结构和虚构型号。未找到或未公布的字段为 null。当前 211 条记录没有统一地区及日期的人民币报价，194 条没有可直接用于计算的标准重量；官网文本中存在的重量等级、线径、拍面尺寸等仍保留在 specifications。价格未知时界面显示无法确认预算。球线、手胶重量缺失时整拍重量显示待实测。网球配重仅按已知空拍重量、平衡和安装位置计算，明确显示未含球线和手胶；基础挥重未知时仅报告配重增量。

`lib/equipment/coverage.json` 记录各运动及部件数量。`lib/equipment/image-audit.json` 记录最终 211/211 图片响应通过结果。核验日期以数据文件为准，品牌以后可能修改页面或图片地址。

## 结构和扩展

- `app` 定义路由、全局布局和加载/错误入口。根页面挂载多运动平台，`app/sports/table-tennis/page.tsx` 挂载具体运动工作区。
- `features/platform` 负责多运动首页、导航和工作区组合；`features/table-tennis` 收纳乒乓球工作区、球拍预览和性能雷达图。组件文件统一使用 kebab-case。
- `/sports` 为运动选择页；`app/sports/[sport]` 为共享运动路由，覆盖羽毛球、网球、自行车、滑板、轮滑、高尔夫、跑步、足球与滑雪；乒乓球专用工作区挂载于 `/sports/table-tennis`。地址映射统一维护在 `lib/sports/routes.ts`。
- `components/sports` 提供共享配置表单、问卷、图片、器材示意和装备柜。
- `lib/equipment/repository.ts` 提供统一产品查询。
- `lib/sports/domain.ts` 定义全部运动共用的实体，`registry.ts` 注册运动、规格和提示。
- `lib/sports/engine.ts` 提供真实器材选择、配置估算、风险提示和可解释推荐。
- `lib/table-tennis/catalog.ts`、`engine.ts` 和 `export-card.ts` 分别提供乒乓球目录适配、估算和配置卡导出。多运动公共领域逻辑位于 `lib/sports`，统一数据访问位于 `lib/equipment`。
- `lib/sports/storage.ts` 负责装备柜与历史记录关联。
- `prisma/schema.prisma` 为未来 PostgreSQL 预留运动、产品、变体、配置和维护实体。

羽毛球、网球、乒乓球可完成配置、推荐、保存与比较。其余七项提供真实器材目录和配置器预览。维护记录支持购买信息、照片、使用时长、里程和本地提醒。照片上限 1.5 MB，容量不足时会提示保存失败。

## 迁移兼容

旧 builder、recommend、catalog、compare、collection hash 和分享链接进入 `/sports/table-tennis`。旧 `/table-tennis` 地址通过兼容页面保留查询参数和 hash 后跳转。原 `pl.v1.saved`、草稿与历史记录保留。可精确对应的旧 Butterfly 型号 ID 会解析为真实记录；无法核验的旧部件显示重新选择提示，不把演示型号替换成另一件器材。统一装备柜继续按稳定 ID 关联照片、备注和维护历史。

## 数据维护与验证

收集过程由 `scripts/collect-equipment.mjs`、`extend-equipment.mjs`、`finish-equipment.mjs`、`complete-coverage.mjs` 和 `normalize-equipment.mjs` 记录。它们读取品牌公开页面，提取规格和图片，保留失败报告；前一个脚本会重建目录，按顺序运行前请保存当前数据文件。官网 HTML 改版后应先修正选择器并检查产品名称、规格和图片属于同一型号，再发布更新。

运行 `npm test` 验证参数缺失、估算、推荐、旧数据迁移和全部运动覆盖。生产构建后运行 `npm run test:browser`，使用已安装的 Edge 验证 1440px 和 390px 视口下的配置、保存、维护、推荐与旧入口流程。`BROWSER_CHANNEL` 可指定其他已安装的 Chromium 浏览器。`node scripts/audit-equipment.mjs` 会重新请求全部图片地址并更新审计报告。

下一阶段应补充中国大陆市场的日期化价格来源、更多品牌，以及自行车各接口和完整部件分类。每次扩展都应保留未知字段，并通过来源链接和具体变体确认兼容性。
