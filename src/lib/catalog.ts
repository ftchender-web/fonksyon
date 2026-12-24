import {
  Apple, Bed, Bike, BookOpen, Brain, Briefcase, Bus, Church, Coffee, Droplet, Dumbbell, Ellipsis,
  Flame, Footprints, Gift, GraduationCap, HandCoins, HeartPulse, House, Languages, Leaf, Moon, Music,
  PenLine, PiggyBank, Pill, Salad, Send, Shirt, Smartphone, Sprout, Store, Sun, Ticket, Users,
  UtensilsCrossed, Wallet, Zap, type LucideIcon,
} from "lucide-react";

export const HABIT_ICONS: Record<string, LucideIcon> = {
  sprout: Sprout, droplet: Droplet, book: BookOpen, dumbbell: Dumbbell, walk: Footprints, moon: Moon,
  sun: Sun, apple: Apple, brain: Brain, music: Music, pen: PenLine, bike: Bike, coffee: Coffee,
  church: Church, pill: Pill, wallet: Wallet, salad: Salad, bed: Bed, languages: Languages,
  flame: Flame, leaf: Leaf, phone: Smartphone,
};

export const COLORS: Record<string, { label: string; v: string }> = {
  clay: { label: "Brik", v: "var(--c-clay)" },
  sage: { label: "Pye bwa", v: "var(--c-sage)" },
  ochre: { label: "Mayi", v: "var(--c-ochre)" },
  sea: { label: "Lanmè", v: "var(--c-sea)" },
  plum: { label: "Kayimit", v: "var(--c-plum)" },
  ink: { label: "Lank", v: "var(--c-slate)" },
};

export type Category = { id: string; label: string; icon: LucideIcon };

export const EXPENSE_CATS: Category[] = [
  { id: "food", label: "Manje", icon: UtensilsCrossed },
  { id: "transport", label: "Transpò", icon: Bus },
  { id: "home", label: "Kay", icon: House },
  { id: "utilities", label: "Kouran & dlo", icon: Zap },
  { id: "phone", label: "Telefòn", icon: Smartphone },
  { id: "health", label: "Lasante", icon: HeartPulse },
  { id: "school", label: "Lekòl", icon: GraduationCap },
  { id: "fun", label: "Lwazi", icon: Ticket },
  { id: "clothes", label: "Rad", icon: Shirt },
  { id: "family", label: "Fanmi", icon: Users },
  { id: "other", label: "Lòt", icon: Ellipsis },
];

export const INCOME_CATS: Category[] = [
  { id: "salary", label: "Salè", icon: Briefcase },
  { id: "business", label: "Biznis", icon: Store },
  { id: "transfer", label: "Transfè", icon: Send },
  { id: "gift", label: "Kado", icon: Gift },
  { id: "other", label: "Lòt", icon: Ellipsis },
];

export const SAVING_CAT: Category = { id: "saving", label: "Epay", icon: PiggyBank };
export const HAND_COINS = HandCoins;

export function catFor(type: "expense" | "income" | "saving", id: string): Category {
  if (type === "saving") return SAVING_CAT;
  const list = type === "income" ? INCOME_CATS : EXPENSE_CATS;
  return list.find((c) => c.id === id) ?? list[list.length - 1];
}

export const HABIT_SUGGESTIONS = [
  { name: "Bwè 8 vè dlo", icon: "droplet", color: "sea" },
  { name: "Li 10 paj", icon: "book", color: "clay" },
  { name: "Mache 30 minit", icon: "walk", color: "sage" },
  { name: "Priye / medite", icon: "church", color: "plum" },
  { name: "Dòmi anvan 11è", icon: "moon", color: "ink" },
  { name: "Mete kòb sou kote", icon: "wallet", color: "ochre" },
];
