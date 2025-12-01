import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Question, Option, OutputType } from '../types';
import ExportControls from './ExportControls';

interface QuizDisplayProps {
  questions: Question[];
  outputType: OutputType;
  onReset: () => void;
  examMode?: boolean;
}

const shuffleArray = (array: any[]) => {
    return [...array].sort(() => Math.random() - 0.5);
};

const QuizDisplay: React.FC<QuizDisplayProps> = ({ questions, outputType, onReset, examMode }) => {
  const [userAnswers, setUserAnswers] = useState<{ [key: number]: any }>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  
  // Initialize timeLeft lazily to prevent race condition where it starts at 0 and immediately submits
  const [timeLeft, setTimeLeft] = useState<number>(() => {
    if (examMode && questions.length > 0) {
        // Allocate 90 seconds per question for the exam
        return questions.length * 90;
    }
    return 0;
  });

  // Countdown timer logic
  useEffect(() => {
    if (!examMode || isSubmitted) return;

    if (timeLeft <= 0) {
        handleSubmit();
        return;
    }

    const timerId = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timerId);
  }, [examMode, isSubmitted, timeLeft]);
  
  const shuffledMatchingOptions = useMemo(() => {
    if (outputType === OutputType.Matching && questions[0]?.matchingAnswers) {
      return shuffleArray(questions[0].matchingAnswers);
    }
    return [];
  }, [questions, outputType]);

  const score = useMemo(() => {
    if (!isSubmitted) return 0;
    return questions.reduce((total, question) => {
        const userAnswer = userAnswers[question.id];
        if (userAnswer === undefined || userAnswer === null) return total;

        switch (outputType) {
            case OutputType.MultipleChoice:
            case OutputType.TrueFalse:
                const correctAnswerText = question.options.find(opt => opt.isCorrect)?.text;
                return userAnswer === correctAnswerText ? total + 1 : total;
            
            case OutputType.FillInTheBlank:
                const blankAnswer = question.options[0]?.text;
                return typeof userAnswer === 'string' && userAnswer.trim().toLowerCase() === blankAnswer.toLowerCase() ? total + 1 : total;

            case OutputType.Matching:
                if (typeof userAnswer !== 'object' || !question.matchingPrompts || !question.matchingAnswers) return total;
                const correctMatches = question.matchingPrompts.reduce((count, prompt, index) => {
                    return userAnswer[prompt] === question.matchingAnswers?.[index] ? count + 1 : count;
                }, 0);
                return total + correctMatches;

            default:
                return total;
        }
    }, 0);
  }, [isSubmitted, userAnswers, questions, outputType]);
  
  const scoreDenominator = useMemo(() => {
     if (outputType === OutputType.Matching) {
        return questions.reduce((sum, q) => sum + (q.matchingPrompts?.length || 0), 0);
     }
     return questions.length;
  }, [questions, outputType]);


  const isGradable = useMemo(() => {
    return [OutputType.MultipleChoice, OutputType.TrueFalse, OutputType.FillInTheBlank, OutputType.Matching].includes(outputType);
  }, [outputType]);

  const generateQuizTxtContent = useCallback(() => {
    let content = `EduQ AI Question Generator - Generated Quiz (${outputType})\n\n`;
    content += '------------------------------------\n\n';
    questions.forEach((q, index) => {
      content += `Q${index + 1}: ${q.questionText}\n`;
      switch (outputType) {
        case OutputType.MultipleChoice:
        case OutputType.TrueFalse:
          q.options.forEach(opt => {
            const marker = opt.isCorrect ? '(*) ' : '    ';
            content += `${marker}${opt.text}\n`;
          });
          break;
        case OutputType.FillInTheBlank:
          content += `   Answer: ${q.options[0]?.text}\n`;
          break;
        case OutputType.Matching:
            q.matchingPrompts?.forEach((prompt, i) => {
                content += `   ${prompt}  ->  ${q.matchingAnswers?.[i]}\n`;
            });
            break;
        case OutputType.ShortAnswer:
        case OutputType.Essay:
            content += `   (Student response)\n`
            break;
      }
      content += '\n------------------------------------\n\n';
    });
    return content;
  }, [questions, outputType]);
  
  const generateQuizPdfDoc = useCallback((doc: any) => {
    doc.setFontSize(18);
    doc.text(`EduQ AI Question Generator - Generated Quiz (${outputType})`, 14, 22);
    
    let y = 40;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 20;

    const checkPageBreak = (neededHeight: number) => {
      if (y > pageHeight - margin - neededHeight) {
        doc.addPage();
        y = 20;
      }
    };

    questions.forEach((q, index) => {
      checkPageBreak(20);
      
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      const questionText = doc.splitTextToSize(`Q${index + 1}: ${q.questionText}`, 180);
      doc.text(questionText, 14, y);
      y += questionText.length * 7;
      
      doc.setFontSize(11);
      doc.setFont(undefined, 'normal');
      
      checkPageBreak(10);

      switch (outputType) {
        case OutputType.MultipleChoice:
        case OutputType.TrueFalse:
          q.options.forEach((opt: Option) => {
            checkPageBreak(12);
            const marker = opt.isCorrect ? '(*) ' : '     ';
            const optionText = doc.splitTextToSize(`${marker}${opt.text}`, 170);
            doc.text(optionText, 20, y);
            y += optionText.length * 6;
          });
          break;
        case OutputType.FillInTheBlank:
          const answerText = doc.splitTextToSize(`Answer: ${q.options[0]?.text}`, 170);
          doc.text(answerText, 20, y);
          y += answerText.length * 6;
          break;
        case OutputType.Matching:
            q.matchingPrompts?.forEach((prompt, i) => {
                checkPageBreak(12);
                const matchText = doc.splitTextToSize(`${prompt}  ->  ${q.matchingAnswers?.[i]}`, 170);
                doc.text(matchText, 20, y);
                y += matchText.length * 6;
            });
            break;
      }
      y += 10;
    });
  }, [questions, outputType]);

  const handleAnswerChange = (questionId: number, answer: any) => {
    setUserAnswers(prev => ({ ...prev, [questionId]: answer }));
  };
  
  const handleMatchingChange = (questionId: number, prompt: string, selectedAnswer: string) => {
    setUserAnswers(prev => ({
        ...prev,
        [questionId]: {
            ...(prev[questionId] || {}),
            [prompt]: selectedAnswer
        }
    }));
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSubmitted(true);
    window.scrollTo(0, 0);
  };
  
  const allQuestionsAnswered = useMemo(() => {
    if (!questions || questions.length === 0) return false;
    if (outputType === OutputType.Matching) {
      const q = questions[0];
      if (!q) return false;
      const answeredPrompts = Object.keys(userAnswers[q.id] || {});
      return q.matchingPrompts?.length === answeredPrompts.length;
    }
    return Object.keys(userAnswers).length === questions.length;
  }, [userAnswers, questions, outputType]);

  const formatTime = (seconds: number) => {
    if (seconds < 0) return "00:00";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const renderQuestionInput = (question: Question) => {
    switch (outputType) {
        case OutputType.MultipleChoice:
        case OutputType.TrueFalse:
            return (
                 <div className="space-y-3">
                    {question.options.map((option) => {
                        const isCorrect = option.isCorrect;
                        const isSelected = userAnswers[question.id] === option.text;
                        let optionClass = 'border-[var(--text-secondary)]/30 hover:border-[var(--neon-cyan)]';
                        if(isSubmitted) {
                            if (isCorrect) optionClass = 'border-[var(--neon-green)] bg-[var(--neon-green)]/10 text-[var(--neon-green)] neon-glow-green';
                            else if (isSelected && !isCorrect) optionClass = 'border-[var(--neon-red)] bg-[var(--neon-red)]/10 text-[var(--neon-red)] neon-glow-red';
                        }
                        return (
                            <label key={option.text} className={`block p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 ${optionClass}`}>
                                <div className="flex items-center">
                                    <input type="radio" name={`question-${question.id}`} value={option.text} checked={isSelected}
                                    onChange={() => handleAnswerChange(question.id, option.text)} disabled={isSubmitted}
                                    className="h-5 w-5 mr-4 text-[var(--neon-cyan)] focus:ring-[var(--neon-cyan)] border-[var(--text-secondary)]/50 bg-transparent disabled:opacity-50 accent-[var(--neon-cyan)]" />
                                    <span className="flex-1 text-[var(--text-primary)]">{option.text}</span>
                                </div>
                                {isSubmitted && option.isCorrect && option.explanation && (
                                    <div className="mt-3 ml-9 p-3 bg-[var(--dark-bg-primary)] rounded-md border border-[var(--neon-cyan)]/20">
                                        <p className="text-sm text-[var(--text-secondary)]">
                                            <span className="font-semibold text-[var(--text-primary)]">Explanation:</span> {option.explanation}
                                        </p>
                                    </div>
                                )}
                            </label>
                        )
                    })}
                </div>
            );
        case OutputType.FillInTheBlank:
        case OutputType.ShortAnswer: {
            const isFillInBlank = outputType === OutputType.FillInTheBlank;
            const correctAnswer = isFillInBlank ? question.options[0]?.text : '';
            const explanation = isFillInBlank ? question.options[0]?.explanation : '';
            const userAnswer = userAnswers[question.id] || '';
            const isCorrect = isFillInBlank && userAnswer.trim().toLowerCase() === correctAnswer.toLowerCase();
            let inputClass = 'border-[var(--text-secondary)]/30 focus:ring-[var(--neon-cyan)] focus:border-[var(--neon-cyan)]';
             if (isSubmitted && isFillInBlank) {
                inputClass = isCorrect ? 'border-[var(--neon-green)] bg-[var(--neon-green)]/10' : 'border-[var(--neon-red)] bg-[var(--neon-red)]/10';
            }
            return (
                <div>
                    <input type="text" value={userAnswer} onChange={(e) => handleAnswerChange(question.id, e.target.value)} disabled={isSubmitted}
                     className={`w-full p-2 border rounded-md transition duration-150 ease-in-out bg-transparent text-[var(--text-primary)] ${inputClass}`} />
                    {isSubmitted && isFillInBlank && (
                        <div className="mt-2">
                            {!isCorrect && (
                                <p className="text-sm text-[var(--neon-green)]">Correct answer: {correctAnswer}</p>
                            )}
                            {explanation && (
                                <div className="mt-3 p-3 bg-[var(--dark-bg-primary)] rounded-md border border-[var(--neon-cyan)]/20">
                                    <p className="text-sm text-[var(--text-secondary)]">
                                        <span className="font-semibold text-[var(--text-primary)]">Explanation:</span> {explanation}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            );
        }
        case OutputType.Essay:
            return <textarea value={userAnswers[question.id] || ''} onChange={(e) => handleAnswerChange(question.id, e.target.value)} disabled={isSubmitted}
            className="w-full h-32 p-2 border border-[var(--text-secondary)]/30 rounded-md focus:ring-[var(--neon-cyan)] focus:border-[var(--neon-cyan)] bg-transparent text-[var(--text-primary)]"/>;
        
        case OutputType.Matching:
            return (
                <div className="space-y-4">
                    {question.matchingPrompts?.map((prompt, index) => {
                        const selectedValue = userAnswers[question.id]?.[prompt] || "";
                        const correctAnswer = question.matchingAnswers?.[index] || "";
                        const explanation = question.matchingExplanations?.[index];
                        let rowClass = 'bg-transparent';
                        if (isSubmitted) {
                           rowClass = selectedValue === correctAnswer ? 'bg-[var(--neon-green)]/10' : 'bg-[var(--neon-red)]/10';
                        }
                        return (
                             <div key={prompt} className={`p-3 rounded-lg transition-colors duration-300 ${rowClass}`}>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                                    <p className="text-[var(--text-primary)] font-medium">{prompt}</p>
                                    <select value={selectedValue} disabled={isSubmitted}
                                        onChange={(e) => handleMatchingChange(question.id, prompt, e.target.value)}
                                        className="w-full p-2 border border-[var(--text-secondary)]/30 rounded-md bg-[var(--dark-bg-secondary)] text-[var(--text-primary)] focus:ring-[var(--neon-cyan)] focus:border-[var(--neon-cyan)] disabled:opacity-70">
                                        <option value="" disabled>Select a match...</option>
                                        {shuffledMatchingOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                    </select>
                                </div>
                                {isSubmitted && (
                                    <div className="mt-3">
                                        {selectedValue !== correctAnswer && (
                                            <p className="text-sm text-[var(--neon-green)] mb-2">Correct match: {correctAnswer}</p>
                                        )}
                                        {explanation && (
                                            <div className="p-3 bg-[var(--dark-bg-primary)] rounded-md border border-[var(--neon-cyan)]/20">
                                               <p className="text-sm text-[var(--text-secondary)]">
                                                    <span className="font-semibold text-[var(--text-primary)]">Explanation:</span> {explanation}
                                               </p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            );
        default:
            return null;
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      {examMode && (
        <div className={`sticky top-4 z-50 mb-6 p-4 rounded-lg backdrop-blur-md border shadow-lg flex justify-between items-center transition-colors duration-500 ${timeLeft < 60 ? 'bg-[var(--neon-red)]/20 border-[var(--neon-red)] neon-glow-red' : 'bg-[var(--dark-bg-secondary)]/80 border-[var(--neon-cyan)] neon-glow-cyan'}`}>
            <div className="flex items-center gap-2">
                <span className="animate-pulse relative flex h-3 w-3">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${timeLeft < 60 ? 'bg-[var(--neon-red)]' : 'bg-[var(--neon-cyan)]'}`}></span>
                <span className={`relative inline-flex rounded-full h-3 w-3 ${timeLeft < 60 ? 'bg-[var(--neon-red)]' : 'bg-[var(--neon-cyan)]'}`}></span>
                </span>
                <span className={`font-bold font-futuristic tracking-widest text-xl ${timeLeft < 60 ? 'text-[var(--neon-red)]' : 'text-[var(--neon-cyan)]'}`}>
                    {isSubmitted ? 'EXAM ENDED' : 'EXAM MODE'}
                </span>
            </div>
            <div className={`text-3xl font-bold font-mono ${timeLeft < 60 ? 'text-[var(--neon-red)]' : 'text-[var(--text-primary)]'}`}>
                {formatTime(timeLeft)}
            </div>
        </div>
      )}

      {isSubmitted && (
        <div className="glassmorphic p-6 rounded-lg mb-8 text-center border-t-4 border-[var(--neon-cyan)]">
          <h2 className="text-2xl font-bold text-[var(--text-primary)] font-futuristic">Quiz Complete!</h2>
          {isGradable ? (
            <>
              <p className="text-6xl font-bold my-4 font-futuristic neon-text-cyan">
                {score} / {scoreDenominator}
              </p>
              <p className="text-lg text-[var(--text-secondary)] mb-6">
                You answered {score} out of {scoreDenominator} items correctly.
              </p>
            </>
          ) : (
             <p className="text-lg text-[var(--text-secondary)] my-6">
                Your responses have been recorded for review.
            </p>
          )}
           <div className="flex flex-col items-center justify-center gap-4">
            <button
              onClick={onReset}
              className="px-8 py-3 bg-[var(--neon-cyan)] text-[var(--dark-bg-primary)] font-bold rounded-lg shadow-[0_0_15px_rgba(0,242,234,0.5)] hover:bg-transparent hover:text-[var(--neon-cyan)] border-2 border-[var(--neon-cyan)] focus:outline-none focus:ring-4 focus:ring-[var(--neon-cyan)]/50 transition-all duration-300"
            >
              Create New Quiz
            </button>
            <div className="w-full border-t border-[var(--neon-cyan)]/30 my-2"></div>
            <p className="text-sm font-semibold text-[var(--text-secondary)]">Export Results</p>
            <ExportControls
              generateTxtContent={generateQuizTxtContent}
              generatePdfDoc={generateQuizPdfDoc}
              filename="quiz-results"
              copyContent={generateQuizTxtContent}
              copyLabel="Copy Results"
            />
          </div>
        </div>
      )}

      {!isSubmitted && !examMode && (
          <div className="glassmorphic p-6 rounded-lg border border-[var(--neon-cyan)]/30 flex flex-col sm:flex-row justify-between items-center gap-4 mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] font-futuristic">
              Export Quiz
            </h2>
            <ExportControls
              generateTxtContent={generateQuizTxtContent}
              generatePdfDoc={generateQuizPdfDoc}
              filename="generated-quiz"
              copyContent={generateQuizTxtContent}
              copyLabel="Copy Quiz"
            />
          </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {questions.map((question, index) => (
          <div key={question.id} className="glassmorphic p-6 rounded-lg border border-[var(--neon-cyan)]/30">
            <p className="text-lg font-semibold mb-4 text-[var(--text-primary)]">
              <span className="text-[var(--neon-cyan)] font-bold mr-2 font-futuristic">Q{index + 1}.</span>
              {question.questionText}
            </p>
            {renderQuestionInput(question)}
          </div>
        ))}

        {!isSubmitted && (
          <div className="flex justify-center pt-4">
            <button
              type="submit"
              disabled={!allQuestionsAnswered}
              className="w-full sm:w-auto px-12 py-4 bg-transparent text-[var(--neon-green)] font-bold text-lg rounded-lg border-2 border-[var(--neon-green)] shadow-[0_0_15px_rgba(57,255,20,0.5)] hover:bg-[var(--neon-green)] hover:text-[var(--dark-bg-primary)] focus:outline-none focus:ring-4 focus:ring-[var(--neon-green)]/50 transition-all duration-300 ease-in-out disabled:border-slate-600 disabled:text-slate-600 disabled:shadow-none disabled:cursor-not-allowed"
            >
              Submit Quiz
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

export default QuizDisplay;