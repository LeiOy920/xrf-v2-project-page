# XRF V2 78 秒全英文介绍视频 · 分阶段执行与审查计划

> 依据：[storyboard.md](storyboard.md) · [内容与设计.md](内容与设计.md) · 正式论文 `3749521.pdf`  
> 分工模式：由统筹规划与审查（含关键节点提交用户拍板），具体 3D / 2D / 音频 / 网页集成制作委派 `codex / gpt-6.3-astra (reasoningEffort: persistent)` 分阶段执行。  
> 硬性原则：**100% 全英文画面（零中文）**、**无旁白与底部字幕条**、**不改动 `XRF-Solo.blend` 与原始素材**、**每个关键节点经审阅与用户确认后再推进下一阶段**。

---

## 环境实测基线（2026-12-25）
- **Blender 4.5.18 LTS**：本地安装（内置 Python + Eevee Next / Cycles + VSE 视频/音频编码封装）。
- **Node.js**：`v24.21.0`；无头 Edge + Playwright 见 `modeling/source/three-study/package` 或 `checks/site.cjs`。
- **FFmpeg**：系统 PATH 未单独安装 `ffmpeg`，最终视频+AAC 音轨合成优先使用 Blender 4.5.18 LTS 内置 FFmpeg/VSE（或在 Python 中生成 WAV 后由 Blender VSE 封装为 H.264 `yuv420p` + AAC MP4）。
- **新建工作目录**：
  - 源文件：`modeling/source/explainer/`
  - 预演与成片：`modeling/renders/explainer/`

---

## 五阶段执行与三大确认门禁

### Phase 1 · 3D 美术风格与静态关键帧定型（Look-Dev）
- **交付资产**：
  - `modeling/source/explainer/rooms_diorama.py`（三间微缩剖面房 Dining Room / Bedroom / Study Room，按图 2 画风与比例、统一 `3.1m × 2.4m` 四角 120cm 收发柱、书房外墙可隐降 + 图 1 无遮挡书桌/白板动线）
  - `modeling/source/explainer/character_mini.py`（柔和微缩建筑人偶 Smooth Minimalist Figurine，光滑哑光材质、自然精巧比例、薄荷绿上衣 + 炭灰长裤，清晰可辨的双腕手表、双侧裤袋手机轮廓、耳机、黑框眼镜）
  - `modeling/source/explainer/llm_figurines.py`（3 只同画风哑光手办质感 Logo 摆件：ChatGPT-4o 旋涡体、Qwen2.5-Plus 星芒体、DeepSeek-V3 小鲸鱼 + 圆角底座框）
  - `modeling/renders/explainer/lookdev/` 下 6 张 1920×1080 风格验证图：
    1. `01_three_rooms.png`（Act 2 三房同框微缩俯视）
    2. `02_study_orbit.png`（Act 3A 书房外墙隐降后的 Tx/Rx 空间视角）
    3. `03_character_turnaround.png`（主角正/侧/3/4 视角与 6 处穿戴配饰特写）
    4. `04_study_hero_fig1.png`（Act 3B/4 书房 3/4 全景无遮挡构图）
    5. `05_whiteboard_xrfv2.png`（Act 7A 白板手写 `XRF V2` 与主角收手侧让）
    6. `06_llm_figurines.png`（Act 6 三只 LLM Logo 小摆件入框预览）
- **🔍 关键节点审查 #1（提交用户确认）**：核查三房微缩质感、主角美感与比例、6 处穿戴可读性、3 只 LLM 小摆件辨识度。

### Phase 2 · 3D 连续运镜、骨骼动画与锚点导出
- **交付资产**：
  - 完整时间轴 3D 镜头与主角 4 动作连续骨骼动画（`Operate the keyboard → Stand up → Walk → Write on the blackboard` 落笔 `XRF V2`）+ 3 只 LLM 小摆件轻呼吸/点头循环 + 书房动态 Wi-Fi 波弧与白板笔迹显露
  - 逐帧屏幕投影坐标 `anchors.json`（Tx/Rx1–3、6 处 IMU 部位、白板中心与四角）
  - 低采样快速动画预演 MP4 + 关键帧拼图（检验运镜连贯、无穿墙、无穿模、动作自然）
- **🔍 关键节点审查 #2（提交用户确认）**：核查 3D 运镜丝滑度、人物动作自然度与锚点贴合度。

### Phase 3 · 2D 全英文矢量动效、XRFMamba 全景折叠、三模型轮流发言与 Hero 海报

2026-12-26 已交付五张静态样稿（`modeling/source/explainer/stage2d_v2_proofs/review.html`）供用户确认。旧 `phase3/` 与 `stage2d/` 保留为 v1。以下是确认后才执行的 v2 动效计划。
- **交付资产**：
  - 帧驱动 `HTML + SVG + GSAP` 工程覆盖 Act 1–7，全英文，使用确定性帧驱动，避免 `requestAnimationFrame` 和 `Math.random()`。保留开场主标、三房和片尾内容。设备引线后先展示 Act 4 全景架构，再折至波形右侧。Act 5 以四段书房动作示意波形到 TAD 元组的处理顺序。Act 6 左侧书房、波形和输出常驻，右侧显示附录 E.2 第 23 题、单个轮换发言气泡、摆件、应用与独立的表 6 基准。
  - 定制全英文复合 Hero 封面海报 `hero-poster.png`（1920×1080）
  - 覆盖全片 ≥14 帧的 Contact Sheet + Act 4–6 重点动效片段预演
- **🔍 关键节点审查 #3（提交用户确认）**：核查全英文零中文、附录 E.2 第 23 题逐字一致、书房回答和波形注明示意、表 6 基准独立、排版与安全区、架构折叠流畅度及封面海报效果。

### Phase 4 · 全片高质量渲染 + 氛围 BGM/SFX 混音 + 成片输出
- **交付资产**：
  - 高质量渲染全片 3D 序列 + 2D 层逐帧合成（2340 帧，1920×1080，30 fps）
  - 78.0s 极轻无版权/程序合成氛围 BGM + 细微转场/折叠/气泡/白板笔触 SFX 混音音轨
  - 成片 `modeling/renders/explainer/XRFV2-Explainer.mp4`（H.264 `yuv420p` + AAC 立体声）及全片抽帧核验报告

### Phase 5 · 项目网页 Hero 替换与多端验收
- **交付资产**：
  - 将 `XRFV2-Explainer.mp4` 与 `hero-poster.png` 复制到 `site/assets/`
  - 替换 `site/index.html` 的 Hero `.demo` 分栏为居中宽幅 16:9 完整介绍视频播放器（保留播放/暂停/静音切换/重播及 `prefers-reduced-motion` 静态海报回退）
  - 更新并运行 `checks/site.cjs` 验证 1440 / 900 / 390 / 320 px 桌面与移动布局、无报错与视频解码，同步更新 `docs/` 中的文档与进度。
