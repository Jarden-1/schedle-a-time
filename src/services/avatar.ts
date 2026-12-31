import Taro from '@tarojs/taro';
import { UPLOAD_URL } from './api';

export interface UploadedAvatar {
  fileId: string;
  previewUrl: string;
}

export const uploadAvatarToServer = async (
  tempPath: string,
  ensureToken: () => Promise<void>
): Promise<UploadedAvatar> => {
  await ensureToken();

  let filePath = tempPath;
  try {
    const compressRes = await Taro.compressImage({ src: tempPath, quality: 30 });
    if (compressRes?.tempFilePath) {
      filePath = compressRes.tempFilePath;
    }
  } catch {
    filePath = tempPath;
  }

  const upload = async (token: string) => {
    try {
      return await Taro.uploadFile({
        url: UPLOAD_URL,
        filePath,
        name: 'file',
        header: { Authorization: 'Bearer ' + token }
      });
    } catch {
      throw new Error('头像上传中断，请检查网络后重试');
    }
  };

  const token = Taro.getStorageSync('token');
  let response = await upload(token);
  if (response.statusCode === 401) {
    // 只清理本次请求用过的旧凭证，复用已经压缩的临时文件。
    if (Taro.getStorageSync('token') === token) Taro.removeStorageSync('token');
    await ensureToken();
    const renewed = Taro.getStorageSync('token');
    if (!renewed) throw new Error('登录已过期，请重新登录');
    response = await upload(renewed);
    if (response.statusCode === 401 && Taro.getStorageSync('token') === renewed) {
      Taro.removeStorageSync('token');
    }
  }

  const status = response.statusCode;
  if (status === 401) {
    throw new Error('登录已过期，请重新登录');
  }
  if (status === 413) throw new Error('头像过大，请选择2MB以内的图片');
  if (status === 429) throw new Error('上传过于频繁，请稍后再试');
  let data: { success?: boolean; url?: string; error?: string };
  try {
    data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
  } catch {
    throw new Error('头像上传失败，请稍后重试');
  }
  if (status < 200 || status >= 300 || !data?.success || !data?.url) {
    throw new Error(data?.error || '头像上传失败，请稍后重试');
  }

  return { fileId: String(data.url), previewUrl: String(data.url) };
};
