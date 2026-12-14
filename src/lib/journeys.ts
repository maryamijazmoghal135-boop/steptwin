export type Journey = {
  id: string;
  title: string;
  subtitle: string;
  km: number;
  emoji: string;
  stops: { name: string; km: number }[];
};

export const JOURNEYS: Journey[] = [
  {
    id: 'city-park',
    title: 'Around Central Park',
    subtitle: 'A first lap to warm up',
    km: 10,
    emoji: '🌳',
    stops: [
      { name: 'Columbus Circle', km: 0 },
      { name: 'Bethesda Fountain', km: 3 },
      { name: 'The Reservoir', km: 6 },
      { name: 'Harlem Meer', km: 8 },
      { name: 'Back to the start', km: 10 },
    ],
  },
  {
    id: 'london-brighton',
    title: 'London to Brighton',
    subtitle: 'City streets to the seaside',
    km: 87,
    emoji: '🌊',
    stops: [
      { name: 'London Bridge', km: 0 },
      { name: 'Croydon', km: 16 },
      { name: 'Redhill', km: 33 },
      { name: 'Crawley', km: 48 },
      { name: 'Haywards Heath', km: 65 },
      { name: 'Brighton Pier', km: 87 },
    ],
  },
  {
    id: 'camino',
    title: 'Camino de Santiago (final stretch)',
    subtitle: 'Sarria to Santiago de Compostela',
    km: 115,
    emoji: '🐚',
    stops: [
      { name: 'Sarria', km: 0 },
      { name: 'Portomarín', km: 22 },
      { name: 'Palas de Rei', km: 47 },
      { name: 'Arzúa', km: 76 },
      { name: 'O Pedrouzo', km: 96 },
      { name: 'Santiago', km: 115 },
    ],
  },
  {
    id: 'great-wall',
    title: 'Great Wall Trek',
    subtitle: 'Jinshanling to Mutianyu and beyond',
    km: 250,
    emoji: '🏯',
    stops: [
      { name: 'Jinshanling', km: 0 },
      { name: 'Simatai', km: 20 },
      { name: 'Gubeikou', km: 60 },
      { name: 'Mutianyu', km: 150 },
      { name: 'Badaling', km: 250 },
    ],
  },
  {
    id: 'italy',
    title: 'The Length of Italy',
    subtitle: 'From the Alps to the toe of the boot',
    km: 1200,
    emoji: '🍕',
    stops: [
      { name: 'Aosta', km: 0 },
      { name: 'Milan', km: 180 },
      { name: 'Florence', km: 480 },
      { name: 'Rome', km: 760 },
      { name: 'Naples', km: 990 },
      { name: 'Reggio Calabria', km: 1200 },
    ],
  },
];

export function journeyById(id: string): Journey | undefined {
  return JOURNEYS.find((j) => j.id === id);
}

export function nextStop(j: Journey, km: number) {
  return j.stops.find((s) => s.km > km) ?? j.stops[j.stops.length - 1];
}

export function lastStop(j: Journey, km: number) {
  return [...j.stops].reverse().find((s) => s.km <= km) ?? j.stops[0];
}
