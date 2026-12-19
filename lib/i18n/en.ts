import type { Dictionary } from "./fr";

/** English texts (second language). Must follow the exact structure of fr.ts. */
export const en: Dictionary = {
  nav: {
    features: "Features",
    pricing: "Pricing",
    faq: "FAQ",
    login: "Log in",
    cta: "Plan my wedding",
    menu: "Menu",
    skip: "Skip to content",
    home: "Madéwo, home",
    mainNav: "Main navigation",
    switchLabel: "Français",
    switchAria: "Lire en français",
  },
  meta: {
    homeTitle: "Madéwo — I will marry you",
    homeDescription:
      "Your invitations, your guests, your big day. All in one place: AI invitation card, WhatsApp sending, personal QR code and door check-in.",
    pricingTitle: "Pricing",
    pricingDescription:
      "Free for up to 20 guests, then a one-time payment per wedding with mobile money. Essential, Standard and Premium plans.",
    faqTitle: "Frequently asked questions",
    faqDescription:
      "WhatsApp, QR code security, offline scanner, photo privacy, money pot, refunds.",
  },
  addons: {
    title: "Add-ons",
    soon: "soon",
    labels: {
      AI_10: "10 AI generations",
      GUESTS_100: "+100 guests",
      TEMPLATE_PREMIUM: "Premium template",
      PDF_HD: "High-definition PDF print",
      POT_ESSENTIEL: "Money pot (Essential plan)",
    },
    note: (rate: number, potLive: boolean) =>
      `Money pot${potLive ? "" : " (coming soon)"}: ${rate}% fee on each contribution, shown to the guest before they pay. Included from the Standard plan, optional for Essential. Upgrade any time: you only pay the difference.`,
  },
  hero: {
    eyebrow: "Invitations · Guests · The big day",
    script: "Madéwo",
    title: "I will marry you",
    subtitle: "Your invitations, your guests, your big day. All in one place.",
    cta: "Plan my wedding",
    install: "Install the app",
    payments:
      "Pay with mobile money: Orange Money, MTN MoMo, Wave, Moov, T-Money, Flooz.",
    scrollHint: "Scroll to discover the story",
    imageAlt:
      "Traditional wedding: dressed in white and gold kente with gold bead necklaces, the groom slides the ring onto the bride's finger, in front of white roses.",
  },
  story: {
    ariaLabel: "The story of a wedding with Madéwo",
    progressLabel: "Story chapters",
    scrollCue: "Keep scrolling",
    chapters: [
      {
        id: "enveloppe",
        label: "The envelope",
        eyebrow: "Chapter 01 · The card",
        title: "It all starts with an envelope opening",
        text: "The wax seal lifts, the flap unfolds, and your card glides out. Your AI-enhanced portrait, handwritten names, date and venue set without a single typo.",
      },
      {
        id: "envoi",
        label: "Sending",
        eyebrow: "Chapter 02 · WhatsApp",
        title: "Every guest receives theirs on WhatsApp",
        text: "In one tap, invitations fly out to every loved one with a personal link. A forwarded card opens no door: each guest holds their own.",
      },
      {
        id: "reponses",
        label: "Replies",
        eyebrow: "Chapter 03 · RSVP & Seating",
        title: "The “yes” replies roll in, tables fill up",
        text: "Who is coming, how many seats, dietary notes: everything updates live. Every confirmed guest finds their table automatically.",
      },
      {
        id: "jour-j",
        label: "The big day",
        eyebrow: "Chapter 04 · Door check-in",
        title: "At the door, one scan is enough",
        text: "Each personal page carries a signed QR code. Your agents scan with their phone: green means welcome in. Even when the network drops.",
      },
    ],
    sentCards: [
      {
        name: "Mensah family",
        detail: "2 seats · Traditional & Reception",
        reply: "We'll be there with joy!",
        table: "Table 7",
        status: "Confirmed",
      },
      {
        name: "Aunt Afi",
        detail: "1 seat · Traditional & Civil",
        reply: "Such a gorgeous card!",
        table: "Table 2",
        status: "Confirmed",
      },
      {
        name: "Uncle Koffi",
        detail: "3 seats · All ceremonies",
        reply: "Can't wait to celebrate",
        table: "Table 1",
        status: "Confirmed",
      },
      {
        name: "Choir friends",
        detail: "4 seats · Church & Reception",
        reply: "Practicing the song",
        table: "Table 12",
        status: "Pending",
      },
    ],
    deliveryBadge: "Sent",
    confirmedUnit: "guests confirmed",
    confirmedTarget: 142,
    seatingLabel: "Seating plan updated",
    offlineBadge: "Works offline",
    admitted: "Admitted",
    guestName: "Mensah family",
    guestDetail: "2 seats · Table 7",
    arrivedLabel: "guests arrived",
    scanning: "Scanning QR code…",
    passLabel: "Personal pass · Non-transferable",
  },
  meaning: {
    eyebrow: "What the name means",
    line: "In Ewe, “Madéwo” means “I will marry you”.",
    sub: "A promise made long before the party. We take care of the rest.",
    photos: [
      {
        src: "/couples/couple-yoruba.webp",
        width: 900,
        height: 1200,
        caption: "Traditional wedding",
        alt: "The couple in white lace, the bride wearing a gele, the groom holding her in his arms; they smile at each other.",
      },
      {
        src: "/couples/couple-civil.webp",
        width: 900,
        height: 1125,
        caption: "Civil wedding",
        alt: "The bride in a short white dress holding white roses, embraced by the groom in a black suit on a tree-lined path.",
      },
    ],
  },
  card: {
    eyebrow: "The card everyone talks about",
    title: "An invitation people want to open",
    text: "Your portrait enhanced by AI, your names in handwritten script, the date and venue set without a single typo. On every guest's phone, the card opens like an envelope.",
    hint: "Tilt the card with your finger or mouse.",
    open: "Open the envelope",
    close: "Close",
    templatesLabel: "Card templates",
    sampleNames: ["Akossiwa", "Komlan"],
    sampleInvite:
      "Together with their families, they invite you to celebrate their union",
    templates: {
      dot: {
        label: "Traditional",
        heading: "The traditional wedding ceremony of",
        date: "Saturday, March 13, 2027",
        time: "at 10 am, Lomé",
      },
      mairie: {
        label: "Civil",
        heading: "The civil wedding of",
        date: "Friday, March 19, 2027",
        time: "at 11 am, City Hall",
      },
      eglise: {
        label: "Church",
        heading: "The wedding blessing of",
        date: "Saturday, March 20, 2027",
        time: "at 2 pm, Cathedral",
      },
      reception: {
        label: "Reception",
        heading: "The wedding reception of",
        date: "Saturday, March 20, 2027",
        time: "at 7 pm, Banquet hall",
      },
    },
  },
  how: {
    eyebrow: "How it works",
    title: "Four steps, from “yes” to the big day",
    steps: [
      {
        title: "Create the event",
        text: "Your names, the date, the city, then each ceremony: traditional, civil, church, reception.",
      },
      {
        title: "Generate the card",
        text: "Send a photo of you both: AI creates your portrait, the app sets the text without typos.",
      },
      {
        title: "Send on WhatsApp",
        text: "Each guest gets a personal link. You follow the replies in real time.",
      },
      {
        title: "Scan at the door",
        text: "One QR per guest, valid for their seats. Even offline, nobody gets in twice.",
      },
    ],
  },
  dayJ: {
    eyebrow: "The big day",
    title: "At the door, one scan is enough",
    text: "Your agents scan each guest's QR with their phone. Green: come in. Orange: already in, or not invited to this ceremony. Red: fake QR.",
    points: [
      "Works even when the network drops",
      "One QR per guest, valid for all their seats",
      "A forwarded card doesn't open the door",
    ],
    counterLabel: "guests arrived",
    demoLabel: "Demo",
    scanning: "Scanning…",
    admitted: "Admitted",
    guestName: "Mensah family",
    guestDetail: "2 seats · Table 7",
  },
  features: {
    eyebrow: "Features",
    title: "Your whole wedding in your pocket",
    items: [
      {
        key: "rsvp",
        title: "Real-time RSVP",
        text: "Who's coming, with how many people, dietary needs: everything updates before your eyes.",
      },
      {
        key: "tables",
        title: "Seating plan",
        text: "Drag and drop. The table number shows on the guest's page and at the door.",
      },
      {
        key: "pot",
        title: "Money pot",
        text: "Optional, one checkbox away. Your loved ones contribute with mobile money.",
      },
      {
        key: "budget",
        title: "Budget and checklist",
        text: "Planned, spent, still to pay. A pre-filled checklist from 6 months before to a week after.",
      },
      {
        key: "album",
        title: "Shared album",
        text: "Guests drop their party photos into a private album.",
      },
      {
        key: "wall",
        title: "Wishes wall",
        text: "Guests' messages appear live, ready to project during the reception.",
      },
    ],
  },
  pricing: {
    eyebrow: "Pricing",
    title: "One payment per wedding",
    subtitle:
      "Start free with up to 20 guests. Beyond that, a one-time mobile money payment, no subscription.",
    recommended: "Recommended",
    guests: (n: number | null) =>
      n === null ? "Unlimited guests" : `Up to ${n} guests`,
    ai: (n: number) => `${n} AI portrait generations`,
    choose: "Choose",
    free: "Free",
    noAi: "Your photo, no AI",
    startFree: "Get started",
    noPayment: "no payment",
    perEvent: "per event",
    note: "Prices in CFA francs, one-time payment. Add-ons: AI generations, extra guests, premium templates, high-definition PDF.",
    methods: "Accepted payment methods",
  },
  faq: {
    eyebrow: "Frequently asked questions",
    title: "You're probably wondering…",
    items: [
      {
        q: "How are invitations sent on WhatsApp?",
        a: "From your phone. For each guest, Madéwo prepares the personal message with their link: you just tap “Send”. Burst mode goes through guests one by one and ticks those already done. Automatic sending is planned for the Premium plan.",
      },
      {
        q: "Can a guest forward their QR code?",
        a: "The card shared on WhatsApp is the same for everyone and has no QR: forwarding it opens no door. The QR lives on each guest's personal page. It is signed, holds no personal data and is valid only for their seats and ceremonies. Once all seats are used, the scanner shows “Already in”. If in doubt, revoke every QR in one click.",
      },
      {
        q: "Does the scanner work offline?",
        a: "Yes. The day before, the agent taps “Prepare the big day”: the guest list is stored on their phone. On the day, scans are checked on the spot and synced as soon as the network is back.",
      },
      {
        q: "What happens to our photos?",
        a: "They are stored in a private space, never public, and used only to create your card. Original photos are deleted 30 days after the wedding. AI-generated images carry an invisible watermark (SynthID) added by Google.",
      },
      {
        q: "How does the money pot work?",
        a: "It is off by default: you turn it on with a checkbox. Guests contribute with mobile money from their page. The money is collected and paid out by our payment partner, it never goes through Madéwo. The fee is shown to the guest before they pay.",
      },
      {
        q: "Can I get a refund?",
        a: "As long as no invitation has been sent, message us on WhatsApp: we review every request. Exact conditions are in our terms of service.",
      },
    ],
    more: "All questions",
    moreHref: "/en/faq",
  },
  finalCta: {
    title: "Your big day deserves better than paper cards",
    text: "Create your wedding in minutes. Free for up to 20 guests, no card needed.",
    cta: "Plan my wedding",
  },
  footer: {
    tagline: "I will marry you.",
    contact: "Message us on WhatsApp",
    legal: "Terms of service",
    privacy: "Privacy",
    pricing: "Pricing",
    faq: "FAQ",
    guides: "Wedding guides (FR)",
    rights: "All rights reserved.",
  },
};
