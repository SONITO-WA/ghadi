/**
 * Photos réalistes — licence Unsplash (usage commercial gratuit, sans attribution obligatoire ;
 * nous créditons quand même les photographes sur /aide). Servies optimisées par next/image.
 * Pour utiliser vos propres photos : déposez public/images/<clé>.jpg, elles prennent le dessus.
 */
export type PhotoKey = "hero" | "handover" | "carrier" | "atlas";

export const PHOTOS: Record<PhotoKey, { src: string; credit: string; page: string; place: string }> = {
  hero: {
    src: "https://images.unsplash.com/photo-1762232621721-a8f7a9aefdbb",
    credit: "Bernd Dittrich",
    page: "https://unsplash.com/photos/red-truck-driving-on-a-sunny-desert-road-L_FET3VSu5M",
    place: "Souk Lakhmis Dadès",
  },
  handover: {
    src: "https://images.unsplash.com/photo-1758523670564-d1d6a734dc0b",
    credit: "Vitaly Gariev",
    page: "https://unsplash.com/photos/couple-signing-for-a-package-delivery-at-the-door-Kd27X69pYyo",
    place: "",
  },
  carrier: {
    src: "https://images.unsplash.com/photo-1759234675463-986edc8c5506",
    credit: "Ismail El Youssefi",
    page: "https://unsplash.com/photos/truck-driving-on-a-dusty-desert-road-with-mountains-AiGPb72-kBQ",
    place: "Imilchil",
  },
  atlas: {
    src: "https://images.unsplash.com/photo-1530742588305-39acd83294b6",
    credit: "Mark Kuiper",
    page: "https://unsplash.com/photos/areal-view-mountain-and-road-vyplwjW-BPA",
    place: "Tizi n'Tichka",
  },
};
