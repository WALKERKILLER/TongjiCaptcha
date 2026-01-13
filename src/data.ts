import { v4 as uuidv4 } from 'uuid';
import { getTongjiPools } from './tongjiAssets';
import type { CaptchaQuestionType } from './types';

function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

export function createChallenge() {
  const { tongji, other } = getTongjiPools();

  const questionType: CaptchaQuestionType = Math.random() > 0.5 ? 'TONGJI_IN' : 'TONGJI_NOT_IN';
  const prompt =
    questionType === 'TONGJI_IN'
      ? '选择下列在同济校内的有：'
      : '选择下列不在同济校内的有：';

  const correctPool = questionType === 'TONGJI_IN' ? tongji : other;
  const distractorPool = questionType === 'TONGJI_IN' ? other : tongji;

  const maxCorrect = Math.min(correctPool.length, 6);
  const minCorrect = Math.max(3, 9 - distractorPool.length);
  if (maxCorrect <= 0) throw new Error('图片数量不足，无法生成验证码');
  if (minCorrect > maxCorrect) throw new Error('图片数量不足，无法凑满九宫格');
  const correctCount = Math.floor(Math.random() * (maxCorrect - minCorrect + 1)) + minCorrect;

  const correctImages = shuffleArray(correctPool).slice(0, correctCount);
  const distractorCount = 9 - correctCount;
  const distractorImages = shuffleArray(distractorPool).slice(0, distractorCount);

  const combinedItems = [
    ...correctImages.map(url => ({ url, isCorrect: true })),
    ...distractorImages.map(url => ({ url, isCorrect: false }))
  ];

  const shuffledItems = shuffleArray(combinedItems);

  const images = shuffledItems.map(item => item.url);
  const correctIndices = shuffledItems
    .map((item, index) => item.isCorrect ? index : -1)
    .filter(index => index !== -1);

  return {
    questionType,
    prompt,
    images,
    correctIndices,
    id: uuidv4()
  };
}
