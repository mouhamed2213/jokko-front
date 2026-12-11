import { motion, useScroll, useSpring } from "framer-motion";
import { ArrowRight, Mail, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Photo from "../components/public/Photo";
import Receipt from "../components/public/Receipt";
import Reveal from "../components/public/Reveal";
import { faqs, features, paymentMethods, sectors, workflow } from "../data/publicContent";
import { images } from "../data/publicImages";
import { plans, type BillingCycle } from "../data/plans";
import { LEGAL_INFO } from "../data/legalInfo";

const Dot = () => <span className="-ml-[0.04em] text-sun">.</span>;
const Eyebrow = ({ children, dark = false }: { children: string; dark?: boolean }) => (
  <p className={`inline-flex items-center gap-2 text-sm font-medium ${dark ? "text-sun" : "text-jokko-deep"}`}>
    <span className={`h-2 w-2 rounded-full ${dark ? "bg-sun" : "bg-jokko"}`} /> {children}
  </p>
);
const h2 = "text-3xl font-bold leading-[1.08] tracking-[-0.03em] sm:text-5xl";

/** Grande courbe du « j » de la marque, utilisée comme motif graphique. */
const Curve = ({ className = "" }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 200 200" className={`pointer-events-none overflow-visible ${className}`}>
    <path d="M120 10V120A70 70 0 0 1 50 190H40" fill="none" stroke="currentColor" strokeWidth="46" strokeLinecap="round" />
  </svg>
);

export default function LandingPage() {
  const navigate = useNavigate();

  // Ligne de progression de la section « journée »
  const dayRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: dayRef, offset: ["start 75%", "end 70%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });

  const [activeSector, setActiveSector] = useState(0);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("MONTHLY");
  const isAnnual = billingCycle === "ANNUAL";

  return (
    <div className="text-ink">
      {/* ─── HERO ─── */}
      <section className="relative overflow-hidden">
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 pb-14 pt-8 sm:gap-12 sm:px-8 sm:pb-20 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:pb-24 lg:pt-16">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-medium text-ink/70 sm:text-sm">
              <span className="h-2 w-2 shrink-0 rounded-full bg-sun" /> Gestion commerciale · Sénégal & zone UEMOA (FCFA)
            </p>
            <h1 className="mt-4 text-3xl font-bold leading-[1.05] tracking-[-0.035em] sm:mt-5 sm:text-5xl lg:text-6xl">
              Votre commerce mérite une gestion <span className="text-jokko">plus claire</span><Dot />
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-ink/70 sm:mt-6 sm:text-lg sm:leading-8">
              Ventes, scan code-barres, stock, caisse, factures proforma et réapprovisionnements : tout votre commerce dans un seul espace, sur ordinateur comme sur téléphone.
            </p>
            <div className="mt-7 flex flex-col items-stretch gap-4 sm:mt-8 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="group inline-flex w-full items-center justify-center gap-3 rounded-xl bg-jokko py-3.5 pl-6 pr-4 text-sm font-semibold text-white transition-colors hover:bg-jokko-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-jokko focus-visible:ring-offset-2 focus-visible:ring-offset-cream sm:w-auto"
              >
                Créer mon compte gratuitement
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sun text-ink transition-transform group-hover:translate-x-0.5">
                  <ArrowRight size={15} />
                </span>
              </button>
              <a
                href="#features"
                className="text-center text-sm font-semibold text-ink underline decoration-sun decoration-2 underline-offset-[6px] transition-colors hover:text-jokko-deep sm:text-left"
              >
                Découvrir les fonctionnalités
              </a>
            </div>
            <p className="mt-5 text-xs font-medium text-ink/55 sm:mt-6">
              Forfait gratuit disponible · Installable sur téléphone et PC · Sans carte bancaire
            </p>
          </div>

          <div className="relative mx-auto h-[23rem] w-full max-w-md sm:h-[30rem] sm:max-w-xl lg:h-[31rem] lg:max-w-none">
            <div className="absolute inset-y-0 right-0 w-[86%] sm:w-[84%]">
              <Photo src={images.hero} className="h-full w-full rounded-3xl rounded-bl-[3.5rem] sm:rounded-bl-[5rem]" />
            </div>
            <Receipt className="absolute bottom-2 left-0 w-[14.5rem] max-w-[78%] -rotate-2 sm:left-2 sm:w-[18.5rem]" />
          </div>
        </div>
      </section>

      {/* ─── REPÈRES TERRAIN (statique, sobre) ─── */}
      <div className="border-y border-white/10 bg-ink py-5 text-white" aria-label="Points clés">
        <ul className="mx-auto grid max-w-7xl grid-cols-1 gap-x-6 gap-y-2.5 px-5 text-xs font-medium text-white/85 sm:grid-cols-2 sm:gap-y-3 sm:px-8 lg:grid-cols-4 lg:text-sm">
          <li className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sun" />
            Zone UEMOA · Tarifs en FCFA
          </li>
          <li className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sun" />
            Espèces, Wave & Orange Money
          </li>
          <li className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sun" />
            Scan code-barres caméra & douchette
          </li>
          <li className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sun" />
            Application installable (PWA)
          </li>
        </ul>
      </div>

      {/* ─── SECTEURS ─── */}
      <section id="secteurs" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 lg:py-32">
        <Reveal className="max-w-3xl">
          <Eyebrow>Pour qui</Eyebrow>
          <h2 className={`mt-4 ${h2}`}>Votre façon de vendre, pas l'inverse<Dot /></h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-ink/70 sm:mt-5 sm:leading-8">Petite boutique, officine ou plusieurs points de vente : Jokko Business s'ajuste à votre activité.</p>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-3 sm:mt-14 sm:grid-cols-2 lg:flex lg:h-[30rem] lg:flex-row">
          {sectors.map(({ name, icon: Icon, image, text }, i) => {
            const active = activeSector === i;
            return (
              <article
                key={name}
                tabIndex={0}
                onClick={() => setActiveSector(i)}
                onMouseEnter={() => setActiveSector(i)}
                onFocus={() => setActiveSector(i)}
                className={`group relative min-w-0 cursor-pointer overflow-hidden rounded-[1.5rem] text-white outline-none transition-[flex-grow] duration-500 ease-out focus-visible:ring-2 focus-visible:ring-jokko focus-visible:ring-offset-2 focus-visible:ring-offset-cream sm:rounded-[1.75rem] lg:flex-1 ${active ? "lg:grow-[3.4]" : ""}`}
              >
                <Photo src={image} tone="ink" className="h-56 w-full sm:h-64 lg:absolute lg:inset-0 lg:h-full">
                  <div className="absolute inset-0 -z-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
                </Photo>
                <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-6">
                  <Icon size={22} className="mb-3 text-sun" />
                  <h3 className="text-xl font-extrabold tracking-tight lg:hidden">{name}</h3>
                  <p className="mt-1 text-sm leading-6 text-white/85 lg:hidden">{text}</p>
                  {/* Bureau : nom vertical quand replié, détail quand déplié */}
                  <h3 className={`hidden text-xl font-extrabold tracking-tight transition-opacity duration-300 lg:block ${active ? "opacity-100" : "opacity-0"}`}>{name}</h3>
                  <p className={`mt-1 hidden max-w-sm text-sm leading-6 text-white/85 transition-opacity duration-300 lg:block ${active ? "opacity-100 delay-150" : "opacity-0"}`}>{text}</p>
                  <span aria-hidden className={`absolute bottom-6 left-6 hidden rotate-180 whitespace-nowrap text-base font-extrabold tracking-tight transition-opacity duration-300 [writing-mode:vertical-rl] lg:block ${active ? "opacity-0" : "opacity-100"}`}>
                    {name}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ─── MODULES ─── */}
      <section id="features" className="bg-paper">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:gap-12 sm:px-8 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:py-32">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Eyebrow>Fonctionnalités</Eyebrow>
            <h2 className={`mt-4 ${h2}`}>Tout ce qu'il faut pour tenir sa boutique<Dot /></h2>
            <p className="mt-5 max-w-md text-base leading-8 text-ink/70">Huit modules reliés entre eux : une vente met à jour le stock et la caisse, et s'ajoute à l'historique du client.</p>
            <Link to="/help" className="mt-8 inline-flex items-center gap-2 text-sm font-extrabold underline decoration-sun decoration-[3px] underline-offset-[6px] hover:text-jokko">
              Lire les guides d'utilisation <ArrowRight size={16} />
            </Link>
          </div>

          <ol className="border-b border-ink/15">
            {features.map(({ title, description, points }, i) => (
              <Reveal key={title}>
                <li className="group grid gap-x-8 gap-y-3 border-t border-ink/15 py-8 transition-colors hover:bg-cream/70 sm:grid-cols-[3.5rem_1fr] sm:px-4">
                  <span className="text-sm font-semibold tabular-nums text-jokko">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-xl font-bold tracking-[-0.02em] sm:text-2xl">{title}</h3>
                    <p className="mt-1 text-base text-ink/65">{description}</p>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {points.map((p) => (
                        <li key={p} className="rounded-lg border border-ink/12 bg-cream/60 px-3 py-1.5 text-xs font-medium text-ink/80">{p}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ─── UNE JOURNÉE ─── */}
      <section ref={dayRef} className="relative overflow-hidden bg-ink py-16 text-white sm:py-24 lg:py-32">
        <Curve className="absolute -right-32 top-10 h-[40rem] w-[40rem] text-white/[0.04]" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal className="max-w-3xl">
            <Eyebrow dark>Une journée avec Jokko</Eyebrow>
            <h2 className={`mt-4 ${h2}`}>Du matin au soir, chaque mouvement est tracé<Dot /></h2>
          </Reveal>

          <div className="relative mt-12 sm:mt-16">
            <div className="absolute left-0 right-0 top-[1.15rem] hidden h-px bg-white/15 lg:block" />
            <motion.div style={{ scaleX: progress }} className="absolute left-0 right-0 top-[1.15rem] hidden h-px origin-left bg-sun lg:block" />
            <ol className="grid gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-4 lg:gap-8">
              {workflow.map(({ time, title, text }, i) => (
                <Reveal key={title} delay={i * 0.08}>
                  <li>
                    <span className="relative z-10 flex h-9 w-9 items-center justify-center rounded-xl bg-sun text-xs font-bold tabular-nums text-ink">{i + 1}</span>
                    <p className="mt-5 text-xs font-medium text-sun/90">{time}</p>
                    <h3 className="mt-1.5 text-xl font-bold tracking-[-0.02em] sm:text-2xl">{title}</h3>
                    <p className="mt-2.5 text-sm leading-7 text-white/75">{text}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ─── PAIEMENTS ─── */}
      <section className="relative overflow-hidden bg-jokko py-16 text-white sm:py-24 lg:py-32">
        <Curve className="absolute -bottom-24 -left-20 h-[34rem] w-[34rem] text-white/[0.08]" />
        <div className="relative mx-auto grid max-w-7xl items-end gap-8 px-5 sm:gap-12 sm:px-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <Eyebrow dark>Moyens de paiement</Eyebrow>
            <ul className="mt-5 text-3xl font-bold leading-[1.08] tracking-[-0.035em] sm:mt-6 sm:text-5xl lg:text-6xl">
              {paymentMethods.slice(0, 4).map((m, i) => (
                <Reveal key={m} delay={i * 0.07}><li className={i % 2 ? "text-white/60" : ""}>{m}<Dot /></li></Reveal>
              ))}
            </ul>
          </div>
          <Reveal delay={0.15}>
            <p className="max-w-md text-base leading-7 text-white/85 sm:text-lg sm:leading-8">
              Chaque encaissement et chaque décaissement est classé par moyen de paiement. À la fermeture de la caisse, l'écart physique est calculé automatiquement et le bilan est prêt à partager.
            </p>
            <p className="mt-5 text-sm font-medium text-sun">Installable en 1 clic · ordinateur, tablette et smartphone</p>
          </Reveal>
        </div>
      </section>

      {/* ─── FORMULES ─── */}
      <section id="pricing" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 lg:py-32">
        <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Eyebrow>Nos formules</Eyebrow>
            <h2 className={`mt-4 ${h2}`}>Commencez gratuitement, grandissez à votre rythme<Dot /></h2>
          </div>
          <div className="flex flex-col items-start gap-3 lg:items-end">
            <div className="inline-flex max-w-full flex-wrap items-center rounded-xl border border-ink/15 bg-paper p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setBillingCycle("MONTHLY")}
                className={`rounded-lg px-3.5 py-2 transition-colors sm:px-4 ${!isAnnual ? "bg-ink text-white" : "text-ink/70 hover:text-ink"}`}
              >
                Mensuel
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("ANNUAL")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition-colors sm:px-4 ${isAnnual ? "bg-jokko text-white" : "text-ink/70 hover:text-ink"}`}
              >
                Annuel
                <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${isAnnual ? "bg-sun text-ink" : "bg-jokko/12 text-jokko-deep"}`}>
                  2 mois offerts
                </span>
              </button>
            </div>
            <p className="max-w-xs text-xs font-medium text-ink/65 lg:text-right">14 jours d'essai sur les formules payantes · Tarifs en FCFA</p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-4 sm:mt-14 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan, i) => (
            <Reveal key={plan.id} delay={i * 0.06} className="h-full">
              <article className={`flex h-full flex-col rounded-2xl p-5 sm:p-6 ${plan.highlighted ? "bg-jokko text-white" : "border border-ink/12 bg-paper"}`}>
                <p className={`min-h-6 text-xs font-medium ${plan.highlighted ? "text-sun" : "text-jokko-deep"}`}>{plan.eyebrow}</p>
                <h3 className="mt-2 text-2xl font-bold tracking-tight">{plan.name}</h3>
                <p className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-3xl font-bold tabular-nums tracking-[-0.03em] sm:text-4xl">
                    {isAnnual && plan.annualPrice > 0 ? plan.annualPriceFormatted : plan.price}
                  </span>
                  <span className={`text-xs font-medium ${plan.highlighted ? "text-white/75" : "text-ink/55"}`}>
                    {plan.annualPrice === 0 ? "FCFA" : isAnnual ? "FCFA / an" : "FCFA / mois"}
                  </span>
                </p>
                {isAnnual && plan.annualPrice > 0 && (
                  <p className={`mt-2 text-xs font-semibold tabular-nums ${plan.highlighted ? "text-sun" : "text-jokko-deep"}`}>
                    Économisez {plan.annualSavingsFormatted} FCFA (2 mois offerts)
                  </p>
                )}
                <ul className="mt-6 flex-1 space-y-2.5 border-t border-current/15 pt-5">
                  {plan.features.slice(0, 4).map((f) => (
                    <li key={f} className={`flex items-start gap-2.5 text-sm leading-6 ${plan.highlighted ? "text-white/90" : "text-ink/75"}`}>
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sun" />{f}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => navigate(`/register?plan=${plan.id}`)}
                  className={`mt-7 inline-flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 ${plan.highlighted ? "bg-white text-jokko-deep hover:bg-cream focus-visible:ring-offset-jokko" : "bg-ink text-white hover:bg-jokko-deep focus-visible:ring-offset-paper"}`}
                >
                  {plan.action} <ArrowRight size={15} />
                </button>
              </article>
            </Reveal>
          ))}
        </div>
        <p className="mt-8 text-sm">
          <Link to="/tarifs" className="font-extrabold underline decoration-sun decoration-[3px] underline-offset-[6px] hover:text-jokko">Voir le détail des formules</Link>
        </p>
      </section>

      {/* ─── FAQ ─── */}
      <section id="faq" className="bg-paper">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:gap-12 sm:px-8 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:py-32">
          <div>
            <Eyebrow>Questions fréquentes</Eyebrow>
            <h2 className={`mt-4 ${h2}`}>Avant de vous lancer<Dot /></h2>
            <Link to="/contact" className="mt-6 inline-flex items-center gap-2 text-sm font-extrabold underline decoration-sun decoration-[3px] underline-offset-[6px] hover:text-jokko sm:mt-8">
              Une autre question ? Écrivez-nous <ArrowRight size={16} />
            </Link>
          </div>
          <div className="border-b border-ink/15">
            {faqs.map(({ q, a }) => (
              <details key={q} className="group border-t border-ink/15 py-5 sm:py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-extrabold tracking-tight marker:hidden sm:gap-6 sm:text-lg [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus size={20} className="shrink-0 text-jokko transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-ink/70 sm:mt-4 sm:text-base sm:leading-8">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ─── APPEL À L'ACTION ─── */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <Photo src={images.cta} tone="ink" className="rounded-2xl text-white sm:rounded-3xl">
          <Curve className="absolute -bottom-16 right-8 h-[26rem] w-[26rem] text-white/10" />
          <div className="relative px-5 py-12 sm:px-14 sm:py-20">
            <h2 className="max-w-3xl text-3xl font-bold leading-[1.06] tracking-[-0.03em] sm:text-5xl">
              Prêt à y voir plus clair<span className="text-sun">&nbsp;?</span>
            </h2>
            <p className="mt-4 max-w-lg text-base leading-7 text-white/80 sm:mt-5">
              Créez votre compte gratuitement et commencez à suivre vos ventes, stocks et encaissements dès aujourd'hui.
            </p>
            <div className="mt-7 flex flex-col items-stretch gap-3 sm:mt-8 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sun px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-white sm:w-auto"
              >
                Démarrer gratuitement <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => navigate("/contact")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/35 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 sm:w-auto"
              >
                <Mail size={15} /> Nous contacter
              </button>
            </div>
            <p className="mt-5 text-xs text-white/70">
              Besoin d'aide ? Appelez-nous au{" "}
              <a
                href={`tel:${LEGAL_INFO.publisher.phones[0].replace(/\s+/g, "")}`}
                className="font-semibold text-white underline underline-offset-4 hover:text-sun"
              >
                {LEGAL_INFO.publisher.phones[0]}
              </a>
            </p>
          </div>
        </Photo>
      </section>
    </div>
  );
}
