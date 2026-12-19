window.COURSE = {
  slug: 'binary-function',
  title: '二元函数',
  goal: '学完能读懂一张二元函数曲面：看出它的形状、找到任意一点最陡的方向，并用梯度下降一步步走到最低点——这正是机器学习训练模型的方式。',
  chapters: [
    { id: 'ch01', file: 'ch01-point-to-surface.html', day: 1, title: '两个输入，一个高度', idea: '每对 (x, y) 对应唯一的高度 z；无数个点连成一张曲面。' },
    { id: 'ch02', file: 'ch02-contour.html', day: 2, title: '等高线：把曲面压成地图', idea: '同一高度的点连成线；线越密，坡越陡。' },
    { id: 'ch03', file: 'ch03-partial.html', day: 3, title: '切一刀：偏导数', idea: '固定一个变量，曲面变成一条曲线；这条曲线的斜率就是偏导数。' },
    { id: 'ch04', file: 'ch04-gradient.html', day: 4, title: '梯度：最陡的上坡方向', idea: '两个偏导拼成一个箭头，它指向上升最快的方向，并与等高线垂直。' },
    { id: 'ch05', file: 'ch05-tangent-plane.html', day: 5, title: '切平面：局部看就是平的', idea: '放大到足够近，曲面和一块平板几乎重合，平板的倾斜由梯度决定。' },
    { id: 'ch06', file: 'ch06-extrema.html', day: 6, title: '山顶、谷底和马鞍', idea: '梯度为零的点不一定是最低点；要看周围是往上弯还是往下弯。' },
    { id: 'ch07', file: 'ch07-gradient-descent.html', day: 7, title: '梯度下降：一步步走到最低点', idea: '沿梯度反方向迈步，步长决定是稳稳下山还是来回震荡。' }
  ]
};
