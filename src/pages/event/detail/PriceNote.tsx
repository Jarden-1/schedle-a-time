import Taro from '@tarojs/taro';
import { View, Text, Button } from '@tarojs/components';
import { useEffect, useRef, useState } from 'react';
import { TRACK } from '@/constants/app';
import { track } from '@/services/telemetry';
import { claimPriceNote, closePriceNote } from '@/services/priceNote';
import './PriceNote.scss';

const WECHAT_ID = 'zhang2560352925';

// 首帧布局由节点查询确认，滚动后由观察器确认。两种回调至多触发一次。
function onVisible(selector: string, show: () => void) {
  let active = true;
  let observer: Taro.IntersectionObserver | undefined;
  const stop = () => {
    active = false;
    observer?.disconnect();
  };
  const check = (ratio: number) => {
    if (!active || !(ratio >= 0.5)) return;
    stop();
    show();
  };
  Taro.nextTick(() => {
    if (!active) return;
    const query = Taro.createSelectorQuery();
    query.select(selector).boundingClientRect();
    query.selectViewport().boundingClientRect();
    query.exec(([rect, viewport]) => {
      if (!rect?.height || !viewport?.height) return;
      check((Math.min(rect.bottom, viewport.height) - Math.max(0, rect.top)) / rect.height);
    });
    observer = Taro.createIntersectionObserver({ thresholds: [0, 0.5] });
    observer.relativeToViewport().observe(selector, res => check(res.intersectionRatio));
  });
  return stop;
}

export default function PriceNote({ eventId, openid }: { eventId: string; openid: string }) {
  const [visible, setVisible] = useState(false);
  const seen = useRef(false);
  const closed = useRef(false);

  function recordImpression() {
    if (seen.current || closed.current) return;
    seen.current = true;
    track(TRACK.PRICE_NOTE_IMPRESSION);
  }

  useEffect(() => {
    let active = true;
    const stop = onVisible('.price-note-anchor', () => {
      void claimPriceNote(eventId, openid).then(allowed => {
        if (active && allowed) setVisible(true);
      });
    });
    return () => { active = false; stop(); };
  }, [eventId, openid]);

  useEffect(() => {
    if (visible) return onVisible('.price-note', recordImpression);
  }, [visible]);

  const copyContact = () => {
    recordImpression();
    Taro.setClipboardData({
      data: WECHAT_ID,
      success: () => track(TRACK.PRICE_NOTE_COPY),
      fail: () => Taro.showToast({ title: '复制失败，请重试', icon: 'none' })
    });
  };

  const dismiss = () => {
    if (closed.current) return;
    recordImpression();
    closed.current = true;
    setVisible(false);
    closePriceNote(openid);
    track(TRACK.PRICE_NOTE_CLOSE);
  };

  if (closed.current) return null;
  if (!visible) return <View className="price-note-anchor" />;
  return (
    <View className="price-note">
      <View className="price-note__body">
        <Text className="price-note__offer">GPT 代充：Plus ¥125/月，另有高额度套餐</Text>
        <Button className="price-note__contact" aria-label={'复制微信号 ' + WECHAT_ID}
          onClick={copyContact} hoverClass="price-note__pressed">
          <Text className="price-note__dot">·</Text>微信 {WECHAT_ID}
        </Button>
      </View>
      <Button className="price-note__close" aria-label="关闭这条信息"
        hoverClass="price-note__pressed" onClick={dismiss}>×</Button>
    </View>
  );
}
