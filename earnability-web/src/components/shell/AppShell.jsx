import BrandHeader from "@/components/discover/BrandHeader";
import BottomTabs from "@/components/nav/BottomTabs";
import DemoFooter from "@/components/demo/DemoFooter";

export default function AppShell({ children }) {
  return (
    <div className="min-h-screen bg-background pb-20 sm:pb-0">
      <BrandHeader />
      <main className="mx-auto w-full max-w-6xl px-4 pb-10 pt-5 sm:px-6 sm:pt-6 lg:pt-8">
        {children}
      </main>
      <DemoFooter />
      <BottomTabs />
    </div>
  );
}