export const nicknameError = (value: string): string => {
  const name = value.trim();
  if (!name) return '请填写昵称';
  if (Array.from(name).length > 50) return '昵称最多50个字符，请缩短后重试';
  return '';
};
