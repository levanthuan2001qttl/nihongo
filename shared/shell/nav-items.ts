import {
  BookOpen,
  ChartColumn,
  FileText,
  House,
  Layers,
  type LucideIcon,
} from "lucide-react";

/** Tối đa 5 mục, để vừa thanh tab đáy trên điện thoại. */
export const NAV_ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/hom-nay", label: "Hôm nay", icon: House },
  { href: "/hoc", label: "Học", icon: BookOpen },
  { href: "/luyen-tap", label: "Luyện tập", icon: Layers },
  { href: "/de-thi", label: "Đề thi", icon: FileText },
  { href: "/tien-do", label: "Tiến độ", icon: ChartColumn },
];
