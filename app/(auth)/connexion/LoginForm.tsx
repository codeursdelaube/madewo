"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { COUNTRY_CODES, toE164 } from "@/lib/phone";

type Step = "phone" | "code" | "email-sent";

const emailSchema = z.email("Adresse e-mail invalide");
const codeSchema = z.string().regex(/^\d{6}$/, "Le code contient 6 chiffres");

/** N'accepte que des chemins internes pour la redirection après connexion. */
function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/tableau-de-bord";
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("suite"));
  const [step, setStep] = useState<Step>("phone");
  const [country, setCountry] = useState<string>(COUNTRY_CODES[0].code);
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(
    params.get("erreur") ? "La connexion a échoué. Réessayez." : null,
  );
  const [pending, startTransition] = useTransition();

  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

  function callbackUrl() {
    return `${window.location.origin}/auth/callback?suite=${encodeURIComponent(next)}`;
  }

  function sendSms(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const normalized = toE164(phoneInput, country);
    if (!normalized) {
      setError("Numéro de téléphone invalide.");
      return;
    }
    startTransition(async () => {
      const { error } = await createClient().auth.signInWithOtp({
        phone: normalized,
      });
      if (error) {
        setError(
          "Impossible d'envoyer le SMS. Vérifiez le numéro et réessayez.",
        );
        return;
      }
      setPhone(normalized);
      setStep("code");
    });
  }

  function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = codeSchema.safeParse(code.trim());
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    startTransition(async () => {
      const { error } = await createClient().auth.verifyOtp({
        phone,
        token: parsed.data,
        type: "sms",
      });
      if (error) {
        setError("Code incorrect ou expiré.");
        return;
      }
      router.replace(next);
      router.refresh();
    });
  }

  function signInWithGoogle() {
    setError(null);
    startTransition(async () => {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl() },
      });
      if (error) setError("Connexion Google indisponible pour le moment.");
    });
  }

  function sendEmailLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    startTransition(async () => {
      const { error } = await createClient().auth.signInWithOtp({
        email: parsed.data,
        options: { emailRedirectTo: callbackUrl() },
      });
      if (error) {
        setError("Impossible d'envoyer l'e-mail. Réessayez.");
        return;
      }
      setStep("email-sent");
    });
  }

  if (!configured) {
    return (
      <div role="alert" className="alert alert-warning mt-6 text-sm">
        Supabase n&apos;est pas encore configuré (variables
        NEXT_PUBLIC_SUPABASE_* manquantes).
      </div>
    );
  }

  return (
    <div className="mt-6">
      {error ? (
        <div role="alert" className="alert alert-error mb-4 py-2 text-sm">
          {error}
        </div>
      ) : null}

      {step === "phone" && (
        <>
          <form onSubmit={sendSms} className="space-y-3" noValidate>
            <label className="block text-sm font-medium" htmlFor="phone">
              Numéro de téléphone
            </label>
            <div className="join w-full">
              <select
                aria-label="Indicatif du pays"
                className="select join-item w-28 shrink-0"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} {c.label}
                  </option>
                ))}
              </select>
              <input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="90 12 34 56"
                className="input join-item w-full"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              className="btn btn-secondary w-full rounded-full"
              disabled={pending}
            >
              {pending ? (
                <span className="loading loading-spinner loading-sm" />
              ) : null}
              Recevoir un code par SMS
            </button>
          </form>

          <div className="divider text-xs text-base-content/60">ou</div>

          <button
            type="button"
            className="btn btn-outline w-full rounded-full"
            onClick={signInWithGoogle}
            disabled={pending}
          >
            <GoogleIcon />
            Continuer avec Google
          </button>

          <form onSubmit={sendEmailLink} className="mt-3 space-y-3" noValidate>
            <label className="sr-only" htmlFor="email">
              Adresse e-mail
            </label>
            <div className="join w-full">
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="vous@exemple.com"
                className="input join-item w-full"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary join-item"
                disabled={pending}
              >
                Lien
              </button>
            </div>
          </form>
        </>
      )}

      {step === "code" && (
        <form onSubmit={verifyCode} className="space-y-3" noValidate>
          <p className="text-sm text-base-content/80">
            Code envoyé au <strong>{phone}</strong>.
          </p>
          <label className="block text-sm font-medium" htmlFor="code">
            Code à 6 chiffres
          </label>
          <input
            id="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="input w-full text-center text-2xl tracking-[0.5em]"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            autoFocus
          />
          <button
            type="submit"
            className="btn btn-secondary w-full rounded-full"
            disabled={pending}
          >
            {pending ? (
              <span className="loading loading-spinner loading-sm" />
            ) : null}
            Valider
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm w-full"
            onClick={() => setStep("phone")}
          >
            Changer de numéro
          </button>
        </form>
      )}

      {step === "email-sent" && (
        <div role="status" className="alert alert-success text-sm">
          Un lien de connexion vous a été envoyé à {email}. Ouvrez-le sur ce
          téléphone.
        </div>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z"
      />
    </svg>
  );
}
