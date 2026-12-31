import Taro from '@tarojs/taro';

let supportsLight = true;
let supportsVibration = true;

// 微信可能异步拒绝特定样式。退回默认震动，不支持时本次运行静默跳过。
export const vibrateShort = async (light = false): Promise<void> => {
  if (!supportsVibration) return;
  if (light && supportsLight) {
    try {
      await Taro.vibrateShort({ type: 'light' });
      return;
    } catch {
      supportsLight = false;
    }
  }
  try {
    await Taro.vibrateShort();
  } catch {
    supportsVibration = false;
  }
};
