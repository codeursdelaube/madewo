import Image from "next/image";
import Link from "next/link";
import { FEATURES, SOON } from "@/config/features";
import QRCode from "qrcode";
import { Counter } from "@/components/motion/Counter";
import { Reveal } from "@/components/motion/Reveal";
import { PAYMENT_METHODS, PLANS, formatXof } from "@/config/plans";
import type { Dictionary } from "@/lib/i18n";
import { CardShowcaseStatic } from "./card-showcase-layout";
import { LazyCardShowcase, LazyRoseBloom, LazyScanDemo } from "./LazyIslands";
import { RoseStatic } from "./RoseStatic";
import { SCAN_START, SCAN_TOTAL } from "./scan-constants";
import { ScanCounterStatic, ScanPhone } from "./ScanPhone";

function SectionHeading({
  eyebrow,
  title,
  text,
  id,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  id: string;
}) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2
        id={id}
        className="font-display mt-3 text-4xl leading-tight font-semibold text-primary md:text-5xl"
      >
        {title}
      </h2>
      <div className="gold-rule mx-auto mt-5 w-40" aria-hidden="true">
        <span className="text-xs">◆</span>
      </div>
      {text ? (
        <p className="mt-5 text-lg leading-relaxed text-base-content/80">
          {text}
        </p>
      ) : null}
    </Reveal>
  );
}

/* 2. Le sens du nom ------------------------------------------------------- */
export function MeaningSection({ t }: { t: Dictionary["meaning"] }) {
  return (
    <section
      className="cv-auto relative overflow-hidden bg-base-100 py-20 md:py-28"
      aria-labelledby="meaning-title"
    >
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-8 px-5 text-center md:flex-row md:text-left">
        <LazyRoseBloom
          className="size-40 shrink-0 md:size-56"
          fallback={<RoseStatic className="size-full opacity-0" />}
        />
        <Reveal>
          <p className="eyebrow">{t.eyebrow}</p>
          <h2
            id="meaning-title"
            className="font-display mt-3 text-3xl leading-snug font-semibold text-base-content md:text-4xl"
          >
            {t.line}
          </h2>
          <p className="mt-4 text-lg text-base-content/75">{t.sub}</p>
        </Reveal>
      </div>
      <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-4 px-5 md:mt-16 md:gap-8">
        {t.photos.map((photo, i) => (
          <Reveal key={photo.src} className={i % 2 ? "mt-10 md:mt-16" : ""}>
            <figure>
              <div className="rounded-[1.75rem] border border-accent/50 bg-base-100 p-1.5 shadow-xl shadow-primary/10 md:p-2">
                <Image
                  src={photo.src}
                  width={photo.width}
                  height={photo.height}
                  alt={photo.alt}
                  sizes="(min-width: 768px) 430px, 46vw"
                  className="aspect-[4/5] w-full rounded-[1.4rem] object-cover object-top"
                />
              </div>
              <figcaption className="mt-3 text-center text-[0.7rem] tracking-[0.12em] text-primary uppercase md:text-sm md:tracking-[0.2em]">
                {photo.caption}
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* 3. La carte qui fait parler --------------------------------------------- */
export function CardSection({ t }: { t: Dictionary["card"] }) {
  return (
    <section
      className="cv-auto relative overflow-hidden bg-base-200 py-20 md:py-28"
      aria-labelledby="card-title"
    >
      <RoseStatic className="pointer-events-none absolute -top-10 -right-12 w-44 opacity-25 blur-[2px] md:w-64" />
      <RoseStatic
        className="pointer-events-none absolute -bottom-12 -left-14 w-40 rotate-45 opacity-20 blur-[3px] md:w-56"
        leaves={false}
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 md:grid-cols-2 md:px-8">
        <div className="text-center md:text-left">
          <Reveal>
            <p className="eyebrow">{t.eyebrow}</p>
            <h2
              id="card-title"
              className="font-display mt-3 text-4xl leading-tight font-semibold text-primary md:text-5xl"
            >
              {t.title}
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-base-content/80">
              {t.text}
            </p>
          </Reveal>
        </div>
        <LazyCardShowcase t={t} fallback={<CardShowcaseStatic t={t} />} />
      </div>
    </section>
  );
}

/* 4. Comment ça marche ---------------------------------------------------- */
const STEP_ICONS = [
  // calendrier
  <path
    key="a"
    d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm7 8v4m-2-2h4"
  />,
  // étincelle IA
  <path
    key="b"
    d="M12 3l1.8 4.6L18 9.5l-4.2 1.9L12 16l-1.8-4.6L6 9.5l4.2-1.9L12 3Zm6 11 .9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9L18 14Z"
  />,
  // envoi
  <path key="c" d="M21 3 10 14M21 3l-7 18-4-7-7-4 18-7Z" />,
  // QR
  <path
    key="d"
    d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h2v2h-2v-2Zm4 0h2v2h-2v-2Zm-4 4h2v2h-2v-2Zm4 0h2v2h-2v-2Z"
  />,
];

export function HowItWorks({ t }: { t: Dictionary["how"] }) {
  return (
    <section
      className="cv-auto bg-base-100 py-20 md:py-28"
      aria-labelledby="how-title"
    >
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading id="how-title" eyebrow={t.eyebrow} title={t.title} />
        <ol className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.steps.map((step, i) => (
            <li key={step.title}>
              <Reveal
                delay={i * 0.12}
                className="relative h-full rounded-box border border-base-300 bg-base-100 p-6 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-content">
                    <svg
                      viewBox="0 0 24 24"
                      className="size-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {STEP_ICONS[i]}
                    </svg>
                  </span>
                  <span
                    className="font-display text-4xl font-bold text-accent"
                    aria-hidden="true"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="font-display mt-5 text-2xl font-semibold text-base-content">
                  <span className="sr-only">Étape {i + 1} : </span>
                  {step.title}
                </h3>
                <p className="mt-2 leading-relaxed text-base-content/75">
                  {step.text}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* 5. Le jour J ------------------------------------------------------------ */
export async function DayJSection({ t }: { t: Dictionary["dayJ"] }) {
  // Jeton de démonstration au format Madéwo (aucune donnée personnelle).
  const qrSvg = await QRCode.toString("MDW1.demo.k9x2.1.Q7fA2mXbT0cRk", {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 0,
    color: { dark: "#2B1A1D", light: "#FFFFFF" },
  });

  return (
    <section
      className="cv-auto relative overflow-hidden bg-base-200 py-20 md:py-28"
      aria-labelledby="dayj-title"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 md:grid-cols-2 md:px-8">
        <div className="order-2 md:order-1">
          <LazyScanDemo
            t={t}
            qrSvg={qrSvg}
            fallback={
              <div className="flex flex-col items-center" aria-hidden="true">
                <ScanPhone qrSvg={qrSvg} scanningLabel={t.scanning} />
                <ScanCounterStatic
                  count={SCAN_START}
                  total={SCAN_TOTAL}
                  label={t.counterLabel}
                  demoLabel={t.demoLabel}
                />
              </div>
            }
          />
        </div>
        <div className="order-1 text-center md:order-2 md:text-left">
          <Reveal>
            <p className="eyebrow">{t.eyebrow}</p>
            <h2
              id="dayj-title"
              className="font-display mt-3 text-4xl leading-tight font-semibold text-primary md:text-5xl"
            >
              {t.title}
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-base-content/80">
              {t.text}
            </p>
          </Reveal>
          <ul className="mt-8 space-y-4 text-left">
            {t.points.map((p, i) => (
              <li key={p}>
                <Reveal
                  delay={0.1 + i * 0.1}
                  className="flex items-start gap-3"
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-success text-success-content">
                    <svg
                      viewBox="0 0 24 24"
                      className="size-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12.5 10 17 19 7" />
                    </svg>
                  </span>
                  <span className="text-base-content/85">{p}</span>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* 6. Fonctionnalités ------------------------------------------------------ */
const FEATURE_ICONS: Record<string, React.ReactNode> = {
  rsvp: <path d="M9 12l2 2 4-4M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" />,
  tables: (
    <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  ),
  pot: (
    <path d="M12 21s-7-4.4-9.3-9A5.3 5.3 0 0 1 12 6.5 5.3 5.3 0 0 1 21.3 12C19 16.6 12 21 12 21Z" />
  ),
  budget: <path d="M4 7h16v12H4V7Zm0 4h16M8 3h8v4H8V3Zm8 12h1" />,
  album: (
    <path d="M4 5h16v14H4V5Zm0 10 4-4 4 4 3-3 5 5M15 9.5a1.5 1.5 0 1 0 0-.01" />
  ),
  wall: <path d="M4 5h16v11H8l-4 4V5Zm4 4h8M8 12h5" />,
};

export function Features({ t }: { t: Dictionary["features"] }) {
  return (
    <section
      id="fonctionnalites"
      className="cv-auto bg-base-100 py-20 md:py-28"
      aria-labelledby="features-title"
    >
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          id="features-title"
          eyebrow={t.eyebrow}
          title={t.title}
        />
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {t.items.map((f, i) => (
            <li key={f.key}>
              <Reveal
                delay={(i % 3) * 0.1}
                className="group h-full rounded-box border border-base-300 bg-base-200/60 p-6 transition-colors hover:border-accent"
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-base-100 text-secondary shadow-sm ring-1 ring-accent/40">
                  <svg
                    viewBox="0 0 24 24"
                    className="size-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {FEATURE_ICONS[f.key]}
                  </svg>
                </span>
                <h3 className="font-display mt-5 text-2xl font-semibold">
                  {f.title}
                  {f.key === "pot" && !FEATURES.pot ? (
                    <span className="badge badge-accent badge-sm ml-2 align-middle font-sans">
                      {SOON}
                    </span>
                  ) : null}
                </h3>
                <p className="mt-2 leading-relaxed text-base-content/75">
                  {f.text}
                </p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* 7. Tarifs --------------------------------------------------------------- */
export function Pricing({
  t,
  headingLevel = 2,
}: {
  t: Dictionary["pricing"];
  headingLevel?: 1 | 2;
}) {
  const Title = headingLevel === 1 ? "h1" : "h2";
  return (
    <section
      className="cv-auto relative overflow-hidden bg-base-200 py-20 md:py-28"
      aria-labelledby="pricing-title"
    >
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{t.eyebrow}</p>
          <Title
            id="pricing-title"
            className="font-display mt-3 text-4xl leading-tight font-semibold text-primary md:text-5xl"
          >
            {t.title}
          </Title>
          <div className="gold-rule mx-auto mt-5 w-40" aria-hidden="true">
            <span className="text-xs">◆</span>
          </div>
          <p className="mt-5 text-lg leading-relaxed text-base-content/80">
            {t.subtitle}
          </p>
        </Reveal>

        <ul className="mt-14 grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((plan, i) => (
            <li key={plan.key}>
              <Reveal
                delay={i * 0.1}
                className={`relative flex h-full flex-col rounded-box border bg-base-100 p-7 ${
                  plan.highlighted
                    ? "border-secondary shadow-xl shadow-secondary/10 lg:-translate-y-3"
                    : "border-base-300 shadow-sm"
                }`}
              >
                {plan.highlighted ? (
                  <span className="badge badge-secondary absolute -top-3 left-1/2 -translate-x-1/2 font-semibold">
                    {t.recommended}
                  </span>
                ) : null}
                <h3 className="font-display text-3xl font-semibold text-primary">
                  {plan.name}
                </h3>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-bold">
                    {plan.price === 0 ? (
                      "0"
                    ) : (
                      <Counter
                        to={plan.price}
                        from={Math.round(plan.price * 0.6)}
                        duration={1.2}
                      />
                    )}
                  </span>
                  <span className="text-sm font-semibold">FCFA</span>
                </p>
                <p className="text-sm text-base-content/70">
                  {plan.price === 0 ? t.noPayment : t.perEvent}
                </p>
                <ul className="mt-6 space-y-2.5 text-sm">
                  <li className="font-semibold">{t.guests(plan.guestLimit)}</li>
                  <li className="font-semibold">
                    {plan.aiGenerations ? t.ai(plan.aiGenerations) : t.noAi}
                  </li>
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <span className="text-accent" aria-hidden="true">
                        ◆
                      </span>
                      <span className="text-base-content/85">
                        {f}
                        {/cagnotte/i.test(f) && !FEATURES.pot
                          ? ` (${SOON})`
                          : ""}
                      </span>
                    </li>
                  ))}
                </ul>
                <Link
                  prefetch={false}
                  href={`/evenements/nouveau?forfait=${plan.key.toLowerCase()}`}
                  className={`btn mt-8 rounded-full ${plan.highlighted ? "btn-secondary" : "btn-outline btn-primary"}`}
                  aria-label={`${plan.price ? t.choose : t.startFree} ${plan.name}, ${plan.price ? formatXof(plan.price) : t.free}`}
                >
                  {plan.price ? `${t.choose} ${plan.name}` : t.startFree}
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>

        <Reveal className="mt-12 text-center">
          <p className="text-sm font-semibold text-base-content/80">
            {t.methods}
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {PAYMENT_METHODS.map((m) => (
              <li
                key={m}
                className="badge badge-lg border-accent/50 bg-base-100 font-medium"
              >
                {m}
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-5 max-w-2xl text-sm text-base-content/70">
            {t.note}
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* 8. FAQ ------------------------------------------------------------------ */
export function Faq({
  t,
  limit,
  headingLevel = 2,
}: {
  t: Dictionary["faq"];
  limit?: number;
  headingLevel?: 1 | 2;
}) {
  const items = limit ? t.items.slice(0, limit) : t.items;
  const Title = headingLevel === 1 ? "h1" : "h2";
  return (
    <section
      className="cv-auto bg-base-100 py-20 md:py-28"
      aria-labelledby="faq-title"
    >
      <div className="mx-auto max-w-3xl px-5 md:px-8">
        <Reveal className="text-center">
          <p className="eyebrow">{t.eyebrow}</p>
          <Title
            id="faq-title"
            className="font-display mt-3 text-4xl leading-tight font-semibold text-primary md:text-5xl"
          >
            {t.title}
          </Title>
        </Reveal>
        <div className="mt-12 space-y-3">
          {items.map((item) => (
            <details
              key={item.q}
              className="collapse collapse-plus rounded-box border border-base-300 bg-base-200/50"
            >
              <summary className="collapse-title font-display pr-12 text-xl font-semibold">
                {item.q}
              </summary>
              <div className="collapse-content leading-relaxed text-base-content/80">
                <p>{item.a}</p>
              </div>
            </details>
          ))}
        </div>
        {limit && t.items.length > limit ? (
          <p className="mt-8 text-center">
            <Link
              href={t.moreHref}
              className="link link-secondary font-semibold"
            >
              {t.more}
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
}

/* 9. Appel final ---------------------------------------------------------- */
export function FinalCta({ t }: { t: Dictionary["finalCta"] }) {
  return (
    <section
      className="cv-auto relative isolate overflow-hidden bg-primary py-24 text-primary-content md:py-32"
      aria-labelledby="final-title"
    >
      <RoseStatic className="pointer-events-none absolute -top-16 -left-16 -z-10 w-56 opacity-60 md:w-80" />
      <RoseStatic className="pointer-events-none absolute -right-20 -bottom-20 -z-10 w-64 -rotate-12 opacity-50 md:w-96" />
      <RoseStatic
        className="pointer-events-none absolute top-10 right-[18%] -z-10 hidden w-20 rotate-12 opacity-40 blur-[2px] md:block"
        leaves={false}
      />
      <div className="mx-auto max-w-3xl px-5 text-center">
        <Reveal>
          <p
            className="font-script text-5xl text-gold-soft md:text-6xl"
            aria-hidden="true"
          >
            Madéwo
          </p>
          <h2
            id="final-title"
            className="font-display mt-4 text-4xl leading-tight font-semibold md:text-5xl"
          >
            {t.title}
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-primary-content/85">
            {t.text}
          </p>
          <Link
            href="/evenements/nouveau"
            prefetch={false}
            className="btn btn-lg mt-10 rounded-full border-none bg-base-100 px-10 text-primary hover:bg-blush"
          >
            {t.cta}
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
