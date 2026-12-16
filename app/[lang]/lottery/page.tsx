import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { lottery } from "@/content/lottery";
import { LotteryEntry } from "@/components/LotteryEntry";
import { Seal } from "@/components/Mark";
import { Container } from "@/components/ui";

export const metadata: Metadata = {
  title: lottery.title,
  description: "Enter the lucky draw with your BANZ membership number.",
  robots: { index: false },
};

export default async function LotteryPage({ params }: PageProps<"/[lang]/lottery">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <section className="bg-maroon py-10 md:py-16">
      <Container className="max-w-xl">
        <div className="text-center text-on-dark">
          <Seal size={88} className="mx-auto h-20 w-20 rounded-full ring-2 ring-gold/70" />
          <p className="mt-5 text-gold">{lottery.occasion}</p>
          <h1 className="mt-2 font-sans text-[clamp(2.25rem,8vw,3.5rem)] leading-[0.95] font-black uppercase italic">{lottery.title}</h1>
        </div>
        <div className="mt-8 rounded-3xl bg-cream p-6 shadow-2xl ring-4 ring-gold/60 md:p-8">
          <LotteryEntry />
        </div>
        <p className="mt-6 text-center text-on-dark/90">
          <Link href="/draw" className="font-semibold underline decoration-gold decoration-2 underline-offset-4">
            See the live draw and results
          </Link>
        </p>
      </Container>
    </section>
  );
}
