# Jokko Business — Frontend (`jokko-front`)

Application web SPA (Single Page Application) mobile-first pour la gestion commerciale de boutiques en Afrique de l'Ouest (FCFA, Wave, Orange Money, caisse, stocks, facturation A4/thermique/PDF, multi-boutiques, analytics et espace Super Admin).

- **Production** : `https://jokko-business.com` (hébergé sur **Cloudflare Pages**)
- **Design System** : [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
- **Backend API** : `jokko-back` (`https://api.jokko-business.com/api/v1`)

---

## 1. Stack technique

| Couche | Technologie |
| :--- | :--- |
| Framework UI | React 19, TypeScript 5.9, Vite 8 |
| Styles & Icônes | Tailwind CSS v4 (`@tailwindcss/vite`), Plus Jakarta Sans, Lucide React |
| Routing | React Router 7 (lazy loading sur toutes les pages) |
| HTTP & Temps réel | Axios (`withCredentials: true`), `EventSource` SSE (`withCredentials: true`) |
| Graphiques & Exports | Chart.js (`react-chartjs-2`), SheetJS (`xlsx`), **jsPDF + html2canvas** (chargés à la demande) |
| Tests | Node native test runner (`node --experimental-strip-types --test`, 29 tests unitaires) |

---

## 2. Structure du projet

```text
public/
├── _redirects                # Routing SPA Cloudflare Pages (/home 301, /* /index.html 200)
├── _headers                  # En-têtes sécurité + cache immutable 1 an sur /assets/*
├── robots.txt                # Règles d'indexation (bloque /dashboard, /login, /admin...)
├── sitemap.xml               # Plan du site public (17 URLs)
└── site.webmanifest          # Métadonnées PWA & icônes

src/
├── App.tsx                   # Routeur principal (Public, Boutique, Super Admin) + lazy loading
├── index.css                 # Tokens de marque Tailwind v4 (bg-jokko, bg-ink, bg-app-bg, etc.)
├── contexts/
│   └── AuthContext.tsx       # État utilisateur boutique, sync multi-onglets & logout serveur
├── hooks/
│   ├── useSubscription.ts    # Abonnement & limites (cache mémoire + sessionStorage 5 min)
│   ├── useNotifications.ts   # Flux SSE temps réel des alertes de stock + backoff exponentiel
│   └── useSuperAdmin.ts      # Contexte profil Super Admin
├── services/
│   ├── api.ts                # Instances Axios `api` (boutique) et `adminApi` (Super Admin)
│   └── index.ts              # Barrel des appels API
├── layouts/
│   ├── PublicLayout.tsx      # Pages publiques (Landing, Tarifs, Aide, Légal)
│   ├── DashboardLayout.tsx   # Espace boutique (Sidebar + Header + MobileBottomNav)
│   └── SuperAdminLayout.tsx  # Espace Super Admin (SuperAdminSidebar + Header + MobileBottomNav)
├── components/
│   ├── ProtectedRoute.tsx    # Guards session HttpOnly (`ProtectedRoute`, `SuperAdminGuard`, `SubscriptionGuard`)
│   ├── MaintenanceGate.tsx   # Écran maintenance (cache mémoire 2 min)
│   ├── RouteSeo.tsx          # Balises <title>, meta description, og:*, robots & canonical par route
│   ├── NotificationBell.tsx  # Cloche d'alertes stock temps réel
│   ├── PaymentSplitInput.tsx # Saisie paiements simples et mixtes (Espèces / Wave / OM)
│   └── MobileBottomNav.tsx   # Barre de navigation pouce mobile (< 768 px)
├── features/                 # Sous-composants & API par domaine (auth, sales, invoices, products, cash, analytics, shops, super-admin)
├── pages/                    # Toutes les pages (publiques, boutique et superAdmin/)
└── utils/
    ├── printInvoice.ts       # Impression iframe sans pop-up + génération & partage PDF A4
    ├── invoiceTemplates/     # 4 modèles A4 OHADA (CLASSIC, MODERN, COMPACT, ELEGANT) + Ticket 80mm / 58mm
    ├── exportExcel.ts        # Export Excel (.xlsx)
    ├── exportPDF.ts          # Rapports PDF (caisse, ventes)
    └── format.ts             # Formatage FCFA & dates FR
```

---

## 3. Cartographie des routes

### Pages publiques (indexées par Google)
- `/` : Landing page (`/home` redirige en `301` vers `/`)
- `/tarifs` : Grille tarifaire FCFA (Gratuit, Starter 6 500, Pro 14 000, Signature 22 000 — mensuel / annuel 2 mois offerts)
- `/help` & `/help/:moduleId` : Centre d'aide (10 guides métiers)
- `/contact`, `/mentions-legales`, `/confidentialite`, `/cgu`

### Authentification (bloquées en `noindex`)
- `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/confirm-email-change`
- `/super-admin/login`, `/super-admin/accept-invitation`

### Espace Boutique (protégé par `ProtectedRoute` + cookie `jokko_token`)
- `/dashboard` : Tableau de bord propriétaire (CA vs bénéfice net, caisse en direct par moyen de paiement, alertes stock, créances/dettes avec liens pré-filtrés)
- `/sales` & `/sales/history` : Caisse / POS mobile-first + historique
- `/invoices` : Factures, paiements partiels, impression **A4 / 80 mm / 58 mm**, **Partager PDF** 1 clic
- `/cash` : Ouverture/clôture de caisse, entrées/sorties
- `/products` & `/stock` : Catalogue (filtre `?stockStatus=`), conditionnements (Pièce/Douzaine/Carton), mouvements de stock
- `/clients` & `/suppliers` : Clients (filtre `?filter=debt`) & Fournisseurs (dettes, échéancier, `?filter=debt`)
- `/analytics` : Analyses avancées (Vue générale, Ventes, Produits, Stock, Clients, Trésorerie, Tendances, Alertes & Conseils, Bénéfices, Multi-boutiques)
- `/users`, `/settings`, `/account/security`

### Espace Super Admin (protégé par `SuperAdminGuard` + cookie `jokko_sa_token`)
- `/admin/dash`, `/admin/shops`, `/admin/shops/:id` (incluant suppression définitive), `/admin/owners`, `/admin/owners/:id`, `/admin/subscriptions`, `/admin/settings/*`, `/admin/security`

---

## 4. Authentification, Impression & Performances

### Authentification (`HttpOnly` Cookies)
- Aucun JWT n'est stocké dans `localStorage`.
- `api` et `adminApi` ([src/services/api.ts](./src/services/api.ts)) envoient `withCredentials: true`.
- `ProtectedRoute` vérifie la session via `GET /api/v1/auth/session` (TTL 60 s par onglet) ; `SuperAdminGuard` via `GET /api/v1/super-admin/me`.
- Les alertes temps réel utilisent `new EventSource(url, { withCredentials: true })` sans token dans l'URL.

### Facturation & Impression
- **Impression sans blocage pop-up** : rend le HTML dans une `<iframe>` cachée ([src/utils/printInvoice.ts](./src/utils/printInvoice.ts)) en attendant le chargement du logo et du cachet.
- **3 formats natifs** :
  - **Format A4** : 4 templates personnalisables (logo, couleur, NINEA, RCCM, cachet, cadre signature).
  - **Ticket 80 mm** : imprimantes thermiques de comptoir (Epson, Xprinter, Star, Rongta).
  - **Ticket 58 mm** : imprimantes portables Bluetooth & terminaux Sunmi V2.
- **Partager PDF en 1 clic** : génère un vrai fichier `.pdf` A4 (`jspdf` + `html2canvas` chargés uniquement au clic) et ouvre la feuille de partage native sur mobile (WhatsApp, e-mail, etc.) ou télécharge le fichier sur PC.

### Optimisations réseau
- Code-splitting par page (`React.lazy`) et chargement à la demande des librairies lourdes (`jspdf`, `html2canvas`, `xlsx`).
- Cache 5 min + `sessionStorage` sur `useSubscription` et la liste multi-boutiques (`Sidebar`).
- Debounce 300 ms sur toutes les recherches (`Products`, `Invoices`, `Clients`, `SalesHistory`, `SuperAdmin*`).
- Parallélisation des requêtes sur `Dashboard`, `Analytics`, `Cash`, `Sales` et transitions douces sans flash blanc lors des filtrages.

---

## 5. Installation locale & commandes

```bash
pnpm install
cp .env.example .env    # Optionnel en dev : le proxy Vite redirige /api vers http://localhost:3000
pnpm dev                # http://localhost:5173
```

| Commande | Action |
| :--- | :--- |
| `pnpm dev` | Serveur Vite local (port 5173, proxy `/api` → `localhost:3000`) |
| `pnpm build` | Vérification TypeScript (`tsc -b`) + build production (`dist/`) |
| `pnpm test` | Exécute les 29 tests unitaires (`node --experimental-strip-types --test`) |
| `pnpm lint` | Analyse ESLint |
| `pnpm preview` | Prévisualise le build `dist/` en local |

---

## 6. Déploiement (Cloudflare Pages)

Le dépôt est connecté directement à **Cloudflare Pages** (branche `master`) :
- **Framework preset** : `None`
- **Build command** : `pnpm build`
- **Build output directory** : `dist`
- **Variables d'environnement** :
  - `VITE_API_URL` = `https://api.jokko-business.com/api/v1`
  - `NODE_VERSION` = `20` (ou `22`)

Les fichiers [public/_redirects](./public/_redirects) et [public/_headers](./public/_headers) sont copiés automatiquement dans `dist/` lors du build.
