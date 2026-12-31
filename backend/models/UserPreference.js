const mongoose = require('mongoose');

const UserPreferenceSchema = new mongoose.Schema({
  openid: { type: String, required: true, unique: true },
  weeklyUnavailableSlots: { type: [String], default: [] },
  autoApplyWeeklyUnavailable: { type: Boolean, default: false },
  priceNoteNextAt: Number, // 下次允许展示的最早时间（毫秒），跨活动、设备共享
  updatedAt: String
});

module.exports = mongoose.model('UserPreference', UserPreferenceSchema);
