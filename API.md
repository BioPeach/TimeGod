# 掌控时间的神 · 接口

[Windows 安装与升级](docs/install.md) · [手机联动](docs/mobile.md) · [操作手册](使用说明.md)

助手只处理用户指定的普通事件、文字日志、快乐与待办。先读当前版本和已有记录。用户只在询问时不要写入。重试同一请求请沿用请求编号，内容改变则使用新编号。以返回的 rev、ids、skipped 为准。并发版本冲突时重新核对，不要盲目覆盖。

**想直接和 Dot 说话？** 先看[图解与对话示例](使用说明.md#dot)。让 Dot 在已连接的电脑上使用本机任务，先以 `statusOnly=true` 测试 `time_read`。仅开通本机 MCP 即可，无需为此生成 HTTP 密钥。

## 连接

- 本机 stdio MCP 通过 `runtime/node.exe` 启动，参数为 `--no-warnings` 和 `assistant.mjs` 的绝对路径。应用内可以复制实际命令和参数。先开启本机 MCP 授权。参考 [MCP 传输规范](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports)。
- HTTP 要求电脑的托盘服务运行。进入「设置与连接 → AI 助手 → 本机 HTTP API」，为每个助手单独生成密钥。密钥只显示一次。用 HTTP POST 向 `http://127.0.0.1:17895/api/v1/` 下的 `read`、`write`、`timer` 发送 JSON。请求头含 `Content-Type: application/json` 和 `Authorization: Bearer <本机生成的密钥>`。不接受跨域网页访问。切勿把密钥放进 URL 或公共仓库。

| 工具 | 用法 |
| --- | --- |
| time_read | 传 `statusOnly=true` 只测连接。常规查询用 from 为起始日，until 为不含的结束日，默认今天起一天。范围最多 366 天。默认附所有未完成待办和区间内完成的待办，传 `tasks=false` 排除全部待办。返回当前北京时间、数据版本、项目用时和最多 300 条非私密记录，more=true 时缩小范围。 |
| time_write | 传 rev 和 items 数组。无 id 新增，有 id 修改指定字段。preview=true 只验证。支持 requestId 防止重复提交。 |
| time_timer | 传 rev、op，可选 at 形如 2026-01-01T09:30。start 用 title、project、cat，pause 和 stop 结束当前时段，resume 用上一时段 id。stop 可以传 win=true 表示成果。 |

## 在本机助手里启用

1. 进入「设置与连接 → AI 助手」。点「只启用 MCP」，用「复制 JSON」或「复制 TOML」取得与当前目录对应的配置，放入支持本机 stdio 的客户端。选择「连接本机助手」时，程序会在用户的 `.codex` 目录先备份已有配置，再追加 `time_god_community`。遇到同名连接先人工核对。
2. 重启客户端，在新会话要求「用 time_read，参数 statusOnly 设为 true，先只测试连接」。成功时只返回 `connected`、北京时间 `now` 和数据版本号 `rev`，不返回记录。需要读取日志时再进行常规查询。若接入远程模型，客户端提供给模型的工具结果可能离开本机，只授权可信的客户端和会话。
3. 确认连接后可说「把今天上午九点到九点半的插画练习记在城市图鉴下，先预览」。检查标题和时刻后再明确要求提交。停用时点「关闭 MCP 授权」，HTTP 客户端要另行撤销对应密钥。

## 请求样例

先向 `read` 发送 `{"statusOnly":true}` 检查连接。要核对下方例子所用日期的记录和待办，再发送 `{"from":"2026-01-08","until":"2026-01-10"}`。将下方对象发给 `write` 可预览，示例使用版本 0，实际写入需使用刚读到的 rev。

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

确认后去掉 preview，附唯一 requestId。原样重试时保留同一个请求体和编号。HTTP 返回 409 表示记录已发生变化，重新读取、核对后再决定是否提交。任务用 done 指定完成日，空字符串重新打开。未排期任务可省略 day。lead 以分钟计。tag 可选 food、view、joy、win 或 bad。糟心事使用 `"tag":"bad","deduct":5` 表示扣 5 分。请仅在用户明确给出数值时填写 deduct（正数，0.1 至 10000，最多一位小数），不传 mult，不猜测分值。时间均为北京时间的民用时刻，精确到分钟，不写时区后缀。跨夜要指定次日的结束日期。

## 项目和批量任务

一个 items 数组支持最多 80 项。project 是大项目，line 是小项目。priority 依次为 urgent、high、normal 和 low。span 为 long 或 single。助手可在同一请求里按 id 修改多个任务，未提供的字段会保留。长期任务可多次计时，仍需手动完成。time_timer 的 start 也可以指定 project 和 line。此工具操作普通计时。跟随日历的专注计时器只由桌面和已配对的手机操作。

~~~json
{"rev":0,"preview":true,"items":[{"kind":"task","title":"筛选照片","project":"城市图鉴","line":"设计","priority":"high","span":"long"}]}
~~~

日历迁入有独立的前端模块 public/ical-import.mjs。readCalendars(files, options) 接受由 name 和 raw 组成的数组，选项 from、until 均为含当天的公历日期，notes 默认关闭。使用前端的预览和勾选流程确认。助手接口不可读写专注实测、日历导入项、健身数据、生日、习惯、私密日志与私密复盘。

## 开发与更新

Windows x64、.NET Framework 4.8 和随包 Node.js 24。日常运行不需要 npm。源代码中 `public/core.mjs` 处理统计与 SAN，`store.mjs` 负责 SQLite，`server.mjs` 提供本地与配对服务，`pocket-server.mjs` 负责手机离线变更合并。程序迁移目录后，检查 MCP 客户端里的两条绝对路径。若自定义了 `TG_DATA`，客户端与主程序必须指向同一数据目录。

独立开发副本中，先准备 `runtime/node.exe`，在根目录用 PowerShell 编译启动器和桌面组件程序，再运行测试。手机脚本测试使用已打包的 `iPhone/TimeGod.js`。数据库写在临时目录，网络测试使用回环地址和模拟 WebDAV，iPhone 测试使用模拟的 Scriptable 接口。

~~~powershell
.\Build\build.ps1
foreach ($test in 'core','features','assistant-read','pocket','independent','iphone','network') {
    .\runtime\node.exe --no-warnings ".\tests\$test.mjs"
    if ($LASTEXITCODE) { throw "测试未通过 $test" }
}
~~~

### 维护独立发行版

1. 使用独立的开发目录和发布密钥。仅对尚无 `release.pub` 和 `tmp/owner.pem` 的新发行项目，在根目录建立 `tmp` 后运行 `.\runtime\node.exe Build/release.mjs init`。命令创建 Ed25519 密钥对，不会覆盖已有文件。切勿在安装目录替换发布公钥。
2. 更新 `update.mjs` 和手机源码的版本标记。需要重新打包手机脚本时，设置 `ESBUILD_BIN` 指向 esbuild 可执行文件，运行 `.\runtime\node.exe Build/iphone.mjs`。此步骤需要与发布公钥匹配的签名密钥。日常运行可直接使用发行包中的成品脚本。
3. 运行 `.\runtime\node.exe Build/release.mjs` 生成 `tmp/TimeGod-v2.tgu`。当前包标识为 `TimeGod-Community-v2`，1.2.4 用户须先通过[完整包升级](docs/install.md#同一台电脑升级)。更新清单包含桌面组件程序和手机脚本，主启动器与运行时通过完整包发布。

安装包只含发布公钥 `release.pub`。不要将签名密钥、临时目录、数据库和备份提交到 Git。
