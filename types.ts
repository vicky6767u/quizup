export enum View {
  Home = 'HOME',
  MyContests = 'MY_CONTESTS',
  Wallet = 'WALLET',
  Profile = 'PROFILE',
  Quiz = 'QUIZ',
  Admin = 'ADMIN',
  Leaderboard = 'LEADERBOARD',
}

export enum ContestStatus {
  Upcoming = 'UPCOMING',
  Live = 'LIVE',
  Completed = 'COMPLETED',
}

export interface Question {
  question: string;
  options: string[];
  correctAnswer: string;
}

export interface LeaderboardEntry {
  userId: string;
  userName: string;
  score: number;
  rank: number;
  totalTime?: number;
}

export interface Contest {
  id: string;
  title: string;
  category: string;
  entryFee: number;
  prizePool: number;
  participants: number;
  maxParticipants: number;
  startTime: Date;
  status: ContestStatus;
  questions: Question[];
  leaderboard?: LeaderboardEntry[];
  timePerQuestion?: number; // Time in seconds for each question
}

export interface UserContest {
  contestId: string;
  score: number;
  rank: number;
  answers: { [questionIndex: number]: string };
  timeTaken: { [questionIndex: number]: number }; // Time in seconds for each answer
  totalTime?: number; // Total time for the quiz
}

export enum TransactionType {
  Deposit = 'DEPOSIT',
  Withdrawal = 'WITHDRAWAL',
  ContestEntry = 'CONTEST_ENTRY',
  ContestWinnings = 'CONTEST_WINNINGS',
}

export enum TransactionStatus {
  Pending = 'PENDING',
  Completed = 'COMPLETED',
  Failed = 'FAILED',
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  date: Date;
  description: string;
  status: TransactionStatus;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  walletBalance: number;
  badges: string[];
  transactionHistory: Transaction[];
  joinedContests: UserContest[];
}