import { yesNo, type ThemeDef } from "./types.ts";

export const wizards: ThemeDef = {
  id: "wizards",
  name: "Szkoła magii",
  emoji: "🧙",
  description: "Kapelusze, szaty, różdżki i magiczne zwierzaki.",
  names: [
    "Mirabela", "Borys", "Zefir", "Tula", "Kwiryn", "Melisa", "Ambroży", "Ofelia", "Teodor", "Selena",
    "Gerwazy", "Iskra", "Lucjan", "Wierzba", "Hieronim", "Morgana", "Feliks", "Aurora", "Bazyli", "Kalina",
    "Euzebiusz", "Runa", "Leopold", "Sylwia", "Tymoteusz", "Cyryla", "Prospero", "Wenda",
  ],
  traits: [
    {
      key: "hat",
      label: "Nakrycie głowy",
      values: [
        { id: "pointed", label: "spiczasty kapelusz", question: "Czy ma spiczasty kapelusz?", weight: 1.2 },
        { id: "hood", label: "kaptur", question: "Czy ma kaptur?", weight: 0.8 },
        { id: "none", label: "brak", question: "Czy ma odkrytą głowę?", weight: 0.8 },
      ],
    },
    {
      key: "robeColor",
      label: "Szata",
      values: [
        { id: "red", label: "czerwona", question: "Czy ma czerwoną szatę?" },
        { id: "blue", label: "niebieska", question: "Czy ma niebieską szatę?" },
        { id: "green", label: "zielona", question: "Czy ma zieloną szatę?" },
        { id: "purple", label: "fioletowa", question: "Czy ma fioletową szatę?" },
      ],
    },
    {
      key: "hairColor",
      label: "Włosy",
      values: [
        { id: "white", label: "białe", question: "Czy ma białe włosy?" },
        { id: "black", label: "czarne", question: "Czy ma czarne włosy?" },
        { id: "brown", label: "brązowe", question: "Czy ma brązowe włosy?" },
        { id: "blonde", label: "blond", question: "Czy ma blond włosy?" },
      ],
    },
    yesNo("beard", "Broda", "Czy ma długą brodę?", 0.4),
    {
      key: "pet",
      label: "Zwierzak",
      values: [
        { id: "owl", label: "sowa", question: "Czy ma sowę?" },
        { id: "cat", label: "kot", question: "Czy ma kota?" },
        { id: "toad", label: "ropucha", question: "Czy ma ropuchę?" },
        { id: "none", label: "brak", question: "Czy jest bez zwierzaka?" },
      ],
    },
    {
      key: "item",
      label: "Przedmiot",
      values: [
        { id: "wand", label: "różdżka", question: "Czy trzyma różdżkę?" },
        { id: "staff", label: "laska", question: "Czy trzyma laskę?" },
        { id: "book", label: "księga", question: "Czy trzyma księgę?" },
      ],
    },
    yesNo("stars", "Gwiazdki", "Czy ma gwiazdki na stroju?", 0.4),
  ],
  look: { skinTone: ["#f6d3b3", "#e8b98f", "#c98e62", "#9c6644", "#6b4430"] },
};
