import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  Check,
  Plus,
  Calendar as CalendarIcon,
  Trash2,
  Flame,
  Trophy,
  Activity,
  ChevronLeft,
  ChevronRight,
  X,
  Edit2,
  AlertTriangle,
  CheckCheck,
  Palette,
  Save,
  BarChart2,
  List,
  LogOut,
  ArrowRight,
  ListChecks,
} from 'lucide-react';

// =================================================================
// ⚠️【重要】ここにFirebaseの正しい設定を上書きしてください！
// =================================================================
const firebaseConfig = {
  apiKey: 'AIzaSyCeZiu2lQq5vPZRKgW0a-sNWT0N67c16PI',
  authDomain: 'my-app-21653.firebaseapp.com',
  projectId: 'my-app-21653',
  storageBucket: 'my-app-21653.firebasestorage.app',
  messagingSenderId: '741183407929',
  appId: '1:741183407929:web:0e1cb1aa9fd2d716600ae8',
  measurementId: 'G-7ZS7NHDHC2',
};

// --- Firebase Initialization ---
let app;
let auth: any;
let db: any;
let initError = '';

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e: any) {
  console.error('Firebase Init Error:', e);
  initError = e.message;
}

// --- Color Themes ---
const THEMES: Record<
  string,
  {
    base: string;
    bg: string;
    border: string;
    text: string;
    btn: string;
    gradient: string;
    shadow: string;
    ring: string;
    bar: string;
  }
> = {
  orange: {
    base: 'orange',
    bg: 'bg-orange-50/30',
    border: 'border-orange-200',
    text: 'text-orange-600',
    btn: 'bg-orange-500',
    gradient: 'from-orange-400 to-orange-600',
    shadow: 'shadow-orange-200',
    ring: 'ring-orange-400',
    bar: '#f97316',
  },
  blue: {
    base: 'blue',
    bg: 'bg-blue-50/30',
    border: 'border-blue-200',
    text: 'text-blue-600',
    btn: 'bg-blue-500',
    gradient: 'from-blue-400 to-blue-600',
    shadow: 'shadow-blue-200',
    ring: 'ring-blue-400',
    bar: '#3b82f6',
  },
  green: {
    base: 'green',
    bg: 'bg-green-50/30',
    border: 'border-green-200',
    text: 'text-green-600',
    btn: 'bg-green-500',
    gradient: 'from-green-400 to-green-600',
    shadow: 'shadow-green-200',
    ring: 'ring-green-400',
    bar: '#22c55e',
  },
  red: {
    base: 'red',
    bg: 'bg-red-50/30',
    border: 'border-red-200',
    text: 'text-red-600',
    btn: 'bg-red-500',
    gradient: 'from-red-400 to-red-600',
    shadow: 'shadow-red-200',
    ring: 'ring-red-400',
    bar: '#ef4444',
  },
  purple: {
    base: 'purple',
    bg: 'bg-purple-50/30',
    border: 'border-purple-200',
    text: 'text-purple-600',
    btn: 'bg-purple-500',
    gradient: 'from-purple-400 to-purple-600',
    shadow: 'shadow-purple-200',
    ring: 'ring-purple-400',
    bar: '#a855f7',
  },
  pink: {
    base: 'pink',
    bg: 'bg-pink-50/30',
    border: 'border-pink-200',
    text: 'text-pink-600',
    btn: 'bg-pink-500',
    gradient: 'from-pink-400 to-pink-600',
    shadow: 'shadow-pink-200',
    ring: 'ring-pink-400',
    bar: '#ec4899',
  },
  cyan: {
    base: 'cyan',
    bg: 'bg-cyan-50/30',
    border: 'border-cyan-200',
    text: 'text-cyan-600',
    btn: 'bg-cyan-500',
    gradient: 'from-cyan-400 to-cyan-600',
    shadow: 'shadow-cyan-200',
    ring: 'ring-cyan-400',
    bar: '#06b6d4',
  },
};
const DEFAULT_THEME = 'orange';

// --- Types ---
interface Habit {
  id: string;
  title: string;
  history: Timestamp[];
  createdAt: Timestamp;
  color?: string;
  userId?: string;
}

interface CalendarProps {
  habit: Habit;
  onClose: () => void;
  onToggleDate: (date: Date) => void;
  onBulkUpdate: (start: Date, end: Date, status: boolean) => void;
  onUpdateHabit: (title: string, color: string) => Promise<void>;
  onDeleteHabit: () => void;
}

// --- Helper Functions ---
const formatDateKey = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// 安全装置付き計算ロジック
const calculateStats = (history: Timestamp[]) => {
  const safeHistory = history || []; // 空なら空配列として扱う
  if (safeHistory.length === 0)
    return { streak: 0, total: 0, completedToday: false };

  const historySet = new Set(
    safeHistory.map((t) => (t?.toDate ? formatDateKey(t.toDate()) : ''))
  );
  const today = new Date();
  const todayStr = formatDateKey(today);
  const completedToday = historySet.has(todayStr);

  let streak = 0;
  let currentCheckDate = completedToday
    ? today
    : new Date(new Date().setDate(new Date().getDate() - 1));

  if (!completedToday) {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    currentCheckDate = d;
  } else {
    currentCheckDate = new Date();
  }

  while (true) {
    const dateStr = formatDateKey(currentCheckDate);
    if (historySet.has(dateStr)) {
      streak++;
      currentCheckDate.setDate(currentCheckDate.getDate() - 1);
    } else {
      break;
    }
  }
  return { streak, total: safeHistory.length, completedToday };
};

// --- Components ---
const ColorPicker: React.FC<{
  selected: string;
  onSelect: (c: string) => void;
}> = ({ selected, onSelect }) => {
  return (
    <div className="flex flex-wrap gap-2 items-center">
      {Object.keys(THEMES).map((key) => {
        const theme = THEMES[key];
        return (
          <button
            key={key}
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onSelect(key);
            }}
            className={`w-6 h-6 rounded-full transition-all duration-200 border-2 ${
              theme.btn
            } ${
              selected === key
                ? `border-white ring-2 ${theme.ring} scale-110`
                : 'border-transparent hover:scale-110'
            }`}
            title={key}
          />
        );
      })}
    </div>
  );
};

const DotVisualizer: React.FC<{
  count: number;
  completedToday: boolean;
  colorKey: string;
}> = ({ count, completedToday, colorKey }) => {
  const theme = THEMES[colorKey] || THEMES[DEFAULT_THEME];
  const cols = Math.max(6, Math.ceil(Math.sqrt(count * 2.0)));
  const dots = Array.from({ length: count }, (_, i) => i);

  if (count === 0) {
    return (
      <div className="w-full bg-slate-50 rounded-xl p-2 border border-slate-200 shadow-inner flex flex-col aspect-[4/3] sm:aspect-auto sm:h-40 items-center justify-center border-dashed bg-slate-50/50">
        <span className="text-slate-400 text-xs">No Data</span>
      </div>
    );
  }

  return (
    <div className="w-full bg-slate-50 rounded-xl p-2 border border-slate-200 shadow-inner flex flex-col aspect-[4/3] sm:aspect-auto sm:h-40">
      <div className="flex-1 overflow-hidden">
        <div
          className="grid gap-1 w-full transition-all duration-500 content-start"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {dots.map((i) => (
            <div
              key={i}
              className={`aspect-square rounded-full transition-all duration-300 ${
                completedToday
                  ? `bg-gradient-to-br ${theme.gradient} shadow-sm`
                  : 'bg-slate-300'
              }`}
              style={{ transitionDelay: `${Math.min(i * 2, 150)}ms` }}
            />
          ))}
        </div>
      </div>
      <div className="text-right text-[10px] sm:text-xs text-slate-400 font-medium pt-1 border-t border-slate-100 mt-1">
        {count} days
      </div>
    </div>
  );
};

// --- Stats Page (Safe Mode) ---
const StatsPage: React.FC<{ habits: Habit[] }> = ({ habits }) => {
  const dailyData = useMemo(() => {
    const data = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = formatDateKey(d);
      let count = 0;
      habits.forEach((h) => {
        // 安全装置: h.history が無くても落ちないようにする
        if (
          (h.history || []).some(
            (t) => t?.toDate && formatDateKey(t.toDate()) === dateStr
          )
        )
          count++;
      });
      data.push({ date: `${d.getMonth() + 1}/${d.getDate()}`, count });
    }
    return data;
  }, [habits]);

  const habitRates = useMemo(() => {
    return habits
      .map((h) => {
        const today = new Date();
        let completed = 0;
        // 安全装置
        const historySet = new Set(
          (h.history || []).map((t) =>
            t?.toDate ? formatDateKey(t.toDate()) : ''
          )
        );
        for (let i = 0; i < 30; i++) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          if (historySet.has(formatDateKey(d))) completed++;
        }
        return { ...h, rate: Math.round((completed / 30) * 100) };
      })
      .sort((a, b) => b.rate - a.rate);
  }, [habits]);

  const maxCount = Math.max(...dailyData.map((d) => d.count), 1);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
      <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2">
          <Activity size={20} className="text-blue-500" />
          過去30日の達成数推移
        </h3>
        <div className="h-48 w-full flex items-end justify-between gap-1">
          {dailyData.map((day, i) => (
            <div
              key={i}
              className="flex-1 flex flex-col justify-end items-center group relative h-full"
            >
              <div
                style={{
                  height: `${Math.max((day.count / maxCount) * 100, 0)}%`,
                }}
                className={`w-full min-w-[4px] max-w-[12px] rounded-t-sm transition-all duration-500 ${
                  day.count > 0
                    ? 'bg-blue-500 group-hover:bg-blue-600'
                    : 'bg-slate-100'
                }`}
              />
              {i % 5 === 0 && (
                <div className="absolute top-full mt-1 text-[10px] text-slate-400 whitespace-nowrap">
                  {day.date}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
      <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
          <Trophy size={20} className="text-yellow-500" />
          習慣別 達成率 (直近30日)
        </h3>
        <div className="space-y-4">
          {habitRates.map((h) => (
            <div key={h.id} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-bold text-slate-700">
                  {h.title || '(無題)'}
                </span>
                <span className="font-medium text-slate-500">{h.rate}%</span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  style={{
                    width: `${h.rate}%`,
                    backgroundColor: (
                      THEMES[h.color || DEFAULT_THEME] || THEMES.orange
                    ).bar,
                  }}
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                />
              </div>
            </div>
          ))}
          {habitRates.length === 0 && (
            <p className="text-center text-slate-400 text-sm py-4">
              データがありません
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

// --- Calendar View (Safe Mode) ---
const CalendarView: React.FC<CalendarProps> = ({
  habit,
  onClose,
  onToggleDate,
  onBulkUpdate,
  onUpdateHabit,
  onDeleteHabit,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(habit.title || '');
  const [editColor, setEditColor] = useState(habit.color || DEFAULT_THEME);
  const theme = THEMES[isEditing ? editColor : habit.color || DEFAULT_THEME];
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectionStart, setSelectionStart] = useState<Date | null>(null);
  const [showBulkConfirm, setShowBulkConfirm] = useState<{
    start: Date;
    end: Date;
  } | null>(null);

  // 安全装置: history が無くても Set を作れるようにする
  const historyDates = new Set(
    (habit.history || []).map((t) =>
      t?.toDate ? formatDateKey(t.toDate()) : ''
    )
  );

  const daysInMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0
  ).getDate();
  const firstDayOfMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1
  ).getDay();
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  const checkRange = (date: Date) => {
    if (showBulkConfirm) {
      const s =
        showBulkConfirm.start < showBulkConfirm.end
          ? showBulkConfirm.start
          : showBulkConfirm.end;
      const e =
        showBulkConfirm.start < showBulkConfirm.end
          ? showBulkConfirm.end
          : showBulkConfirm.start;
      return date >= s && date <= e;
    }
    if (!selectionStart) return false;
    const s = selectionStart < date ? selectionStart : date;
    const e = selectionStart < date ? date : selectionStart;
    return date >= s && date <= e;
  };

  const handleDateClick = (date: Date) => {
    if (isSelectionMode) {
      if (!selectionStart) setSelectionStart(date);
      else {
        setShowBulkConfirm({ start: selectionStart, end: date });
        setSelectionStart(null);
      }
    } else onToggleDate(date);
  };

  const handleSaveEdit = async () => {
    if (!editTitle.trim()) return;
    await onUpdateHabit(editTitle, editColor);
    setIsEditing(false);
  };

  const renderDays = () => {
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++)
      days.push(<div key={`empty-${i}`} className="h-9 w-9 sm:h-12 sm:w-12" />);
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        day
      );
      const dateStr = formatDateKey(date);
      const isCompleted = historyDates.has(dateStr);
      const isToday = dateStr === formatDateKey(new Date());
      const isFuture = date > today;
      const inSelectionRange =
        isSelectionMode && selectionStart && !isFuture && checkRange(date);
      const isSelectionStart =
        isSelectionMode &&
        selectionStart &&
        dateStr === formatDateKey(selectionStart);

      days.push(
        <div key={day} className="flex items-center justify-center">
          <button
            onClick={() => !isFuture && handleDateClick(date)}
            disabled={isFuture}
            className={`relative h-9 w-9 sm:h-12 sm:w-12 rounded-lg sm:rounded-xl flex flex-col items-center justify-center transition-all duration-200 ${
              isSelectionStart
                ? `bg-slate-700 text-white z-20 scale-105 shadow-lg`
                : inSelectionRange
                ? `bg-slate-200 text-slate-700 rounded-none scale-105 z-10`
                : isCompleted
                ? `${theme.btn} text-white shadow-sm hover:opacity-90`
                : isToday
                ? `bg-white ${theme.text} ring-2 ${theme.ring} font-bold z-10`
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            } ${
              isFuture
                ? 'opacity-20 cursor-not-allowed bg-slate-50'
                : 'cursor-pointer active:scale-95'
            }`}
          >
            <span className="text-xs sm:text-sm font-medium">{day}</span>
            {isCompleted && !inSelectionRange && !isSelectionStart && (
              <div
                className={`absolute -top-1 -right-1 bg-white ${theme.text} rounded-full p-0.5 shadow-sm`}
              >
                <Check size={8} strokeWidth={4} />
              </div>
            )}
          </button>
        </div>
      );
    }
    return days;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 relative max-h-[90vh] flex flex-col">
        <div
          className={`bg-gradient-to-r from-slate-800 to-slate-700 p-4 text-white shrink-0`}
        >
          {isEditing ? (
            <div className="flex flex-col gap-3 animate-in fade-in duration-200">
              <div className="flex justify-between items-center">
                <h3 className="font-bold flex items-center gap-2 text-sm sm:text-base">
                  <Edit2 size={16} />
                  編集モード
                </h3>
                <button
                  onClick={() => setIsEditing(false)}
                  className="bg-white/10 p-1.5 rounded-full hover:bg-white/20"
                >
                  <X size={16} />
                </button>
              </div>
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-white/50 outline-none focus:border-white/50"
                placeholder="習慣のタイトル"
              />
              <div className="flex flex-wrap justify-between items-center gap-2">
                <ColorPicker selected={editColor} onSelect={setEditColor} />
                <button
                  onClick={handleSaveEdit}
                  className="bg-green-500 hover:bg-green-600 text-white px-4 py-1.5 rounded-lg font-bold text-sm flex items-center gap-1 shadow-md ml-auto"
                >
                  <Save size={14} /> 保存
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0 pr-2">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-base sm:text-lg truncate leading-tight">
                    {habit.title || '(無題)'}
                  </h3>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center gap-1 px-2 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-slate-200 hover:text-white transition-colors text-xs font-bold shrink-0"
                  >
                    <Edit2 size={14} />
                    編集
                  </button>
                </div>
                <p className="text-xs text-slate-300 flex items-center gap-1">
                  <CalendarIcon className="w-3 h-3" /> 達成カレンダー
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    setIsSelectionMode(!isSelectionMode);
                    setSelectionStart(null);
                    setShowBulkConfirm(null);
                  }}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                    isSelectionMode
                      ? `${theme.btn} text-white ring-2 ring-white`
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  <CheckCheck size={14} /> 範囲
                </button>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-white/20 rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="p-4 relative overflow-y-auto">
          <div className="flex justify-between items-center mb-4">
            <button
              onClick={() =>
                setCurrentDate(
                  new Date(
                    currentDate.getFullYear(),
                    currentDate.getMonth() - 1,
                    1
                  )
                )
              }
              className="p-2 hover:bg-slate-100 rounded-full"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="font-bold text-slate-800 text-lg">
              {currentDate.getFullYear()}年 {currentDate.getMonth() + 1}月
            </span>
            <button
              onClick={() =>
                setCurrentDate(
                  new Date(
                    currentDate.getFullYear(),
                    currentDate.getMonth() + 1,
                    1
                  )
                )
              }
              className="p-2 hover:bg-slate-100 rounded-full"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-7 mb-2 text-center text-xs text-slate-400 font-bold">
            {['日', '月', '火', '水', '木', '金', '土'].map((d, i) => (
              <div key={i}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 justify-items-center mb-6 min-h-[240px] content-start">
            {renderDays()}
          </div>
          {!isEditing && (
            <div className="border-t border-slate-100 pt-4 flex justify-center">
              <button
                onClick={onDeleteHabit}
                className="text-slate-400 hover:text-red-500 text-xs flex items-center gap-1 px-4 py-2 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 size={14} /> この習慣を削除する
              </button>
            </div>
          )}
          {showBulkConfirm && (
            <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 rounded-b-3xl">
              <div className={`bg-slate-50 p-4 rounded-full mb-4`}>
                <ListChecks size={32} className={`${theme.text}`} />
              </div>
              <h4 className="text-xl font-bold text-gray-800 mb-2">一括操作</h4>
              <div className="flex flex-col gap-3 w-full max-w-xs">
                <button
                  onClick={() => {
                    onBulkUpdate(
                      showBulkConfirm.start,
                      showBulkConfirm.end,
                      true
                    );
                    setShowBulkConfirm(null);
                    setIsSelectionMode(false);
                  }}
                  className={`w-full py-3 ${theme.btn} text-white font-bold rounded-xl flex items-center justify-center gap-2`}
                >
                  まとめて達成
                </button>
                <button
                  onClick={() => {
                    onBulkUpdate(
                      showBulkConfirm.start,
                      showBulkConfirm.end,
                      false
                    );
                    setShowBulkConfirm(null);
                    setIsSelectionMode(false);
                  }}
                  className="w-full py-3 bg-white border-2 border-slate-200 text-slate-600 font-bold rounded-xl"
                >
                  取り消す
                </button>
                <button
                  onClick={() => {
                    setShowBulkConfirm(null);
                    setSelectionStart(null);
                  }}
                  className="mt-2 text-sm text-slate-400"
                >
                  キャンセル
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// 2. Main App Component
const App = () => {
  const [user, setUser] = useState<any>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [activeTab, setActiveTab] = useState<'list' | 'stats'>('list');
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitColor, setNewHabitColor] = useState(DEFAULT_THEME);
  const [loading, setLoading] = useState(true);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [deleteCandidateId, setDeleteCandidateId] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !db) {
      if (!user) setHabits([]);
      return;
    }
    const q = query(
      collection(db, 'habits'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setHabits(
        snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as Habit[]
      );
    });
    return () => unsubscribe();
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e: any) {
      alert('ログイン失敗: ' + e.message);
    }
  };
  const handleLogout = () => signOut(auth);

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim() || !user || !db) return;
    await addDoc(collection(db, 'habits'), {
      title: newHabitTitle,
      color: newHabitColor,
      history: [],
      userId: user.uid,
      createdAt: serverTimestamp(),
    });
    setNewHabitTitle('');
    setNewHabitColor(DEFAULT_THEME);
  };

  const handleToggleToday = async (habit: Habit, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || !db) return;
    const todayStr = formatDateKey(new Date());
    const safeHistory = habit.history || [];
    const exists = safeHistory.some(
      (t) => t?.toDate && formatDateKey(t.toDate()) === todayStr
    );
    let newHistory = exists
      ? safeHistory.filter(
          (t) => t?.toDate && formatDateKey(t.toDate()) !== todayStr
        )
      : [...safeHistory, Timestamp.now()];
    await updateDoc(doc(db, 'habits', habit.id), { history: newHistory });
  };

  const handleToggleDate = async (habit: Habit, date: Date) => {
    if (!user || !db) return;
    const targetStr = formatDateKey(date);
    const safeHistory = habit.history || [];
    const exists = safeHistory.some(
      (t) => t?.toDate && formatDateKey(t.toDate()) === targetStr
    );
    const d = new Date(date);
    d.setHours(12, 0, 0, 0);
    let newHistory = exists
      ? safeHistory.filter(
          (t) => t?.toDate && formatDateKey(t.toDate()) !== targetStr
        )
      : [...safeHistory, Timestamp.fromDate(d)];
    await updateDoc(doc(db, 'habits', habit.id), { history: newHistory });
  };

  const handleBulkUpdate = async (
    habit: Habit,
    start: Date,
    end: Date,
    status: boolean
  ) => {
    if (!user || !db) return;
    const datesToUpdate = [];
    const current = new Date(start);
    const finalEnd = new Date(end);
    current.setHours(0, 0, 0, 0);
    finalEnd.setHours(0, 0, 0, 0);
    const s = Math.min(current.getTime(), finalEnd.getTime());
    const e = Math.max(current.getTime(), finalEnd.getTime());
    for (let t = s; t <= e; t += 86400000)
      datesToUpdate.push(formatDateKey(new Date(t)));
    let newHistory = [...(habit.history || [])];
    const historySet = new Set(
      newHistory.map((t) => (t?.toDate ? formatDateKey(t.toDate()) : ''))
    );
    datesToUpdate.forEach((dStr) => {
      if (status && !historySet.has(dStr)) {
        const d = new Date(dStr);
        d.setHours(12, 0, 0, 0);
        newHistory.push(Timestamp.fromDate(d));
        historySet.add(dStr);
      } else if (!status && historySet.has(dStr)) {
        newHistory = newHistory.filter(
          (t) => t?.toDate && formatDateKey(t.toDate()) !== dStr
        );
        historySet.delete(dStr);
      }
    });
    await updateDoc(doc(db, 'habits', habit.id), { history: newHistory });
  };

  const handleUpdateHabit = async (title: string, color: string) => {
    if (!user || !selectedHabitId || !db) return;
    await updateDoc(doc(db, 'habits', selectedHabitId), { title, color });
  };
  const handleDeleteHabit = () => setDeleteCandidateId(selectedHabitId);
  const handleConfirmDelete = async () => {
    if (!user || !deleteCandidateId || !db) return;
    await deleteDoc(doc(db, 'habits', deleteCandidateId));
    setDeleteCandidateId(null);
    setSelectedHabitId(null);
  };

  const selectedHabit = habits.find((h) => h.id === selectedHabitId);

  if (initError)
    return (
      <div className="p-10 text-center text-red-600">
        設定エラー: {initError}
      </div>
    );
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-white to-blue-100 flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl max-w-md w-full border border-white/50">
          <div className="bg-blue-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-200">
            <Activity className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 mb-3 tracking-tight">
            Habit Tracker
          </h1>
          <p className="text-gray-500 mb-8 leading-relaxed">
            毎日の小さな積み重ねが、
            <br />
            あなたの未来を大きく変える。
          </p>
          <button
            onClick={handleLogin}
            className="group w-full bg-gray-900 hover:bg-gray-800 text-white font-bold py-4 px-6 rounded-xl transition-all duration-200 flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            <img
              src="https://www.google.com/favicon.ico"
              alt="G"
              className="w-5 h-5"
            />
            <span>Googleで始める</span>
            <ArrowRight className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-800">
      <div className="bg-white shadow-sm sticky top-0 z-10 px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-1.5 rounded-lg text-white">
              <Activity size={20} />
            </div>
            <h1 className="text-xl font-bold text-slate-800">Habit Tracker</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-xs font-bold bg-slate-100 text-slate-500 px-2 py-1 rounded-md">
              {habits.length}
            </div>
            <button
              onClick={handleLogout}
              className="p-2 hover:bg-slate-100 rounded-full text-slate-400"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-2 py-4 pb-24">
        {activeTab === 'list' ? (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-3 border border-slate-100 max-w-lg mx-auto flex flex-col gap-2">
              <form onSubmit={handleAddHabit} className="flex gap-2">
                <input
                  type="text"
                  value={newHabitTitle}
                  onChange={(e) => setNewHabitTitle(e.target.value)}
                  placeholder="新しい習慣 (例: 読書)"
                  className="flex-1 px-3 py-2 bg-slate-50 rounded-lg outline-none text-base min-w-0 border border-transparent focus:border-blue-300 transition-all"
                />
                <button
                  disabled={!newHabitTitle.trim()}
                  className="bg-blue-600 text-white px-4 rounded-lg font-bold flex items-center gap-1 shadow-sm shrink-0"
                >
                  <Plus size={18} /> 登録
                </button>
              </form>
              {newHabitTitle && (
                <div className="flex items-center gap-2 pl-1 animate-in slide-in-from-top-2 duration-200">
                  <Palette size={14} className="text-slate-400" />
                  <ColorPicker
                    selected={newHabitColor}
                    onSelect={setNewHabitColor}
                  />
                </div>
              )}
            </div>
            <section className="grid grid-cols-3 gap-2 sm:gap-4">
              {habits.map((habit) => {
                const stats = calculateStats(habit.history);
                const theme = THEMES[habit.color || DEFAULT_THEME];
                return (
                  <div
                    key={habit.id}
                    onClick={() => setSelectedHabitId(habit.id)}
                    className={`relative bg-white rounded-xl p-2 sm:p-4 shadow-sm border transition-all cursor-pointer hover:shadow-md flex flex-col h-full active:scale-[0.98] ${
                      stats.completedToday
                        ? `border-${theme.base}-200 ${theme.bg}`
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm sm:text-lg font-bold truncate text-slate-800 leading-tight mb-1">
                          {habit.title || '(無題)'}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] sm:text-xs">
                          <span
                            className={`flex items-center gap-0.5 font-bold ${
                              stats.streak > 0 ? theme.text : 'text-slate-400'
                            }`}
                          >
                            <Flame
                              size={12}
                              className={
                                stats.streak > 0
                                  ? `fill-${theme.base}-500 stroke-${theme.base}-500`
                                  : ''
                              }
                            />{' '}
                            {stats.streak}日
                          </span>
                          <span className="text-slate-400 flex items-center gap-0.5">
                            <Trophy size={12} /> {stats.total}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={(e) => handleToggleToday(habit, e)}
                        className={`shrink-0 h-10 w-10 sm:h-12 sm:w-12 rounded-xl flex items-center justify-center transition-all shadow-sm ${
                          stats.completedToday
                            ? `bg-gradient-to-br ${theme.gradient} text-white ${theme.shadow}`
                            : 'bg-slate-100 text-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        <Check size={20} strokeWidth={4} />
                      </button>
                    </div>
                    <DotVisualizer
                      count={stats.streak}
                      completedToday={stats.completedToday}
                      colorKey={habit.color || DEFAULT_THEME}
                    />
                  </div>
                );
              })}
            </section>
          </div>
        ) : (
          <StatsPage habits={habits} />
        )}
      </div>
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 px-6 py-3 flex justify-around items-center z-40 safe-area-bottom">
        <button
          onClick={() => setActiveTab('list')}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'list' ? 'text-blue-600' : 'text-slate-400'
          }`}
        >
          <List size={24} strokeWidth={activeTab === 'list' ? 2.5 : 2} />
          <span className="text-[10px] font-bold">ホーム</span>
        </button>
        <button
          onClick={() => setActiveTab('stats')}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'stats' ? 'text-blue-600' : 'text-slate-400'
          }`}
        >
          <BarChart2 size={24} strokeWidth={activeTab === 'stats' ? 2.5 : 2} />
          <span className="text-[10px] font-bold">分析</span>
        </button>
      </div>
      {selectedHabit && (
        <CalendarView
          habit={selectedHabit}
          onClose={() => setSelectedHabitId(null)}
          onToggleDate={(d) => handleToggleDate(selectedHabit, d)}
          onBulkUpdate={(s, e, st) => handleBulkUpdate(selectedHabit, s, e, st)}
          onUpdateHabit={handleUpdateHabit}
          onDeleteHabit={handleDeleteHabit}
        />
      )}
      {deleteCandidateId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 w-full max-w-xs shadow-xl text-center">
            <div className="bg-red-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 text-red-500">
              <AlertTriangle size={24} />
            </div>
            <h3 className="font-bold text-gray-900 mb-4">削除しますか？</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteCandidateId(null)}
                className="flex-1 py-2 text-slate-500 font-bold bg-slate-100 rounded-lg"
              >
                キャンセル
              </button>
              <button
                onClick={handleConfirmDelete}
                className="flex-1 py-2 bg-red-500 text-white font-bold rounded-lg shadow-md shadow-red-200"
              >
                削除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
