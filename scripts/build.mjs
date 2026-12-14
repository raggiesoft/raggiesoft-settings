#!/usr/bin/env node
/**
 * @license MIT
 * ============================================================================
 * READ-ALONG TEACHING OVERVIEW: scripts/build.mjs
 * Domain: https://settings.raggiesoft.com (RaggieSoft Settings & Preferences API)
 * ============================================================================
 * WHAT THIS SCRIPT DOES (PLAIN-ENGLISH OVERVIEW FOR NEW DEVELOPERS):
 *   Compiles the entire `settings.raggiesoft.com` web portal and its static
 *   cross-PWA API into `dist/` using pure Node.js with zero external npm
 *   packages:
 *
 *   1. Pre-Renders All 9 Supported RaggieSoft Languages:
 *      - `en-us`, `x-valdauran`, `fr-ca`, `en-gb`, `en-ca`, `de`, `fr`, `cs`, `la`
 *      - Writes each localized tree into `dist/_locales/<code>/index.html` and
 *        `dist/_locales/<code>/404.html` (plus `en-us` at `dist/index.html`) so
 *        Nginx serves clean, slug-free URLs (`/`) directly from the visitor's
 *        `rs_valdaura_locale` `.raggiesoft.com` cookie!
 *      - Automatically stamps `translate="no" class="notranslate"` and
 *        `<meta name="google" content="notranslate" />` onto `x-valdauran` so
 *        browser auto-translators never mangle constructed Valdauràn prose.
 *
 *   2. Emits the Account-Free Cross-PWA Settings API (`/api/v1/`):
 *      - `dist/api/v1/schema.json`: Canonical preference schema, default values,
 *        supported enum options, and 9-language titles (served with CORS headers
 *        for `https://*.raggiesoft.com` so installed PWAs stay 100% in-app!).
 *      - `dist/api/v1/bridge.html`: Lightweight `postMessage` synchronization
 *        frame strictly origin-locked to `raggiesoft.com` and `*.raggiesoft.com`.
 *
 *   3. Validates Build Output Automatically:
 *      - Audits OpenGraph title length (`<= 60` chars), description length
 *        (`<= 155` chars), `notranslate` protection on `x-valdauran`, and
 *        JSON validity on `dist/api/v1/schema.json` before exiting `0`.
 * ============================================================================
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const ASSET_VER = '20261214e';

/* --------------------------------------------------------------------------
 * SECTION 1: PORTAL COPY DICTIONARY (`en-US` STANDARD, ZERO CONSUMER JARGON!)
 * -------------------------------------------------------------------------- */
const PORTAL_LOCALES = [
  {
    code: 'en-us',
    htmlLang: 'en-US',
    ogLocale: 'en_US',
    nativeName: 'English (US)',
    metaTitle: 'RaggieSoft Settings — Appearance, Reading & Audio',
    metaDesc:
      'Tailor your brightness, top bar layout, Book Reader typography, Listening Room audio, and Backstage style across RaggieSoft with no account required.',
    heroBadge: 'UNIFIED PREFERENCES • AUTOMATIC & ACCOUNT-FREE',
    heroTitle: 'RaggieSoft Settings',
    heroLead:
      'Set your brightness, top bar layout, reading typography, and music preferences once — remembered automatically across RaggieSoft websites and apps.',
    navHub: 'RaggieSoft Hub',
    navBooks: 'Book Reader',
    navMusic: 'The Listening Room',
    navBackstage: 'Backstage',
    navValdaura: 'Republica de Valdaura',
    navPieralta: 'Castèld de Pieralta',
    menuToggleLabel: 'Open navigation menu',
    skipLabel: 'Skip to settings',
    footApps: 'Desktop Apps',
    footPrivacy: 'Privacy Policy',
    footTerms: 'Terms of Service',
    footAi: 'AI Transparency',
    fictionLabel: 'Work of Fiction Disclaimer:',
    fictionBody: 'All novels, stories, characters, bands, biographies, universities (including Commonwealth Polytechnic Institute / CPI and Virginia Dominion University / VDU), republics and landmarks (including Republica de Valdaura and Castèld de Pieralta), corporations (including OmniCorp and Apex Records), transit agencies, and any entity bearing “LLC”, “Trust”, or “Holdings” across the RaggieSoft universe are works of fiction. Any resemblance to actual persons, living or dead, institutions, businesses, or events is purely coincidental. RaggieSoft, RaggieSoft Home, Engine Room Records, Ocean View Archives, and RaggieSoft Story Crossroads are personal creative brand names of Michael P. Ragsdale.',
    licenseLine: '© 2026 Michael P. Ragsdale / RaggieSoft. Software licensed under the MIT License; creative works licensed under CC BY-SA 4.0.',
    notFoundTitle: 'Page Not Found — RaggieSoft Settings',
    notFoundHeading: 'We Could Not Find That Settings Page',
    notFoundBody: 'Return to the main RaggieSoft Settings control center to adjust your language, reading, and audio preferences.',
    notFoundCta: 'Open RaggieSoft Settings'
  },
  {
    code: 'x-valdauran',
    htmlLang: 'x-valdauran',
    ogLocale: 'en_US',
    suppressTranslate: true,
    nativeName: 'Valdauràn',
    metaTitle: 'Preferèncias RaggieSoft — Lenga, Lectura & Audio',
    metaDesc:
      'Reglatz vòstra lenga, la luminositat, la barra superiora, la tipografia de lectura e lo son tras tot RaggieSoft sens cap de compte.',
    heroBadge: 'PREFERÈNCIAS UNIFICADAS • AUTOMATIC & SENS COMPTE',
    heroTitle: 'Preferèncias RaggieSoft',
    heroLead:
      'Causissètz un sol còp vòstra lenga, l’aparéncia, la tipografia dels romans e las opcions musicalas — memorizadas automaticament tras tota la ret RaggieSoft.',
    navHub: 'Portàl RaggieSoft',
    navBooks: 'Book Reader',
    navMusic: 'The Listening Room',
    navBackstage: 'Backstage',
    navValdaura: 'Republica de Valdaura',
    navPieralta: 'Castèld de Pieralta',
    menuToggleLabel: 'Dobrir lo menú de navigacion',
    skipLabel: 'Anar a las preferèncias',
    footApps: 'Aplicacions de burèu',
    footPrivacy: 'Politica de vida privada',
    footTerms: 'Condicions d’utilizacion',
    footAi: 'Transparéncia IA',
    fictionLabel: 'Mencion d’Òbra de Ficcion :',
    fictionBody: 'Totes los romans, racontes, personatges, gropes musicals, biografias, universitats (incluses CPI e VDU), republicas e monuments (incluses Republica de Valdaura e Castèld de Pieralta), societats (OmniCorp, Apex Records), rets de transpòrt e tota entitat portant « LLC », « Trust » o « Holdings » dins l’univèrs RaggieSoft son d’òbras de ficcion. RaggieSoft, RaggieSoft Home, Engine Room Records, Ocean View Archives e RaggieSoft Story Crossroads son de noms de marca creatius personals de Michael P. Ragsdale.',
    licenseLine: '© 2026 Michael P. Ragsdale / RaggieSoft. Logicial jos licéncia MIT ; òbras creativas jos licéncia CC BY-SA 4.0.',
    notFoundTitle: 'Pagina Introbabla — Preferèncias RaggieSoft',
    notFoundHeading: ' Avèm Pas Trobat Aquela Pagina',
    notFoundBody: 'Tornatz al centre principal de las Preferèncias RaggieSoft.',
    notFoundCta: 'Dobrir las Preferèncias'
  },
  {
    code: 'fr-ca',
    htmlLang: 'fr-CA',
    ogLocale: 'fr_CA',
    nativeName: 'Français (CA)',
    metaTitle: 'Paramètres RaggieSoft — Langue, lecture et audio',
    metaDesc:
      'Réglez votre langue, la luminosité, la barre supérieure, la typographie de lecture et l’audio sur tout RaggieSoft sans créer de compte.',
    heroBadge: 'PRÉFÉRENCES UNIFIÉES • AUTOMATIQUE ET SANS COMPTE',
    heroTitle: 'Paramètres RaggieSoft',
    heroLead:
      'Choisissez votre langue, l’éclairage, la disposition des barres, vos polices de lecture et vos préférences musicales au même endroit.',
    navHub: 'Accueil RaggieSoft',
    navBooks: 'Lecteur de livres',
    navMusic: 'Salle d’écoute',
    navBackstage: 'Backstage',
    navValdaura: 'Republica de Valdaura',
    navPieralta: 'Castèld de Pieralta',
    menuToggleLabel: 'Ouvrir le menu de navigation',
    skipLabel: 'Aller aux paramètres',
    footApps: 'Applications de bureau',
    footPrivacy: 'Politique de confidentialité',
    footTerms: 'Conditions d’utilisation',
    footAi: 'Transparence IA',
    fictionLabel: 'Avis d’œuvre de fiction :',
    fictionBody: 'L’ensemble des romans, récits, personnages, groupes de musique, biographies, universités (dont CPI et VDU), républiques et lieux (dont Republica de Valdaura et Castèld de Pieralta), entreprises (dont OmniCorp et Apex Records), réseaux de transport et toute entité portant la mention « LLC », « Trust » ou « Holdings » dans l’univers RaggieSoft relèvent de la fiction. RaggieSoft, RaggieSoft Home, Engine Room Records, Ocean View Archives et RaggieSoft Story Crossroads sont des noms de marque créatifs personnels de Michael P. Ragsdale.',
    licenseLine: '© 2026 Michael P. Ragsdale / RaggieSoft. Logiciel sous licence MIT ; œuvres créatives sous licence CC BY-SA 4.0.',
    notFoundTitle: 'Page introuvable — Paramètres RaggieSoft',
    notFoundHeading: 'Cette page de paramètres est introuvable',
    notFoundBody: 'Revenez au tableau principal des Paramètres RaggieSoft.',
    notFoundCta: 'Ouvrir les Paramètres RaggieSoft'
  },
  {
    code: 'en-gb',
    htmlLang: 'en-GB',
    ogLocale: 'en_GB',
    nativeName: 'English (UK)',
    metaTitle: 'RaggieSoft Settings — Language, Reading & Audio',
    metaDesc:
      'Tailor your language, colour contrast, top bar layout, Book Reader typography, and Listening Room audio across RaggieSoft with no account needed.',
    heroBadge: 'UNIFIED PREFERENCES • AUTOMATIC & ACCOUNT-FREE',
    heroTitle: 'RaggieSoft Settings',
    heroLead:
      'Set your language, colour contrast, top bar layout, reading typography, and music preferences once — remembered automatically across RaggieSoft.',
    navHub: 'RaggieSoft Hub',
    navBooks: 'Book Reader',
    navMusic: 'The Listening Room',
    navBackstage: 'Backstage',
    navValdaura: 'Republica de Valdaura',
    navPieralta: 'Castèld de Pieralta',
    menuToggleLabel: 'Open navigation menu',
    skipLabel: 'Skip to settings',
    footApps: 'Desktop Apps',
    footPrivacy: 'Privacy Policy',
    footTerms: 'Terms of Service',
    footAi: 'AI Transparency',
    fictionLabel: 'Work of Fiction Disclaimer:',
    fictionBody: 'All novels, stories, characters, bands, biographies, universities (including Commonwealth Polytechnic Institute / CPI and Virginia Dominion University / VDU), republics and landmarks (including Republica de Valdaura and Castèld de Pieralta), corporations (including OmniCorp and Apex Records), transit agencies, and any entity bearing “LLC”, “Trust”, or “Holdings” across the RaggieSoft universe are works of fiction. Any resemblance to actual persons, living or dead, institutions, businesses, or events is purely coincidental. RaggieSoft, RaggieSoft Home, Engine Room Records, Ocean View Archives, and RaggieSoft Story Crossroads are personal creative brand names of Michael P. Ragsdale.',
    licenseLine: '© 2026 Michael P. Ragsdale / RaggieSoft. Software licensed under the MIT License; creative works licensed under CC BY-SA 4.0.',
    notFoundTitle: 'Page Not Found — RaggieSoft Settings',
    notFoundHeading: 'We Could Not Find That Settings Page',
    notFoundBody: 'Return to the main RaggieSoft Settings hub.',
    notFoundCta: 'Open RaggieSoft Settings'
  },
  {
    code: 'en-ca',
    htmlLang: 'en-CA',
    ogLocale: 'en_CA',
    nativeName: 'English (CA)',
    metaTitle: 'RaggieSoft Settings — Language, Reading & Audio',
    metaDesc:
      'Tailor your language, colour contrast, top bar layout, Book Reader typography, and Listening Room audio across RaggieSoft with no account needed.',
    heroBadge: 'UNIFIED PREFERENCES • AUTOMATIC & ACCOUNT-FREE',
    heroTitle: 'RaggieSoft Settings',
    heroLead:
      'Set your language, colour contrast, top bar layout, reading typography, and music preferences once — remembered automatically across RaggieSoft.',
    navHub: 'RaggieSoft Hub',
    navBooks: 'Book Reader',
    navMusic: 'The Listening Room',
    navBackstage: 'Backstage',
    navValdaura: 'Republica de Valdaura',
    navPieralta: 'Castèld de Pieralta',
    menuToggleLabel: 'Open navigation menu',
    skipLabel: 'Skip to settings',
    footApps: 'Desktop Apps',
    footPrivacy: 'Privacy Policy',
    footTerms: 'Terms of Service',
    footAi: 'AI Transparency',
    fictionLabel: 'Work of Fiction Disclaimer:',
    fictionBody: 'All novels, stories, characters, bands, biographies, universities (including Commonwealth Polytechnic Institute / CPI and Virginia Dominion University / VDU), republics and landmarks (including Republica de Valdaura and Castèld de Pieralta), corporations (including OmniCorp and Apex Records), transit agencies, and any entity bearing “LLC”, “Trust”, or “Holdings” across the RaggieSoft universe are works of fiction. Any resemblance to actual persons, living or dead, institutions, businesses, or events is purely coincidental. RaggieSoft, RaggieSoft Home, Engine Room Records, Ocean View Archives, and RaggieSoft Story Crossroads are personal creative brand names of Michael P. Ragsdale.',
    licenseLine: '© 2026 Michael P. Ragsdale / RaggieSoft. Software licensed under the MIT License; creative works licensed under CC BY-SA 4.0.',
    notFoundTitle: 'Page Not Found — RaggieSoft Settings',
    notFoundHeading: 'We Could Not Find That Settings Page',
    notFoundBody: 'Return to the main RaggieSoft Settings hub.',
    notFoundCta: 'Open RaggieSoft Settings'
  },
  {
    code: 'de',
    htmlLang: 'de',
    ogLocale: 'de_DE',
    nativeName: 'Deutsch',
    metaTitle: 'RaggieSoft Einstellungen — Sprache, Lesen & Audio',
    metaDesc:
      'Passen Sie Sprache, Helligkeit, Symbolleiste, Schriftarten im Book Reader und Audio in The Listening Room ohne Benutzerkonto für ganz RaggieSoft an.',
    heroBadge: 'ZENTRALE EINSTELLUNGEN • AUTOMATISCH & OHNE KONTO',
    heroTitle: 'RaggieSoft Einstellungen',
    heroLead:
      'Legen Sie Sprache, Darstellung, Leseschrift und Musikoptionen an einem zentralen Ort für das gesamte RaggieSoft-Netzwerk fest.',
    navHub: 'RaggieSoft Portal',
    navBooks: 'Book Reader',
    navMusic: 'The Listening Room',
    navBackstage: 'Backstage',
    navValdaura: 'Republica de Valdaura',
    navPieralta: 'Castèld de Pieralta',
    menuToggleLabel: 'Navigationsmenü öffnen',
    skipLabel: 'Zu den Einstellungen springen',
    footApps: 'Desktop-Apps',
    footPrivacy: 'Datenschutzerklärung',
    footTerms: 'Nutzungsbedingungen',
    footAi: 'KI-Transparenz',
    fictionLabel: 'Hinweis zu fiktiven Werken:',
    fictionBody: 'Alle Romane, Geschichten, Figuren, Bands, Biografien, Universitäten (einschließlich CPI und VDU), Republiken und Schauplätze (einschließlich Republica de Valdaura und Castèld de Pieralta), Unternehmen (OmniCorp, Apex Records), Verkehrsbetriebe sowie jede Bezeichnung mit „LLC“, „Trust“ oder „Holdings“ im RaggieSoft-Universum sind frei erfunden. RaggieSoft, RaggieSoft Home, Engine Room Records, Ocean View Archives und RaggieSoft Story Crossroads sind persönliche kreative Markennamen von Michael P. Ragsdale.',
    licenseLine: '© 2026 Michael P. Ragsdale / RaggieSoft. Software unter MIT-Lizenz; kreative Werke unter CC BY-SA 4.0.',
    notFoundTitle: 'Seite nicht gefunden — RaggieSoft Einstellungen',
    notFoundHeading: 'Diese Einstellungsseite wurde nicht gefunden',
    notFoundBody: 'Kehren Sie zur Hauptseite der RaggieSoft Einstellungen zurück.',
    notFoundCta: 'Zu den Einstellungen'
  },
  {
    code: 'fr',
    htmlLang: 'fr',
    ogLocale: 'fr_FR',
    nativeName: 'Français',
    metaTitle: 'Paramètres RaggieSoft — Langue, lecture et audio',
    metaDesc:
      'Réglez votre langue, la luminosité, la barre supérieure, la typographie de lecture et l’audio sur tout RaggieSoft sans créer de compte.',
    heroBadge: 'PRÉFÉRENCES UNIFIÉES • AUTOMATIQUE ET SANS COMPTE',
    heroTitle: 'Paramètres RaggieSoft',
    heroLead:
      'Choisissez votre langue, l’éclairage, la disposition des barres, vos polices de lecture et vos préférences musicales au même endroit.',
    navHub: 'Accueil RaggieSoft',
    navBooks: 'Lecteur de livres',
    navMusic: 'Salle d’écoute',
    navBackstage: 'Backstage',
    navValdaura: 'Republica de Valdaura',
    navPieralta: 'Castèld de Pieralta',
    menuToggleLabel: 'Ouvrir le menu de navigation',
    skipLabel: 'Aller aux paramètres',
    footApps: 'Applications de bureau',
    footPrivacy: 'Politique de confidentialité',
    footTerms: 'Conditions d’utilisation',
    footAi: 'Transparence IA',
    fictionLabel: 'Avis d’œuvre de fiction :',
    fictionBody: 'L’ensemble des romans, récits, personnages, groupes de musique, biographies, universités (dont CPI et VDU), républiques et lieux (dont Republica de Valdaura et Castèld de Pieralta), entreprises (dont OmniCorp et Apex Records), réseaux de transport et toute entité portant la mention « LLC », « Trust » ou « Holdings » dans l’univers RaggieSoft relèvent de la fiction. RaggieSoft, RaggieSoft Home, Engine Room Records, Ocean View Archives et RaggieSoft Story Crossroads sont des noms de marque créatifs personnels de Michael P. Ragsdale.',
    licenseLine: '© 2026 Michael P. Ragsdale / RaggieSoft. Logiciel sous licence MIT ; œuvres créatives sous licence CC BY-SA 4.0.',
    notFoundTitle: 'Page introuvable — Paramètres RaggieSoft',
    notFoundHeading: 'Cette page de paramètres est introuvable',
    notFoundBody: 'Revenez au tableau principal des Paramètres RaggieSoft.',
    notFoundCta: 'Ouvrir les Paramètres RaggieSoft'
  },
  {
    code: 'cs',
    htmlLang: 'cs',
    ogLocale: 'cs_CZ',
    nativeName: 'Čeština',
    metaTitle: 'Nastavení RaggieSoft — Jazyk, čtení a zvuk',
    metaDesc:
      'Přizpůsobte si jazyk, jas, horní lištu, písmo čtečky knih a zvuk Poslechové místnosti napříč sítí RaggieSoft bez nutnosti účtu.',
    heroBadge: 'JEDNOTNÉ NASTAVENÍ • AUTOMATICKY A BEZ ÚČTU',
    heroTitle: 'Nastavení RaggieSoft',
    heroLead:
      'Nastavte si jazyk, vzhled, písmo pro čtení románů a hudební předvolby na jednom místě pro celou síť RaggieSoft.',
    navHub: 'Portál RaggieSoft',
    navBooks: 'Čtečka knih',
    navMusic: 'Poslechová místnost',
    navBackstage: 'Backstage',
    navValdaura: 'Republica de Valdaura',
    navPieralta: 'Castèld de Pieralta',
    menuToggleLabel: 'Otevřít navigační nabídku',
    skipLabel: 'Přejít na nastavení',
    footApps: 'Aplikace pro počítač',
    footPrivacy: 'Ochrana soukromí',
    footTerms: 'Podmínky užití',
    footAi: 'Transparentnost AI',
    fictionLabel: 'Upozornění na fiktivní dílo:',
    fictionBody: 'Všechny romány, příběhy, postavy, kapely, životopisy, univerzity (včetně CPI a VDU), republiky a památky (včetně Republica de Valdaura a Castèld de Pieralta), společnosti (OmniCorp, Apex Records), dopravní podniky i jakékoli názvy obsahující „LLC“, „Trust“ či „Holdings“ ve světě RaggieSoft jsou fiktivní. RaggieSoft, RaggieSoft Home, Engine Room Records, Ocean View Archives a RaggieSoft Story Crossroads jsou osobní tvůrčí značky Michaela P. Ragsdala.',
    licenseLine: '© 2026 Michael P. Ragsdale / RaggieSoft. Software pod licencí MIT; tvůrčí díla pod licencí CC BY-SA 4.0.',
    notFoundTitle: 'Stránka nenalezena — Nastavení RaggieSoft',
    notFoundHeading: 'Tuto stránku nastavení se nepodařilo najít',
    notFoundBody: 'Vraťte se na hlavní stránku Nastavení RaggieSoft.',
    notFoundCta: 'Otevřít Nastavení RaggieSoft'
  },
  {
    code: 'la',
    htmlLang: 'la',
    ogLocale: 'la_VA',
    nativeName: 'Latina',
    metaTitle: 'Temperamenta RaggieSoft — Lingua, Lectio & Sonus',
    metaDesc:
      'Constitue linguam, lumen, ordinem regulae, litteras Lectoris Librorum et sonum Conclavis Auditionis per omnia RaggieSoft.',
    heroBadge: 'TEMPERAMENTA CONIUNCTA • SPONTE SERVATA',
    heroTitle: 'Temperamenta RaggieSoft',
    heroLead:
      'Elige semel linguam, speciem lucis, formam litterarum atque optiones musicas per totum rete RaggieSoft.',
    navHub: 'Vestibulum RaggieSoft',
    navBooks: 'Book Reader',
    navMusic: 'The Listening Room',
    navBackstage: 'Backstage',
    navValdaura: 'Republica de Valdaura',
    navPieralta: 'Castèld de Pieralta',
    menuToggleLabel: 'Aperi indicem navigationis',
    skipLabel: 'Transi ad temperamenta',
    footApps: 'Instrumenta Computatri',
    footPrivacy: 'Lex Secreti',
    footTerms: 'Leges Usus',
    footAi: 'Ratio Artis Machinalis',
    fictionLabel: 'Monitum de Opere Ficto:',
    fictionBody: 'Omnes fabulae, personae, greges musici, vitae, academiae (inter quas CPI et VDU), res publicae et monumenta (inter quae Republica de Valdaura et Castèld de Pieralta), societates (OmniCorp, Apex Records) atque nomina cum « LLC », « Trust » vel « Holdings » per orbem RaggieSoft ficta sunt. RaggieSoft, RaggieSoft Home, Engine Room Records, Ocean View Archives et RaggieSoft Story Crossroads nomina propria Michaelis P. Ragsdale sunt.',
    licenseLine: '© 2026 Michael P. Ragsdale / RaggieSoft. Programmata sub licentia MIT; opera creativa sub CC BY-SA 4.0.',
    notFoundTitle: 'Pagina Non Inventa — Temperamenta RaggieSoft',
    notFoundHeading: 'Haec Pagina Non Inventa Est',
    notFoundBody: 'Redi ad sedem primariam Temperamentorum RaggieSoft.',
    notFoundCta: 'Aperi Temperamenta'
  }
];

function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* --------------------------------------------------------------------------
 * SECTION 2: PORTAL STYLESHEET (ADAPTIVE LIGHT / DARK / SEPIA + `< 768px` HEADER)
 * -------------------------------------------------------------------------- */
const PORTAL_CSS = `/**
 * RaggieSoft Settings Portal Stylesheet (https://settings.raggiesoft.com)
 * Adaptive Light, Dark, and Warm Sepia surfaces with >= 7:1 primary text contrast
 * and a single-row <= 768px mobile header collapsing into #header-navigation-panel.
 */
:root {
  --sp-bg: #f1f5f9;
  --sp-surface: #ffffff;
  --sp-border: #cbd5e1;
  --sp-heading: #0f172a;
  --sp-text: #1e293b;
  --sp-muted: #475569;
  --sp-accent: #1d4ed8;
  --sp-accent-soft: #dbeafe;
  --sp-header-bg: rgba(255, 255, 255, 0.94);
}

@media (prefers-color-scheme: dark) {
  html:not([data-theme="light"]):not(.theme-sepia) {
    --sp-bg: #060911;
    --sp-surface: #0f172a;
    --sp-border: #263349;
    --sp-heading: #f8fafc;
    --sp-text: #e2e8f0;
    --sp-muted: #cbd5e1;
    --sp-accent: #60a5fa;
    --sp-accent-soft: rgba(59, 130, 246, 0.18);
    --sp-header-bg: rgba(11, 16, 28, 0.94);
  }
}

html[data-theme="dark"] {
  --sp-bg: #060911;
  --sp-surface: #0f172a;
  --sp-border: #263349;
  --sp-heading: #f8fafc;
  --sp-text: #e2e8f0;
  --sp-muted: #cbd5e1;
  --sp-accent: #60a5fa;
  --sp-accent-soft: rgba(59, 130, 246, 0.18);
  --sp-header-bg: rgba(11, 16, 28, 0.94);
}

html.theme-sepia {
  --sp-bg: #efe6d2;
  --sp-surface: #fbf6ea;
  --sp-border: #cbbba0;
  --sp-heading: #2b2116;
  --sp-text: #382c1e;
  --sp-muted: #5c4b37;
  --sp-accent: #9a3412;
  --sp-accent-soft: #ffedd5;
  --sp-header-bg: rgba(251, 246, 234, 0.95);
}

*, *::before, *::after {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  background: var(--sp-bg);
  color: var(--sp-text);
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  line-height: 1.55;
  min-height: 100vh;
}

.sp-skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  z-index: 9999;
  padding: 0.7rem 1.1rem;
  background: var(--sp-accent);
  color: #ffffff;
  font-weight: 700;
  border-radius: 0 0 10px 0;
}

.sp-skip-link:focus {
  left: 0;
}

/* Single-Row Site Header (collapses cleanly below 980px / 768px) */
.site-header {
  position: sticky;
  top: 0;
  z-index: 60;
  background: var(--sp-header-bg);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--sp-border);
}

.sp-header-inner {
  max-width: 1120px;
  margin: 0 auto;
  height: 58px;
  padding: 0 1.25rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.sp-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  text-decoration: none;
  color: var(--sp-heading);
  font-weight: 800;
  font-size: 1.02rem;
  white-space: nowrap;
}

.sp-brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: var(--sp-accent-soft);
  color: var(--sp-accent);
}

.sp-desktop-nav {
  display: flex;
  align-items: center;
  gap: 0.3rem;
}

.sp-nav-link {
  display: inline-flex;
  align-items: center;
  min-height: 38px;
  padding: 0.35rem 0.7rem;
  border-radius: 8px;
  color: var(--sp-text);
  text-decoration: none;
  font-size: 0.88rem;
  font-weight: 650;
  white-space: nowrap;
}

.sp-nav-link:hover {
  background: var(--sp-accent-soft);
  color: var(--sp-heading);
}

.sp-menu-toggle {
  display: none;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  border: 1px solid var(--sp-border);
  background: var(--sp-surface);
  color: var(--sp-heading);
  cursor: pointer;
}

.sp-mobile-drawer {
  border-top: 1px solid var(--sp-border);
  background: var(--sp-surface);
  padding: 0.85rem 1.25rem 1.15rem;
}

.sp-mobile-drawer[hidden] {
  display: none !important;
}

.sp-mobile-links {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

@media (max-width: 960px) {
  .sp-desktop-nav {
    display: none;
  }
  .sp-menu-toggle {
    display: inline-flex;
  }
}

/* Hero Banner & Main Container */
.sp-main {
  max-width: 1120px;
  margin: 0 auto;
  padding: 1.85rem 1.25rem 3.5rem;
}

.sp-hero {
  margin-bottom: 1.5rem;
}

.sp-hero-badge {
  display: inline-block;
  padding: 0.28rem 0.7rem;
  border-radius: 999px;
  background: var(--sp-accent-soft);
  color: var(--sp-accent);
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.07em;
}

.sp-hero-title {
  margin: 0.55rem 0 0.45rem;
  font-size: clamp(1.85rem, 3.3vw, 2.55rem);
  font-weight: 850;
  letter-spacing: -0.02em;
  color: var(--sp-heading);
  line-height: 1.15;
}

.sp-hero-lead {
  margin: 0;
  max-width: 760px;
  font-size: 1.02rem;
  color: var(--sp-muted);
}

/* Footer & Mandatory Fictitious Entities Notice */
.sp-footer {
  border-top: 1px solid var(--sp-border);
  background: var(--sp-surface);
  padding: 2rem 1.25rem 2.6rem;
}

.sp-footer-inner {
  max-width: 1080px;
  margin: 0 auto;
  font-size: 0.85rem;
  color: var(--sp-muted);
}

.sp-footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.9rem 1.35rem;
  margin-bottom: 1rem;
}

.sp-footer-links a {
  color: var(--sp-heading);
  font-weight: 650;
  text-decoration: none;
}

.sp-footer-links a:hover {
  text-decoration: underline;
}

.sp-disclaimer {
  padding: 0.95rem 1.1rem;
  border-radius: 12px;
  border: 1px solid var(--sp-border);
  background: var(--sp-bg);
  line-height: 1.55;
  margin-bottom: 0.9rem;
}
`;

/* --------------------------------------------------------------------------
 * SECTION 3: HTML PAGE RENDERER (`index.html` & `404.html` PER LOCALE)
 * -------------------------------------------------------------------------- */
function renderPortalHtml(loc, isNotFound = false) {
  const isValdauran = Boolean(loc.suppressTranslate);
  const htmlExtraAttrs = isValdauran
    ? ' translate="no" class="notranslate"'
    : '';
  const noTranslateMeta = isValdauran
    ? '\n  <meta name="google" content="notranslate" />'
    : '';

  const pageTitle = isNotFound ? loc.notFoundTitle : loc.metaTitle;
  const pageDesc = loc.metaDesc;
  const canonicalTag = isNotFound
    ? '\n  <meta name="robots" content="noindex, follow" />'
    : '\n  <link rel="canonical" href="https://settings.raggiesoft.com/" />';
  const ogImage = 'https://assets.raggiesoft.com/raggiesoft-corporate/images/logo/raggiesoft-logo.png';

  const enFallback = PORTAL_LOCALES[0];
  const L = Object.assign({}, enFallback, loc);
  const mainInnerHtml = isNotFound
    ? `<div style="background:var(--sp-surface);border:1px solid var(--sp-border);border-radius:18px;padding:2.2rem 1.6rem;max-width:640px;">
        <h1 class="sp-hero-title" style="margin-top:0;" data-sp-i18n="notFoundHeading">${escapeHtml(L.notFoundHeading)}</h1>
        <p class="sp-hero-lead" style="margin-bottom:1.4rem;" data-sp-i18n="notFoundBody">${escapeHtml(L.notFoundBody)}</p>
        <a href="/" class="rss-btn rss-btn-primary" data-sp-i18n="notFoundCta">${escapeHtml(L.notFoundCta)}</a>
      </div>`
    : `<section class="sp-hero">
        <span class="sp-hero-badge" data-sp-i18n="heroBadge">${escapeHtml(L.heroBadge)}</span>
        <h1 class="sp-hero-title" data-sp-i18n="heroTitle">${escapeHtml(L.heroTitle)}</h1>
        <p class="sp-hero-lead" data-sp-i18n="heroLead">${escapeHtml(L.heroLead)}</p>
      </section>
      <rs-settings-panel></rs-settings-panel>`;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(loc.htmlLang)}" data-site-locale="${escapeHtml(loc.code)}"${htmlExtraAttrs}>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="color-scheme" content="light dark" />${noTranslateMeta}
  <script>
    (function () {
      try {
        var stored = localStorage.getItem('raggiesoft-site-settings');
        var mode = stored ? (JSON.parse(stored).theme || 'auto') : 'auto';
        var sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        var root = document.documentElement;
        if (mode === 'sepia') {
          root.classList.add('theme-sepia');
          root.setAttribute('data-theme', 'light');
        } else if (mode === 'dark') {
          root.setAttribute('data-theme', 'dark');
        } else if (mode === 'light') {
          root.setAttribute('data-theme', 'light');
        } else {
          root.setAttribute('data-theme', sysDark ? 'dark' : 'light');
        }
      } catch (e) {}
    })();
  </script>
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(pageDesc)}" />
  <meta name="author" content="Michael P. Ragsdale" />${canonicalTag}

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="RaggieSoft Settings" />
  <meta property="og:locale" content="${escapeHtml(loc.ogLocale)}" />
  <meta property="og:url" content="https://settings.raggiesoft.com/" />
  <meta property="og:title" content="${escapeHtml(loc.metaTitle)}" />
  <meta property="og:description" content="${escapeHtml(pageDesc)}" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:image:secure_url" content="${ogImage}" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${escapeHtml(loc.metaTitle)}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(loc.metaTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(pageDesc)}" />
  <meta name="twitter:image" content="${ogImage}" />
  <meta name="twitter:image:alt" content="${escapeHtml(loc.metaTitle)}" />

  <link rel="icon" href="https://assets.raggiesoft.com/common/images/favicons/favicon.ico" sizes="any" />
  <link rel="apple-touch-icon" href="https://assets.raggiesoft.com/common/images/favicons/apple-touch-icon.png" />
  <link rel="preconnect" href="https://assets.raggiesoft.com" crossorigin />
  <link rel="stylesheet" href="https://assets.raggiesoft.com/common/css/raggiesoft-network.css?v=${ASSET_VER}" />
  <link rel="stylesheet" href="https://assets.raggiesoft.com/common/css/raggiesoft-settings.css?v=${ASSET_VER}" />
  <link rel="stylesheet" href="/assets/portal.css?v=${ASSET_VER}" />
</head>
<body>
  <a href="#main-content" class="sp-skip-link" data-sp-i18n="skipLabel">${escapeHtml(L.skipLabel)}</a>

  <nav class="rs-network-bar" aria-label="RaggieSoft Network">
    <div class="rs-network-bar-inner">
      <span class="rs-network-label">+ RAGGIESOFT NETWORK:</span>
      <ul class="rs-network-links">
        <li><a href="https://raggiesoft.com">Hub</a></li>
        <li><a href="https://books.raggiesoft.com">Ocean View</a></li>
        <li><a href="https://music.raggiesoft.com">Engine Room</a></li>
        <li><a href="https://settings.raggiesoft.com" aria-current="page" class="is-active">Settings</a></li>
      </ul>
    </div>
  </nav>

  <header class="site-header">
    <div class="sp-header-inner">
      <a href="/" class="sp-brand">
        <span class="sp-brand-mark" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="4" y1="6" x2="20" y2="6"></line>
            <line x1="4" y1="12" x2="20" y2="12"></line>
            <line x1="4" y1="18" x2="20" y2="18"></line>
            <circle cx="9" cy="6" r="2.2"></circle>
            <circle cx="15" cy="12" r="2.2"></circle>
            <circle cx="10" cy="18" r="2.2"></circle>
          </svg>
        </span>
        <span data-sp-i18n="heroTitle">${escapeHtml(L.heroTitle)}</span>
      </a>

      <nav class="sp-desktop-nav" aria-label="RaggieSoft Properties">
        <a href="https://raggiesoft.com" class="sp-nav-link" data-sp-i18n="navHub">${escapeHtml(L.navHub)}</a>
        <a href="https://books.raggiesoft.com" class="sp-nav-link" data-sp-i18n="navBooks">${escapeHtml(L.navBooks)}</a>
        <a href="https://music.raggiesoft.com" class="sp-nav-link" data-sp-i18n="navMusic">${escapeHtml(L.navMusic)}</a>
        <a href="https://backstage.raggiesoft.com" class="sp-nav-link" data-sp-i18n="navBackstage">${escapeHtml(L.navBackstage)}</a>
        <a href="https://valdaura.raggiesoft.com" class="sp-nav-link" lang="x-valdauran" translate="no">${escapeHtml(L.navValdaura)}</a>
        <a href="https://pieralta.raggiesoft.com" class="sp-nav-link" lang="x-valdauran" translate="no">${escapeHtml(L.navPieralta)}</a>
      </nav>

      <button
        type="button"
        id="sp-mobile-toggle"
        class="sp-menu-toggle"
        aria-label="${escapeHtml(L.menuToggleLabel)}"
        data-sp-aria="menuToggleLabel"
        aria-controls="header-navigation-panel"
        aria-expanded="false"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <line x1="4" y1="7" x2="20" y2="7"></line>
          <line x1="4" y1="12" x2="20" y2="12"></line>
          <line x1="4" y1="17" x2="20" y2="17"></line>
        </svg>
      </button>
    </div>

    <div id="header-navigation-panel" class="sp-mobile-drawer" hidden>
      <nav class="sp-mobile-links" aria-label="Mobile Navigation">
        <a href="https://raggiesoft.com" class="sp-nav-link" data-sp-i18n="navHub">${escapeHtml(L.navHub)}</a>
        <a href="https://books.raggiesoft.com" class="sp-nav-link" data-sp-i18n="navBooks">${escapeHtml(L.navBooks)}</a>
        <a href="https://music.raggiesoft.com" class="sp-nav-link" data-sp-i18n="navMusic">${escapeHtml(L.navMusic)}</a>
        <a href="https://backstage.raggiesoft.com" class="sp-nav-link" data-sp-i18n="navBackstage">${escapeHtml(L.navBackstage)}</a>
        <a href="https://valdaura.raggiesoft.com" class="sp-nav-link" lang="x-valdauran" translate="no">${escapeHtml(L.navValdaura)}</a>
        <a href="https://pieralta.raggiesoft.com" class="sp-nav-link" lang="x-valdauran" translate="no">${escapeHtml(L.navPieralta)}</a>
      </nav>
    </div>
  </header>

  <main id="main-content" class="sp-main">
    ${mainInnerHtml}
  </main>

  <footer class="sp-footer">
    <div class="sp-footer-inner">
      <div class="sp-footer-links">
        <a href="https://raggiesoft.com" data-sp-i18n="navHub">${escapeHtml(L.navHub)}</a>
        <a href="https://books.raggiesoft.com" data-sp-i18n="navBooks">${escapeHtml(L.navBooks)}</a>
        <a href="https://music.raggiesoft.com" data-sp-i18n="navMusic">${escapeHtml(L.navMusic)}</a>
        <a href="https://backstage.raggiesoft.com" data-sp-i18n="navBackstage">${escapeHtml(L.navBackstage)}</a>
        <a href="https://launcher.raggiesoft.com" data-sp-i18n="footApps">${escapeHtml(L.footApps)}</a>
        <a href="https://raggiesoft.com/about/privacy" data-sp-i18n="footPrivacy">${escapeHtml(L.footPrivacy)}</a>
        <a href="https://raggiesoft.com/about/terms" data-sp-i18n="footTerms">${escapeHtml(L.footTerms)}</a>
        <a href="https://raggiesoft.com/about/ai-disclaimer" data-sp-i18n="footAi">${escapeHtml(L.footAi)}</a>
      </div>
      <div class="sp-disclaimer" role="note">
        <strong data-sp-i18n="fictionLabel">${escapeHtml(L.fictionLabel)}</strong> <span data-sp-i18n="fictionBody">${escapeHtml(L.fictionBody)}</span>
      </div>
      <p style="margin:0;" data-sp-i18n="licenseLine">${escapeHtml(L.licenseLine)}</p>
    </div>
  </footer>

  <script>
    (function () {
      var PORTAL_COPY = ${JSON.stringify(
        Object.fromEntries(
          PORTAL_LOCALES.map((item) => [item.code, Object.assign({}, enFallback, item)])
        )
      )};
      var IS_404 = ${isNotFound ? 'true' : 'false'};

      function readLocaleCookie() {
        try {
          var parts = (document.cookie || '').split(';');
          for (var i = 0; i < parts.length; i++) {
            var kv = parts[i].trim();
            if (kv.indexOf('rs_valdaura_locale=') === 0) {
              return decodeURIComponent(kv.slice(19)).toLowerCase();
            }
          }
        } catch (e) {}
        return '';
      }

      function applyPortalOuterLocale(rawCode) {
        var code = String(rawCode || '').toLowerCase();
        if (!PORTAL_COPY[code]) {
          code = readLocaleCookie();
        }
        if (!PORTAL_COPY[code]) return;
        var entry = PORTAL_COPY[code];
        document.title = IS_404 ? entry.notFoundTitle : entry.metaTitle;
        var root = document.documentElement;
        root.setAttribute('lang', entry.htmlLang || 'en-US');
        root.setAttribute('data-site-locale', code);
        var existingMeta = document.head ? document.head.querySelector('meta[name="google"][content="notranslate"]') : null;
        if (entry.suppressTranslate) {
          root.setAttribute('translate', 'no');
          root.classList.add('notranslate');
          if (!existingMeta && document.head) {
            var m = document.createElement('meta');
            m.setAttribute('name', 'google');
            m.setAttribute('content', 'notranslate');
            document.head.appendChild(m);
          }
        } else {
          root.removeAttribute('translate');
          root.classList.remove('notranslate');
          if (existingMeta && existingMeta.parentNode) existingMeta.parentNode.removeChild(existingMeta);
        }

        var nodes = document.querySelectorAll('[data-sp-i18n]');
        for (var n = 0; n < nodes.length; n++) {
          var key = nodes[n].getAttribute('data-sp-i18n');
          if (key && entry[key]) nodes[n].textContent = entry[key];
        }
        var ariaNodes = document.querySelectorAll('[data-sp-aria]');
        for (var a = 0; a < ariaNodes.length; a++) {
          var aKey = ariaNodes[a].getAttribute('data-sp-aria');
          if (aKey && entry[aKey]) ariaNodes[a].setAttribute('aria-label', entry[aKey]);
        }
      }

      applyPortalOuterLocale('');
      window.addEventListener('rs:locale-change', function (ev) {
        var next = ev && ev.detail && ev.detail.locale ? ev.detail.locale : '';
        applyPortalOuterLocale(next);
      });

      var btn = document.getElementById('sp-mobile-toggle');
      var panel = document.getElementById('header-navigation-panel');
      if (!btn || !panel) return;
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        panel.hidden = open;
      });
    })();
  </script>
  <script src="https://assets.raggiesoft.com/common/js/raggiesoft-settings.js?v=${ASSET_VER}" defer></script>
  <script src="https://assets.raggiesoft.com/common/js/raggiesoft-network.js?v=${ASSET_VER}" defer></script>
</body>
</html>
`;
}

/* --------------------------------------------------------------------------
 * SECTION 4: STATIC CORS SETTINGS SCHEMA (`/api/v1/schema.json`) & BRIDGE
 * -------------------------------------------------------------------------- */
function buildSchemaJson() {
  return {
    schemaVersion: 1,
    portalUrl: 'https://settings.raggiesoft.com/',
    sdkScriptUrl: 'https://assets.raggiesoft.com/common/js/raggiesoft-settings.js',
    sdkStylesheetUrl: 'https://assets.raggiesoft.com/common/css/raggiesoft-settings.css',
    bridgeUrl: 'https://settings.raggiesoft.com/api/v1/bridge.html',
    desktopProtocol: 'raggiesoft-settings://apply?s=',
    cookie: {
      name: 'rs_prefs_v1',
      localeCookieName: 'rs_valdaura_locale',
      uiShellCookieName: 'rs_ui_shell_prefs',
      domain: '.raggiesoft.com',
      path: '/',
      maxAgeSeconds: 31536000,
      sameSite: 'Lax'
    },
    desktopPaths: {
      windowsRoamingJson: '%APPDATA%\\RaggieSoft\\preferences.json',
      windowsUiShellJson: '%LOCALAPPDATA%\\RaggieSoft\\ui-preferences.json',
      windowsBroadcastMessage: 'RaggieSoft.PreferencesChanged',
      macApplicationSupportJson: '~/Library/Application Support/RaggieSoft/preferences.json',
      macAppGroupSuite: 'group.com.raggiesoft.shared',
      macDistributedNotification: 'com.raggiesoft.preferencesChanged'
    },
    supportedLocales: PORTAL_LOCALES.map((l) => ({
      code: l.code,
      htmlLang: l.htmlLang,
      nativeName: l.nativeName,
      suppressTranslate: Boolean(l.suppressTranslate)
    })),
    defaults: {
      general: { locale: 'en-us', colorMode: 'auto', reducedMotion: 'auto' },
      layout: { consumerDefaultUiMode: 'workstation_classic', ribbonExpanded: false, ribbonShowMenuBar: false },
      books: {
        theme: 'auto',
        fontFamily: 'system',
        fontSize: 1.15,
        lineHeight: '1.8',
        readingFlow: 'paged',
        pageSpread: 'auto',
        lineFocusMode: 'off',
        footerStatusMode: 'pages',
        width: 'default',
        translationMode: 'original',
        autoPlayAudio: false,
        customThemeEnabled: true,
        eveningWindDown: false,
        showOfflineCta: true,
        launchBehavior: 'home'
      },
      music: {
        preferredDsp: 'spotify',
        autoplayDeepLinks: false,
        colorMode: 'auto',
        theme: 'studio',
        streamingQuality: 'auto',
        soundPreset: 'studio',
        crossfadeSeconds: 0
      },
      backstage: {
        colorScheme: 'system',
        visualStyle: 'default',
        palette: 'default'
      }
    },
    enums: {
      generalColorMode: ['auto', 'light', 'dark', 'sepia'],
      reducedMotion: ['auto', 'reduce'],
      consumerDefaultUiMode: ['workstation_classic', 'fluent_compact', 'tabbed_ribbon'],
      bookTheme: ['auto', 'sepia-system', 'light', 'sepia', 'dark', 'dark-sepia'],
      bookFontFamily: ['system', 'georgia', 'lora', 'inter', 'atkinson', 'opendyslexic'],
      bookLineHeight: ['1.4', '1.6', '1.8', '2.0'],
      bookReadingFlow: ['paged', 'scroll'],
      bookPageSpread: ['auto', 'single'],
      bookLineFocusMode: ['off', 'narrow', 'wide'],
      bookFooterStatusMode: ['pages', 'time', 'minimal'],
      bookWidth: ['default', 'wide', 'full'],
      bookTranslationMode: ['original', 'translated'],
      bookLaunchBehavior: ['home', 'resume'],
      musicPreferredDsp: ['spotify', 'apple', 'amazon', 'youtube'],
      musicColorMode: ['auto', 'light', 'dark'],
      musicTheme: ['studio', 'industrial', 'sepia', 'stardust', 'solstice'],
      musicStreamingQuality: ['auto', 'high', 'saver'],
      musicSoundPreset: ['studio', 'vinyl', 'vocals', 'night'],
      musicCrossfadeSeconds: [0, 2, 4, 6],
      backstageColorScheme: ['system', 'light', 'dark'],
      backstageVisualStyle: ['default', 'awesome', 'glossy', 'mellow', 'premium'],
      backstagePalette: ['default', 'elegant', 'natural', 'vogue']
    }
  };
}

function renderBridgeHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="robots" content="noindex, nofollow" />
  <title>RaggieSoft Settings PWA Sync Bridge</title>
  <script src="https://assets.raggiesoft.com/common/js/raggiesoft-settings.js?v=${ASSET_VER}"></script>
</head>
<body>
<script>
  /**
   * First-party cross-subdomain PWA preference bridge.
   * Accepts postMessage calls ONLY from https://raggiesoft.com and https://*.raggiesoft.com
   * so installed standalone PWAs can query or update network-wide preferences in-app.
   */
  (function () {
    function isTrustedRaggieSoftOrigin(origin) {
      if (!origin || typeof origin !== 'string') return false;
      try {
        var u = new URL(origin);
        if (u.protocol !== 'https:' && u.hostname !== 'localhost') return false;
        return u.hostname === 'raggiesoft.com' ||
          u.hostname === 'localhost' ||
          /\\.raggiesoft\\.com$/i.test(u.hostname);
      } catch (_e) {
        return false;
      }
    }

    window.addEventListener('message', function (ev) {
      if (!isTrustedRaggieSoftOrigin(ev.origin)) return;
      var msg = ev.data;
      if (!msg || typeof msg !== 'object') return;
      var api = window.RaggieSoftSettings;
      if (!api) return;

      if (msg.type === 'rs-settings:bridge-get') {
        var current = api.get();
        ev.source.postMessage({
          type: 'rs-settings:bridge-ack',
          requestId: msg.requestId || null,
          prefs: current,
          compactToken: api.encodeCompactToken(current)
        }, ev.origin);
      } else if (msg.type === 'rs-settings:bridge-set' && msg.prefs) {
        var saved = api.set(msg.prefs);
        ev.source.postMessage({
          type: 'rs-settings:bridge-ack',
          requestId: msg.requestId || null,
          prefs: saved,
          compactToken: api.encodeCompactToken(saved)
        }, ev.origin);
      }
    });
  })();
</script>
</body>
</html>
`;
}

/* --------------------------------------------------------------------------
 * SECTION 5: BUILD EXECUTION, VALIDATION GATES & LOCAL DEV SERVER
 * -------------------------------------------------------------------------- */
function buildAll() {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(DIST_DIR, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(DIST_DIR, 'api', 'v1'), { recursive: true });

  fs.writeFileSync(path.join(DIST_DIR, 'assets', 'portal.css'), PORTAL_CSS, 'utf8');

  const errors = [];

  const activeLocales = PORTAL_LOCALES.filter((l) => l.code === 'en-us');
  for (const loc of activeLocales) {
    if (loc.metaTitle.length > 60) {
      errors.push(`[${loc.code}] metaTitle exceeds 60 chars (${loc.metaTitle.length}): ${loc.metaTitle}`);
    }
    if (loc.metaDesc.length > 155) {
      errors.push(`[${loc.code}] metaDesc exceeds 155 chars (${loc.metaDesc.length}): ${loc.metaDesc}`);
    }

    const locDir = path.join(DIST_DIR, '_locales', loc.code);
    fs.mkdirSync(locDir, { recursive: true });

    const indexHtml = renderPortalHtml(loc, false);
    const notFoundHtml = renderPortalHtml(loc, true);

    if (loc.suppressTranslate && !indexHtml.includes('content="notranslate"')) {
      errors.push(`[${loc.code}] Missing <meta name="google" content="notranslate" />`);
    }

    fs.writeFileSync(path.join(locDir, 'index.html'), indexHtml, 'utf8');
    fs.writeFileSync(path.join(locDir, '404.html'), notFoundHtml, 'utf8');

    if (loc.code === 'en-us') {
      fs.writeFileSync(path.join(DIST_DIR, 'index.html'), indexHtml, 'utf8');
      fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');
    }
  }

  const schemaJsonStr = JSON.stringify(buildSchemaJson(), null, 2) + '\n';
  JSON.parse(schemaJsonStr);
  fs.writeFileSync(path.join(DIST_DIR, 'api', 'v1', 'schema.json'), schemaJsonStr, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'api', 'v1', 'bridge.html'), renderBridgeHtml(), 'utf8');

  fs.writeFileSync(
    path.join(DIST_DIR, 'robots.txt'),
    'User-agent: *\nAllow: /\nDisallow: /api/v1/bridge.html\nSitemap: https://settings.raggiesoft.com/sitemap.xml\n',
    'utf8'
  );

  fs.writeFileSync(
    path.join(DIST_DIR, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      '  <url>\n' +
      '    <loc>https://settings.raggiesoft.com/</loc>\n' +
      '    <changefreq>monthly</changefreq>\n' +
      '    <priority>0.7</priority>\n' +
      '  </url>\n' +
      '</urlset>\n',
    'utf8'
  );

  if (errors.length > 0) {
    console.error('Build validation failed:\n' + errors.join('\n'));
    process.exit(1);
  }

  console.log(
    `Built settings.raggiesoft.com (${activeLocales.length} locale [en-US] + /api/v1/schema.json + /api/v1/bridge.html) -> ${DIST_DIR}`
  );
}

buildAll();

if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT || 4195);
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8'
  };
  http
    .createServer((req, res) => {
      const u = new URL(req.url || '/', `http://localhost:${port}`);
      const qLang = (u.searchParams.get('lang') || '').toLowerCase();
      const cookieMatch = (req.headers.cookie || '').match(/rs_valdaura_locale=([^;]+)/);
      const cLang = cookieMatch ? decodeURIComponent(cookieMatch[1]).toLowerCase() : '';
      const activeLang = qLang || cLang || 'en-us';
      let rel = u.pathname === '/' ? '/index.html' : u.pathname;
      let candidate = path.join(DIST_DIR, '_locales', activeLang, rel);
      if (!fs.existsSync(candidate)) candidate = path.join(DIST_DIR, rel);
      if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(fs.readFileSync(path.join(DIST_DIR, '404.html')));
        return;
      }
      const ext = path.extname(candidate);
      res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
      res.end(fs.readFileSync(candidate));
    })
    .listen(port, () => {
      console.log(`Previewing settings.raggiesoft.com on http://localhost:${port}`);
    });
}
