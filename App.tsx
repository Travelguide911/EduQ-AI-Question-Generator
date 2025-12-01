import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GoogleGenAI, Type, LiveServerMessage, Modality } from "@google/genai";
import { OutputType, Question, DifficultyLevel } from './types';
import QuizDisplay from './components/QuizDisplay';
import SummaryDisplay from './components/SummaryDisplay';

declare const pdfjsLib: any;

const LOCAL_STORAGE_KEY = 'quizcraft-autosave-content';

const Header: React.FC = () => (
  <header className="w-full text-center py-6 md:py-8">
    <h1 className="text-4xl md:text-5xl font-bold font-futuristic neon-text-cyan tracking-widest uppercase">
      EduQ AI Question Generator
    </h1>
    <p className="mt-4 text-lg text-[var(--text-secondary)]">
      Instantly generate quizzes & summaries from any educational content.
    </p>
  </header>
);

const Footer: React.FC = () => (
    <footer className="w-full text-center py-6">
        <p className="text-sm text-[var(--text-secondary)]/80">
            © 2024 EduQ AI Question Generator. All rights reserved.
        </p>
    </footer>
);

const outputTypeConfig = {
    [OutputType.MultipleChoice]: { label: 'Multiple Choice', description: 'Classic A, B, C, D options.' },
    [OutputType.TrueFalse]: { label: 'True / False', description: 'Simple binary questions.' },
    [OutputType.FillInTheBlank]: { label: 'Fill in the Blank', description: 'Enter the missing word.' },
    [OutputType.ShortAnswer]: { label: 'Short Answer', description: 'A brief written response.' },
    [OutputType.Essay]: { label: 'Essay', description: 'A long-form written response.' },
    [OutputType.Matching]: { label: 'Matching', description: 'Pair items from two lists.' },
    [OutputType.LessonSummary]: { label: 'Lesson Summary', description: 'A concise text overview.' },
};

const buildPromptAndSchema = (outputType: OutputType, difficultyLevel: DifficultyLevel, topicContent: string, numQuestions: number) => {
    let prompt;
    let schema;
    const finalNumberOfQuestions = outputType === OutputType.Matching ? 1 : numQuestions;
    
    const baseQuestionProperties = {
        id: { type: Type.NUMBER, description: "A unique identifier for the question, starting from 1." },
        questionText: { type: Type.STRING, description: "The text of the question." },
    };

    const optionSchema = {
        type: Type.OBJECT,
        properties: {
            text: { type: Type.STRING, description: "The text of the option." },
            isCorrect: { type: Type.BOOLEAN, description: "Whether this option is the correct answer." },
            explanation: { type: Type.STRING, description: "A clear explanation for why this is the correct answer. Provide this only for the correct option." }
        },
        required: ['text', 'isCorrect']
    };

    switch (outputType) {
        case OutputType.MultipleChoice:
            prompt = `Based on the following text, generate ${finalNumberOfQuestions} multiple-choice questions of ${difficultyLevel} difficulty. Each question must have 4 options, with only one correct answer. For the correct answer, provide a brief explanation of why it's correct. Return the result as a JSON array adhering to the provided schema. Text: "${topicContent}"`;
            schema = {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: { ...baseQuestionProperties, options: { type: Type.ARRAY, items: optionSchema } },
                    required: ['id', 'questionText', 'options']
                }
            };
            break;
        case OutputType.TrueFalse:
            prompt = `Based on the following text, generate ${finalNumberOfQuestions} True/False questions of ${difficultyLevel} difficulty. Each question must have two options: 'True' and 'False', with only one being correct. For the correct answer, provide a brief explanation. Return the result as a JSON array adhering to the provided schema. Text: "${topicContent}"`;
            schema = {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: { ...baseQuestionProperties, options: { type: Type.ARRAY, items: optionSchema } },
                    required: ['id', 'questionText', 'options']
                }
            };
            break;
        case OutputType.FillInTheBlank:
            prompt = `Based on the following text, generate ${finalNumberOfQuestions} fill-in-the-blank questions of ${difficultyLevel} difficulty. The question text should use '___' for the blank. Provide the single correct answer and an explanation for it. Return the result as a JSON array adhering to the provided schema. Text: "${topicContent}"`;
            schema = {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        ...baseQuestionProperties,
                        options: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    text: { type: Type.STRING, description: "The word(s) that fill the blank." },
                                    isCorrect: { type: Type.BOOLEAN, description: "This must be true." },
                                    explanation: { type: Type.STRING, description: "An explanation of the correct answer." }
                                },
                                required: ['text', 'isCorrect', 'explanation']
                            }
                        }
                    },
                    required: ['id', 'questionText', 'options']
                }
            };
            break;
        case OutputType.ShortAnswer:
        case OutputType.Essay:
            prompt = `Based on the following text, generate ${finalNumberOfQuestions} ${outputType} questions of ${difficultyLevel} difficulty. These questions should prompt for a written response and do not have predefined answers. Return the result as a JSON array adhering to the provided schema. Text: "${topicContent}"`;
            schema = {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: { ...baseQuestionProperties },
                    required: ['id', 'questionText']
                }
};
            break;
        case OutputType.Matching:
            prompt = `Based on the following text, generate 1 matching question of ${difficultyLevel} difficulty with 4 prompts and 4 corresponding answers. For each prompt-answer pair, provide a brief explanation for why they match. Return the result as a JSON array (with a single element) adhering to the provided schema. Text: "${topicContent}"`;
            schema = {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        ...baseQuestionProperties,
                        matchingPrompts: { type: Type.ARRAY, items: { type: Type.STRING } },
                        matchingAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
                        matchingExplanations: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Array of explanations, one for each matching pair, in the same order as prompts and answers." }
                    },
                    required: ['id', 'questionText', 'matchingPrompts', 'matchingAnswers', 'matchingExplanations']
                }
            };
            break;
        default:
            throw new Error("Invalid output type");
    }
    return { prompt, schema };
}

const App: React.FC = () => {
  const [topicContent, setTopicContent] = useState<string>(() => {
    try {
      const savedContent = localStorage.getItem(LOCAL_STORAGE_KEY);
      return savedContent || '';
    } catch (error) {
      console.error("Failed to read from localStorage", error);
      return '';
    }
  });
  const [outputType, setOutputType] = useState<OutputType>(OutputType.MultipleChoice);
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel>(DifficultyLevel.Easy);
  const [numberOfQuestions, setNumberOfQuestions] = useState<number>(3);
  const [isExamMode, setIsExamMode] = useState<boolean>(false);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const activeSessionRef = useRef<any>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, topicContent);
    } catch (error) {
        console.error("Failed to save to localStorage", error);
    }
  }, [topicContent]);

  const stopRecording = useCallback(() => {
      if (activeSessionRef.current) {
          activeSessionRef.current.close();
          activeSessionRef.current = null;
      }
      if (sourceRef.current) {
          sourceRef.current.disconnect();
          sourceRef.current = null;
      }
      if (processorRef.current) {
          processorRef.current.disconnect();
          processorRef.current = null;
      }
      if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
      }
      if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
      }
      setIsRecording(false);
  }, []);

  // Cleanup recording on unmount
  useEffect(() => {
      return () => {
          stopRecording();
      }
  }, [stopRecording]);

  const handleMicToggle = useCallback(async () => {
      if (isRecording) {
          stopRecording();
          return;
      }

      try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamRef.current = stream;
          
          // Use 16kHz as typically expected by speech models, or let context default and it might be downsampled
          const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
          audioContextRef.current = audioContext;

          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
          
          setIsRecording(true);

          const sessionPromise = ai.live.connect({
              model: 'gemini-2.5-flash-native-audio-preview-09-2025',
              config: {
                  responseModalities: [Modality.AUDIO],
                  inputAudioTranscription: {}, // Enable transcription for user input
                  systemInstruction: "You are a transcriber. Listen to the user input and strictly do not reply.",
              },
              callbacks: {
                  onopen: () => {
                      const source = audioContext.createMediaStreamSource(stream);
                      const processor = audioContext.createScriptProcessor(4096, 1, 1);
                      sourceRef.current = source;
                      processorRef.current = processor;

                      processor.onaudioprocess = (e) => {
                          const inputData = e.inputBuffer.getChannelData(0);
                          const pcmBlob = createBlob(inputData);
                          // sessionPromise is a promise that resolves to the session object
                          sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
                      };

                      source.connect(processor);
                      processor.connect(audioContext.destination);
                  },
                  onmessage: (msg: LiveServerMessage) => {
                      if (msg.serverContent?.inputTranscription) {
                          const text = msg.serverContent.inputTranscription.text;
                          if (text) {
                             setTopicContent(prev => prev + text);
                          }
                      }
                  },
                  onclose: () => {
                      stopRecording();
                  },
                  onerror: (err) => {
                      console.error("Live API Error:", err);
                      stopRecording();
                      // Only alert if it was an unexpected error during recording
                      if (isRecording) alert("Connection to speech service lost.");
                  }
              }
          });
          
          sessionPromise.then(session => {
              activeSessionRef.current = session;
          });

      } catch (error) {
          console.error("Microphone access error:", error);
          alert("Could not access microphone. Please ensure permissions are granted.");
          setIsRecording(false);
      }
  }, [isRecording, stopRecording]);

  const handleGenerate = useCallback(async () => {
    if (!topicContent.trim()) {
        alert("Please provide some content to generate from.");
        return;
    }
    setIsLoading(true);
    setQuestions(null);
    setSummary(null);
    setGenerationProgress(1);

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
        
        setTimeout(() => setGenerationProgress(2), 500);

        if (outputType === OutputType.LessonSummary) {
            const prompt = `Summarize the following text for an educational lesson plan. Keep it concise, clear, and easy to understand. Text: "${topicContent}"`;
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            });
            setSummary(response.text);
        } else {
            const { prompt, schema } = buildPromptAndSchema(outputType, difficultyLevel, topicContent, numberOfQuestions);
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: schema,
                },
            });

            const generatedQuestions = JSON.parse(response.text);
            
            // Ensure essays and short answers have an empty options array
            const sanitizedQuestions = generatedQuestions.map((q: Question) => {
                if (outputType === OutputType.ShortAnswer || outputType === OutputType.Essay) {
                    return { ...q, options: [] };
                }
                return q;
            });

            setQuestions(sanitizedQuestions);
        }
        
        setTimeout(() => setGenerationProgress(3), 500);
        setTimeout(() => setGenerationProgress(4), 1000);

    } catch (error) {
        console.error("Error generating content:", error);
        alert("An error occurred while generating content. Please check the console for details and try again.");
    } finally {
        setTimeout(() => {
            setIsLoading(false);
            setGenerationProgress(0);
        }, 1500);
    }
  }, [outputType, difficultyLevel, topicContent, numberOfQuestions]);

  const handleReset = useCallback(() => {
    setQuestions(null);
    setSummary(null);
    setTopicContent('');
    setOutputType(OutputType.MultipleChoice);
    setDifficultyLevel(DifficultyLevel.Easy);
    setNumberOfQuestions(3);
    setIsExamMode(false);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
        const isModifierPressed = event.ctrlKey || event.metaKey;

        if (isModifierPressed && event.key === 'Enter') {
            event.preventDefault();
            if (!isLoading && topicContent.trim() && !isUploading) {
                handleGenerate();
            }
        }

        if (isModifierPressed && event.key === 'r') {
            event.preventDefault();
            handleReset();
        }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
        window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLoading, isUploading, topicContent, handleGenerate, handleReset]);
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setTopicContent('');

    try {
      const isTextFile = file.type === 'text/plain' || file.type === 'text/markdown' || file.name.endsWith('.md') || file.name.endsWith('.txt');
      const isPdfFile = file.type === 'application/pdf';
      
      if (isPdfFile) {
        if (typeof pdfjsLib === 'undefined') {
          console.error("pdf.js library not loaded.");
          alert("Could not process PDF. The required library did not load.");
          setIsUploading(false);
          return;
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
          const arrayBuffer = e.target?.result;
          if (arrayBuffer instanceof ArrayBuffer) {
            try {
              const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
              const pdf = await loadingTask.promise;
              let fullText = '';
              const numPages = pdf.numPages;
              for (let i = 1; i <= numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                const pageText = textContent.items.map((item: { str: string }) => item.str).join(' ');
                fullText += pageText + '\n\n';
              }
              setTopicContent(fullText.trim());
            } catch (pdfError) {
              console.error("Error parsing PDF:", pdfError);
              alert("Failed to parse PDF file. It might be corrupted, protected, or an unsupported format.");
            } finally {
              setIsUploading(false);
            }
          }
        };
        reader.onerror = () => {
          console.error("Error reading PDF file as ArrayBuffer.");
          alert("Failed to read the PDF file.");
          setIsUploading(false);
        }
        reader.readAsArrayBuffer(file);

      } else if (isTextFile) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const text = e.target?.result;
          if (typeof text === 'string') {
            setTopicContent(text);
          }
          setIsUploading(false);
        };
        reader.onerror = (e) => {
          console.error("Error reading file:", e);
          alert("Failed to read the text file.");
          setIsUploading(false);
        };
        reader.readAsText(file);
      } else {
        alert(`Unsupported file type: '${file.type || 'unknown'}'. Please upload a .txt, .md, or .pdf file.`);
        setIsUploading(false);
      }
    } catch (error) {
      console.error("File handling error:", error);
      alert("An unexpected error occurred while processing the file.");
      setIsUploading(false);
    }
    
    if(event.target) {
        event.target.value = '';
    }
  };


  const renderCreator = () => {
    const questionTypes = [
      OutputType.MultipleChoice,
      OutputType.TrueFalse,
      OutputType.FillInTheBlank,
      OutputType.ShortAnswer,
      OutputType.Essay,
      OutputType.Matching,
    ];

    return (
      <div className="w-full max-w-3xl mx-auto space-y-8">
        <div className="glassmorphic p-6 rounded-lg border border-[var(--neon-cyan)]/30">
          <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
              <label htmlFor="topic-content" className="block text-lg font-semibold text-[var(--text-primary)] font-futuristic tracking-wide">
                PASTE YOUR CONTENT HERE
              </label>
              <div className="flex gap-2">
                <button
                    onClick={handleMicToggle}
                    disabled={isUploading}
                    className={`flex items-center px-4 py-2 bg-transparent rounded-md border transition-colors duration-200 text-sm font-medium disabled:opacity-50 ${
                      isRecording 
                        ? 'border-[var(--neon-red)] text-[var(--neon-red)] bg-[var(--neon-red)]/10 animate-pulse' 
                        : 'border-[var(--neon-cyan)]/50 text-[var(--neon-cyan)]/80 hover:bg-[var(--neon-cyan)]/10 hover:text-[var(--neon-cyan)]'
                    }`}
                    aria-label={isRecording ? "Stop Recording" : "Dictate Content"}
                    title={isRecording ? "Stop Recording" : "Start Dictation"}
                  >
                    {isRecording ? (
                      <>
                        <span className="relative flex h-3 w-3 mr-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--neon-red)] opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-[var(--neon-red)]"></span>
                        </span>
                        <span>Recording...</span>
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                        <span>Dictate</span>
                      </>
                    )}
                </button>
                <button
                    onClick={handleUploadClick}
                    disabled={isUploading || isRecording}
                    className="flex items-center px-4 py-2 bg-transparent text-[var(--neon-cyan)]/80 rounded-md border border-[var(--neon-cyan)]/50 hover:bg-[var(--neon-cyan)]/10 hover:text-[var(--neon-cyan)] transition-colors duration-200 text-sm font-medium disabled:opacity-50 disabled:cursor-wait"
                    aria-label="Upload a content file"
                  >
                    {isUploading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-[var(--neon-cyan)]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        <span>Upload File</span>
                      </>
                    )}
                </button>
              </div>
              <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  className="hidden"
                  accept=".txt,.md,.pdf"
               />
          </div>
          <textarea
            id="topic-content"
            value={topicContent}
            onChange={(e) => setTopicContent(e.target.value)}
            placeholder={isUploading ? "Processing uploaded file, please wait..." : isRecording ? "Listening..." : "Paste your educational content, upload a file, or use the microphone to dictate. For example: 'Photosynthesis is the process used by plants...'"}
            className={`w-full h-48 p-4 border rounded-md focus:ring-2 focus:ring-[var(--neon-cyan)] focus:border-[var(--neon-cyan)] transition duration-150 ease-in-out bg-[var(--dark-bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 ${isRecording ? 'border-[var(--neon-red)] shadow-[0_0_10px_rgba(255,31,90,0.2)]' : 'border-[var(--neon-cyan)]/30'}`}
            aria-label="Content input for quiz or summary generation"
            readOnly={isUploading}
          />
        </div>

        <div className="glassmorphic p-6 rounded-lg border border-[var(--neon-cyan)]/30">
          <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4 font-futuristic tracking-wide">1. SELECT QUESTION TYPE</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {questionTypes.map((type) => {
               const config = outputTypeConfig[type];
               if (!config) return null;
               return (
                <label key={type} className={`flex flex-col justify-center p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 ${outputType === type ? 'border-[var(--neon-cyan)] neon-glow-cyan bg-[var(--neon-cyan)]/10' : 'border-[var(--text-secondary)]/30 hover:border-[var(--neon-cyan)]/70 bg-transparent'}`}>
                  <input
                    type="radio"
                    name="outputType"
                    value={type}
                    checked={outputType === type}
                    onChange={() => setOutputType(type)}
                    className="sr-only"
                    aria-label={config.label}
                  />
                  <div className="text-center w-full">
                    <div className="font-bold text-[var(--text-primary)]">{config.label}</div>
                    <p className="text-sm text-[var(--text-secondary)]">{config.description}</p>
                  </div>
                </label>
              )
            })}
          </div>
          
          <div className="relative my-6">
              <div className="absolute inset-0 flex items-center" aria-hidden="true"><div className="w-full border-t border-[var(--neon-cyan)]/30" /></div>
              <div className="relative flex justify-center"><span className="bg-[var(--dark-bg-secondary)] px-3 text-sm font-medium text-[var(--text-secondary)] font-futuristic">OR</span></div>
          </div>

          <div>
              {(() => {
                  const type = OutputType.LessonSummary;
                  const config = outputTypeConfig[type];
                  return (
                      <label key={type} className={`flex flex-col text-center justify-center p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 ${outputType === type ? 'border-[var(--neon-cyan)] neon-glow-cyan bg-[var(--neon-cyan)]/10' : 'border-[var(--text-secondary)]/30 hover:border-[var(--neon-cyan)]/70 bg-transparent'}`}>
                          <input type="radio" name="outputType" value={type} checked={outputType === type} onChange={() => setOutputType(type)} className="sr-only" aria-label={config.label} />
                          <div className="font-bold text-[var(--text-primary)]">{config.label}</div>
                          <p className="text-sm text-[var(--text-secondary)]">{config.description}</p>
                      </label>
                  )
              })()}
          </div>
        </div>
        
        {outputType !== OutputType.LessonSummary && (
          <div className="glassmorphic p-6 rounded-lg border border-[var(--neon-cyan)]/30 transition-all duration-500 ease-in-out">
              <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4 font-futuristic tracking-wide">2. SELECT DIFFICULTY LEVEL</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {(Object.keys(DifficultyLevel) as Array<keyof typeof DifficultyLevel>).map((level) => (
                       <label key={level} className={`flex p-3 border-2 rounded-lg cursor-pointer transition-all duration-200 items-center justify-center ${difficultyLevel === DifficultyLevel[level] ? 'border-[var(--neon-cyan)] neon-glow-cyan bg-[var(--neon-cyan)]/10' : 'border-[var(--text-secondary)]/30 hover:border-[var(--neon-cyan)]/70 bg-transparent'}`}>
                          <input
                              type="radio"
                              name="difficultyLevel"
                              value={DifficultyLevel[level]}
                              checked={difficultyLevel === DifficultyLevel[level]}
                              onChange={() => setDifficultyLevel(DifficultyLevel[level])}
                              className="sr-only"
                              aria-label={`Difficulty ${level}`}
                          />
                          <span className="font-medium text-[var(--text-primary)]">{DifficultyLevel[level]}</span>
                      </label>
                  ))}
              </div>
          </div>
        )}

        {outputType !== OutputType.LessonSummary && (
          <div className="glassmorphic p-6 rounded-lg border border-[var(--neon-cyan)]/30 transition-all duration-500 ease-in-out">
              <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4 font-futuristic tracking-wide">3. CONFIGURATION</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                      <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">Number of Questions</label>
                      <div className="relative">
                        <select
                          value={numberOfQuestions}
                          onChange={(e) => setNumberOfQuestions(Number(e.target.value))}
                          className="w-full appearance-none px-4 py-3 border-2 border-[var(--text-secondary)]/30 rounded-lg bg-[var(--dark-bg-secondary)] text-[var(--text-primary)] focus:ring-[var(--neon-cyan)] focus:border-[var(--neon-cyan)] transition-all duration-200"
                          aria-label="Select number of questions"
                        >
                          <option value={3}>3 Questions</option>
                          <option value={5}>5 Questions</option>
                          <option value={10}>10 Questions</option>
                          <option value={15}>15 Questions</option>
                          <option value={20}>20 Questions</option>
                          <option value={30}>30 Questions</option>
                          <option value={60}>60 Questions</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-[var(--text-secondary)]">
                          <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                        </div>
                      </div>
                  </div>
                  
                  <div className="flex items-end">
                      <label className={`flex items-center w-full p-3 border-2 rounded-lg cursor-pointer transition-all duration-200 ${isExamMode ? 'border-[var(--neon-red)] bg-[var(--neon-red)]/10 neon-glow-red' : 'border-[var(--text-secondary)]/30 hover:border-[var(--neon-cyan)]/70'}`}>
                          <div className="flex-1">
                              <div className={`font-bold ${isExamMode ? 'text-[var(--neon-red)]' : 'text-[var(--text-primary)]'}`}>Exam Mode</div>
                              <div className="text-xs text-[var(--text-secondary)]">Timer enabled, strict layout.</div>
                          </div>
                          <div className="relative">
                              <input 
                                  type="checkbox" 
                                  checked={isExamMode} 
                                  onChange={(e) => setIsExamMode(e.target.checked)} 
                                  className="sr-only"
                              />
                              <div className={`block w-10 h-6 rounded-full transition-colors duration-300 ${isExamMode ? 'bg-[var(--neon-red)]' : 'bg-[var(--text-secondary)]/50'}`}></div>
                              <div className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform duration-300 ${isExamMode ? 'transform translate-x-4' : ''}`}></div>
                          </div>
                      </label>
                  </div>
              </div>
          </div>
        )}

        <div className="flex justify-center pt-4">
          <button
            onClick={handleGenerate}
            disabled={isLoading || !topicContent.trim() || isUploading}
            className="w-full sm:w-auto px-12 py-4 bg-transparent text-[var(--neon-cyan)] font-bold text-lg rounded-lg border-2 border-[var(--neon-cyan)] shadow-[0_0_15px_rgba(0,242,234,0.5)] hover:bg-[var(--neon-cyan)] hover:text-[var(--dark-bg-primary)] focus:outline-none focus:ring-4 focus:ring-[var(--neon-cyan)]/50 transition-all duration-300 ease-in-out disabled:border-slate-600 disabled:text-slate-600 disabled:shadow-none disabled:cursor-not-allowed transform hover:scale-105"
            title="Generate (Ctrl+Enter or ⌘+Enter)"
          >
            {isLoading ? 'GENERATING...' : 'GENERATE'}
          </button>
        </div>
      </div>
    );
  };

  const generationSteps = [
    'Analyzing',
    'Identifying Concepts',
    'Generating',
    'Finalizing',
  ];

  const renderLoading = () => (
    <div className="flex flex-col items-center justify-center text-center p-8 w-full max-w-2xl">
      <h2 className="text-2xl font-semibold text-[var(--text-primary)] mb-8 font-futuristic tracking-wider">
        Crafting your content...
      </h2>
      
      <div className="w-full px-4 sm:px-0">
        <ol className="flex items-center w-full">
          {generationSteps.map((step, index) => {
            const stepNumber = index + 1;
            const isCompleted = generationProgress > stepNumber;
            const isCurrent = generationProgress === stepNumber;
            const isLast = index === generationSteps.length - 1;
            
            return (
              <li key={step} className={`relative flex w-full items-center ${isLast ? 'justify-end' : ''}`}>
                <div className="flex items-center">
                  <div className={`flex z-10 h-10 w-10 shrink-0 items-center justify-center rounded-full ring-0 sm:ring-8 ring-[var(--dark-bg-primary)] transition-all duration-300
                    ${isCompleted ? 'bg-[var(--neon-cyan)] text-[var(--dark-bg-primary)]' : ''}
                    ${isCurrent ? 'bg-[var(--neon-cyan)]/20 text-[var(--neon-cyan)] animate-pulse' : ''}
                    ${!isCompleted && !isCurrent ? 'bg-[var(--dark-bg-secondary)] text-[var(--text-secondary)]' : ''}
                  `}>
                    {isCompleted ? (
                      <svg className="h-5 w-5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 16 12">
                        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M1 5.917 5.724 10.5 15 1.5"/>
                      </svg>
                    ) : (
                      <span className="font-bold">{stepNumber}</span>
                    )}
                  </div>
                  <div className="ml-4 hidden sm:block">
                      <h3 className={`font-medium ${isCurrent || isCompleted ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>{step}</h3>
                  </div>
                </div>
                {!isLast && <div className={`absolute left-5 top-5 -ml-px mt-0.5 h-0.5 w-full 
                  ${isCompleted ? 'bg-[var(--neon-cyan)]' : 'bg-[var(--dark-bg-secondary)]'}
                `}></div>}
              </li>
            )
          })}
        </ol>
      </div>
      
      <div className="mt-8">
        <svg className="animate-spin h-8 w-8 text-[var(--neon-cyan)] mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p className="text-lg text-[var(--text-secondary)] animate-pulse">
            {generationSteps[generationProgress - 1] || 'Getting started'}...
        </p>
        <p className="text-[var(--text-secondary)]/70 mt-2">EduQ AI is thinking...</p>
      </div>

    </div>
  );

  return (
    <div className="min-h-screen flex flex-col items-center p-4 sm:p-6 md:p-8 font-sans text-[var(--text-primary)]">
      <Header />
      <main className="flex-grow w-full flex flex-col items-center justify-center py-8">
        {isLoading 
          ? renderLoading() 
          : questions 
            ? <QuizDisplay questions={questions} outputType={outputType} onReset={handleReset} examMode={isExamMode} /> 
            : summary
              ? <SummaryDisplay summary={summary} onReset={handleReset} />
              : renderCreator()
        }
      </main>
      <Footer />
    </div>
  );
};

function createBlob(data: Float32Array): any {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export default App;