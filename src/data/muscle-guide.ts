/**
 * Which muscles an exercise works, going by its name. The user can correct it for each exercise.
 *
 * Some of the sources:
 * hip thrust https://pmc.ncbi.nlm.nih.gov/articles/PMC6544005
 * leg press https://pmc.ncbi.nlm.nih.gov/articles/PMC7369968
 * Romanian deadlift https://pmc.ncbi.nlm.nih.gov/articles/PMC7046193
 * Bulgarian split squat https://pubmed.ncbi.nlm.nih.gov/29870422
 * kickback https://weighttraining.guide/exercises/kneeling-cable-hip-extension
 * hip abductor machine https://www.researchsquare.com/article/rs-8523653/latest
 * kettlebell swing https://pmc.ncbi.nlm.nih.gov/articles/PMC4637916
 * pullover https://en.wikipedia.org/wiki/Pullover_(exercise)
 * loaded carries https://pubmed.ncbi.nlm.nih.gov/38665162
 * power clean https://www.webmd.com/fitness-exercise/how-to-power-clean
 */

import type { Muscle, Muscles } from './muscles';
import { spelledOut } from './spelling';

interface Rule {
  name: RegExp;
  muscles: Muscles;
}

function rule(name: RegExp, main: Muscle[], supporting: Muscle[] = []): Rule {
  const muscles: Muscles = {};
  for (const m of main) muscles[m] = 'MAIN';
  for (const m of supporting) muscles[m] = 'SUPPORTING';
  return { name, muscles };
}

/** The first one that matches counts, so the special ones come before the general ones. */
const RULES: Rule[] = [
  // Muscles that aren't followed, so that they don't count as biceps.
  rule(/wrist|forearm|\bneck\b(?! press)/, []),

  // Just the muscle.
  rule(/^glutes?$/, ['GLUTES']),
  rule(/^quads?$/, ['QUADS']),
  rule(/^hamstrings?$/, ['HAMSTRINGS']),
  rule(/^lower back$/, ['LOWER_BACK']),
  rule(/^(upper )?back$/, ['BACK']),

  // Several movements in one.
  rule(/burpee|devil'?s? press/, ['QUADS', 'CHEST'], ['GLUTES', 'SHOULDERS', 'TRICEPS', 'ABS']),
  rule(/thruster|wall ball|squat.*(to|and|&).*press/, ['QUADS', 'SHOULDERS'], ['GLUTES', 'TRICEPS']),
  rule(/clean.*(press|jerk)|snatch/, ['GLUTES', 'HAMSTRINGS', 'SHOULDERS'], ['QUADS', 'LOWER_BACK', 'BACK']),
  rule(/turkish|get.?up|man ?maker/, ['SHOULDERS', 'ABS'], ['GLUTES', 'QUADS']),
  rule(/muscle.?up/, ['BACK', 'CHEST'], ['BICEPS', 'TRICEPS']),

  // Hips and legs.
  rule(/abduct|clam.?shell|fire hydrant|glute med|(band|monster|lateral) walk/, ['GLUTES']),
  rule(/adduct|copenhagen/, ['ADDUCTORS']),
  rule(/hip thrust|glute bridge|frog pump|glute drive/, ['GLUTES'], ['HAMSTRINGS', 'LOWER_BACK']),
  rule(/(hip|glute) press/, ['GLUTES'], ['HAMSTRINGS']),
  rule(/tricep.*kick ?back/, ['TRICEPS']),
  rule(/kick ?back|hip extension|donkey kick/, ['GLUTES'], ['HAMSTRINGS']),
  rule(/pull.?through|\bswings?\b/, ['GLUTES', 'HAMSTRINGS'], ['LOWER_BACK']),
  rule(/glute.?ham|\bghr\b/, ['HAMSTRINGS'], ['GLUTES']),
  rule(/romanian|\brdls?\b|stiff.?leg|straight.?leg.*dead ?lift|good ?morning/, ['HAMSTRINGS'], ['GLUTES', 'LOWER_BACK']),
  rule(/dead ?lift|(rack|block) pull/, ['GLUTES', 'HAMSTRINGS'], ['LOWER_BACK', 'QUADS']),
  rule(/high pull/, ['GLUTES', 'SHOULDERS'], ['HAMSTRINGS', 'BACK']),
  rule(/tire flip/, ['GLUTES', 'QUADS'], ['HAMSTRINGS', 'LOWER_BACK', 'BACK']),
  rule(/slam/, ['ABS'], ['BACK', 'SHOULDERS']),
  rule(/\bcleans?\b/, ['GLUTES', 'HAMSTRINGS'], ['QUADS', 'LOWER_BACK', 'BACK']),
  rule(/(hamstring|leg|nordic).*curl|curl femoral/, ['HAMSTRINGS']),
  rule(/(quad|leg|knee) extension|wall.?sit|sissy/, ['QUADS']),
  rule(/calf|calves/, ['CALVES']),
  rule(/split squat|lunge|step.?(up|down)/, ['QUADS', 'GLUTES'], ['HAMSTRINGS']),
  rule(/leg press|squat|box jump|sled/, ['QUADS'], ['GLUTES']),
  rule(/back extension|hyper.?extension|reverse hyper|superman|bird.?dog/, ['LOWER_BACK'], ['GLUTES', 'HAMSTRINGS']),

  // Trunk.
  rule(/farmer|suitcase|\bcarry\b|\bcarries\b|yoke/, ['ABS', 'LOWER_BACK'], ['BACK']),
  rule(
    /plank|crunch|sit.?up|(leg|knee) (raise|tuck|lift)|\babs?\b|russian twist|mountain climber|hollow|dead.?bug|pallof|wood.?chop|\bv.?up|toes.to.bar|toe touch|heel tap|(flutter|scissor) kick|side bend|ab (wheel|roller|machine)|\bl.?sit\b|dragon flag|vacuum|bear crawl|(cable|wood).?chop/,
    ['ABS'],
  ),

  // Shoulders. Before the chest, which would take "fly" and "press".
  rule(/rear.?delt|reverse (pec|fly|flye)|face.?pull|pull.?apart|trap raise/, ['SHOULDERS'], ['BACK']),
  rule(/upright row/, ['SHOULDERS'], ['BACK', 'BICEPS']),
  rule(/(lateral|lat|side|front|\by) raise|battle rope|(external|internal) rotation/, ['SHOULDERS']),
  rule(/overhead.*tricep|(overhead|tricep|elbow).*extension|french press|tate press|bench dip/, ['TRICEPS']),
  rule(/shoulder|overhead|military|\bohp\b|arnold|(push|\bz|seated|kettlebell|cuban|bradford|behind the neck) press|landmine press|hand.?stand|pike push/, ['SHOULDERS'], ['TRICEPS']),

  // Back.
  rule(/shrug/, ['BACK']),
  rule(/straight.?arm/, ['BACK']),
  rule(/diamond/, ['TRICEPS', 'CHEST'], ['SHOULDERS']),
  rule(/scapular|dead.?hang|lat prayer/, ['BACK']),
  rule(/\brow|pull.?up|chin.?up|pull.?down/, ['BACK'], ['BICEPS']),
  rule(/pull.?over/, ['CHEST'], ['BACK']),

  // Arms and chest.
  rule(/tricep|(push|press).?down|\bjm press|skull|close.?grip.*(bench|press)/, ['TRICEPS']),
  rule(/curl|bicep/, ['BICEPS']),
  rule(/\bfly|\bflye|butterfly|pec.?deck|cross.?over/, ['CHEST'], ['SHOULDERS']),
  rule(
    /(hex|svend|larsen|spoto) press|bench|chest|(push|press).?up|\bdips?\b|(incline|decline|floor|dumbbell|db|barbell|machine|smith).*press/,
    ['CHEST'],
    ['TRICEPS', 'SHOULDERS'],
  ),
];

/** Names looked up before, as the same few come back for every workout. */
const known = new Map<string, Muscles>();

/** Empty when the name says nothing. */
export function guessMuscles(name: string): Muscles {
  let muscles = known.get(name);
  if (!muscles) {
    const find = (text: string): Muscles | undefined => RULES.find((r) => r.name.test(text))?.muscles;
    muscles = find(spelledOut(name)) ?? find(name.toLowerCase()) ?? {};
    known.set(name, muscles);
  }
  return muscles;
}
