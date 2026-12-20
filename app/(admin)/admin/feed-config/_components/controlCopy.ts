import type { SliderStop } from "./FeedSlider";

export const BALANCE_STOPS: SliderStop[] = [
  { value: -2, label: "Newest first", say: "New posts go straight to the top, even with few photos or no price." },
  { value: -1, label: "Newer", say: "New posts get a bit more room near the top." },
  { value: 0, label: "Balanced", say: "New posts and complete listings both do well." },
  { value: 1, label: "More complete", say: "Listings with good photos, a price and a place move up." },
  { value: 2, label: "Most complete first", say: "Thin listings sink, even when they are new." },
];

export const DISCOVERY_STOPS: SliderStop[] = [
  { value: 0, label: "Off", say: "Home is ordered by score only. New sellers wait until their score is high enough." },
  { value: 1, label: "1 in 20", say: "One card in every 20 shows a good listing few buyers have seen yet." },
  { value: 2, label: "2 in 20", say: "Two cards in every 20 go to good listings few buyers have seen." },
  { value: 3, label: "3 in 20", say: "Three in every 20. New good sellers get seen fast; top listings show a little less." },
];

export const AI_SHARE_STOPS: SliderStop[] = [
  { value: 0, label: "Off", say: "Quality is completeness only. A blurry or wrong photo scores the same as a good one." },
  { value: 20, label: "A little", say: "The AI check is 20% of quality. Completeness still decides most of it." },
  { value: 40, label: "Normal", say: "The AI check is 40% of quality. Listings whose photos don't match the title drop." },
  { value: 60, label: "Most", say: "The AI check is 60% of quality. A complete listing with poor photos or text drops a lot." },
];

export const NEARBY_STOPS: SliderStop[] = [
  { value: 0, label: "Off", say: "Being close to the buyer adds no points." },
  { value: 0.5, label: "A little", say: "Being close to the buyer adds a few points." },
  { value: 1, label: "Normal", say: "Being close to the buyer moves a listing up." },
  { value: 1.5, label: "More", say: "Being close moves a listing up clearly." },
  { value: 2, label: "Most", say: "Being close counts a lot. Good listings further away drop." },
];

export const REORDER_STOPS: SliderStop[] = [
  { value: 1, label: "1 minute", say: "Almost every visit gets a new order. Most change, but buyers may lose a listing they meant to come back to." },
  { value: 2, label: "2 minutes", say: "Coming back after 2 minutes shows a new order." },
  { value: 5, label: "5 minutes", say: "Coming back after 5 minutes shows a new order and new sponsored listings." },
  { value: 15, label: "15 minutes", say: "The order holds for a quarter of an hour, then changes." },
  { value: 30, label: "30 minutes", say: "The order holds for half an hour. Fewer changes, easier to find things again." },
  { value: 60, label: "1 hour", say: "The order holds for an hour. Sponsored listings take turns more slowly." },
];
