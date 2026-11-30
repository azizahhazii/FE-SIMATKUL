export type LaporanTab = "Jadwal Dosen" | "Jadwal Ruang" | "Jadwal Kelas";

interface LaporanTabsProps {
  activeTab: LaporanTab;
  onTabChange: (tab: LaporanTab) => void;
}

const TABS: LaporanTab[] = ["Jadwal Dosen", "Jadwal Ruang", "Jadwal Kelas"];

export function LaporanTabs({ activeTab, onTabChange }: LaporanTabsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      {TABS.map((tab) => {
        const isActive = activeTab === tab;
        return (
          <button
            key={tab}
            type="button"
            onClick={() => onTabChange(tab)}
            className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:px-5 sm:py-2.5 sm:text-sm ${
              isActive
                ? "bg-primary-400 text-white shadow-sm border border-primary-400"
                : "border border-primary-400 bg-white text-primary-400 hover:bg-slate-50"
            }`}
          >
            {tab}
          </button>
        );
      })}
    </div>
  );
}