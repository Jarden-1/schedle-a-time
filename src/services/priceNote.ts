import Taro from '@tarojs/taro';
import { requestRawAPI } from './api';

// 只在本人成功提交后返回对应详情页时消费一次，打开历史活动、代填和创建时自动填报均不触发。
let pending: { eventId: string; openid: string; at: number } | undefined;
export function markOwnSubmission(eventId: string, openid: string) {
  pending = { eventId, openid, at: Date.now() };
}

export function takeOwnSubmission(eventId?: string, openid?: string) {
  const item = pending;
  pending = undefined;
  return !!item && item.eventId === eventId && item.openid === openid
    && Date.now() - item.at < 60000;
}

const key = (openid: string) => 'priceNoteClosedUntil:' + openid;

export async function claimPriceNote(eventId: string, openid: string): Promise<boolean> {
  try {
    if (Number(Taro.getStorageSync(key(openid))) > Date.now()) return false;
    const result = await requestRawAPI('/user/price-note/claim', 'POST', { eventId });
    return result?.success === true && result.allowed === true;
  } catch {
    // 可选内容异常时不展示，不影响选时、登录或页面加载。
    return false;
  }
}

export function closePriceNote(openid: string) {
  // 先本地生效，即使关闭时断网，同一设备也会保留七天。
  try { Taro.setStorageSync(key(openid), Date.now() + 7 * 86400000); } catch { /* 继续同步服务端 */ }
  void requestRawAPI('/user/price-note/close', 'POST').catch(() => {});
}
