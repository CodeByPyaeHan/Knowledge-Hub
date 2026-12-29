const MemoryCard = ({ card, handleChoice, flipped, disabled, images }) => {
  const handleClick = () => {
    if (!disabled && !flipped) {
      handleChoice(card);
    }
  };

  return (
    <div
      className="relative aspect-[4/3.3] cursor-pointer overflow-visible"
      onClick={handleClick}
    >
      <div
        className={`w-full h-full duration-500 transition-all preserve-3d ${flipped ? "[transform:rotateY(180deg)]" : ""}`}
      >
        {/* Front (မှောက်ထားချိန် - ဖဲချပ်ဒီဇိုင်း) */}
        <div className="absolute inset-0 w-full h-full backface-hidden rounded-xl border-2 border-slate-700 overflow-hidden shadow-2xl group">
          {/* Card Base Layer */}
          <div className="absolute inset-0 bg-slate-900" />

          {/* 1. Playing Card Pattern (Geometric Pattern) */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)`,
              backgroundSize: "12px 12px",
            }}
          />

          {/* 2. Inner Border (ရွှေရောင် အနားသတ်လိုင်းလေး) */}
          <div className="absolute inset-2 border border-yellow-600/30 rounded-lg" />

          {/* 3. Center Logo/Symbol (အလယ်က အမှတ်အသား) */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative">
              {/* အလယ်က စက်ဝိုင်းအလင်းရောင် */}
              <div className="absolute inset-0 bg-cyan-500/20 blur-2xl rounded-full" />

              {/* ဗဟိုသင်္ကေတ (မြန်မာနိုင်ငံပုံ သို့မဟုတ် လိုဂို) */}
              <div className="relative w-12 h-12 md:w-16 md:h-16 rounded-full border-2 border-cyan-500/50 flex items-center justify-center bg-slate-900 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
                <span className="text-xl md:text-3xl filter grayscale opacity-60 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500">
                  🇲🇲
                </span>
              </div>
            </div>
          </div>

          {/* 4. Corner Ornaments (ထောင့်လေးတွေမှာ ပန်းခက်ပုံစံ) */}
          <div className="absolute top-2 left-2 text-[8px] text-yellow-600/40 font-serif">
            ♠
          </div>
          <div className="absolute bottom-2 right-2 text-[8px] text-yellow-600/40 font-serif rotate-180">
            ♠
          </div>
        </div>

        {/* Back (လှန်လိုက်ချိန်) */}
        <div className="absolute inset-0 w-full h-full backface-hidden [transform:rotateY(180deg)] bg-white rounded-xl overflow-hidden border-2 border-cyan-500 flex flex-col">
          {/* ပုံအပိုင်း - h-4/5 (သို့) flex-1 သုံးပြီး နေရာယူခိုင်းပါ */}
          <div className="flex-1 w-full overflow-hidden">
            <img
              src={images[card.image]}
              alt={card.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* စာသားအပိုင်း - အောက်ခြေမှာ စာသားပြရန် */}
          <div className="bg-cyan-500 text-white text-center  font-bold text-sm">
            {card.name}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MemoryCard;
