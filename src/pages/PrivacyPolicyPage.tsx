import { Link } from "react-router-dom";
import { LEGAL_INFO } from "../data/legalInfo";

export default function PrivacyPolicyPage() {
  const { publisher, hosts, appName, lastUpdated } = LEGAL_INFO;

  return (
    <section className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14 lg:py-20">
      <div className="mb-8 border-b border-ink/10 pb-6 sm:mb-10 sm:pb-8">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-jokko">
          Protection des données
        </p>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Politique de confidentialité
        </h1>
        <p className="mt-3 text-sm text-ink/60">
          Dernière mise à jour : {lastUpdated}
        </p>
      </div>

      <div className="space-y-10 text-sm leading-7 text-ink/80">
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">1. Notre engagement</h2>
          <p>
            {appName} est un logiciel de gestion commerciale destiné aux
            boutiques et commerçants. Nous accordons une importance essentielle à
            la confidentialité de vos informations et nous nous engageons à
            traiter vos données personnelles conformément aux principes de la{" "}
            <strong>
              Loi sénégalaise n° 2008-12 du 25 janvier 2008 portant sur la
              protection des données à caractère personnel
            </strong>
            .
          </p>
          <p>
            <strong>Principe fondamental :</strong> vos données commerciales
            (produits, ventes, clients, fournisseurs, caisse) vous appartiennent
            intégralement. Nous ne vendons, ne louons et ne partageons jamais vos
            données à des tiers à des fins publicitaires ou commerciales.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            2. Responsable du traitement
          </h2>
          <p>
            Le responsable du traitement des données liées à la gestion de votre
            compte {appName} est <strong>{publisher.fullName}</strong> (
            {publisher.publicLocation}), joignable à{" "}
            <a
              href={`mailto:${publisher.email}`}
              className="break-all font-medium text-jokko hover:underline"
            >
              {publisher.email}
            </a>{" "}
            ou par téléphone au {publisher.phones.join(" / ")}.
          </p>
          <p>
            Concernant les données de vos propres clients finaux et fournisseurs
            que vous saisissez dans votre espace boutique, vous restez
            responsable de leur collecte et de leur exactitude ; {appName} agit
            uniquement comme outil technique de stockage et de gestion pour votre
            compte.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            3. Données collectées et finalités
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Données de compte et boutique :</strong> nom de la
              boutique, nom du propriétaire, adresse email, numéro de téléphone,
              région/adresse, identifiants commerciaux facultatifs (NINEA,
              RCCM), logo, réglages de facturation, image de cachet/signature
              numérique (forfaits Pro &amp; Signature) et comptes employés (nom,
              email, rôle).
              <br />
              <em>Finalité :</em> création et sécurisation de votre espace,
              authentification, personnalisation des factures et support client.
            </li>
            <li>
              <strong>Données d'activité commerciale saisies par vous :</strong>{" "}
              catalogue produits et images, stocks, ventes, factures, paiements
              (Espèces, Wave, Orange Money, etc.), fiches clients, fournisseurs,
              dettes et sessions de caisse.
              <br />
              <em>Finalité :</em> fournir les fonctionnalités de gestion,
              d'analyse et d'export (PDF / Excel) de votre boutique.
            </li>
            <li>
              <strong>Données techniques et journaux de sécurité :</strong>{" "}
              adresse IP, horodatage de connexion et journaux d'erreurs
              techniques.
              <br />
              <em>Finalité :</em> protection contre les accès abusifs,
              maintenance et résolution des incidents techniques.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            4. Hébergement et sous-traitants techniques
          </h2>
          <p>
            Pour faire fonctionner le service de manière fiable, vos données sont
            hébergées auprès de prestataires reconnus :
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            {hosts.map((h) => (
              <li key={h.name}>
                <strong>{h.name}</strong> ({h.role}) — {h.location}
              </li>
            ))}
          </ul>
          <p>
            Les échanges entre votre appareil et nos serveurs sont chiffrés via
            le protocole <strong>HTTPS (TLS)</strong>. Les mots de passe sont
            exclusivement stockés sous forme d'empreintes chiffrées (hash{" "}
            <code>bcrypt</code>) et ne sont jamais lisibles en clair.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            5. Durée de conservation
          </h2>
          <p>
            Vos données sont conservées tant que votre compte boutique est actif.
            Vous pouvez demander la suppression de votre boutique directement
            depuis <strong>Paramètres → Données &amp; Confidentialité</strong> ou
            par email : l'accès au compte est immédiatement suspendu, puis
            l'ensemble de vos données commerciales et fichiers stockés sont
            définitivement purgés à l'issue d'un{" "}
            <strong>délai de rétractation de 30 jours</strong> (permettant
            d'annuler la demande en cas d'erreur).
          </p>
          <p>
            Conformément aux obligations légales et comptables (droit OHADA), les
            enregistrements liés aux paiements d'abonnement sont conservés sous
            forme détachée et anonymisée pendant la durée légale applicable. Les
            sauvegardes techniques de sécurité (backups PostgreSQL) suivent une
            rotation automatique de <strong>30 jours maximum</strong>.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">
            6. Cookies et stockage local
          </h2>
          <p>
            {appName} utilise uniquement le stockage local du navigateur (
            <code>localStorage</code>) à des fins strictement techniques :
            maintenir votre session connectée et mémoriser vos préférences
            d'affichage. Nous n'utilisons aucun cookie publicitaire ni traceur de
            revente de données.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">7. Vos droits</h2>
          <p>
            Vous disposez d'un droit d'accès, de rectification, d'exportation et
            de suppression de vos données personnelles. Quel que soit votre
            forfait, vous pouvez à tout moment télécharger une copie complète de
            vos données au format <strong>JSON</strong> (ainsi que des rapports
            PDF / Excel selon votre formule) ou supprimer votre compte depuis{" "}
            <strong>Paramètres → Données &amp; Confidentialité</strong>, ou nous
            écrire à{" "}
            <a
              href={`mailto:${publisher.email}`}
              className="break-all font-semibold text-jokko hover:underline"
            >
              {publisher.email}
            </a>{" "}
            pour exercer vos droits.
          </p>
          <p>
            Consultez également nos{" "}
            <Link
              to="/mentions-legales"
              className="font-semibold text-jokko hover:underline"
            >
              Mentions légales
            </Link>{" "}
            et nos{" "}
            <Link to="/cgu" className="font-semibold text-jokko hover:underline">
              Conditions Générales d'Utilisation
            </Link>
            .
          </p>
        </section>
      </div>
    </section>
  );
}
