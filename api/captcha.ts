import type { VercelRequest, VercelResponse } from '@vercel/node';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key_123456';

// 硬编码图片路径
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

function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

function createChallenge() {
  const questionType = Math.random() > 0.5 ? 'TONGJI_IN' : 'TONGJI_NOT_IN';
  const prompt = questionType === 'TONGJI_IN'
    ? '选择下列在同济校内的有：'
    : '选择下列不在同济校内的有：';

  const correctPool = questionType === 'TONGJI_IN' ? tongjiImages : otherImages;
  const distractorPool = questionType === 'TONGJI_IN' ? otherImages : tongjiImages;

  const maxCorrect = Math.min(correctPool.length, 6);
  const minCorrect = Math.max(3, 9 - distractorPool.length);
  const correctCount = Math.floor(Math.random() * (maxCorrect - minCorrect + 1)) + minCorrect;

  const correctImgs = shuffleArray(correctPool).slice(0, correctCount);
  const distractorCount = 9 - correctCount;
  const distractorImgs = shuffleArray(distractorPool).slice(0, distractorCount);

  const combinedItems = [
    ...correctImgs.map(url => ({ url, isCorrect: true })),
    ...distractorImgs.map(url => ({ url, isCorrect: false }))
  ];

  const shuffledItems = shuffleArray(combinedItems);
  const images = shuffledItems.map(item => item.url);
  const correctIndices = shuffledItems
    .map((item, index) => item.isCorrect ? index : -1)
    .filter(index => index !== -1);

  return { questionType, prompt, images, correctIndices, id: generateId() };
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const challenge = createChallenge();
    const puzzleToken = jwt.sign(
      { id: challenge.id, correctIndices: challenge.correctIndices },
      JWT_SECRET,
      { expiresIn: '5m' }
    );

    return res.status(200).json({
      puzzle_token: puzzleToken,
      questionType: challenge.questionType,
      prompt: challenge.prompt,
      images: challenge.images
    });
  } catch (error: any) {
    console.error('Captcha error:', error);
    return res.status(500).json({ error: 'Failed', message: error?.message || String(error) });
  }
}
