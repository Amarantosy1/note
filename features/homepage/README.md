# 笔记首页

在 mkdocs.yml 的 nav 注册栏目，并在 extra.notebook_topics 指定路径、中文名和 Lucide 图标。zensical-nav 展开导航后按 Git 日期生成文章列表，排除栏目索引和导航外内容。页面按每页 8 篇展示，关闭 JavaScript 时直接展示完整列表。

设计参考来自 Design MCP 的 Magic UI Orbiting Circles、Dot Pattern 和 shadcn Item、Pagination。模板使用 Zensical 自带的 Lucide 图标、搜索和配色开关，轨道动效遵循系统减少动态效果设置。

使用 .venv/bin/zensical-nav build -f mkdocs.yml --clean 构建。推送 main 后由 GitHub Actions 发布到 https://note.amarantosy.com/ 。个人主页由独立的 mainsite 工程部署。

顶部的调色盘可在暖纸、松墨、蓝图和紫藤之间切换，选择写入 localStorage 的 notebook.style，与 Zensical 的明暗偏好相互独立。布局采用 Design MCP 的 shadcn Dropdown Menu 单选组交互，使用原生 Popover。样式定义见 docs/css/home.css，菜单见 overrides/main.html。
