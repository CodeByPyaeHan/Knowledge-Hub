import React, { useState, useEffect, useRef } from "react";
import AwardCard from "./AwardCard";
import { nominees, awardTitles } from "../data";

const CardCarousel = ({ onSelectAward }) => {
  const [rotationAngle, setRotationAngle] = useState(0); // For 2D rotation concept
  const [selectedCard, setSelectedCard] = useState(null);

  // Simulate rotation
  useEffect(() => {
    const interval = setInterval(() => {
      setRotationAngle((prevAngle) => (prevAngle + 0.5) % 360); // Adjust speed as needed
    }, 50); // Rotate every 50ms
    return () => clearInterval(interval);
  }, []);

  const radius = 250; // Radius of the carousel circle
  const cardCount = nominees.length;
  const angleIncrement = 360 / cardCount;

  // Function to simulate award selection (random for now)
  const handleNextAward = () => {
    // Prevent selecting if one is already open
    if (selectedCard) return;

    const randomIndex = Math.floor(Math.random() * nominees.length);
    const randomNominee = nominees[randomIndex];
    const randomAwardTitle =
      awardTitles[Math.floor(Math.random() * awardTitles.length)];

    setSelectedCard({
      nominee: randomNominee,
      title: randomAwardTitle,
    });
    onSelectAward(randomNominee, randomAwardTitle);
  };

  const handleDismissAward = () => {
    setSelectedCard(null);
    onSelectAward(null, null); // Clear selected award in parent
  };

  return (
    <div className="relative w-full h-[500px] flex items-center justify-center perspective-[1000px]">
      {/* Background for 3D simulation */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-purple-900 opacity-30 rounded-full blur-3xl scale-125 z-0"></div>

      {/* This div will contain the 3D cylinder/carousel. */}
      {/* For actual 3D, replace with <Canvas> and 3D objects */}
      <div
        className="relative w-[500px] h-[500px] flex items-center justify-center"
        style={{ transform: `rotateY(${rotationAngle}deg)` }} // This is for 2D rotation simulation
      >
        {nominees.map((nominee, index) => {
          const angle = angleIncrement * index;
          const x = radius * Math.sin(angle * (Math.PI / 180));
          const z = radius * Math.cos(angle * (Math.PI / 180)); // Use Z for depth

          const isCurrentlySelected =
            selectedCard && selectedCard.nominee.id === nominee.id;

          return (
            <div
              key={nominee.id}
              className="absolute transition-all duration-300 ease-in-out"
              style={{
                transform: `
                  translateX(${x}px) 
                  translateZ(${z - radius}px) // Simulate depth
                  rotateY(${-angle}deg) // Rotate card to face outward
                  ${
                    isCurrentlySelected
                      ? "translateY(-150px) scale(1.5) !z-50"
                      : ""
                  } // Animate selected card up
                `,
                // Add more complex 3D transformations here for cylinder
              }}
            >
              <AwardCard
                nominee={nominee}
                isSelected={isCurrentlySelected}
                awardTitle={isCurrentlySelected ? selectedCard.title : ""}
                onDismiss={handleDismissAward}
              />
            </div>
          );
        })}
      </div>

      {!selectedCard && ( // Only show button if no card is selected
        <button
          onClick={handleNextAward}
          className="absolute bottom-10 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-lg font-bold rounded-full shadow-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-300 flex items-center space-x-2 z-40"
        >
          <span>NEXT AWARDS</span>
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M17 8l4 4m0 0l-4 4m4-4H3"
            ></path>
          </svg>
        </button>
      )}
    </div>
  );
};

export default CardCarousel;
