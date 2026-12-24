/** Which words are verbs, as far as their form alone can say it. */
import { isSmall as hasSmallLetter, type Word } from './clauses';

/** "würde", not "Würde". */
const isSmall = (word: Word) => word.opens || hasSmallLetter(word);

const forms = (list: string) => {
  const all = new Set(list.split(' '));
  return (word: Word) => isSmall(word) && all.has(word.lower);
};

export const isHaben = forms('habe hast hat haben habt');
export const isHatte = forms('hatte hattest hatten hattet');
export const isSein = forms('bin bist ist sind seid');
export const isWar = forms('war warst waren wart');
export const isWird = forms('werde wirst wird werden werdet');
export const isWurde = forms('wurde wurdest wurden wurdet');
export const isWuerde = forms('würde würdest würden würdet');
export const isWaere = forms('wäre wärst wärest wären wärt wäret');
export const isHaette = forms('hätte hättest hätten hättet');
export const isCould = forms(
  'könnte könntest könnten könntet müsste müsstest müssten müsstet dürfte dürftest dürften dürftet',
);
const isPastModal = forms(
  'konnte konntest konnten konntet musste musstest mussten musstet durfte durftest durften durftet ' +
    'wollte wolltest wollten wolltet mochte mochtest mochten mochtet',
);
const isPresentModal = forms(
  'kann kannst können könnt muss musst müssen müsst darf darfst dürfen dürft soll sollst sollen sollt ' +
    'will willst wollen wollt mag magst mögen mögt möchte möchtest möchten möchtet sollte solltest sollten solltet',
);
export const isModal = (word: Word) => isPresentModal(word) || isPastModal(word);

const PARTS =
  'ab|an|auf|aus|bei|da|dar|durch|ein|entgegen|fern|fest|fort|frei|heim|her|herab|heran|herauf|heraus|herein|herum|herunter|' +
  'hervor|hin|hinauf|hinaus|hinein|hinter|hinunter|hinzu|hoch|kennen|los|mit|nach|nieder|raus|rein|runter|statt|teil|über|' +
  'um|unter|vor|voran|voraus|vorbei|weg|weiter|wieder|zu|zurecht|zurück|zusammen';
const FIXED = 'be|emp|ent|er|ge|miss|ver|zer|über|unter|wider|hinter|durch|um|wieder';

/** The ends of strong participles that can't be an infinitive: "gegangen", "verstanden". */
const STRONG =
  'gangen|fohlen|gonnen|bissen|bogen|boten|beten|bunden|blieben|brochen|drungen|funden|flogen|flohen|flossen|froren|' +
  'golten|nossen|wonnen|gossen|glichen|glitten|griffen|hoben|holfen|klungen|krochen|litten|liehen|logen|mieden|nommen|' +
  'pfiffen|priesen|rieben|rissen|ritten|rochen|rungen|schieden|schienen|schlichen|schlossen|schlungen|schmissen|' +
  'schmolzen|schnitten|schoben|schossen|schrieben|schrien|schritten|schwiegen|schwommen|schwunden|schwungen|schworen|' +
  'sessen|sungen|sunken|sponnen|sprochen|sprungen|stochen|standen|stohlen|stiegen|storben|strichen|stritten|tan|troffen|' +
  'boren|molken|loren|trieben|trunken|trogen|wiesen|worben|worfen|wogen|wunden|wichen|worden|wesen|zogen|zwungen|lungen';
/** The ends of strong participles that look like an infinitive after "be" or "ver": "verlassen". */
const UNCLEAR =
  'backen|blasen|braten|fahren|fallen|fangen|geben|graben|halten|hauen|kommen|laden|lassen|laufen|lesen|messen|raten|' +
  'rufen|schaffen|schlafen|schlagen|sehen|stoßen|tragen|treten|wachsen|waschen|gessen|fressen|legen|schehen|hangen';

const WITH_T = new RegExp(`^(?:(?:${PARTS})?ge\\p{Ll}{2,}t|(?:${PARTS})?(?:${FIXED})\\p{Ll}{2,}t|\\p{Ll}+iert)$`, 'u');
const WITH_EN = new RegExp(`^(?:${PARTS})?(?:${FIXED})(?:${STRONG})$|^\\p{Ll}+ge(?:${STRONG})$|^(?:${PARTS})?ge(?:${UNCLEAR})$`, 'u');
const MAYBE = new RegExp(`^(?:${PARTS})?(?:(?:${FIXED})(?:${UNCLEAR}))$|^ge(?:fallen|raten|schehen)$`, 'u');
const NO_PARTICIPLE = forms(
  'erst gerecht gesamt bekannt beliebt berühmt verrückt geeignet bewusst bereit insgesamt überhaupt gewohnt ' +
    'verliebt verwandt begabt unbekannt unterwegs umsonst gut',
);
/** The ends of strong verbs in the present: "untergeht", "bekommt". */
const PRESENT =
  /(?:geht|kommt|zieht|steht|fällt|hält|gibt|nimmt|tritt|sieht|läuft|fährt|lässt|ginnt|winnt|verliert|spricht|gisst|fiehlt|scheidet|bietet|schreibt|scheint|schwindet|bringt|kennt|bindet|findet|bleibt|trägt|schläft|fängt|rät|stirbt|bricht|schließt|weist|greift|reißt|sitzt|wächst|schlägt|wirft|trifft)$/;
/** Verbs of going somewhere and of becoming something. Only these make their perfect with "sein". */
const WITH_SEIN =
  /(?:ge(?:gangen|kommen|fahren|flogen|flohen|laufen|sprungen|stiegen|storben|blieben|worden|wesen|wachsen|reist|wandert|rannt|schwommen|ritten|landet|stürzt|folgt|klettert|sunken|lungen|schehen|fallen)|misslungen|passiert|begegnet|explodiert|eingeschlafen|aufgewacht|aufgestanden|erschienen|verschwunden|entstanden|vergangen|entkommen|umgezogen|eingezogen|ausgezogen|weggezogen)$/;

/** "maybe" when it could also be an infinitive: "Sie wird ihn verlassen." */
export function participle(word: Word | undefined): 'yes' | 'maybe' | null {
  if (!word || !isSmall(word) || NO_PARTICIPLE(word) || PRESENT.test(word.lower)) return null;
  if (MAYBE.test(word.lower)) return 'maybe';
  return WITH_T.test(word.lower) || WITH_EN.test(word.lower) ? 'yes' : null;
}
export const goesWithSein = ({ lower }: Word) => WITH_SEIN.test(lower);

const NO_VERB = forms(
  'ich du er es sie wir ihr man ihnen ihm ihn ihre ihren meine meinen deine deinen seine seinen unsere unseren eure euren ' +
    'einen eine keinen keine dieser diese diesen denen allen alle vielen viele beiden beide andere anderen anderes jeden jede ' +
    'gegen wegen neben zwischen oben unten hinten außen innen morgen gestern heute selten eben sondern zusammen offen trocken ' +
    'willkommen den ohne nicht jetzt dort fast sonst erst selbst meist sofort nichts recht seit mit statt vielleicht gerne ' +
    'schnell bitte leise müde lange weite nahe böse spät weit satt kalt alt laut nett gut tot echt schlecht leicht nächste ' +
    'letzte halbe ganze ganzen beste besten ersten zweiten verschieden zufrieden bekannt beliebt berühmt verrückt bereit rot ' +
    'bereits überall inzwischen draußen drinnen drüben hierhin dorthin dahin anders wert hart fest dicht licht nun von an ein ' +
    'schon nein ohnehin allein die sieben bisschen damit mehrere einige mich dich sich uns',
);

/** "hinzufügen" has no "zu" of its own. */
const JOINED_ZU = new RegExp(`^(?:${PARTS}|da|davon|herbei|umher|hier|zusammen)zu\\p{Ll}{2,}(?:en|ern|eln|tun|sein)$`, 'u');
const HINZU = /^hinzu(?!zu)/;
export const isJoinedZu = (word: Word) => isSmall(word) && JOINED_ZU.test(word.lower) && !HINZU.test(word.lower);

const INFINITIVE = /^\p{Ll}*(?:\p{Ll}{2}(?:en|ern|eln)|tun|sein)$/u;
/** "arbeiten", not "gearbeitet" or "ihnen". */
export const isInfinitive = (word: Word | undefined): word is Word =>
  word !== undefined && isSmall(word) && INFINITIVE.test(word.lower) && !NO_VERB(word) && participle(word) !== 'yes';

const STRONG_PAST = new RegExp(
  `^(?:(?:${PARTS}|${FIXED})?(?:ging|kam|sah|gab|nahm|stand|fand|lag|saß|sprach|blieb|hielt|ließ|lief|rief|schlief|schrieb|` +
    'trug|fuhr|gann|dachte|brachte|wusste|kannte|nannte|rannte|aß|trank|las|traf|half|starb|warf|zog|flog|fiel|fing|' +
    'hing|stieg|schien|schloss|schwieg|sang|sprang|schwamm|sank|bat|bot|schnitt|griff|riss|schlug|wuchs|tat|hieß|stieß|trat|' +
    'gaß|schwand|wann|lor|brach|barg|fahl|stahl|galt|maß|wies|rieb|trieb|litt|pfiff|ritt|schritt|strich|stritt|wich|lieh|' +
    'roch|kroch|goss|noss|floss|hob|log|band|sandte|wandte|drang|klang|zwang|erschrak|fraß|schrie|bog|schob|schoss|fror|biss)(?:e?n|e?st)?)$',
  'u',
);
const NOT_PAST = forms('wann lasst sprachen bekannten genannten verwandten gesandten');
export const isPast = (word: Word) =>
  isWar(word) ||
  isHatte(word) ||
  isWurde(word) ||
  isPastModal(word) ||
  (hasSmallLetter(word) && participle(word) === null && !NOT_PAST(word) && STRONG_PAST.test(word.lower));

const CLOSED = [isHaben, isHatte, isSein, isWar, isWird, isWurde, isWuerde, isWaere, isHaette, isCould, isModal];
/** A form of "sein", "haben", "werden" or a modal verb. */
export const isHelping = (word: Word) => CLOSED.some((is) => is(word));

/** Whether it may be the verb that goes with the subject: "kommst", "ging". */
export const mayBeFinite = (word: Word | undefined): boolean =>
  word !== undefined &&
  (isHelping(word) || isPast(word) || (isSmall(word) && !NO_VERB(word) && /\p{Ll}{2}(?:e|en|[lr]n|s?t)$/u.test(word.lower)));
