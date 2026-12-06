/**
 * Guides (contenu SEO). Rédaction prudente : les coutumes varient selon les familles,
 * les ethnies et les régions ; aucun chiffre ni témoignage inventé.
 */

export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  /** Modèle de message à copier. */
  | { type: "template"; title: string; text: string }
  | { type: "tip"; text: string };

export type Guide = {
  slug: string;
  title: string;
  description: string;
  /** Résumé affiché dans la liste des guides. */
  excerpt: string;
  published: string;
  readingMinutes: number;
  blocks: GuideBlock[];
};

export const GUIDES: Guide[] = [
  {
    slug: "organiser-une-dot-au-togo",
    title: "Organiser une dot au Togo : étapes, liste et calendrier",
    description:
      "Rencontre des familles, liste de la dot, jour de la cérémonie et invités : les étapes d'une dot bien préparée au Togo, avec un calendrier et une checklist.",
    excerpt:
      "Des premières démarches entre familles au jour de la cérémonie : une trame claire pour préparer la dot sans rien oublier.",
    published: "2026-12-06",
    readingMinutes: 6,
    blocks: [
      {
        type: "p",
        text: "La dot, ou mariage coutumier, est souvent la première grande cérémonie d'un mariage au Togo. C'est le moment où deux familles s'unissent officiellement, bien avant la mairie, l'église ou la réception. Les usages varient d'une famille à l'autre, selon les ethnies (Ewé, Mina, Kabyè, Ouatchi…) et les régions : ce guide propose une trame générale, à adapter avec vos aînés.",
      },
      { type: "h2", text: "Les grandes étapes" },
      {
        type: "ol",
        items: [
          "La prise de contact : la famille du fiancé fait connaître ses intentions à la famille de la fiancée, souvent par l'intermédiaire d'un aîné ou d'un porte-parole.",
          "La demande officielle : les deux familles se rencontrent, la demande est présentée et acceptée.",
          "La remise de la liste : la famille de la fiancée communique ce qu'elle attend pour la dot.",
          "La préparation : la famille du fiancé réunit les présents et fixe la date avec la famille de la fiancée.",
          "Le jour de la dot : accueil, présentation des familles, remise et vérification des présents, échanges de paroles, bénédictions.",
          "La fête : repas, musique et danses, souvent dans la foulée de la cérémonie.",
        ],
      },
      { type: "h2", text: "La liste de la dot" },
      {
        type: "p",
        text: "C'est la famille de la fiancée qui l'établit. On y retrouve fréquemment des pagnes, des boissons, des bijoux, des objets du quotidien ou une somme symbolique, mais son contenu dépend entièrement des traditions de chaque famille. Demandez-la tôt : la réunir prend du temps, et certains éléments (pagnes, bijoux) se commandent à l'avance.",
      },
      {
        type: "tip",
        text: "Gardez une liste partagée de ce qui est acheté, par qui et pour combien : le jour J, la vérification des présents se fait plus sereinement.",
      },
      { type: "h2", text: "Un calendrier indicatif" },
      {
        type: "ul",
        items: [
          "6 mois avant : premières démarches entre familles, choix de la période.",
          "3 à 4 mois avant : liste de la dot reçue, budget, lieu et date confirmés.",
          "6 à 8 semaines avant : invitations envoyées, avec la date, l'heure et le lieu.",
          "2 semaines avant : relance des invités qui n'ont pas répondu, point sur le nombre de personnes attendues.",
          "La veille : présents réunis et vérifiés, accueil des invités organisé.",
        ],
      },
      { type: "h2", text: "Les invités de la dot" },
      {
        type: "p",
        text: "On invite souvent largement : famille proche et élargie, voisins, amis des deux familles. Tenez une liste unique avec, pour chaque invitation, le nombre de personnes attendues. Demandez une réponse avant une date précise : vous saurez combien de chaises, de boissons et de plats prévoir.",
      },
      { type: "h2", text: "Préparer la dot avec Madéwo" },
      {
        type: "p",
        text: "Dans Madéwo, la dot est une cérémonie à part entière de votre mariage : vous y associez vos invités, envoyez à chacun son invitation personnelle sur WhatsApp, suivez les réponses en temps réel et contrôlez l'entrée avec un QR code. C'est gratuit jusqu'à 20 invités.",
      },
    ],
  },
  {
    slug: "invitation-mariage-whatsapp",
    title: "Invitation de mariage sur WhatsApp : 6 modèles de messages",
    description:
      "Modèles de messages prêts à copier pour inviter à votre mariage sur WhatsApp, relancer, rappeler la veille et remercier, avec les bonnes pratiques d'envoi.",
    excerpt:
      "Des messages prêts à copier pour inviter, relancer, rappeler la veille et remercier vos invités sur WhatsApp.",
    published: "2026-12-06",
    readingMinutes: 5,
    blocks: [
      {
        type: "p",
        text: "WhatsApp est devenu le moyen le plus simple d'inviter à un mariage : tout le monde l'a, le message arrive tout de suite et l'invité peut répondre en un geste. Voici six modèles à adapter, puis quelques règles pour que vos invitations soient lues et que personne ne soit oublié.",
      },
      { type: "h2", text: "Les modèles" },
      {
        type: "template",
        title: "1. Invitation chaleureuse",
        text: "Bonjour [Prénom] 🌹\n\n[Prénom 1] & [Prénom 2] ont la joie de vous inviter à leur mariage le [date], à [ville].\n\nVotre invitation personnelle : [lien]\n\nMerci de nous dire si vous serez des nôtres avant le [date limite].",
      },
      {
        type: "template",
        title: "2. Invitation plus formelle",
        text: "Bonjour [Madame / Monsieur Nom],\n\nLes familles [Nom] et [Nom] ont l'honneur de vous convier au mariage de [Prénom 1] et [Prénom 2], le [date] à [lieu].\n\nVous trouverez votre invitation et le programme ici : [lien]\n\nNous vous remercions de bien vouloir confirmer votre présence avant le [date limite].",
      },
      {
        type: "template",
        title: "3. Pour la famille",
        text: "Tonton / Tantie [Prénom], 🙏\n\nLe grand jour approche : nous nous marions le [date] et votre présence compte beaucoup pour nous.\n\nTout est ici (programme, lieu, itinéraire) : [lien]\n\nDites-nous combien vous serez !",
      },
      {
        type: "template",
        title: "4. Relance pour les réponses",
        text: "Bonjour [Prénom] 😊\n\nPetit rappel : nous finalisons l'organisation de notre mariage du [date]. Pourriez-vous nous confirmer votre présence d'ici le [date limite] ?\n\nUn clic suffit : [lien]",
      },
      {
        type: "template",
        title: "5. La veille du mariage",
        text: "Bonsoir [Prénom] ✨\n\nC'est demain ! Rendez-vous à [heure] à [lieu].\n\nPensez à garder votre QR code à portée de main : il vous sera demandé à l'entrée. Il est dans votre invitation : [lien]",
      },
      {
        type: "template",
        title: "6. Remerciements après la fête",
        text: "Bonjour [Prénom] 💛\n\nMerci d'avoir été là pour notre mariage. Votre présence a rendu cette journée encore plus belle.\n\n[Prénom 1] & [Prénom 2]",
      },
      { type: "h2", text: "Les bonnes pratiques" },
      {
        type: "ul",
        items: [
          "Un message par invité, avec son prénom : un message personnel est lu, un message collectif est survolé.",
          "Un lien personnel par invité plutôt qu'une image partagée dans un groupe : chacun répond pour lui, et sa place lui est réservée.",
          "Une date limite de réponse claire, 2 à 3 semaines avant le mariage.",
          "Envoyez par petites séries plutôt que des centaines de messages d'un coup.",
          "Notez qui a reçu son invitation : vous saurez qui relancer.",
        ],
      },
      {
        type: "tip",
        text: "Avec Madéwo, le message est prérempli pour chaque invité avec son prénom et son lien personnel : vous n'avez qu'à appuyer sur « Envoyer ». Le mode rafale enchaîne les invités un par un et coche ceux déjà servis.",
      },
    ],
  },
  {
    slug: "gerer-liste-invites-mariage",
    title: "Liste d'invités de mariage : la méthode pour ne rien oublier",
    description:
      "Construire sa liste d'invités de mariage, gérer les places, les accompagnants, les réponses et les régimes alimentaires : une méthode simple, étape par étape.",
    excerpt:
      "Cercles, places, accompagnants, réponses et relances : une méthode simple pour une liste d'invités sans oubli.",
    published: "2026-12-06",
    readingMinutes: 5,
    blocks: [
      {
        type: "p",
        text: "La liste d'invités décide de presque tout le reste : la taille de la salle, le traiteur, le budget, le nombre de cartes. Mieux vaut la construire tôt, la tenir à jour au même endroit et la partager avec ceux qui vous aident à organiser.",
      },
      { type: "h2", text: "1. Partir des cercles" },
      {
        type: "ul",
        items: [
          "La famille proche des deux côtés.",
          "La famille élargie, souvent nombreuse : faites-vous aider des parents.",
          "Les amis proches, puis les amis plus lointains.",
          "Les collègues et relations de travail.",
          "Les invités des parents (amis de famille, voisins, associations).",
        ],
      },
      { type: "h2", text: "2. Compter en places, pas en noms" },
      {
        type: "p",
        text: "Une invitation peut concerner une personne, un couple ou une famille entière. Notez pour chaque invitation le nombre de places prévues : c'est ce chiffre qui compte pour la salle et le traiteur. Décidez aussi à l'avance si vous acceptez les accompagnants non prévus.",
      },
      { type: "h2", text: "3. Ranger par catégories" },
      {
        type: "p",
        text: "Famille de la mariée, famille du marié, amis, collègues… Les catégories aident à équilibrer la liste, à faire le plan de table et à savoir qui relancer.",
      },
      { type: "h2", text: "4. Fixer une date limite de réponse" },
      {
        type: "p",
        text: "Deux à trois semaines avant le mariage, vous devez connaître le nombre de personnes. Indiquez la date limite dans l'invitation, puis relancez ceux qui n'ont pas répondu une semaine avant.",
      },
      { type: "h2", text: "5. Noter ce qui compte pour le jour J" },
      {
        type: "ul",
        items: [
          "Les régimes alimentaires et allergies.",
          "Les personnes âgées ou à mobilité réduite, à placer près de l'entrée.",
          "La table de chaque invité, si vous faites un plan de table.",
          "Les cérémonies auxquelles chacun est invité, quand il y en a plusieurs.",
        ],
      },
      {
        type: "tip",
        text: "Dans Madéwo, chaque invité a ses places, sa catégorie et ses cérémonies. Il répond depuis son lien personnel, avec le nombre de personnes, et la liste se met à jour sous vos yeux. Vous pouvez aussi importer vos contacts depuis votre téléphone ou un fichier.",
      },
    ],
  },
  {
    slug: "controle-entree-mariage-qr-code",
    title: "Contrôle d'entrée au mariage : le QR code par invité",
    description:
      "Éviter les invités non prévus et la salle saturée : comment fonctionne un contrôle d'entrée par QR code personnel au mariage, même sans réseau.",
    excerpt:
      "Une carte transférée ne devrait pas ouvrir la porte : comment un QR code personnel sécurise l'entrée de votre mariage.",
    published: "2026-12-06",
    readingMinutes: 4,
    blocks: [
      {
        type: "p",
        text: "Une carte d'invitation circule vite : elle est transférée, partagée dans un groupe, imprimée en plusieurs exemplaires. Le jour J, la salle se remplit de personnes que vous n'aviez pas prévues, et vos vrais invités manquent de place. Le contrôle d'entrée par QR code règle ce problème sans transformer l'accueil en douane.",
      },
      { type: "h2", text: "Le principe" },
      {
        type: "ul",
        items: [
          "Chaque invité reçoit un QR code personnel, valable pour son nombre de places et ses cérémonies.",
          "La carte partagée sur WhatsApp ne contient pas de QR : la transférer n'ouvre aucune porte.",
          "À l'entrée, un agent scanne le code avec son téléphone : vert, on entre ; orange, déjà entré ou pas invité à cette cérémonie ; rouge, faux code.",
          "Une fois toutes les places utilisées, le même code ne fonctionne plus.",
        ],
      },
      { type: "h2", text: "Et si le réseau tombe ?" },
      {
        type: "p",
        text: "C'est fréquent dans les salles de fête. La veille, l'agent prépare son téléphone : la liste des invités y est enregistrée. Le jour J, les scans sont vérifiés sur place, sans connexion, puis synchronisés dès que le réseau revient.",
      },
      { type: "h2", text: "Organiser l'accueil" },
      {
        type: "ol",
        items: [
          "Désignez un ou plusieurs agents d'accueil de confiance, un par entrée.",
          "Préparez leurs téléphones la veille et testez un scan.",
          "Demandez aux invités, la veille, de garder leur QR code à portée de main.",
          "Prévoyez la recherche par nom pour l'invité qui a oublié son téléphone.",
          "Suivez le nombre d'arrivées en temps réel pour lancer le service au bon moment.",
        ],
      },
      {
        type: "tip",
        text: "Madéwo génère un QR code signé pour chaque invité, sans aucune donnée personnelle dedans. Vos agents rejoignent l'événement par un simple lien et ne voient que les noms et le nombre de places, jamais les numéros de téléphone.",
      },
    ],
  },
  {
    slug: "organiser-plusieurs-ceremonies-mariage",
    title: "Dot, mairie, église, réception : organiser plusieurs cérémonies",
    description:
      "Mariage traditionnel, civil, religieux et réception : comment planifier plusieurs cérémonies, gérer des listes d'invités différentes et garder un programme clair.",
    excerpt:
      "Plusieurs cérémonies, plusieurs listes d'invités : comment garder un programme clair pour vous et pour vos invités.",
    published: "2026-12-06",
    readingMinutes: 5,
    blocks: [
      {
        type: "p",
        text: "En Afrique de l'Ouest, un mariage se vit rarement en une seule journée : dot, mariage civil à la mairie, bénédiction à l'église ou à la mosquée, réception… Chaque cérémonie a ses invités, son lieu et son ambiance. Le défi : que chacun sache où aller, quand, et à quoi il est invité.",
      },
      { type: "h2", text: "Choisir l'ordre et l'espacement" },
      {
        type: "p",
        text: "La dot vient souvent en premier, parfois plusieurs semaines avant le reste. Mairie, cérémonie religieuse et réception peuvent tenir en une ou deux journées. Laissez assez de temps entre deux cérémonies pour les trajets, les changements de tenue et les imprévus.",
      },
      { type: "h2", text: "Une liste d'invités par cérémonie" },
      {
        type: "p",
        text: "Tout le monde n'est pas invité partout : la dot réunit surtout les familles, la mairie peut être plus intime, la réception plus large. Partez d'une liste unique, puis cochez pour chaque invité les cérémonies qui le concernent. Cela évite les malentendus et les places manquantes.",
      },
      { type: "h2", text: "Un programme clair pour chaque invité" },
      {
        type: "ul",
        items: [
          "La date, l'heure et l'adresse de chaque cérémonie, avec un itinéraire.",
          "La tenue souhaitée, si elle change d'une cérémonie à l'autre.",
          "Un seul lien à consulter, plutôt que plusieurs cartes.",
          "La possibilité d'ajouter les dates à son calendrier.",
        ],
      },
      { type: "h2", text: "Le budget par cérémonie" },
      {
        type: "p",
        text: "Séparez le budget de chaque cérémonie : les postes ne sont pas les mêmes (présents de la dot, frais de mairie, décoration, traiteur, musique). Vous verrez plus vite où ajuster.",
      },
      {
        type: "tip",
        text: "Dans Madéwo, vous créez chaque cérémonie de votre mariage et choisissez qui y est invité. Chaque invité voit uniquement son programme, et son QR code n'ouvre que les portes des cérémonies auxquelles il est convié.",
      },
    ],
  },
];

export function getGuide(slug: string) {
  return GUIDES.find((g) => g.slug === slug) ?? null;
}
