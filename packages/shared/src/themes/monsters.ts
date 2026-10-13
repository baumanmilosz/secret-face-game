import { yesNo, type ThemeDef } from "./types.ts";

export const monsters: ThemeDef = {
  id: "monsters",
  name: "Potwory",
  emoji: "👾",
  description: "Rogi, kły, czułki i oczy w dowolnej liczbie.",
  names: [
    "Glut", "Bubu", "Fikus", "Mamrot", "Kudłacz", "Bulgot", "Chlupek", "Dyzio", "Gryzek", "Huczek",
    "Kluska", "Łapek", "Mruk", "Nochal", "Pyzol", "Rogal", "Smyk", "Tuptuś", "Wierzgacz", "Zgrzyt",
    "Bzyk", "Gruchot", "Pikuś", "Szuwar", "Hałas", "Bąbel",
  ],
  traits: [
    {
      key: "color",
      label: "Kolor",
      values: [
        { id: "green", label: "zielony", question: "Czy jest zielony?" },
        { id: "purple", label: "fioletowy", question: "Czy jest fioletowy?" },
        { id: "orange", label: "pomarańczowy", question: "Czy jest pomarańczowy?" },
        { id: "blue", label: "niebieski", question: "Czy jest niebieski?" },
        { id: "pink", label: "różowy", question: "Czy jest różowy?" },
      ],
    },
    {
      key: "eyes",
      label: "Oczy",
      values: [
        { id: "one", label: "jedno", question: "Czy ma jedno oko?" },
        { id: "two", label: "dwoje", question: "Czy ma dwoje oczu?" },
        { id: "three", label: "troje", question: "Czy ma troje oczu?" },
      ],
    },
    {
      key: "mouth",
      label: "Pyszczek",
      values: [
        { id: "fangs", label: "kły", question: "Czy ma kły?" },
        { id: "smile", label: "uśmiech", question: "Czy się uśmiecha?" },
        { id: "tongue", label: "język", question: "Czy wystawia język?" },
      ],
    },
    yesNo("horns", "Rogi", "Czy ma rogi?", 0.45),
    yesNo("spots", "Cętki", "Czy ma cętki?", 0.4),
    yesNo("antennae", "Czułki", "Czy ma czułki?", 0.35),
  ],
  // Horns and antennae on one small head would be unreadable.
  isValid: (t) => !(t.horns === "yes" && t.antennae === "yes"),
};
