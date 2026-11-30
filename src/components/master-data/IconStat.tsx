import type { ReactNode } from "react";
import { StatCard } from "assets-design-system";

interface IconStatProps {
  icon: ReactNode;
  value: number;
  label: string;
}

export function IconStat({ icon, value, label }: IconStatProps) {
  return (
    <StatCard
      icon={icon}
      value={value}
      label={label}
      className="min-w-0 w-full sm:w-auto"
    />
  );
}
