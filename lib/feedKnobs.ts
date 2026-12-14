// Plain-language guide to every Home feed setting (nestapi `FEED_DEFAULTS`). `{KEY}` in text is replaced with the live value.

export type KnobUnit = "points" | "percent" | "listings" | "hours" | "seconds" | "cards" | "views" | "stage" | "times" | "share" | "position";

export type Knob = {
  label: string;
  /** What the setting does, in one or two short sentences. */
  help: string;
  /** What happens when the number goes up. */
  raise?: string;
  unit: KnobUnit;
  toggle?: boolean;
};

export const UNIT_LABEL: Record<KnobUnit, string> = {
  points: "points",
  percent: "%",
  listings: "listings",
  hours: "hours",
  seconds: "seconds",
  cards: "cards",
  views: "views",
  stage: "stage",
  times: "× slower",
  share: "0–1",
  position: "card no.",
};

const PHASES = [
  { prefix: "EARLY", name: "starting", when: "while fewer than {MVP_MID_MIN} listings qualify" },
  { prefix: "MID", name: "growing", when: "from {MVP_MID_MIN} to {MVP_LATE_MIN} qualifying listings" },
  { prefix: "LATE", name: "established", when: "from {MVP_LATE_MIN} qualifying listings" },
] as const;

const phaseKnobs = Object.fromEntries(
  PHASES.flatMap(({ prefix, name, when }) => [
    [`${prefix}_QUALITY_WEIGHT`, {
      label: `Quality (${name})`,
      help: `How much a complete listing counts ${when}. Complete means good photos, a clear title and description, a price and a place.`,
      raise: "Well-filled listings move up. Thin listings drop.",
      unit: "points",
    }],
    [`${prefix}_FRESHNESS_WEIGHT`, {
      label: `Newness (${name})`,
      help: `How much a recently posted listing counts ${when}. Newness is full for the first 6 hours and fades over about a month.`,
      raise: "New posts reach the top faster. Older listings sink sooner.",
      unit: "points",
    }],
    [`${prefix}_EXPOSURE_WEIGHT`, {
      label: `Fair turn (${name})`,
      help: `Extra push for listings few buyers have seen in the last {EXPOSURE_WINDOW_HOURS} hours, ${when}.`,
      raise: "Listings take turns more, so every seller gets seen. Top listings show a bit less.",
      unit: "points",
    }],
  ]),
) as Record<string, Knob>;

export const KNOBS: Record<string, Knob> = {
  ...phaseKnobs,
  MVP_MID_MIN: {
    label: "Growing phase starts at",
    help: "When this many listings qualify for Home, the growing-phase weights apply and the buyer's area starts to count a little.",
    unit: "listings",
  },
  MVP_LATE_MIN: {
    label: "Established phase starts at",
    help: "From this many qualifying listings: established-phase weights, full area weights per type, and Home groups cards as near you, nearby, then the rest.",
    unit: "listings",
  },
  TRUST_WEIGHT: {
    label: "Seller trust",
    help: "Extra points for sellers with good ratings, a strong seller record and a verified badge. 0 turns it off.",
    raise: "Trusted, verified sellers move up. New sellers find it harder to be seen.",
    unit: "points",
  },
  ENGAGEMENT_WEIGHT: {
    label: "Buyer interest",
    help: "Extra points for listings buyers view, like and contact. Counts only from stage {ENGAGEMENT_MIN_STAGE}.",
    raise: "Popular listings move up and can stay on top. New listings need longer to catch up.",
    unit: "points",
  },
  FRAUD_MEDIUM_PENALTY: {
    label: "Scam-risk penalty",
    help: "Points taken off listings with a medium scam-risk flag. High-risk listings are always hidden from Home.",
    raise: "Flagged listings sink further down.",
    unit: "points",
  },
  FOLLOWED_SHOP_LIFT: {
    label: "Put followed shops first",
    help: "For signed-in buyers, listings from shops they follow move up inside each block of {BLOCK_SIZE} cards.",
    unit: "points",
    toggle: true,
  },
  FOLLOWED_SHOP_BOOST: {
    label: "Followed-shop head start",
    help: "A followed shop's listing can be this many points behind another listing and still move ahead of it. Works only when \"Put followed shops first\" is on.",
    raise: "Buyers see more from shops they follow, even weaker listings.",
    unit: "points",
  },
  SERVICE_FRESHNESS_STRETCH: {
    label: "Services stay new longer",
    help: "Services age this many times slower than products. With 2, a 2-day-old service counts as new as a 1-day-old product.",
    raise: "Older services stay near the top for longer.",
    unit: "times",
  },
  OPPORTUNITY_FRESHNESS_STRETCH: {
    label: "Jobs stay new longer",
    help: "Jobs and opportunities age this many times slower than products.",
    raise: "Older jobs stay near the top for longer.",
    unit: "times",
  },
  FRESHNESS_RESET_COOLDOWN_HOURS: {
    label: "Edit refresh limit",
    help: "A real change (new photo, price change of 10% or more, longer description, restock) makes a listing count as new again. This is the shortest gap between two refreshes.",
    raise: "Sellers can't bump a listing by editing it as often.",
    unit: "hours",
  },
  CLOSING_SOON_HOURS: {
    label: "Closing-soon lift",
    help: "Jobs with a deadline inside this window keep at least a medium newness score, so they stay visible before they close. The \"Closing soon\" badge itself always uses 3 days.",
    raise: "Jobs get the lift earlier before their deadline.",
    unit: "hours",
  },
  LOCATION_WEIGHT_MID: {
    label: "Area weight (growing)",
    help: "How much of a card's score comes from being close to the buyer's chosen area, for all types, in the growing phase. 0 ignores area.",
    raise: "Buyers see more from their own area, even weaker listings.",
    unit: "percent",
  },
  LOCATION_WEIGHT_PRODUCT: {
    label: "Area weight for products",
    help: "In the established phase, how much of a product's score comes from being close to the buyer's area.",
    raise: "More local products, fewer from far away.",
    unit: "percent",
  },
  LOCATION_WEIGHT_SERVICE: {
    label: "Area weight for services",
    help: "In the established phase, how much of a service's score comes from serving the buyer's area.",
    raise: "More local service providers, fewer from far away.",
    unit: "percent",
  },
  LOCATION_WEIGHT_OPPORTUNITY: {
    label: "Area weight for jobs",
    help: "In the established phase, how much of a job's score comes from being in or near the buyer's area. Remote jobs always count as close.",
    raise: "More local jobs, fewer from far away.",
    unit: "percent",
  },
  QUALITY_MIN: {
    label: "Minimum quality for Home",
    help: "Listings with a lower completeness score (out of 100) stay off Home. Buyers can still find them in search and on the shop page.",
    raise: "Home looks cleaner, but fewer listings show.",
    unit: "points",
  },
  FIRST_BLOCK_QUALITY_FLOOR: {
    label: "Minimum quality for the first {BLOCK_SIZE} cards",
    help: "The first cards a buyer sees need at least this completeness score, so Home makes a good first impression. Relaxed when there aren't enough.",
    raise: "A stronger first screen, with fewer sellers in it.",
    unit: "points",
  },
  EXPLORATION_MIN_QUALITY: {
    label: "Minimum quality for a trial spot",
    help: "Trial spots give good, little-seen listings a chance near the top. Listings need at least this completeness score to get one.",
    unit: "points",
  },
  EXPLORATION_MAX_IMPRESSIONS: {
    label: "Trial spot: shown fewer than",
    help: "Only listings shown to buyers fewer than this many times in the last {EXPOSURE_WINDOW_HOURS} hours can take a trial spot.",
    raise: "More listings can compete for trial spots.",
    unit: "views",
  },
  PAID_MIN_QUALITY: {
    label: "Minimum quality for paid spots",
    help: "Boosted and sponsored listings below this completeness score aren't placed in paid spots.",
    raise: "Paid spots look better, but some paying sellers won't show.",
    unit: "points",
  },
  STAGE_1_MIN: { label: "Stage 1 starts at", help: "Stages unlock features as the site grows, counted in live listings that qualify for Home.", unit: "listings" },
  STAGE_2_MIN: { label: "Stage 2 starts at", help: "Live qualifying listings needed for stage 2.", unit: "listings" },
  STAGE_3_MIN: { label: "Stage 3 starts at", help: "Live qualifying listings needed for stage 3. Trial spots usually start here.", unit: "listings" },
  STAGE_4_MIN: { label: "Stage 4 starts at", help: "Live qualifying listings needed for stage 4.", unit: "listings" },
  STAGE_5_MIN: { label: "Stage 5 starts at", help: "Live qualifying listings needed for stage 5.", unit: "listings" },
  STAGE_6_MIN: { label: "Stage 6 starts at", help: "Live qualifying listings needed for stage 6, the last stage.", unit: "listings" },
  PAID_MIN_STAGE: {
    label: "Paid spots open from stage",
    help: "Boosted and sponsored spots appear on Home only from this stage. Use 7 to keep them off.",
    raise: "Paid spots open later, when there are more listings.",
    unit: "stage",
  },
  TYPE_MIX_MIN_STAGE: {
    label: "Type mix starts from stage",
    help: "From this stage, Home follows the products, services and jobs mix above. Before it, the best scores win.",
    unit: "stage",
  },
  ENGAGEMENT_MIN_STAGE: {
    label: "Buyer interest counts from stage",
    help: "\"Buyer interest\" points start at this stage, once there is enough activity to trust them.",
    unit: "stage",
  },
  EXPLORATION_STAGE_3: { label: "Trial spots per block (stage 3)", help: "Spots in each block kept for good listings that few buyers have seen.", raise: "New sellers get seen faster.", unit: "cards" },
  EXPLORATION_STAGE_4: { label: "Trial spots per block (stage 4+)", help: "Trial spots in each block from stage 4.", raise: "New sellers get seen faster.", unit: "cards" },
  WILDCARD_PER_BLOCK: {
    label: "Wildcards per block",
    help: "Spots in each block of {BLOCK_SIZE} for a surprise: a good listing from further down, often from a category the buyer hasn't seen yet. Each buyer gets their own pick. 0 turns it off.",
    raise: "More variety and more sellers seen. Fewer top-scored cards near the top.",
    unit: "cards",
  },
  WILDCARD_SLOT_POSITION: {
    label: "Wildcard spot",
    help: "Which card in each block the wildcard takes. 1 is the first card. It moves along if a paid or trial spot is there.",
    unit: "position",
  },
  WILDCARD_MIN_STAGE: {
    label: "Wildcards start from stage",
    help: "Wildcards appear from this stage. They need more than {BLOCK_SIZE} listings to pick from. Use 7 to keep them off.",
    unit: "stage",
  },
  BLOCK_SIZE: {
    label: "Cards per block",
    help: "Home is built in blocks of this many cards. Seller limits, the type mix, trial spots and paid spots repeat in every block.",
    unit: "cards",
  },
  SELLER_CAP_PER_BLOCK: {
    label: "Most cards from one seller per block",
    help: "Stops one seller filling Home. Two cards from the same seller are also kept apart when possible.",
    raise: "Big sellers show more. Small sellers show less.",
    unit: "cards",
  },
  MAX_SAME_TYPE_RUN: { label: "Most of one type in a row", help: "Most products, services or jobs shown one after another before another type is placed.", unit: "cards" },
  MAX_SAME_SUBCATEGORY_RUN: { label: "Most of one category in a row", help: "Most cards from the same category one after another, for example phones.", unit: "cards" },
  PAID_SLOT_POSITION: { label: "Boosted spot", help: "Which card in each block a boosted listing takes. 1 is the first card.", unit: "position" },
  SPONSORED_SLOT_POSITION: { label: "Sponsored spot", help: "Which card in each block a sponsored listing takes. It never shares the boosted spot.", unit: "position" },
  EXPOSURE_WINDOW_HOURS: {
    label: "Fair-turn look-back",
    help: "How far back we count how often a listing was shown. Sellers' views of their own listings never count.",
    unit: "hours",
  },
  FEED_SESSION_HOURS: {
    label: "Home stays the same for",
    help: "A buyer's Home order stays steady this long, so cards don't jump while they scroll. After that, or when they refresh, Home is rebuilt.",
    raise: "Steadier Home, but new listings take longer to appear.",
    unit: "hours",
  },
  RECENTLY_SHOWN_HOURS: {
    label: "Avoid repeats for",
    help: "Cards a buyer saw in a session that started within this many hours move further down next time.",
    raise: "Buyers see more new cards each visit.",
    unit: "hours",
  },
  NEW_BADGE_HOURS: { label: "\"New\" badge lasts", help: "How long a listing shows the New badge after it's posted.", unit: "hours" },
  TRENDING_MIN_STAGE: { label: "Trending starts from stage", help: "Listings are marked Trending only from this stage. Trending never moves a card up Home.", unit: "stage" },
  TRENDING_WINDOW_HOURS: { label: "Trending look-back", help: "How far back we count views and contacts for Trending.", unit: "hours" },
  TRENDING_MIN_UNIQUE_VIEWERS: { label: "Trending needs at least", help: "Different buyers who viewed the listing in the look-back.", unit: "views" },
  TRENDING_MIN_ACTIONS: { label: "Trending needs actions", help: "Likes, WhatsApp taps, calls or messages needed in the look-back.", unit: "points" },
  TRENDING_TOP_SHARE: { label: "Trending share", help: "Share of each type that can be Trending. 0.1 means the top 10%.", raise: "More listings marked Trending.", unit: "share" },
  SNAPSHOT_TTL_SECONDS: {
    label: "Rebuild the shared order every",
    help: "How often the ranked order behind Home is worked out again. Saving these settings rebuilds it at once.",
    raise: "Less server work, but changes show up later.",
    unit: "seconds",
  },
};

export const KNOB_GROUPS: Array<{ title: string; description: string; keys: string[] }> = [
  {
    title: "What makes a listing rank high",
    description:
      "Each listing gets a score. The weights in one phase normally add up to 100, so the score is out of 100. A bigger weight makes that part matter more.",
    keys: [
      ...PHASES.flatMap(({ prefix }) => [`${prefix}_QUALITY_WEIGHT`, `${prefix}_FRESHNESS_WEIGHT`, `${prefix}_EXPOSURE_WEIGHT`]),
      "MVP_MID_MIN",
      "MVP_LATE_MIN",
    ],
  },
  {
    title: "Extra points and penalties",
    description: "Added to or taken off the score above.",
    keys: ["TRUST_WEIGHT", "ENGAGEMENT_WEIGHT", "FRAUD_MEDIUM_PENALTY", "FOLLOWED_SHOP_LIFT", "FOLLOWED_SHOP_BOOST"],
  },
  {
    title: "How fast listings get old",
    description: "Newness fades over time. These change how fast, and when an edit makes a listing new again.",
    keys: ["SERVICE_FRESHNESS_STRETCH", "OPPORTUNITY_FRESHNESS_STRETCH", "FRESHNESS_RESET_COOLDOWN_HOURS", "CLOSING_SOON_HOURS"],
  },
  {
    title: "Near the buyer",
    description: "Used only when the buyer has picked an area. Area doesn't count while fewer than {MVP_MID_MIN} listings qualify.",
    keys: ["LOCATION_WEIGHT_MID", "LOCATION_WEIGHT_PRODUCT", "LOCATION_WEIGHT_SERVICE", "LOCATION_WEIGHT_OPPORTUNITY"],
  },
  {
    title: "Quality limits",
    description: "Quality is a completeness score out of 100: photos, title, description, price, place, and stock or deadline.",
    keys: ["QUALITY_MIN", "FIRST_BLOCK_QUALITY_FLOOR", "EXPLORATION_MIN_QUALITY", "EXPLORATION_MAX_IMPRESSIONS", "PAID_MIN_QUALITY"],
  },
  {
    title: "Growth stages",
    description: "Features switch on as the number of qualifying listings grows. Stage 7 means never.",
    keys: [
      "STAGE_1_MIN",
      "STAGE_2_MIN",
      "STAGE_3_MIN",
      "STAGE_4_MIN",
      "STAGE_5_MIN",
      "STAGE_6_MIN",
      "TYPE_MIX_MIN_STAGE",
      "PAID_MIN_STAGE",
      "ENGAGEMENT_MIN_STAGE",
      "EXPLORATION_STAGE_3",
      "EXPLORATION_STAGE_4",
    ],
  },
  {
    title: "Layout of Home",
    description: "Rules that keep Home varied and fair.",
    keys: [
      "BLOCK_SIZE",
      "SELLER_CAP_PER_BLOCK",
      "MAX_SAME_TYPE_RUN",
      "MAX_SAME_SUBCATEGORY_RUN",
      "PAID_SLOT_POSITION",
      "SPONSORED_SLOT_POSITION",
      "WILDCARD_PER_BLOCK",
      "WILDCARD_SLOT_POSITION",
      "WILDCARD_MIN_STAGE",
    ],
  },
  {
    title: "Repeats and refresh",
    description: "How long Home stays steady for a buyer and how often the order is rebuilt.",
    keys: ["EXPOSURE_WINDOW_HOURS", "FEED_SESSION_HOURS", "RECENTLY_SHOWN_HOURS", "SNAPSHOT_TTL_SECONDS"],
  },
  {
    title: "Badges and Trending",
    description: "When the New badge and the Trending mark show.",
    keys: ["NEW_BADGE_HOURS", "TRENDING_MIN_STAGE", "TRENDING_WINDOW_HOURS", "TRENDING_MIN_UNIQUE_VIEWERS", "TRENDING_MIN_ACTIONS", "TRENDING_TOP_SHARE"],
  },
];

/** Score parts returned by the test endpoint, in plain words. */
export const SCORE_PART_LABEL: Record<string, string> = {
  quality: "Quality",
  freshness: "Newness",
  exposure: "Fair turn",
  trust: "Seller trust",
  engagement: "Buyer interest",
};

export function fillKnobText(text: string, values: Record<string, string | number | undefined>): string {
  return text.replace(/\{([A-Z0-9_]+)\}/g, (_, key: string) => String(values[key] ?? "—"));
}

export const knobLabel = (key: string, values: Record<string, string | number | undefined>) =>
  fillKnobText(KNOBS[key]?.label ?? key, values);
