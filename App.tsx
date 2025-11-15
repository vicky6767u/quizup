import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { Contest, User, UserContest, LeaderboardEntry } from './types';
import { View, ContestStatus, TransactionType, TransactionStatus } from './types';
import { HomeIcon, TrophyIcon, WalletIcon, UserIcon, SunIcon, MoonIcon, BellIcon, CogIcon, ArrowLeftIcon, MedalIcon } from './components/Icons';
import { generateQuizQuestions } from './services/geminiService';
import QuizEditor from './components/QuizEditor';
import AdminPanel from './components/AdminPanel';

// --- MOCK DATA ---
const initialUser: User = {
  id: 'user123',
  name: 'Quiz Master',
  phone: '+91 98765 43210',
  walletBalance: 150,
  badges: ['Rookie', 'Brainiac'],
  transactionHistory: [
    { id: 't1', userId: 'user123', type: TransactionType.Deposit, amount: 200, date: new Date(Date.now() - 86400000 * 2), description: 'Added to wallet', status: TransactionStatus.Completed },
    { id: 't2', userId: 'user123', type: TransactionType.ContestEntry, amount: -1, date: new Date(), description: 'Joined "History Buffs"', status: TransactionStatus.Completed },
    { id: 't3', userId: 'user123', type: TransactionType.Withdrawal, amount: -50, date: new Date(Date.now() - 3600000), description: 'Withdrawal to UPI', status: TransactionStatus.Pending },
  ],
  joinedContests: [
    { contestId: 'c1', score: 0, rank: 0, answers: {}, timeTaken: {} }, 
    { contestId: 'c4', score: 85, rank: 2, answers: { 0: 'Canberra' }, timeTaken: { 0: 5.2 }, totalTime: 5.2 }
  ],
};

const allUsers: User[] = [
    initialUser,
    { id: 'user456', name: 'Jane Doe', phone: '+91 98765 11111', walletBalance: 50, badges: ['Newbie'], transactionHistory: [
        { id: 't4', userId: 'user456', type: TransactionType.Deposit, amount: 100, date: new Date(Date.now() - 86400000), description: 'First deposit', status: TransactionStatus.Completed },
        { id: 't5', userId: 'user456', type: TransactionType.Withdrawal, amount: -20, date: new Date(), description: 'Withdrawal Request', status: TransactionStatus.Pending },
    ], joinedContests: []},
    { id: 'user789', name: 'John Smith', phone: '+91 98765 22222', walletBalance: 1250, badges: ['Veteran', 'Sharp Shooter'], transactionHistory: [
        { id: 't6', userId: 'user789', type: TransactionType.ContestWinnings, amount: 1000, date: new Date(Date.now() - 86400000 * 3), description: 'Won "Geo Geniuses"', status: TransactionStatus.Completed },
        { id: 't7', userId: 'user789', type: TransactionType.Withdrawal, amount: -500, date: new Date(Date.now() - 3600000 * 5), description: 'Withdrawal', status: TransactionStatus.Completed },
    ], joinedContests: [
        { contestId: 'c4', score: 95, rank: 1, answers: { 0: 'Canberra' }, timeTaken: { 0: 3.8 }, totalTime: 3.8 }
    ]}
]

const initialContests: Contest[] = [
  { id: 'c1', title: 'History Buffs', category: 'World History', entryFee: 1, prizePool: 10000, participants: 1200, maxParticipants: 5000, startTime: new Date(Date.now() + 3600000), status: ContestStatus.Upcoming, questions: [], timePerQuestion: 15 },
  { id: 'c2', title: 'Science Whiz', category: 'General Science', entryFee: 1, prizePool: 15000, participants: 4500, maxParticipants: 10000, startTime: new Date(Date.now() - 1800000), status: ContestStatus.Live, questions: [
      { question: "What is the powerhouse of the cell?", options: ["Nucleus", "Ribosome", "Mitochondrion", "Golgi apparatus"], correctAnswer: "Mitochondrion" },
      { question: "What is the speed of light?", options: ["300,000 km/s", "150,000 km/s", "299,792 km/s", "400,000 km/s"], correctAnswer: "299,792 km/s" },
  ], timePerQuestion: 20 },
  { id: 'c3', title: 'Movie Maniacs', category: 'Cinema', entryFee: 1, prizePool: 5000, participants: 800, maxParticipants: 2000, startTime: new Date(Date.now() + 86400000), status: ContestStatus.Upcoming, questions: [], timePerQuestion: 15 },
  { id: 'c4', title: 'Geo Geniuses', category: 'Geography', entryFee: 1, prizePool: 20000, participants: 9800, maxParticipants: 10000, startTime: new Date(Date.now() - 7200000), status: ContestStatus.Completed, questions: [
      { question: "What is the capital of Australia?", options: ["Sydney", "Melbourne", "Canberra", "Perth"], correctAnswer: "Canberra" }
  ], leaderboard: [
      { rank: 1, userId: 'user789', userName: 'John Smith', score: 95, totalTime: 3.8 },
      { rank: 2, userId: 'user123', userName: 'Quiz Master', score: 85, totalTime: 5.2 },
      { rank: 3, userId: 'userxyz', userName: 'Trivia Titan', score: 82, totalTime: 6.1 },
      { rank: 4, userId: 'userabc', userName: 'Captain Quiz', score: 78, totalTime: 8.9 },
  ], timePerQuestion: 10 },
];


// --- HELPER COMPONENTS ---

interface BannerSliderProps {
    banners: string[];
}
const BannerSlider: React.FC<BannerSliderProps> = ({ banners }) => {
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentIndex((prevIndex) => (prevIndex + 1) % banners.length);
        }, 3000);
        return () => clearInterval(timer);
    }, [banners.length]);

    return (
        <div className="relative w-full h-40 md:h-56 overflow-hidden rounded-xl shadow-lg">
            {banners.map((banner, index) => (
                <img
                    key={index}
                    src={banner}
                    alt={`Promotional Banner ${index + 1}`}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${index === currentIndex ? 'opacity-100' : 'opacity-0'}`}
                />
            ))}
        </div>
    );
};


interface ContestCardProps {
    contest: Contest;
    onJoin: (contest: Contest) => void;
    onPlay: (contest: Contest) => void;
    onViewResults: (contest: Contest) => void;
    isJoined: boolean;
}
const ContestCard: React.FC<ContestCardProps> = ({ contest, onJoin, onPlay, onViewResults, isJoined }) => {
    const progress = (contest.participants / contest.maxParticipants) * 100;

    const getAction = () => {
        if (contest.status === ContestStatus.Live) {
            return isJoined ? (
                <button onClick={() => onPlay(contest)} className="w-full bg-brand-secondary text-white font-bold py-2 rounded-lg hover:bg-green-600 transition-colors">Play Now</button>
            ) : (
                <button disabled className="w-full bg-gray-400 text-white font-bold py-2 rounded-lg cursor-not-allowed">Contest Live</button>
            );
        }
        if (contest.status === ContestStatus.Completed) {
            return <button onClick={() => onViewResults(contest)} className="w-full bg-gray-500 text-white font-bold py-2 rounded-lg hover:bg-gray-600 transition-colors">View Results</button>;
        }
        return isJoined ? (
            <button disabled className="w-full bg-gray-400 text-white font-bold py-2 rounded-lg">Joined</button>
        ) : (
            <button onClick={() => onJoin(contest)} className="w-full bg-brand-primary text-white font-bold py-2 rounded-lg hover:bg-indigo-700 transition-colors">Join ₹{contest.entryFee}</button>
        );
    };

    return (
        <div className="bg-light-card dark:bg-dark-card rounded-lg shadow-md p-4 flex flex-col space-y-3">
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{contest.category}</p>
                    <h3 className="font-bold text-lg text-light-text dark:text-dark-text">{contest.title}</h3>
                </div>
                {contest.status === ContestStatus.Live && <span className="text-red-500 font-semibold animate-pulse">● LIVE</span>}
            </div>
            <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-300">Prize Pool</span>
                <span className="font-bold text-brand-secondary">₹{contest.prizePool.toLocaleString()}</span>
            </div>
            <div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div className="bg-brand-secondary h-2 rounded-full" style={{ width: `${progress}%` }}></div>
                </div>
                <div className="flex justify-between text-xs mt-1">
                    <span className="text-gray-500 dark:text-gray-400">{contest.participants.toLocaleString()} spots filled</span>
                    <span className="text-gray-500 dark:text-gray-400">{contest.maxParticipants.toLocaleString()} total</span>
                </div>
            </div>
            {getAction()}
        </div>
    );
};


interface QuizViewProps {
    contest: Contest;
    onQuizComplete: (finalContestState: UserContest) => void;
    userContest: UserContest;
    updateUserContest: (updatedContest: UserContest) => void;
}
const QuizView: React.FC<QuizViewProps> = ({ contest, onQuizComplete, userContest, updateUserContest }) => {
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const timeLimit = contest.timePerQuestion || 15; // Fallback to 15s if not set
    const [timeLeft, setTimeLeft] = useState(timeLimit);
    const [showResult, setShowResult] = useState(false);

    const currentQuestion = contest.questions[currentQuestionIndex];

    useEffect(() => {
        if (showResult) return;
        if (timeLeft > 0) {
            const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
            return () => clearTimeout(timer);
        } else {
            handleNext();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [timeLeft, showResult]);

    const handleOptionSelect = (option: string) => {
        if (showResult) return;
        setSelectedOption(option);
        setShowResult(true);

        const isCorrect = option === currentQuestion.correctAnswer;
        const scoreToAdd = isCorrect ? (10 + timeLeft) : 0; // Score based on speed
        const timeTakenForQuestion = timeLimit - timeLeft;

        const updatedUserContest = {
            ...userContest,
            score: userContest.score + scoreToAdd,
            answers: { ...userContest.answers, [currentQuestionIndex]: option },
            timeTaken: { ...userContest.timeTaken, [currentQuestionIndex]: timeTakenForQuestion }
        };
        updateUserContest(updatedUserContest);
        
        setTimeout(() => handleNext(updatedUserContest), 2000);
    };

    const handleNext = (currentUserContestState?: UserContest) => {
        const finalState = currentUserContestState || userContest;
        if (currentQuestionIndex < contest.questions.length - 1) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
            setSelectedOption(null);
            setTimeLeft(timeLimit);
            setShowResult(false);
        } else {
            const totalTime = Object.values(finalState.timeTaken).reduce((acc, time) => acc + time, 0);
            onQuizComplete({...finalState, totalTime});
        }
    };
    
    const getOptionClass = (option: string) => {
        if (!showResult) {
             return 'bg-gray-200 dark:bg-gray-700 hover:bg-indigo-200 dark:hover:bg-indigo-800';
        }
        if (option === currentQuestion.correctAnswer) {
            return 'bg-green-500 text-white';
        }
        if (option === selectedOption && option !== currentQuestion.correctAnswer) {
            return 'bg-red-500 text-white';
        }
        return 'bg-gray-200 dark:bg-gray-700 opacity-50';
    };

    return (
        <div className="fixed inset-0 bg-light-bg dark:bg-dark-bg p-4 flex flex-col z-50 animate-slide-in">
            <div className="flex-grow flex flex-col justify-center items-center text-center">
                <div className="w-full max-w-md">
                    <div className="flex justify-between items-center mb-4">
                        <p className="text-gray-600 dark:text-gray-400">Question {currentQuestionIndex + 1}/{contest.questions.length}</p>
                        <div className="w-12 h-12 rounded-full border-4 border-brand-primary flex items-center justify-center text-lg font-bold">
                            {timeLeft}
                        </div>
                    </div>
                    <div className="bg-light-card dark:bg-dark-card p-6 rounded-lg shadow-lg">
                        <h2 className="text-xl md:text-2xl font-semibold mb-6 text-light-text dark:text-dark-text">{currentQuestion.question}</h2>
                        <div className="space-y-3">
                            {currentQuestion.options.map((option, index) => (
                                <button
                                    key={index}
                                    onClick={() => handleOptionSelect(option)}
                                    className={`w-full text-left p-4 rounded-lg font-medium transition-all duration-300 ${getOptionClass(option)}`}
                                    disabled={showResult}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};


// --- MAIN APP COMPONENT ---
export default function App() {
    const [view, setView] = useState<View>(View.Home);
    const [isDarkMode, setIsDarkMode] = useState(true);
    const [currentUser, setCurrentUser] = useState<User>(() => {
        try {
            const raw = localStorage.getItem('quizup_currentUser');
            return raw ? JSON.parse(raw) as User : initialUser;
        } catch (e) { return initialUser; }
    });
    const [users, setUsers] = useState<User[]>(() => {
        try {
            const raw = localStorage.getItem('quizup_users');
            return raw ? JSON.parse(raw) as User[] : allUsers;
        } catch (e) { return allUsers; }
    });
    const [contests, setContests] = useState<Contest[]>(() => {
        try {
            const raw = localStorage.getItem('quizup_contests');
            return raw ? JSON.parse(raw) as Contest[] : initialContests;
        } catch (e) { return initialContests; }
    });
    const [selectedContest, setSelectedContest] = useState<Contest | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [showQuizEditor, setShowQuizEditor] = useState(false);
    const [topic, setTopic] = useState('');
    const [showDepositQR, setShowDepositQR] = useState(false);
    const [depositAmount, setDepositAmount] = useState('100');
    const depositMerchantId = 'quizup@upi'; // Replace with your merchant UPI ID
    const [showWithdrawModal, setShowWithdrawModal] = useState(false);
    const [withdrawForm, setWithdrawForm] = useState({ amount: '500', accountName: '', accountNumber: '', ifsc: '', bankName: '', upi: '' });
    const [isAdmin, setIsAdmin] = useState<boolean>(() => {
        try { return localStorage.getItem('quizup_isAdmin') === '1'; } catch { return false; }
    });
    const [auditLogs, setAuditLogs] = useState<any[]>(() => {
        try { const raw = localStorage.getItem('quizup_audit'); return raw ? JSON.parse(raw) : []; } catch { return []; }
    });
    const [notifications, setNotifications] = useState<any[]>(() => {
        try { const raw = localStorage.getItem('quizup_notifications'); return raw ? JSON.parse(raw) : []; } catch { return []; }
    });

    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [isDarkMode]);
    
    const toggleTheme = () => setIsDarkMode(!isDarkMode);

    // persist state to localStorage
    useEffect(() => {
        try { localStorage.setItem('quizup_currentUser', JSON.stringify(currentUser)); } catch {}
    }, [currentUser]);
    useEffect(() => {
        try { localStorage.setItem('quizup_users', JSON.stringify(users)); } catch {}
    }, [users]);
    useEffect(() => {
        try { localStorage.setItem('quizup_contests', JSON.stringify(contests)); } catch {}
    }, [contests]);
    useEffect(() => { try { localStorage.setItem('quizup_isAdmin', isAdmin ? '1' : '0'); } catch {} }, [isAdmin]);
    useEffect(() => { try { localStorage.setItem('quizup_audit', JSON.stringify(auditLogs)); } catch {} }, [auditLogs]);
    useEffect(() => { try { localStorage.setItem('quizup_notifications', JSON.stringify(notifications)); } catch {} }, [notifications]);

    // simple contest scheduler: flip Upcoming -> Live when startTime reached, Live -> Completed when duration elapsed
    useEffect(() => {
        const tick = () => {
            setContests(prev => prev.map(c => {
                const now = Date.now();
                const start = new Date(c.startTime).getTime();
                const duration = (c.questions?.length || 0) * (c.timePerQuestion || 15) * 1000;
                if (c.status === ContestStatus.Upcoming && start <= now) return { ...c, status: ContestStatus.Live };
                if (c.status === ContestStatus.Live && start + duration <= now) return { ...c, status: ContestStatus.Completed };
                return c;
            }));
        };
        tick();
        const id = setInterval(tick, 5000);
        return () => clearInterval(id);
    }, [setContests]);

    const handleJoinContest = useCallback((contest: Contest) => {
        if (currentUser.walletBalance >= contest.entryFee) {
            setCurrentUser(prevUser => ({
                ...prevUser,
                walletBalance: prevUser.walletBalance - contest.entryFee,
                transactionHistory: [
                    ...prevUser.transactionHistory,
                    { id: `t${Date.now()}`, userId: currentUser.id, type: TransactionType.ContestEntry, amount: -contest.entryFee, date: new Date(), description: `Joined "${contest.title}"`, status: TransactionStatus.Completed }
                ],
                joinedContests: [...prevUser.joinedContests, { contestId: contest.id, score: 0, rank: 0, answers: {}, timeTaken: {} }]
            }));
            setContests(prevContests => prevContests.map(c => 
                c.id === contest.id ? { ...c, participants: c.participants + 1 } : c
            ));
        } else {
            alert("Insufficient balance!");
        }
    }, [currentUser.id, currentUser.walletBalance]);

    const handlePlayContest = useCallback((contest: Contest) => {
        setSelectedContest(contest);
        setView(View.Quiz);
    }, []);

    const handleQuizComplete = useCallback((finalContestState: UserContest) => {
        updateUserContest(finalContestState);
        console.log(`Quiz completed with score: ${finalContestState.score} in ${finalContestState.totalTime}s`);
        setView(View.Home);
        setSelectedContest(null);
    }, []);

    const handleViewResults = useCallback((contest: Contest) => {
        setSelectedContest(contest);
        setView(View.Leaderboard);
    }, []);
    
    const updateUserContest = (updatedUserContest: UserContest) => {
      setCurrentUser(prevUser => ({
        ...prevUser,
        joinedContests: prevUser.joinedContests.map(uc => 
          uc.contestId === updatedUserContest.contestId ? updatedUserContest : uc
        )
      }));
    };

    const handleGenerateContest = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!topic.trim()) return;
        setIsGenerating(true);
        const questions = await generateQuizQuestions(topic);
        if (questions) {
            const newContest: Contest = {
                id: `c${Date.now()}`,
                title: `${topic.charAt(0).toUpperCase() + topic.slice(1)} Challenge`,
                category: topic,
                entryFee: 1,
                prizePool: 5000,
                participants: 0,
                maxParticipants: 1000,
                startTime: new Date(Date.now() + 86400000), // tomorrow
                status: ContestStatus.Upcoming,
                questions: questions,
                timePerQuestion: 15,
            };
            setContests(prev => [newContest, ...prev]);
            setTopic('');
        } else {
            // If AI generation failed, open manual editor so user can create contest manually
            setShowQuizEditor(true);
            // Inform the user
            setTimeout(() => alert("AI generation failed. Opening manual editor so you can create the contest."), 100);
        }
        setIsGenerating(false);
    };

    const filteredContests = useMemo(() => {
        if (view === View.MyContests) {
            const joinedContestIds = new Set(currentUser.joinedContests.map(c => c.contestId));
            return contests.filter(c => joinedContestIds.has(c.id));
        }
        return contests;
    }, [view, contests, currentUser.joinedContests]);


    const renderView = () => {
        switch (view) {
            case View.Wallet:
                return <WalletView user={currentUser} onShowDepositQR={() => setShowDepositQR(true)} onShowWithdraw={() => setShowWithdrawModal(true)} />;
            case View.Profile:
                return <ProfileView user={currentUser} />;
            case View.Quiz:
                 const userContest = currentUser.joinedContests.find(uc => uc.contestId === selectedContest?.id);
                 if (selectedContest && userContest) {
                    return <QuizView contest={selectedContest} onQuizComplete={handleQuizComplete} userContest={userContest} updateUserContest={updateUserContest} />;
                 }
                 setView(View.Home); // Fallback if contest not found
                 return null;
            case View.Leaderboard:
                if (selectedContest) {
                    return <LeaderboardView contest={selectedContest} currentUser={currentUser} onBack={() => setView(View.Home)} />;
                }
                setView(View.Home);
                return null;
            case View.Admin:
                return <AdminPanel contests={contests} setContests={setContests} users={users} setUsers={setUsers} auditLogs={auditLogs} setAuditLogs={setAuditLogs} notifications={notifications} setNotifications={setNotifications} />;
            case View.Home:
            case View.MyContests:
            default:
                return <HomeView 
                    contests={filteredContests} 
                    onJoinContest={handleJoinContest} 
                    onPlayContest={handlePlayContest}
                    onViewResults={handleViewResults}
                    isJoined={(contestId) => currentUser.joinedContests.some(c => c.contestId === contestId)}
                    onGenerateContest={handleGenerateContest}
                    topic={topic}
                    setTopic={setTopic}
                    isGenerating={isGenerating}
                    setShowQuizEditor={setShowQuizEditor}
                />;
        }
    };

    return (
        <div className="font-sans text-light-text dark:text-dark-text min-h-screen">
            {view !== View.Admin && view !== View.Quiz && view !== View.Leaderboard && <Header user={currentUser} isDarkMode={isDarkMode} toggleTheme={toggleTheme} setView={setView} notifications={notifications} setNotifications={setNotifications} />}
            {!isAdmin && view === View.Admin && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-dark-card p-6 rounded shadow max-w-sm w-full">
                        <h3 className="text-lg font-bold mb-2">Admin login</h3>
                        <p className="text-sm text-gray-500 mb-4">Enter admin password to continue.</p>
                        <input id="admin-pass" type="password" className="w-full p-2 rounded mb-4" />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setView(View.Home)} className="px-3 py-2 rounded bg-gray-200">Cancel</button>
                            <button onClick={() => {
                                const el = document.getElementById('admin-pass') as HTMLInputElement | null;
                                if (el && el.value === 'Harsita!@#123') { setIsAdmin(true); } else { alert('Wrong password'); }
                            }} className="px-3 py-2 rounded bg-brand-primary text-white">Login</button>
                        </div>
                    </div>
                </div>
            )}
            <main className={(view !== View.Admin && view !== View.Quiz && view !== View.Leaderboard) ? "pb-24 pt-16" : ""}>
                {renderView()}
            </main>
            {view !== View.Admin && view !== View.Quiz && view !== View.Leaderboard && <BottomNav currentView={view} setView={setView} />}
            {showQuizEditor && (
                <QuizEditor onCreate={(c) => setContests(prev => [c, ...prev])} onClose={() => setShowQuizEditor(false)} />
            )}
            {showDepositQR && (
                <DepositQRModal
                    amount={depositAmount}
                    merchant={depositMerchantId}
                    onClose={() => setShowDepositQR(false)}
                    onConfirm={() => {
                        // Create a deposit request (Pending). Admin must approve to credit balance.
                        setCurrentUser(prev => {
                            const newTx = { id: `tx-${Date.now()}`, userId: prev.id, type: TransactionType.Deposit, amount: parseFloat(depositAmount), date: new Date(), description: 'Deposit via UPI', status: TransactionStatus.Pending };
                            // notify admin
                            setNotifications(prevN => [...prevN, { id: `n-${Date.now()}`, message: `Deposit request ₹${newTx.amount} by ${prev.name}`, date: new Date() }]);
                            return { ...prev, transactionHistory: [...prev.transactionHistory, newTx] };
                        });
                        setShowDepositQR(false);
                    }}
                />
            )}
            {showWithdrawModal && (
                <WithdrawModal
                    form={withdrawForm}
                    setForm={(f:any)=>setWithdrawForm(f)}
                    onClose={() => setShowWithdrawModal(false)}
                    onSubmit={() => {
                        const amt = parseFloat(withdrawForm.amount || '0');
                        if (!amt || amt <= 0) { alert('Enter a valid amount'); return; }
                        if (amt > currentUser.walletBalance) { alert('Insufficient balance for this withdrawal'); return; }
                        // Require either UPI or bank details
                        const hasBank = withdrawForm.accountName && withdrawForm.accountNumber && withdrawForm.ifsc;
                        const hasUpi = withdrawForm.upi && withdrawForm.upi.trim().length > 3;
                        if (!hasBank && !hasUpi) { alert('Provide either UPI ID or bank account details (name, account number, IFSC)'); return; }
                        // Create pending withdrawal and deduct balance
                        setCurrentUser(prev => ({
                            ...prev,
                            walletBalance: prev.walletBalance - amt,
                            transactionHistory: [...prev.transactionHistory, { id: `tx-${Date.now()}`, userId: prev.id, type: TransactionType.Withdrawal, amount: -amt, date: new Date(), description: `Withdrawal to ${withdrawForm.upi || withdrawForm.accountNumber}`, status: TransactionStatus.Pending }]
                        }));
                        setNotifications(prevN => [...prevN, { id: `n-${Date.now()}`, message: `Withdrawal request ₹${amt} by ${currentUser.name}`, date: new Date() }]);
                        setShowWithdrawModal(false);
                    }}
                />
            )}
        </div>
    );
}

// --- VIEW COMPONENTS ---

const Header = ({ user, isDarkMode, toggleTheme, setView, notifications, setNotifications }: { user: User; isDarkMode: boolean; toggleTheme: () => void; setView: (v: View) => void; notifications: any[]; setNotifications: (n:any[])=>void }) => {
    const [open, setOpen] = useState(false);
    return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-light-card/80 dark:bg-dark-card/80 backdrop-blur-sm shadow-md p-4 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-brand-primary">QuizUp</h1>
        <div className="flex items-center space-x-4">
            <button onClick={() => setView(View.Admin)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                <CogIcon className="w-6 h-6 text-gray-600 dark:text-gray-300"/>
            </button>
            <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                {isDarkMode ? <SunIcon className="w-6 h-6 text-yellow-400" /> : <MoonIcon className="w-6 h-6 text-gray-700" />}
            </button>
            <div className="relative">
                <button onClick={() => setOpen(!open)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                    <BellIcon className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                </button>
                {open && (
                    <div className="absolute right-0 mt-2 w-80 bg-light-card dark:bg-dark-card rounded shadow-lg p-2">
                        <h4 className="font-semibold mb-2">Notifications</h4>
                        {notifications.length === 0 ? <p className="text-sm text-gray-500">No notifications</p> : (
                            notifications.slice().reverse().map((n, idx) => (
                                <div key={idx} className="p-2 border-b last:border-b-0">
                                    <div className="text-sm">{n.message}</div>
                                    <div className="text-xs text-gray-400">{new Date(n.date).toLocaleString()}</div>
                                </div>
                            ))
                        )}
                        <div className="flex justify-end mt-2">
                            <button onClick={() => setNotifications([])} className="text-sm text-blue-500">Clear</button>
                        </div>
                    </div>
                )}
            </div>
            <div className="flex items-center space-x-2 bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded-full">
                <WalletIcon className="w-5 h-5 text-brand-secondary" />
                <span className="font-semibold text-sm">₹{user.walletBalance.toFixed(2)}</span>
            </div>
        </div>
    </header>
    );
};

const BottomNav = ({ currentView, setView }: { currentView: View; setView: (view: View) => void; }) => {
    const navItems = [
        { view: View.Home, icon: HomeIcon, label: 'Home' },
        { view: View.MyContests, icon: TrophyIcon, label: 'My Contests' },
        { view: View.Wallet, icon: WalletIcon, label: 'Wallet' },
        { view: View.Profile, icon: UserIcon, label: 'Profile' },
    ];

    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-light-card dark:bg-dark-card shadow-[0_-2px_10px_rgba(0,0,0,0.1)] dark:shadow-[0_-2px_10px_rgba(0,0,0,0.2)] p-2 flex justify-around">
            {navItems.map(item => (
                <button 
                    key={item.view} 
                    onClick={() => setView(item.view)}
                    className={`flex flex-col items-center justify-center w-20 h-16 rounded-lg transition-colors ${currentView === item.view ? 'text-brand-primary' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                >
                    <item.icon className="w-7 h-7" />
                    <span className="text-xs font-medium">{item.label}</span>
                </button>
            ))}
        </nav>
    );
};

interface HomeViewProps {
    contests: Contest[];
    onJoinContest: (contest: Contest) => void;
    onPlayContest: (contest: Contest) => void;
    onViewResults: (contest: Contest) => void;
    isJoined: (contestId: string) => boolean;
    onGenerateContest: (e: React.FormEvent) => Promise<void>;
    topic: string;
    setTopic: (topic: string) => void;
    isGenerating: boolean;
    setShowQuizEditor: (v:boolean) => void;
}
const HomeView: React.FC<HomeViewProps> = ({ contests, onJoinContest, onPlayContest, onViewResults, isJoined, onGenerateContest, topic, setTopic, isGenerating, setShowQuizEditor }) => {
    const banners = [
        "https://picsum.photos/800/400?random=1",
        "https://picsum.photos/800/400?random=2",
        "https://picsum.photos/800/400?random=3",
    ];
    
    return (
        <div className="p-4 space-y-6">
            <BannerSlider banners={banners} />
            
            <div className="bg-light-card dark:bg-dark-card p-4 rounded-lg shadow-md">
              <h3 className="font-bold text-lg mb-2">Create Your Own Quiz!</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Enter a topic and let our AI generate a unique quiz contest for you.</p>
              <form onSubmit={onGenerateContest} className="flex flex-col sm:flex-row gap-2">
                <input 
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., 'Ancient Rome' or 'React Hooks'"
                  className="flex-grow p-2 rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-primary"
                  disabled={isGenerating}
                />
                <button type="submit" className="bg-brand-secondary text-white font-bold py-2 px-4 rounded-md hover:bg-green-600 transition-colors disabled:bg-gray-400" disabled={isGenerating}>
                  {isGenerating ? 'Generating...' : 'Generate'}
                </button>
                <button type="button" onClick={() => setShowQuizEditor(true)} className="ml-2 bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-md">Create Manually</button>
              </form>
            </div>
            
            <ContestSection title="All Contests" contests={contests} onJoin={onJoinContest} onPlay={onPlayContest} onViewResults={onViewResults} isJoined={isJoined} />
        </div>
    );
};

const ContestSection = ({ title, contests, onJoin, onPlay, onViewResults, isJoined }: { title: string; contests: Contest[]; onJoin: (c:Contest)=>void; onPlay: (c:Contest)=>void; onViewResults: (c:Contest)=>void; isJoined: (id:string)=>boolean; }) => (
    <div>
        <h2 className="text-xl font-bold mb-4">{title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {contests.map(contest => (
                <ContestCard key={contest.id} contest={contest} onJoin={onJoin} onPlay={onPlay} onViewResults={onViewResults} isJoined={isJoined(contest.id)} />
            ))}
        </div>
    </div>
);

const WalletView = ({ user, onShowDepositQR, onShowWithdraw }: { user: User, onShowDepositQR: () => void, onShowWithdraw: () => void }) => (
    <div className="p-4 space-y-6">
        <div className="bg-light-card dark:bg-dark-card rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-500 dark:text-gray-400">Total Balance</p>
            <h2 className="text-4xl font-bold my-2">₹{user.walletBalance.toFixed(2)}</h2>
            <div className="flex justify-center gap-4 mt-4">
                <button onClick={() => onShowDepositQR()} className="bg-brand-secondary text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600 transition-colors">Add Money</button>
                <button onClick={() => onShowWithdraw()} className="bg-brand-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700 transition-colors">Withdraw</button>
            </div>
        </div>
        <div>
            <h3 className="text-xl font-bold mb-4">Transaction History</h3>
            <div className="space-y-3">
                {user.transactionHistory.slice().reverse().map(tx => (
                    <div key={tx.id} className="bg-light-card dark:bg-dark-card rounded-lg p-4 flex justify-between items-center">
                        <div>
                            <p className="font-semibold">{tx.description}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{tx.date.toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                           <p className={`font-bold text-lg ${tx.amount > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                {tx.amount > 0 ? `+₹${tx.amount}` : `-₹${Math.abs(tx.amount)}`}
                           </p>
                           <StatusBadge status={tx.status} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
);

const WithdrawModal = ({ form, setForm, onClose, onSubmit }: { form: any, setForm: (f: any)=>void, onClose: ()=>void, onSubmit: ()=>void }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-light-card dark:bg-dark-card rounded-lg shadow-2xl w-full max-w-md p-6 relative">
            <button onClick={onClose} className="absolute top-3 right-3 text-gray-500">✕</button>
            <h3 className="text-xl font-bold mb-2">Withdraw Funds</h3>
            <p className="text-sm text-gray-500 mb-4">Enter bank/UPI details to request a withdrawal.</p>
            <div className="space-y-3">
                <input value={form.amount} onChange={(e)=>setForm({...form, amount:e.target.value})} className="w-full p-2 rounded border" placeholder="Amount (₹)" />
                <input value={form.accountName} onChange={(e)=>setForm({...form, accountName:e.target.value})} className="w-full p-2 rounded border" placeholder="Account Holder Name" />
                <input value={form.accountNumber} onChange={(e)=>setForm({...form, accountNumber:e.target.value})} className="w-full p-2 rounded border" placeholder="Account Number" />
                <input value={form.ifsc} onChange={(e)=>setForm({...form, ifsc:e.target.value})} className="w-full p-2 rounded border" placeholder="IFSC" />
                <input value={form.upi} onChange={(e)=>setForm({...form, upi:e.target.value})} className="w-full p-2 rounded border" placeholder="UPI ID (optional)" />
            </div>
            <div className="flex justify-end gap-3 mt-4">
                <button onClick={onClose} className="px-4 py-2 rounded bg-gray-200">Cancel</button>
                <button onClick={onSubmit} className="px-4 py-2 rounded bg-brand-primary text-white">Request Withdraw</button>
            </div>
        </div>
    </div>
);

const DepositQRModal = ({ amount, merchant, onClose, onConfirm }: { amount: string, merchant: string, onClose: () => void, onConfirm: () => void }) => {
    // Simple UPI QR content (upi://pay?pa=...)
    const upiUrl = `upi://pay?pa=${encodeURIComponent(merchant)}&pn=${encodeURIComponent('QuizUp')}&am=${encodeURIComponent(amount)}&cu=INR`;
    // Use Google Chart API for QR image (no dependency)
    const qrSrc = `https://chart.googleapis.com/chart?cht=qr&chs=300x300&chl=${encodeURIComponent(upiUrl)}`;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-light-card dark:bg-dark-card rounded-lg shadow-2xl w-full max-w-sm p-6 relative">
                <button onClick={onClose} className="absolute top-3 right-3 text-gray-500">✕</button>
                <h3 className="text-xl font-bold mb-2">Deposit via UPI QR</h3>
                <p className="text-sm text-gray-500 mb-4">Scan this QR with your UPI app to pay ₹{amount}</p>
                <div className="flex justify-center mb-4">
                    <img src={qrSrc} alt="UPI QR" className="w-56 h-56 object-contain" />
                </div>
                <div className="flex justify-between">
                    <button onClick={onClose} className="px-4 py-2 rounded bg-gray-200">Cancel</button>
                    <button onClick={onConfirm} className="px-4 py-2 rounded bg-brand-primary text-white">I paid</button>
                </div>
            </div>
        </div>
    );
};

const ProfileView = ({ user }: { user: User }) => (
    <div className="p-4 space-y-6">
        <div className="flex flex-col items-center bg-light-card dark:bg-dark-card rounded-xl shadow-lg p-6">
            <div className="w-24 h-24 rounded-full bg-gray-300 dark:bg-gray-600 mb-4 flex items-center justify-center">
                <UserIcon className="w-16 h-16 text-gray-500 dark:text-gray-400" />
            </div>
            <h2 className="text-2xl font-bold">{user.name}</h2>
            <p className="text-gray-500 dark:text-gray-400">{user.phone}</p>
        </div>
        <div className="bg-light-card dark:bg-dark-card rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-bold mb-4">Badges</h3>
            <div className="flex flex-wrap gap-2">
                {user.badges.map(badge => (
                    <span key={badge} className="bg-yellow-200 text-yellow-800 text-sm font-semibold mr-2 px-2.5 py-0.5 rounded-full dark:bg-yellow-900 dark:text-yellow-300">{badge}</span>
                ))}
            </div>
        </div>
        <div className="bg-light-card dark:bg-dark-card rounded-xl shadow-lg p-6 space-y-3">
             <button className="w-full text-left p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md">Edit Profile</button>
             <button className="w-full text-left p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md">Refer & Earn</button>
             <button className="w-full text-left p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md">Settings</button>
             <button className="w-full text-left p-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/50 rounded-md">Logout</button>
        </div>
    </div>
);


const LeaderboardView = ({ contest, currentUser, onBack }: { contest: Contest, currentUser: User, onBack: () => void }) => {
    const rankColors: { [key: number]: string } = {
        1: 'text-yellow-400',
        2: 'text-gray-400',
        3: 'text-yellow-600'
    };

    return (
        <div className="fixed inset-0 bg-light-bg dark:bg-dark-bg z-50 animate-slide-in">
            <header className="bg-light-card/80 dark:bg-dark-card/80 backdrop-blur-sm p-4 flex items-center shadow-md">
                <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                    <ArrowLeftIcon className="w-6 h-6" />
                </button>
                <div className="flex-1 text-center">
                    <h2 className="text-xl font-bold">{contest.title}</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Prize Pool: <span className="font-semibold text-brand-secondary">₹{contest.prizePool.toLocaleString()}</span></p>
                </div>
                <div className="w-10"></div> {/* Spacer */}
            </header>
            <main className="p-4 overflow-y-auto h-[calc(100vh-64px)]">
                <div className="max-w-2xl mx-auto">
                    <div className="flex justify-between font-bold text-sm text-gray-500 dark:text-gray-400 px-4 py-2">
                        <span className="w-1/6 text-left">Rank</span>
                        <span className="w-3/6 text-left">Player</span>
                        <span className="w-1/6 text-right">Time</span>
                        <span className="w-1/6 text-right">Score</span>
                    </div>
                    <ul className="space-y-2">
                        {contest.leaderboard?.map((entry) => (
                            <li key={entry.userId} className={`flex items-center justify-between p-4 rounded-lg shadow ${entry.userId === currentUser.id ? 'bg-brand-primary/10 border border-brand-primary' : 'bg-light-card dark:bg-dark-card'}`}>
                                <div className="w-1/6 flex items-center font-bold text-lg">
                                    {entry.rank <= 3 && <MedalIcon className={`w-6 h-6 mr-2 ${rankColors[entry.rank]}`} />}
                                    {entry.rank}
                                </div>
                                <div className="w-3/6 font-semibold">{entry.userName}</div>
                                <div className="w-1/6 text-right text-sm text-gray-500 dark:text-gray-400">{entry.totalTime?.toFixed(2)}s</div>
                                <div className="w-1/6 text-right font-bold text-lg text-brand-secondary">{entry.score}</div>
                            </li>
                        ))}
                    </ul>
                </div>
            </main>
        </div>
    );
};


// Fix: Corrected StatusBadge to handle only TransactionStatus, as it's its only context in this file.
// This resolves the duplicate key error for the 'COMPLETED' status between ContestStatus and TransactionStatus.
const StatusBadge = ({ status }: { status: TransactionStatus }) => {
    const colors: Record<string, string> = {
        [TransactionStatus.Pending]: 'bg-yellow-200 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
        [TransactionStatus.Completed]: 'bg-green-200 text-green-800 dark:bg-green-900 dark:text-green-300',
        [TransactionStatus.Failed]: 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-300',
    };
    return <span className={`px-2 py-1 text-xs font-semibold rounded-full ${colors[status]}`}>{status}</span>
}