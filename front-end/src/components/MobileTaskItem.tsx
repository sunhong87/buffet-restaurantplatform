interface Task {
  id: number;
  table_id: number | null;
  table: { id: number; name: string } | null;
  task_type: 'Clean_Table' | 'Refill_Food';
  status: 'Pending' | 'Done';
  notes: string;
  created_at: string;
}

interface MobileTaskItemProps {
  task: Task;
  onDone: (task: Task) => void;
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export function MobileTaskItem({ task, onDone }: MobileTaskItemProps) {
  const isClean = task.task_type === 'Clean_Table';
  const accentColor = isClean ? 'bg-amber-400' : 'bg-blue-400';
  const label = isClean ? 'Clean Table' : 'Refill Food';

  return (
    <div className="flex items-stretch bg-white rounded-xl shadow-sm overflow-hidden min-h-24 w-full">
      {/* Left accent bar */}
      <div className={`w-2 flex-shrink-0 ${accentColor}`} />

      {/* Body */}
      <div className="flex-1 px-4 py-3 flex flex-col justify-center">
        <p className="text-lg font-bold text-slate-800">
          {task.table ? task.table.name : 'General'}
        </p>
        <p className="text-sm text-slate-500">{label}</p>
        {task.notes ? (
          <p className="text-xs text-slate-400 mt-1">{task.notes}</p>
        ) : null}
        <p className="text-xs text-slate-400 mt-1">{timeAgo(task.created_at)}</p>
      </div>

      {/* Done button */}
      <button
        onClick={() => onDone(task)}
        className="min-w-[80px] bg-green-500 text-white font-semibold text-sm flex items-center justify-center hover:bg-green-600 active:bg-green-700 transition-colors"
      >
        Done
      </button>
    </div>
  );
}
