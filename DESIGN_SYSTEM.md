# Jokko Business — Design System

Ce document verrouille le système visuel et les règles ergonomiques de **Jokko Business** afin de garantir la cohérence, la lisibilité en boutique (néons / plein jour) et l'efficacité sur mobile en Afrique de l'Ouest.

---

## 1. Principes directeurs

1. **Simplicité terrain avant tout** : zéro décoration gratuite (pas de dégradés violets, pas de halos lumineux, pas d'animations `animate-pulse` sur des badges statiques).
2. **Mobile-first réel** : la majorité des commerçants utilisent un smartphone ou une tablette. Chaque action clé doit être atteignable au pouce, sans zoom ni défilement horizontal.
3. **Contraste extérieur (≥ 4.5:1)** : les écrans sont consultés sous des néons ou en plein soleil. Les gris trop pâles (`#94A3B8` / `text-slate-400` / `text-gray-400`) sont **interdits** sur tout texte informatif.
4. **Rigueur comptable** : tous les montants en **FCFA**, quantités et pourcentages utilisent `tabular-nums` et sont alignés à droite dans les tableaux.

---

## 2. Palette & Jetons CSS (`src/index.css`)

### Identité de marque (commune public & app)

| Rôle | Jeton Tailwind | Hex | Usage |
| --- | --- | --- | --- |
| **Encre principale** | `bg-ink` / `text-ink` | `#0f201a` | Sidebar desktop/mobile, cartes KPI majeures, en-têtes publics |
| **Vert Jokko (primaire)** | `bg-jokko` / `text-jokko` | `#0b7a5a` | Bouton d'action principal (CTA), lien actif Sidebar, repère actif Bottom Nav |
| **Vert Jokko profond** | `bg-jokko-deep` / `text-jokko-deep` | `#07503b` | État `:hover` des CTA, textes d'accent sur fond clair |
| **Soleil (accent secondaire)** | `bg-sun` / `text-sun` | `#f2b035` | Repère discret sur fond encre (`bg-ink`) uniquement |

### Surfaces — Application métier

| Rôle | Jeton Tailwind | Hex | Usage |
| --- | --- | --- | --- |
| **Fond d'espace de travail** | `bg-app-bg` | `#f6f7f6` | Fond principal sous `<main>` |
| **Surface carte / top bar** | `bg-app-surface` / `bg-white` | `#ffffff` | Cartes, tableaux, modales, Header, Bottom Nav |
| **Surface subtile** | `bg-app-subtle` | `#eff2f0` | Vignettes produits, blocs méta secondaires |
| **Bordures (hairlines)** | `border-slate-200` | `#e2e8f0` | Séparateurs de cartes et lignes de tableaux |

### Surfaces — Pages publiques (`/`, `/tarifs`, `/help`, `/contact`)

| Rôle | Jeton Tailwind | Hex |
| --- | --- | --- |
| **Fond crème** | `bg-cream` | `#f5f1e6` |
| **Surface papier** | `bg-paper` | `#fbf8f1` |

### Hiérarchie de texte (Contraste extérieur garanti)

- **Sur fond clair (`#ffffff` / `#f6f7f6`)** :
  - Principal : `text-slate-900` (`#0f172a`)
  - Secondaire : `text-slate-700` (`#334155`)
  - Méta / libellés : `text-slate-600` (`#475569`) — **jamais plus clair**
- **Sur fond sombre (`bg-ink`)** :
  - Principal : `text-white`
  - Secondaire : `text-white/80` ou `text-white/75`
  - Méta : `text-white/65` minimum
- **Couleurs sémantiques** :
  - Positif / Encaissé / En stock : `text-jokko-deep` + `bg-emerald-50`
  - Alerte / Stock faible / Paiement partiel : `text-amber-900` + `bg-amber-100`
  - Critique / Rupture / Dette / Décaissement : `text-red-800` + `bg-red-100` (CTA critique : `bg-red-700 hover:bg-red-800`)

---

## 3. Typographie

- **Police unique** : `Plus Jakarta Sans Variable` (`font-brand`), avec fallback `ui-sans-serif, system-ui, sans-serif`.
- **Chiffres & montants** : toujours `tabular-nums` (`font-mono tabular-nums` toléré uniquement pour les références, numéros de tickets et rangs `01`–`08`).
- **Échelle de graisses** :
  - `font-normal` (400) : paragraphes et valeurs de tableau
  - `font-medium` (500) : navigation, labels de formulaires, boutons secondaires
  - `font-semibold` (600) : titres de cartes, montants clés, boutons primaires
  - Éviter `font-extrabold` (800) dans l'application métier.
- **Casse** : utiliser la **casse phrase normale** (*« Produits & Stock »*) plutôt que `uppercase tracking-widest` sur les en-têtes de tableaux et labels.

---

## 4. Espacements, Rayons & Profondeur

- **Échelle d'espacement** : multiples de `4px` (`gap-2`, `gap-3`, `gap-4`, `p-4`, `p-5`).
- **Rayons cohérents** :
  - Petits badges / tags : `rounded-md` (`6px`)
  - Boutons, champs de saisie, lignes actives : `rounded-lg` (`8px`)
  - Cartes, tableaux, bandeaux d'alerte : `rounded-xl` (`12px`)
  - Modales : `rounded-t-2xl sm:rounded-2xl` (`16px`)
- **Profondeur** : privilégiée par les bordures fines (`border border-slate-200`) et le contraste de surface plutôt que par de lourdes ombres portées (`shadow-lg` réservé aux menus flottants et modales).

---

## 5. Règles Mobile-First & Terrain (Non négociables)

1. **Bottom Navigation Bar fixe (`< 768px`)** (`src/components/MobileBottomNav.tsx`) :
   - 4 accès directs au pouce (`min-h-[56px]`, support `safe-area-pb`) : **Caisse** (`/cash`), **Ventes** (`/sales`), **Stocks** (`/products`), **Plus** (ouvre le tiroir complet + sélecteur de boutique).
   - Le `<main>` applique `pb-24 md:pb-8` pour qu'aucun contenu ne soit masqué par la barre basse.
2. **Zéro défilement horizontal sur les tableaux (`< 640px`)** :
   - `hidden sm:block` pour le `<table>` dense sur tablette/desktop.
   - `sm:hidden` pour les **cartes compactes empilées** affichant l'essentiel : Nom + Prix/Stock à droite + Badge statut + Actions rapides.
3. **Bouton d'encaissement collant (Sticky CTA) en Caisse** (`src/pages/Sales.tsx`) :
   - Dès que `cart.length > 0`, barre collante `fixed inset-x-0 bottom-[56px] z-30 md:bottom-0 lg:hidden` affichant `Encaisser [Montant] FCFA`.
4. **Claviers natifs mobiles** :
   - `inputMode="numeric"` obligatoire sur **tous** les champs `type="number"` (prix, quantités, montants reçus, dettes, seuils d'alerte).
   - `inputMode="tel"` obligatoire sur **tous** les champs `type="tel"`.
5. **Zones tactiles** : hauteur minimale `h-10` à `h-12` (`40px–48px`) pour tous les champs et boutons principaux.

---

## 6. Composants de référence

- **Shell applicatif** : `src/layouts/DashboardLayout.tsx`, `src/components/Sidebar.tsx`, `src/components/Header.tsx`, `src/components/MobileBottomNav.tsx`, `src/components/NotificationBell.tsx`
- **Point de Vente & Caisse** : `src/pages/Sales.tsx`, `src/pages/Cash.tsx`, `src/components/PaymentSplitInput.tsx`, `src/features/sales/components/*`
- **Dashboard Propriétaire** : `src/pages/Dashboard.tsx`
- **Tableaux Stocks & Produits** : `src/pages/Products.tsx`, `src/pages/Stock.tsx`
- **Tarifs publics** : `src/pages/PricingPage.tsx`

---

## 7. Checklist avant tout nouvel écran ou PR

- [ ] Aucune classe `text-slate-400` ou `text-gray-400` sur un texte lisible.
- [ ] Tous les montants FCFA utilisent `formatMoney(...)` + `tabular-nums` (alignés à droite dans les tableaux).
- [ ] Tous les `type="number"` ont `inputMode="numeric"` ; tous les `type="tel"` ont `inputMode="tel"`.
- [ ] Tout tableau dispose d'une vue cartes empilées sous `640px` (`sm:hidden`) sans défilement horizontal.
- [ ] Les boutons primaires utilisent `bg-jokko hover:bg-jokko-deep` et les transitions restent rapides (`duration-150`, sans `hover:scale` ni `animate-pulse`).
- [ ] Rendu vérifié visuellement en **Desktop (1440px)** et **Mobile (390px)**.
