import { Outlet } from "react-router-dom";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import TermsConsentModal from "../components/TermsConsentModal";

export default function DashboardLayout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <TermsConsentModal />
      <div className="flex">
        <Sidebar />

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-7xl px-4 pb-8 pt-20 md:px-6 md:pt-6">
            <Header />
            <div className="mt-6">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}