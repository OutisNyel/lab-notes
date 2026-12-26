# Lab Notes

大模型推理笔记，当前关注长上下文中的稀疏注意力。

## 当前关注 · [now](now/)

1. [RoPE](now/RoPE.md) 先看 8 维向量如何逐对旋转，再看 MSA2 索引分支如何只旋转查询头 128 维中的 64 维。
2. [MSA2](now/multi-attn-merge.md) 对照[索引分支图](now/MSA2-Index-Branch.png)，按块得分选出前 128 个块，估算百万 token 下的注意力密度。

## 资料与草稿

- [lib](lib/) 已整理的论文，包括 [MiniMax M4](lib/MiniMax-M4-2612.11484.pdf) 和 [MSA2](lib/MiniMax-Sparse-Attention-2-2612.07395.pdf)。
- [inbox](inbox/) 尚未整理的[推理随记](inbox/misc.md)、[Prefill](inbox/Prefill.png) 和 [KV Cache](inbox/K%20Cache%20%26%20V%20Cache.png) 图解。

## 近期动态

<!-- activity:start -->

- 12-26 [MSA2](now/multi-attn-merge.md) 补充了索引分支的输入形状和耗时占比。
- 12-26 [RoPE](now/RoPE.md) 新增了相对位置推导和分块旋转示例。
- 12-26 [推理随记](inbox/misc.md) 记录了注意力按行分块和解码上下文并行。
- 12-26 [论文库](lib/) 收录了 MiniMax M4 和 MSA2 论文。

<!-- activity:end -->
