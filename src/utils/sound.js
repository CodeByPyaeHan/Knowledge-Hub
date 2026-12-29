const sounds = {
  move: new Audio("sounds/click.mp3"), //need
  tick: new Audio("sounds/count.mp3"), //need
  levelUp: new Audio("sounds/levelUp.mp3"),
  correct: new Audio("sounds/correct.mp3"),
  wrong: new Audio("sounds/wrong.mp3"),
  go: new Audio("sounds/Go.mp3"), //need
  yay: new Audio("sounds/yay.mp3"),
  mapbgmusic: new Audio("sounds/mapScoutbg.mp3"),
  quizbgmusic: new Audio("sounds/quizbg.mp3"),
  scramblebgmusic: new Audio("sounds/scramblebg.mp3"),
};

Object.values(sounds).forEach((s) => {
  s.preload = "auto";
  s.volume = 0.6;
});

export function playSound(name) {
  const sound = sounds[name];
  if (!sound) return;

  sound.currentTime = 0;
  sound.play().catch(() => {
    // autoplay restriction safe-ignore
  });
}

export function stopSound(name) {
  const sound = sounds[name];
  if (!sound) return;

  sound.pause();
  sound.currentTime = 0; // အစကနေ ပြန်စချင်ရင်
}
