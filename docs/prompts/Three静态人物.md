# Three.js 静态人物 · 2026-12-25

用户原话「那就先用Three.js做一版静态人物给我看看，严格参照设计稿，先不做动画和正式网页。」

制作摘要　参照[设计稿](fig1-lowpoly-v2.png)侧面人物，用 Three.js 单独构造脸部、发型、衣物和佩戴物。按坐姿、起身、迈步分别布置手脚，另做自然站姿和侧脸特写。各图独立，不合成多人画面。坐姿加椅子作支撑。按试渲染调整镜框、衣领和裤脚，修正后脚鞋面穿出裤腿和坐姿握拳。

人物网格（`modeling/source/three-study/figure.js`）、灯光和渲染（`modeling/source/three-study/studio.js`）及导出脚本（`modeling/source/three-study/render.cjs`）。使用本地 Three.js 0.160.1 和无头 Edge WebGL。五张 Three-*.png 均已解码，高度为 1680 像素。已检查四张全身图未裁切人物。各姿势按相同造型独立建模，未做骨骼绑定、动作或网页替换。
