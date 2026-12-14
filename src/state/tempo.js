// One pace for the whole experience (the run has to stay under 5 minutes): timed animations, camera moves and holds are
// written at their original length and divided by TEMPO. Scene 10 (the Archive) keeps its original timing.
export const TEMPO = 1.4
export const quick = (s) => s / TEMPO
