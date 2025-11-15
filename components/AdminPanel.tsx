import React, { useState, useMemo } from 'react';
import type { Contest, User, Question, Transaction, UserContest, LeaderboardEntry } from '../types';
import { ContestStatus, TransactionStatus, TransactionType } from '../types';
import { DashboardIcon, CogIcon, UsersIcon, CloseIcon, PlusIcon, TrashIcon, ArrowLeftIcon, ClipboardListIcon, ChevronDownIcon, ChartBarIcon } from './Icons';

type AdminView = 'dashboard' | 'contests' | 'users' | 'transactions' | 'winners' | 'audit';
// ...existing code...

interface AdminPanelProps {
    contests: Contest[];
    setContests: React.Dispatch<React.SetStateAction<Contest[]>>;
    users: User[];
    setUsers: React.Dispatch<React.SetStateAction<User[]>>;
    auditLogs?: any[];
    setAuditLogs?: React.Dispatch<React.SetStateAction<any[]>>;
    notifications?: any[];
    setNotifications?: React.Dispatch<React.SetStateAction<any[]>>;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ contests, setContests, users, setUsers, auditLogs, setAuditLogs, notifications, setNotifications }) => {
    const [view, setView] = useState<AdminView>('dashboard');
    const [editingContest, setEditingContest] = useState<Contest | null>(null);
    const [isAddTxModalOpen, setAddTxModalOpen] = useState(false);
    const [resultsContest, setResultsContest] = useState<Contest | null>(null);

    const stats = useMemo(() => {
        const totalRevenue = contests.reduce((acc, c) => acc + (c.participants * c.entryFee), 0);
        const totalUsers = users.length;
        const liveContests = contests.filter(c => c.status === ContestStatus.Live).length;
        return { totalRevenue, totalUsers, liveContests };
    }, [contests, users]);

    const handleSaveContest = (updatedContest: Contest) => {
        setContests(prev => {
            const exists = prev.some(c => c.id === updatedContest.id);
            if (exists) {
                return prev.map(c => c.id === updatedContest.id ? updatedContest : c);
            }
            return [updatedContest, ...prev];
        });
        setEditingContest(null);
    };

    const handleDeleteContest = (contestId: string) => {
        if (window.confirm("Are you sure you want to delete this contest?")) {
            setContests(prev => prev.filter(c => c.id !== contestId));
        }
    };
    
    const handleUpdateTransactionStatus = (txId: string, userId: string, newStatus: TransactionStatus) => {
        setUsers(prevUsers => prevUsers.map(user => {
            if (user.id !== userId) return user;

            let newWalletBalance = user.walletBalance;
            const newTransactionHistory = user.transactionHistory.map(tx => {
                if (tx.id !== txId) return tx;

                // If a withdrawal is rejected, refund the money to the user.
                if (tx.type === TransactionType.Withdrawal && tx.status === TransactionStatus.Pending && newStatus === TransactionStatus.Failed) {
                    newWalletBalance += Math.abs(tx.amount);
                }

                // If a deposit is approved (Completed) from Pending, credit the wallet.
                if (tx.type === TransactionType.Deposit && tx.status === TransactionStatus.Pending && newStatus === TransactionStatus.Completed) {
                    newWalletBalance += Math.abs(tx.amount);
                }

                return { ...tx, status: newStatus };
            });

            return { ...user, walletBalance: newWalletBalance, transactionHistory: newTransactionHistory };
        }));
    // audit log
    if (setAuditLogs) setAuditLogs(prev => [...prev, { id: `audit-${Date.now()}`, action: 'update_tx_status', txId, userId, newStatus, by: 'admin', date: new Date() }]);
    };
    
    const handleAddTransaction = (userId: string, type: TransactionType, amount: number, description: string) => {
        setUsers(prevUsers => prevUsers.map(user => {
            if (user.id !== userId) return user;
            
            const newTransaction: Transaction = {
                id: `tx-${Date.now()}`,
                userId: user.id,
                type,
                amount: type === TransactionType.Deposit ? amount : -amount,
                date: new Date(),
                description,
                status: TransactionStatus.Completed
            };

            const newWalletBalance = user.walletBalance + newTransaction.amount;
            
            return {
                ...user,
                walletBalance: newWalletBalance,
                transactionHistory: [...user.transactionHistory, newTransaction]
            };
        }));
        setAddTxModalOpen(false);
    if (setAuditLogs) setAuditLogs(prev => [...prev, { id: `audit-${Date.now()}`, action: 'add_tx', userId, type, amount, description, by: 'admin', date: new Date() }]);
    };


    const createNewContest = () => {
        const newContest: Contest = {
            id: `c${Date.now()}`,
            title: 'New Contest',
            category: 'General',
            entryFee: 1,
            prizePool: 1000,
            participants: 0,
            maxParticipants: 100,
            startTime: new Date(),
            status: ContestStatus.Upcoming,
            questions: [],
            timePerQuestion: 15,
        };
        setEditingContest(newContest);
    };

    return (
        <div className="flex h-screen bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text">
            <aside className="w-64 bg-light-card dark:bg-dark-card shadow-lg flex flex-col">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h1 className="text-2xl font-bold text-brand-primary">Admin Panel</h1>
                </div>
                <nav className="flex-grow p-4 space-y-2">
                    <AdminNavItem icon={DashboardIcon} label="Dashboard" active={view === 'dashboard'} onClick={() => setView('dashboard')} />
                    <AdminNavItem icon={CogIcon} label="Contests" active={view === 'contests'} onClick={() => setView('contests')} />
                    <AdminNavItem icon={UsersIcon} label="Users" active={view === 'users'} onClick={() => setView('users')} />
                    <AdminNavItem icon={ClipboardListIcon} label="Transactions" active={view === 'transactions'} onClick={() => setView('transactions')} />
                    <AdminNavItem icon={ChartBarIcon} label="Winners" active={view === 'winners'} onClick={() => setView('winners')} />
                    <AdminNavItem icon={ChartBarIcon} label="Audit" active={view === 'audit'} onClick={() => setView('audit' as any)} />
                </nav>
            </aside>
            <main className="flex-1 p-6 overflow-y-auto">
                {view === 'dashboard' && <DashboardView stats={stats} />}
                {view === 'contests' && <ContestsView contests={contests} onEdit={setEditingContest} onDelete={handleDeleteContest} onCreate={createNewContest} onViewResults={setResultsContest} />}
                {view === 'users' && <UsersView users={users} />}
                {view === 'transactions' && (
                    <TransactionsView 
                        users={users} 
                        onUpdateStatus={handleUpdateTransactionStatus} 
                        onAddTransaction={() => setAddTxModalOpen(true)}
                    />
                )}
                {view === 'winners' && <WinnersView contests={contests} users={users} />}
                {view === 'audit' && <AuditView auditLogs={auditLogs} />}
            </main>
            {editingContest && (
                <ContestEditorModal
                    contest={editingContest}
                    onSave={handleSaveContest}
                    onClose={() => setEditingContest(null)}
                />
            )}
            {isAddTxModalOpen && (
                <AddTransactionModal 
                    users={users}
                    onAdd={handleAddTransaction}
                    onClose={() => setAddTxModalOpen(false)}
                />
            )}
            {resultsContest && (
                <ContestResultsModal 
                    contest={resultsContest}
                    users={users}
                    onClose={() => setResultsContest(null)}
                />
            )}
        </div>
    );
};

// --- Sub-components for Admin Panel ---

const AdminNavItem = ({ icon: Icon, label, active, onClick }: { icon: React.FC<any>, label: string, active: boolean, onClick: () => void }) => (
    <button onClick={onClick} className={`flex items-center w-full px-4 py-3 rounded-lg transition-colors ${active ? 'bg-brand-primary text-white' : 'hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
        <Icon className="w-6 h-6 mr-3" />
        <span className="font-semibold">{label}</span>
    </button>
);

const DashboardView = ({ stats }: { stats: { totalRevenue: number, totalUsers: number, liveContests: number } }) => (
    <div>
        <h2 className="text-3xl font-bold mb-6">Dashboard</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard title="Total Revenue" value={`₹${stats.totalRevenue.toLocaleString()}`} />
            <StatCard title="Total Users" value={stats.totalUsers.toLocaleString()} />
            <StatCard title="Live Contests" value={stats.liveContests.toLocaleString()} />
        </div>
    </div>
);

const StatCard = ({ title, value }: { title: string, value: string }) => (
    <div className="bg-light-card dark:bg-dark-card p-6 rounded-xl shadow-md">
        <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
        <p className="text-3xl font-bold mt-2">{value}</p>
    </div>
);

const ContestsView = ({ contests, onEdit, onDelete, onCreate, onViewResults }: { contests: Contest[], onEdit: (c: Contest) => void, onDelete: (id: string) => void, onCreate: () => void, onViewResults: (c: Contest) => void }) => (
    <div>
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-bold">Manage Contests</h2>
            <button onClick={onCreate} className="bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg flex items-center hover:bg-green-600 transition-colors">
                <PlusIcon className="w-5 h-5 mr-2" />
                Create Contest
            </button>
        </div>
        <div className="bg-light-card dark:bg-dark-card rounded-lg shadow-md overflow-hidden">
            <table className="w-full text-left">
                <thead className="bg-gray-100 dark:bg-gray-800">
                    <tr>
                        <th className="p-4">Title</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Participants</th>
                        <th className="p-4">Prize Pool</th>
                        <th className="p-4">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {contests.map(c => (
                        <tr key={c.id} className="border-b border-gray-200 dark:border-gray-700">
                            <td className="p-4 font-medium">{c.title}</td>
                            <td className="p-4"><StatusBadge status={c.status} context="contest" /></td>
                            <td className="p-4">{c.participants} / {c.maxParticipants}</td>
                            <td className="p-4">₹{c.prizePool.toLocaleString()}</td>
                            <td className="p-4 space-x-2">
                                <button onClick={() => onEdit(c)} className="text-brand-primary hover:underline">Edit</button>
                                <button onClick={() => onDelete(c.id)} className="text-red-500 hover:underline">Delete</button>
                                {c.status === ContestStatus.Completed && (
                                    <button onClick={() => onViewResults(c)} className="text-green-600 hover:underline">Results</button>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
);

const TransactionsView = ({ users, onUpdateStatus, onAddTransaction }: { users: User[], onUpdateStatus: (txId: string, userId: string, status: TransactionStatus) => void, onAddTransaction: () => void }) => {
    const [filter, setFilter] = useState<TransactionStatus | 'ALL'>('ALL');
    
    const allTransactions = useMemo(() => {
        return users
            .flatMap(user => user.transactionHistory.map(tx => ({ ...tx, userName: user.name })))
            .sort((a, b) => b.date.getTime() - a.date.getTime());
    }, [users]);
    
    const filteredTransactions = useMemo(() => {
        if (filter === 'ALL') return allTransactions;
        return allTransactions.filter(tx => tx.status === filter);
    }, [allTransactions, filter]);

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold">Transactions</h2>
                <div className="flex items-center gap-4">
                     <select value={filter} onChange={(e) => setFilter(e.target.value as any)} className="p-2 rounded-md bg-light-card dark:bg-dark-card border border-gray-300 dark:border-gray-600">
                        <option value="ALL">All Statuses</option>
                        <option value={TransactionStatus.Pending}>Pending</option>
                        <option value={TransactionStatus.Completed}>Completed</option>
                        <option value={TransactionStatus.Failed}>Failed</option>
                    </select>
                    <button onClick={onAddTransaction} className="bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg flex items-center hover:bg-green-600 transition-colors">
                        <PlusIcon className="w-5 h-5 mr-2" />
                        Add Transaction
                    </button>
                </div>
            </div>
            <div className="bg-light-card dark:bg-dark-card rounded-lg shadow-md overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-100 dark:bg-gray-800">
                        <tr>
                            <th className="p-4">User</th>
                            <th className="p-4">Type</th>
                            <th className="p-4">Amount</th>
                            <th className="p-4">Date</th>
                            <th className="p-4">Status</th>
                            <th className="p-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredTransactions.map(tx => (
                            <tr key={tx.id} className="border-b border-gray-200 dark:border-gray-700">
                                <td className="p-4 font-medium">{tx.userName}</td>
                                <td className="p-4">{tx.type}</td>
                                <td className={`p-4 font-semibold ${tx.amount > 0 ? 'text-green-500' : 'text-red-500'}`}>₹{tx.amount.toFixed(2)}</td>
                                <td className="p-4 text-sm text-gray-600 dark:text-gray-400">{tx.date.toLocaleString()}</td>
                                <td className="p-4"><StatusBadge status={tx.status} context="transaction" /></td>
                                <td className="p-4">
                                    {tx.type === TransactionType.Withdrawal && tx.status === TransactionStatus.Pending && (
                                        <div className="flex gap-2">
                                            <button onClick={() => onUpdateStatus(tx.id, tx.userId, TransactionStatus.Completed)} className="text-xs bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600">Approve</button>
                                            <button onClick={() => onUpdateStatus(tx.id, tx.userId, TransactionStatus.Failed)} className="text-xs bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600">Reject</button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const WinnersView = ({ contests, users }: { contests: Contest[], users: User[] }) => {
    const [tab, setTab] = useState<'contests' | 'players'>('contests');
    const [selectedContestId, setSelectedContestId] = useState<string | null>(null);
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

    const completedContests = useMemo(() => 
        contests.filter(c => c.status === ContestStatus.Completed && c.leaderboard && c.leaderboard.length > 0)
    , [contests]);

    const selectedContest = useMemo(() => 
        completedContests.find(c => c.id === selectedContestId)
    , [completedContests, selectedContestId]);

    const playerWinHistory = useMemo(() => {
        if (!selectedUserId) return [];
        const wins = [];
        for (const contest of completedContests) {
            const playerEntry = contest.leaderboard?.find(entry => entry.userId === selectedUserId && entry.rank <= 3);
            if (playerEntry) {
                wins.push({
                    contestTitle: contest.title,
                    ...playerEntry,
                    date: contest.startTime,
                });
            }
        }
        return wins.sort((a, b) => b.date.getTime() - a.date.getTime());
    }, [completedContests, selectedUserId]);

    return (
        <div>
            <h2 className="text-3xl font-bold mb-6">Winners &amp; Analytics</h2>
            <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6">
                <TabButton label="Contest Winners" isActive={tab === 'contests'} onClick={() => setTab('contests')} />
                <TabButton label="Player History" isActive={tab === 'players'} onClick={() => setTab('players')} />
            </div>

            {tab === 'contests' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-1 bg-light-card dark:bg-dark-card p-4 rounded-lg shadow-md">
                        <h3 className="font-bold text-lg mb-2">Select a Contest</h3>
                        <ul className="space-y-2 max-h-96 overflow-y-auto">
                            {completedContests.map(c => (
                                <li key={c.id}>
                                    <button 
                                        onClick={() => setSelectedContestId(c.id)}
                                        className={`w-full text-left p-2 rounded ${selectedContestId === c.id ? 'bg-brand-primary text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                                    >
                                        {c.title}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="md:col-span-2 bg-light-card dark:bg-dark-card p-4 rounded-lg shadow-md">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="font-bold text-lg">{selectedContest ? `Top 10 Winners: ${selectedContest.title}` : 'Select a contest to see winners'}</h3>
                            {selectedContest && (
                                <button onClick={() => {
                                    const rows = selectedContest.leaderboard?.map(r => `${r.rank},${r.userName},${r.score},${r.totalTime}\n`).join('') || '';
                                    const csv = `Rank,Player,Score,Time\n${rows}`;
                                    const blob = new Blob([csv], { type: 'text/csv' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a'); a.href = url; a.download = `${selectedContest.title.replace(/\s+/g,'_')}_winners.csv`; a.click(); URL.revokeObjectURL(url);
                                }} className="px-3 py-1 rounded bg-blue-500 text-white">Export CSV</button>
                            )}
                        </div>
                        {selectedContest ? (
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b dark:border-gray-700">
                                        <th className="p-2">Rank</th>
                                        <th className="p-2">Player</th>
                                        <th className="p-2 text-right">Score</th>
                                        <th className="p-2 text-right">Time</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedContest.leaderboard?.slice(0, 10).map(entry => (
                                        <tr key={entry.userId} className="border-b dark:border-gray-700 last:border-b-0">
                                            <td className="p-2 font-bold">{entry.rank}</td>
                                            <td className="p-2">{entry.userName}</td>
                                            <td className="p-2 text-right font-semibold text-brand-secondary">{entry.score}</td>
                                            <td className="p-2 text-right text-sm text-gray-500">{entry.totalTime?.toFixed(2)}s</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="text-gray-500">No contest selected.</p>
                        )}
                    </div>
                </div>
            )}
            
            {tab === 'players' && (
                 <div className="bg-light-card dark:bg-dark-card p-4 rounded-lg shadow-md">
                    <div className="mb-4">
                        <label htmlFor="player-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Player</label>
                        <select 
                            id="player-select"
                            value={selectedUserId || ''}
                            onChange={(e) => setSelectedUserId(e.target.value)}
                            className="w-full max-w-xs p-2 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600"
                        >
                            <option value="">-- Select a Player --</option>
                            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                    </div>
                    {selectedUserId ? (
                        <div>
                            <h3 className="font-bold text-lg mb-2">Winning History (Top 3 Finishes)</h3>
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b dark:border-gray-700">
                                        <th className="p-2">Contest</th>
                                        <th className="p-2">Date</th>
                                        <th className="p-2 text-center">Rank</th>
                                        <th className="p-2 text-right">Score</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {playerWinHistory.length > 0 ? playerWinHistory.map(win => (
                                        <tr key={`${win.contestTitle}-${win.date}`} className="border-b dark:border-gray-700 last:border-b-0">
                                            <td className="p-2 font-semibold">{win.contestTitle}</td>
                                            <td className="p-2 text-sm text-gray-500">{win.date.toLocaleDateString()}</td>
                                            <td className="p-2 text-center font-bold text-lg">{win.rank}</td>
                                            <td className="p-2 text-right font-semibold text-brand-secondary">{win.score}</td>
                                        </tr>
                                    )) : (
                                      <tr><td colSpan={4} className="p-4 text-center text-gray-500">No winning history found for this player.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="text-gray-500">Select a player to view their winning history.</p>
                    )}
                 </div>
            )}

        </div>
    );
};

const AuditView = ({ auditLogs }: { auditLogs?: any[] }) => (
    <div>
        <h2 className="text-3xl font-bold mb-6">Audit Log</h2>
        <div className="bg-light-card dark:bg-dark-card rounded-lg shadow-md p-4">
            <table className="w-full text-left">
                <thead className="bg-gray-100 dark:bg-gray-800">
                    <tr>
                        <th className="p-2">Time</th>
                        <th className="p-2">Action</th>
                        <th className="p-2">Details</th>
                    </tr>
                </thead>
                <tbody>
                    {(!auditLogs || auditLogs.length === 0) ? (
                        <tr><td colSpan={3} className="p-4 text-center text-gray-500">No audit logs yet.</td></tr>
                    ) : auditLogs.slice().reverse().map(a => (
                        <tr key={a.id} className="border-t dark:border-gray-700">
                            <td className="p-2 text-sm text-gray-500">{new Date(a.date).toLocaleString()}</td>
                            <td className="p-2 font-medium">{a.action}</td>
                            <td className="p-2 text-sm">{JSON.stringify(a)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
);

const TabButton = ({ label, isActive, onClick }: { label: string, isActive: boolean, onClick: () => void }) => (
    <button 
        onClick={onClick}
        className={`px-4 py-2 font-semibold transition-colors ${isActive ? 'border-b-2 border-brand-primary text-brand-primary' : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}
    >
        {label}
    </button>
);


const StatusBadge = ({ status, context }: { status: ContestStatus | TransactionStatus, context: 'contest' | 'transaction' }) => {
    const contestColors: Record<string, string> = {
        [ContestStatus.Upcoming]: 'bg-blue-200 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
        [ContestStatus.Live]: 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-300',
        [ContestStatus.Completed]: 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    };
    const transactionColors: Record<string, string> = {
        [TransactionStatus.Pending]: 'bg-yellow-200 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
        [TransactionStatus.Completed]: 'bg-green-200 text-green-800 dark:bg-green-900 dark:text-green-300',
        [TransactionStatus.Failed]: 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-300',
    };

    const colorClass = context === 'contest' 
        ? contestColors[status as ContestStatus] 
        : transactionColors[status as TransactionStatus];
        
    return <span className={`px-2 py-1 text-xs font-semibold rounded-full ${colorClass}`}>{status}</span>
}

const UsersView = ({ users }: { users: User[] }) => (
    <div>
        <h2 className="text-3xl font-bold mb-6">Manage Users</h2>
        <div className="bg-light-card dark:bg-dark-card rounded-lg shadow-md overflow-hidden">
             <table className="w-full text-left">
                <thead className="bg-gray-100 dark:bg-gray-800">
                    <tr>
                        <th className="p-4">Name</th>
                        <th className="p-4">Phone</th>
                        <th className="p-4">Wallet Balance</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map(u => (
                        <tr key={u.id} className="border-b border-gray-200 dark:border-gray-700">
                            <td className="p-4 font-medium">{u.name}</td>
                            <td className="p-4">{u.phone}</td>
                            <td className="p-4 font-semibold">₹{u.walletBalance.toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
);


const ContestEditorModal = ({ contest, onSave, onClose }: { contest: Contest, onSave: (c: Contest) => void, onClose: () => void }) => {
    const [editedContest, setEditedContest] = useState<Contest>(contest);
    const [view, setView] = useState<'details' | 'questions'>('details');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        
        let processedValue: string | number = value;
        // Fix: Moved the `timePerQuestion` check inside the `type === 'number'` block to ensure `processedValue` is a number before comparison.
        if (type === 'number') {
            processedValue = parseFloat(value) || 0;
            if (name === 'timePerQuestion' && processedValue < 5) {
                 processedValue = 5;
            }
        }

        setEditedContest(prev => ({
            ...prev,
            [name]: processedValue
        }));
    };
    
    const handleQuestionChange = (qIndex: number, field: keyof Question, value: string) => {
        const newQuestions = [...editedContest.questions];
        (newQuestions[qIndex] as any)[field] = value;
        setEditedContest(prev => ({ ...prev, questions: newQuestions }));
    };

    const handleOptionChange = (qIndex: number, oIndex: number, value: string) => {
        const newQuestions = [...editedContest.questions];
        newQuestions[qIndex].options[oIndex] = value;
        setEditedContest(prev => ({ ...prev, questions: newQuestions }));
    };

    const addQuestion = () => {
        const newQuestion: Question = { question: '', options: ['', '', '', ''], correctAnswer: '' };
        setEditedContest(prev => ({...prev, questions: [...prev.questions, newQuestion]}));
    };
    
    const removeQuestion = (qIndex: number) => {
        setEditedContest(prev => ({...prev, questions: prev.questions.filter((_, i) => i !== qIndex)}));
    };

    const renderDetails = () => (
         <div className="space-y-4">
            <h3 className="text-xl font-bold">Contest Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InputField label="Title" name="title" value={editedContest.title} onChange={handleChange} />
                <InputField label="Category" name="category" value={editedContest.category} onChange={handleChange} />
                <InputField label="Entry Fee (₹)" name="entryFee" type="number" value={editedContest.entryFee} onChange={handleChange} />
                <InputField label="Prize Pool (₹)" name="prizePool" type="number" value={editedContest.prizePool} onChange={handleChange} />
                <InputField label="Max Participants" name="maxParticipants" type="number" value={editedContest.maxParticipants} onChange={handleChange} />
                <InputField label="Time Per Question (s)" name="timePerQuestion" type="number" value={editedContest.timePerQuestion || 15} onChange={handleChange} min="5" />
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                    <select name="status" value={editedContest.status} onChange={handleChange} className="w-full p-2 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600">
                        {Object.values(ContestStatus).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
            </div>
        </div>
    );
    
    const renderQuestions = () => (
        <div>
            <div className="flex items-center justify-between mb-4">
                <button onClick={() => setView('details')} className="flex items-center text-brand-primary hover:underline">
                    <ArrowLeftIcon className="w-5 h-5 mr-2" /> Back to Details
                </button>
                <button onClick={addQuestion} className="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg flex items-center hover:bg-blue-600">
                    <PlusIcon className="w-5 h-5 mr-2" /> Add Question
                </button>
            </div>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                {editedContest.questions.map((q, qIndex) => (
                    <div key={qIndex} className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg">
                        <div className="flex justify-between items-center mb-2">
                            <h4 className="font-semibold">Question {qIndex + 1}</h4>
                            <button onClick={() => removeQuestion(qIndex)}><TrashIcon className="w-5 h-5 text-red-500 hover:text-red-700" /></button>
                        </div>
                        <textarea value={q.question} onChange={(e) => handleQuestionChange(qIndex, 'question', e.target.value)} placeholder="Question text" className="w-full p-2 rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 mb-2" />
                        {q.options.map((opt, oIndex) => (
                             <input key={oIndex} type="text" value={opt} onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)} placeholder={`Option ${oIndex+1}`} className="w-full p-2 rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 mb-2" />
                        ))}
                        <input type="text" value={q.correctAnswer} onChange={(e) => handleQuestionChange(qIndex, 'correctAnswer', e.target.value)} placeholder="Correct Answer (must match an option)" className="w-full p-2 rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600" />
                    </div>
                ))}
                {editedContest.questions.length === 0 && <p className="text-center text-gray-500 py-4">No questions yet. Add one!</p>}
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-light-card dark:bg-dark-card rounded-lg shadow-2xl w-full max-w-3xl p-6 relative animate-slide-in">
                <button onClick={onClose} className="absolute top-4 right-4"><CloseIcon className="w-6 h-6" /></button>
                {view === 'details' ? renderDetails() : renderQuestions()}
                <div className="mt-6 flex justify-between items-center">
                    <button onClick={() => setView('questions')} className="font-bold py-2 px-4 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600">Manage Questions ({editedContest.questions.length})</button>
                    <button onClick={() => onSave(editedContest)} className="bg-brand-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700">Save</button>
                </div>
            </div>
        </div>
    );
};

const AddTransactionModal = ({ users, onAdd, onClose }: { users: User[], onAdd: (userId: string, type: TransactionType, amount: number, description: string) => void, onClose: () => void }) => {
    const [userId, setUserId] = useState(users[0]?.id || '');
    const [type, setType] = useState<TransactionType>(TransactionType.Deposit);
    const [amount, setAmount] = useState(0);
    const [description, setDescription] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!userId || amount <= 0) {
            alert("Please select a user and enter a valid amount.");
            return;
        }
        onAdd(userId, type, amount, description);
    };

    return (
         <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <form onSubmit={handleSubmit} className="bg-light-card dark:bg-dark-card rounded-lg shadow-2xl w-full max-w-md p-6 relative space-y-4 animate-slide-in">
                <button type="button" onClick={onClose} className="absolute top-4 right-4"><CloseIcon className="w-6 h-6" /></button>
                <h3 className="text-xl font-bold">Add New Transaction</h3>
                <div>
                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">User</label>
                     <select value={userId} onChange={(e) => setUserId(e.target.value)} className="w-full p-2 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600">
                        {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                     </select>
                </div>
                 <div>
                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
                     <select value={type} onChange={(e) => setType(e.target.value as TransactionType)} className="w-full p-2 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600">
                        <option value={TransactionType.Deposit}>Deposit</option>
                        <option value={TransactionType.Withdrawal}>Withdrawal</option>
                     </select>
                </div>
                <InputField label="Amount (₹)" type="number" value={amount} onChange={(e) => setAmount(parseFloat(e.target.value))} min="0.01" step="0.01" required />
                <InputField label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g., Welcome Bonus" required />
                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="font-bold py-2 px-4 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600">Cancel</button>
                    <button type="submit" className="bg-brand-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700">Add</button>
                </div>
            </form>
        </div>
    );
};

const ContestResultsModal = ({ contest, users, onClose }: { contest: Contest, users: User[], onClose: () => void }) => {
    const [expandedPlayer, setExpandedPlayer] = useState<string | null>(null);

    const togglePlayer = (userId: string) => {
        setExpandedPlayer(prev => prev === userId ? null : userId);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-light-card dark:bg-dark-card rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col p-6 relative animate-slide-in">
                <button onClick={onClose} className="absolute top-4 right-4 p-2"><CloseIcon className="w-6 h-6" /></button>
                <h3 className="text-2xl font-bold mb-1 text-center">{contest.title} Results</h3>
                <p className="text-center text-gray-500 dark:text-gray-400 mb-4">Final Leaderboard</p>
                
                <div className="flex-grow overflow-y-auto pr-2">
                    {/* Header */}
                    <div className="flex justify-between font-bold text-sm text-gray-500 dark:text-gray-400 px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-t-lg sticky top-0">
                        <span className="w-1/12 text-left">Rank</span>
                        <span className="w-5/12 text-left">Player</span>
                        <span className="w-3/12 text-right">Time</span>
                        <span className="w-3/12 text-right">Score</span>
                    </div>
                    {/* Body */}
                    <ul className="space-y-2">
                        {contest.leaderboard?.map((entry) => {
                            const userContestData = users.find(u => u.id === entry.userId)?.joinedContests.find(uc => uc.contestId === contest.id);
                            const isExpanded = expandedPlayer === entry.userId;
                            return (
                                <li key={entry.userId} className="bg-light-card dark:bg-dark-card rounded-lg shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700">
                                    <div onClick={() => togglePlayer(entry.userId)} className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <div className="w-1/12 font-bold">{entry.rank}</div>
                                        <div className="w-5/12 font-semibold">{entry.userName}</div>
                                        <div className="w-3/12 text-right text-gray-600 dark:text-gray-400">{entry.totalTime?.toFixed(2)}s</div>
                                        <div className="w-3/12 text-right font-bold text-brand-secondary">{entry.score}</div>
                                        <div className="w-1/12 flex justify-end">
                                            <ChevronDownIcon className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                        </div>
                                    </div>
                                    {isExpanded && userContestData && (
                                        <div className="p-4 bg-gray-100 dark:bg-gray-800">
                                            <h5 className="font-semibold mb-2">Answer Breakdown:</h5>
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="text-left text-gray-500 dark:text-gray-400">
                                                        <th className="py-1 px-2">Q#</th>
                                                        <th className="py-1 px-2">Result</th>
                                                        <th className="py-1 px-2">Time Taken</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {contest.questions.map((q, index) => {
                                                        const userAnswer = userContestData.answers[index];
                                                        const isCorrect = userAnswer === q.correctAnswer;
                                                        const timeTaken = userContestData.timeTaken[index];
                                                        return (
                                                            <tr key={index} className="border-t border-gray-200 dark:border-gray-700">
                                                                <td className="py-1 px-2 font-medium">{index + 1}</td>
                                                                <td className={`py-1 px-2 font-semibold ${isCorrect ? 'text-green-500' : 'text-red-500'}`}>{isCorrect ? 'Correct' : 'Incorrect'}</td>
                                                                <td className="py-1 px-2">{timeTaken?.toFixed(2)}s</td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </div>
        </div>
    );
};


const InputField = ({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
        <input {...props} className="w-full p-2 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600" />
    </div>
);

export default AdminPanel;