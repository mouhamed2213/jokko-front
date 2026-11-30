import { useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "../components/Header";
import MobileBottomNav from "../components/MobileBottomNav";
import Sidebar from "../components/Sidebar";
import TermsConsentModal from "../components/TermsConsentModal";

export default function DashboardLayout() {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-app-bg font-brand text-slate-900 antialiased">
      <TermsConsentModal />
      <div className="flex min-h-screen">
        <Sidebar
          mobileOpen={mobileDrawerOpen}
          onMobileOpenChange={setMobileDrawerOpen}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 md:px-6 md:pb-8 md:pt-6">
            <Outlet />
          </main>
        </div>
      </div>

      <MobileBottomNav
        moreOpen={mobileDrawerOpen}
        onOpenMore={() => setMobileDrawerOpen(true)}
      />
    </div>
  );
}
