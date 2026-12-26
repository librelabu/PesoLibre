/** Common exercises to suggest while the user types a name. In each group, the better known ones come first. */
export const EXERCISES: readonly string[] = [
  // Squats and presses with the legs
  'Squat', 'Leg press', 'Back squat', 'Front squat', 'Goblet squat', 'Hack squat', 'Bulgarian split squat',
  'Split squat', 'Smith machine squat', 'Barbell squat', 'Dumbbell squat', 'Bodyweight squat', 'Air squat', 'Box squat',
  'Pause squat', 'Belt squat', 'Sumo squat', 'Plie squat', 'Jump squat', 'Pistol squat', 'Single leg squat',
  'Overhead squat', 'Zercher squat', 'Pendulum squat', 'V squat', 'Cossack squat', 'Sissy squat', 'Spanish squat',
  'Single leg press', 'Wall sit', 'Box jump', 'Sled push', 'Sled pull',
  // One leg after the other
  'Lunge', 'Walking lunge', 'Reverse lunge', 'Forward lunge', 'Side lunge', 'Lateral lunge', 'Curtsy lunge',
  'Static lunge', 'Goblet lunge', 'Dumbbell lunge', 'Smith machine lunge', 'Step up', 'Box step up', 'Step down',
  // Front and back of the thigh
  'Leg extension', 'Quad extension', 'Knee extension', 'Single leg extension', 'Leg curl', 'Hamstring curl',
  'Lying leg curl', 'Prone leg curl', 'Seated leg curl', 'Standing leg curl', 'Single leg curl', 'Lying hamstring curl',
  'Seated hamstring curl', 'Nordic curl', 'Nordic hamstring curl', 'Stability ball leg curl', 'Glute ham raise',
  'Romanian deadlift', 'Deadlift', 'Conventional deadlift', 'Dumbbell Romanian deadlift', 'Barbell Romanian deadlift',
  'Single leg Romanian deadlift', 'B-stance Romanian deadlift', 'Sumo deadlift', 'Stiff leg deadlift',
  'Trap bar deadlift', 'Dumbbell deadlift', 'Kettlebell deadlift', 'Deficit deadlift', 'Single leg deadlift',
  'Block pull', 'Rack pull', 'Good morning',
  // Hips
  'Hip thrust', 'Barbell hip thrust', 'Hip thrust machine', 'Smith machine hip thrust', 'Dumbbell hip thrust',
  'Single leg hip thrust', 'B-stance hip thrust', 'Glute bridge', 'Single leg glute bridge', 'Glute drive',
  'Glute kickback', 'Glute medius kickback', 'Cable kickback', 'Kickback machine', 'Donkey kick', 'Fire hydrant', 'Frog pump', 'Glute press',
  'Hip extension', 'Cable hip extension', 'Cable pull through', 'Kettlebell swing', 'Hip abduction', 'Abductor machine',
  'Cable hip abduction', 'Seated hip abduction', 'Standing hip abduction', 'Side lying hip abduction', 'Clamshell',
  'Banded lateral walk', 'Monster walk', 'Hip adduction', 'Adductor machine', 'Cable hip adduction', 'Copenhagen plank',
  // Calves
  'Calf raise', 'Standing calf raise', 'Seated calf raise', 'Leg press calf raise', 'Smith machine calf raise',
  'Single leg calf raise', 'Donkey calf raise', 'Calf press',
  // Chest
  'Bench press', 'Dumbbell bench press', 'Barbell bench press', 'Incline bench press', 'Incline dumbbell press',
  'Smith machine bench press', 'Smith machine incline press', 'Decline bench press', 'Decline dumbbell press',
  'Chest press', 'Machine chest press', 'Incline chest press', 'Seated chest press', 'Cable chest press', 'Floor press',
  'Hex press', 'Svend press', 'Larsen press', 'Spoto press', 'Push up', 'Knee push up', 'Incline push up',
  'Decline push up', 'Wide push up', 'Close grip push up', 'Diamond push up', 'Dip', 'Chest dip', 'Assisted dip',
  'Weighted dip', 'Chest fly', 'Dumbbell fly', 'Incline dumbbell fly', 'Cable fly', 'Low cable fly', 'High cable fly',
  'Machine fly', 'Pec fly', 'Cable crossover', 'Pec deck', 'Butterfly machine', 'Dumbbell pullover', 'Cable pullover',
  // Back
  'Lat pulldown', 'Wide grip lat pulldown', 'Close grip lat pulldown', 'Neutral grip lat pulldown',
  'Reverse grip lat pulldown', 'Single arm lat pulldown', 'Straight arm pulldown', 'Lat prayer', 'Pull up',
  'Assisted pull up', 'Weighted pull up', 'Wide grip pull up', 'Neutral grip pull up', 'Negative pull up',
  'Scapular pull up', 'Chin up', 'Assisted chin up', 'Dead hang', 'Seated row', 'Seated cable row', 'Cable row',
  'Machine row', 'Low row', 'High row', 'Barbell row', 'Bent over row', 'Dumbbell row', 'Single arm row', 'One arm row',
  'Single arm dumbbell row', 'Single arm cable row', 'T-bar row', 'Chest supported row', 'Incline dumbbell row',
  'Smith machine row', 'Landmine row', 'Inverted row', 'Australian pull up', 'Pendlay row', 'Meadows row', 'Seal row', 'Kroc row',
  'Gorilla row', 'Renegade row', 'Ring row', 'Shrug', 'Dumbbell shrug', 'Barbell shrug', 'Back extension',
  '45 degree back extension', 'Glute focused back extension', 'Roman chair back extension', 'Hyperextension', 'Reverse hyperextension', 'Superman',
  'Bird dog',
  // Shoulders
  'Overhead press', 'Shoulder press', 'Dumbbell shoulder press', 'Barbell overhead press', 'Seated shoulder press',
  'Machine shoulder press', 'Smith machine shoulder press', 'Single arm shoulder press', 'Kettlebell press',
  'Military press', 'Arnold press', 'Push press', 'Landmine press', 'Z press', 'Behind the neck press', 'Cuban press',
  'Bradford press', 'Handstand push up', 'Pike push up', 'Lateral raise', 'Dumbbell lateral raise',
  'Cable lateral raise', 'Machine lateral raise', 'Seated lateral raise', 'Leaning lateral raise', 'Side raise',
  'Front raise', 'Dumbbell front raise', 'Cable front raise', 'Plate front raise', 'Y raise', 'Trap raise', 'Rear delt fly',
  'Cable rear delt fly', 'Rear delt raise', 'Rear delt row', 'Reverse fly', 'Bent over reverse fly', 'Reverse pec deck',
  'Face pull', 'Band pull apart', 'Upright row', 'External rotation', 'Internal rotation',
  // Biceps
  'Biceps curl', 'Barbell curl', 'Dumbbell curl', 'Hammer curl', 'EZ bar curl', 'Preacher curl', 'Cable curl',
  'Machine biceps curl', 'Machine preacher curl', 'Concentration curl', 'Incline dumbbell curl', 'Seated dumbbell curl',
  'Alternating dumbbell curl', 'Single arm cable curl', 'Rope hammer curl', 'Cross body hammer curl', 'Spider curl',
  'Reverse curl', 'Zottman curl', 'Bayesian curl', 'Drag curl',
  // Triceps
  'Triceps pushdown', 'Rope pushdown', 'Cable pushdown', 'Single arm pushdown', 'Reverse grip pushdown',
  'Triceps extension', 'Overhead triceps extension', 'Cable overhead extension', 'Dumbbell overhead extension',
  'Rope overhead extension', 'Single arm overhead extension', 'Lying triceps extension', 'Machine triceps extension',
  'Skull crusher', 'French press', 'Triceps kickback', 'Triceps dip', 'Bench dip', 'Close grip bench press', 'JM press',
  'Tate press',
  // Trunk
  'Plank', 'Side plank', 'Weighted plank', 'Reverse plank', 'Plank shoulder tap', 'Crunch', 'Ab crunch',
  'Machine crunch', 'Ab machine', 'Cable crunch', 'Bicycle crunch', 'Reverse crunch', 'Decline crunch',
  'Oblique crunch', 'Sit up', 'Decline sit up', 'Weighted sit up', 'V up', 'Toe touch', 'Heel tap', 'Leg raise',
  'Leg lift', 'Lying leg raise', 'Hanging leg raise', 'Hanging knee raise', "Captain's chair leg raise", 'Toes to bar', 'Knee tuck',
  'Flutter kick', 'Scissor kick', 'Russian twist', 'Side bend', 'Ab wheel', 'Ab roller', 'Dead bug', 'Hollow hold',
  'L-sit', 'Dragon flag', 'Stomach vacuum', 'Mountain climber', 'Bear crawl', 'Pallof press', 'Woodchop',
  'Cable woodchop', 'Cable woodchopper',
  // The whole body
  'Power clean', 'Hang clean', 'Kettlebell clean', 'Clean and press', 'Clean and jerk', 'Snatch', 'Power snatch',
  'Dumbbell snatch', 'Kettlebell snatch', 'High pull', 'Thruster', 'Dumbbell thruster', 'Devil press', 'Man maker',
  'Burpee', 'Medicine ball slam', 'Tire flip', 'Farmer carry', 'Farmer walk', 'Suitcase carry', 'Overhead carry', 'Waiter carry',
  'Sandbag carry', 'Yoke walk', 'Turkish get up', 'Wall ball', 'Battle ropes', 'Muscle up',
];

/** What comes before a name to say how it is done. They go with most exercises, so not every pair is in the list. */
export const VARIANTS: readonly string[] = [
  'Single arm dumbbell', 'Single leg dumbbell', 'Smith machine', 'Trap bar', 'EZ bar', 'Resistance band', 'Single arm',
  'Single leg', 'One arm', 'One leg', 'B-stance', 'Wide grip', 'Close grip', 'Neutral grip', 'Reverse grip',
  'Wide stance', 'Narrow stance', 'Medicine ball', 'Barbell', 'Dumbbell', 'Kettlebell', 'Machine', 'Cable', 'Smith',
  'Landmine', 'Band', 'Banded', 'Plate', 'Rope', 'TRX', 'Bodyweight', 'Weighted', 'Assisted', 'Seated', 'Standing', 'Lying',
  'Kneeling', 'Incline', 'Decline', 'Paused', 'Pause', 'Tempo', 'Deficit', 'Alternating', 'Walking', 'Negative',
  'Eccentric', 'Isometric', 'Heavy', 'Light',
];
