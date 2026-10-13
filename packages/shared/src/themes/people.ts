import { yesNo, type ThemeDef } from "./types.ts";

export const people: ThemeDef = {
  id: "people",
  name: "Ludzie",
  emoji: "🧑",
  description: "Klasyka: fryzury, okulary, czapki i zarost.",
  names: [
    "Ada", "Bartek", "Celina", "Darek", "Ewa", "Filip", "Gosia", "Henryk", "Iga", "Jacek",
    "Kasia", "Leon", "Magda", "Norbert", "Ola", "Paweł", "Roksana", "Szymon", "Tola", "Urszula",
    "Wiktor", "Zuza", "Adam", "Bogna", "Czarek", "Dominika", "Emil", "Felicja", "Gustaw", "Hania",
    "Igor", "Julia", "Kuba", "Lena", "Marek", "Nina", "Oskar", "Patrycja", "Radek", "Sara",
  ],
  traits: [
    {
      key: "hairColor",
      label: "Włosy",
      values: [
        { id: "black", label: "czarne", question: "Czy ma czarne włosy?" },
        { id: "brown", label: "brązowe", question: "Czy ma brązowe włosy?" },
        { id: "blonde", label: "blond", question: "Czy ma blond włosy?" },
        { id: "red", label: "rude", question: "Czy ma rude włosy?" },
        { id: "gray", label: "siwe", question: "Czy ma siwe włosy?" },
      ],
    },
    {
      key: "hairStyle",
      label: "Fryzura",
      values: [
        { id: "short", label: "krótkie", question: "Czy ma krótkie włosy?" },
        { id: "long", label: "długie", question: "Czy ma długie włosy?" },
        { id: "curly", label: "kręcone", question: "Czy ma kręcone włosy?" },
        { id: "bald", label: "łysy/łysa", question: "Czy jest łysy/łysa?", weight: 0.4 },
      ],
    },
    yesNo("glasses", "Okulary", "Czy nosi okulary?", 0.35),
    yesNo("earrings", "Kolczyki", "Czy ma kolczyki?", 0.3),
    {
      key: "headwear",
      label: "Nakrycie głowy",
      values: [
        { id: "none", label: "brak", question: "Czy ma odkrytą głowę?", weight: 1.5 },
        { id: "cap", label: "czapka z daszkiem", question: "Czy ma czapkę z daszkiem?", weight: 0.5 },
        { id: "beanie", label: "czapka zimowa", question: "Czy ma czapkę zimową?", weight: 0.5 },
      ],
    },
    {
      key: "facialHair",
      label: "Zarost",
      values: [
        { id: "none", label: "brak", question: "Czy jest bez zarostu?", weight: 1.2 },
        { id: "beard", label: "broda", question: "Czy ma brodę?", weight: 0.5 },
        { id: "mustache", label: "wąsy", question: "Czy ma wąsy?", weight: 0.5 },
      ],
    },
    {
      key: "shirtColor",
      label: "Koszulka",
      values: [
        { id: "red", label: "czerwona", question: "Czy ma czerwoną koszulkę?" },
        { id: "blue", label: "niebieska", question: "Czy ma niebieską koszulkę?" },
        { id: "green", label: "zielona", question: "Czy ma zieloną koszulkę?" },
        { id: "yellow", label: "żółta", question: "Czy ma żółtą koszulkę?" },
        { id: "purple", label: "fioletowa", question: "Czy ma fioletową koszulkę?" },
      ],
    },
    {
      key: "eyeColor",
      label: "Oczy",
      values: [
        { id: "brown", label: "brązowe", question: "Czy ma brązowe oczy?" },
        { id: "blue", label: "niebieskie", question: "Czy ma niebieskie oczy?" },
        { id: "green", label: "zielone", question: "Czy ma zielone oczy?" },
      ],
    },
  ],
  look: { skinTone: ["#f6d3b3", "#e8b98f", "#c98e62", "#9c6644", "#6b4430"] },
  // A hat would hide baldness.
  isValid: (t) => !(t.hairStyle === "bald" && t.headwear !== "none"),
};
