import {
  HARI_LIST,
  SESI_LIST,
  type HeatmapRow,
  type Jadwal,
  type PreviewMode,
} from "../types/penjadwalan";

export function slotKey(hari: string, sesi: number) {
  return `${hari}-${sesi}`;
}

/**
 * Ubah daftar jadwal menjadi baris-baris grid preview.
 *
 * Semua styling/layout tetap dilakukan oleh HeatmapGrid.
 * Utility ini hanya menyiapkan data yang dibutuhkan oleh grid,
 * termasuk data jadwal asli untuk tooltip hover.
 */
export function buildHeatmapRows(
  jadwal: Jadwal[],
  mode: PreviewMode,
  resourceLabels: string[] = [],
  sesiList: number[] = [...SESI_LIST],
): HeatmapRow[] {
  const sessions = [...new Set(sesiList)]
    .filter((s) => Number.isInteger(s) && s > 0)
    .sort((a, b) => a - b);
  const totalSlot = HARI_LIST.length * sessions.length;
  const groups = new Map<string, Jadwal[]>();

  // Semua resource dari master data tetap tampil walaupun belum punya jadwal.
  for (const label of resourceLabels) {
    if (label != null && String(label).trim()) {
      groups.set(String(label), []);
    }
  }

  for (const item of jadwal) {
    const keys =
      mode === "dosen" && item.dosenList?.length
        ? item.dosenList
        : [
            mode === "ruang"
              ? item.ruang
              : mode === "kelas"
                ? item.kelas
                : item.dosen,
          ];
    for (const rawKey of new Set(keys)) {
      if (rawKey == null || !String(rawKey).trim()) continue;
      const key = String(rawKey);
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
  }

  return [...groups.entries()]
    .map(([label, items]) => {
      const slots: Record<string, number> = {};

      const slotJadwal: Record<string, Jadwal[]> = {};

      // Buat slot berdasarkan sesi kurikulum aktif.
      for (const hari of HARI_LIST) {
        for (const sesi of sessions) {
          const key = slotKey(hari, sesi);

          slots[key] = 0;

          slotJadwal[key] = [];
        }
      }

      // Masukkan jadwal ke slot yang sesuai.
      for (const item of items) {
        // Satu jadwal dapat menggunakan satu sesi (teori) atau
        // dua sesi berurutan (praktikum).
        for (const sesi of item.sesi) {
          if (!sessions.includes(sesi)) continue;
          const key = slotKey(item.hari, sesi);

          slots[key] = (slots[key] ?? 0) + 1;

          slotJadwal[key] = [...(slotJadwal[key] ?? []), item];
        }
      }

      const terisi = Object.values(slots).filter((n) => n > 0).length;

      const okupansi = totalSlot ? Math.round((terisi / totalSlot) * 100) : 0;

      const totalSks = items.reduce((sum, item) => sum + item.sks, 0);

      return {
        id: label,
        label,
        sublabel:
          mode === "dosen"
            ? `Beban Dosen ${totalSks} SKS`
            : `Okupansi ${okupansi}%`,
        slots,
        slotJadwal,
        adaBentrok: Object.values(slots).some((n) => n > 1),
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function cariBentrok(
  jadwal: Jadwal[],
  kandidat: Pick<
    Jadwal,
    "hari" | "sesi" | "ruang" | "kelas" | "dosen" | "dosenList"
  >,
  ignoreId?: string,
): Jadwal[] {
  const sesiKandidat = new Set(kandidat.sesi);

  return jadwal.filter(
    (item) =>
      item.id !== ignoreId &&
      item.hari === kandidat.hari &&
      item.sesi.some((sesi) => sesiKandidat.has(sesi)) &&
      (item.ruang === kandidat.ruang ||
        item.kelas === kandidat.kelas ||
        (item.dosenList ?? [item.dosen]).some((nama) =>
          (kandidat.dosenList ?? [kandidat.dosen]).includes(nama),
        )),
  );
}

interface SlotUsage {
  dosen: Set<string>;
  kelas: Set<string>;
  ruang: Set<string>;
}

export function getSlotUsage(
  jadwal: Jadwal[],
  hari: string,
  sesi: string[],
): SlotUsage {
  const usage: SlotUsage = {
    dosen: new Set(),
    kelas: new Set(),
    ruang: new Set(),
  };

  if (!hari || sesi.length === 0) {
    return usage;
  }

  const sesiDipilih = new Set(sesi.map(Number));

  for (const item of jadwal) {
    if (
      item.hari === hari &&
      item.sesi.some((nomor) => sesiDipilih.has(nomor))
    ) {
      for (const nama of item.dosenList ?? [item.dosen]) usage.dosen.add(nama);
      usage.kelas.add(item.kelas);
      usage.ruang.add(item.ruang);
    }
  }

  return usage;
}
