/** Textes français (langue par défaut). La structure fait foi pour toutes les langues. */
export const fr = {
  nav: {
    features: "Fonctionnalités",
    pricing: "Tarifs",
    faq: "FAQ",
    login: "Connexion",
    cta: "Créer mon mariage",
    menu: "Menu",
    skip: "Aller au contenu",
    home: "Madéwo, accueil",
    mainNav: "Navigation principale",
    switchLabel: "English",
    switchAria: "Read in English",
  },
  meta: {
    homeTitle: "Madéwo — Je vais te marier",
    homeDescription:
      "Vos invitations, vos invités, votre grand jour. Tout au même endroit : carte d'invitation par IA, envoi WhatsApp, QR code personnel et contrôle d'entrée.",
    pricingTitle: "Tarifs",
    pricingDescription:
      "Gratuit jusqu'à 20 invités, puis un paiement unique par mariage, par mobile money. Forfaits Essentiel, Standard et Premium.",
    faqTitle: "Questions fréquentes",
    faqDescription:
      "WhatsApp, sécurité des QR codes, scanner hors ligne, confidentialité des photos, cagnotte, remboursement.",
  },
  addons: {
    title: "Options à l'unité",
    soon: "bientôt",
    labels: {
      AI_10: "10 générations IA",
      GUESTS_100: "+100 invités",
      TEMPLATE_PREMIUM: "Template premium",
      PDF_HD: "Impression PDF haute définition",
      POT_ESSENTIEL: "Cagnotte (forfait Essentiel)",
    },
    note: (rate: number, potLive: boolean) =>
      `Cagnotte${potLive ? "" : " (bientôt disponible)"} : commission de ${rate} % sur chaque contribution, affichée à l'invité avant qu'il ne paie. Incluse à partir du forfait Standard, en option pour l'Essentiel. Mise à niveau possible à tout moment : vous ne payez que la différence.`,
  },
  hero: {
    eyebrow: "Invitations · Invités · Jour J",
    script: "Madéwo",
    title: "Je vais te marier",
    subtitle:
      "Vos invitations, vos invités, votre grand jour. Tout au même endroit.",
    cta: "Créer mon mariage",
    install: "Installer l'application",
    payments:
      "Paiement par mobile money : Orange Money, MTN MoMo, Wave, Moov, T-Money, Flooz.",
    scrollHint: "Défilez pour découvrir l'histoire",
    imageAlt:
      "Mariage traditionnel : en kente blanc et or, parés de colliers en perles d'or, le marié glisse l'alliance au doigt de la mariée, devant un décor de roses blanches.",
  },
  story: {
    ariaLabel: "L'histoire d'un mariage avec Madéwo",
    progressLabel: "Chapitres de l'histoire",
    scrollCue: "Continuez à défiler",
    chapters: [
      {
        id: "enveloppe",
        label: "L'enveloppe",
        eyebrow: "Chapitre 01 · La carte",
        title: "Tout commence par une enveloppe qui s'ouvre",
        text: "Le sceau de cire s'efface, le rabat se soulève et votre carte apparaît. Votre portrait sublimé par l'IA, vos prénoms calligraphiés, la date et le lieu sans la moindre faute.",
      },
      {
        id: "envoi",
        label: "L'envoi",
        eyebrow: "Chapitre 02 · WhatsApp",
        title: "Chaque invité reçoit la sienne sur WhatsApp",
        text: "En un geste, vos invitations partent vers chaque proche avec un lien personnel. Une carte transférée n'ouvre aucune porte : chacun a sa propre invitation.",
      },
      {
        id: "reponses",
        label: "Les réponses",
        eyebrow: "Chapitre 03 · RSVP & Tables",
        title: "Les « oui » arrivent, les tables se remplissent",
        text: "Qui vient, avec combien de places, quel régime alimentaire : tout se met à jour en direct. Chaque invité confirmé trouve sa place à table.",
      },
      {
        id: "jour-j",
        label: "Le jour J",
        eyebrow: "Chapitre 04 · L'entrée",
        title: "À l'entrée, un scan suffit",
        text: "Chaque page personnelle porte un QR signé. Vos agents scannent avec leur téléphone : vert, on entre. Même quand le réseau tombe.",
      },
    ],
    sentCards: [
      {
        name: "Famille Mensah",
        detail: "2 places · Dot & Réception",
        reply: "Nous serons là avec joie !",
        table: "Table 7",
        status: "Confirmé",
      },
      {
        name: "Tante Afi",
        detail: "1 place · Dot & Mairie",
        reply: "Merci pour cette belle carte",
        table: "Table 2",
        status: "Confirmé",
      },
      {
        name: "Oncle Koffi",
        detail: "3 places · Toutes cérémonies",
        reply: "Hâte de vous célébrer",
        table: "Table 1",
        status: "Confirmé",
      },
      {
        name: "Amis de la chorale",
        detail: "4 places · Église & Réception",
        reply: "On prépare la chanson",
        table: "Table 12",
        status: "En attente",
      },
    ],
    deliveryBadge: "Envoyée",
    confirmedUnit: "invités confirmés",
    confirmedTarget: 142,
    seatingLabel: "Plan de table mis à jour",
    offlineBadge: "Même sans réseau",
    admitted: "Admis",
    guestName: "Famille Mensah",
    guestDetail: "2 places · Table 7",
    arrivedLabel: "invités arrivés",
    scanning: "Scan du QR en cours…",
    passLabel: "Pass personnel · Non transférable",
  },
  meaning: {
    eyebrow: "Le sens du nom",
    line: "En ewé, « Madéwo » veut dire « je vais te marier ».",
    sub: "Une promesse faite bien avant la fête. Nous nous occupons du reste.",
    photos: [
      {
        src: "/couples/couple-yoruba.webp",
        width: 900,
        height: 1200,
        caption: "Mariage traditionnel",
        alt: "Les mariés en dentelle blanche, elle coiffée d'un gélé, il la tient dans ses bras ; ils se regardent en souriant.",
      },
      {
        src: "/couples/couple-civil.webp",
        width: 900,
        height: 1125,
        caption: "Mariage civil",
        alt: "La mariée en robe courte blanche, un bouquet de roses blanches à la main, enlacée par le marié en costume noir dans une allée arborée.",
      },
    ],
  },
  card: {
    eyebrow: "La carte qui fait parler",
    title: "Une invitation qu'on a envie d'ouvrir",
    text: "Votre portrait sublimé par l'IA, vos prénoms en lettres manuscrites, la date et le lieu posés sans la moindre faute. Sur le téléphone de chaque invité, la carte s'ouvre comme une enveloppe.",
    hint: "Inclinez la carte du doigt ou de la souris.",
    open: "Ouvrir l'enveloppe",
    close: "Refermer",
    templatesLabel: "Modèles de carte",
    sampleNames: ["Akossiwa", "Komlan"] as const,
    sampleInvite:
      "Avec leurs familles, ils vous invitent à célébrer leur union",
    templates: {
      dot: {
        label: "Dot",
        heading: "La cérémonie de mariage traditionnel de",
        date: "Samedi 13 mars 2027",
        time: "à 10 h, Lomé",
      },
      mairie: {
        label: "Mairie",
        heading: "Le mariage civil de",
        date: "Vendredi 19 mars 2027",
        time: "à 11 h, Hôtel de ville",
      },
      eglise: {
        label: "Église",
        heading: "La bénédiction nuptiale de",
        date: "Samedi 20 mars 2027",
        time: "à 14 h, Cathédrale",
      },
      reception: {
        label: "Réception",
        heading: "La soirée de mariage de",
        date: "Samedi 20 mars 2027",
        time: "à 19 h, Salle des fêtes",
      },
    },
  },
  how: {
    eyebrow: "Comment ça marche",
    title: "Quatre étapes, du « oui » au jour J",
    steps: [
      {
        title: "Créez l'événement",
        text: "Vos noms, la date, la ville, puis chaque cérémonie : dot, mairie, église, réception.",
      },
      {
        title: "Générez la carte",
        text: "Envoyez une photo de vous deux : l'IA crée votre portrait, l'app pose les textes sans faute.",
      },
      {
        title: "Envoyez sur WhatsApp",
        text: "Chaque invité reçoit son lien personnel. Vous suivez les réponses en temps réel.",
      },
      {
        title: "Scannez à l'entrée",
        text: "Un QR par invité, valable pour ses places. Même sans réseau, personne n'entre deux fois.",
      },
    ],
  },
  dayJ: {
    eyebrow: "Le jour J",
    title: "À l'entrée, un scan suffit",
    text: "Vos agents scannent le QR de chaque invité avec leur téléphone. Vert : on entre. Orange : déjà entré ou pas invité à cette cérémonie. Rouge : faux QR.",
    points: [
      "Fonctionne même quand le réseau tombe",
      "Un QR par invité, valable pour toutes ses places",
      "Une carte transférée n'ouvre pas la porte",
    ],
    counterLabel: "invités arrivés",
    demoLabel: "Démonstration",
    scanning: "Scan en cours…",
    admitted: "Admis",
    guestName: "Famille Mensah",
    guestDetail: "2 places · Table 7",
  },
  features: {
    eyebrow: "Fonctionnalités",
    title: "Tout le mariage dans votre poche",
    items: [
      {
        key: "rsvp",
        title: "RSVP en temps réel",
        text: "Qui vient, avec combien de personnes, régime alimentaire : tout se met à jour sous vos yeux.",
      },
      {
        key: "tables",
        title: "Plan de table",
        text: "Glissez, déposez. Le numéro de table s'affiche sur la page de l'invité et à l'entrée.",
      },
      {
        key: "pot",
        title: "Cagnotte",
        text: "Optionnelle, activable d'une case. Vos proches participent par mobile money.",
      },
      {
        key: "budget",
        title: "Budget et checklist",
        text: "Prévu, dépensé, reste à payer. Une checklist préremplie de J-180 à J+7.",
      },
      {
        key: "album",
        title: "Album partagé",
        text: "Vos invités déposent leurs photos de la fête dans un album privé.",
      },
      {
        key: "wall",
        title: "Mur de vœux",
        text: "Les messages des invités s'affichent en direct, à projeter pendant la réception.",
      },
    ],
  },
  pricing: {
    eyebrow: "Tarifs",
    title: "Un seul paiement par mariage",
    subtitle:
      "Commencez gratuitement jusqu'à 20 invités. Au-delà, un paiement unique par mobile money, sans abonnement.",
    recommended: "Recommandé",
    guests: (n: number | null) =>
      n === null ? "Invités illimités" : `Jusqu'à ${n} invités`,
    ai: (n: number) => `${n} générations de portrait IA`,
    choose: "Choisir",
    free: "Gratuit",
    noAi: "Votre photo, sans IA",
    startFree: "Commencer",
    noPayment: "sans paiement",
    perEvent: "par événement",
    note: "Prix en FCFA, paiement unique. Options à l'unité : générations IA, invités supplémentaires, templates premium, PDF haute définition.",
    methods: "Moyens de paiement acceptés",
  },
  faq: {
    eyebrow: "Questions fréquentes",
    title: "Vous vous demandez sûrement…",
    items: [
      {
        q: "Comment les invitations partent-elles sur WhatsApp ?",
        a: "Depuis votre téléphone. Pour chaque invité, Madéwo prépare le message personnalisé avec son lien : vous n'avez qu'à appuyer sur « Envoyer ». Le mode rafale enchaîne les invités un par un et coche ceux déjà servis. L'envoi automatique est prévu pour le forfait Premium.",
      },
      {
        q: "Un invité peut-il transférer son QR code ?",
        a: "La carte partagée sur WhatsApp est la même pour tous et ne contient aucun QR : la transférer n'ouvre aucune porte. Le QR se trouve sur la page personnelle de chaque invité. Il est signé, ne contient aucune donnée personnelle et ne vaut que pour ses places et ses cérémonies. Une fois toutes les places utilisées, le scanner affiche « Déjà entré ». En cas de doute, vous révoquez tous les QR d'un clic.",
      },
      {
        q: "Le scanner fonctionne-t-il sans réseau ?",
        a: "Oui. La veille, l'agent appuie sur « Préparer le jour J » : la liste des invités est enregistrée sur son téléphone. Le jour J, les scans sont vérifiés sur place et synchronisés dès que le réseau revient.",
      },
      {
        q: "Que deviennent nos photos ?",
        a: "Elles sont stockées dans un espace privé, jamais publiques, et servent uniquement à créer votre carte. Les photos d'origine sont supprimées 30 jours après le mariage. Les images créées par l'IA portent un filigrane invisible (SynthID) ajouté par Google.",
      },
      {
        q: "Comment fonctionne la cagnotte ?",
        a: "Elle est désactivée par défaut : vous l'activez d'une case à cocher. Vos invités participent par mobile money depuis leur page. L'argent est collecté et reversé par notre partenaire de paiement, il ne transite pas par Madéwo. La commission est affichée à l'invité avant qu'il ne paie.",
      },
      {
        q: "Puis-je être remboursé ?",
        a: "Tant qu'aucune invitation n'a été envoyée, écrivez-nous sur WhatsApp : nous étudions chaque demande. Les conditions exactes figurent dans nos conditions générales.",
      },
    ],
    more: "Toutes les questions",
    moreHref: "/faq",
  },
  finalCta: {
    title: "Votre grand jour mérite mieux que des cartes papier",
    text: "Créez votre mariage en quelques minutes. Gratuit jusqu'à 20 invités, sans carte bancaire.",
    cta: "Créer mon mariage",
  },
  footer: {
    tagline: "Je vais te marier.",
    contact: "Nous écrire sur WhatsApp",
    legal: "Conditions générales",
    privacy: "Confidentialité",
    pricing: "Tarifs",
    faq: "FAQ",
    guides: "Guides mariage",
    rights: "Tous droits réservés.",
  },
} as const;

type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : T extends object
        ? { readonly [K in keyof T]: Widen<T[K]> }
        : T;

export type Dictionary = Widen<typeof fr>;
