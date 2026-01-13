// 硬编码图片路径，避免 Vercel serverless 环境文件系统访问问题

type TongjiPools = {
  tongji: string[];
  other: string[];
};

// 同济校内图片
const tongjiImages = [
  '/assets/tongji/1.jpg',
  '/assets/tongji/2.jpg',
  '/assets/tongji/3.jpg',
  '/assets/tongji/4.jpg',
  '/assets/tongji/5.jpg',
  '/assets/tongji/6.jpg',
  '/assets/tongji/7.jpg',
  '/assets/tongji/8.jpg',
  '/assets/tongji/9.jpg',
  '/assets/tongji/10.jpg',
];

// 非同济图片
const otherImages = [
  '/assets/other/a.png',
  '/assets/other/b.png',
  '/assets/other/c.png',
  '/assets/other/d.jpg',
  '/assets/other/e.png',
  '/assets/other/f.jpg',
  '/assets/other/g.jpg',
  '/assets/other/h.jpg',
  '/assets/other/i.jpg',
  '/assets/other/j.jpg',
  '/assets/other/k.png',
  '/assets/other/l.png',
  '/assets/other/m.png',
  '/assets/other/n.jpg',
  '/assets/other/o.png',
  '/assets/other/p.png',
  '/assets/other/q.png',
  '/assets/other/r.png',
  '/assets/other/s.png',
  '/assets/other/t.jpg',
  '/assets/other/u.jpg',
  '/assets/other/w.jpg',
  '/assets/other/x.png',
  '/assets/other/y.png',
  '/assets/other/z.jpg',
];

export function getTongjiPools(): TongjiPools {
  return {
    tongji: tongjiImages,
    other: otherImages
  };
}
