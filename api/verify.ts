import type { VercelRequest, VercelResponse } from '@vercel/node';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key_123456';

// IP限流存储 (内存存储，serverless环境下会在冷启动时重置)
const failureRecords = new Map<string, { failures: number[]; cooldownUntil?: number }>();

// 清理过期记录
function cleanupRecords() {
  const now = Date.now();
  for (const [ip, record] of failureRecords) {
    record.failures = record.failures.filter(t => now - t < 60000);
    if (record.failures.length === 0 && (!record.cooldownUntil || now > record.cooldownUntil)) {
      failureRecords.delete(ip);
    }
  }
}

function getClientIP(req: VercelRequest): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string') return xff.split(',')[0].trim();
  if (Array.isArray(xff)) return xff[0];
  return req.socket?.remoteAddress || 'unknown';
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const clientIP = getClientIP(req);
  const now = Date.now();

  // 清理过期记录
  cleanupRecords();

  // 检查冷却期
  const record = failureRecords.get(clientIP);
  if (record?.cooldownUntil && now < record.cooldownUntil) {
    const remainingSec = Math.ceil((record.cooldownUntil - now) / 1000);
    return res.status(429).json({
      success: false,
      message: `请求过于频繁，请${remainingSec}秒后再试`,
      cooldown: remainingSec
    });
  }

  try {
    const { puzzle_token, selected_indices } = req.body;

    if (!puzzle_token || !Array.isArray(selected_indices)) {
      return res.status(400).json({ success: false, message: 'Invalid request' });
    }

    const decoded = jwt.verify(puzzle_token, JWT_SECRET) as {
      id?: string;
      correctIndices?: number[];
      iat?: number;
    };

    if (!Array.isArray(decoded.correctIndices)) {
      return res.status(400).json({ success: false, message: 'Invalid puzzle token' });
    }

    const issuedAtMs = typeof decoded.iat === 'number' ? decoded.iat * 1000 : 0;
    const duration = issuedAtMs ? now - issuedAtMs : undefined;

    if (typeof duration === 'number') {
      if (duration < 500) {
        return res.json({ success: false, message: '操作过快', duration });
      }
      if (duration > 5 * 60 * 1000) {
        return res.json({ success: false, message: '操作超时', duration });
      }
    }

    const selected = selected_indices
      .filter((n: any) => Number.isInteger(n))
      .map((n: any) => Number(n))
      .filter((n: number) => n >= 0 && n <= 8);

    const selectedSet = new Set(selected);
    const correctSet = new Set(decoded.correctIndices.map(Number));

    // 容错机制：计算错误数
    const missed = [...correctSet].filter(i => !selectedSet.has(i)).length; // 漏选
    const wrong = [...selectedSet].filter(i => !correctSet.has(i)).length;  // 错选
    const totalErrors = missed + wrong;

    // 允许最多1个错误（漏选1个或错选1个）
    const isCorrect = totalErrors <= 1;

    if (isCorrect) {
      // 清除该IP的失败记录
      failureRecords.delete(clientIP);
      const passToken = jwt.sign({ status: 'passed' }, JWT_SECRET, { expiresIn: '10m' });
      return res.json({ success: true, token: passToken, duration });
    } else {
      // 记录失败
      if (!failureRecords.has(clientIP)) {
        failureRecords.set(clientIP, { failures: [] });
      }
      const ipRecord = failureRecords.get(clientIP)!;
      ipRecord.failures.push(now);

      // 过滤只保留1分钟内的失败
      ipRecord.failures = ipRecord.failures.filter(t => now - t < 60000);

      // 1分钟内失败4次，设置3分钟冷却
      if (ipRecord.failures.length >= 4) {
        ipRecord.cooldownUntil = now + 3 * 60 * 1000;
        return res.status(429).json({
          success: false,
          message: '验证失败次数过多，请3分钟后再试',
          cooldown: 180
        });
      }

      return res.json({ success: false, message: '验证失败', duration });
    }
  } catch (error) {
    console.error(error);
    return res.status(400).json({ success: false, message: '验证码已过期或无效' });
  }
}
