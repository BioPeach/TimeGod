<div align="center">
<h1>掌控时间的神 · TimeGod</h1>
<p>在七天日历里安排时间、记录心情。周末翻一翻，看看精力花在了哪里，什么事让自己开心。</p>
<p><a href="https://github.com/BioPeach/TimeGod/releases/download/v1.3.6/TimeGod-1.3.6-win-x64.zip"><strong>下载 Windows x64 完整包</strong></a>　·　<a href="#时间总结">时间总结</a>　·　<a href="#功能一览">功能一览</a>　·　<a href="#用-dot-记事和复盘">Dot 助手</a>　·　<a href="#安装与升级">安装与升级</a>　·　<a href="使用说明.md">用户手册</a></p>
</div>

![TimeGod 默认七天日历，按全天时间轴展示一周的色块、待办和心情](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/calendar.png)

**从日历开始。** 早上九点到十一点，画《城市图鉴》的地图。午后出去走走，路上吃到一份喜欢的甜点。晚上再看这一周，工作用了多少时间，留给自己的又有多少，都在同一张图上。

- **从一天看到整月**　切换日、七天、月视图。七天可以从周三看到下周二。拖选时间段新建，拖动色块改时间，拉动边缘改时长。用 **Ctrl + 滚轮** 在一屏 2 到 24 小时之间缩放。跨夜按实际日期分段。
- **只看想看的安排**　点日历上方的分类名就能隐藏或恢复这一类时段，统计照常保留。按 **Ctrl + K** 可按标题、大项目、备注或日期查记录。
- **待办和提醒**　给任务设截止日期、优先级和提醒，也能先留在未排期里。指定了日期和时刻的待办会在日历上标出截止时间，不增加工时。完成奖励计在打勾当天。
- **放假与补班**　日历用「休」「班」区分公布的放假安排和调休上班日。普通周末没有额外标记。内置 2024 至 2027 年安排，可在设置里查看[国务院办公厅年度通知](https://www.gov.cn/zhengce/content/202611/content_7085101.htm)并检查更新。未公布的新年度不推算。
- **迁入日历**　多选 `.ics` 或 `.txt` 文件，也能粘贴 iCalendar 文本或 iPhone 快捷指令整理的日程。预览时匹配分类、跳过重复项，导入后保持私密。[日历迁移图解](使用说明.md#迁入旧日历)

![放假和补班在月历上的位置](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/holiday-strip.png)

> 图中是虚构项目《城市图鉴》的一周。截图来自独立演示库，首次启动是空白日历。日期与计时按北京时间处理。

## SAN 加减分由你决定

有人画画一小时就满血复活，有人画到交稿前只想躺一会儿。**每个分类的方向和分值都可以自己定。** 从「快乐与 SAN → 计分规则」开始，给自己的生活定一套合适的算法。

![十档猫神随 SAN 变化](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/san-moods.png)

| 计分方式 | 可以怎样设 |
| --- | --- |
| 每天从几分开始 | 自定每日起始分。今天可以低于 0 分，也可以超过 100 分。第二天重新开始 |
| 按时间加减 | 可以添加自己的分类、改名、选颜色，单独选加分或扣分。画画每小时加 6 分，画 25 分钟加 2.5 分。通勤每小时扣 4 分，坐半小时车扣 2 分。想只统计时长就填 0 |
| 按次数奖励 | 分别设置美食、美景、小确幸、工作成果和完成待办的分数。某次特别开心，记录时还可以调倍数 |
| 运动与休息 | 运动打卡可触发每日奖励。可调结算时刻、未运动的扣分和递增量。提醒天数单独设置，补记、休息后会重算 |
| 遇到糟心事 | 每件事自己填这次扣多少分，想扣 5 分就填 5。没有预设扣分。修改、删除或撤销记录时，分值跟着重算 |

<details>
<summary><strong>看看怎么设置每个分类的方向与每小时分值</strong></summary>

![设置每小时加分、扣分和分类颜色](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/san-rules.png)

改规则会影响历史统计。想保留之前的结果，可以先在「设置与连接 → 数据与更新」里备份。

</details>

### 同一周，既有 −32 分，也有 125 分

**周三，地图被雨淋湿了。** 上午送画时，手绘地图洇开了，记下一件糟心事，扣 55 分。下午确认来不及修复，展览临时取消，再扣 65 分。那天还喝了喜欢的柚子冰茶、弹了吉他。摊开明细，80 分起步，获得 32 分，日常消耗 24 分，最后 **80 ＋ 32 − 24 − 55 − 65 ＝ −32**。猫神也跟着崩溃了。

| 那天的猫神 | 每一笔加减分 |
| --- | --- |
| ![崩溃的周三](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/crash.png) | ![周三分值明细](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/crash-detail.png) |

**周四还在收拾残局。** 到了周六，朋友来帮忙收拾画室，一起看了晚霞。点曲线上的表情，就能回看那一天。周、月看每天，年视图看每月平均分。没有记录的空白日期不当作零分。

![演示周的真实曲线，包含低谷和高分](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/san-trend.png)

<details>
<summary><strong>展开这一周的七张心情卡，看看每一天发生了什么</strong></summary>

| 日期 | 当天的一件事 | 当天 SAN |
| --- | --- | --- |
| 周一 · 舒心 | 早班车停运，扣了 28 分。其他事情还算顺利 | <img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/mood-16.png" width="225" alt="舒心 68.8"> |
| 周二 · 雀跃 | 两幅《城市图鉴》样张通过初审，成果奖励选了两倍 | <img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/mood-17.png" width="225" alt="雀跃 113.5"> |
| 周三 · 崩溃 | 原稿淋湿、展览取消。当天两笔糟心事合计扣了 120 分 | <img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/mood-18.png" width="225" alt="崩溃 −32"> |
| 周四 · 疲惫 | 两张原稿没能修复。那天的分数也记录了这份遗憾 | <img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/mood-19.png" width="225" alt="疲惫 32.5"> |
| 周五 · 平静 | 扫描仪出了故障，先放下手里的活 | <img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/mood-20.png" width="225" alt="平静 55.5"> |
| 周六 · 心花怒放 | 朋友帮忙收拾了画室，一起去看晚霞 | <img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/mood-21.png" width="225" alt="心花怒放 125"> |
| 周日 · 愉快 | 错过一班公交，等车时在站台画了张速写 | <img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/mood-22.png" width="225" alt="愉快 82"> |

右栏是当天全部记录结算后的分数。按时长计分时先按分钟计算，汇总后再四舍五入到一位小数。

</details>

**这个月有哪些开心的小事？** 打开[快乐月历](使用说明.md#快乐与猫神)，点日期回看当天，展开「美食」「美景」「小确幸」等分类查看次数和每笔加减分。月历小计只看心情记录，全天 SAN 还会算上时长、运动和待办等项目。

**有些时候，先听一句安慰就好。** 记录一件糟心事时，填入 10 分或更多扣分，猫神就会出现。点「换一句」，可以再听一句。它可以在本机参考截至记录时刻、含当天在内近七天的活动类型，例如运动、完成过的待办或小确幸。私密记录和导入项会跳过，不引用标题、备注，也不需要接入模型。

<p align="center"><img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/bad-day.png" width="435" alt="逐条填写扣分，猫神在旁边说一句安慰的话"></p>

<p align="center"><strong>祝大家都有好心情</strong></p>

## 时间总结

**这一周最忙的是哪天？忙完以后，自己的状态怎么样？** 切到天、周、月或年，先看总时长、记录天数、完成的待办和心情走势。点 SAN 折线上的表情，再选「查看当天」，能到「快乐与 SAN」查明细。年视图点「查看当月」能看整月变化。用「写下总结」留下复盘。每个周期都有自己的笔记。

《城市图鉴》的这一周共记录 **65 段日程、125 小时 53 分钟**，完成 **4 项待办**，留下 **6 件快乐或成果**。平均 SAN 为 **63.6**，单看平均值，很容易错过周三的低谷和周六的惊喜。

![周总结概览，包含记录天数、日程、完成待办、快乐与成果和七天心情](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/review.png)

### 时间花在哪儿了

周三晚上十点到十二点，两块紫色格子格外显眼。点进色块就能看到具体事项。每格代表一小时，颜色取这一小时占时最长的分类。遇到重叠时段，同一分钟只计一次。跨过午夜的活动会分到两天。

![每列一天、每格一小时。周三深夜还有两格学习记录](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/hours.png)

**按时间找**，点「时间分布」的柱形，从年看到月、从月或周看到天，再点某个小时看明细。**按事情找**，点「日历占比」里的分类，展开大项目和小项目，核对每段记录。对比图会列出各分类比上一周期多了或少了多少时间。

![演示周的时间分布，可从分类和时间段查看记录](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/review-distribution.png)

### 哪件事值得下周再留点时间

这一周做完了 4 项待办，「给插画上色」和「拍一张老桥的照片」还在清单上。旁边的「运动与习惯」记下了 5 次训练，共 3 小时 25 分钟。回看时可以给下周留一句具体的安排，比如「下次采风前，先给画稿装上防水袋」。

![待办回顾中展开本期未完成的事项，右侧查看运动与习惯](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/review-followup.png)

[查看统计口径和复盘方法](使用说明.md#时间总结) · [看每一种功能](#功能一览) · [安装与升级](#安装与升级)

## 功能一览

| 想做的事 | 在 TimeGod 里怎么做 |
| --- | --- |
| [排日程](使用说明.md#日历与调休) | 在日、七天、月视图间切换，拖选时间，查找跨夜记录，识别法定放假和补班 |
| [迁入旧日历](使用说明.md#迁入旧日历) | 导入日历文件或整理好的文本，先预览，再选要留下的记录 |
| [快速记事](使用说明.md#一句话记事) | 一句中文拆成多条记录，整理长对话，逐条核对后保存 |
| [Dot 助手](#用-dot-记事和复盘) | 在对话里查日程、补记项目用时、设提醒、记心情、暂停或继续计时，按记录复盘 |
| [待办与提醒](使用说明.md#待办与提醒) | 批量新建或修改，拖动排序，安排优先级、截止时间和提前提醒，查看提醒中心 |
| [上下班与小结](使用说明.md#上下班与小结) | 切换工作和休息时段，下班时自动整理当天的完成项、未完事项和时间明细 |
| [项目与专注](使用说明.md#项目与专注) | 跟随当前日历或指定项目，正向计时、倒计时、补记投入，按层级看分布 |
| [工作日志](使用说明.md#工作日志) | 自选工时分类，按项目回看一天或一周，写手记，预览并导出当天的文字或 Word |
| [时间总结](#时间总结) | 看小时色块、分类占比、周期对比和心情曲线，回顾待办，写下总结 |
| [快乐与 SAN](使用说明.md#快乐与猫神) | 自定义加减分，翻看十档猫神和每日明细，记录糟心事时自己填扣分 |
| [习惯与运动](使用说明.md#习惯与运动) | 设置每周或每月目标，补卡、暂停、记录训练，调整每日奖励、结算时刻与提醒 |
| [生日与纪念日](使用说明.md#生日与纪念日) | 公历或农历每年重复，选照片或自动配图，在卡片与小组件之间共用封面 |
| [手机与小组件](docs/mobile.md) | 离线记录、局域网或异地同步、逐条处理冲突，在相同尺寸的组件上显示不同内容 |
| [外观与快捷键](使用说明.md#外观与快捷键) | 调整主题、字号、底图和猫神图标，用键盘快速记录和搜索 |
| [纠错与隐私](使用说明.md#备份和纠错) | 撤销上次修改，比较两端的改动，为记录勾选私密，向助手隐藏原文 |
| [数据与连接](使用说明.md#数据与连接) | 本机备份和恢复、加密 WebDAV、多台电脑同步、可撤销的助手授权和可选模型 |

## 随手说一句，核对后放进日历

“上午九点到十点半写方案，明天下午三点提醒我交稿，健身了三十分钟，还吃到了好吃的面包。”

| 先输入 | 看清要写入的内容 |
| --- | --- |
| ![说一句并选择基准日期](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/say.png) | ![核对日历、习惯、快乐和待办](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/confirm.png) |

**补记旧对话也能用。** 粘贴聊天、语音转写或随手记，把「今天」设为原来的日期。默认跳过助手回复，可以只选时段、待办或习惯，点标题修改后再确认。说“刚才整理照片 25 分钟”还能按当前时间倒推起止时刻。

本机整理无需 API Key。电脑上还可以[接入自己的模型](使用说明.md#用自己的模型整理)，每次确认后才发送这次输入。想直接在聊天里记事，接着看 Dot。

## 用 Dot 记事和复盘

画完地图，手上还沾着颜料。可以把刚做完的事、明天的安排和眼下的心情一起告诉 **ChatGPT 的 Dot**。接好本机助手后，Dot 可以通过这台电脑上的任务把记录写进 TimeGod，省去逐条填表。

> 今天上午 9 点到 9 点半画地图，记在《城市图鉴》项目下。明天下午 3 点给插画上色，提前半小时提醒我。刚才颜料洒了，记件糟心事，扣 12 分。先给我看预览，等我确认再写入。

| 这句话拆成了什么 | 确认后在哪里看 |
| --- | --- |
| 今天 09:00–09:30，画地图 | 日历多一条实记，《城市图鉴》增加 30 分钟 |
| 明天 15:00，给插画上色 | 待办保留 15:00 的时间，提醒设在 14:30 |
| 颜料洒了 | 快乐日历记下糟心事，当天 SAN −12 |

**在电脑上接好一次，出门也能从手机给同一个 Dot 发消息。** 电脑需联网并打开 ChatGPT，Dot 要能在这台电脑上启动有 TimeGod 工具权限的本机任务。[Dot 的电脑连接说明](https://learn.chatgpt.com/docs/dots/computers-and-apps)

![TimeGod 中展开本机助手的测试用语和复制助手指令入口，演示库已允许 MCP](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@2c31d30fe7c14305c259bb0cd7f936e6b2253c2d/docs/dot-ready.png)

- **查安排**　“查今天的记录，不读待办（tasks=false）。午后哪些时段没排日程？只查不改。”
- **切换计时**　“暂停画地图的计时，待办留着。”回来再说“继续刚才的计时。”
- **回顾一周**　“按本周能读到的记录，把《城市图鉴》的投入按天列出来。哪些天提到过开心的事？”

TimeGod 不会自动翻阅聊天。预览要在指令里明确提出，授权后工具可以直接写入。没接本机工具时，也可以把想记录的几句话粘到「对话整理」，核对后保存。[查看接入图解、可见范围与撤销方法](使用说明.md#dot)

## 从一条待办到项目投入

**先把事记下来。** 「待办与提醒」支持一行一条批量录入，也能统一修改字段、拖动排序、完成和重新打开。设置提前几分钟、几小时或几天提醒。点铃铛查看今天已到点和接下来的提醒，还能[导出不带原文的提醒日历](使用说明.md#让提醒在正确的时刻出现)。

| 给待办排优先级 | 按关键词把日程归入项目 |
| --- | --- |
| ![待办与提醒](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/tasks.png) | ![为大项目设置小项目与匹配词](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/projects.png) |

**普通计时和专注计时怎么选？**

| 你正在做什么 | 可以这样记 |
| --- | --- |
| 开始清单上的一项任务 | 点待办右侧的播放键，带入标题和项目。忘记停表可以回填结束时间。结束计时后，待办由你自己勾选完成 |
| 按计划专注画图 | 在「专注计时」选择跟随日历或固定项目。可正计时、一键开始 10、20、30、45、60 分钟的倒计时，也可自定时长。暂停期间不计时，倒计时到点自动保存 |
| 只想记上下班 | 在日历点「上班」「休息」「上班」「下班」。下班时自动列出工作与学习时长、待办进度、成果和时间明细，补上明天第一件事，就能存成私密日志 |

![专注计时与项目选择](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/focus.png)

| 在提醒中心点一条提醒就能改期 | 点「下班」，把小结存为私密手记 |
| --- | --- |
| ![提醒中心按时间列出已到点和接下来的提醒](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@cb2700221a319b7a061d91ed0ff6cd9a401d40c7/docs/reminder-center.png) | ![下班时按当天记录生成的可编辑小结](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@cb2700221a319b7a061d91ed0ff6cd9a401d40c7/docs/shift-note.png) |

**看看《城市图鉴》到底用了多久。** 项目投入共 37 小时 45 分钟，其中实地记录用了 14 小时，创作用了 9 小时 15 分钟。点近三个月的热力图选一天，也可以看投入趋势和逐小时的专注时间表。项目投入包括关联到项目的日历时段，按分钟去重。专注实测单列，精确到秒。

![打开城市图鉴，比较实地记录、创作、协作和归档的投入](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/investment-chart.png)

**下班前回看工作日志。** 选择哪些分类计入工时。同一天分几次做同一件事，日志会合并展示，保留各段时间和合计用时。手记可以补充当天进度，不额外增加时长。导出当天时先看预览，再选择纯文本或 Word，默认排除私密记录、导入记录和备注。

| 按项目回看工作日志 | 核对当天要带走的内容 |
| --- | --- |
| ![工作日志](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/logs.png) | ![当天日志预览](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/log-day.png) |

## 给日常习惯和重要日子留个位置

**习惯与运动。** 给阅读设每周目标，给整理相册设每月目标。可补卡、暂停并保留历史。运动可以只打卡，也能记训练时长、强度和笔记，填体重后可估算活动热量。日历上的运动时段结束后自动打卡，计划休息时点「设为休息日」免扣并重新计算间隔。

| 习惯月历 | 运动记录 |
| --- | --- |
| ![习惯打卡](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/habits.png) | ![运动卡片和记录](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/fitness.png) |

**生日与纪念日。** 公历、农历生日按年重复，支持闰月。出生日期与距离下一次生日的天数分别显示。旅行倒计时过了出发日，就变成已经过去的天数。可以自动配图，挑一张预设，也可以用自己的照片。

![重要日的封面、生日、正计时和倒计时](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/anniversary.png)

## 电脑记全量，手机轻装出门

电脑打开 **设置与连接 → 手机与同步**。Safari 可以扫码访问，也可以通过 Scriptable 在 iPhone 上使用离线清单、定时通知和小组件。手机端无需自行编译。

| 手机七天日历 | 数据占用按实际记录估算 | 两端改了同一条，自己选 |
| --- | --- | --- |
| ![移动日历](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/mobile.png) | ![手机保留天数](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/phone-prefs.png) | ![冲突选择](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/conflict.png) |

- 手机默认保留近 14 天、未来提醒、生日与纪念日及封面。**以后几天的普通日程和待办，设好提醒才会提前同步。**缩短保留期只影响手机缓存。断网能继续记，待传和冲突项会保留。
- 两端打开、同网可达时自动同步，也能点「立即同步」。**手机用流量、电脑在家**时，可按[异地同步图解](docs/mobile.md#异地同步)用 Tailscale 连接。Safari 的提醒依赖页面打开，Scriptable 可以调度本地通知。
- [在 Scriptable 的日程清单](docs/mobile.md#清单和完整日历)可离线记跨夜日程、待办、日志和糟心事，点待办可标记完成。修改时间、看完整视图可点「打开完整日历」。本地通知按时间先后安排最近 48 条，通知里隐藏事项标题。
- 手机脚本和电脑版本分别更新。先升级电脑，再在 TimeGod 清单里点 **一键更新**。具体步骤见[手机安装、配对与更新图解](docs/mobile.md)。

### 两个小号，一个猫神，一个倒计时

两块 Scriptable 组件都选 **TimeGod**，分别在 **Parameter** 填 `cat` 和 `days`。日历清单、今日概览、接下来、月历、待办也可选。Windows 端按需勾选，电脑设计好只想发给手机，点 **发到 iPhone** 即可。

| 绑定已有生日，跟随记录封面 | 同一张封面用于横版 |
| --- | --- |
| ![小号生日组件](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/widget-record.png) | ![中号横版倒计时](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/widget-medium.png) |

手机上也可以从「生日与纪念日」换封面，随记录同步到电脑和关联组件。可以调整背景、照片遮罩、主题色、字重、文字颜色和日期显示。日程清单可筛选日程或待办、显示农历、限制条数，中号和大号还可切换 24 小时制。自选照片请先考虑谁能看见屏幕。

<details>
<summary><strong>展开查看猫神、背景预设、清单与桌面多选</strong></summary>

![小号猫神](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/widget-cat.png)
![五种纪念日封面](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/widget-design.png)
![日历清单](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/widget-calendar.png)
![同时选择多个同尺寸组件](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/widget-slots.png)

</details>

## 调成自己习惯的样子

六套配色可以直接用，也能自己调主题色、背景深浅、猫神底图浓度和字号。浅色、深色或跟随系统都可以。Windows 的任务栏、托盘和[符合条件的桌面快捷方式图标](使用说明.md#外观与快捷键)可以跟随今日 SAN 切换猫神。iPhone 主屏幕快捷方式使用固定图标，想看随分数变化的猫神，可以放一块 `cat` 小组件。

![主题、对比色、背景、字号与实时预览](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/appearance.png)

**常用快捷键**　按 **N** 新建、**Q** 说一句、**Ctrl + K** 搜索，按住 **Ctrl** 滚动滚轮缩放时间轴，按住 **Shift** 滚动滚轮平移日期。左右方向键切换日历、日志或总结的日期。

## 数据与连接由你控制

| 位置 | 作用和边界 |
| --- | --- |
| [编辑冲突对照图](使用说明.md#同一条记录有修改) | 电脑可撤销上次修改。编辑时另一端也改了同一条，会并排显示已保存和提交后的内容。若对方已删除，还能把手里这份另存为新记录 |
| 本机 | SQLite 主库保存在 `data/time.sqlite`。数据库和 JSON 备份包含原文，请单独保管。分享软件请发原始发布包 |
| 手机 | 启用后监听选定的私网地址。配对码限时、单次使用。只在可信网络开启，勿公开二维码或映射公网端口 |
| [多台电脑](docs/install.md#恢复多台电脑同步) | 可选 HTTPS WebDAV，使用独立口令加密。不同记录可自动合并，冲突时暂停自动同步，先备份再选整份版本 |
| 助手 | 可选本地 MCP、回环 HTTP API 和自选模型。普通事件、日志、心情和待办按授权访问，可撤销。模型整理会发送当次确认的内容 |
| 更新 | 程序更新校验签名。节假日安排独立从中国政府网核对，离线时沿用已核对结果 |

[完整使用说明](使用说明.md) · [连接助手和 HTTP API](API.md) · [依赖与许可](组件说明.md)

## 安装与升级

[下载 Windows 完整包](https://github.com/BioPeach/TimeGod/releases/download/v1.3.6/TimeGod-1.3.6-win-x64.zip) · [Windows 详细图解](docs/install.md) · [手机完整教程](docs/mobile.md)

<details>
<summary><strong>第一次在 Windows 上安装</strong>　下载、解压和第一条记录</summary>

1. 下载 **TimeGod-1.3.6-win-x64.zip**，右击选 **全部解压缩**，放到打算长期保留的新文件夹。完整包自带运行时。
2. 双击 **掌控时间的神.exe**，保留旁边的文件和子目录。要放到桌面可以创建快捷方式。
3. 按 **N** 新建一条测试记录。关掉窗口后，托盘猫神仍负责提醒和连接。双击猫神重新打开，检查刚保存的记录。

<p align="center"><img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/archive.png" width="42%" alt="下载包和解压后的文件夹">　<img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/unpack.png" width="27%" alt="解压目录中的主程序"></p>

[安装图解和常见问题](docs/install.md)

</details>

<details>
<summary><strong>已有旧版</strong>　备份、迁移与自动更新</summary>

**从 1.2.4 升级要用完整 ZIP。** 先备份，再从托盘完全退出。把新版解压到新目录，启动前按[同机迁移图解](docs/install.md#同一台电脑升级)复制数据。保留原目录，等记录、配置和提醒核对完再处理。换电脑时请走[换机流程](docs/install.md#换电脑或账户)。

![本机数据与备份入口](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/backup.png)

「设置与连接 → 数据与更新」可设置自动更新。默认只检查本机文件夹，按需填入 GitHub 发布地址。手机脚本单独更新，电脑升级后先同步到待同步为 0，再点 TimeGod 清单中的 **一键更新**。

[查看更新设置](docs/install.md#选择更新方式) · [更新手机脚本](docs/mobile.md)

</details>

<details>
<summary><strong>让 Dot 帮忙记事</strong>　连接电脑、授权与只读测试</summary>

1. 在装有 TimeGod 的电脑上打开 ChatGPT，从 Dot 的个人资料里找到「Computers」，核对电脑后允许访问。
2. 在 TimeGod 打开「设置与连接 → AI 助手 → 本机助手与 MCP」。点「连接本机助手」并确认，重启客户端。也可按[手册](使用说明.md#dot)手动配置。
3. 让 Dot 在这台电脑上新开本机 Codex 任务，先说「只调用 time_read，传 statusOnly=true，告诉我是否连通，别读日志或写入」。看到 `connected=true` 再试上面的例子。

![本机助手的连接与手动配置入口](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@2c31d30fe7c14305c259bb0cd7f936e6b2253c2d/docs/dot-connect.png)

</details>

<details>
<summary><strong>连接 iPhone</strong>　Safari、Scriptable 与小组件</summary>

1. 在电脑 **设置与连接 → 手机与同步** 选择电脑的私网地址。只看网页可用 **Safari 安装**。想要离线清单、定时通知和桌面小组件，可安装 Scriptable。
2. 把完整包中的 `iPhone/TimeGod.js` 保存到 Scriptable，保留 **TimeGod** 这个名字。在电脑点 **iPhone 配对**，用相机扫描自己电脑的新码，打开原卡片。
3. 手机点 **立即同步**，新增一条测试待办，到电脑确认。将两块小号组件都选为 TimeGod，在 **Parameter** 分别填 `cat` 和 `days`。

<img src="https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/iphone-pair.png" width="420" alt="桌面端 iPhone 配对入口，码已遮挡">

[逐步安装、通知、图标和小组件设置](docs/mobile.md)

</details>

<details>
<summary><strong>不在同一局域网</strong>　手机用流量，电脑在家</summary>

1. 已配对时先在旧入口同步，确认待同步为 0。在 [Windows](https://tailscale.com/docs/install/windows) 和 [iPhone](https://tailscale.com/docs/install/ios) 上安装 Tailscale，加入同一私网。
2. 重新进入电脑的 **设置与连接 → 手机与同步**。选这台电脑在 Tailscale 里的 IPv4，通常以 `100.` 开头。用这个地址生成新码，按原入口配对。
3. 电脑保持唤醒并运行 TimeGod。关掉手机 Wi-Fi，通过蜂窝数据新增待办，再到电脑修改标题，检查手机是否收到。电脑暂时离线时先在原入口记录，恢复连接后再同步。

![已配对后的连接状态，测试地址已遮挡](https://gcore.jsdelivr.net/gh/BioPeach/TimeGod@v1.3.6/docs/paired-network.png)

[看异地同步图解、回切局域网与故障排查](docs/mobile.md#异地同步)

</details>

<details>
<summary><strong>开发者</strong>　从源码运行、测试和打包</summary>

Windows x64 开发环境需要 .NET Framework 4.8、官方 Node.js 24 x64 和 Python 3.10 或更新版本。把 Node.js 可执行文件放在 `runtime/node.exe`。发行源码包含配套的已签名手机脚本。以下命令在仓库根目录的 PowerShell 运行。

~~~powershell
.\Build\build.ps1
foreach ($suite in 'core','features','pocket','independent','assistant-read','iphone','network') {
    .\runtime\node.exe --no-warnings "tests/$suite.mjs"
    if ($LASTEXITCODE) { throw "Test failed: $suite" }
}
python -X utf8 Build\package.py
~~~

直接启动根目录的 `掌控时间的神.exe` 即可。修改手机端源码后需用 esbuild 重新打包。独立发行请在自己的项目副本生成、保存一对独立签名密钥，并使用自己的更新地址。`release.pub` 是验签公钥，发行私钥不随源码提供。

</details>

欢迎用虚构记录和清晰的复现步骤提交 Issue。请先遮住地址、凭据、真实日程和照片。

应用代码按 [GNU AGPL v3.0 only](LICENSE) 发布。早期代码和第三方组件的声明保留在 [licenses](licenses)。
