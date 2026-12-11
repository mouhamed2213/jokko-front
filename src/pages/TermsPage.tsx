import { Link } from "react-router-dom";
import { LEGAL_INFO } from "../data/legalInfo";

export default function TermsPage() {
  const { publisher, appName, lastUpdated } = LEGAL_INFO;

  return (
    <section className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14 lg:py-20">
      <div className="mb-8 border-b border-ink/10 pb-6 sm:mb-10 sm:pb-8">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-jokko">
          Cadre d'utilisation
        </p>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Conditions Générales d'Utilisation (CGU)
        </h1>
        <p className="mt-3 text-sm text-ink/60">
          Dernière mise à jour : {lastUpdated}
        </p>
      </div>

      <div className="space-y-10 text-sm leading-7 text-ink/80">
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">1. Objet</h2>
          <p>
            Les présentes Conditions Générales d'Utilisation (CGU) définissent
            les règles d'accès et d'utilisation de l'application{" "}
            <strong>{appName}</strong>, éditée par{" "}
            <strong>{publisher.fullName}</strong> ({publisher.statusLabel}). En
            créant un compte ou en utilisant le service, l'utilisateur accepte
            sans réserve les présentes CGU.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            2. Description du service
          </h2>
          <p>
            {appName} est un outil de gestion commerciale en ligne permettant aux
            commerçants de suivre leurs produits, stocks, ventes, factures,
            clients, fournisseurs, encaissements de caisse et indicateurs
            d'activité.
          </p>
          <p>
            Les fonctionnalités disponibles dépendent de la formule choisie
            (Gratuit, Starter, Pro ou Signature), détaillée sur la page{" "}
            <Link
              to="/tarifs"
              className="font-semibold text-jokko hover:underline"
            >
              Tarifs
            </Link>
            .
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            3. Compte utilisateur et sécurité
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              L'utilisateur s'engage à fournir des informations exactes lors de
              l'inscription et à maintenir la confidentialité de ses identifiants
              de connexion.
            </li>
            <li>
              L'administrateur d'une boutique est responsable des accès et
              actions effectués par les comptes employés qu'il crée dans son
              espace.
            </li>
            <li>
              En cas de suspicion d'accès non autorisé, l'utilisateur doit nous
              contacter immédiatement à{" "}
              <a
                href={`mailto:${publisher.email}`}
                className="break-all font-medium text-jokko hover:underline"
              >
                {publisher.email}
              </a>
              .
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            4. Propriété des données et obligations du commerçant
          </h2>
          <p>
            Toutes les données commerciales saisies dans {appName} restent la{" "}
            <strong>propriété exclusive du commerçant</strong>. Quel que soit
            votre forfait, vous pouvez télécharger une copie complète de vos
            données (format JSON) à tout moment depuis{" "}
            <strong>Paramètres → Données &amp; Confidentialité</strong>, en plus
            des exports PDF et Excel disponibles selon votre formule.
          </p>
          <p>
            {appName} est un outil d'aide à la gestion commerciale. Chaque
            commerçant demeure seul responsable du respect de ses obligations
            légales, fiscales et comptables (notamment l'archivage de ses pièces
            justificatives et déclarations auprès de l'administration fiscale),
            ainsi que de l'exactitude et de la légitimité des mentions qu'il
            appose sur ses factures (NINEA, RCCM, message de pied de page et
            cachet/signature numérique).
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            5. Formules, périodicité, essai et période de grâce
          </h2>
          <p>
            Les formules payantes (Starter, Pro, Signature) sont proposées sous
            forme d'abonnement cloud, au choix en facturation{" "}
            <strong>mensuelle</strong> ou <strong>annuelle</strong> (12 mois
            d'accès avec 2 mois offerts), sans licence perpétuelle. Certaines
            formules peuvent inclure une période d'essai gratuite. À l'expiration
            d'une formule payante, une période de grâce temporaire peut être
            accordée afin de permettre le renouvellement sans coupure brutale. En
            l'absence de renouvellement, l'accès peut être limité aux
            fonctionnalités de la formule gratuite ou suspendu jusqu'à
            régularisation, sans suppression immédiate de vos données.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            6. Disponibilité et évolution du service
          </h2>
          <p>
            L'éditeur s'efforce d'assurer un accès continu au service (obligation
            de moyens). Des opérations de maintenance ou des mises à jour peuvent
            entraîner des interruptions temporaires. {appName} étant un service
            évolutif, ses fonctionnalités peuvent être améliorées ou ajustées au
            fil du temps.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            7. Résiliation et suppression de compte
          </h2>
          <p>
            L'utilisateur peut cesser d'utiliser le service à tout moment et
            demander la suppression de sa boutique depuis{" "}
            <strong>Paramètres → Données &amp; Confidentialité</strong>, ou en
            écrivant à{" "}
            <a
              href={`mailto:${publisher.email}`}
              className="font-medium text-jokko hover:underline"
            >
              {publisher.email}
            </a>
            . L'accès est suspendu immédiatement et la purge définitive des
            données commerciales et fichiers intervient après un délai de
            rétractation de 30 jours (les justificatifs comptables de paiements
            d'abonnement étant conservés conformément à la loi). L'éditeur se
            réserve le droit de suspendre un compte en cas d'utilisation
            frauduleuse, abusive ou contraire à la loi.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">8. Droit applicable</h2>
          <p>
            Les présentes CGU sont régies par le <strong>droit sénégalais</strong>.
            En cas de différend, les parties s'efforceront de trouver une
            solution amiable avant toute procédure devant les juridictions
            compétentes de Dakar.
          </p>
          <p>
            Pour toute question :{" "}
            <a
              href={`mailto:${publisher.email}`}
              className="break-all font-semibold text-jokko hover:underline"
            >
              {publisher.email}
            </a>{" "}
            ·{" "}
            <Link
              to="/confidentialite"
              className="font-semibold text-jokko hover:underline"
            >
              Politique de confidentialité
            </Link>{" "}
            ·{" "}
            <Link
              to="/mentions-legales"
              className="font-semibold text-jokko hover:underline"
            >
              Mentions légales
            </Link>
            .
          </p>
        </section>
      </div>
    </section>
  );
}
