import { Target, Zap, Activity } from 'lucide-react';

export const MODES = [
  {
    id: 'precision',
    name: 'Precision',
    label: 'CHÍNH XÁC',
    desc: 'Bắn lần lượt ba mục tiêu tĩnh. Ưu tiên độ chính xác.',
    icon: Target,
    tags: ['Mục tiêu tĩnh', 'Độ chính xác'],
    color: '#c8f568',
  },
  {
    id: 'flick',
    name: 'Flick shot',
    label: 'PHẢN XẠ',
    desc: 'Chuyển tâm đến mục tiêu mới sau mỗi phát trúng.',
    icon: Zap,
    tags: ['Mục tiêu ngẫu nhiên', 'Tốc độ'],
    color: '#b7a4fa',
  },
  {
    id: 'tracking',
    name: 'Tracking',
    label: 'BÁM MỤC TIÊU',
    desc: 'Bám theo mục tiêu di chuyển. Không cần bắn.',
    icon: Activity,
    tags: ['Mục tiêu di động', 'Kiểm soát'],
    color: '#f3b877',
  },
];
