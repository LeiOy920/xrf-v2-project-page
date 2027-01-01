# XRF V2 论文项目展示页（Project Page）

[English](README.md) | 简体中文

[![在线项目页](https://img.shields.io/badge/Project%20Page-在线访问-1E4E8C)](https://leioy920.github.io/xrf-v2-project-page/)
[![Interactive Lab](https://img.shields.io/badge/Interactive%20Lab-853%20条实测记录-1E4E8C)](https://leioy920.github.io/xrf-v2-project-page/lab.html)
[![ACM IMWUT 2025](https://img.shields.io/badge/ACM%20IMWUT%202025-10.1145%2F3749521-555555)](https://doi.org/10.1145/3749521)
[![arXiv](https://img.shields.io/badge/arXiv-2501.19034-b31b1b)](https://arxiv.org/abs/2501.19034)

[在线项目页](https://leioy920.github.io/xrf-v2-project-page/) · [Interactive Lab](https://leioy920.github.io/xrf-v2-project-page/lab.html) · [数据来源与复现说明](https://leioy920.github.io/xrf-v2-project-page/research/notes.html) · [原论文（ACM）](https://doi.org/10.1145/3749521) · [原作者代码](https://github.com/airslab2020/XRFV2) · [Kaggle 原版数据集](https://www.kaggle.com/datasets/anonymous20251/xrfv2dataset)

本项目为普适计算顶刊论文 **XRF V2: A Dataset for Action Summarization with Wi-Fi Signals, and IMUs in Phones, Watches, Earbuds, and Glasses**（*ACM IMWUT 2025*）构建的非官方学术项目展示页。全站采用原生 HTML / CSS / JavaScript 零外部 CDN 离线架构，既可通过 GitHub Pages 公网访问，也可下载源码后双击本地文件直接运行，综合呈现原创 78 秒英文介绍视频、原论文交互式图表、零依赖 3D 穿戴点位人偶以及基于 2025 原版数据集的独立补充实验平台。

## 核心亮点

- **78 秒 1080p 原创英文介绍视频**：静音可读、无旁白字幕，融合微缩 3D 房间与人物骨骼动画以及确定性帧驱动 2D SVG/GSAP 动效，连贯演示无摄像头 Wi-Fi/IMU 感知、XRFMamba 时序动作定位及多模型大语言模型动作总结全流程。
- **原论文核心模块交互重构（`01`–`04` 节）**：
  - **数据集与 6 点位 3D 穿戴人偶**：支持按卧室、书房、餐厅三类场景切换联动布局与动作清单（Fig. 2、表 2–3），支持按 IMU/CSI 模态高亮导读分轨波形（Fig. 4）；采用轻量级 2D Canvas 软件渲染构建可拖拽旋转的 3D 人偶，点击 6 处穿戴点位即可查看测试集真实记录的实测 IMU 短波形。
  - **定位与总结结果交互探索**：将表 4 转化为可拖动 `tIoU` 滑块（`0.50–0.95`）的折线与参数量动态排序图并联动 Fig. 11 三场景；双栏对照展示附录 E.1 的 68 秒时间轴、三大 LLM 逐字原文回答与表 6 全集基准（`0.802 mRMC`、Fig. 12）；在 4.3 节复用 3D 人偶与图 15 的 21 组柱形图实现双向联动，对论文未报告的设备子集严格拦截提示、绝不插值。
- **独立补充分析与真数据平台（`05` 节与 `lab.html`）**：与原论文主结果物理隔离：
  - **实验一（边界时延敏感性）**：在测试集全部 1,650 个真实标注区间上量化统一时间偏移对不同 `tIoU` 阈值通过率的影响。
  - **实验二（多次运行稳定性矩阵）**：基于附录 D 表 11 构造 XRFMamba 与 WiFiTAD 的 `10 × 10` 交叉胜负热力图。
  - **Interactive Lab 三页签真数据工具**：包含 `Recordings`（853 条记录 / 8,169 个动作区间全量检索、同步回放与 CSV 导出）、`Coverage`（16 名受试者 × 3 类房间覆盖热力图）与 `Sensor lab`（独立自训 30 类随机掩码 MLP，支持浏览器端对 5 处 IMU 的 31 种非空组合实时前向推理）。

## 学术口径与边界声明

- **严格基于 2025 原版数据**：本站全部图表、数值与补充实验均严格溯源至 2025 年正式发表版论文（`DOI: 10.1145/3749521`）与 2025 原版公开数据集，不混入后续的 *XRFv2 Plus* 版本。
- **主表与附录表分离**：主站 `04 Results` 采用论文表 4 主结果（XRFMamba 为 `78.74 mAP@avg`），补充实验二采用附录 D 表 11 的 10 次独立训练原值（均值 `79.576` 对比 `72.954`），二者分明呈现。
- **任务口径区分**：`Sensor lab` 的 30 类 MLP 是在**已知动作起止边界**条件下的分类实验（5 处 IMU 准确率 `98.12%`），不可与 XRFMamba 在连续未裁剪信号上的时序定位 `mAP@avg` 直接横向对比。

## 仓库目录结构

```text
.
├── site/                    # 完整静态项目页（零外部 CDN 依赖，可离线直开）
│   ├── index.html           # 主站页面（六大章节 + 78 秒介绍视频）
│   ├── lab.html             # 三页签 Interactive Lab（Recordings / Coverage / Sensor lab）
│   ├── js/                  # 交互图表、3D 穿戴人偶与实验室控制脚本
│   ├── assets/              # 离线字体、论文插图、处理后数据包与介绍视频
│   └── research/            # 补充实验 Python 脚本与数据复现说明
├── checks/                  # Playwright + Edge 多端自动化验收脚本
├── .github/workflows/       # 仅发布 site/ 目录的 GitHub Pages 部署工作流
├── package.json             # 本地预览与自动化验收命令配置
└── requirements.txt         # 补充实验 Python 复算依赖
```

## 本地预览与自动化验收

直接用浏览器打开 [site/index.html](site/index.html) 即可离线浏览全站。如需通过本地 HTTP 服务预览并运行自动化验收（需安装 Node.js 20+、npm、Python 3 与 Microsoft Edge）：

```sh
npm install
npm run serve
```

在浏览器中访问 `http://127.0.0.1:8000/`。另开终端运行无头验收脚本：

```sh
npm run verify
npm run poster
```

`checks/site.cjs` 会自动校验桌面与移动端多组视口（`1440 / 900 / 390 / 320 px`）、视频播放控制、交互图表、3D 人偶波形弹窗、未报告组合拦截、Interactive Lab 页签以及零控制台错误与零横向溢出。

## 补充实验复算

网页已内置处理后的前端数据包以便开箱即用。如需在 Python 3.11 或 3.12 环境下复验 30 类 MLP 梯度与 31 种掩码一致性，并重新生成表 11 胜负分析数据：

```sh
python -m pip install -r requirements.txt
python site/research/lab/mlp/check.py
python site/research/runs/analyze.py
python site/research/bundle.py
```

涉及外部原始数据集的完整特征提取与重训流程，请分别参阅 [site/research/lab/README.md](site/research/lab/README.md)、[site/research/signals/README.md](site/research/signals/README.md) 与 [site/research/timing/README.md](site/research/timing/README.md)。

## 线上部署说明

[.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) 会在推送至 `main` 分支或手动触发时，仅将 `site/` 目录发布至 GitHub Pages。全站资源均使用相对路径，可同时兼容本地离线访问与 `/xrf-v2-project-page/` 子路径部署。

## 原论文引用

若使用了 XRF V2 数据集或 XRFMamba 模型，请引用原作者发表于 ACM IMWUT 2025 的正式论文：

```bibtex
@article{lan2025xrfv2,
  title   = {XRF V2: A Dataset for Action Summarization with Wi-Fi Signals, and IMUs in Phones, Watches, Earbuds, and Glasses},
  author  = {Lan, Bo and Li, Pei and Yin, Jiaxi and Song, Yunpeng and Wang, Ge and Ding, Han and Han, Jinsong and Wang, Fei},
  journal = {Proceedings of the ACM on Interactive, Mobile, Wearable and Ubiquitous Technologies},
  volume  = {9},
  number  = {3},
  pages   = {1--41},
  year    = {2025},
  doi     = {10.1145/3749521}
}
```
