import { useEffect, useMemo, useState } from "react";

import { ModalForm } from "../../components/master-data/ModalForm";
import { SelectField, type SelectOption } from "../../components/master-data/SelectField";
import { SearchableSelectField } from "../../components/master-data/SearchableSelectField";
import { ProdiFilterCards, type ProdiId } from "../../components/master-data/ProdiFilterCards";
import { HARI_LIST, type Jadwal } from "../../types/penjadwalan";
import type { MataKuliahApiItem, PenjadwalanFormOptionsApi } from "../../services/api";
import { getSlotUsage } from "../../utils/penjadwalan";

export interface JadwalFormData {
  prodi: ProdiId;
  namaMataKuliah: string;
  dosen: string;
  kelas: string;
  hari: string;
  sesi: string[];
  ruang: string;
}

interface ModalFormJadwalProps {
  isOpen: boolean;
  mode: "tambah" | "edit";
  initialData?: JadwalFormData;
  opsiMataKuliah: string[];
  mataKuliahDetail: MataKuliahApiItem[];
  kelasDetail: PenjadwalanFormOptionsApi["kelas"];
  semesterPeriode: string;
  kelompokMataKuliah: Record<string, string>;
  opsiDosen: string[];
  opsiKelas: string[];
  opsiRuang: string[];
  opsiSesi: SelectOption[];
  jadwal: Jadwal[];
  ignoreId?: string;
  errorMessage?: string;
  onClose: () => void;
  onSave: (data: JadwalFormData) => void;
}

const EMPTY_FORM: JadwalFormData = {
  prodi: "TRPL",
  namaMataKuliah: "",
  dosen: "",
  kelas: "",
  hari: "",
  sesi: [],
  ruang: "",
};

const toOptions = (values: string[], usedSet?: Set<string>): SelectOption[] =>
  values.map((value) => ({
    value,
    label: value,
    disabled: usedSet?.has(value) ?? false,
  }));

const HARI_OPTIONS = HARI_LIST.map((value) => ({ value, label: value }));

// Kurikulum menentukan paritas semester, bukan nomor sesi.
function sesuaiPeriode(semester: number, periode: string): boolean {
  const jenis = periode.trim().toLowerCase().split(/\s+/)[0];
  if (jenis === "ganjil") return semester > 0 && semester % 2 === 1;
  if (jenis === "genap") return semester > 0 && semester % 2 === 0;
  return false;
}

function isPraktikum(kelompok: string): boolean {
  return kelompok.trim().toLowerCase().includes("prakt");
}

function isKelasPraktikum(kelasNama: string, kodeKelas: string): boolean {
  const target = (kelasNama || kodeKelas).trim();
  return /\d$/.test(target);
}

export function ModalFormJadwal({
  isOpen,
  mode,
  initialData,
  opsiMataKuliah,
  mataKuliahDetail,
  kelasDetail,
  semesterPeriode,
  kelompokMataKuliah,
  opsiDosen,
  opsiKelas,
  opsiRuang,
  opsiSesi,
  jadwal,
  ignoreId,
  errorMessage,
  onClose,
  onSave,
}: ModalFormJadwalProps) {
  const [form, setForm] = useState<JadwalFormData>(EMPTY_FORM);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setForm(initialData ?? EMPTY_FORM);
    setFormError("");
  }, [isOpen, initialData]);

  const matkulTersedia = useMemo(
    () => mataKuliahDetail.filter((m) =>
      m.prodi === form.prodi && sesuaiPeriode(Number(m.semester), semesterPeriode)),
    [mataKuliahDetail, form.prodi, semesterPeriode],
  );
  const kelasTersedia = useMemo(
    () => kelasDetail.filter((k) =>
      k.prodi === form.prodi && sesuaiPeriode(Number(k.semester), semesterPeriode)),
    [kelasDetail, form.prodi, semesterPeriode],
  );
  const matkulDipilih = matkulTersedia.find((m) => m.nama === form.namaMataKuliah);
  const kelompok =
    matkulDipilih?.kelompok ||
    matkulDipilih?.jenis ||
    kelompokMataKuliah[form.namaMataKuliah] ||
    "";
  const praktikum = isPraktikum(kelompok);
  const kelasCocok = kelasTersedia.filter((k) => {
    if (matkulDipilih && Number(k.semester) !== Number(matkulDipilih.semester)) {
      return false;
    }
    if (!matkulDipilih) {
      return true;
    }
    const kelasPraktikum = isKelasPraktikum(k.kelas, k.kode_kelas);
    return praktikum ? kelasPraktikum : !kelasPraktikum;
  });
  const jumlahSesiWajib = praktikum ? 2 : 1;

  const jadwalUntukConflict = useMemo(
    () => (ignoreId ? jadwal.filter((item) => item.id !== ignoreId) : jadwal),
    [jadwal, ignoreId],
  );

  const usage = useMemo(
    () => getSlotUsage(jadwalUntukConflict, form.hari, form.sesi),
    [jadwalUntukConflict, form.hari, form.sesi],
  );

  const toggleSesi = (value: string) => {
    setFormError("");
    setForm((prev) => {
      const selected = prev.sesi;
      if (selected.includes(value)) {
        return { ...prev, sesi: selected.filter((item) => item !== value) };
      }

      if (!praktikum) return { ...prev, sesi: [value] };
      if (selected.length === 0) return { ...prev, sesi: [value] };
      if (selected.length >= 2) return prev;

      const first = Number(selected[0]);
      const next = Number(value);
      if (Math.abs(first - next) !== 1) return prev;

      return { ...prev, sesi: [...selected, value].sort((a, b) => Number(a) - Number(b)) };
    });
  };

  const handleSubmit = () => {
    setFormError("");

    if (
      !form.namaMataKuliah ||
      !form.dosen ||
      !form.kelas ||
      !form.hari ||
      !form.ruang
    ) {
      setFormError("Semua field harus diisi.");
      return;
    }

    if (!matkulDipilih || !kelasCocok.some((k) => k.kode_kelas === form.kelas)) {
      setFormError(
        "Mata kuliah dan kelas harus sesuai prodi, semester kurikulum, dan jenis kelas (Teori/Praktikum).",
      );
      return;
    }

    if (form.sesi.length !== jumlahSesiWajib) {
      setFormError(
        praktikum
          ? "Mata kuliah praktikum wajib memilih 2 sesi yang berurutan."
          : "Mata kuliah teori wajib memilih tepat 1 sesi.",
      );
      return;
    }

    const selectedNumbers = form.sesi.map(Number).sort((a, b) => a - b);
    if (praktikum && selectedNumbers[1] - selectedNumbers[0] !== 1) {
      setFormError("Sesi praktikum harus berurutan.");
      return;
    }

    const dosenDipilih = mode === "edit" && initialData?.dosen === form.dosen
      ? (jadwal.find((item) => item.id === ignoreId)?.dosenList ?? [form.dosen])
      : [form.dosen];
    if (dosenDipilih.some((nama) => usage.dosen.has(nama))) {
      setFormError("Dosen sudah digunakan pada salah satu sesi yang dipilih.");
      return;
    }
    if (usage.kelas.has(form.kelas)) {
      setFormError("Kelas sudah digunakan pada salah satu sesi yang dipilih.");
      return;
    }
    if (usage.ruang.has(form.ruang)) {
      setFormError("Ruang sudah digunakan pada salah satu sesi yang dipilih.");
      return;
    }

    onSave(form);
  };

  const displayedError = errorMessage || formError;
  const selectedNumbers = form.sesi.map(Number);

  return (
    <ModalForm
      isOpen={isOpen}
      title={mode === "tambah" ? "Tambah Jadwal" : "Edit Jadwal"}
      description="Tambahkan jadwal untuk Periode Akademik terpilih"
      submitLabel={mode === "tambah" ? "Tambah Jadwal" : "Simpan Perubahan"}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div className="flex flex-col gap-2">
        <span className="text-b2 text-neutral-1000">Program Studi</span>
        <ProdiFilterCards
          selected={form.prodi}
          onSelect={(prodi) => {
            setForm((prev) => prev.prodi === prodi ? prev : ({
              ...prev, prodi, namaMataKuliah: "", kelas: "", sesi: [],
            }));
            setFormError("");
          }}
          size="compact"
        />
      </div>

      {!["ganjil", "genap"].includes(semesterPeriode.trim().toLowerCase().split(/\s+/)[0]) && (
        <p className="text-b4 text-[#E5484D]">
          Jenis semester kurikulum tidak dikenali. Periksa data periode akademik.
        </p>
      )}

      <SearchableSelectField
        label="Mata Kuliah"
        placeholder="Cari mata kuliah..."
        emptyMessage="Mata kuliah tidak ditemukan."
        options={toOptions(opsiMataKuliah.filter((nama) => matkulTersedia.some((m) => m.nama === nama)))}
        value={form.namaMataKuliah}
        onChange={(namaMataKuliah) => {
          setForm((prev) => ({ ...prev, namaMataKuliah, kelas: "", sesi: [] }));
          setFormError("");
        }}
      />

      {form.namaMataKuliah && (
        <div className="rounded-lg border border-neutral-500 bg-neutral-300 px-3 py-2">
          <p className="text-b5 text-neutral-800">Jenis mata kuliah</p>
          <p className="text-b3 font-semibold text-neutral-1000">
            {praktikum ? "Praktikum · wajib 2 sesi berurutan" : "Teori · wajib 1 sesi"}
          </p>
        </div>
      )}

      <SearchableSelectField
        label="Dosen"
        placeholder="Cari dosen..."
        emptyMessage="Dosen tidak ditemukan."
        options={toOptions(opsiDosen, usage.dosen)}
        value={form.dosen}
        onChange={(dosen) => setForm((prev) => ({ ...prev, dosen }))}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SearchableSelectField
          label="Kelas"
          placeholder="Cari kelas..."
          emptyMessage="Kelas tidak ditemukan."
          options={toOptions(opsiKelas.filter((kode) => kelasCocok.some((k) => k.kode_kelas === kode)), usage.kelas)}
          value={form.kelas}
          onChange={(kelas) => setForm((prev) => ({ ...prev, kelas }))}
        />
        <SelectField
          label="Hari"
          placeholder="Pilih hari"
          options={HARI_OPTIONS}
          value={form.hari}
          onChange={(hari) => setForm((prev) => ({ ...prev, hari }))}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-b2 text-neutral-1000">Pilih Sesi</span>
          <span className="text-b5 text-neutral-700">
            {form.sesi.length}/{jumlahSesiWajib} dipilih
          </span>
        </div>
        <p className="text-b5 text-neutral-700">
          {praktikum
            ? "Pilih dua sesi yang berurutan untuk satu jadwal praktikum."
            : "Pilih satu sesi untuk jadwal teori."}
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {opsiSesi.map((option) => {
            const value = String(option.value);
            const checked = form.sesi.includes(value);
            const canSelect =
              checked ||
              !praktikum ||
              form.sesi.length === 0 ||
              (form.sesi.length === 1 &&
                Math.abs(Number(form.sesi[0]) - Number(value)) === 1);

            return (
              <label
                key={value}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-3 transition ${
                  checked
                    ? "border-primary-400 bg-primary-50"
                    : "border-neutral-500 bg-white hover:bg-neutral-300"
                } ${!canSelect ? "cursor-not-allowed opacity-45" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!canSelect}
                  onChange={() => toggleSesi(value)}
                  className="size-4 accent-primary-500"
                />
                <span className="text-b3 text-neutral-1000">{option.label}</span>
              </label>
            );
          })}
        </div>
        {praktikum && form.sesi.length === 1 && (
          <p className="text-b5 text-primary-500">
            Pilih sesi sebelum atau sesudah Sesi {selectedNumbers[0]}.
          </p>
        )}
      </div>

      <SearchableSelectField
        label="Ruang"
        placeholder="Cari ruang..."
        emptyMessage="Ruang tidak ditemukan."
        placement="top"
        options={toOptions(opsiRuang, usage.ruang)}
        value={form.ruang}
        onChange={(ruang) => setForm((prev) => ({ ...prev, ruang }))}
      />

      {displayedError && (
        <p className="text-b4 text-[#E5484D]">{displayedError}</p>
      )}
    </ModalForm>
  );
}

export default ModalFormJadwal;
