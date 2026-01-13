import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { createChallenge } from './data';
import { CaptchaSiteverifyRequest, CaptchaVerifyRequest } from './types';

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key_123456';

// CORS 配置 - 允许所有来源
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));
app.use(express.json());

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// 获取验证码
app.get('/api/captcha', (req, res) => {
  try {
    const challenge = createChallenge();
    const puzzleToken = jwt.sign(
      {
        id: challenge.id,
        correctIndices: challenge.correctIndices
      },
      JWT_SECRET,
      { expiresIn: '5m' }
    );

    res.json({
      puzzle_token: puzzleToken,
      questionType: challenge.questionType,
      prompt: challenge.prompt,
      images: challenge.images
    });
  } catch (error: any) {
    console.error('Captcha generation error:', error);
    res.status(500).json({ error: 'Failed to generate captcha', message: error?.message });
  }
});

// 验证答案
app.post('/api/verify', (req, res) => {
  try {
    const body = req.body as CaptchaVerifyRequest;
    if (!body.puzzle_token || !Array.isArray(body.selected_indices)) {
      res.status(400).json({ success: false, message: "Invalid request" });
      return;
    }

    const decoded = jwt.verify(body.puzzle_token, JWT_SECRET) as {
      id?: string;
      correctIndices?: unknown;
      iat?: number;
    };

    if (!Array.isArray(decoded.correctIndices) || !decoded.correctIndices.every(n => Number.isInteger(n))) {
      res.status(400).json({ success: false, message: "Invalid puzzle token" });
      return;
    }

    const now = Date.now();
    const issuedAtMs = typeof decoded.iat === 'number' ? decoded.iat * 1000 : 0;
    const duration = issuedAtMs ? now - issuedAtMs : undefined;

    if (typeof duration === 'number') {
      if (duration < 500) {
        res.json({ success: false, message: "操作过快", duration });
        return;
      }
      if (duration > 5 * 60 * 1000) {
        res.json({ success: false, message: "操作超时", duration });
        return;
      }
    }

    const selected = body.selected_indices
      .filter(n => Number.isInteger(n))
      .map(n => Number(n))
      .filter(n => n >= 0 && n <= 8);

    const selectedUnique = Array.from(new Set(selected)).sort((a, b) => a - b);
    const correctSorted = [...decoded.correctIndices].map(Number).sort((a, b) => a - b);

    const isCorrect =
      selectedUnique.length === correctSorted.length &&
      selectedUnique.every((v, i) => v === correctSorted[i]);

    if (isCorrect) {
      const passToken = jwt.sign(
        { status: 'passed' },
        JWT_SECRET,
        { expiresIn: '10m' }
      );

      res.json({
        success: true,
        token: passToken,
        duration
      });
    } else {
      res.json({
        success: false,
        message: "验证失败",
        duration
      });
    }
  } catch (error) {
    console.error(error);
    res.status(400).json({ success: false, message: "验证码已过期或无效" });
  }
});

// 后端验证通行证
app.post('/api/siteverify', (req, res) => {
  const body = req.body as CaptchaSiteverifyRequest;
  if (!body.token) {
    res.status(400).json({ success: false });
    return;
  }

  try {
    const decoded = jwt.verify(body.token, JWT_SECRET) as { status?: string };
    res.json({ success: decoded.status === 'passed' });
  } catch {
    res.json({ success: false });
  }
});

export default app;

// 本地开发时启动服务器
const port = Number(process.env.PORT || 3001);
if (typeof require !== 'undefined' && require.main === module) {
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}
