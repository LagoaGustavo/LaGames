/** Quanto dura cada movimento da mesa e do espaço (ms). O som e o fim da partida se acertam por aqui. */
export const TEMPOS = {
  /** Da mesa ao lugar no espaço. */
  voo: 180,
  /** Do espaço de volta à mesa. */
  volta: 150,
  /** Do toque ao golpe do par. */
  batida: 205,
  /** Do toque ao par sumir. */
  par: 370,
  /** A mesa nova, da primeira peça à última. */
  montagem: 850,
  /** Com menos movimento, tudo só esmaece. */
  calmo: 160,
} as const;
