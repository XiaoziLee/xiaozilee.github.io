# XiaoziLee

个人博客以 Jekyll 编译 Markdown、Liquid 模板和静态资源。文章归档保留原来的 13 篇文章和 2 篇学习笔记，旧链接不变。

## 预览阅读页

```sh
bundle install
bundle exec jekyll serve --host 127.0.0.1
```

打开 [http://127.0.0.1:4000/](http://127.0.0.1:4000/)。执行 `bundle exec jekyll build` 可以生成静态站。写作工具和私人草稿独立于网站源码，普通构建不会出现写作入口。

## 内容与模板

- 长文放在 `_posts/`，文件名形如 `YYYY-MM-DD-slug.md`。用 `title` 设置标题，`topic` 设置分类，`description` 设置摘要。需要公式时添加 `math: true`，公式用本地 [KaTeX](assets/blog/math/LICENSE) 渲染。
- 短记放在 `_notes/`，默认使用 `thought` 布局。第一条短记发布后，导航和首页会自动显示「碎碎念」。选择不显示标题时可用 `untitled: true`，文件头的标题仍供检索和订阅使用。
- 旧的两篇学习笔记继续使用 `layout: single`，和长文一起归档。中文导读和主题维护在 [reading.yml](_data/reading.yml)。
- 全文搜索索引和 [RSS](feed.xml) 在构建时更新。图片中的文字需要在正文或摘要中单独提供。
