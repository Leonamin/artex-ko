"use client";

import Link from "next/link";

import { useTranslations } from "next-intl";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <main className="not-found-view">
      <div className="not-found-sheet">
        <div className="auth-brand">
          <BrandMark />
          <span className="brand-wordmark">ARTEX</span>
        </div>
        <div className="status-code">404</div>
        <h1>{t("title")}</h1>
        <p>{t("description")}</p>
        <Button asChild>
          <Link prefetch={false} replace href="/function/tasks">
            {t("back")}
          </Link>
        </Button>
      </div>
    </main>
  );
}
