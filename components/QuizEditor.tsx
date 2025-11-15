import React, { useState } from 'react';
import type { Contest } from '../types';

interface Props {
  onCreate: (c: Contest) => void;
  onClose: () => void;
}

const emptyQuestion = () => ({ question: '', options: ['', '', '', ''], correctAnswer: '' });

const QuizEditor: React.FC<Props> = ({ onCreate, onClose }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [entryFee, setEntryFee] = useState('1');
  const [prizePool, setPrizePool] = useState('1000');
  const [timePerQuestion, setTimePerQuestion] = useState('15');
  const [questions, setQuestions] = useState(() => [emptyQuestion()]);

  const updateOption = (qIdx: number, idx: number, val: string) => {
    setQuestions(prev => prev.map((q, i) => i === qIdx ? { ...q, options: q.options.map((o, j) => j === idx ? val : o) } : q));
  };

  const updateQuestionText = (qIdx:number, val:string) => setQuestions(prev => prev.map((q,i)=> i===qIdx?{...q, question: val}:q));

  const setCorrect = (qIdx:number, val:string) => setQuestions(prev => prev.map((q,i)=> i===qIdx?{...q, correctAnswer: val}:q));

  const addQuestion = () => setQuestions(prev => [...prev, emptyQuestion()]);
  const removeQuestion = (idx:number) => setQuestions(prev => prev.filter((_,i)=>i!==idx));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return alert('Enter a title');
    const sanitized: Contest = {
      id: `c${Date.now()}`,
      title: title.trim(),
      category,
      entryFee: parseFloat(entryFee) || 1,
      prizePool: parseFloat(prizePool) || 0,
      participants: 0,
      maxParticipants: 1000,
      startTime: new Date(Date.now() + 86400000),
      status: 'upcoming' as any,
      questions: questions.map(q => ({ question: q.question || 'Untitled', options: q.options, correctAnswer: q.correctAnswer || q.options[0] })),
      timePerQuestion: parseInt(timePerQuestion) || 15,
    };
    onCreate(sanitized);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <form onSubmit={handleSubmit} className="bg-light-card dark:bg-dark-card rounded-lg shadow-2xl w-full max-w-3xl p-6 overflow-y-auto max-h-[90vh]">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold">Create Contest</h3>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-3 py-1 rounded bg-gray-200">Cancel</button>
            <button type="submit" className="px-3 py-1 rounded bg-brand-primary text-white">Create</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Contest title" className="p-2 rounded border" />
          <input value={category} onChange={e=>setCategory(e.target.value)} placeholder="Category" className="p-2 rounded border" />
          <input value={entryFee} onChange={e=>setEntryFee(e.target.value)} placeholder="Entry fee" className="p-2 rounded border" />
          <input value={prizePool} onChange={e=>setPrizePool(e.target.value)} placeholder="Prize pool" className="p-2 rounded border" />
          <input value={timePerQuestion} onChange={e=>setTimePerQuestion(e.target.value)} placeholder="Time per question (s)" className="p-2 rounded border" />
        </div>

        <div className="space-y-4">
          {questions.map((q, qi) => (
            <div key={qi} className="border rounded p-3 bg-white/5">
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-semibold">Question {qi+1}</h4>
                <div className="flex gap-2">
                  <button type="button" onClick={()=>removeQuestion(qi)} className="text-sm text-red-500">Remove</button>
                </div>
              </div>
              <input value={q.question} onChange={e=>updateQuestionText(qi, e.target.value)} placeholder="Question text" className="w-full p-2 rounded border mb-2" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {q.options.map((opt, oi) => (
                  <div key={oi} className="flex items-center gap-2">
                    <input value={opt} onChange={e=>updateOption(qi, oi, e.target.value)} className="flex-1 p-2 rounded border" placeholder={`Option ${oi+1}`} />
                    <label className="text-sm"><input type="radio" checked={q.correctAnswer===opt} onChange={()=>setCorrect(qi, opt)} /> correct</label>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center mt-4">
          <button type="button" onClick={addQuestion} className="px-3 py-2 rounded bg-gray-200">Add Question</button>
          <div className="text-sm text-gray-500">Questions: {questions.length}</div>
        </div>
      </form>
    </div>
  );
};

export default QuizEditor;
