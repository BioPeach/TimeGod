# 掌控时间的神 · 接口

助手只处理用户指定的普通事件、文字日志、快乐与待办。先读当前版本和已有记录。用户只在询问时不要写入。重试同一请求请沿用请求编号，内容改变则使用新编号。以返回的 rev、ids、skipped 为准。并发版本冲突时重新核对，不要盲目覆盖。

## 连接

- 本机 stdio MCP 通过 runtime/node.exe --no-warnings 和 assistant.mjs 的绝对路径运行。应用内可以复制实际命令和参数。先开启本机 MCP 授权。参考 [MCP 传输规范](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports)。
- HTTP 要求电脑的托盘服务运行。为每个助手单独生成密钥，用 HTTP POST 向 http://127.0.0.1:17895/api/v1/ 下的 read、write、timer 发送 JSON。请求头含 Content-Type: application/json 和 Authorization: Bearer <本机生成的密钥>。不接受跨域网页访问。切勿把密钥放进 URL 或公共仓库。

| 工具 | 用法 |
| --- | --- |
| time_read | from 为起始日，until 为不含的结束日，默认今天起一天。范围最多 366 天。默认附所有未完成待办，传 tasks=false 关闭。返回当前北京时间、版本、项目用时和最多 300 条非私密记录，more=true 时缩小范围。 |
| time_write | 传 rev 和 items 数组。无 id 新增，有 id 修改指定字段。preview=true 只验证。支持 requestId 防止重复提交。 |
| time_timer | 传 rev、op，可选 at 形如 2026-01-01T09:30。start 用 title、project、cat，pause 和 stop 结束当前时段，resume 用上一时段 id。stop 可以传 win=true 表示成果。 |

## 在本机助手里启用

1. 进入「设置与连接 → AI 助手」。点「只启用 MCP」，用「复制 JSON」或「复制 TOML」取得与当前目录对应的配置，放入支持本机 stdio 的客户端。选择「连接本机助手」时，程序会在用户的 `.codex` 目录先备份已有配置，再追加 `time_god_community`。遇到同名连接先人工核对。
2. 重启客户端，在新会话要求「用 time_read 查看今天的日志，先不写入」。核对日期、返回的版本与分类。若接入远程模型，客户端提供给模型的工具结果可能离开本机，只授权可信的客户端和会话。
3. 确认连接后可说「把今天上午九点到九点半的插画练习记在城市图鉴下，先预览」。检查标题和时刻后再明确要求提交。停用时点「关闭 MCP 授权」，HTTP 客户端要另行撤销对应密钥。

## 请求样例

先将空对象发给 read。下面的例子使用版本 0，实际写入需使用刚读到的 rev。

~~~json
{
  "rev": 0,
  "preview": true,
  "items": [
    {"kind":"event","title":"写方案","project":"日常","cat":"work","start":"2026-01-08T09:00","end":"2026-01-08T10:30","note":"完成初稿"},
    {"kind":"memo","day":"2026-01-08","title":"会议笔记","note":"讨论后续计划"},
    {"kind":"task","day":"2026-01-09","at":"14:30","title":"确认会议安排","remind":true,"lead":30},
    {"kind":"joy","day":"2026-01-08","at":"17:20","title":"日落","tag":"view","mult":1.5}
  ]
}
~~~

确认后去掉 preview，附唯一 requestId。任务用 done 指定完成日，空字符串重新打开。未排期任务可省略 day。lead 以分钟计。tag 可选 food、view、joy、win。时间均为北京时间的民用时刻，精确到分钟，不写时区后缀。跨夜要指定次日的结束日期。

## 项目和批量任务

一个 items 数组支持最多 80 项。project 是大项目，line 是小项目。priority 依次为 urgent、high、normal 和 low。span 为 long 或 single。助手可在同一请求里按 id 修改多个任务，未提供的字段会保留。长期任务可多次计时，仍需手动完成。time_timer 的 start 也可以指定 project 和 line。此工具操作普通计时。跟随日历的专注计时器只由桌面和已配对的手机操作。

~~~json
{"rev":0,"preview":true,"items":[{"kind":"task","title":"筛选照片","project":"城市图鉴","line":"设计","priority":"high","span":"long"}]}
~~~

日历迁入有独立的前端模块 public/ical-import.mjs。readCalendars(files, options) 接受由 name 和 raw 组成的数组，选项 from、until 均为含当天的公历日期，notes 默认关闭。使用前端的预览和勾选流程确认。助手接口不可读写专注实测、日历导入项、健身数据、生日、习惯、私密日志与私密复盘。

## 开发与更新

- Windows x64、.NET Framework 4.8 和随包 Node.js 24。日常运行不需要 npm。源代码中 public/core.mjs 处理统计与 SAN，store.mjs 负责 SQLite，server.mjs 提供本地与配对服务。用 PowerShell 运行 Build/build.ps1 可重新编译启动器。第三方库已随包离线保存，Build/vendor.py 和 Build/assets.cjs 仅在重新获取组件与生成图标时需要 Python、网络和 sharp。
- 在程序根目录运行 runtime\node.exe --no-warnings tests/core.mjs、runtime\node.exe --no-warnings tests/features.mjs 和 runtime\node.exe --no-warnings tests/network.mjs。测试使用 tmp 下独立数据库、回环地址和模拟 WebDAV。
- 发布时仅编辑开发副本。将 update.mjs 的版本号提升后执行 runtime\node.exe Build/release.mjs，用开发端的 Ed25519 密钥生成 tmp/TimeGod.tgu。安装包只含 release.pub，不含私钥。不要在安装目录重新生成发布密钥替换公钥。签名包不能更换本机授权、覆盖数据目录或捆绑新启动器。若需独立派生版本，请在自己的空白开发目录新建 tmp 后再运行 Build/release.mjs init，管理独立的密钥和版本。不要在 Git 中记录私钥、临时目录、备份或个人资料。
