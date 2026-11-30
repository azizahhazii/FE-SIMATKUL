import { useEffect, useState } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

import { Sidebar, type SidebarItem } from "assets-design-system";

import Database from "@solar-icons/react/ui/Database";
import CalendarMark from "@solar-icons/react/files/FileSmile";
import DocumentText from "@solar-icons/react/files/FileSend";

import simatkulIcon from "../assets/logo/simatkul-icon.svg";
import { useAuth } from "../context/AuthContext";

export function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isGuest = user?.role?.toLowerCase() === "guest";

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  const navigateAndClose = (path: string) => {
    setIsMobileMenuOpen(false);
    navigate(path);
  };

  const items: SidebarItem[] = [
    ...(!isGuest
      ? [
          {
            key: "master-data",
            icon: <Database weight="BoldDuotone" />,
            label: "Master Data",
            active: location.pathname.startsWith("/master-data"),
            onClick: () => navigateAndClose("/master-data"),
          },
          {
            key: "penjadwalan",
            icon: <CalendarMark weight="BoldDuotone" />,
            label: "Penjadwalan",
            active: location.pathname.startsWith("/penjadwalan"),
            onClick: () => navigateAndClose("/penjadwalan"),
          },
        ]
      : []),
    {
      key: "hasil",
      icon: <DocumentText weight="BoldDuotone" />,
      label: "Hasil",
      active: location.pathname.startsWith("/laporan"),
      onClick: () => navigateAndClose("/laporan/dosen"),
    },
  ];

  const handleLogout = () => {
    setIsMobileMenuOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  const brandLogo = (
    <div className="flex items-center gap-2">
      <img src={simatkulIcon} alt="" className="h-9 w-9 lg:h-10 lg:w-10" />
      <span className="text-h7 font-bold text-primary-500">SIMATKUL</span>
    </div>
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden lg:flex-row">
      {/* ================= MOBILE TOPBAR ================= */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-neutral-400 bg-white px-4 shadow-e1 lg:hidden">
        {brandLogo}

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-label={isMobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={isMobileMenuOpen}
          className="flex size-10 items-center justify-center rounded-2 border border-neutral-400 text-neutral-900 transition hover:bg-neutral-200"
        >
          {isMobileMenuOpen ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
              aria-hidden="true"
            >
              <line x1="4" x2="20" y1="6" y2="6" />
              <line x1="4" x2="20" y1="12" y2="12" />
              <line x1="4" x2="20" y1="18" y2="18" />
            </svg>
          )}
        </button>
      </header>

      {/* ================= DESKTOP SIDEBAR ================= */}
      <div className="hidden lg:flex">
        <Sidebar
          logo={brandLogo}
          items={items}
          user={{
            name: user?.name ?? "Admin",
          }}
          onLogout={handleLogout}
        />
      </div>

      {/* ================= MOBILE DRAWER ================= */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-neutral-1000/50 backdrop-blur-[1px]"
          />

          <div className="relative z-10 flex h-full max-w-[85vw]">
            <Sidebar
              logo={brandLogo}
              items={items}
              user={{
                name: user?.name ?? "Admin",
              }}
              onLogout={handleLogout}
              className="h-full max-w-full shadow-xl"
            />
          </div>
        </div>
      )}

      {/* ================= MAIN CONTENT ================= */}
      <main className="min-w-0 flex-1 overflow-y-auto bg-neutral-300 p-4 sm:p-6 lg:p-10">
        <Outlet />
      </main>
    </div>
  );
}

export default DashboardLayout;