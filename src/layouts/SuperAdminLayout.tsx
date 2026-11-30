import { useState } from "react";
import { Outlet } from "react-router-dom";
import SuperAdminHeader from "../components/SuperAdminHeader";
import SuperAdminMobileBottomNav from "../components/SuperAdminMobileBottomNav";
import SuperAdminSidebar from "../components/SuperAdminSidebar";

export default function SuperAdminLayout() {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-app-bg font-brand text-slate-900 antialiased">
      <div className="flex min-h-screen">
        <SuperAdminSidebar
          mobileOpen={mobileDrawerOpen}
          onMobileOpenChange={setMobileDrawerOpen}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <SuperAdminHeader />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 md:px-6 md:pb-8 md:pt-6">
            <Outlet />
          </main>
        </div>
      </div>

      <SuperAdminMobileBottomNav
        moreOpen={mobileDrawerOpen}
        onOpenMore={() => setMobileDrawerOpen(true)}
      />
    </div>
  );
}
