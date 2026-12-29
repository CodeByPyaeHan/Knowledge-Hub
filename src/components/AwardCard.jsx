// src/components/AwardCard.jsx
import React from "react";

const AwardCard = ({ nominee, isSelected, awardTitle, onDismiss }) => {
  const cardClasses = `
    relative w-32 h-48 bg-gradient-to-br from-gray-700 to-gray-900 rounded-lg shadow-lg
    flex flex-col items-center justify-center p-2
    border-2 border-purple-500 transform transition-transform duration-500 ease-in-out
    ${isSelected ? "scale-125 z-50" : "hover:scale-105 cursor-pointer"}
  `;

  return (
    <div className={cardClasses}>
      {isSelected && (
        <button
          onClick={onDismiss}
          className="absolute top-2 right-2 text-white bg-red-600 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold"
        >
          X
        </button>
      )}
      <div className="absolute top-2 left-2 text-white text-lg font-bold">
        {nominee.number}
      </div>
      <img
        src={nominee.image}
        alt={nominee.name}
        className="w-24 h-24 rounded-full object-cover border-2 border-purple-400 mt-4"
      />
      <h3 className="text-white text-md font-semibold mt-2 text-center">
        {nominee.name}
      </h3>
      {isSelected && (
        <p className="text-yellow-400 text-lg font-bold mt-2 text-center leading-tight">
          {awardTitle}
        </p>
      )}
    </div>
  );
};

export default AwardCard;
