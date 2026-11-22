import React, { createContext, useContext, useState } from 'react';

export interface QuizAnswers {
  firstName?: string;
  gender?: string;
  ageRange?: string;
  hairConcern?: string;
  lossPattern?: string;
  dietType?: string;
  waterIntake?: string;
  stressLevel?: string;
  sleepHours?: string;
  exercise?: string;
  animalFoods?: string[];
  allergies?: string[];
  medications?: string;
  cuisinePreference?: string;
  cookingSkill?: string;
  commitment?: string;
}

interface QuizContextType {
  answers: QuizAnswers;
  quizCompleted: boolean;
  quickScanCompleted: boolean;
  saveAnswers: (answers: QuizAnswers) => void;
  setQuizCompleted: (val: boolean) => void;
  setQuickScanCompleted: (val: boolean) => void;
}

const QuizContext = createContext<QuizContextType | null>(null);

export function QuizProvider({ children }: { children: React.ReactNode }) {
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quickScanCompleted, setQuickScanCompleted] = useState(false);

  function saveAnswers(incoming: QuizAnswers) {
    setAnswers(prev => ({ ...prev, ...incoming }));
  }

  return (
    <QuizContext.Provider
      value={{
        answers,
        quizCompleted,
        quickScanCompleted,
        saveAnswers,
        setQuizCompleted,
        setQuickScanCompleted,
      }}
    >
      {children}
    </QuizContext.Provider>
  );
}

export function useQuiz() {
  const ctx = useContext(QuizContext);
  if (!ctx) throw new Error('useQuiz must be used within QuizProvider');
  return ctx;
}
