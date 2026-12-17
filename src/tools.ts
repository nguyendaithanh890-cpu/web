import {
  LayoutDashboard,
  Calculator,
  Activity,
  FolderKanban,
  GitFork,
  Zap,
  Cable,
  Lightbulb,
  Waves,
  Split,
  Blocks,
  Box,
  ChartNoAxesCombined,
} from 'lucide-react'
export const tools = {
  home: { name: 'Tổng quan', icon: LayoutDashboard },
  calc: { name: 'Máy tính điện tử', icon: Calculator },
  scope: { name: 'Máy hiện sóng', icon: Activity },
  logic: { name: 'Phân tích logic', icon: ChartNoAxesCombined },
  stock: { name: 'Kho linh kiện', icon: Box },
  bom: { name: 'Dự án & BOM', icon: FolderKanban },
  colors: { name: 'Mã màu điện trở', icon: Cable },
  ohm: { name: 'Định luật Ohm', icon: Zap },
  divider: { name: 'Mạch chia áp', icon: GitFork },
  resist: { name: 'Ghép điện trở', icon: Split },
  cap: { name: 'Ghép tụ điện', icon: Blocks },
  led: { name: 'Hạn dòng LED', icon: Lightbulb },
  rc: { name: 'Tần số RC', icon: Waves },
}
export type Tool = keyof typeof tools
export const all = Object.keys(tools) as Tool[]
export const calculators = all.slice(6)
export function searchText(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd')
}
