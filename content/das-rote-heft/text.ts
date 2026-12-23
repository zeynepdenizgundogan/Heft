import { defineContent } from '@/data';

import glossary from './glossary.json';

export const dasRoteHeft = defineContent({
  id: 'das-rote-heft',
  title: 'Das rote Heft',
  level: 'B1',
  source: 'Written for Heft',
  license: 'Same terms as the Heft source code',
  visibility: 'distributable',
  glossary,
  body: `Am Montag ist Jonas zu spät aufgewacht. Er hat schnell seinen Kaffee getrunken und ist zum Bahnhof gelaufen. Der Zug war voll, aber neben einer älteren Frau fand er noch einen Platz.

Auf dem Boden lag ein kleines rotes Heft. Jonas öffnete es vorsichtig. Auf jeder Seite standen links deutsche Wörter und rechts ihre Bedeutung.

„Gehört das Heft Ihnen?“, fragte er die Frau. Sie lächelte. „Ja! Ich lerne jeden Morgen zehn neue Wörter. Mit siebzig Jahren habe ich endlich Zeit dafür.“

Jonas war beeindruckt. Er wollte seit Jahren Spanisch lernen, hatte aber nie angefangen. In der Pause kaufte er ein Heft und schrieb sein erstes Wort: „mañana“. Dann musste er lachen. „Nein“, dachte er, „nicht morgen, sondern heute.“`,
});
