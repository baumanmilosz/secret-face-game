import { yesNo, type ThemeDef } from "./types.ts";

export const pirates: ThemeDef = {
  id: "pirates",
  name: "Piraci",
  emoji: "🏴‍☠️",
  description: "Opaski na oko, papugi, haki i pirackie kapelusze.",
  names: [
    "Barnaba", "Rozalia", "Hektor", "Marina", "Ignacy", "Wanda", "Kazimierz", "Ksenia", "Bartłomiej", "Morela",
    "Florian", "Sabina", "Gaweł", "Lucyna", "Remigiusz", "Zuzanna", "Witold", "Bianka", "Maurycy", "Felka",
    "Ludwik", "Tosia", "Zbyszek", "Nela", "Anzelm", "Klara",
  ],
  traits: [
    {
      key: "hat",
      label: "Nakrycie głowy",
      values: [
        { id: "tricorn", label: "piracki kapelusz", question: "Czy ma piracki kapelusz?", weight: 1.2 },
        { id: "bandana", label: "chusta", question: "Czy ma chustę na głowie?" },
        { id: "none", label: "brak", question: "Czy ma odkrytą głowę?", weight: 0.8 },
      ],
    },
    yesNo("eyePatch", "Opaska", "Czy ma opaskę na oku?", 0.4),
    yesNo("parrot", "Papuga", "Czy ma papugę?", 0.35),
    yesNo("hook", "Hak", "Czy ma hak zamiast dłoni?", 0.3),
    yesNo("earring", "Kolczyk", "Czy ma złoty kolczyk?", 0.4),
    yesNo("beard", "Broda", "Czy ma brodę?", 0.45),
    {
      key: "coatColor",
      label: "Kurtka",
      values: [
        { id: "red", label: "czerwona", question: "Czy ma czerwoną kurtkę?" },
        { id: "blue", label: "niebieska", question: "Czy ma niebieską kurtkę?" },
        { id: "green", label: "zielona", question: "Czy ma zieloną kurtkę?" },
        { id: "black", label: "czarna", question: "Czy ma czarną kurtkę?" },
      ],
    },
    {
      key: "hairColor",
      label: "Włosy",
      values: [
        { id: "black", label: "czarne", question: "Czy ma czarne włosy?" },
        { id: "brown", label: "brązowe", question: "Czy ma brązowe włosy?" },
        { id: "red", label: "rude", question: "Czy ma rude włosy?" },
        { id: "gray", label: "siwe", question: "Czy ma siwe włosy?" },
      ],
    },
  ],
  look: { skinTone: ["#f6d3b3", "#e8b98f", "#c98e62", "#9c6644", "#6b4430"] },
};
