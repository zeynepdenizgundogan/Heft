import { findGrammar, grammarOf } from './findGrammar';
import type { Topic } from './topics';

/** What is found, as "topic: its words". */
const found = (text: string) => findGrammar(text).map(({ topic, words }) => `${topic}: ${words.join(' … ')}`);
const topics = (text: string): Topic[] => findGrammar(text).map(({ topic }) => topic);

describe('verbs in two places', () => {
  it.each([
    ['Ich habe gestern einen Film gesehen.', 'perfect: habe … gesehen'],
    ['Sie ist nach Berlin gefahren.', 'perfect: ist … gefahren'],
    ['Weil er zu spät gekommen ist, war sie böse.', 'perfect: gekommen … ist'],
    ['Er hat mich angerufen und ist dann gegangen.', 'perfect: hat … angerufen'],
    ['Wir hatten schon gegessen.', 'pastPerfect: hatten … gegessen'],
    ['Das Haus wird gerade gebaut.', 'passive: wird … gebaut'],
    ['Der Dieb wurde gestern verhaftet.', 'passive: wurde … verhaftet'],
    ['Das Auto ist verkauft worden.', 'passive: ist … verkauft … worden'],
    ['Morgen wird es regnen.', 'future: wird … regnen'],
    ['Ich muss heute lange arbeiten.', 'modal: muss … arbeiten'],
    ['Er sagt, dass er nicht kommen kann.', 'modal: kommen … kann'],
    ['Ich würde gern mehr lesen.', 'would: würde … lesen'],
    ['Das wäre schön.', 'would: wäre'],
    ['Könnten Sie mir helfen?', 'would: Könnten … helfen'],
    ['Ich rufe dich morgen an.', 'separable: rufe … an'],
    ['Der Aufstand wurde niedergeschlagen.', 'passive: wurde … niedergeschlagen'],
    ['Er versucht, das Fenster zu öffnen.', 'zuInfinitive: zu … öffnen'],
    ['Sie hat vergessen, mich anzurufen.', 'zuInfinitive: anzurufen'],
    ['Er lernt viel, um die Prüfung zu bestehen.', 'umZu: um … zu … bestehen'],
    ['Sie ging, ohne ein Wort zu sagen.', 'umZu: ohne … zu … sagen'],
    ['Er verlor sein Geld.', 'simplePast: verlor'],
    ['Sie sagen, dass das Haus verkauft werden soll.', 'passive: verkauft … werden'],
    ['Er ging nach Hause.', 'simplePast: ging'],
    ['Als ich ein Kind war, wohnten wir hier.', 'simplePast: war'],
  ])('%s', (text, expected) => expect(found(text)).toContain(expected));

  it('does not call an adjective a perfect', () => {
    expect(topics('Er ist sehr bekannt.')).not.toContain('perfect');
    expect(topics('Das Geschäft ist geöffnet.')).not.toContain('perfect');
  });

  it('shows only the part where it is not sure of the verb', () => {
    expect(found('Leute lachen und singen mit.')).toContain('separable: mit');
    expect(found('Nimm die Liebe eines Menschen an!')).toContain('separable: an');
    expect(found('Tom schaffte Papier im vatikanischen Gesetz ab.')).toContain('separable: schaffte … ab');
    expect(found('Nach einigen Minuten brach er ab.')).toContain('separable: brach … ab');
    expect(found('Schau dir diesen großen Hammer an.')).toContain('separable: an');
  });

  it('says nothing where a form may be two things', () => {
    // "to be left" or "will leave"
    expect(topics('Sie wird ihn verlassen.')).toEqual([]);
  });

  it('does not take a helping verb for another tense', () => {
    expect(topics('Ich habe gestern einen Film gesehen.')).toEqual(['perfect']);
    expect(topics('Der Dieb wurde gestern verhaftet.')).toEqual(['passive']);
    expect(topics('Wir hatten schon gegessen.')).toEqual(['pastPerfect']);
  });
});

describe('two infinitives at the end', () => {
  it.each([
    ['Ich hätte dich anrufen sollen.', 'shouldHave: hätte … anrufen … sollen'],
    ['Er sagt, dass du mir die Wahrheit hättest sagen können.', 'shouldHave: hättest … sagen … können'],
  ])('%s', (text, expected) => {
    expect(found(text)).toContain(expected);
    expect(topics(text)).not.toContain('modal');
    expect(topics(text)).not.toContain('would');
  });

  it('does not say that a modal verb goes with the subject when it does not', () => {
    expect(topics('Ich habe gestern nicht kommen können.')).not.toContain('modal');
    expect(topics('Er wird morgen kommen können.')).not.toContain('modal');
  });
});

describe('words that are joined by "und"', () => {
  it.each([
    ['Er ging langsam, weil die Straße breit und leer war.', 'subordinate: weil … breit'],
    ['Sie blieb, weil sie verletzt und müde war.', 'subordinate: weil … verletzt'],
    ['Er ist froh, weil er die alten und neuen Bücher liest.', 'subordinate: weil … alten'],
    ['Ich mag die roten und blauen Blumen.', 'modal: mag … roten'],
  ])('%s', (text, wrong) => expect(found(text)).not.toContain(wrong));

  it.each([
    ['Alle hörten auf zu reden und sahen Tom an.', 'zuInfinitive: zu … reden'],
    ['Er versucht, das Rätsel zu lösen und einen Preis zu gewinnen.', 'zuInfinitive: zu … lösen'],
    ['Ich will hier essen und einen Film sehen.', 'modal: will … essen'],
    ['Wie viel Salz soll ich dazugeben?', 'modal: soll … dazugeben'],
  ])('%s', (text, expected) => expect(found(text)).toContain(expected));

  it('finds the verb behind two adjectives', () => {
    expect(found('Er ist froh, weil er die alten und neuen Bücher liest.')).toContain('subordinate: weil … liest');
  });
});

describe('a verb after "zu"', () => {
  it.each<[string, Topic]>([
    ['Er hatte nichts zu verraten.', 'pastPerfect'],
    ['Er wurde gezwungen das Land zu verlassen.', 'passive'],
    ['Du musst versuchen ihn anzurufen.', 'modal'],
  ])('%s has no %s with it', (text, topic) => expect(topics(text)).not.toContain(topic));

  it('may be a short one', () => {
    expect(found('Er versuchte, ihr nichts anzutun.')).toContain('zuInfinitive: anzutun');
    expect(found('Es ist schön, dabeizusein.')).toContain('zuInfinitive: dabeizusein');
  });
});

describe('the order of the words', () => {
  it.each([
    ['Ich bleibe zu Hause, weil ich krank bin.', 'subordinate: weil … bin'],
    ['Er tut, als ob er schläft.', 'subordinate: als ob … schläft'],
    ['Ob er heute kommt, weiß ich nicht.', 'subordinate: Ob … kommt'],
    ['Ich glaube, dass sie recht hat und bleibt.', 'subordinate: dass … hat'],
    ['Die Frau, die dort wartet, ist meine Lehrerin.', 'relative: die … wartet'],
    ['Das ist der Freund, mit dem ich in Berlin war.', 'relative: mit dem … war'],
    ['Morgen fahre ich nach Hause.', 'verbSecond: Morgen … fahre … ich'],
    ['Er ist nicht nur klug, sondern auch nett.', 'pair: nicht nur … sondern auch'],
    ['Je mehr ich lerne, desto besser verstehe ich es.', 'pair: Je … desto'],
    ['Ich trinke weder Kaffee noch Tee.', 'pair: weder … noch'],
  ])('%s', (text, expected) => expect(found(text)).toContain(expected));

  it('does not take other clauses for these', () => {
    expect(topics('Der Mann wartet, die Frau liest.')).not.toContain('relative');
    expect(topics('Damit habe ich nicht gerechnet.')).not.toContain('subordinate');
    expect(topics('Kommst du morgen?')).not.toContain('verbSecond');
    expect(topics('Ich weiß, wo er wohnt.')).not.toContain('verbSecond');
  });
});

describe('cases', () => {
  it.each([
    ['Ich fahre mit dem Bus.', 'dativePreposition: mit dem Bus'],
    ['Sie kam am 21. April.', 'twoWayDative: am 21. April'],
    ['Er wohnt in einer Londoner Vorstadt.', 'twoWayDative: in einer Londoner Vorstadt'],
    ['Er kommt vom Arzt.', 'dativePreposition: vom Arzt'],
    ['Das ist für meinen Bruder.', 'accusativePreposition: für meinen Bruder'],
    ['Er sitzt in der Küche.', 'twoWayDative: in der Küche'],
    ['Er geht in die Küche.', 'twoWayAccusative: in die Küche'],
    ['Wir gehen in den Park.', 'twoWayAccusative: in den Park'],
    ['Das ist das Auto des Lehrers.', 'genitive: des Lehrers'],
    ['Wegen des Wetters bleiben wir hier.', 'genitive: Wegen des Wetters'],
    ['Er freut sich auf den Sommer.', 'reflexive: sich'],
    ['Ich warte darauf, dass er kommt.', 'daWord: darauf'],
  ])('%s', (text, expected) => expect(found(text)).toContain(expected));

  it('says nothing where the noun does not show the case', () => {
    // "in the mountains", but "into the car"
    expect(topics('Sie wohnt in den Bergen.')).toEqual([]);
    expect(topics('Er steigt in den Wagen.')).toEqual([]);
    expect(topics('Er hört auf, die Zeitung zu lesen.')).not.toContain('twoWayAccusative');
  });
});

describe('words that only look like it', () => {
  it.each<[string, Topic]>([
    ['Er lernt viel, um einen Preis zu gewinnen.', 'accusativePreposition'],
    ['Sie hat ihre Tasche verloren.', 'simplePast'],
    ['Er muss das gesagt haben.', 'perfect'],
    ['Ich möchte in Würde altern.', 'would'],
    ['Ich zweifle nicht daran.', 'separable'],
    ['Fährst du mit oder ohne Kinder?', 'separable'],
    ['Die Kühe werden um sechs gemolken.', 'future'],
    ['Ich sah Tom bevor er mich sah.', 'reflexive'],
    ['Das führt zu neuen Fragen.', 'zuInfinitive'],
    ['Sie können ein Wort hinzufügen.', 'zuInfinitive'],
    ['Er schreibt ab und zu einen Brief.', 'dativePreposition'],
    ['Er ist nach wie vor eine Hilfe.', 'twoWayAccusative'],
    ['Es war von Anfang an ein Fehler.', 'twoWayAccusative'],
    ['Ich mag am liebsten Kuchen.', 'twoWayDative'],
    ['Bis jetzt hat er nichts gesagt.', 'subordinate'],
    ['Seit wann kennst du mich schon?', 'subordinate'],
    ['Er bleibt, bis morgen hier zu arbeiten.', 'subordinate'],
    ['Er kauft einen Schlüssel, um das zu öffnen.', 'relative'],
    ['Tom kann es nicht sagen.', 'verbSecond'],
    ['Wann kommt der Bus?', 'simplePast'],
    ['Fortschritt braucht Zeit.', 'simplePast'],
    ['Lasst uns gehen!', 'simplePast'],
    ['Warum fragst du immer wieder?', 'separable'],
    ['Was für ein Tag!', 'accusativePreposition'],
    ['Er kam, als Pirat verkleidet, zur Feier.', 'subordinate'],
    ['Ich habe kein Geld bei mir.', 'reflexive'],
    ['Wir lachten und der Mann sah uns.', 'reflexive'],
    ['Er lebt in den USA.', 'twoWayAccusative'],
    ['Das ist die Stadt, in die Touristen fahren.', 'twoWayAccusative'],
    ['Das ist die Zeit, von der alle Leute träumen.', 'dativePreposition'],
    ['Er schläft, während der Mann arbeitet.', 'genitive'],
    ['Nach den bekannten Berichten ist das wahr.', 'simplePast'],
    ['Er fragt, ob die Regeln geändert werden sollen.', 'future'],
    ['Ihm wird das Geld gutgeschrieben.', 'future'],
    ['Er ruft, weil er Angst hat und untergeht.', 'perfect'],
  ])('%s is no %s', (text, topic) => expect(topics(text)).not.toContain(topic));
});

it('finds each thing once, in the order of the sentence', () => {
  expect(found('Als er nach Hause kam, war sie schon gegangen.')).toEqual([
    'subordinate: Als … kam', 'simplePast: kam', 'pastPerfect: war … gegangen',
  ]);
});

it('keeps the order when a word is there twice', () => {
  expect(found('Mit Tom fahre ich mit dem Bus zum Bahnhof, um mit dem Zug zu fahren.').filter((one) => one.startsWith('dative'))).toEqual([
    'dativePreposition: mit dem Bus', 'dativePreposition: zum Bahnhof', 'dativePreposition: mit dem Zug',
  ]);
});

it('has every topic once, with all its places', () => {
  expect(grammarOf('Ich fahre mit dem Bus zum Bahnhof und warte dort auf dich.')).toEqual([
    { topic: 'dativePreposition', places: ['mit dem Bus', 'zum Bahnhof'] },
  ]);
  // A sentence of a book may have more than one space, or a new line.
  expect(grammarOf('Er ist nicht  nur klug, sondern\nauch nett.')[0]).toEqual({ topic: 'pair', places: ['nicht nur … sondern auch'] });
});

it('says nothing about a few words without grammar', () => {
  expect(findGrammar('der rote Bus')).toEqual([]);
  expect(findGrammar('')).toEqual([]);
});
