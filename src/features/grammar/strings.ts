import type { Topic } from './model/topics';

/** The explanations are written by hand and checked. The rules in `model/` only choose which ones fit. */
export const strings = {
  title: 'Grammar',
  hint: 'Found by rules, without internet. It can miss something, and now and then it is wrong.',
  nothing: 'Heft found nothing here that it is sure of.',
  pairs: {
    'nicht nur … sondern auch': 'not only … but also',
    'sowohl … als auch': 'both … and',
    'entweder … oder': 'either … or',
    'weder … noch': 'neither … nor',
    'zwar … aber': 'it is true that … but',
    'je … desto': 'the …-er, the …-er',
    'je … umso': 'the …-er, the …-er',
  } as Record<string, string>,
  topics: {
    subordinate: {
      title: 'Verb at the end',
      why: 'The first word starts a clause that can’t stand alone (Nebensatz). In such a clause the verb that goes with the subject stands at the end. If the clause comes first, the next one starts with its verb: “Weil er krank ist, bleibt er zu Hause.”',
    },
    relative: {
      title: 'Relative clause (Relativsatz)',
      why: 'It says more about the noun before it. Der, die or das has the gender and number of that noun, but the case that it needs in its own clause: “der Mann, dem ich helfe”. The verb stands at the end.',
    },
    verbSecond: {
      title: 'Verb in second place',
      why: 'In a main clause the verb is the second part, also when something else than the subject comes first. Then the subject moves behind the verb: “Ich fahre morgen”, but “Morgen fahre ich”.',
    },
    pair: {
      title: 'Words that go together',
      why: 'These two belong together, although other words stand between them.',
    },
    perfect: {
      title: 'Perfect (Perfekt)',
      why: 'A form of haben or sein, and a past participle at the end. It tells what happened, above all when people talk. Most verbs take haben. Verbs for going somewhere or becoming something take sein, and so do sein and bleiben.',
    },
    pastPerfect: {
      title: 'Past perfect (Plusquamperfekt)',
      why: 'hatte or war, and a past participle at the end. It happened before something else in the past: “Als er kam, war sie schon gegangen.”',
    },
    simplePast: {
      title: 'Simple past (Präteritum)',
      why: 'The past in one word. Stories and news use it for all verbs. In everyday talk it is common for sein, haben and verbs like können. For most others people say the perfect.',
    },
    future: {
      title: 'Future (Futur)',
      why: 'A form of werden, and an infinitive at the end. It says what will happen, or what is probably true: “Er wird krank sein.” With a word like morgen, German often uses the present instead.',
    },
    passive: {
      title: 'Passive (Passiv)',
      why: 'A form of werden and a past participle. What is done matters more than who does it. Who does it can follow with von. In the perfect, werden becomes worden: “Das Haus ist verkauft worden.”',
    },
    would: {
      title: 'Would, could (Konjunktiv II)',
      why: 'For what is not real, for wishes and for polite questions. Most verbs take würde and an infinitive. Some have a form of their own: wäre, hätte, könnte. With a past participle it is about the past: “Ich hätte angerufen.”',
    },
    shouldHave: {
      title: 'Should have, could have',
      why: 'hätte and two infinitives at the end, the second one of a modal verb. It says what would have been right or possible, but did not happen: “Ich hätte anrufen sollen” is “I should have called”. With können it is “could have”, and with müssen “would have had to”.',
    },
    modal: {
      title: 'Modal verb',
      why: 'Können, müssen, dürfen, sollen, wollen and mögen go with the subject. The other verb is an infinitive without zu, at the end: “Ich muss heute arbeiten.” In a clause with its verb at the end, the modal verb usually comes last.',
    },
    separable: {
      title: 'Separable verb (trennbares Verb)',
      why: 'The verb has two parts, and the first one goes to the end of the clause. The dictionary has it in front: “Ich rufe dich an” comes from anrufen. When the verb itself stands at the end, it is one word again: “weil ich dich anrufe”.',
    },
    zuInfinitive: {
      title: 'zu + infinitive',
      why: 'The second verb is an infinitive with zu, at the end. In a separable verb, zu goes in the middle: anzurufen. After sein it says what can or must be done: “Das ist zu schaffen.”',
    },
    umZu: {
      title: 'um … zu, ohne … zu, statt … zu',
      why: 'um … zu says what for: “in order to”. After zu or genug it is only “to”: “zu jung, um das zu verstehen” is “too young to understand it”. ohne … zu is “without doing”, and statt … zu is “instead of doing”. The clause has no subject of its own. It is the one of the main clause.',
    },
    dativePreposition: {
      title: 'Preposition with dative',
      why: 'aus, außer, bei, gegenüber, mit, nach, seit, von and zu take the dative. Some melt into one word with the article: beim, vom, zum, zur.',
    },
    accusativePreposition: {
      title: 'Preposition with accusative',
      why: 'durch, für, gegen, ohne and um take the accusative.',
    },
    twoWayDative: {
      title: 'Two-way preposition, here with dative',
      why: 'an, auf, hinter, in, neben, über, unter, vor and zwischen take the dative or the accusative. About a place, the dative says where something is (wo?): “in der Küche sitzen”. About a time, an, in and vor take the dative. Some verbs ask for one of the two, whatever it means.',
    },
    twoWayAccusative: {
      title: 'Two-way preposition, here with accusative',
      why: 'an, auf, hinter, in, neben, über, unter, vor and zwischen take the dative or the accusative. About a place, the accusative says where something goes (wohin?): “in die Küche gehen”. Some verbs ask for it, whatever it means: “auf die Post warten”. About a time, über takes the accusative: “über den Winter”.',
    },
    genitive: {
      title: 'Genitive (Genitiv)',
      why: 'It says whose, or of what. Masculine and neuter nouns mostly get -s or -es: “das Auto des Lehrers”. wegen, trotz, während and statt take it too. With these, many people use the dative when they talk.',
    },
    reflexive: {
      title: 'Reflexive (reflexiv)',
      why: 'This pronoun points back to the subject. Some verbs always have it, such as sich beeilen, and some mean something else with it. For several people it can mean “each other”.',
    },
    daWord: {
      title: 'Words like darauf and worauf',
      why: 'A preposition with da- or wo-. With da- it stands for a thing, or for the clause that comes next: “Ich warte darauf, dass er kommt.” With wo- it mostly asks. For people it is the preposition and a pronoun: “auf ihn”.',
    },
  } satisfies Record<Topic, { title: string; why: string }>,
};
