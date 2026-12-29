# Lab Notes

[网页版](https://outisnyel.github.io/lab-notes/)

HPC笔记

## 当前关注 · [now](now/)

1. [MiniMax M4 交互式架构图](https://outisnyel.github.io/lab-notes/now/minimax-m4-topology.html) 从文本和图像输入到词表输出，逐层查看算子与张量形状。

## 已整理 · [lib](lib/)

- [从朴素 Attention 到现代 K & V 共享](lib/attention-to-modern-k-v-sharing.md) 给定查询 $q$，如何用内积 $q^\top h_t$ 衡量各位置的相关性？

## 待整理 · [inbox](inbox/)

- [RoPE](inbox/RoPE.md) 从二维旋转矩阵出发，看查询和键的内积如何引入相对位置 $n-m$。
- [MSA2](inbox/multi-attn-merge.md) 对照[索引分支图](img/MSA2-Index-Branch.png)，按块得分选出前 128 个块，估算百万 token 下的注意力密度。
- [推理随记](inbox/misc.md) 注意力按行分块、解码上下文并行与原始得分。
- [Prefill](img/Prefill.png) 图解
- [KV Cache](img/K%20Cache%20%26%20V%20Cache.png) 图解

## 参考资料 · [ref](ref/)

- [MiniMax M4](ref/MiniMax-M4-2612.11484.pdf) 在算力约束下，如何协同设计模型和推理系统？ [英文论文 HTML](ref/MiniMax-M4-2612.11484.html) · [中文官方博客](ref/MiniMax-M4-2612.11484-zh-official-blog.html)
- [MSA2](ref/MiniMax-Sparse-Attention-2-2612.07395.pdf) 长上下文中的稀疏注意力，如何从减少计算量走到实际加速？ [英文论文 HTML](ref/MiniMax-Sparse-Attention-2-2612.07395.html) · [中文作者解读（青稞转载）](ref/MiniMax-Sparse-Attention-2-2612.07395-zh-author-commentary-qingke.html)

## 近期动态

<!-- activity:start -->

- 12-30 [MiniMax M4](https://outisnyel.github.io/lab-notes/now/minimax-m4-topology.html#indexer) 新增交互图解，展示 MSA v2 索引分支如何压缩键并选块。
- 12-29 [K & V 共享](lib/attention-to-modern-k-v-sharing.md) 已归档至 lib，比较 arg max 硬选择与 softmax 加权求和。
- 12-29 [RoPE](inbox/RoPE.md#relative-rotation) 展开二维矩阵乘法，按块取直和得到 $R_m^\top R_n=R_{n-m}$。
- 12-29 [推理随记](inbox/misc.md#raw-score) 将注意力原始得分写成查询和键的逐维乘积之和。

<!-- activity:end -->

<!--
同级笔记引图用 ../img/文件名，移动笔记时保留图像路径。
首次构建请用 Node.js 22 或更高版本，在仓库根目录运行 npm ci --ignore-scripts。
新增笔记或图片先 git add，再从本页或已有笔记链接。更新后运行 node docs/build.mjs，双击 docs/index.html 阅读。
推送到 main 后，Pages 自动重建。保留上面的 activity 标记供自动整理使用。
-->
