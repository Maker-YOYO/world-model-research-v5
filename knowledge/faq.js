window.V5_FAQ = [
  {
    group: '基础与选型',
    question: '什么是世界模型？',
    welcome: 1,
    aliases: ['什么叫世界模型', '世界模型是什么', '世界模型到底是什么', '怎么理解世界模型', '用大白话解释世界模型', '用大白话说说世界模型'],
    answer: '可以把世界模型想成一个能推演后续变化的沙盘。它根据当前环境和行动，预测接下来可能发生什么。比如你往前走一步，模型会估计下一刻看到的画面或场景状态。[1]',
    sources: ['world-model-introduction-prediction']
  },
  {
    group: '基础与选型',
    question: '世界模型和视频生成有什么区别？',
    aliases: ['世界模型和视频有什么不同', '世界模型与视频生成有什么区别', '交互式世界模型和文生视频的区别', '世界模型和文生视频有什么区别'],
    answer: '常见的文生视频根据提示产出可播放的片段。交互式世界模型会在体验中持续接收转向、前进等动作，再更新用户看到的环境。试玩时可以按键转身，检查画面有没有及时响应、场景能不能接上。[1]',
    sources: ['world-model-research-v1-actions']
  },
  {
    group: '基础与选型',
    question: '世界模型有哪些技术路线？',
    aliases: ['世界模型的技术路线有哪几种', '世界模型有哪些实现方式', '世界模型技术路线怎么区分'],
    answer: '站内入门资料梳理了视觉生成与实时交互、表征预测和三维重建等路线。比较产品时，可以先问三个问题：它预测什么、接收什么动作、最后输出画面、抽象状态还是三维场景。[1]',
    sources: ['world-model-introduction-routes']
  },
  {
    group: '基础与选型',
    question: '玩家的哪些动作可以影响下一段画面？',
    aliases: ['哪些玩家动作能作为生成条件', '玩家怎么影响世界模型生成', '世界模型怎么接收玩家操作'],
    answer: '移动、转向和跳跃都可以作为下一段生成的条件。玩家看到反馈后再决定下一步，形成操作与生成的循环。具体支持哪些按键、是否能准确结算碰撞或其他规则，要按产品核对。[1]',
    sources: ['world-model-research-v1-actions']
  },
  {
    group: '基础与选型',
    question: '游戏引擎和世界模型可以怎么分工？',
    aliases: ['世界模型和引擎怎么分工', '游戏引擎管规则世界模型管什么', '游戏引擎怎么跟世界模型配合'],
    answer: '一个方案是让游戏引擎维护规则、物理和碰撞，再把低模或深度等信息交给世界模型生成画面。这样可以让玩法结算继续由引擎掌握，同时探索不同的视觉表现。[1]',
    sources: ['world-model-game-tradeoffs-engine']
  },
  {
    group: '交互与评测',
    question: '世界模型可以做哪些游戏玩法？',
    aliases: ['世界模型有什么游戏玩法', '世界模型有哪些游戏玩法', '世界模型能做哪些玩法', '世界模型有哪些玩法', '世界模型能拿来做什么游戏'],
    answer: '自由漫游让玩家边走边观察不同路线和场景变化。[1] 即兴剧场让玩家和角色对话，尝试不同选择并看到剧情反馈。[2] 团队还提出异步玩法，让前一位玩家的行动成为后来玩家需要处理的场景条件。[3]',
    sources: ['world-model-research-v1-wander', 'world-model-research-v1-theatre', 'world-model-gameplay-v2-asynchronous-conditions']
  },
  {
    group: '交互与评测',
    question: '怎么测一个世界模型体验能不能玩？',
    aliases: ['怎么测试世界模型好不好玩', '怎么测世界模型的可玩性', '怎么玩才能看出世界模型是否好用', '评测交互世界模型要看什么'],
    answer: '先看按键到画面变化有多快。帧率反映播放流畅度，操作反馈需要单独测。[1] 再做一次往返测试，比如向前走一段再沿原路退回，检查起点和沿途的物体是否还在对应位置。[2]',
    sources: ['world-model-game-tradeoffs-latency', 'world-model-benchmarks-space-memory']
  },
  {
    group: '交互与评测',
    question: '帧率和操作延迟有什么区别？',
    aliases: ['帧率高是不是操作响应就快', 'FPS和按键延迟的区别', '应该测帧率还是测操作延迟'],
    answer: '帧率看一秒能显示多少帧，操作延迟看按键后要等多久才能看到变化。射击、赛车对后者更敏感。对话、回合制和投票玩法通常能容忍更长的等待，适合分别测。[1]',
    sources: ['world-model-game-tradeoffs-latency']
  },
  {
    group: '交互与评测',
    question: 'iWorld-Bench 怎么测空间记忆？',
    aliases: ['iWorldBench如何测试空间记忆', '空间记忆的往返测试怎么做', 'iWorldBench空间记忆题'],
    answer: '让镜头向前移动，再沿原路退回。对照回到起点、经过同一个位置时的场景，分别看整体画面是否相似，以及关键物体是否仍在原位置。[1]',
    sources: ['world-model-benchmarks-space-memory']
  },
  {
    group: '交互与评测',
    question: 'Genie 4 长时间运行或多轮编辑时有哪些限制？',
    aliases: ['Genie4的长期一致性有什么限制', 'Genie4多轮编辑会漂移吗', 'Genie4运行久了容易出现什么问题'],
    answer: '团队整理的官方模型卡提醒，长时间运行、多次复杂提示编辑或场景导航时，视觉细节和物体持久性可能漂移。可以分别做回头看、长时探索和连续改写测试，观察问题在哪种操作下出现。[1]',
    sources: ['world-model-benchmarks-genie-limit']
  },
  {
    group: '交互与评测',
    question: '团队建议优先验证哪些互动玩法？',
    aliases: ['世界模型游戏先做什么玩法验证', '哪些玩法对延迟更宽容', '哪些世界模型玩法适合先验证'],
    answer: '团队方案建议优先试多人互动直播和互动影游。它们对即时操作的要求相对宽松，多人观看或参与也有机会分摊生成成本。这是选型建议，可以先验证互动反馈和实际成本。[1]',
    sources: ['world-model-game-tradeoffs-live-priority']
  },
  {
    group: '团队项目',
    question: '《药引》的画面怎样跟着弹幕变？',
    welcome: 5,
    aliases: ['药引怎么让弹幕影响画面', '药引的弹幕怎么改变画面', '药引弹幕怎么影响画面', '药引的弹幕机制是什么'],
    answer: '原型把弹幕关键词分到丹房和病房两组。两组倾向决定病房渗透度，画面随数值在预制图之间混合。[1] 策划还提出接入模型后的局部改写，比如只改墙面或人物服饰。[2]',
    explanation: '可以理解为弹幕在给画面选方向。原型把弹幕分到丹房和病房两边，哪一边更占优势，就让画面往那组预制画面偏一点。[1] 接入模型后的设想更细，弹幕词可以只改墙面或服饰。[2]',
    sources: ['xin-su-medicine-demo-dan-room', 'xin-su-medicine-demo-local-change']
  },
  {
    group: '团队项目',
    question: '《药引》接入模型后的局部改写是什么意思？',
    aliases: ['药引局部改写怎么做', '药引接入世界模型后有什么构想', '药引要怎么改单个物体'],
    answer: '设计希望每种弹幕对应画面里的一个具体改动，比如看到「白大褂」时，只变化人物衣袍。现有 M1 是按渗透度混合预制图，针对单个物体的修改列在接入模型后的方案里。[1][2]',
    sources: ['xin-su-medicine-demo-dan-room', 'xin-su-medicine-demo-local-change']
  },
  {
    group: '团队项目',
    question: '《心素》的主线和副本怎样分工？',
    aliases: ['心素为什么让代码驱动主线', '心素哪些环节交给世界模型', '心素主线与副本的职责'],
    answer: '主线剧情和规则判定由代码驱动。世界模型主要用于相对独立的副本，承担局部场景变化和画面表现。这样能把生成变化限制在可控范围内，同时保留既定剧情。[1]',
    sources: ['xin-su-medicine-demo-division']
  },
  {
    group: '团队项目',
    question: '《白塔回廊》的核心玩法是什么？',
    aliases: ['白塔回廊怎么玩', '概括白塔回廊的玩法', '白塔回廊的探索目标'],
    answer: '这是一个夜间走廊探索副本。玩家在回廊里观察门牌、人物和环境有没有异常，再按关卡规则作出选择。道诡世界渗入现实的变化会出现在这些细节里。[1]',
    sources: ['xin-su-white-tower-demo-hallway']
  },
  {
    group: '团队项目',
    question: '《白塔回廊》怎么用平面图做出纵深？',
    aliases: ['白塔回廊的2D视差怎么做', '白塔回廊怎么用深度图', '白塔回廊的平面空间感怎么做'],
    answer: '给各机位配一张深度图。鼠标转动时，近处的门和长椅相对移动得多，远处的出口变化较小。平面插画就能借这种深度视差表现前后层次。[1]',
    sources: ['xin-su-white-tower-demo-parallax']
  },
  {
    group: '团队项目',
    question: '《白塔回廊》的异常怎样设计和判定？',
    aliases: ['白塔回廊有多少种异常', '白塔回廊的16种异常怎么分', '回廊视觉异常与代码异常的分工'],
    answer: '方案列了 16 种异常，其中 13 种是视觉异常。视觉变化可以安排成一眼可见、要环视或要靠近才发现。空间、规则与判定由代码负责。[1]',
    sources: ['xin-su-white-tower-demo-anomalies']
  },
  {
    group: '团队项目',
    question: '《坐忘道的三句话》v3 和 v4 的造谎次数有什么差别？',
    aliases: ['坐忘道v3和v4可以造谎几次', 'v3和v4造谎次数对比', '坐忘道第三版第四版造谎几次'],
    answer: 'v3 单元方案列了三次造谎机会。[1] v4 的行动章节列了两次，并另有角色能力。实际结算时需要看所用版本和对应角色条款。[2]',
    sources: ['xin-su-trpg-v3-lies-v3', 'xin-su-trpg-v4-actions-v4']
  },
  {
    group: '团队项目',
    question: '《坐忘道的三句话》v4 的分视界怎么玩？',
    aliases: ['坐忘道v4分视界是什么意思', '坐忘道v4多人跑团怎么对口供', '坐忘道v4的分视界和接龙造谎'],
    answer: '多人方案让队员因角色状态不同而看到不同画面，需要互相对口供来推理。队员也能接龙造谎，用一串彼此延续的描述构成新的空间。[1]',
    sources: ['xin-su-trpg-v4-split-view']
  },
  {
    group: '团队项目',
    question: '《坐忘道的三句话》v4 的直播观众能做什么？',
    aliases: ['坐忘道v4观众怎么参与', '坐忘道v4里的天眼和投票是什么', '跑团v4观众如何影响观察权'],
    answer: 'v4 的直播区域设计允许观众投票与注视盲区。被「天眼」注视的区域在该更内会受保护，观众因此能影响观察权与推理过程。[1]',
    sources: ['xin-su-trpg-v4-audience']
  },
  {
    group: '团队项目',
    question: 'Astra Void 的记忆碎片怎样串起关卡？',
    aliases: ['Astra Void的记忆碎片怎么用', 'Astra Void核心关卡循环', 'Astra Void怎么解锁下一颗星球'],
    answer: '策划让玩家在星球收集碎片，拼出一张图作为记忆场景的首帧。进入场景后寻找下一颗星球的坐标，形成探索、拼图、进入记忆、解锁下一关的循环。[1] 信标和解锁目标仍由游戏设定。[2]',
    sources: ['astra-void-loop', 'astra-void-first-frame']
  },
  {
    group: '团队项目',
    question: '玩法调研里的风暴值和信标有什么作用？',
    aliases: ['风暴值如何影响叙事', '风暴值和信标怎么配合', '调研的张力和风暴机制是怎样的'],
    answer: '这个 Demo 设想用张力和风暴值表示玩法状态，天气变化按预设规则触发。信标作为记忆点，固定部分环境，给持续变化的场景留一个可以回到的参照。[1]',
    sources: ['world-model-gameplay-research-storm']
  },
  {
    group: '团队项目',
    question: '《千禧年梦核探索局》怎样串起小世界？',
    aliases: ['千禧年梦核探索局怎么玩', '老论坛梦核玩法是什么', '梦核探索局的旧论坛和碎片'],
    answer: '方案用旧论坛串起不同的小世界。玩家读帖子、找记忆碎片，再尝试改写场景。体验的另一端还设想了玩家发帖、创作小世界和 NPC 的入口。[1]',
    sources: ['world-model-gameplay-peggy-forum']
  },
  {
    group: '产品与实测',
    question: '有哪些 Genie 4 的实测？',
    aliases: ['站内有哪些Genie 4实测', 'Genie4有哪些实测', 'Genie4的实测有哪些', 'Genie4实测', 'Genie4有实测吗'],
    asOf: '2026-12-04',
    answer: 'Syntax 的 CJ 在直播试驾中觉得驾驶响应偏慢，也观察到了画面生成痕迹。[1] Kudo 用商品参考图搭了摄影棚，测试移动机位和道具动作。[2] Thijs Rutgers 在游览时用文字让一辆车驶入场景。[3] seeksky 录下了哥特卧室转身后床和彩窗消失的情况。[4] 言川还记录了在 Colab 调用 Genie 4 生成素材并剪辑的流程。[5]',
    sources: ['review-genie4-syntax-live-20261130', 'review-genie4-kudo-studio', 'review-genie4-thijs-worlds', 'review-seeksky-room-genie-atlas-hunyuan-20261126', 'review-yanchuan-genie4-colab-workflow-20261129']
  },
  {
    group: '产品与实测',
    question: 'Genie 4 相比 Genie 3 的改进有哪些依据？',
    aliases: ['Genie3和Genie4有什么区别', 'Genie4和3相比有什么提升', 'Genie3与Genie4的模型卡差异'],
    asOf: '2026-12-04',
    answer: 'Google 的模型卡称 Genie 4 相比 Genie 3 改善了照片真实感、运动和实时操控，并引入原生音频和互动对话。[1] Genie 3 的模型发布说明和 Genie 4 的开发者公告均列出 720p、24 帧/秒。[2][3]',
    sources: ['review-genie4-model-card-official-20261118', 'review-genie3-official-specs-20250805', 'review-genie4-api-release']
  },
  {
    group: '产品与实测',
    question: 'Genie 4 的网页体验和开发者入口有什么区别？',
    aliases: ['Genie4有哪两个使用入口', 'Project Genie和Genie4 API怎么区分', 'Genie4网页版和API怎么用'],
    asOf: '2026-12-04',
    answer: 'Project Genie 公告称，该次 Genie 4 网页开放面向符合条件的 Google AI Ultra 用户。[1] Gemini API 的开发者公告列出文字、参考图或二者同时输入，生成带同步原生音频的世界。[2]',
    sources: ['review-project-genie-sessions-official-20261118', 'review-genie4-api-release']
  },
  {
    group: '产品与实测',
    question: 'Project Genie 公告里的单次 3 分钟是哪一代？',
    aliases: ['Project Genie里哪代支持3分钟', 'Genie 3 网页公告的单次时长', 'Genie 3 最长是几分钟'],
    asOf: '2026-12-04',
    answer: '这次 Project Genie 公告把单次探索最多 3 分钟写在 Genie 3 的更新说明里，原来是 60 秒。[1]',
    sources: ['review-project-genie-sessions-official-20261118']
  },
  {
    group: '产品与实测',
    question: 'Genie 3 和 Genie 4 公布的分辨率、帧率是多少？',
    welcome: 4,
    aliases: ['Genie3和4的分辨率和帧率', 'Genie3和Genie4都是720p和24帧吗', '两代Genie的官方帧率'],
    asOf: '2026-12-04',
    answer: 'Genie 3 的模型发布说明列出 720p、24 帧/秒。[1] Genie 4 的 Gemini API 公告也列出 720p、24 帧/秒，并带同步原生音频。[2]',
    sources: ['review-genie3-official-specs-20250805', 'review-genie4-api-release']
  },
  {
    group: '产品与实测',
    question: '在 Genie 4 里转身再回头，原来的物体还在吗？',
    aliases: ['Genie4回头后床和彩窗还在吗', 'Genie4的哥特卧室测试结果', 'seeksky测的Genie4回头记忆'],
    asOf: '2026-12-03',
    answer: 'seeksky 的一段哥特卧室录屏中，雨声保留了，但转身到约 1 分 12 秒时，原来的床和彩窗已消失。这是一个作者案例，可作为验证回头一致性的参考。[1]',
    sources: ['review-seeksky-room-genie-atlas-hunyuan-20261126']
  },
  {
    group: '产品与实测',
    question: 'Hy-Nomas 的实时世界怎样接入应用？',
    aliases: ['HyNomas实时交互怎么接入', '腾讯云TokenHub怎样创建HyNomas会话', 'HyNomas实时世界接入有什么流程'],
    asOf: '2026-12-03',
    answer: '腾讯云指南给出的基本交互是先创建世界，通过 WebSocket 长连接接收画面，再在运行中发送文字指令或镜头轨迹。[1]',
    sources: ['news-hy-nomas-tokenhub-session-guide-20261125']
  },
  {
    group: '产品与实测',
    question: 'Hy-Nomas 多轮生成怎样使用参考图？',
    aliases: ['HyNomas续写怎么保留参考图', 'HyNomas参考图首轮与续写的区别', 'HyNomas的31组多轮示例是什么'],
    asOf: '2026-12-03',
    answer: '收录的项目更新里，首轮请求附参考图、视角和指令。续写保留参考图，并结合历史采样帧。更新随附 31 组多轮示例、图片素材和校验工具。[1]',
    sources: ['news-hy-nomas-i2v-prompt-profile-20261104']
  },
  {
    group: '产品与实测',
    question: '快乐生蚝长距离漫游的实测表现怎样？',
    aliases: ['快乐生蚝探索模式有什么实测问题', '快乐生蚝长距离探索会穿模吗', 'HappyOyster漫游稳定性实测'],
    asOf: '2026-12-03',
    answer: '站内收录的一篇作者实测用提示词、环境描述和交互物件搭建探索场景。作者观察到长距离移动时有远景闪烁和穿模，记录未给出设备与帧率条件。[1]',
    sources: ['review-konggui-happy-adventure-review-20261126']
  },
  {
    group: '产品与实测',
    question: 'World Labs 的 Atlas 可以做哪些三维工作？',
    aliases: ['Atlas能做三维重建和编辑吗', 'Atlas的Viewfinder和Chisel做什么', 'WorldLabs Atlas有哪些工具'],
    asOf: '2026-12-03',
    answer: 'World Labs 产品页介绍了两种工具。Viewfinder 可重建场景并在其中移动相机，Chisel 用场景布局控制结构。[1]',
    sources: ['news-atlas-public-tools-api-20261113']
  },
  {
    group: '产品与实测',
    question: 'PixVerse Canvas 的 3D 导演台可以控制什么？',
    aliases: ['PixVerse Canvas怎么预排机位', 'PixVerse的3D Director Console做什么', 'PixVerse导演台可以先摆人物吗'],
    asOf: '2026-12-03',
    answer: '官方收录的 3D 导演台支持先摆放演员、调整相机位置和画面构图，再进入生成流程。这个入口适合先排镜头和人物调度。[1]',
    sources: ['news-pixverse-canvas-3d-director-console-20261117']
  },
  {
    group: '团队项目',
    question: '异步玩家的行动怎样影响后来的人？',
    welcome: 3,
    aliases: ['世界模型v2的异步社交怎么玩', '前一个玩家怎么影响后来的玩家', '异步社交和世界模型怎么结合'],
    answer: '在 v2 的设想中，前一位玩家的行为会变成后来玩家面对的游戏条件。模型演绎局部环境的后续变化，服务器规则决定变化哪些生效、能持续多久。[1]',
    sources: ['world-model-gameplay-v2-asynchronous-conditions']
  },
  {
    group: '团队项目',
    question: '幽灵回放怎样延伸成可玩世界工坊？',
    aliases: ['幽灵回放系统和世界模型UGC有什么关系', '可玩世界工坊怎么玩', '黄宇捷说的世界工坊是什么'],
    answer: '幽灵回放用半透明影像重现历史操作轨迹。[1] v2 里的世界工坊构想让玩家制作可以继续延展的世界开端，创作时无需先搭完整地图。[2]',
    sources: ['world-model-gameplay-v2-ghost-replay', 'world-model-gameplay-v2-world-workshop']
  },
  {
    group: '团队项目',
    question: '《听画》怎么玩？',
    welcome: 2,
    aliases: ['听画怎么找缺口', '听画怎样修画', '听画的核心玩法是什么'],
    answer: '方案用原画小图标出待修位置，展签和声音提示缺少的内容。[1] 玩家点选编号，用文字或语音作答。答对后记录修复，声音和画面随之恢复。[2]',
    explanation: '把它想成一场进画找缺口的解谜。小图告诉你该修哪里，展签和声音帮你判断少了什么。[1] 比如点选一个编号后，可以说「这里少了一条船」。答对后，这个编号会标成已修复，画面会补回内容，声音也会恢复。[2]',
    sources: ['listen-and-send-paintings-locate-gap', 'listen-and-send-paintings-repair-feedback']
  },
  {
    group: '团队项目',
    question: '《寄画》的观众投票能改变什么？',
    aliases: ['寄画里的投票会影响原画吗', '寄画观众投票改变哪里', 'EVA窗外的天气怎么改变'],
    answer: '方案允许观众投票改变舷窗画面的天气或时间。原画、星球历史与飞船航行继续按原有规则处理。[1]',
    sources: ['listen-and-send-paintings-window-vote']
  },
  {
    group: '工程与创作',
    question: 'Code to Video 怎么逐帧出片？',
    welcome: 6,
    aliases: ['Code to Video的渲染流程是什么', '代码生成的视频怎么逐帧渲染', 'CtV怎样把代码变成视频'],
    answer: '报告描述的流程是先用代码描述各时刻的画面，再让无头浏览器按帧推进时钟并截图，最后用 FFmpeg 把帧序列和音轨合成视频。[1]',
    sources: ['code-to-video-research-frame-pipeline']
  },
  {
    group: '工程与创作',
    question: 'Code to Video 为什么更可控，也容易出现同质化？',
    aliases: ['Code to Video有什么优点和取舍', '为什么代码动画容易模板化', 'CtV的可控性和同质化怎么理解'],
    answer: '报告把可控性归因于每帧都由代码渲染。创作者使用相似的技能和提示词模板时，成片容易趋同。[1]',
    sources: ['code-to-video-research-control-and-templates']
  },
  {
    group: '玩法案例',
    question: '有哪些能让玩家直接改变地形的玩法？',
    welcome: 7,
    aliases: ['哪些游戏能直接改地图', 'Carto和小贴纸故事怎么玩', '能改地形的玩法案例'],
    answer: 'Carto 让玩家旋转、移动和拼接地图碎片，改变道路连接并进入新区域。[1] 《小贴纸故事》让玩家把桥等对象做成贴纸，再放到另一个位置改变场景和解谜条件。[2]',
    sources: ['gameplay-collection-1204-carto-map', 'gameplay-collection-1204-stickers']
  },
  {
    group: '团队项目',
    question: '《借影庙》怎样让队友协作和互坑？',
    welcome: 8,
    aliases: ['借影庙怎么玩', '借影的影线为什么会回拽', '借影庙怎么和世界模型结合'],
    answer: '策划让一名玩家钉影并用动作驱动器物，器物受力会沿影线反拽玩家。影子脱手后可以让队友捡回。[1] 方案还提出让没有预设影符的物件产生反应，并用队友画面信息的差异制造冲突。[2]',
    sources: ['borrow-shadow-temple-shadow-tether', 'borrow-shadow-temple-free-objects']
  },
  {
    group: '团队项目',
    question: '心素的分视界怎样变成推理玩法？',
    aliases: ['坐忘道多人跑团怎么对口供', '新版坐忘道分视界是什么意思', '队友为什么看到不同画面'],
    answer: '新来稿把每个玩家的画面与自身失真和异禀状态关联。参与者交换口供，借画面差异判断各自线索能否对应。[1]',
    sources: ['xin-su-three-lies-current-split-view']
  },
  {
    group: '团队项目',
    question: '新版《坐忘道的三句话》里弹幕怎样形成天谎？',
    aliases: ['坐忘道众口铄金怎么触发', '坐忘道新版天谎几次', '坐忘道观众弹幕能改什么'],
    answer: '在新来稿的设计里，大量同向弹幕会被合成一句天谎，再交给世界模型呈现改写。这项机制仅可一次。[1]',
    sources: ['xin-su-three-lies-current-crowd-lie']
  },
  {
    group: '内部测评',
    question: 'Odyssey-3 实测里哪些操作成功了？',
    welcome: 9,
    aliases: ['Odyssey-3实测怎么样', 'Odyssey-3转身会怎样', 'Odyssey实测有哪些成功和失败'],
    answer: '团队实测的河边码头场景里，水面与篝火表现较自然，移动和转头时码头反复出现，也遇到键位无响应。[1] 恐怖场景里门可以打开、灯闪过一次，拉长影子的指令未实现。[2]',
    sources: ['odyssey-3-team-test-dock', 'odyssey-3-team-test-horror']
  }
];
