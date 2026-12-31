import { useMemo, useState } from 'react';
import { Picker, Text, View } from '@tarojs/components';
import dayjs from 'dayjs';
import { Event, TimeMode } from '@/types';
import { generateDateSlots, generateTimeSlots, parseSlotKey } from '@/utils/time';
import './index.scss';

// 仅分页渲染，选中集合、推荐和最终提交仍覆盖整个活动。
export function useDatePage(event: Event | null) {
  const [index, setIndex] = useState(0);
  const start = event?.dateRange.start || '';
  const end = event?.dateRange.end || '';
  const dateOnly = event?.timeMode?.toLowerCase() === TimeMode.DATE_ONLY;
  const size = dateOnly ? 84 : 21;
  const days = start && end ? dayjs(end).diff(dayjs(start), 'day') + 1 : 0;
  const pages = Math.max(1, Math.ceil(days / size));
  const page = Math.min(pages - 1, index);
  const showDate = (date: string) => {
    const offset = dayjs(date).diff(dayjs(start), 'day');
    if (offset >= 0 && offset < days) setIndex(Math.floor(offset / size));
  };

  const grid = useMemo(() => {
    const from = dayjs(start).add(page * size, 'day').format('YYYY-MM-DD');
    const to = page === pages - 1 ? end : dayjs(from).add(size - 1, 'day').format('YYYY-MM-DD');
    const dateLabels = event ? generateDateSlots(from, to) : [];
    const slotKeys = !event || dateOnly ? dateLabels : generateTimeSlots(
      from, to, event.timeRange?.start || '09:00', event.timeRange?.end || '18:00', event.granularity
    );
    const rowLabels = dateOnly ? [] : Array.from(new Set(slotKeys.map(key => parseSlotKey(key).startTime)));
    return { dateLabels, slotKeys, rowLabels, from, to };
  }, [start, end, event, dateOnly, page, pages, size]);

  return { ...grid, days, showDate, pager: { start, end, from: grid.from, to: grid.to, page, pages, setIndex, showDate } };
}

export default function DatePager(props: ReturnType<typeof useDatePage>['pager']) {
  const { start, end, from, to, page, pages, setIndex, showDate } = props;
  if (pages <= 1) return null;
  return (
    <View className="date-pager">
      <Text className={page === 0 ? 'disabled' : ''} onClick={() => page > 0 && setIndex(page - 1)}>上一页</Text>
      <Picker mode="date" start={start} end={end} value={from} onChange={e => showDate(e.detail.value)}>
        <Text>{from} 至 {to} ▾</Text>
      </Picker>
      <Text className={page === pages - 1 ? 'disabled' : ''} onClick={() => page + 1 < pages && setIndex(page + 1)}>下一页</Text>
    </View>
  );
}
