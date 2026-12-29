import React, { useState, useEffect, useCallback } from "react";
import { ethnicData } from "../../data/ethnicData"; // တိုင်းရင်းသား data ဖိုင်
import MemoryCard from "../../components/MemoryCard";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { playSound, stopSound } from "../../utils/sound";
import { memoryImages } from "../../data/images";

const MemoryGame = ({ onBack }) => {
  const [cards, setCards] = useState([]);
  const [choiceOne, setChoiceOne] = useState(null);
  const [choiceTwo, setChoiceTwo] = useState(null);
  const [disabled, setDisabled] = useState(false);
  const [matchedFact, setMatchedFact] = useState(null);
  const [moves, setMoves] = useState(0);
  const [gameState, setGameState] = useState("menu");

  const startGame = () => {
    playSound("quizbgmusic");
    const shuffledCards = [...ethnicData, ...ethnicData]
      .sort(() => Math.random() - 0.5)
      .map((card) => ({
        ...card,
        id: Math.random(),
        matchId: card.id,
        matched: false,
      }));

    setCards(shuffledCards);
    setChoiceOne(null);
    setChoiceTwo(null);
    setMoves(0);
    setGameState("playing");
  };

  // ကဒ်ရွေးချယ်မှုကိုင်တွယ်ခြင်း
  const handleChoice = (card) => {
    playSound("move");
    choiceOne ? setChoiceTwo(card) : setChoiceOne(card);
  };

  // Matching Logic
  useEffect(() => {
    if (choiceOne && choiceTwo) {
      setDisabled(true);
      if (choiceOne.matchId === choiceTwo.matchId) {
        playSound("correct");
        setCards((prev) =>
          prev.map((card) =>
            card.matchId === choiceOne.matchId
              ? { ...card, matched: true }
              : card,
          ),
        );
        setTimeout(() => setMatchedFact(choiceOne), 600);
        resetTurn();
      } else {
        setTimeout(() => resetTurn(), 1000);
      }
    }
  }, [choiceOne, choiceTwo]);

  // အကြိမ်ရေတိုးခြင်းနှင့် reset လုပ်ခြင်း
  const resetTurn = () => {
    setChoiceOne(null);
    setChoiceTwo(null);
    setMoves((prev) => prev + 1);
    setDisabled(false);
  };

  // ဂိမ်းပြီး/မပြီး စစ်ဆေးခြင်း
  useEffect(() => {
    if (cards.length > 0 && cards.every((card) => card.matched)) {
      playSound("win");
      stopSound("quizbgmusic");
      setTimeout(() => setGameState("finished"), 1000);
    }
  }, [cards]);

  // အမှတ်တွက်ချက်ခြင်း
  const calculateScore = () => {
    const perfectMoves = ethnicData.length;
    return Math.max(0, 1000 - (moves - perfectMoves) * 20);
  };

  return (
    <div className="h-screen w-full bg-slate-950 text-white flex flex-col items-center justify-center overflow-hidden relative font-sans">
      {/* Background Decoration */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-900/20 via-slate-950 to-slate-950 z-0" />

      {/* 1. START MENU */}
      {gameState === "menu" && (
        <div className="z-10 text-center px-6 animate-in fade-in zoom-in duration-700">
          <button
            onClick={onBack}
            className="p-3 top-10 left-10 absolute bg-white/5 top-0 rounded-2xl border border-white/10"
          >
            <ArrowLeft />
          </button>
          <h1 className="text-5xl md:text-8xl font-black mb-6 tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-500">
            ETHNIC
            <br />
            MATCH
          </h1>
          <p className="text-slate-400 text-lg md:text-xl mb-10 max-w-md mx-auto leading-relaxed">
            တိုင်းရင်းသား Couple ပုံလေးများကို လိုက်ဖက်ညီစွာ ယှဉ်တွဲပြီး
            ဗဟုသုတများ လေ့လာပါ။
          </p>
          <button
            onClick={startGame}
            className="group relative px-12 py-5 bg-cyan-500 text-slate-950 rounded-2xl font-black text-2xl transition-all hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(6,182,212,0.4)]"
          >
            ဂိမ်းစတင်မည်
          </button>
        </div>
      )}

      {/* 2. PLAYING SCREEN */}
      {gameState === "playing" && (
        <div className="z-10 w-full h-full flex flex-col p-4 md:p-8">
          {/* Header & Back Button */}
          <div className="flex items-center justify-between mb-6 max-w-4xl mx-auto w-full">
            <button
              onClick={() => {
                (setGameState("menu"), stopSound("quizbgmusic"));
              }}
              className="p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors border border-white/10"
            >
              <ArrowLeft size={24} />
            </button>
            <div className="text-center">
              <span className="text-xs font-bold text-cyan-500 uppercase tracking-widest block">
                Moves
              </span>
              <span className="text-2xl font-black">{moves}</span>
            </div>
            <button
              onClick={startGame}
              className="p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors border border-white/10"
            >
              <RotateCcw size={24} />
            </button>
          </div>

          {/* Cards Grid - Adjusted for full screen view */}
          <div className="flex-1 flex items-center justify-center overflow-hidden">
            <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-4 gap-2 md:gap-4 w-full max-w-2xl max-h-full">
              {cards.map((card) => (
                <MemoryCard
                  key={card.id}
                  card={card}
                  images={memoryImages}
                  handleChoice={handleChoice}
                  flipped={
                    card === choiceOne || card === choiceTwo || card.matched
                  }
                  disabled={disabled}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. FACT MODAL */}
      {matchedFact && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-white/10 p-8 rounded-[2.5rem] max-w-sm w-full text-center shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="w-24 h-24 mx-auto rounded-full border-4 border-cyan-500 mb-6 overflow-hidden">
              <img
                src={memoryImages[matchedFact.image]}
                className="w-full h-full object-cover"
                alt="match"
              />
            </div>
            <h2 className="text-3xl font-black text-white mb-3">
              {matchedFact.name}
            </h2>
            <p className="text-slate-400 leading-relaxed mb-8">
              {matchedFact.fact}
            </p>
            <button
              onClick={() => setMatchedFact(null)}
              className="w-full bg-white text-slate-950 py-4 rounded-2xl font-black hover:bg-cyan-400 transition-colors"
            >
              ဆက်လက်ကစားရန်
            </button>
          </div>
        </div>
      )}

      {/* 4. RESULT SCREEN */}
      {gameState === "finished" && (
        <div className="z-50 fixed inset-0 bg-slate-950 flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-500">
          <div className="mb-8">
            <div className="text-cyan-500 font-bold uppercase tracking-[0.3em] mb-2">
              Final Score
            </div>
            <div className="text-8xl font-black text-white">
              {calculateScore()}
            </div>
          </div>
          <p className="text-slate-400 mb-10 text-lg">
            စုစုပေါင်း {moves} ကြိမ်ဖြင့် အောင်မြင်စွာ ကစားနိုင်ခဲ့သည်။
          </p>
          <div className="flex flex-col gap-4 w-full max-w-xs">
            <button
              onClick={startGame}
              className="py-5 bg-cyan-500 text-slate-950 rounded-2xl font-black text-xl hover:scale-105 transition-transform shadow-lg"
            >
              နောက်တစ်ခေါက် စိန်ခေါ်မည်
            </button>
            <button
              onClick={() => setGameState("menu")}
              className="py-5 bg-white/5 text-white rounded-2xl font-bold hover:bg-white/10 transition-colors"
            >
              ပင်မစာမျက်နှာသို့
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemoryGame;
