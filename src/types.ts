export type CaptchaQuestionType = 'TONGJI_IN' | 'TONGJI_NOT_IN';

export interface CaptchaChallenge {
  questionType: CaptchaQuestionType; // 题目类型
  prompt: string;      // 题目文案（纯文本）
  images: string[];    // 图片URL列表
}

export interface CaptchaGetResponse extends CaptchaChallenge {
  puzzle_token: string; // 题目Token（JWT，包含正确答案）
}

export interface CaptchaVerifyRequest {
  puzzle_token: string;
  selected_indices: number[]; // 选中图片索引 (0-8)
}

export interface CaptchaVerifyResponse {
  success: boolean;
  message?: string;
  token?: string; // 验证通过后签发的通行证Token（JWT）
  duration?: number;
}

export interface CaptchaSiteverifyRequest {
  token: string;
}

export interface CaptchaSiteverifyResponse {
  success: boolean;
}

// 兼容旧代码：保留原 Character 类型，避免 tsc 因历史文件报错
export interface Character {
  id: string;
  name: string;
  band: string;
  images: string[];
}
