# RimWorld 命名合规迁移方案

状态：**待凯哥判断，未执行任何改动**

**2026-12-07 更新**：Ludeon 已书面回复（2026-11-25，business@ludeon.com），明确允许放广告，对当前站点表示"没有异议"，但未逐条回应域名/站名例外。原文存档见 `ludeon-permission-reply.md`。据此，本方案暂不执行——Ludeon 未要求改名，且回信写了"只要继续遵守 EULA"。

整理时间：2026-12-07

## 1. 触发原因

Ludeon 官方 EULA（2022-04-07，来源 <https://rimworldgame.com/eula/>）在 "THINGS YOU CREATE USING OUR SOFTWARE" 一节规定，使用 Ludeon Marks 时必须：

> Not use the Ludeon Marks or any confusingly similar name or word in **any domain name, website name, or other title**.

当前站点在这三个位置都使用了 "RimWorld"。

同一节还规定必须展示指定免责声明——**该项已于 2026-12-07 补齐并通过线上验证**，不在本方案范围内。

## 2. 当前影响面（实测）

| 项目 | 数量 | 口径 |
|---|---|---|
| 总页面 | 90 | 工作副本 HTML 文件 |
| title 含 "RimWorld" | **89** | `<title>` 标签 |
| title 含 "RimWorld Guide" | 34 | `<title>` 标签 |
| 正文含「RimWorld 攻略站」 | 47 | 任意位置 |
| 正文含「RimWorld Guide」 | 45 | 任意位置 |
| canonical 指向 rimworld.yxhtl.com | 88 | rel="canonical" |
| sitemap URL | 88 | 线上 sitemap.xml |

其他关联位置：

- 域名 `rimworld.yxhtl.com`（Vercel 托管，根域 `yxhtl.com` 是导航站）
- AdSense 账号域名填的是根域 `yxhtl.com`，站点验证走根域
- GSC 资源是 `https://rimworld.yxhtl.com/`
- GA4 资源 `545702364`，筛选主机名 `rimworld.yxhtl.com`
- 外部已发布链接：贴吧 1 帖、知乎 1 答（均以站名指向本站）
- IndexNow 提交记录（Bing）

## 3. 三个位置的分别代价

### 3.1 domain name（域名）

改动代价最高。影响 sitemap、canonical、hreflang、内部链接、外部链接、GSC 资源、GA4 筛选、AdSense 站点。

保守估计：改完后 Google 重新索引全部 90 页，已收录的 7 页排名会重置，恢复期按周计。

### 3.2 website name（站名）

影响 47 + 45 页的标题后缀、og:site_name、侧边栏 logo、免责声明段落。

代价中等：不影响 URL，只是显示名变化。

### 3.3 other title（页面标题）

89 个页面的 `<title>` 都含 "RimWorld"。这是**搜索流量入口**——"RimWorld 冷库"这类查询直接对应标题。

去掉 "RimWorld" 等于放弃这块关键词。**「边缘世界」不能当替代词**：查证结果（2026-12-07）显示它是 Ludeon 官方简体中文译名——Steam 官方公告标题即为「边缘世界 RimWorld」，官方中文语言包由 Ludeon 创建。按 EULA 对 "game titles" 的表述，它大概率同属 Ludeon Marks。

因此 title 若改，只能使用完全描述性的表达（如「殖民地生存攻略」「Colony Survival Guide」），无法保留任何官方游戏名。

## 4. 三种方案

### 方案 A：只改站名

- 范围：47 + 45 页的站名部分
- 域名和 title 仍含 RimWorld，**未解决 EULA 冲突**
- 工作量：小
- 判断：只能算姿态，不算合规

### 方案 B：只改域名

- 范围：新域名 + 301 + canonical + sitemap + GSC + AdSense
- 站名和 title 仍含 RimWorld，**未解决 EULA 冲突**
- 工作量：大，SEO 代价高
- 判断：花了最大代价，问题还在

### 方案 C：三处都改

- 范围：域名 + 站名 + 89 个 title
- 彻底合规
- 工作量：最大
- 主要代价：`RimWorld` 从标题消失，搜索流量受直接影响

### 方案 D：等回信

- 2026-11-22 已向 support@ludeon.com 发出书面询问，问的是 AdSense 许可、域名例外、站名/标题格式要求
- 回复状态：**未核收件箱**（ego-browser 无 QQ 邮箱登录态，本次未取得邮箱内容）
- 若回信给出域名例外，方案完全不同

## 5. 如果执行方案 C 的迁移步骤

1. 新域名确定并在 Vercel 绑定
2. 全站替换 canonical / hreflang / og:url
3. 旧域名配置 301 到新域名（保留至少 6 个月）
4. 重新生成 sitemap 并提交 GSC 新资源
5. GSC 旧资源保留，观察跳转生效
6. AdSense 后台添加新站点（账号域名仍是根域 `yxhtl.com`，不必然受影响）
7. GA4 跨域配置，保证统计连续
8. IndexNow 重新提交
9. 外部已发布链接（贴吧、知乎）不改，靠 301 承接

## 6. 风险清单

| 风险 | 说明 |
|---|---|
| SEO 排名重置 | 域名变更后新站权重从零开始 |
| 关键词丢失 | title 去掉 RimWorld 后，核心搜索词不再命中 |
| 外部链接失效 | 贴吧/知乎指向旧域名，依赖 301 |
| 统计断档 | GA4 需重新配置跨域 |
| AdSense 审核 | 审核期间改域名可能影响审核进程，需确认时机 |

## 7. 建议

1. **先核邮箱**：QQ 邮箱登录后确认有没有 Ludeon 回复，有回复按回复内容决定
2. **回信优先**：如果回信给了域名例外或明确许可，方案 C 可以不做或缩小范围
3. **不做 A 或 B**：两个方案都花钱花时间却没解决冲突，等于白做
4. **AdSense 审核期间不动域名**：审核在跑，改域名可能引入新变量
5. **时间点**：等 AdSense 审核结果 + 邮件回复，两者都到位再动

## 8. 未决项

- Ludeon 回信：**未核收件箱**（2026-12-07 ego-browser 打开 mail.qq.com 为登录页，无 QQ 邮箱登录态，未取得邮箱内容）
- 「边缘世界」是否同属 Ludeon Marks：**已查证为官方简体中文译名**（Steam 官方公告、Ludeon 官方语言包均用此名），按 "game titles" 判断大概率受保护；未做法律层面的商标检索
- AdSense 对站点改域名的具体影响：未查证
