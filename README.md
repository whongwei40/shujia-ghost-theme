# Shujia (书架) Ghost Theme v0.2.0

Shujia 是一款专为长篇文字内容、小说或系列教程设计的 Ghost 主题。它将 Ghost 的标签系统转化为“书籍”概念，提供沉浸式的阅读体验。

## 安装

1. 登录 Ghost 管理后台，前往 **Settings > Design**。
2. 点击底部的 **Change theme** -> **Advanced** -> **Upload theme**。
3. 上传 `shujia.zip` 并激活。

## 发书与标签管理

### 普通标签 vs 书标签
- **书标签 (Book Tag)**：Slug 必须以 `book-` 开头（如 `book-novel`）。此类标签会被识别为“一本书”，拥有书籍封面、简介和章节列表。
- **普通标签 (Regular Tag)**：不以 `book-` 开头的标签。用于常规分类，点击后进入标准的标签文章列表页。

### 发书步骤
1. **创建书标签**：新建标签，设置 Slug（以 `book-` 开头）、上传 **Feature Image**（书籍封面）和 **Description**（书籍简介）。
2. **发布章节**：新建文章，**第一个标签**必须是对应的书标签。
3. **章节排序**：按**发布时间 (Published Date)** 从旧到新排列。如需调整顺序，请修改发布时间。
4. **章节上限**：单本书支持最高 **1000** 个章节（分页逻辑为 100 章节/页，共 10 页）。

## 页面设置

### 书架页 (Bookshelf)
展示所有以 `book-` 开头的书籍。
1. 新建 Page，标题设为“书架”，Slug 设置为 `books`。
2. 在 **Template** 中选择 `page-books` 并发布。

### 标签索引页 (Tags Index)
展示站点所有的普通标签。
1. 新建 Page，Slug 设置为 `tags`。
2. 在 **Template** 中选择 `custom-tags` 并发布。

### 会员与订阅页 (Membership)
1. **模板使用**：新建 Page，在 **Template** 中选择 `custom-membership`。
2. **方案配置**：在 Ghost 后台 **Settings > Membership** 中配置 Tiers（等级）和价格。
3. **Portal**：主题兼容 Ghost 官方 Portal 弹窗，可在后台 Design 中自定义 Portal 样式。

### 标签页与作者页
- **标签页**：自动支持。普通标签显示文章列表，书标签显示书籍详情与目录。
- **作者页**：自动支持。展示作者信息及其撰写的文章/章节。

### 404 页面
- 主题内置自定义 404 页面，当访问不存在的路径时自动触发，提供返回首页的引导。

## 站点设置

- **语言**：前往 **Settings > General**，将 **Publication Language** 设置为 `zh`。
- **导航**：建议在导航栏添加 `/books/`（书架）和 `/tags/`（标签索引）。

## 阅读功能

- **阅读偏好**：支持字号调节、宋体/黑体切换、纸张背景色切换。设置自动保存至浏览器。
- **继续阅读**：自动记录每本书最后阅读的章节，书籍主页提供“继续阅读”按钮。
- **封面比例**：建议书籍封面使用统一比例（如 3:4）以获得最佳视觉效果。

## 博客页 /blog/（只显示博客文章，不含小说章节）

主题自带 `blog.hbs` 模板和 `routes.yaml`。`routes.yaml` 在主题 zip 里不生效，
需在 Ghost 后台 Settings → Advanced → Labs 上传 `routes.yaml`：
它把 `/blog/` 设为 channel，过滤掉首标签 slug 以 `book-` 开头的章节，
文章原链接不变。底部导航「博客」指向 `/blog/`。
