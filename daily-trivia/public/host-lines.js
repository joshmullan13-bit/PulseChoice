// Everything the game-show host says. Each line has a recorded clip in voice/<id>.mp3, made by
// tools/voice/make_voice.py from this file, so after changing a line run that script again.
window.HOST_LINES = (() => {
  const L = {
    greetNew: 'Welcome to TenFold! Pull up a chair there. Ten questions, one shot. Let\'s go!',
    greetBack: 'Ah, you\'re back! Grand stuff. Ten questions, one shot. Ready?',
    firstDaily: 'Right so, first question. Best of luck!',
    firstSurvival: 'Welcome to the Survival table! Three lives, and it only gets harder. Go on!',
    hot1: 'You\'re flying!',
    hot2: 'Savage! Keep it going!',
    hot3: 'Fair play to you!',
    miss1: 'Ah no! Not that one.',
    miss2: 'Ah, unlucky!',
    miss3: 'Oh, so close!',
    miss4: 'Shake it off, you\'re grand.',
    final: 'Here we go! Four cases. One of them is everything. Go on, pick one!',
    case25: 'Twenty-five percent. Playing it safe.',
    case50: 'Fifty percent on the line!',
    case75: 'Seventy-five percent! Brave stuff.',
    case100: 'It\'s everything! All in on the last question!',
    surv5: 'Five down! The questions get tougher from here.',
    surv15: 'Fifteen! Halfway there. Now for the hard ones.',
    surv25: 'Five more to go. Steady now!',
    shield: 'Thirty! Brilliant! That\'s a streak shield for you.',
    freeDay: 'Thirty! Unreal! You\'ve just won a free day of Unlimited!',
    donePerfect: 'Ten from ten! Absolutely unreal!',
    doneDaily: 'That\'s your lot for today. Same time tomorrow, yeah?',
    doneSurvival: 'That\'s the end of the road. Fair play, though!',
    pubWelcome: 'Good evening, and welcome to Pub Quiz Night! Fifteen questions. Pens at the ready!',
    pubDone: 'That\'s time, folks! Let\'s see how you got on.',
    adventWelcome: 'Ho ho ho! Welcome to the advent calendar. Five Christmas questions behind today\'s door!',
    adventDone: 'Lovely stuff! Come back tomorrow for the next door.',
    duelWelcome: 'It\'s a duel! Same ten questions, best score wins. Go on!',
    duelSent: 'Grand. Now send it to a friend and see if they can beat you!',
    duelWin: 'You won the duel! Bragging rights are all yours!',
    duelLose: 'Ah, beaten this time. Fancy a rematch?',
    beatWin: 'You beat your mate\'s score! Go and tell them!',
    golden: 'Golden question! This one\'s worth triple. No pressure!',
    actMain: 'Right, that\'s the warm-up done. Now for the main event!',
    actFinish: 'Here comes the big finish. Three to go!',
    bigBrain: 'Big brain! Hardly anyone got that one!',
  };
  // "N in a row!" for odd combos from 3 to 29.
  const WORDS = { 3: 'Three', 5: 'Five', 7: 'Seven', 9: 'Nine', 11: 'Eleven', 13: 'Thirteen', 15: 'Fifteen',
    17: 'Seventeen', 19: 'Nineteen', 21: 'Twenty-one', 23: 'Twenty-three', 25: 'Twenty-five', 27: 'Twenty-seven', 29: 'Twenty-nine' };
  for (const n in WORDS) L[`combo${n}`] = `${WORDS[n]} in a row!`;
  // "Final question. <topic>. Pick a case!" for every topic.
  const cats = (window.QDAILY && window.QDAILY.cats) || [];
  cats.forEach((c, i) => { L[`cat${i}`] = `Final question. ${c.replace(/&/g, 'and')}. Pick a case!`; });
  return L;
})();
