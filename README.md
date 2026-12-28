# Lab Notes

大模型推理笔记，当前关注长上下文中的稀疏注意力。

## 当前关注 · [now](now/)

1. [RoPE](now/RoPE.md) 从二维旋转矩阵出发，看查询和键的内积如何引入相对位置 $n-m$。
2. [MSA2](now/multi-attn-merge.md) 对照[索引分支图](now/MSA2-Index-Branch.png)，按块得分选出前 128 个块，估算百万 token 下的注意力密度。

## 资料与草稿

- [lib](lib/) 已整理的论文，包括 [MiniMax M4](lib/MiniMax-M4-2612.11484.pdf) 和 [MSA2](lib/MiniMax-Sparse-Attention-2-2612.07395.pdf)。
- [inbox](inbox/) 尚未整理的[推理随记](inbox/misc.md)、[Prefill](inbox/Prefill.png) 和 [KV Cache](inbox/K%20Cache%20%26%20V%20Cache.png) 图解。

## 近期动态

<!-- activity:start -->

- 12-29 [RoPE](now/RoPE.md#relative-rotation) 展开二维矩阵乘法，按块取直和得到 $R_m^\top R_n=R_{n-m}$。
- 12-29 [推理随记](inbox/misc.md#raw-score) 将注意力原始得分写成查询和键的逐维乘积之和。
- 12-26 [MSA2](now/multi-attn-merge.md) 补充了索引分支的输入形状和耗时占比。
- 12-26 [论文库](lib/) 收录了 MiniMax M4 和 MSA2 论文。

<!-- activity:end -->
