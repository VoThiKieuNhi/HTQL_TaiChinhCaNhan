import { LuBanknote, LuGift, LuBriefcaseBusiness, LuPercent, LuUtensils, LuShoppingCart, LuCar, LuReceiptText, LuGamepad2, LuHeartPulse, LuGraduationCap, LuEllipsis, LuPlane } from 'react-icons/lu';

const visuals = [
  [/ăn|uống|food|cafe/i, LuUtensils, '#ff5478', '#ffe7ed'],
  [/mua|shopping/i, LuShoppingCart, '#ffa514', '#fff3d9'],
  [/đi lại|di chuyển|grab|xe/i, LuCar, '#1688ff', '#e3f0ff'],
  [/hóa đơn|điện|nước/i, LuReceiptText, '#08b985', '#ddf8ef'],
  [/giải trí|phim|game/i, LuGamepad2, '#9647f5', '#eee4ff'],
  [/sức khỏe|thuốc|y tế/i, LuHeartPulse, '#26b5e7', '#e0f6ff'],
  [/học|giáo dục/i, LuGraduationCap, '#f5a21a', '#fff3dc'],
  [/du lịch/i, LuPlane, '#268bff', '#e5f1ff'],
];

export function categoryVisual(name = '', type = 'expense') {
  if (type === 'income') {
    if (/thưởng|quà/i.test(name)) return { Icon: LuGift, color: '#9445ef', background: '#efe4ff' };
    if (/hoàn/i.test(name)) return { Icon: LuPercent, color: '#09aa77', background: '#dff8ee' };
    if (/khác/i.test(name)) return { Icon: LuBriefcaseBusiness, color: '#198ddd', background: '#e0f2ff' };
    return { Icon: LuBanknote, color: '#08af78', background: '#dff8ee' };
  }
  const match = visuals.find(([pattern]) => pattern.test(name));
  return match ? { Icon: match[1], color: match[2], background: match[3] } : { Icon: LuEllipsis, color: '#8b96ab', background: '#eef0f5' };
}
