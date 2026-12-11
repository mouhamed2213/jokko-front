import { Link } from "react-router-dom";
import { LEGAL_INFO } from "../data/legalInfo";

export default function LegalNoticePage() {
  const { publisher, hosts, appName, siteUrl, lastUpdated } = LEGAL_INFO;

  return (
    <section className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14 lg:py-20">
      <div className="mb-8 border-b border-ink/10 pb-6 sm:mb-10 sm:pb-8">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-jokko">
          Informations réglementaires
        </p>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Mentions légales
        </h1>
        <p className="mt-3 text-sm text-ink/60">
          Dernière mise à jour : {lastUpdated}
        </p>
      </div>

      <div className="space-y-10 text-sm leading-7 text-ink/80">
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">1. Éditeur du site</h2>
          <p>
            Le site <strong>{siteUrl}</strong> et l'application SaaS{" "}
            <strong>{appName}</strong> sont édités par :
          </p>
          <div className="rounded-2xl border border-ink/10 bg-white p-5 space-y-1.5">
            <p>
              <strong>Éditeur & Directeur de publication :</strong>{" "}
              {publisher.fullName}
            </p>
            <p>
              <strong>Statut :</strong> {publisher.statusLabel}
            </p>
            <p>
              <strong>Localisation :</strong> {publisher.publicLocation}
            </p>
            <p>
              <strong>Email :</strong>{" "}
              <a
                href={`mailto:${publisher.email}`}
                className="break-all font-medium text-jokko hover:underline"
              >
                {publisher.email}
              </a>
            </p>
            <p>
              <strong>Téléphone :</strong> {publisher.phones.join(" / ")}
            </p>
            {publisher.ninea && (
              <p>
                <strong>NINEA :</strong> {publisher.ninea}
              </p>
            )}
            {publisher.rccm && (
              <p>
                <strong>RCCM :</strong> {publisher.rccm}
              </p>
            )}
            {publisher.cdpReceipt && (
              <p>
                <strong>Déclaration CDP :</strong> {publisher.cdpReceipt}
              </p>
            )}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            2. Hébergement et infrastructure technique
          </h2>
          <p>
            L'application {appName} s'appuie sur les prestataires d'hébergement
            suivants :
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {hosts.map((host) => (
              <div
                key={host.name}
                className="rounded-2xl border border-ink/10 bg-white p-4 space-y-1"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-jokko">
                  {host.role}
                </p>
                <p className="font-bold text-ink">{host.name}</p>
                <p className="text-xs text-ink/65">{host.location}</p>
                <a
                  href={host.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block break-all pt-1 text-xs font-medium text-jokko hover:underline"
                >
                  {host.website}
                </a>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            3. Propriété intellectuelle
          </h2>
          <p>
            L'ensemble des éléments composant {appName} (marque, logo, textes,
            interfaces graphiques, code source, fonctionnalités et documentation)
            est la propriété exclusive de son éditeur, sauf mention contraire.
            Toute reproduction, représentation ou réutilisation sans autorisation
            écrite préalable est interdite.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">4. Responsabilité</h2>
          <p>
            L'éditeur met tout en œuvre pour assurer la disponibilité et la
            fiabilité du service, mais ne saurait être tenu responsable des
            interruptions liées aux réseaux de télécommunication ou à des
            opérations de maintenance. Les données commerciales enregistrées dans
            l'application relèvent de la responsabilité de chaque commerçant
            utilisateur.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            5. Données personnelles et conditions d'utilisation
          </h2>
          <p>
            Pour en savoir plus sur la gestion de vos données personnelles et les
            règles d'utilisation du service, consultez notre{" "}
            <Link
              to="/confidentialite"
              className="font-semibold text-jokko hover:underline"
            >
              Politique de confidentialité
            </Link>{" "}
            ainsi que nos{" "}
            <Link to="/cgu" className="font-semibold text-jokko hover:underline">
              Conditions Générales d'Utilisation (CGU)
            </Link>
            .
          </p>
        </section>
      </div>
    </section>
  );
}
