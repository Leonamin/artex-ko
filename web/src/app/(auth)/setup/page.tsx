"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { useTranslations } from "next-intl";

import { AuthFrame } from "@/components/auth-frame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";

export default function SetupPage() {
  const router = useRouter();
  const t = useTranslations("auth");
  const [setupToken, setSetupToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"checking" | "unavailable" | "ready">("checking");
  const unavailable = status === "unavailable";

  useEffect(() => {
    let active = true;
    api
      .authStatus()
      .then(({ initialized }) => {
        if (!active) return;
        if (initialized === true) {
          router.replace("/login");
          return;
        }
        // 표시 여부는 서버가 명시적으로 미설정 상태를 확인한 경우에만 결정한다.
        setStatus(initialized === false ? "ready" : "unavailable");
      })
      .catch(() => {
        if (active) setStatus("unavailable");
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!setupToken.trim()) {
      setError(t("setup.errorTokenEmpty"));
      return;
    }
    if (password !== confirm) {
      setError(t("setup.errorMismatch"));
      return;
    }
    if (Array.from(password).length < 8) {
      setError(t("setup.errorTooShort"));
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError(t("setup.errorTooLong"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { token } = await api.initPassword(password, setupToken.trim());
      auth.setToken(token);
      router.replace("/function/tasks");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("setup.errorInit"));
    } finally {
      setLoading(false);
    }
  }

  if (status === "checking") {
    return (
      <AuthFrame>
        <p role="status" className="text-sm text-muted-foreground">
          {t("setup.checking")}
        </p>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame>
      <div className="auth-title">
        <h2 className="text-2xl font-medium tracking-tight">
          {unavailable ? t("setup.unavailableTitle") : t("setup.title")}
        </h2>
        <p className="mx-auto max-w-xl text-muted-foreground">
          {unavailable ? t("setup.unavailableDesc") : t("setup.desc")}
        </p>
      </div>
      {unavailable ? (
        <div className="flex flex-col gap-4">
          <Button type="button" className="w-full" onClick={() => window.location.reload()}>
            {t("setup.retry")}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="setup-token">{t("setup.setupToken")}</Label>
            <Input
              id="setup-token"
              type="text"
              value={setupToken}
              onChange={(e) => setSetupToken(e.target.value)}
              placeholder={t("setup.setupTokenPlaceholder")}
              autoFocus
              autoComplete="off"
              spellCheck={false}
            />
            <p className="text-xs text-muted-foreground">{t("setup.setupTokenHelp")}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">{t("setup.newPassword")}</Label>
            <Input
              id="password"
              aria-invalid={error === t("setup.errorTooShort") || error === t("setup.errorTooLong") || undefined}
              aria-describedby="setup-error"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              placeholder={t("setup.newPasswordPlaceholder")}
              autoComplete="new-password"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm">{t("setup.confirmPassword")}</Label>
            <Input
              id="confirm"
              aria-invalid={error === t("setup.errorMismatch") || undefined}
              aria-describedby="setup-error"
              type="password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                setError("");
              }}
              placeholder={t("setup.confirmPlaceholder")}
              autoComplete="new-password"
            />
          </div>
          <p id="setup-error" role="alert" className="min-h-5 text-sm text-destructive">
            {error}
          </p>
          <Button type="submit" className="w-full" disabled={loading || !setupToken.trim() || !password || !confirm}>
            {loading ? t("setup.submitting") : t("setup.submit")}
          </Button>
        </form>
      )}
    </AuthFrame>
  );
}
