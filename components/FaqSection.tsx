

import React, { useState } from 'react';
import { FaqCategory } from '../types';
import { ChevronDownIcon } from './icons';

interface FaqSectionProps {
  categories: FaqCategory[];
  onQuestionClick: (question: string) => void;
}

const FaqSection: React.FC<FaqSectionProps> = ({ categories, onQuestionClick }) => {
  const [openCategoryIndex, setOpenCategoryIndex] = useState<number | null>(null);

  const toggleCategory = (index: number) => {
    setOpenCategoryIndex(prevIndex => (prevIndex === index ? null : index));
  };

  if (!categories || categories.length === 0) {
    return null;
  }

  return (
    <div className="w-full max-w-3xl mx-auto my-6 space-y-3 text-left">
      {categories.map((category, catIndex) => {
        const isOpen = openCategoryIndex === catIndex;
        
        return (
          <div key={catIndex} className="bg-gray-800 rounded-lg transition-all duration-300 shadow-md">
            <button
              onClick={() => toggleCategory(catIndex)}
              className="w-full flex justify-between items-center p-4 text-left focus:outline-none focus:ring-2 focus:ring-cyan-600 rounded-lg"
              aria-expanded={isOpen}
              aria-controls={`faq-content-${catIndex}`}
            >
              <h3 className="text-xl font-bold text-cyan-400">{category.title}</h3>
              <div className="flex items-center gap-2 text-sm text-cyan-400 font-semibold">
                  <span>{isOpen ? 'Δείτε λιγότερα' : 'Δείτε περισσότερα'}</span>
                  <ChevronDownIcon className={`w-5 h-5 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
              </div>
            </button>
            {isOpen && (
              <div id={`faq-content-${catIndex}`} className="px-4 pb-4 border-t border-gray-700">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                  {category.questions.map((q, qIndex) => (
                    <button
                      key={`cat-${catIndex}-q-${qIndex}`}
                      onClick={() => onQuestionClick(q)}
                      className="p-3 bg-gray-700 rounded-lg text-left text-sm text-gray-300 hover:bg-gray-600 transition-colors duration-200"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                {category.subcategories?.map((sub, subIndex) => (
                  <div key={`sub-${catIndex}-${subIndex}`} className="mt-6">
                    <h4 className="text-lg font-semibold text-gray-300 mb-3 pl-4 border-l-4 border-cyan-500">{sub.title}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {sub.questions.map((subQ, subQIndex) => (
                        <button
                          key={`sub-${catIndex}-${subIndex}-q-${subQIndex}`}
                          onClick={() => onQuestionClick(subQ)}
                          className="p-3 bg-gray-700 rounded-lg text-left text-sm text-gray-300 hover:bg-gray-600 transition-colors duration-200"
                        >
                          {subQ}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default FaqSection;