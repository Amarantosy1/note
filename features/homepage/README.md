# 笔记首页

在 mkdocs.yml 的 nav 注册栏目，用 extra.notebook_topics 指定路径、中文名和 Lucide 图标。zensical-nav 按 Git 日期生成文章列表，排除栏目索引和导航外内容。每页 8 篇，关闭 JavaScript 时显示完整列表。

用 .venv/bin/zensical-nav build -f mkdocs.yml --clean 构建，推送 main 后 GitHub Actions 自动发布到 https://note.amarantosy.com/ 。个人主页由独立的 mainsite 工程部署。

## 布局

设计参考来自 Design MCP，基于 Zensical 模板、自带的 Lucide 图标和原生浏览器控件实现。暖纸使用 Orbiting Circles 和 Item，松墨采用竖排书架和双栏目录，蓝图使用 Sidebar 和 File Tree，紫藤采用 Bento Grid，活字使用头条和编号目录，年轮使用 Dock 和按月筛选的时间线。

顶部调色盘用 Popover 实现，主题选择写入 localStorage 的 notebook.style，独立于明暗偏好。菜单在 overrides/main.html，首页在 overrides/home.html，布局在 docs/css/layouts.css，公共样式在 docs/css/home.css。docs/js/notebook.js 负责分页、随机阅读和筛选。

## 黑猫标志

导航组件在 overrides/partials/logo.html，浏览器标签和脚本加载前的占位使用 docs/assets/mark.svg。docs/js/morph-cat.js 沿用 Morph Bot 的状态、弹簧模拟、渲染分层。各实例共享时钟，只有进入视口时才运行动画。系统开启减少动态效果或页面不可见时停止计时。主页项目的 public/morph-cat.js 和 public/mark.svg 需要与这里保持同步。
