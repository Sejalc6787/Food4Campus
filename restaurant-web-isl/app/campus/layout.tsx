import type { Metadata } from "next";
import { CampusNav } from "@/components/campus/campus-nav";

export const metadata: Metadata = {
  title: "Food4Campus — The Campus Food Experience Platform",
  description:
    "One Campus. Every Craving. Smarter Food Experiences. Complementary campus food ordering & group delivery prototype for Swiggy Food for Thought 2.0.",
};

export default function CampusLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F4F6FF] text-[#101B4D]">
      <CampusNav />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
