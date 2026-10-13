import { yesNo, type ThemeDef } from "./types.ts";

export const animals: ThemeDef = {
  id: "animals",
  name: "Zwierzaki",
  emoji: "🐾",
  description: "Koty, psy, króliki i misie z obrożami i dodatkami.",
  names: [
    "Burek", "Mruczek", "Puszek", "Łatka", "Kicia", "Azor", "Fafik", "Tofik", "Pimpek", "Bursztyn",
    "Kropka", "Misiek", "Figa", "Grzanka", "Kajtek", "Lola", "Maks", "Nuka", "Pestka", "Rudi",
    "Sonia", "Zuzia", "Bobik", "Cynamon", "Dropsik", "Kawka",
  ],
  traits: [
    {
      key: "species",
      label: "Gatunek",
      values: [
        { id: "cat", label: "kot", question: "Czy to kot?" },
        { id: "dog", label: "pies", question: "Czy to pies?" },
        { id: "rabbit", label: "królik", question: "Czy to królik?" },
        { id: "bear", label: "miś", question: "Czy to miś?" },
      ],
    },
    {
      key: "furColor",
      label: "Futro",
      values: [
        { id: "brown", label: "brązowe", question: "Czy ma brązowe futro?" },
        { id: "gray", label: "szare", question: "Czy ma szare futro?" },
        { id: "orange", label: "rude", question: "Czy ma rude futro?" },
        { id: "white", label: "białe", question: "Czy ma białe futro?" },
        { id: "black", label: "czarne", question: "Czy ma czarne futro?" },
      ],
    },
    yesNo("spots", "Łaty", "Czy ma łaty?", 0.35),
    {
      key: "collar",
      label: "Obroża",
      values: [
        { id: "red", label: "czerwona", question: "Czy ma czerwoną obrożę?" },
        { id: "blue", label: "niebieska", question: "Czy ma niebieską obrożę?" },
        { id: "none", label: "brak", question: "Czy jest bez obroży?" },
      ],
    },
    {
      key: "accessory",
      label: "Dodatek",
      values: [
        { id: "bow", label: "kokardka", question: "Czy ma kokardkę?" },
        { id: "glasses", label: "okulary", question: "Czy nosi okulary?" },
        { id: "hat", label: "kapelusz", question: "Czy ma kapelusz?" },
        { id: "none", label: "brak", question: "Czy jest bez dodatków?", weight: 1.3 },
      ],
    },
  ],
};
