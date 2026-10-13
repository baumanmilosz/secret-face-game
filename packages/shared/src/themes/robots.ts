import { yesNo, type ThemeDef } from "./types.ts";

export const robots: ThemeDef = {
  id: "robots",
  name: "Roboty",
  emoji: "🤖",
  description: "Anteny, wizjery, śruby i obudowy w każdym kolorze.",
  names: [
    "Cyfra", "Tryb", "Śrubka", "Bajt", "Piksel", "Turbo", "Klik", "Diod", "Magnes", "Radar",
    "Sonar", "Kilo", "Mega", "Giga", "Nano", "Watt", "Volt", "Amper", "Ohm", "Kwant",
    "Laser", "Tranzyt", "Zenon", "Fotel", "Rotor", "Kabel",
  ],
  traits: [
    {
      key: "headShape",
      label: "Głowa",
      values: [
        { id: "square", label: "kwadratowa", question: "Czy ma kwadratową głowę?" },
        { id: "round", label: "okrągła", question: "Czy ma okrągłą głowę?" },
        { id: "triangle", label: "trójkątna", question: "Czy ma trójkątną głowę?" },
      ],
    },
    {
      key: "color",
      label: "Kolor",
      values: [
        { id: "silver", label: "srebrny", question: "Czy jest srebrny?" },
        { id: "red", label: "czerwony", question: "Czy jest czerwony?" },
        { id: "blue", label: "niebieski", question: "Czy jest niebieski?" },
        { id: "yellow", label: "żółty", question: "Czy jest żółty?" },
        { id: "green", label: "zielony", question: "Czy jest zielony?" },
      ],
    },
    {
      key: "eyes",
      label: "Oczy",
      values: [
        { id: "two", label: "dwoje oczu", question: "Czy ma dwoje oczu?" },
        { id: "one", label: "jedno oko", question: "Czy ma jedno oko?" },
        { id: "visor", label: "wizjer", question: "Czy ma wizjer zamiast oczu?" },
      ],
    },
    {
      key: "mouth",
      label: "Usta",
      values: [
        { id: "grill", label: "kratka", question: "Czy ma kratkę zamiast ust?" },
        { id: "smile", label: "uśmiech", question: "Czy się uśmiecha?" },
      ],
    },
    yesNo("antenna", "Antena", "Czy ma antenę?", 0.45),
    yesNo("bolts", "Śruby", "Czy ma śruby po bokach głowy?", 0.4),
  ],
};
