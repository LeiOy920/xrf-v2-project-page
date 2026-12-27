# XRF V2 完整介绍视频 · 设计文档与逐镜分镜（Storyboard）

> 2026-12-26 · Phase 3 v2 五张静态样稿与强调色 **C1 牛津学术深蓝（`#1E4E8C`）** 已获用户全部确认通过，现正全面构建完整 78 秒（2,340 帧）F4 + C1 Editorial 动效引擎与预演片。
> 依据：正式论文 `3749521.pdf`（ACM IMWUT 2025）、[情况总把控.md](情况总把控.md)、[内容与设计.md](内容与设计.md)。  
> 说明：本文档同时作为「完整书面设计（Written Design）」与「生产级逐镜分镜（Storyboard）」，供后续规划、3D 建模、2D 动效与合成直接执行。

---

## 1. 目标与边界（Intent, Goals & Anti-Goals）

### 核心意图（The Why）
为 XRF V2 英文项目页首屏（及课程答辩展示）制作一支 **78 秒独立完整、100% 全英文、静音完全可读的论文介绍视频**。在**零旁白、零底部字幕条**的前提下，纯靠连贯的 3D 微缩空间运镜、动态矢量信息图与克制的英文屏显关键词讲清论文主线，并辅以极轻的无版权氛围配乐与细微音效（外放加分、静音零损）：
> **不装侵犯隐私的摄像头，仅用室内日常 Wi-Fi 信号 + 6 处消费级穿戴 IMU，经由 XRFMamba 从未裁剪连续信号中精准切分动作时间段（TAL），再交给多个 LLM 代理完成自然语言问答与生活总结（Action Summarization）。**

### 目标（Goals）
1. **100% 全英文画面（硬性约束）**：全片 2340 帧与独立封面海报（Poster）内**绝不出现任何中文字符**，全部标题、标签、波形注释、架构模块、气泡问答与片尾文字均为简洁准确的英文。
2. **连续场景**　开场 → 三间微缩剖面房 → 书房 1 Tx、3 Rx 与六处 IMU → 展开 XRFMamba 全景，折叠停靠至波形右侧 → 四段连续动作与 TAD 输出 → 左侧保留书房和信号，右侧按附录 E.2 第 23 题轮流示意作答 → 白板落笔 `XRF V2`，拉镜退场。
3. **统一微缩建筑画风（全新重建）**：不复用旧版 `XRF-Solo.blend`（留档不动），从头在 Blender 4.5.18 LTS 中构建。三间微缩剖面房统一采用论文图 2（`materials/figures/fig-02.png`）的**哑光微缩建筑模型（Architectural Miniature Diorama）**画风；主角采用**柔和微缩建筑人偶 / 素模手办风（Smooth Minimalist Figurine）**——接近正常人体或略显精巧的比例、光滑哑光表面、简约干净的五官与手部，与微缩房及 3 只 LLM Logo 小摆件视觉完全统一，且 6 处穿戴设备配饰清晰醒目。
4. **首屏整体替换与定制封面海报**：成片直接替换 [site/index.html](../site/index.html) 现有的 Hero `.demo` 左右分栏，升级为居中宽幅 16:9 完整介绍视频播放器；另配一张**专门设计的全英文复合型 Hero 封面海报（`hero-poster.png`）**，一眼传达“书房微缩场景 + 无线/穿戴传感 + XRFMamba → 3-LLM 问答”全貌，同时兼作 `prefers-reduced-motion` 静态回退。
5. **绝对学术严谨**：
   - 所有数据集规模、房间尺寸、动作名（表 2）、模型指标（表 4/6、图 15）均精确追溯至正式论文。
   - 第 6 幕逐字引用附录 E.2 第 23 题。该题未给出配套的书房回答，三个模型的发言都标为示意。`0.802 mRMC` 对应表 6 的数据集人评均值，独立标出 `Pred vs. GT · Table 6`。
   - 第 4–5 幕书房同步波形与区间严格标注为教学示意（`Illustrative synchronized streams`）及符号区间（`t₀–t₄`），不伪造书房实测时间戳。

### 非目标与反目标（Non-Goals & Anti-Goals）
- **绝不出现**中文文字、英文配音（VO）或底部字幕条。
- **不做**深蓝/纯黑霓虹发光风的“AI 模板感”，**不放**左上角 `01 / 07`、`Step 2` 或伪进度条等幻灯片装饰。
- **不做**局部裁切看不清全局的架构图缩放（第 4 幕 XRFMamba 必须全景完整可见）。
- **不混入** XRFv2 Plus 数据，**不改动**已归档的旧工程 `XRF-Solo.blend` 或原始论文素材。
- 前两间房（餐厅、卧室）**不做**复杂人物骨骼动画，集中 3D 动作精修资源在书房主角。

---

## 2. 制作路线与权衡（Approaches）

| 方案 | 实现方式 | 核心取舍 | 结论 |
| --- | --- | --- | --- |
| **方案 A（已选定）** | **Blender 3D 分段渲染 + 帧驱动 HTML/SVG/GSAP 统一时间轴合成（输出 1920×1080 30fps MP4）** | 3D 质感、微缩模型光影与自然人物骨骼由 Blender 保证；架构图、引线、波形、精准英文排版与气泡由矢量 SVG/GSAP 保证，改文字调缓动无需重渲 3D。需维护统一的帧号事件表与 3D 锚点投影 JSON。 | **选定** |
| 方案 B | 纯 Blender 一体化出片（3D + 内置 2D 平面/合成器） | 单工具链，但复杂矢量架构折叠动效、精准英文排版与气泡迭代极其笨重。 | 放弃 |
| 方案 C | 纯 Web 动效（Three.js + SVG/GSAP，不用 Blender） | 全代码自动化，但此前 Three.js 人物试稿（`modeling/renders/Three-walk.png`） 已证明纯代码搭建三间精细微缩房与自然骨骼动画难以达到理想视觉质感。 | 放弃 |

### 工程实现约定（已由设计明确，留给执行层细化）
- **3D 渲染管线**：Blender 4.5.18 LTS（本地安装），使用 Eevee Next 或快速降噪 Cycles 渲染纯白柔棚/透明通道（PNG 序列或无损视频片段），脚本同步导出关键 3D 点（Tx/Rx、6 处 IMU 骨骼附着点、白板四角）在每帧的归一化屏幕坐标 `anchors.json`。源文件统一放在 `modeling/source/explainer/`，导出/预演放 `modeling/renders/explainer/`。
- **2D 矢量与合成管线**：独立帧驱动 HTML + SVG + GSAP（`tl.pause(); tl.time(frame / 30)`，零 `requestAnimationFrame` / `Date.now()` / `Math.random()` 抖动），使用本机已验证的 Playwright + 无头 Edge 按帧截取 1920×1080 PNG（叠加 Blender 渲染底图或作为分层），再与音轨一并编码为 H.264 `yuv420p` + AAC 30fps 1920×1080 MP4（并抽样每幕静帧拼 contact sheet 逐帧核验）。若本机缺 FFmpeg，先核验或调用 Blender VSE 编码输出 MP4。
- **音频设计（无旁白，可选外放氛围音轨）**：
  - 全片静音即可 100% 理解；同时在成片 MP4 中混入一条**轻柔、极简、无版权/程序合成的氛围配乐（Ambient BGM，约 −18 至 −22 LUFS，柔和铺底不喧宾夺主）**，并叠加极克制的点睛音效（轻柔波纹转场、模块折叠轻响、三只小摆件冒气泡的轻脆提示音、白板书写轻笔触声）。
  - 为便于声画合一，78.0s 时间轴按 2.0s / 6.0s 柔和乐句节拍对齐关键幕次切点（Act 1=8s、Act 2=10s、Act 3=12s、Act 4=10s、Act 5=14s、Act 6=16s、Act 7=8s，全为偶数秒）。

---

## 3. 统一视觉与动效规范（Style-System Spec Sheet）

```text
FORMAT    : 1920×1080 (16:9) · 30 fps · 78.0 s (2340 frames) · 100% English-Only · No VO / No Subtitles
AUDIO     : Gentle royalty-free ambient BGM + subtle UI/bubble/marker SFX (AAC stereo, muted-safe)
GROUND    : Pure White #FFFFFF studio cyclorama (无缝衔接项目页纯白背景)
INK       : Primary #22252A · Secondary #626A72 · Hairlines #DCE2E8 / #CBD4DC · Surface #F4F7FB
DIORAMA   : Fig. 2-inspired Modern High-Key Academic Architectural Diorama (纯正中性冷白棚光、多材质层次：哑光白墙/拉丝阳极氧化金属/微反光釉面白板/透明玻璃镜片/半透明 Fresnel 光学 Wi-Fi 波场)
            - Cutaway Wall Top #D8DFE8 · Interior Wall #F7F9FC · Pale Scandinavian Ash #DFD0BC / #CEB99E
            - Dining Floor #E7DEC9 (浅北欧橡木米) · Bedroom Floor #CBD9E5 (清透雾蓝) · Study Floor #EAEEF2 (洁净浅石白网格，呼应图 1)
CHARACTER : Smooth Minimalist Architectural Figurine (收利落肩线、自然现代比例、清爽冰川薄荷绿针织 #6EB7A5 + 深炭灰长裤 #334155 + 侧插斜袋金属琥珀金手机 + 蓝灰蓝宝石面双腕手表 + 白/珊瑚红耳机与真实透明镜片眼镜)
EDITORIAL : International Editorial / ACM Monograph Grammar（禁止圆角矩形卡片堆砌、禁止胶囊标签、禁止 AI 霓虹/渐变/无意义装饰；以开放留白、非对称构图、统一基线网格、大张力字号对比与克制细分割线建立视觉秩序）
PALETTE   : 极简克制单主色+单强调色：纯白画布 #FFFFFF · 主墨炭黑 #22252A · 中性灰 #626A72 / #DCE2E8 · 轻底色 #F4F7FB · **单强调色 C1 牛津学术深蓝 `#1E4E8C`**（Phase 5 同步统一至 `site/css/page.css` `--accent`；仅在 6 处穿戴语义点位与 XRFMamba 图 7 原色模块上保留必要的信息语义色）
TYPE (F4) : 锁定 F4 双字体体系（严格对齐 ACM 论文与原图气质），100% English，并按网页 1100 px（0.57×）嵌入可读性抬高字号底线：
            - Display / Quote Serif: Palatino Linotype（主标 56–112 px Bold，图 7 图题 44 px；LLM 轮流发言引文 26–30 px）
            - Paper-Native Sans: Arial（问题 26–30 px，标注与图例至少 20 px）
EASING    : Enter power3.out / cubic-bezier(.22,1,.36,1) · Morph power2.inOut · Exit power2.in
SAFE AREA : 保持全部文字与核心 UI 在 90% 居中安全区内（上下左右各留 ≥ 54–96 px 边距）
CHROME    : 禁用步骤编号角标、禁用胶囊标签、禁用重复圆角卡片网格、禁用底部字幕条、禁用任何中文字符
```

---

## 4. 总时间轴总览（Master Timeline · 78.0s / 2340f）

| 幕次 | 时间码 | 帧区间（30fps） | 时长 | 核心叙事任务 | 3D 镜头 / 2D 动效重心 |
| --- | --- | --- | ---: | --- | --- |
| **Act 1** | `0:00 – 0:08` | `0 – 240` | 8.0s | 痛点钩子 + 论文主标亮相 | 纯 2D 矢量动效 → 展开 3D 地面网格 |
| **Act 2** | `0:08 – 0:18` | `240 – 540` | 10.0s | 三间微缩剖面房与数据全景 | 3D 等轴测横移（餐厅→卧室→书房）→ 推入书房 |
| **Act 3** | `0:18 – 0:30` | `540 – 900` | 12.0s | 书房 1 Tx + 3 Rx 与 6 处穿戴 IMU | 3D 室内环绕运镜 → 锁定人物拉远 + SVG 引线标注 |
| **Act 4** | `0:30 – 0:40` | `900 – 1200` | 10.0s | XRFMamba 全景动态架构 → 折叠停靠波形右侧 | 标完 6 处 IMU 后先亮相精致矢量 XRFMamba，3D 折叠成紧凑处理模块落到波形右侧 |
| **Act 5** | `0:40 – 0:54` | `1200 – 1620` | 14.0s | 4 段连续日常动作 + 实时波形流入 XRFMamba 吐出 TAD | 书房占上 62% 演完 4 动作，下方波形向右实时送入右侧 XRFMamba 模块并同步吐出 TAD 动作区间 + `78.74 mAP@avg` |
| **Act 6** | `0:54 – 1:10` | `1620 – 2100` | 16.0s | 仿图 1 非对称书房 QA（左：房+人+波形常驻｜右：问答+摆件+应用） | 左侧 ~58% 保持书房写白板与下方波形/TAD，右侧 ~42% 自上而下展开附录 E.2 #23 问题 → 三模型轮流大字气泡 → 3D 摆件 → 进一步应用场景 + `0.802 mRMC` |
| **Act 7** | `1:10 – 1:18` | `2100 – 2340` | 8.0s | 白板落笔 `XRF V2` 与拉镜片尾卡 | 右栏与波形淡出、书房回全屏 → 落笔亮出 `XRF V2` → 拉镜融白定格片尾 |

---

## 5. 逐镜分镜表（Shot-by-Shot Storyboard）

### ACT 1 · 开场钩子与论文点题（`0:00 – 0:08`｜frames `0–240`）

#### Shot 1A · 隐私痛点与无感传感钩子（`0:00 – 0:03.5`｜`0–105f`）
- **画面**：纯白画布中央绘出极简 2D 等轴测房间轮廓，内部浮现一枚深灰摄像头图标，随即一道柔和斜线将其划去并淡出；同一房间中心瞬间向外漾开三圈清冷蓝青色 Wi-Fi 波纹，周围浮现四枚简洁消费级设备图标（手表、手机、耳机、智能眼镜）轻弹亮起。
- **屏显文字**（居中偏下，44px Bold，两拍清晰切换）：
  - `0:00.2 – 0:01.7`：`Indoor Action Understanding`
  - `0:01.8 – 0:03.4`：`No Cameras · Just Wi-Fi & Everyday IMUs`
- **动效与转场**：波纹平滑压缩收束成一条 2px 水平中灰细线，作为 Shot 1B 的视觉基准线（Match-cut，无硬切）。

#### Shot 1B · 论文主标亮相（`0:03.5 – 0:08.0`｜`105–240f`）
- **画面**：水平细线向两侧展开，文字从细线上下顺滑遮罩揭开（Clip-path reveal），留足 3 秒稳定阅读停顿。
- **屏显文字**：
  - 主标（84px Bold `#313437`）：**`XRF V2`**
  - 副标（26px Medium `#313437`，两行居中）：  
    *A Dataset for Action Summarization with Wi-Fi Signals,*  
    *and IMUs in Phones, Watches, Earbuds, and Glasses*
  - 刊物与机构（20px `#626A72`）：`ACM IMWUT 2025 · Xi’an Jiaotong Univ. · Xidian Univ. · Zhejiang Univ.`
- **转场（`225–245f`）**：文字整体微抬淡出，中央细线向纵深透视倾倒展开为 3D 地板网格，三间微缩剖面房自网格向上柔和浮升。

---

### ACT 2 · 三场景微缩建模与数据集全景（`0:08 – 0:18`｜frames `240–540`）

#### Shot 2A · Dining Room 餐厅微缩房（`0:08 – 0:11`｜`240–330f`）
- **3D 画面与运镜**：高角度 3/4 等轴测微缩剖面视角（贴近图 2 画风），镜头沿左向右缓慢平移聚焦第一间房 **Dining Room**（`3.93 × 4.70 m`，暖姜黄地板、白色橱柜水槽冰箱、水果盘、圆餐桌椅）。地面浮现柔和蓝青色 **`3.1 m × 2.4 m`** 矩形线框，四角立起 4 根 120 cm 收发柱（`Tx` + `Rx1–3`）。
- **屏显文字**（房间下方右侧干净留白处）：
  - 主标签（34px Bold）：`Dining Room`
  - 数据行（22px `#626A72`）：`14 Actions · 305 Sequences`
  - 主题词（20px）：`Eating · Hydration · Medication`

#### Shot 2B · Bedroom 卧室微缩房（`0:11 – 0:14`｜`330–420f`）
- **3D 画面与运镜**：镜头无缝向右平推至中间的 **Bedroom**（`3.58 × 5.35 m`，灰岩蓝地板、木衣柜、白床品双人床、床头柜、右侧书桌、后墙双窗帘与盆栽）。同样亮起统一的 `3.1 m × 2.4 m` 四角 `Tx / Rx1–3` 无线感知框。
- **屏显文字**：
  - `Bedroom` / `16 Actions · 228 Sequences` / `Reading · Sleep · Daily Rest`

#### Shot 2C · Study Room 书房微缩房 & 三房汇总推镜（`0:14 – 0:18`｜`420–540f`）
- **3D 画面与运镜**：
  - `420–485f`：镜头右推至第三间房 **Study Room**（`4.00 × 5.02 m`，柔陶土地板、浅木书桌、显示器、键盘、台灯、椅子、右侧黑框移动白板、后墙窗户），同样亮起 `3.1 m × 2.4 m` 四角 `Tx / Rx1–3`。
    - 屏显：`Study Room` / `15 Actions · 320 Sequences` / `Work · Study · Continuous Flow`
  - `485–520f`：镜头微拉高 1.2 秒，三间微缩剖面房整齐同框，底部打出整套数据集汇总数字条：  
    **`16 Volunteers · 3 Scenes · 30 Actions · 853 Sequences (16h 16m 8s)`**
  - `520–550f`（无缝转场）：汇总字条淡出，镜头直接向右侧 **Study Room** 俯冲推近并压低机位进入室内；左侧两间房在白雾/景深外自然淡出。

---

### ACT 3 · 书房空间环绕：Wi-Fi 收发端与 6 处穿戴 IMU（`0:18 – 0:30`｜frames `540–900`）

#### Shot 3A · 1 Tx + 3 Rx 空间环绕（`0:18 – 0:24`｜`540–720f`）
- **空间与防遮挡处理（已定工程方案 · Phase 1 v2 升级）**：
  - 书房在 Act 2 及进入书房后的 **Act 3 / 4 / 5 / 6 / 7 全程常驻保留 L 形两面建筑剖面墙**（后墙带现代铝框日光窗 + 左侧白墙带极简几何挂画与置物架），正面与右侧保持开放；镜头在开放的前侧 3/4 半球内完成约 **110°–130° 的丝滑低角度弧线环绕运镜**，既牢牢保住真实书房空间感，又绝不穿墙遮挡。
  - 书房内部家具采用**对齐论文图 1 的无遮挡动线布局**（浅白橡木书桌偏左中，显示器不遮挡人物双腿与侧插裤袋，右侧保留开阔通道直通釉面移动白板；4 根 120 cm 极简纯白+深石墨顶盖科研天线立柱立于 `3.1m × 2.4m` 蓝青标线四角，`Tx` 干净落位左前景距书桌 ≥80 px 不遮挡）。
- **3D 画面与运镜**：镜头从书房开放前侧滑入并沿前侧弧线平稳扫视，依次突出左前 **`Tx`**（单天线，发出三道半透明 Fresnel 发光蓝青波弧与精致虚线路径横穿房间）→ 左后 **`Rx1`** → 右后 **`Rx2`** → 右前 **`Rx3`**（各 3 天线，收到波弧后天线顶环泛起柔和蓝青微光）。
- **2D 叠加与屏显文字**（依据 `anchors.json` 跟随 3D 立柱顶面投影）：
  - 立柱标签：`Tx`、`Rx1`、`Rx2`、`Rx3`（开放文字与细引线）
  - 底部精简规格行（22px）：`Ambient Wi-Fi CSI · 1 Tx + 3 Rx (3.1m × 2.4m · 200 Hz · 5.64 GHz)`

#### Shot 3B · 衔接到人 → 拉远定格 → 6 处穿戴 IMU 引线标注（`0:24 – 0:30`｜`720–900f`）
- **3D 画面与运镜**：环绕镜头在 `720–765f` 自然转正并对准坐在书桌前的微缩人偶主角（Smooth Minimalist Figurine），随即平稳后拉定格在**经典 3/4 书房全景构图**（书桌、主角、白板、4 根 Wi-Fi 立柱完整同框，呼应论文图 1 左侧，双腕与双侧裤袋均清晰无遮挡）。
- **2D 矢量引线标注（`765–900f`）**：按 `anchors.json` 骨骼投影点，分三拍（每拍间隔 0.7s）用利落的细折线与论文图 1 原版编号+色系标出全部 6 处 IMU：
  - 第 1 拍（蓝灰 `#4B6B82`）：**`① ② Watches · R/L Wrists (50 Hz)`**
  - 第 2 拍（暖橙 `#D99B38`）：**`③ ④ Phones · R/L Pockets (50 Hz)`**
  - 第 3 拍（砖红 `#C45B3E`）：**`⑤ Earbuds (25 Hz)`** · **`⑥ Smart Glasses (50 Hz)`**
- **左上标题样稿**　`Six Everyday Wearable IMUs & Ambient Wi-Fi`，两行 56 px 主标题与 27 px 斜体补充。

---

### ACT 4 · XRFMamba 全景动态架构 → 折叠停靠至波形右侧（`0:30 – 0:40`｜frames `900–1200`）

#### Shot 4A · 标完设备点位后先展开精致矢量 XRFMamba 全景架构（`0:30 – 0:38`｜`900–1140f`）
- **叙事衔接**：接续 Act 3B 标完 6 处 IMU 点位后，书房 3D 画面平滑上移并轻柔退淡为清浅背景，上方 62% 区域完整展开**去 AI 味、采用 F4 字体与克制配色的精致矢量动态 XRFMamba 架构**（沿用 Phase 3 精致矢量动态结构并严格对齐论文图 7：`Projection & Weighted Fusion (0.8 IMU + 0.2 Wi-Fi)` → `TSSE Embedding` → `Bidirectional Mamba Backbone (Forward/Backward SSM, Shared Weights, O(L))` → `Pyramidal Head` → `Temporal NMS`，去掉多余外框卡片与胶囊）。

#### Shot 4B · 3D 折叠收缩并停靠至下方波形右侧（`0:38 – 0:40`｜`1140–1200f`）
- **核心变形转场**：整张全景架构平滑 3D 折收成一枚精致紧凑的 **`XRFMamba`** 实时处理模块，落位停靠在**下方信号波形区的右侧**，示意按窗口处理信号的顺序：`[ Wi-Fi CSI + 6× IMUs 实时波形 ──▶ ] [ XRFMamba ] ──▶ [ TAD Output ]`。

---

### ACT 5 · 4 段连续动作 + 实时波形流入右侧 XRFMamba 吐出 TAD 结果（`0:40 – 0:54`｜frames `1200–1620`）

#### Shot 5 · 连续感知与按窗口输出 TAD 的示意（`0:40 – 0:54`｜`1200–1620f`）
- **3D 画面复用（零重渲）**：书房 3D 画面恢复 100% 清晰度稳居上方 62%，无缝重映射播放 Phase 2 的 4 段连续真实书房动作（表 2）：`Operate the keyboard` → `Stand up` → `Walk` → `Write on the blackboard`（起势）。
- **下方流式示意与 TAD 输出**　论文第 5.2 节的推理使用 30 秒窗口、3 秒步长，并用时域 NMS 合并候选区间。画面按动作逐条点亮，未测定这段书房序列的在线延迟。
  - 左侧：同步确定性 `Wi-Fi CSI` 与 `6× IMUs` 波形随主角动作实时向右流动，源源不断送入右侧停靠的 `XRFMamba` 处理模块（在波形旁标注 `Illustrative synchronized streams`）；
  - 最右侧：`XRFMamba` 同步逐条吐出结构化 TAD 动作区间（采用符号区间不伪造书房秒数）：  
    `Operate keyboard (t₀–t₁)` → `Stand up (t₁–t₂)` → `Walk (t₂–t₃)` → `Write on blackboard (t₃–t₄)`；
  - 上方右侧留白处以克制编辑排版点亮论文基准战绩：**`78.74 mAP@avg`** · `+5.49 vs. WiFiTAD` · `−35% Params` · `< 1s / seq` · `65.81 mAP (1 Watch)`。

---

### ACT 6 · 仿论文图 1 非对称书房 QA：左侧房+人+波形常驻，右侧依次展开问答、摆件与应用（`0:54 – 1:10`｜frames `1620–2100`）

> **核心版式（严格遵循用户线框与论文图 1）**：书房与波形绝不退场，一镜到底平滑收缩到左侧 ~58%；右侧 ~42% 从上到下采用开放编辑式排版依次呈现 4 项内容，且三个 LLM **轮流开口说话**（每次只清晰展示 1 位发言者的大字气泡），彻底解决网页嵌入小字看不清的问题。

- **左侧 ~58%（持续在线）**：
  - **左上**：书房 3D 画面与主角持续在白板书写 `XRF V2`（无缝复用 Phase 2 持续书写帧）；
  - **左下**：同步 `Wi-Fi CSI` + `6× IMUs` 波形、停靠在右侧的 `XRFMamba` 模块与已产出的 4 段书房 TAD 元组条依然保持在此，构成到右侧 LLM 的直接数据输入。
- **右侧 ~42%（自上而下开放式编辑编排，无圆角卡片堆砌）**：
  1. **问题（Prompt）**：采用论文 **Appendix E.2 #23** 真实书房评估问题：  
     *“Please answer whether the user operated the keyboard during this period?”*
  2. **弹出的回答气泡（轮流发言，大字 `26–28 px Palatino`）**：`ChatGPT-4o` → `Qwen2.5-Plus` → `DeepSeek-V3` 按顺序依次开口，每次仅显示当前发言模型的一条精简清晰、贴合左侧书房 TAD 序列的示意回答（措辞各异、均正确指出 `Operate the keyboard (t₀–t₁)` 及后续动作，问题旁标明 `Appendix E.2 (#23)`，回答下方注明 `Illustrative · Study sequence`），气泡尖角精准指向下方正在说话的 3D 小摆件。
  3. **3D LLM 小摆件**：紧凑版透明通道 `llm_rgba` 三只摆件稳居气泡正下方，对应发言模型同步微微点头亮起。
  4. **进一步的使用场景 + 独立基准指标**：底部以细横线清晰区隔，展示论文图 13 三大场景应用（`Personal Assistant` · `Health Assistant` · `Home Assistant`），并独立标出论文测试集人类评测指标 **`Dataset Benchmark: 0.802 mRMC (Pred vs. GT · Table 6)`**。

---

### ACT 7 · 白板落笔 `XRF V2` 与拉镜退场（`1:10 – 1:18`｜frames `2100–2340`）

#### Shot 7A · 回归书房，落笔揭示 `XRF V2`（`1:10 – 1:13.5`｜`2100–2205f`）
- **3D 画面与运镜**：Act 6 面板优雅向下淡隐，画面无缝回到全屏清晰的微缩书房——主角正好完成白板上粗黑手写字 **`XRF V2`** 的最后一笔，自然收手放下马克笔并向左微微退开半步，将白板上的 **`XRF V2`** 完整让出给镜头。

#### Shot 7B · 镜头拉动衔接纯白片尾卡（`1:13.5 – 1:18.0`｜`2205–2340f`）
- **3D 运镜与转场**：
  - `2205–2245f`：镜头平稳向白板轻推半拍，让手写 **`XRF V2`** 成为画面绝对焦点；
  - `2245–2280f`：镜头柔顺拉正后退，书房家具、收发柱与白板边框在纯白柔光中渐隐消融，白板上的 **`XRF V2`** 平滑定格/过渡为居中片尾主标（Zero hard cut!）。
- **片尾卡定格（`2280–2340f`，稳定停留 2.0s）**：
  - 主标（84px Bold `#313437`）：**`XRF V2`**
  - 副标（24px `#7D8285`）：*Privacy-Preserving Indoor Action Summarization with Wi-Fi & Everyday IMUs*
  - 出处（20px `#313437`）：`ACM IMWUT 2025`
  - 行动引导采用开放文字 `Paper` · `Code` · `Dataset`。
    *(微标链接：`github.com/airslab2020/XRFV2`)*

---

## 6. 资产与交付清单（Asset & Deliverable Shopping List）

### 3D 资产（Blender 4.5.18 LTS，统一微缩剖面建筑画风，全新构建）
1. **`rooms_diorama.blend`（三间微缩剖面房）**：
   - `DiningRoom`（3.93×4.70m）：橱柜、水槽、冰箱、水果盘、圆餐桌、椅子、4 根 120cm Tx/Rx 柱。
   - `Bedroom`（3.58×5.35m）：衣柜、双人床、床头柜、书桌、窗帘双窗、盆栽、4 根 120cm Tx/Rx 柱（缩略静帧保留作 v1 资料）。
   - `StudyRoom`（4.00×5.02m）：浅木书桌、显示器、键盘、台灯、椅子、黑框移动白板（含 `XRF V2` 动态笔迹遮罩/材质动画）、窗户、4 根 120cm Tx/Rx 柱 + 可控半透明 Wi-Fi 传播波弧。
2. **`character_mini.blend`（柔和微缩人偶主角与骨骼动画）**：
   - 采用 **Smooth Minimalist Architectural Figurine** 画风（自然/精巧人体比例、光滑哑光表面、简洁五官与手部），佩戴清晰醒目的 6 处设备（双腕手表、双裤袋手机轮廓、耳机、黑框眼镜）。
   - 连续单人骨骼动画：`Operate the keyboard` → `Stand up` → `Walk` → `Write on the blackboard`（写完 `XRF V2` 后收手微侧身让镜）。
3. **`llm_figurines.blend`（3 只迷你 LLM Logo 摆件）**：
   - ChatGPT-4o 旋涡体、Qwen2.5-Plus 星芒体、DeepSeek-V3 小鲸鱼（哑光微缩手办质感，带轻微呼吸/点头微动，渲染透明通道供 Act 6 叠加）。
4. **`anchors.json`**：Blender Python 脚本自动导出的逐帧屏幕投影坐标（`Tx/Rx1–3`、6 处 IMU 部位、白板中心与四角）。

### 音频资产（静音 100% 可懂，外放加分）
- 轻柔无版权/程序合成氛围 BGM（78.0s，柔和淡入淡出，约 −18 至 −22 LUFS）+ 极轻提示音效（波纹转场、模块折叠、气泡弹出、白板笔触），混音导出为 AAC 立体声音轨封入 MP4。

### 2D 矢量与动效资产（帧驱动 HTML + SVG + GSAP，100% 全英文）
- Act 1：隐私摄像头划除 + Wi-Fi 波纹 + 4 设备图标 + 主标题遮罩展开。
- Act 2–3 展示三场景数据、汇总信息、跟随 `anchors.json` 的 Tx/Rx 标签与六条 IMU 引线。
- Act 4 展开图 7 全景 SVG，再折叠至信号轨道右侧。
- Act 5 用确定性函数绘制双模态示意波形，接入 XRFMamba，分时显示四段 TAD 元组及论文定位指标。
- Act 6 同时保留左侧书房、波形、模型和 TAD。右侧显示附录 E.2 第 23 题、一个轮换发言气泡、三个摆件、图 13 应用和独立表 6 基准。
- Act 7：白板 `XRF V2` 到纯白 End Card 衔接层。

### 独立定制 Hero 封面海报（`hero-poster.png`，1920×1080，100% 全英文 · 仿论文 Fig. 1 构图）
- **参考论文 Fig. 1 经典左右结构，并以 Editorial 极简学术编排重构（零圆角卡片、零胶囊）**：
  - **左侧 ~56%**：高精 v2 3D 书房场景（主角、书桌、写有 `XRF V2` 的白板、`Tx / Rx1–3` 与极简 `①–⑥` 穿戴设备标注）；
  - **中线**：一道柔和精致的编辑大括号 `}`（呼应 Fig. 1 标志性桥接）；
  - **右侧 ~42%**：F4（`Palatino Linotype + Arial`）清爽排版 `XRF V2` · `ACM IMWUT 2025`、结构化 `TAL Tuples → Prompt for Action Summarization → 3 LLMs`（标明 `78.74 mAP@avg · 0.802 mRMC`）、以及底部简洁的 `Apps` 列表与克制不遮挡主画面的播放提示。

### 网页接入与最终交付物核验标准
- **成片与海报**：`modeling/renders/explainer/XRFV2-Explainer.mp4`（1920×1080，30 fps，H.264 `yuv420p` + AAC，78.0s）及 `hero-poster.png`，确认无误后复制到 `site/assets/videos/` 与 `site/assets/images/`。
- **网页接入**：直接替换 `site/index.html` 中现有的 Hero `.demo` 左右分栏，改为居中宽幅 16:9 完整介绍视频播放器（保留播放/暂停/静音切换与重播，尊重 `prefers-reduced-motion` 显示 `hero-poster.png`）。
- **过程验证**：每幕抽取至少 1–2 张关键静帧（共 ≥12 帧）拼成 Contact Sheet，检查：① 全片与封面零中文字符；② 全屏构图饱满无大面积空白；③ 无任何文本裁切、重叠或超出 90% 安全区；④ 附录 E.2 第 23 题逐字一致，回答标为示意且与左侧动作相符，`0.802 mRMC` 独立标注；⑤ 架构图全景清晰且折叠转场顺滑；⑥ `XRF V2` 笔迹与片尾衔接自然；⑦ 音画同步无爆音且静音观看完全清晰。

---

## 7. 留给执行层决定的细节（Left to the Builder）
- Blender 具体渲染引擎选择（Eevee Next 软阴影 vs Cycles 低采样降噪），以单帧渲染速度与微缩哑光质感最优为准。
- 3D 摄像机具体焦距（建议等轴测段 65–85mm 显微缩模型感，室内环绕段平滑过渡至 40–50mm）与布光数值。
- Act 6 同时仅显示一条回答。按当前说话者的锚点更新指针，保留 26–28 px Palatino Linotype 正文，按 1100 px 网页宽度复核。
- 最终帧转视频采用本机 FFmpeg 或 Blender VSE 编码。
